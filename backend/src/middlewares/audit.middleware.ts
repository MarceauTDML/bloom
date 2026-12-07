import { AuditAction, Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { logger } from '../config/logger.config';
import { prisma } from '../config/prisma.config';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'currentPassword',
  'newPassword',
  'refreshToken',
  'accessToken',
  'token',
]);

function sanitizeValue(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeValue(item))
      .filter((item): item is Prisma.InputJsonValue => item !== undefined);
  }
  if (typeof value === 'object') {
    const result: Record<string, Prisma.InputJsonValue> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(key)) {
        result[key] = '[REDACTED]';
      } else {
        const sanitized = sanitizeValue(val);
        if (sanitized !== undefined) {
          result[key] = sanitized;
        }
      }
    }
    return result;
  }
  return String(value);
}

export type EntityIdResolver = (req: Request) => string | undefined;

export function auditLog(
  entityType: string,
  action: AuditAction,
  resolveEntityId?: EntityIdResolver
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    res.on('finish', () => {
      if (res.statusCode < 200 || res.statusCode >= 300) {
        return;
      }

      const paramId = typeof req.params.id === 'string' ? req.params.id : undefined;
      const entityId = resolveEntityId?.(req) ?? paramId ?? 'collection';
      const newValues = sanitizeValue(req.body);

      void prisma.auditLog
        .create({
          data: {
            entityType,
            entityId,
            action,
            newValues: newValues ?? Prisma.JsonNull,
            ipAddress: req.ip ?? null,
            actorId: req.user?.id ?? null,
          },
        })
        .catch((err: unknown) => {
          logger.error({ err, entityType, entityId, action }, 'Échec écriture AuditLog');
        });
    });

    next();
  };
}

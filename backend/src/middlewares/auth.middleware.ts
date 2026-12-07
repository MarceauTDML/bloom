import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.config';
import { prisma } from '../config/prisma.config';
import { AppError } from '../types/api.types';
import { JwtAccessPayload } from '../types/auth.types';

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function verifyAccessToken(token: string): JwtAccessPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    !('sub' in decoded) ||
    !('type' in decoded) ||
    decoded.type !== 'access' ||
    typeof decoded.sub !== 'string'
  ) {
    throw new AppError(401, 'INVALID_TOKEN', 'Jeton d’accès invalide.');
  }
  return decoded as JwtAccessPayload;
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
    }

    const payload = verifyAccessToken(token);

    const user = await prisma.user.findFirst({
      where: {
        id: payload.sub,
        isDeleted: false,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        jobTitle: true,
        role: true,
        department: true,
        isActive: true,
      },
    });

    if (!user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Utilisateur introuvable ou supprimé.');
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Ce compte collaborateur est désactivé.');
    }

    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      jobTitle: user.jobTitle,
      role: user.role,
      department: user.department,
    };

    next();
  } catch (error: unknown) {
    next(error);
  }
}

export async function optionalAuthMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findFirst({
      where: { id: payload.sub, isDeleted: false, isActive: true },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        jobTitle: true,
        role: true,
        department: true,
      },
    });
    if (user) {
      req.user = user;
    }
  } catch {
    // Authentification optionnelle : on ignore les jetons invalides
  }

  next();
}

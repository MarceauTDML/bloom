import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { JsonWebTokenError, TokenExpiredError } from 'jsonwebtoken';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.config';
import { logger } from '../config/logger.config';
import { ApiErrorDetail, ApiErrorResponse, AppError } from '../types/api.types';

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError(
      404,
      'ROUTE_NOT_FOUND',
      `La route ${req.method} ${req.originalUrl} est introuvable.`
    )
  );
}

function formatZodIssues(error: ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || undefined,
    message: issue.message,
  }));
}

function handlePrismaError(error: Prisma.PrismaClientKnownRequestError): AppError {
  switch (error.code) {
    case 'P2002':
      return new AppError(
        409,
        'UNIQUE_CONSTRAINT_VIOLATION',
        'Une ressource avec cette valeur unique existe déjà.',
        { target: error.meta?.target }
      );
    case 'P2025':
      return new AppError(404, 'RESOURCE_NOT_FOUND', 'La ressource demandée est introuvable.');
    case 'P2003':
      return new AppError(
        400,
        'FOREIGN_KEY_VIOLATION',
        'Référence vers une ressource liée invalide ou inexistante.',
        { field: error.meta?.field_name }
      );
    default:
      return new AppError(
        500,
        'DATABASE_ERROR',
        'Erreur lors de l’opération en base de données.',
        undefined,
        false
      );
  }
}

export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): Response {
  let appError: AppError;

  if (err instanceof AppError) {
    appError = err;
  } else if (err instanceof ZodError) {
    appError = new AppError(
      400,
      'VALIDATION_ERROR',
      'Les données fournies sont invalides.',
      formatZodIssues(err)
    );
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    appError = handlePrismaError(err);
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    appError = new AppError(400, 'INVALID_QUERY_PARAMETERS', 'Requête base de données invalide.');
  } else if (err instanceof TokenExpiredError) {
    appError = new AppError(401, 'TOKEN_EXPIRED', 'Votre session a expiré. Veuillez vous reconnecter.');
  } else if (err instanceof JsonWebTokenError) {
    appError = new AppError(401, 'INVALID_TOKEN', 'Jeton d’authentification invalide.');
  } else if (err instanceof MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Le fichier dépasse la taille maximale autorisée.'
        : `Erreur lors de l’envoi du fichier (${err.message}).`;
    appError = new AppError(400, 'FILE_UPLOAD_ERROR', message);
  } else if (err instanceof SyntaxError) {
    appError = new AppError(400, 'INVALID_JSON', 'Corps JSON malformé.');
  } else {
    const errorMessage =
      env.NODE_ENV === 'production'
        ? 'Une erreur interne est survenue.'
        : err instanceof Error
          ? err.message
          : 'Erreur interne inconnue.';
    appError = new AppError(500, 'INTERNAL_SERVER_ERROR', errorMessage, undefined, false);
  }

  if (!appError.isOperational || appError.statusCode >= 500) {
    logger.error(
      {
        err,
        method: req.method,
        url: req.originalUrl,
        userId: req.user?.id,
      },
      appError.message
    );
  } else {
    logger.warn(
      {
        code: appError.code,
        statusCode: appError.statusCode,
        method: req.method,
        url: req.originalUrl,
      },
      appError.message
    );
  }

  const response: ApiErrorResponse = {
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details !== undefined ? { details: appError.details } : {}),
    },
  };

  return res.status(appError.statusCode).json(response);
}

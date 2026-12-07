import { NextFunction, Request, Response } from 'express';
import { ZodType, ZodTypeDef } from 'zod';

export interface ValidationSchemas<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown,
> {
  body?: ZodType<TBody, ZodTypeDef, unknown>;
  query?: ZodType<TQuery, ZodTypeDef, unknown>;
  params?: ZodType<TParams, ZodTypeDef, unknown>;
}

export function validate<TBody = unknown, TQuery = unknown, TParams = unknown>(
  schemas: ValidationSchemas<TBody, TQuery, TParams>
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as Request['query'];
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as Request['params'];
      }
      next();
    } catch (error: unknown) {
      next(error);
    }
  };
}

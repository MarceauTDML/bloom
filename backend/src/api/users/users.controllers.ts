import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { usersService } from './users.services';
import {
  CreateUserInput,
  DirectoryQuery,
  ListAuditLogsQuery,
  ListUsersQuery,
  UpdateUserInput,
  UpdateUserRoleInput,
  UserIdParam,
} from './users.validators';

export const usersController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListUsersQuery;
      const { items, total } = await usersService.listUsers(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async directory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as DirectoryQuery;
      const users = await usersService.getDirectory(query);
      sendSuccess(res, users);
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as UserIdParam;
      const user = await usersService.getUserById(id);
      sendSuccess(res, user);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateUserInput;
      const created = await usersService.createUser(body);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as UserIdParam;
      const body = req.body as UpdateUserInput;
      const updated = await usersService.updateUser(id, body, req.user.id);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async updateRole(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as UserIdParam;
      const body = req.body as UpdateUserRoleInput;
      const updated = await usersService.updateUserRole(id, body, req.user.id, req.ip ?? null);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as UserIdParam;
      await usersService.deleteUser(id, req.user.id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },

  async listAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListAuditLogsQuery;
      const { items, total } = await usersService.listAuditLogs(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },
};

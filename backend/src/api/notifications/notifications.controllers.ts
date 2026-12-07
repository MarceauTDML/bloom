import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { notificationsService } from './notifications.services';
import {
  ListNotificationsQuery,
  NotificationIdParam,
} from './notifications.validators';

export const notificationsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const query = req.query as unknown as ListNotificationsQuery;
      const { items, total } = await notificationsService.listForUser(req.user.id, query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async unreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const result = await notificationsService.getUnreadCount(req.user.id);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async markAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as NotificationIdParam;
      const updated = await notificationsService.markAsRead(id, req.user.id);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async markAllAsRead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const result = await notificationsService.markAllAsRead(req.user.id);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as NotificationIdParam;
      await notificationsService.remove(id, req.user.id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

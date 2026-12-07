import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { activitiesService } from './activities.services';
import {
  ActivityIdParam,
  CreateActivityInput,
  ListActivitiesQuery,
} from './activities.validators';

export const activitiesController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListActivitiesQuery;
      const { items, total } = await activitiesService.list(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ActivityIdParam;
      const activity = await activitiesService.getById(id);
      sendSuccess(res, activity);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as CreateActivityInput;
      const created = await activitiesService.create(body, req.user.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as ActivityIdParam;
      await activitiesService.remove(id, req.user);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

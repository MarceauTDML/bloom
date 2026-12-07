import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { opportunitiesService } from './opportunities.services';
import {
  ChangeOpportunityStageInput,
  CreateOpportunityInput,
  KanbanQuery,
  ListOpportunitiesQuery,
  OpportunityIdParam,
  UpdateOpportunityInput,
} from './opportunities.validators';

export const opportunitiesController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const query = req.query as unknown as ListOpportunitiesQuery;
      const { items, total } = await opportunitiesService.list(query, req.user);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async kanban(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const query = req.query as unknown as KanbanQuery;
      const result = await opportunitiesService.getKanban(query, req.user);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as OpportunityIdParam;
      const opp = await opportunitiesService.getById(id, req.user);
      sendSuccess(res, opp);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as CreateOpportunityInput;
      const created = await opportunitiesService.create(body, req.user.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as OpportunityIdParam;
      const body = req.body as UpdateOpportunityInput;
      const updated = await opportunitiesService.update(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async changeStage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as OpportunityIdParam;
      const body = req.body as ChangeOpportunityStageInput;
      const result = await opportunitiesService.changeStage(id, body, req.user.id);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as OpportunityIdParam;
      await opportunitiesService.remove(id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

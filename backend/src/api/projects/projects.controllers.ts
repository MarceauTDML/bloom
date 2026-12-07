import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendSuccess,
} from '../../utils/response.util';
import { projectsService } from './projects.services';
import {
  CreateProjectInput,
  ListProjectsQuery,
  ProjectIdParam,
  UpdateProjectInput,
  UpdateProjectMetricsInput,
  ValidateHandoverInput,
} from './projects.validators';

export const projectsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const query = req.query as unknown as ListProjectsQuery;
      const { items, total, statusCounts } = await projectsService.list(query, req.user);
      res.status(200).json({
        success: true,
        data: items,
        statusCounts,
        meta: buildPaginationMeta(query.page, query.limit, total),
      });
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as ProjectIdParam;
      const project = await projectsService.getById(id, req.user);
      sendSuccess(res, project);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as CreateProjectInput;
      const created = await projectsService.create(body, req.user.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ProjectIdParam;
      const body = req.body as UpdateProjectInput;
      const updated = await projectsService.update(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async validateHandover(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as ProjectIdParam;
      const body = req.body as ValidateHandoverInput;
      const validated = await projectsService.validateHandover(id, body, req.user);
      sendSuccess(res, validated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async updateMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as ProjectIdParam;
      const body = req.body as UpdateProjectMetricsInput;
      const updated = await projectsService.updateMetrics(id, body, req.user.id);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ProjectIdParam;
      await projectsService.remove(id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

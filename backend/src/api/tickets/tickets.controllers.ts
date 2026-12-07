import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { ticketsService } from './tickets.services';
import {
  CreateTicketInput,
  ListTicketsQuery,
  ResolveTicketInput,
  TicketIdParam,
  UpdateTicketInput,
} from './tickets.validators';

export const ticketsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListTicketsQuery;
      const { items, total } = await ticketsService.list(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as TicketIdParam;
      const ticket = await ticketsService.getById(id);
      sendSuccess(res, ticket);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as CreateTicketInput;
      const created = await ticketsService.create(body, req.user.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as TicketIdParam;
      const body = req.body as UpdateTicketInput;
      const updated = await ticketsService.update(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async resolve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as TicketIdParam;
      const body = req.body as ResolveTicketInput;
      const resolved = await ticketsService.resolve(id, body, req.user.id);
      sendSuccess(res, resolved);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as TicketIdParam;
      await ticketsService.remove(id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

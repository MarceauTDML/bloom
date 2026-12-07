import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { quotesService } from './quotes.services';
import {
  CreateQuoteInput,
  ListQuotesQuery,
  QuoteIdParam,
  SendQuoteInput,
  UpdateQuoteInput,
  UpdateQuoteStatusInput,
} from './quotes.validators';

export const quotesController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListQuotesQuery;
      const { items, total } = await quotesService.list(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as QuoteIdParam;
      const quote = await quotesService.getById(id);
      sendSuccess(res, quote);
    } catch (error: unknown) {
      next(error);
    }
  },

  async getPdf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as QuoteIdParam;
      const { reference, buffer } = await quotesService.generatePdfBuffer(id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${reference}.pdf"`);
      res.status(200).send(buffer);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateQuoteInput;
      const created = await quotesService.create(body);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as QuoteIdParam;
      const body = req.body as UpdateQuoteInput;
      const updated = await quotesService.update(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async send(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as QuoteIdParam;
      const body = req.body as SendQuoteInput;
      const sent = await quotesService.sendQuote(id, body, req.user.id);
      sendSuccess(res, sent);
    } catch (error: unknown) {
      next(error);
    }
  },

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as QuoteIdParam;
      const body = req.body as UpdateQuoteStatusInput;
      const updated = await quotesService.updateStatus(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as QuoteIdParam;
      await quotesService.remove(id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

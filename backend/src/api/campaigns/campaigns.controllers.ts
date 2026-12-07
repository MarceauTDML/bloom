import { NextFunction, Request, Response } from 'express';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { campaignsService } from './campaigns.services';
import {
  CampaignIdParam,
  CreateCampaignInput,
  ListCampaignsQuery,
  UpdateCampaignInput,
} from './campaigns.validators';

export const campaignsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListCampaignsQuery;
      const { items, total } = await campaignsService.list(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as CampaignIdParam;
      const campaign = await campaignsService.getById(id);
      sendSuccess(res, campaign);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateCampaignInput;
      const created = await campaignsService.create(body);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as CampaignIdParam;
      const body = req.body as UpdateCampaignInput;
      const updated = await campaignsService.update(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as CampaignIdParam;
      await campaignsService.remove(id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

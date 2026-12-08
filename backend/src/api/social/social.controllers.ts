import { NextFunction, Request, Response } from 'express';
import { sendCreated, sendSuccess } from '../../utils/response.util';
import { socialService } from './social.services';
import {
  CreateSocialPublicationInput,
  ListSocialCampaignsQuery,
  ListSocialPublicationsQuery,
  SocialClientIdParam,
  SocialOverviewQuery,
  SocialPublicationIdParam,
  UpdateSocialPublicationStatusInput,
} from './social.validators';

export const socialController = {
  async getOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { clientId } = req.query as unknown as SocialOverviewQuery;
      const result = await socialService.getOverview(clientId);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async getClientDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { clientId } = req.params as unknown as SocialClientIdParam;
      const result = await socialService.getClientDetail(clientId);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async listPublications(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListSocialPublicationsQuery;
      const items = await socialService.listPublications(query);
      sendSuccess(res, items);
    } catch (error: unknown) {
      next(error);
    }
  },

  async createPublication(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateSocialPublicationInput;
      const created = await socialService.createPublication(body, req.user!.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async updatePublicationStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params as unknown as SocialPublicationIdParam;
      const body = req.body as UpdateSocialPublicationStatusInput;
      const updated = await socialService.updatePublicationStatus(id, body, req.user!.id);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async listCampaigns(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListSocialCampaignsQuery;
      const result = await socialService.listCampaigns(query);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async getStagingData(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await socialService.getStagingData();
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },
};

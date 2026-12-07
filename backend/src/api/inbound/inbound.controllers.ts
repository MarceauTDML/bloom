import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import { sendCreated, sendSuccess } from '../../utils/response.util';
import { inboundService } from './inbound.services';
import { CaptureLeadInput, ImportCsvQuery } from './inbound.validators';

export const inboundController = {
  async listCampaigns(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const campaigns = await inboundService.listPublicCampaigns();
      sendSuccess(res, campaigns);
    } catch (error: unknown) {
      next(error);
    }
  },

  async captureLead(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CaptureLeadInput;
      const result = await inboundService.capturePublicLead(body);
      if (result.deduplicated) {
        sendSuccess(res, result, 200);
        return;
      }
      sendCreated(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async importCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const query = req.query as unknown as ImportCsvQuery;
      const report = await inboundService.importCsv(req.file, query, req.user.id);
      sendSuccess(res, report, 200);
    } catch (error: unknown) {
      next(error);
    }
  },
};

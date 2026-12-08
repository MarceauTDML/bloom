import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import { sendSuccess } from '../../utils/response.util';
import { dashboardService } from './dashboard.services';
import { DashboardSummaryQuery } from './dashboard.validators';

export const dashboardController = {
  async summary(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const query = req.query as unknown as DashboardSummaryQuery;
      const result = await dashboardService.getSummary(query, req.user);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },
};

import { AuditAction, UserRole } from '@prisma/client';
import { NextFunction, Request, Response, Router } from 'express';
import { runContractAlertsJob } from '../../jobs/contract-alerts.job';
import { runQuoteRemindersJob } from '../../jobs/quote-reminders.job';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { sendSuccess } from '../../utils/response.util';

const router = Router();

router.use(authMiddleware, requireRoles(UserRole.ADMIN));

router.post(
  '/jobs/run-reminders',
  auditLog('SystemJob', AuditAction.UPDATE, () => 'quote-reminders'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await runQuoteRemindersJob();
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  }
);

router.post(
  '/jobs/run-contract-alerts',
  auditLog('SystemJob', AuditAction.UPDATE, () => 'contract-alerts'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await runContractAlertsJob();
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  }
);

export default router;

import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { dashboardController } from './dashboard.controllers';
import { dashboardSummaryQuerySchema } from './dashboard.validators';

const router = Router();

router.use(authMiddleware);

router.get(
  '/summary',
  validate({ query: dashboardSummaryQuerySchema }),
  dashboardController.summary
);

export default router;

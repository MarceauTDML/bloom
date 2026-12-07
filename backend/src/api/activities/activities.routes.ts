import { AuditAction } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { activitiesController } from './activities.controllers';
import {
  activityIdParamSchema,
  createActivitySchema,
  listActivitiesQuerySchema,
} from './activities.validators';

const router = Router();

router.use(authMiddleware);

router.get(
  '/',
  validate({ query: listActivitiesQuerySchema }),
  activitiesController.list
);
router.get(
  '/:id',
  validate({ params: activityIdParamSchema }),
  activitiesController.getById
);
router.post(
  '/',
  validate({ body: createActivitySchema }),
  auditLog('Activity', AuditAction.CREATE),
  activitiesController.create
);
router.delete(
  '/:id',
  validate({ params: activityIdParamSchema }),
  auditLog('Activity', AuditAction.DELETE),
  activitiesController.remove
);

export default router;

import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { opportunitiesController } from './opportunities.controllers';
import {
  changeOpportunityStageSchema,
  createOpportunitySchema,
  kanbanQuerySchema,
  listOpportunitiesQuerySchema,
  opportunityIdParamSchema,
  updateOpportunitySchema,
} from './opportunities.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listOpportunitiesQuerySchema }), opportunitiesController.list);
router.get('/kanban', validate({ query: kanbanQuerySchema }), opportunitiesController.kanban);
router.get('/:id', validate({ params: opportunityIdParamSchema }), opportunitiesController.getById);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ body: createOpportunitySchema }),
  auditLog('Opportunity', AuditAction.CREATE),
  opportunitiesController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: opportunityIdParamSchema, body: updateOpportunitySchema }),
  auditLog('Opportunity', AuditAction.UPDATE),
  opportunitiesController.update
);

router.patch(
  '/:id/stage',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: opportunityIdParamSchema, body: changeOpportunityStageSchema }),
  auditLog('Opportunity', AuditAction.STAGE_TRANSITION),
  opportunitiesController.changeStage
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: opportunityIdParamSchema }),
  auditLog('Opportunity', AuditAction.SOFT_DELETE),
  opportunitiesController.remove
);

export default router;

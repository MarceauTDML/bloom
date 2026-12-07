import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { projectsController } from './projects.controllers';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
  updateProjectMetricsSchema,
  updateProjectSchema,
  validateHandoverSchema,
} from './projects.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listProjectsQuerySchema }), projectsController.list);
router.get('/:id', validate({ params: projectIdParamSchema }), projectsController.getById);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ body: createProjectSchema }),
  auditLog('Project', AuditAction.CREATE),
  projectsController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: projectIdParamSchema, body: updateProjectSchema }),
  auditLog('Project', AuditAction.UPDATE),
  projectsController.update
);

router.post(
  '/:id/validate-handover',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: projectIdParamSchema, body: validateHandoverSchema }),
  auditLog('Project', AuditAction.STAGE_TRANSITION),
  projectsController.validateHandover
);

router.patch(
  '/:id/metrics',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: projectIdParamSchema, body: updateProjectMetricsSchema }),
  auditLog('Project', AuditAction.UPDATE),
  projectsController.updateMetrics
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: projectIdParamSchema }),
  auditLog('Project', AuditAction.SOFT_DELETE),
  projectsController.remove
);

export default router;

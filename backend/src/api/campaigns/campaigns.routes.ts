import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { campaignsController } from './campaigns.controllers';
import {
  campaignIdParamSchema,
  createCampaignSchema,
  listCampaignsQuerySchema,
  updateCampaignSchema,
} from './campaigns.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listCampaignsQuerySchema }), campaignsController.list);
router.get('/:id', validate({ params: campaignIdParamSchema }), campaignsController.getById);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING),
  validate({ body: createCampaignSchema }),
  auditLog('Campaign', AuditAction.CREATE),
  campaignsController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING),
  validate({ params: campaignIdParamSchema, body: updateCampaignSchema }),
  auditLog('Campaign', AuditAction.UPDATE),
  campaignsController.update
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING),
  validate({ params: campaignIdParamSchema }),
  auditLog('Campaign', AuditAction.DELETE),
  campaignsController.remove
);

export default router;

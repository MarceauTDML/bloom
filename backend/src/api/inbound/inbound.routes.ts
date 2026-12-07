import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { publicInboundRateLimiter } from '../../middlewares/rateLimiter.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { uploadCsv } from '../../middlewares/upload.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { inboundController } from './inbound.controllers';
import { captureLeadSchema, importCsvQuerySchema } from './inbound.validators';

const router = Router();

router.get('/campaigns', inboundController.listCampaigns);

router.post(
  '/leads',
  publicInboundRateLimiter,
  validate({ body: captureLeadSchema }),
  inboundController.captureLead
);

router.post(
  '/import',
  authMiddleware,
  requireRoles(UserRole.ADMIN, UserRole.MARKETING, UserRole.SALES),
  uploadCsv.single('file'),
  validate({ query: importCsvQuerySchema }),
  auditLog('Contact', AuditAction.CREATE),
  inboundController.importCsv
);

export default router;

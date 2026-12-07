import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { quotesController } from './quotes.controllers';
import {
  createQuoteSchema,
  listQuotesQuerySchema,
  quoteIdParamSchema,
  sendQuoteSchema,
  updateQuoteSchema,
  updateQuoteStatusSchema,
} from './quotes.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listQuotesQuerySchema }), quotesController.list);
router.get('/:id', validate({ params: quoteIdParamSchema }), quotesController.getById);
router.get('/:id/pdf', validate({ params: quoteIdParamSchema }), quotesController.getPdf);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ body: createQuoteSchema }),
  auditLog('Quote', AuditAction.CREATE),
  quotesController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: quoteIdParamSchema, body: updateQuoteSchema }),
  auditLog('Quote', AuditAction.UPDATE),
  quotesController.update
);

router.post(
  '/:id/send',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: quoteIdParamSchema, body: sendQuoteSchema }),
  auditLog('Quote', AuditAction.UPDATE),
  quotesController.send
);

router.patch(
  '/:id/status',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: quoteIdParamSchema, body: updateQuoteStatusSchema }),
  auditLog('Quote', AuditAction.UPDATE),
  quotesController.updateStatus
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: quoteIdParamSchema }),
  auditLog('Quote', AuditAction.DELETE),
  quotesController.remove
);

export default router;

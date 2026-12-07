import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { contactsController } from './contacts.controllers';
import {
  contactIdParamSchema,
  createContactSchema,
  listContactsQuerySchema,
  qualifyContactSchema,
  updateContactSchema,
} from './contacts.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listContactsQuerySchema }), contactsController.list);
router.get('/:id', validate({ params: contactIdParamSchema }), contactsController.getById);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING, UserRole.SALES),
  validate({ body: createContactSchema }),
  auditLog('Contact', AuditAction.CREATE),
  contactsController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING, UserRole.SALES),
  validate({ params: contactIdParamSchema, body: updateContactSchema }),
  auditLog('Contact', AuditAction.UPDATE),
  contactsController.update
);

router.post(
  '/:id/qualify',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING, UserRole.SALES),
  validate({ params: contactIdParamSchema, body: qualifyContactSchema }),
  auditLog('Contact', AuditAction.UPDATE),
  contactsController.qualify
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING),
  validate({ params: contactIdParamSchema }),
  auditLog('Contact', AuditAction.SOFT_DELETE),
  contactsController.remove
);

export default router;

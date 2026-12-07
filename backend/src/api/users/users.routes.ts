import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { usersController } from './users.controllers';
import {
  createUserSchema,
  directoryQuerySchema,
  listAuditLogsQuerySchema,
  listUsersQuerySchema,
  updateUserRoleSchema,
  updateUserSchema,
  userIdParamSchema,
} from './users.validators';

const router = Router();

router.use(authMiddleware);

router.get('/directory', validate({ query: directoryQuerySchema }), usersController.directory);

router.get(
  '/audit-logs',
  requireRoles(UserRole.ADMIN),
  validate({ query: listAuditLogsQuerySchema }),
  usersController.listAuditLogs
);

router.get(
  '/',
  requireRoles(UserRole.ADMIN),
  validate({ query: listUsersQuerySchema }),
  usersController.list
);

router.get(
  '/:id',
  requireRoles(UserRole.ADMIN),
  validate({ params: userIdParamSchema }),
  usersController.getById
);

router.post(
  '/',
  requireRoles(UserRole.ADMIN),
  validate({ body: createUserSchema }),
  auditLog('User', AuditAction.CREATE),
  usersController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN),
  validate({ params: userIdParamSchema, body: updateUserSchema }),
  auditLog('User', AuditAction.UPDATE),
  usersController.update
);

router.patch(
  '/:id/role',
  requireRoles(UserRole.ADMIN),
  validate({ params: userIdParamSchema, body: updateUserRoleSchema }),
  usersController.updateRole
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN),
  validate({ params: userIdParamSchema }),
  auditLog('User', AuditAction.SOFT_DELETE),
  usersController.remove
);

export default router;

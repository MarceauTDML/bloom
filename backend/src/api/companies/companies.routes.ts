import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { companiesController } from './companies.controllers';
import {
  companyIdParamSchema,
  createCompanySchema,
  listCompaniesQuerySchema,
  updateCompanySchema,
} from './companies.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listCompaniesQuerySchema }), companiesController.list);
router.get('/:id', validate({ params: companyIdParamSchema }), companiesController.getById);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ body: createCompanySchema }),
  auditLog('Company', AuditAction.CREATE),
  companiesController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES, UserRole.MARKETING),
  validate({ params: companyIdParamSchema, body: updateCompanySchema }),
  auditLog('Company', AuditAction.UPDATE),
  companiesController.update
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN),
  validate({ params: companyIdParamSchema }),
  auditLog('Company', AuditAction.SOFT_DELETE),
  companiesController.remove
);

export default router;

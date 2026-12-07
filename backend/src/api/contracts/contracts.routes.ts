import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { contractsController } from './contracts.controllers';
import {
  contractIdParamSchema,
  createContractSchema,
  listContractsQuerySchema,
  renewProposalSchema,
  updateContractSchema,
} from './contracts.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listContractsQuerySchema }), contractsController.list);
router.get('/:id', validate({ params: contractIdParamSchema }), contractsController.getById);
router.get(
  '/:id/recap-pdf',
  validate({ params: contractIdParamSchema }),
  contractsController.getRecapPdf
);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ body: createContractSchema }),
  auditLog('Contract', AuditAction.CREATE),
  contractsController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: contractIdParamSchema, body: updateContractSchema }),
  auditLog('Contract', AuditAction.UPDATE),
  contractsController.update
);

router.post(
  '/:id/renew-proposal',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: contractIdParamSchema, body: renewProposalSchema }),
  auditLog('Contract', AuditAction.UPDATE),
  contractsController.renewProposal
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.SALES),
  validate({ params: contractIdParamSchema }),
  auditLog('Contract', AuditAction.DELETE),
  contractsController.remove
);

export default router;

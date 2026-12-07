import { AuditAction, UserRole } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { ticketsController } from './tickets.controllers';
import {
  createTicketSchema,
  listTicketsQuerySchema,
  resolveTicketSchema,
  ticketIdParamSchema,
  updateTicketSchema,
} from './tickets.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listTicketsQuerySchema }), ticketsController.list);
router.get('/:id', validate({ params: ticketIdParamSchema }), ticketsController.getById);

router.post(
  '/',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY, UserRole.SALES),
  validate({ body: createTicketSchema }),
  auditLog('SupportTicket', AuditAction.CREATE),
  ticketsController.create
);

router.patch(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: ticketIdParamSchema, body: updateTicketSchema }),
  auditLog('SupportTicket', AuditAction.UPDATE),
  ticketsController.update
);

router.patch(
  '/:id/resolve',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: ticketIdParamSchema, body: resolveTicketSchema }),
  auditLog('SupportTicket', AuditAction.UPDATE),
  ticketsController.resolve
);

router.delete(
  '/:id',
  requireRoles(UserRole.ADMIN, UserRole.DELIVERY),
  validate({ params: ticketIdParamSchema }),
  auditLog('SupportTicket', AuditAction.DELETE),
  ticketsController.remove
);

export default router;

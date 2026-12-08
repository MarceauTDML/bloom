import { AuditAction } from '@prisma/client';
import { Router } from 'express';
import { auditLog } from '../../middlewares/audit.middleware';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { uploadDocument } from '../../middlewares/upload.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { documentsController } from './documents.controllers';
import {
  documentIdParamSchema,
  listDocumentsQuerySchema,
  uploadDocumentBodySchema,
} from './documents.validators';

const router = Router();

router.use(authMiddleware);

router.get('/', validate({ query: listDocumentsQuerySchema }), documentsController.list);

router.post(
  '/',
  uploadDocument.single('file'),
  validate({ body: uploadDocumentBodySchema }),
  auditLog('Document', AuditAction.CREATE),
  documentsController.upload
);

router.get(
  '/:id/download',
  validate({ params: documentIdParamSchema }),
  documentsController.download
);

router.delete(
  '/:id',
  validate({ params: documentIdParamSchema }),
  auditLog('Document', AuditAction.DELETE),
  documentsController.remove
);

export default router;

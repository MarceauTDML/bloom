import { UserRole } from '@prisma/client';
import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { requireRoles } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { socialController } from './social.controllers';
import {
  createSocialPublicationSchema,
  listSocialCampaignsQuerySchema,
  listSocialPublicationsQuerySchema,
  socialClientIdParamSchema,
  socialOverviewQuerySchema,
  socialPublicationIdParamSchema,
  updateSocialPublicationStatusSchema,
} from './social.validators';

const router = Router();

router.use(authMiddleware);

router.get(
  '/overview',
  validate({ query: socialOverviewQuerySchema }),
  socialController.getOverview
);

router.get(
  '/clients/:clientId',
  validate({ params: socialClientIdParamSchema }),
  socialController.getClientDetail
);

router.get(
  '/publications',
  validate({ query: listSocialPublicationsQuerySchema }),
  socialController.listPublications
);

router.post(
  '/publications',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING, UserRole.SALES),
  validate({ body: createSocialPublicationSchema }),
  socialController.createPublication
);

router.patch(
  '/publications/:id/status',
  requireRoles(UserRole.ADMIN, UserRole.MARKETING, UserRole.SALES),
  validate({ params: socialPublicationIdParamSchema, body: updateSocialPublicationStatusSchema }),
  socialController.updatePublicationStatus
);

router.get(
  '/campaigns',
  validate({ query: listSocialCampaignsQuerySchema }),
  socialController.listCampaigns
);

router.get('/staging', socialController.getStagingData);

export default router;

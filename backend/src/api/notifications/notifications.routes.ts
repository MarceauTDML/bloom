import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { notificationsController } from './notifications.controllers';
import {
  listNotificationsQuerySchema,
  notificationIdParamSchema,
} from './notifications.validators';

const router = Router();

router.use(authMiddleware);

router.get(
  '/',
  validate({ query: listNotificationsQuerySchema }),
  notificationsController.list
);
router.get('/unread-count', notificationsController.unreadCount);
router.patch('/read-all', notificationsController.markAllAsRead);
router.patch(
  '/:id/read',
  validate({ params: notificationIdParamSchema }),
  notificationsController.markAsRead
);
router.delete(
  '/:id',
  validate({ params: notificationIdParamSchema }),
  notificationsController.remove
);

export default router;

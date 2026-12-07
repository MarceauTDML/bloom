import { Router } from 'express';
import { authMiddleware, optionalAuthMiddleware } from '../../middlewares/auth.middleware';
import { authRateLimiter } from '../../middlewares/rateLimiter.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { authController } from './auth.controllers';
import {
  changePasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
} from './auth.validators';

const router = Router();

router.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);
router.post('/refresh', authRateLimiter, validate({ body: refreshSchema }), authController.refresh);
router.post('/logout', optionalAuthMiddleware, validate({ body: logoutSchema }), authController.logout);
router.get('/me', authMiddleware, authController.me);
router.patch(
  '/me/password',
  authMiddleware,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

export default router;

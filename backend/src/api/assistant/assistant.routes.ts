import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { assistantController } from './assistant.controllers';
import { assistantChatSchema } from './assistant.validators';

const router = Router();

router.use(authMiddleware);

router.get('/status', assistantController.getStatus);
router.post('/chat', validate({ body: assistantChatSchema }), assistantController.chat);

export default router;

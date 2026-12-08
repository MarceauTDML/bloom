import { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/response.util';
import { assistantService } from './assistant.services';
import { AssistantChatInput } from './assistant.validators';

export const assistantController = {
  getStatus(_req: Request, res: Response): void {
    sendSuccess(res, assistantService.getStatus());
  },

  async chat(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as AssistantChatInput;
      const result = await assistantService.chat(body, req.user!);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },
};

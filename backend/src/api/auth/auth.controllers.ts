import { CookieOptions, NextFunction, Request, Response } from 'express';
import { env } from '../../config/env.config';
import { AppError } from '../../types/api.types';
import { sendSuccess } from '../../utils/response.util';
import { authService } from './auth.services';
import { ChangePasswordInput, LoginInput, LogoutInput, RefreshInput } from './auth.validators';

const REFRESH_COOKIE_NAME = 'bloom_refresh_token';

function getRefreshCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export const authController = {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as LoginInput;
      const result = await authService.login(body, {
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      });
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as RefreshInput;
      const result = await authService.refresh(body, {
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      });
      res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as LogoutInput;
      const result = await authService.logout(body, req.user?.id);
      res.clearCookie(REFRESH_COOKIE_NAME, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/api/v1/auth',
      });
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const profile = await authService.getMe(req.user.id);
      sendSuccess(res, profile);
    } catch (error: unknown) {
      next(error);
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as ChangePasswordInput;
      const result = await authService.changePassword(req.user.id, body);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },
};

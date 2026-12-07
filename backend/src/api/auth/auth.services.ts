import crypto from 'node:crypto';
import * as argon2 from 'argon2';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.config';
import { AppError } from '../../types/api.types';
import { JwtAccessPayload, JwtRefreshPayload } from '../../types/auth.types';
import { authRepo, PublicUserRecord } from './auth.repo';
import { ChangePasswordInput, LoginInput, LogoutInput, RefreshInput } from './auth.validators';

export interface AuthTokensResponse {
  user: PublicUserRecord;
  accessToken: string;
  refreshToken: string;
}

export interface RequestMetadata {
  ipAddress: string | null;
  userAgent: string | null;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDurationToMs(duration: string): number {
  const match = /^(\d+)([smhd])$/.exec(duration.trim());
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * (multipliers[unit ?? 'd'] ?? 86400000);
}

function signAccessToken(user: PublicUserRecord): string {
  const payload: JwtAccessPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    department: user.department,
    type: 'access',
  };
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
}

function signRefreshToken(userId: string, tokenId: string): string {
  const payload: JwtRefreshPayload = {
    sub: userId,
    tokenId,
    type: 'refresh',
  };
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, options);
}

function stripAuthFields(record: PublicUserRecord & { passwordHash?: string; isDeleted?: boolean }): PublicUserRecord {
  return {
    id: record.id,
    email: record.email,
    firstName: record.firstName,
    lastName: record.lastName,
    avatarUrl: record.avatarUrl,
    jobTitle: record.jobTitle,
    role: record.role,
    department: record.department,
    isActive: record.isActive,
    notifyEmailAlerts: record.notifyEmailAlerts,
    notifyInApp: record.notifyInApp,
    lastLoginAt: record.lastLoginAt,
    createdAt: record.createdAt,
  };
}

export const authService = {
  async login(input: LoginInput, meta: RequestMetadata): Promise<AuthTokensResponse> {
    const user = await authRepo.findUserByEmailForAuth(input.email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Identifiants invalides.');
    }

    if (!user.isActive) {
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Ce compte collaborateur est désactivé.');
    }

    const passwordMatches = await argon2.verify(user.passwordHash, input.password);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Identifiants invalides.');
    }

    const publicUser = stripAuthFields(user);
    const tokenId = crypto.randomUUID();
    const accessToken = signAccessToken(publicUser);
    const refreshToken = signRefreshToken(publicUser.id, tokenId);
    const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

    await authRepo.recordLoginSuccess({
      userId: publicUser.id,
      tokenId,
      tokenHash: hashToken(refreshToken),
      expiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });

    return {
      user: publicUser,
      accessToken,
      refreshToken,
    };
  },

  async refresh(input: RefreshInput, meta: RequestMetadata): Promise<AuthTokensResponse> {
    let decoded: unknown;
    try {
      decoded = jwt.verify(input.refreshToken, env.JWT_REFRESH_SECRET);
    } catch {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token invalide ou expiré.');
    }

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      !('sub' in decoded) ||
      !('tokenId' in decoded) ||
      !('type' in decoded) ||
      decoded.type !== 'refresh' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.tokenId !== 'string'
    ) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Payload du refresh token invalide.');
    }

    const tokenHash = hashToken(input.refreshToken);
    const storedToken = await authRepo.findRefreshTokenByHash(tokenHash);

    if (!storedToken) {
      throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token introuvable.');
    }

    // Détection de réutilisation d'un refresh token déjà consommé -> révocation globale
    if (storedToken.revoked) {
      await authRepo.revokeAllUserRefreshTokens(storedToken.userId);
      throw new AppError(
        401,
        'REFRESH_TOKEN_REUSED',
        'Réutilisation suspecte de refresh token détectée. Toutes les sessions ont été révoquées.'
      );
    }

    if (storedToken.expiresAt.getTime() <= Date.now()) {
      await authRepo.revokeRefreshTokenByHash(tokenHash);
      throw new AppError(401, 'REFRESH_TOKEN_EXPIRED', 'Le refresh token a expiré.');
    }

    if (storedToken.user.isDeleted || !storedToken.user.isActive) {
      await authRepo.revokeAllUserRefreshTokens(storedToken.userId);
      throw new AppError(403, 'ACCOUNT_DISABLED', 'Ce compte collaborateur est désactivé.');
    }

    const publicUser = stripAuthFields(storedToken.user);
    const newTokenId = crypto.randomUUID();
    const newAccessToken = signAccessToken(publicUser);
    const newRefreshToken = signRefreshToken(publicUser.id, newTokenId);
    const expiresAt = new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN));

    await authRepo.rotateRefreshToken({
      oldTokenId: storedToken.id,
      newTokenId,
      newTokenHash: hashToken(newRefreshToken),
      userId: publicUser.id,
      expiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });

    return {
      user: publicUser,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  },

  async logout(input: LogoutInput, userId?: string): Promise<{ loggedOut: true }> {
    if (input.allDevices && userId) {
      await authRepo.revokeAllUserRefreshTokens(userId);
    } else if (input.refreshToken) {
      await authRepo.revokeRefreshTokenByHash(hashToken(input.refreshToken));
    } else if (userId) {
      await authRepo.revokeAllUserRefreshTokens(userId);
    }
    return { loggedOut: true };
  },

  async getMe(userId: string): Promise<PublicUserRecord & { unreadNotificationsCount: number }> {
    const [user, unreadNotificationsCount] = await Promise.all([
      authRepo.findPublicUserById(userId),
      authRepo.countUnreadNotifications(userId),
    ]);

    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Utilisateur introuvable.');
    }

    return {
      ...user,
      unreadNotificationsCount,
    };
  },

  async changePassword(userId: string, input: ChangePasswordInput): Promise<{ updated: true }> {
    const user = await authRepo.findUserByIdForAuth(userId);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Utilisateur introuvable.');
    }

    const currentMatches = await argon2.verify(user.passwordHash, input.currentPassword);
    if (!currentMatches) {
      throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Le mot de passe actuel est incorrect.');
    }

    const newHash = await argon2.hash(input.newPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    await authRepo.updatePasswordAndRevokeTokens(userId, newHash);
    return { updated: true };
  },
};

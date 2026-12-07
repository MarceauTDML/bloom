import { AuditAction, Department, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';

export interface PublicUserRecord {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  jobTitle: string;
  role: UserRole;
  department: Department;
  isActive: boolean;
  notifyEmailAlerts: boolean;
  notifyInApp: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface AuthUserRecord extends PublicUserRecord {
  passwordHash: string;
  isDeleted: boolean;
}

const publicUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
  jobTitle: true,
  role: true,
  department: true,
  isActive: true,
  notifyEmailAlerts: true,
  notifyInApp: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export const authRepo = {
  async findUserByEmailForAuth(email: string): Promise<AuthUserRecord | null> {
    return prisma.user.findFirst({
      where: { email, isDeleted: false },
      select: {
        ...publicUserSelect,
        passwordHash: true,
        isDeleted: true,
      },
    });
  },

  async findUserByIdForAuth(userId: string): Promise<AuthUserRecord | null> {
    return prisma.user.findFirst({
      where: { id: userId, isDeleted: false },
      select: {
        ...publicUserSelect,
        passwordHash: true,
        isDeleted: true,
      },
    });
  },

  async findPublicUserById(userId: string): Promise<PublicUserRecord | null> {
    return prisma.user.findFirst({
      where: { id: userId, isDeleted: false },
      select: publicUserSelect,
    });
  },

  async countUnreadNotifications(userId: string): Promise<number> {
    return prisma.notification.count({
      where: { userId, isRead: false },
    });
  },

  async recordLoginSuccess(params: {
    userId: string;
    tokenId: string;
    tokenHash: string;
    expiresAt: Date;
    userAgent: string | null;
    ipAddress: string | null;
  }): Promise<void> {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: params.userId },
        data: { lastLoginAt: new Date() },
      }),
      prisma.refreshToken.create({
        data: {
          id: params.tokenId,
          tokenHash: params.tokenHash,
          userId: params.userId,
          userAgent: params.userAgent,
          ipAddress: params.ipAddress,
          expiresAt: params.expiresAt,
        },
      }),
      prisma.auditLog.create({
        data: {
          entityType: 'User',
          entityId: params.userId,
          action: AuditAction.LOGIN,
          ipAddress: params.ipAddress,
          actorId: params.userId,
        },
      }),
    ]);
  },

  async findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            ...publicUserSelect,
            isDeleted: true,
          },
        },
      },
    });
  },

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { userId, revoked: false },
      data: { revoked: true },
    });
  },

  async revokeRefreshTokenByHash(tokenHash: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revoked: false },
      data: { revoked: true },
    });
  },

  async rotateRefreshToken(params: {
    oldTokenId: string;
    newTokenId: string;
    newTokenHash: string;
    userId: string;
    expiresAt: Date;
    userAgent: string | null;
    ipAddress: string | null;
  }): Promise<void> {
    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: params.oldTokenId },
        data: { revoked: true },
      }),
      prisma.refreshToken.create({
        data: {
          id: params.newTokenId,
          tokenHash: params.newTokenHash,
          userId: params.userId,
          userAgent: params.userAgent,
          ipAddress: params.ipAddress,
          expiresAt: params.expiresAt,
        },
      }),
    ]);
  },

  async updatePasswordAndRevokeTokens(userId: string, passwordHash: string): Promise<void> {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      }),
      prisma.refreshToken.updateMany({
        where: { userId, revoked: false },
        data: { revoked: true },
      }),
    ]);
  },
};

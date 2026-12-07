import { AuditAction, Department, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import {
  DirectoryQuery,
  ListAuditLogsQuery,
  ListUsersQuery,
} from './users.validators';

export const safeUserSelect = {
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
  updatedAt: true,
} satisfies Prisma.UserSelect;

export const directoryUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
  jobTitle: true,
  role: true,
  department: true,
} satisfies Prisma.UserSelect;

export const usersRepo = {
  async findManyPaginated(query: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {
      isDeleted: false,
      ...(query.role ? { role: query.role } : {}),
      ...(query.department ? { department: query.department } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { jobTitle: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: safeUserSelect,
        orderBy: [{ role: 'asc' }, { lastName: 'asc' }, { firstName: 'asc' }],
        skip,
        take: query.limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  async findDirectory(query: DirectoryQuery) {
    return prisma.user.findMany({
      where: {
        isDeleted: false,
        isActive: true,
        ...(query.role ? { role: query.role } : {}),
        ...(query.department ? { department: query.department } : {}),
      },
      select: directoryUserSelect,
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });
  },

  async findById(id: string) {
    return prisma.user.findFirst({
      where: { id, isDeleted: false },
      select: safeUserSelect,
    });
  },

  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, isDeleted: true },
    });
  },

  async create(data: Prisma.UserCreateInput) {
    return prisma.user.create({
      data,
      select: safeUserSelect,
    });
  },

  async update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({
      where: { id },
      data,
      select: safeUserSelect,
    });
  },

  async updateRoleWithAudit(params: {
    targetUserId: string;
    actorId: string;
    ipAddress: string | null;
    oldRole: UserRole;
    oldDepartment: Department;
    newRole: UserRole;
    newDepartment: Department;
  }) {
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: params.targetUserId },
        data: {
          role: params.newRole,
          department: params.newDepartment,
        },
        select: safeUserSelect,
      }),
      prisma.auditLog.create({
        data: {
          entityType: 'User',
          entityId: params.targetUserId,
          action: AuditAction.ROLE_CHANGE,
          oldValues: {
            role: params.oldRole,
            department: params.oldDepartment,
          },
          newValues: {
            role: params.newRole,
            department: params.newDepartment,
          },
          ipAddress: params.ipAddress,
          actorId: params.actorId,
        },
      }),
    ]);

    return updatedUser;
  },

  async softDelete(id: string): Promise<void> {
    await prisma.$transaction([
      prisma.user.update({
        where: { id },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          isActive: false,
        },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: id, revoked: false },
        data: { revoked: true },
      }),
    ]);
  },

  async findAuditLogsPaginated(query: ListAuditLogsQuery) {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.entityType ? { entityType: query.entityType } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          actor: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return { items, total };
  },
};

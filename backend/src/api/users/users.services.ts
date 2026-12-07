import * as argon2 from 'argon2';
import { AppError } from '../../types/api.types';
import { usersRepo } from './users.repo';
import {
  CreateUserInput,
  DirectoryQuery,
  ListAuditLogsQuery,
  ListUsersQuery,
  UpdateUserInput,
  UpdateUserRoleInput,
} from './users.validators';

export const usersService = {
  async listUsers(query: ListUsersQuery) {
    return usersRepo.findManyPaginated(query);
  },

  async getDirectory(query: DirectoryQuery) {
    return usersRepo.findDirectory(query);
  },

  async getUserById(id: string) {
    const user = await usersRepo.findById(id);
    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Collaborateur introuvable.');
    }
    return user;
  },

  async createUser(input: CreateUserInput) {
    const existing = await usersRepo.findByEmail(input.email);
    if (existing) {
      throw new AppError(
        409,
        'EMAIL_ALREADY_EXISTS',
        'Un compte collaborateur avec cet email existe déjà.'
      );
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });

    return usersRepo.create({
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      jobTitle: input.jobTitle,
      role: input.role,
      department: input.department,
      isActive: input.isActive,
      avatarUrl: input.avatarUrl ?? null,
      notifyEmailAlerts: input.notifyEmailAlerts,
      notifyInApp: input.notifyInApp,
    });
  },

  async updateUser(id: string, input: UpdateUserInput, currentUserId: string) {
    const existing = await usersRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Collaborateur introuvable.');
    }

    if (id === currentUserId && input.isActive === false) {
      throw new AppError(
        400,
        'CANNOT_DEACTIVATE_SELF',
        'Vous ne pouvez pas désactiver votre propre compte.'
      );
    }

    return usersRepo.update(id, {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
      ...(input.department !== undefined ? { department: input.department } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(input.notifyEmailAlerts !== undefined
        ? { notifyEmailAlerts: input.notifyEmailAlerts }
        : {}),
      ...(input.notifyInApp !== undefined ? { notifyInApp: input.notifyInApp } : {}),
    });
  },

  async updateUserRole(
    id: string,
    input: UpdateUserRoleInput,
    currentUserId: string,
    ipAddress: string | null
  ) {
    if (id === currentUserId) {
      throw new AppError(
        400,
        'CANNOT_CHANGE_OWN_ROLE',
        'Vous ne pouvez pas modifier votre propre rôle RBAC.'
      );
    }

    const existing = await usersRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Collaborateur introuvable.');
    }

    return usersRepo.updateRoleWithAudit({
      targetUserId: id,
      actorId: currentUserId,
      ipAddress,
      oldRole: existing.role,
      oldDepartment: existing.department,
      newRole: input.role,
      newDepartment: input.department ?? existing.department,
    });
  },

  async deleteUser(id: string, currentUserId: string): Promise<void> {
    if (id === currentUserId) {
      throw new AppError(
        400,
        'CANNOT_DELETE_SELF',
        'Vous ne pouvez pas supprimer votre propre compte.'
      );
    }

    const existing = await usersRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Collaborateur introuvable.');
    }

    await usersRepo.softDelete(id);
  },

  async listAuditLogs(query: ListAuditLogsQuery) {
    return usersRepo.findAuditLogsPaginated(query);
  },
};

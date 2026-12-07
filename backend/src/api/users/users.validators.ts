import { AuditAction, Department, UserRole } from '@prisma/client';
import { z } from 'zod';

export const userIdParamSchema = z.object({
  id: z.string().uuid('Identifiant utilisateur invalide'),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  role: z.nativeEnum(UserRole).optional(),
  department: z.nativeEnum(Department).optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
});

export const directoryQuerySchema = z.object({
  role: z.nativeEnum(UserRole).optional(),
  department: z.nativeEnum(Department).optional(),
});

export const listAuditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  entityType: z.string().trim().optional(),
  action: z.nativeEnum(AuditAction).optional(),
  actorId: z.string().uuid().optional(),
});

export const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email invalide'),
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .max(128, 'Le mot de passe est trop long'),
  firstName: z.string().trim().min(1, 'Prénom obligatoire').max(100),
  lastName: z.string().trim().min(1, 'Nom obligatoire').max(100),
  jobTitle: z.string().trim().min(1, 'Intitulé de poste obligatoire').max(150),
  role: z.nativeEnum(UserRole).default(UserRole.SALES),
  department: z.nativeEnum(Department).default(Department.SALES),
  isActive: z.boolean().default(true),
  avatarUrl: z.string().url().nullable().optional(),
  notifyEmailAlerts: z.boolean().default(true),
  notifyInApp: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  jobTitle: z.string().trim().min(1).max(150).optional(),
  department: z.nativeEnum(Department).optional(),
  isActive: z.boolean().optional(),
  avatarUrl: z.string().url().nullable().optional(),
  notifyEmailAlerts: z.boolean().optional(),
  notifyInApp: z.boolean().optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(UserRole),
  department: z.nativeEnum(Department).optional(),
});

export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type DirectoryQuery = z.infer<typeof directoryQuerySchema>;
export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;

import { ProjectStatus, ServicePole } from '@prisma/client';
import { z } from 'zod';

export const projectIdParamSchema = z.object({
  id: z.string().uuid('Identifiant projet invalide'),
});

export const listProjectsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  pole: z.nativeEnum(ServicePole).optional(),
  companyId: z.string().uuid().optional(),
  projectManagerId: z.string().uuid().optional(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Le nom du projet est obligatoire').max(200),
  pole: z.nativeEnum(ServicePole),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.HANDOVER_PENDING),
  clientBrief: z.string().trim().min(5, 'Le brief client est obligatoire').max(10000),
  targetKpis: z.string().trim().max(3000).nullable().optional(),
  deliverablesScope: z.string().trim().max(3000).nullable().optional(),
  budgetHT: z.coerce.number().positive('Le budget HT doit être positif'),
  startDate: z.coerce.date().nullable().optional(),
  deadline: z.coerce.date().nullable().optional(),
  companyId: z.string().uuid('Identifiant entreprise invalide'),
  projectManagerId: z.string().uuid().nullable().optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  pole: z.nativeEnum(ServicePole).optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  clientBrief: z.string().trim().min(5).max(10000).optional(),
  targetKpis: z.string().trim().max(3000).nullable().optional(),
  deliverablesScope: z.string().trim().max(3000).nullable().optional(),
  budgetHT: z.coerce.number().positive().optional(),
  startDate: z.coerce.date().nullable().optional(),
  deadline: z.coerce.date().nullable().optional(),
  completedAt: z.coerce.date().nullable().optional(),
  projectManagerId: z.string().uuid().nullable().optional(),
});

export const validateHandoverSchema = z.object({
  projectManagerId: z.string().uuid().optional(),
  startDate: z.coerce.date().optional(),
  deadline: z.coerce.date().optional(),
  comment: z.string().trim().max(2000).optional(),
});

export const updateProjectMetricsSchema = z.object({
  performanceMetrics: z.record(z.union([z.number(), z.string(), z.boolean(), z.null()])),
  performanceSummary: z.string().trim().max(4000).optional(),
});

export type ProjectIdParam = z.infer<typeof projectIdParamSchema>;
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ValidateHandoverInput = z.infer<typeof validateHandoverSchema>;
export type UpdateProjectMetricsInput = z.infer<typeof updateProjectMetricsSchema>;

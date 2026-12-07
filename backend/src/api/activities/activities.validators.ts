import { ActivityType } from '@prisma/client';
import { z } from 'zod';

export const activityIdParamSchema = z.object({
  id: z.string().uuid('Identifiant d’activité invalide'),
});

export const listActivitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  companyId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  opportunityId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  type: z.nativeEnum(ActivityType).optional(),
});

export const createActivitySchema = z
  .object({
    type: z.nativeEnum(ActivityType).default(ActivityType.NOTE),
    subject: z.string().trim().min(2, 'Sujet obligatoire').max(200),
    content: z.string().trim().max(5000).optional(),
    occurredAt: z.coerce.date().optional(),
    metadata: z.record(z.unknown()).optional(),
    companyId: z.string().uuid().optional(),
    contactId: z.string().uuid().optional(),
    opportunityId: z.string().uuid().optional(),
    projectId: z.string().uuid().optional(),
  })
  .refine(
    (data) =>
      Boolean(data.companyId || data.contactId || data.opportunityId || data.projectId),
    {
      message:
        'Une activité doit être rattachée à au moins une entité (companyId, contactId, opportunityId ou projectId).',
    }
  );

export type ActivityIdParam = z.infer<typeof activityIdParamSchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
export type CreateActivityInput = z.infer<typeof createActivitySchema>;

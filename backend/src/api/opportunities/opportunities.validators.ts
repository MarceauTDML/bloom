import { OpportunityStage, ServicePole } from '@prisma/client';
import { z } from 'zod';

export const opportunityIdParamSchema = z.object({
  id: z.string().uuid('Identifiant opportunité invalide'),
});

export const listOpportunitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  stage: z.nativeEnum(OpportunityStage).optional(),
  pole: z.nativeEnum(ServicePole).optional(),
  ownerId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  overdueOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const kanbanQuerySchema = z.object({
  pole: z.nativeEnum(ServicePole).optional(),
  ownerId: z.string().uuid().optional(),
  overdueOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const createOpportunitySchema = z.object({
  title: z.string().trim().min(2, 'Le titre est obligatoire').max(200),
  pole: z.nativeEnum(ServicePole),
  amountHT: z.coerce.number().positive('Le montant HT doit être strictement positif'),
  probability: z.coerce.number().int().min(0).max(100).optional(),
  stage: z
    .enum([
      OpportunityStage.PROSPECTION,
      OpportunityStage.QUALIFICATION,
      OpportunityStage.PROPOSAL_SENT,
      OpportunityStage.NEGOTIATION,
    ])
    .default(OpportunityStage.PROSPECTION),
  expectedCloseAt: z.coerce.date().nullable().optional(),
  nextFollowUpAt: z.coerce.date().nullable().optional(),
  commercialSummary: z.string().trim().max(5000).nullable().optional(),
  companyId: z.string().uuid('Identifiant entreprise invalide'),
  primaryContactId: z.string().uuid().nullable().optional(),
  ownerId: z.string().uuid().optional(),
  campaignId: z.string().uuid().nullable().optional(),
});

export const updateOpportunitySchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  pole: z.nativeEnum(ServicePole).optional(),
  amountHT: z.coerce.number().positive().optional(),
  probability: z.coerce.number().int().min(0).max(100).optional(),
  expectedCloseAt: z.coerce.date().nullable().optional(),
  nextFollowUpAt: z.coerce.date().nullable().optional(),
  lastContactedAt: z.coerce.date().nullable().optional(),
  commercialSummary: z.string().trim().max(5000).nullable().optional(),
  primaryContactId: z.string().uuid().nullable().optional(),
  ownerId: z.string().uuid().optional(),
  campaignId: z.string().uuid().nullable().optional(),
  stage: z.nativeEnum(OpportunityStage).optional(),
});

export const changeOpportunityStageSchema = z.object({
  stage: z.nativeEnum(OpportunityStage),
  probability: z.coerce.number().int().min(0).max(100).optional(),
  nextFollowUpAt: z.coerce.date().nullable().optional(),
  lostReason: z.string().trim().max(500).nullable().optional(),
  commercialSummary: z.string().trim().max(5000).optional(),
  targetKpis: z.string().trim().max(3000).optional(),
  deliverablesScope: z.string().trim().max(3000).optional(),
  projectManagerId: z.string().uuid().nullable().optional(),
  deadline: z.coerce.date().nullable().optional(),
});

export type OpportunityIdParam = z.infer<typeof opportunityIdParamSchema>;
export type ListOpportunitiesQuery = z.infer<typeof listOpportunitiesQuerySchema>;
export type KanbanQuery = z.infer<typeof kanbanQuerySchema>;
export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;
export type UpdateOpportunityInput = z.infer<typeof updateOpportunitySchema>;
export type ChangeOpportunityStageInput = z.infer<typeof changeOpportunityStageSchema>;

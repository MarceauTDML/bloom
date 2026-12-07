import { AcquisitionChannel, ClientSector } from '@prisma/client';
import { z } from 'zod';

export const campaignIdParamSchema = z.object({
  id: z.string().uuid('Identifiant de campagne invalide'),
});

export const listCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  channel: z.nativeEnum(AcquisitionChannel).optional(),
  targetSector: z.nativeEnum(ClientSector).optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
});

export const createCampaignSchema = z.object({
  code: z.string().trim().min(3).max(60).optional(),
  name: z.string().trim().min(2, 'Le nom de la campagne est obligatoire').max(200),
  channel: z.nativeEnum(AcquisitionChannel),
  targetSector: z.nativeEnum(ClientSector).nullable().optional(),
  budgetHT: z.coerce.number().nonnegative().nullable().optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateCampaignSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  channel: z.nativeEnum(AcquisitionChannel).optional(),
  targetSector: z.nativeEnum(ClientSector).nullable().optional(),
  budgetHT: z.coerce.number().nonnegative().nullable().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().nullable().optional(),
  isActive: z.boolean().optional(),
});

export type CampaignIdParam = z.infer<typeof campaignIdParamSchema>;
export type ListCampaignsQuery = z.infer<typeof listCampaignsQuerySchema>;
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;

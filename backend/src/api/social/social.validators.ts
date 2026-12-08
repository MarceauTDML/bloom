import { z } from 'zod';

export const socialOverviewQuerySchema = z.object({
  clientId: z.string().trim().min(1).optional(),
});

export const socialClientIdParamSchema = z.object({
  clientId: z.string().trim().min(1, 'Identifiant client requis'),
});

export const socialPublicationIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Identifiant publication requis'),
});

export const listSocialPublicationsQuerySchema = z.object({
  clientId: z.string().trim().min(1).optional(),
  status: z.enum(['publiee', 'programmee', 'brouillon']).optional(),
  network: z.enum(['instagram', 'facebook']).optional(),
});

export const createSocialPublicationSchema = z.object({
  clientId: z.string().trim().min(1, 'Client obligatoire'),
  title: z.string().trim().min(2, 'Le titre doit contenir au moins 2 caractères').max(200),
  body: z.string().trim().min(3, 'Le texte est obligatoire').max(2000),
  status: z.enum(['brouillon', 'programmee']).default('brouillon'),
  scheduledAt: z.coerce.date().nullable().optional(),
  accountIds: z
    .array(z.string().trim().min(1))
    .min(1, 'Sélectionnez au moins un compte social de destination'),
  mediaPath: z.string().trim().max(300).nullable().optional(),
});

export const updateSocialPublicationStatusSchema = z.object({
  status: z.enum(['brouillon', 'programmee', 'publiee']),
  scheduledAt: z.coerce.date().nullable().optional(),
});

export const listSocialCampaignsQuerySchema = z.object({
  clientId: z.string().trim().min(1).optional(),
  status: z.enum(['terminee', 'en_cours', 'programmee']).optional(),
  channel: z.enum(['meta_ads', 'google_ads', 'tiktok_ads', 'linkedin_ads']).optional(),
  objective: z.string().trim().min(1).optional(),
});

export type SocialOverviewQuery = z.infer<typeof socialOverviewQuerySchema>;
export type SocialClientIdParam = z.infer<typeof socialClientIdParamSchema>;
export type SocialPublicationIdParam = z.infer<typeof socialPublicationIdParamSchema>;
export type ListSocialPublicationsQuery = z.infer<typeof listSocialPublicationsQuerySchema>;
export type CreateSocialPublicationInput = z.infer<typeof createSocialPublicationSchema>;
export type UpdateSocialPublicationStatusInput = z.infer<typeof updateSocialPublicationStatusSchema>;
export type ListSocialCampaignsQuery = z.infer<typeof listSocialCampaignsQuerySchema>;

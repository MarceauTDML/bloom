import { QuoteStatus } from '@prisma/client';
import { z } from 'zod';

export const quoteIdParamSchema = z.object({
  id: z.string().uuid('Identifiant devis invalide'),
});

export const listQuotesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  opportunityId: z.string().uuid().optional(),
  status: z.nativeEnum(QuoteStatus).optional(),
});

export const createQuoteSchema = z.object({
  opportunityId: z.string().uuid('Identifiant opportunité invalide'),
  amountHT: z.coerce.number().positive('Le montant HT doit être positif'),
  vatRate: z.coerce.number().min(0).max(100).default(20),
  validUntil: z.coerce.date().nullable().optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
});

export const updateQuoteSchema = z.object({
  amountHT: z.coerce.number().positive().optional(),
  vatRate: z.coerce.number().min(0).max(100).optional(),
  validUntil: z.coerce.date().nullable().optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
});

export const sendQuoteSchema = z.object({
  followUpDays: z.coerce.number().int().min(1).max(90).optional().default(7),
  validUntil: z.coerce.date().optional(),
});

export const updateQuoteStatusSchema = z.object({
  status: z.enum([QuoteStatus.ACCEPTED, QuoteStatus.REJECTED, QuoteStatus.EXPIRED]),
});

export type QuoteIdParam = z.infer<typeof quoteIdParamSchema>;
export type ListQuotesQuery = z.infer<typeof listQuotesQuerySchema>;
export type CreateQuoteInput = z.infer<typeof createQuoteSchema>;
export type UpdateQuoteInput = z.infer<typeof updateQuoteSchema>;
export type SendQuoteInput = z.infer<typeof sendQuoteSchema>;
export type UpdateQuoteStatusInput = z.infer<typeof updateQuoteStatusSchema>;

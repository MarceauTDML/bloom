import { RenewalStatus, ServicePole } from '@prisma/client';
import { z } from 'zod';

export const contractIdParamSchema = z.object({
  id: z.string().uuid('Identifiant contrat invalide'),
});

export const listContractsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  renewalStatus: z.nativeEnum(RenewalStatus).optional(),
  pole: z.nativeEnum(ServicePole).optional(),
  companyId: z.string().uuid().optional(),
  ownerId: z.string().uuid().optional(),
});

export const createContractSchema = z.object({
  title: z.string().trim().min(2, 'Le titre du contrat est obligatoire').max(200),
  pole: z.nativeEnum(ServicePole),
  annualValueHT: z.coerce.number().positive('La valeur annuelle HT doit être positive'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  alertLeadDays: z.coerce.number().int().min(1).max(180).default(60),
  autoRenew: z.boolean().default(false),
  npsScore: z.coerce.number().int().min(0).max(10).nullable().optional(),
  csatScore: z.coerce.number().int().min(1).max(5).nullable().optional(),
  performanceRecap: z.string().trim().max(5000).nullable().optional(),
  companyId: z.string().uuid('Identifiant entreprise invalide'),
  opportunityId: z.string().uuid().nullable().optional(),
  ownerId: z.string().uuid().optional(),
});

export const updateContractSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  pole: z.nativeEnum(ServicePole).optional(),
  annualValueHT: z.coerce.number().positive().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  alertLeadDays: z.coerce.number().int().min(1).max(180).optional(),
  renewalStatus: z.nativeEnum(RenewalStatus).optional(),
  autoRenew: z.boolean().optional(),
  npsScore: z.coerce.number().int().min(0).max(10).nullable().optional(),
  csatScore: z.coerce.number().int().min(1).max(5).nullable().optional(),
  performanceRecap: z.string().trim().max(5000).nullable().optional(),
  ownerId: z.string().uuid().optional(),
});

export const renewProposalSchema = z.object({
  proposedAmountHT: z.coerce.number().positive().optional(),
  title: z.string().trim().min(2).max(200).optional(),
  performanceRecap: z.string().trim().max(5000).optional(),
  npsScore: z.coerce.number().int().min(0).max(10).optional(),
  csatScore: z.coerce.number().int().min(1).max(5).optional(),
  followUpDays: z.coerce.number().int().min(1).max(60).optional().default(7),
});

export type ContractIdParam = z.infer<typeof contractIdParamSchema>;
export type ListContractsQuery = z.infer<typeof listContractsQuerySchema>;
export type CreateContractInput = z.infer<typeof createContractSchema>;
export type UpdateContractInput = z.infer<typeof updateContractSchema>;
export type RenewProposalInput = z.infer<typeof renewProposalSchema>;

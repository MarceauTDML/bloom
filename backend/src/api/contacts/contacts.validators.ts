import { AcquisitionChannel, LeadStatus } from '@prisma/client';
import { z } from 'zod';

export const contactIdParamSchema = z.object({
  id: z.string().uuid('Identifiant contact invalide'),
});

export const listContactsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  leadStatus: z.nativeEnum(LeadStatus).optional(),
  campaignId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  assignedToId: z.string().uuid().optional(),
  channel: z.nativeEnum(AcquisitionChannel).optional(),
  unassignedOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const createContactSchema = z.object({
  firstName: z.string().trim().min(1, 'Le prénom est obligatoire').max(100),
  lastName: z.string().trim().min(1, 'Le nom est obligatoire').max(100),
  email: z.string().trim().toLowerCase().email('Email invalide'),
  phone: z.string().trim().max(40).nullable().optional(),
  jobTitle: z.string().trim().max(150).nullable().optional(),
  isDecisionMaker: z.boolean().default(false),
  leadStatus: z.nativeEnum(LeadStatus).default(LeadStatus.NEW),
  channel: z.nativeEnum(AcquisitionChannel).nullable().optional(),
  sourceDetail: z.string().trim().max(200).nullable().optional(),
  companyId: z.string().uuid().nullable().optional(),
  campaignId: z.string().uuid().nullable().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
});

export const updateContactSchema = createContactSchema.partial().extend({
  disqualifiedReason: z.string().trim().max(500).nullable().optional(),
});

export const qualifyContactSchema = z.object({
  leadStatus: z.enum([LeadStatus.QUALIFIED, LeadStatus.QUALIFYING, LeadStatus.DISQUALIFIED]),
  disqualifiedReason: z.string().trim().max(500).nullable().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
});

export type ContactIdParam = z.infer<typeof contactIdParamSchema>;
export type ListContactsQuery = z.infer<typeof listContactsQuerySchema>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type QualifyContactInput = z.infer<typeof qualifyContactSchema>;

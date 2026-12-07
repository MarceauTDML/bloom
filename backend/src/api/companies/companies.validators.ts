import { ClientSector, CompanySize } from '@prisma/client';
import { z } from 'zod';

export const companyIdParamSchema = z.object({
  id: z.string().uuid('Identifiant entreprise invalide'),
});

export const listCompaniesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  sector: z.nativeEnum(ClientSector).optional(),
  size: z.nativeEnum(CompanySize).optional(),
  isClient: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
  isInternational: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
  ownerId: z.string().uuid().optional(),
});

export const createCompanySchema = z.object({
  name: z.string().trim().min(1, 'La raison sociale est obligatoire').max(200),
  siret: z.string().trim().max(30).nullable().optional(),
  sector: z.nativeEnum(ClientSector),
  size: z.nativeEnum(CompanySize).default(CompanySize.PME),
  website: z.string().trim().url('URL invalide').nullable().optional().or(z.literal('')),
  phone: z.string().trim().max(40).nullable().optional(),
  address: z.string().trim().max(255).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  postalCode: z.string().trim().max(20).nullable().optional(),
  country: z.string().trim().max(100).default('France'),
  isInternational: z.boolean().default(false),
  isClient: z.boolean().default(false),
  annualRevenue: z.coerce.number().nonnegative().nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  ownerId: z.string().uuid().nullable().optional(),
});

export const updateCompanySchema = createCompanySchema.partial();

export type CompanyIdParam = z.infer<typeof companyIdParamSchema>;
export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;

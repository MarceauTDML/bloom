import { AcquisitionChannel, ClientSector, CompanySize } from '@prisma/client';
import { z } from 'zod';

export const captureLeadSchema = z.object({
  firstName: z.string().trim().min(1, 'Le prénom est obligatoire').max(100),
  lastName: z.string().trim().min(1, 'Le nom est obligatoire').max(100),
  email: z.string().trim().toLowerCase().email('Email professionnel invalide'),
  phone: z.string().trim().max(40).optional(),
  jobTitle: z.string().trim().max(150).optional(),
  isDecisionMaker: z.boolean().optional().default(false),
  companyName: z.string().trim().min(1, 'Le nom de l’entreprise est obligatoire').max(200),
  sector: z.nativeEnum(ClientSector).optional().default(ClientSector.SERVICES_ENTREPRISES),
  size: z.nativeEnum(CompanySize).optional().default(CompanySize.PME),
  website: z.string().trim().url('URL de site web invalide').optional().or(z.literal('')),
  channel: z.nativeEnum(AcquisitionChannel).optional().default(AcquisitionChannel.INBOUND_WEB_FORM),
  campaignId: z.string().uuid().optional(),
  campaignCode: z.string().trim().max(80).optional(),
  sourceDetail: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .optional()
    .default('Formulaire demande de devis site Bloom'),
  message: z.string().trim().max(2000).optional(),
  requestQuote: z.boolean().optional().default(true),
});

export const importCsvQuerySchema = z.object({
  duplicateStrategy: z.enum(['skip', 'update']).optional().default('skip'),
  autoQualify: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((val) => val === 'true'),
  defaultChannel: z.nativeEnum(AcquisitionChannel).optional(),
  defaultCampaignId: z.string().uuid().optional(),
});

export type CaptureLeadInput = z.infer<typeof captureLeadSchema>;
export type ImportCsvQuery = z.infer<typeof importCsvQuerySchema>;

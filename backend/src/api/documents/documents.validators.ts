import { z } from 'zod';

export const documentIdParamSchema = z.object({
  id: z.string().uuid('Identifiant document invalide'),
});

export const listDocumentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  companyId: z.string().uuid().optional(),
  opportunityId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  category: z.string().trim().optional(),
});

export const uploadDocumentBodySchema = z
  .object({
    category: z.string().trim().min(2).max(60).default('OTHER'),
    companyId: z.string().uuid().optional(),
    opportunityId: z.string().uuid().optional(),
    projectId: z.string().uuid().optional(),
  })
  .refine(
    (data) => Boolean(data.companyId || data.opportunityId || data.projectId),
    {
      message: 'Un document doit être rattaché à une entreprise, une opportunité ou un projet.',
    }
  );

export type DocumentIdParam = z.infer<typeof documentIdParamSchema>;
export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;
export type UploadDocumentBody = z.infer<typeof uploadDocumentBodySchema>;

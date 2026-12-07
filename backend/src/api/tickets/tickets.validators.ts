import { TicketPriority, TicketStatus } from '@prisma/client';
import { z } from 'zod';

export const ticketIdParamSchema = z.object({
  id: z.string().uuid('Identifiant ticket invalide'),
});

export const listTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  projectId: z.string().uuid().optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  assignedToId: z.string().uuid().optional(),
});

export const createTicketSchema = z.object({
  projectId: z.string().uuid('Identifiant projet invalide'),
  subject: z.string().trim().min(2, 'Le sujet est obligatoire').max(200),
  description: z.string().trim().min(5, 'La description est obligatoire').max(5000),
  priority: z.nativeEnum(TicketPriority).default(TicketPriority.MEDIUM),
  slaDeadline: z.coerce.date().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
});

export const updateTicketSchema = z.object({
  subject: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(5).max(5000).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  slaDeadline: z.coerce.date().nullable().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
  resolutionNote: z.string().trim().max(3000).nullable().optional(),
});

export const resolveTicketSchema = z.object({
  resolutionNote: z.string().trim().min(3, 'Une note de résolution est requise').max(3000),
});

export type TicketIdParam = z.infer<typeof ticketIdParamSchema>;
export type ListTicketsQuery = z.infer<typeof listTicketsQuerySchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type ResolveTicketInput = z.infer<typeof resolveTicketSchema>;

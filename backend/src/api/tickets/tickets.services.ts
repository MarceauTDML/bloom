import { ActivityType, Prisma, TicketPriority, TicketStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { generateNextEntityReference } from '../../services/automation.service';
import { AppError } from '../../types/api.types';
import { addDays } from '../../utils/date.util';
import { ticketsRepo } from './tickets.repo';
import {
  CreateTicketInput,
  ListTicketsQuery,
  ResolveTicketInput,
  UpdateTicketInput,
} from './tickets.validators';

const SLA_DAYS_BY_PRIORITY: Record<TicketPriority, number> = {
  URGENT: 1,
  HIGH: 2,
  MEDIUM: 5,
  LOW: 10,
};

export const ticketsService = {
  async list(query: ListTicketsQuery) {
    return ticketsRepo.findManyPaginated(query);
  },

  async getById(id: string) {
    const ticket = await ticketsRepo.findById(id);
    if (!ticket) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket support introuvable.');
    }
    return ticket;
  },

  async create(input: CreateTicketInput, actorId: string) {
    const project = await ticketsRepo.findProjectRef(input.projectId);
    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet associé introuvable.');
    }

    const now = new Date();
    const slaDeadline = input.slaDeadline ?? addDays(now, SLA_DAYS_BY_PRIORITY[input.priority]);
    const assigneeId = input.assignedToId ?? project.projectManagerId ?? null;

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const reference = await generateNextEntityReference(tx, 'TCK');
      const created = await tx.supportTicket.create({
        data: {
          reference,
          subject: input.subject,
          description: input.description,
          priority: input.priority,
          status: TicketStatus.OPEN,
          slaDeadline,
          projectId: input.projectId,
          assignedToId: assigneeId,
        },
        include: ticketsRepo.ticketInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.NOTE,
          subject: `Ticket créé : ${created.reference} (${created.priority})`,
          content: created.subject,
          authorId: actorId,
          companyId: project.companyId,
          projectId: project.id,
        },
      });

      if (assigneeId) {
        await tx.notification.create({
          data: {
            userId: assigneeId,
            type: 'TICKET_ASSIGNED',
            title: `Nouveau ticket ${created.priority} : ${created.reference}`,
            message: `${created.subject} — Projet ${project.reference}`,
            actionUrl: `/delivery/projects/${project.id}`,
          },
        });
      }

      return created;
    });
  },

  async update(id: string, input: UpdateTicketInput) {
    const existing = await ticketsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket support introuvable.');
    }

    return prisma.supportTicket.update({
      where: { id },
      data: {
        ...(input.subject !== undefined ? { subject: input.subject } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.status !== undefined
          ? {
              status: input.status,
              ...(input.status === TicketStatus.RESOLVED && !existing.resolvedAt
                ? { resolvedAt: new Date() }
                : {}),
            }
          : {}),
        ...(input.slaDeadline !== undefined ? { slaDeadline: input.slaDeadline } : {}),
        ...(input.assignedToId !== undefined ? { assignedToId: input.assignedToId } : {}),
        ...(input.resolutionNote !== undefined ? { resolutionNote: input.resolutionNote } : {}),
      },
      include: ticketsRepo.ticketInclude,
    });
  },

  async resolve(id: string, input: ResolveTicketInput, actorId: string) {
    const existing = await ticketsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket support introuvable.');
    }

    const now = new Date();
    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.supportTicket.update({
        where: { id },
        data: {
          status: TicketStatus.RESOLVED,
          resolvedAt: now,
          resolutionNote: input.resolutionNote,
        },
        include: ticketsRepo.ticketInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.NOTE,
          subject: `Ticket résolu : ${existing.reference}`,
          content: input.resolutionNote,
          authorId: actorId,
          companyId: existing.companyId ?? existing.project?.companyId ?? null,
          projectId: existing.projectId,
        },
      });

      return updated;
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await ticketsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'TICKET_NOT_FOUND', 'Ticket support introuvable.');
    }
    await ticketsRepo.deleteById(id);
  },
};

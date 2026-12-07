import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListTicketsQuery } from './tickets.validators';

const ticketInclude = {
  project: {
    select: {
      id: true,
      reference: true,
      name: true,
      pole: true,
      companyId: true,
      projectManagerId: true,
      company: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  },
  company: {
    select: {
      id: true,
      name: true,
    },
  },
  assignedTo: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      jobTitle: true,
    },
  },
} satisfies Prisma.SupportTicketInclude;

export const ticketsRepo = {
  async findManyPaginated(query: ListTicketsQuery) {
    const where: Prisma.SupportTicketWhereInput = {
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.assignedToId ? { assignedToId: query.assignedToId } : {}),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search, mode: 'insensitive' } },
              { subject: { contains: query.search, mode: 'insensitive' } },
              { project: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        include: ticketInclude,
        orderBy: [{ status: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: query.limit,
      }),
      prisma.supportTicket.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.supportTicket.findUnique({
      where: { id },
      include: ticketInclude,
    });
  },

  async findProjectRef(projectId: string) {
    return prisma.project.findFirst({
      where: { id: projectId, isDeleted: false },
      select: { id: true, reference: true, companyId: true, projectManagerId: true },
    });
  },

  async deleteById(id: string): Promise<void> {
    await prisma.supportTicket.delete({ where: { id } });
  },

  ticketInclude,
};

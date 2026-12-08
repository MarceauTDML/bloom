import { OpportunityStage, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { KanbanQuery, ListOpportunitiesQuery } from './opportunities.validators';

const opportunityInclude = {
  company: {
    select: {
      id: true,
      name: true,
      sector: true,
      size: true,
      isClient: true,
    },
  },
  primaryContact: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      jobTitle: true,
    },
  },
  owner: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      jobTitle: true,
    },
  },
  campaign: {
    select: {
      id: true,
      code: true,
      name: true,
    },
  },
  project: {
    select: {
      id: true,
      reference: true,
      name: true,
      status: true,
      startDate: true,
      deadline: true,
    },
  },
  _count: {
    select: {
      quotes: true,
    },
  },
} satisfies Prisma.OpportunityInclude;

export function isOpportunityOverdue(
  stage: OpportunityStage,
  nextFollowUpAt: Date | null,
  now: Date = new Date()
): boolean {
  if (!nextFollowUpAt) return false;
  if (stage === OpportunityStage.WON || stage === OpportunityStage.LOST) return false;
  return nextFollowUpAt.getTime() <= now.getTime();
}

export const opportunitiesRepo = {
  async findManyPaginated(query: ListOpportunitiesQuery, restrictWonOnly: boolean) {
    const now = new Date();
    const effectiveStage = restrictWonOnly ? OpportunityStage.WON : query.stage;

    const where: Prisma.OpportunityWhereInput = {
      isDeleted: false,
      ...(effectiveStage ? { stage: effectiveStage } : {}),
      ...(query.pole ? { pole: query.pole } : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.overdueOnly
        ? {
            stage: {
              in: [
                OpportunityStage.PROSPECTION,
                OpportunityStage.QUALIFICATION,
                OpportunityStage.PROPOSAL_SENT,
                OpportunityStage.NEGOTIATION,
              ],
            },
            nextFollowUpAt: { lte: now },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { reference: { contains: query.search, mode: 'insensitive' } },
              { company: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.opportunity.findMany({
        where,
        include: opportunityInclude,
        orderBy: [{ updatedAt: 'desc' }],
        skip,
        take: query.limit,
      }),
      prisma.opportunity.count({ where }),
    ]);

    return { items, total };
  },

  async findAllForKanban(query: KanbanQuery, restrictWonOnly: boolean) {
    const now = new Date();
    const where: Prisma.OpportunityWhereInput = {
      isDeleted: false,
      ...(restrictWonOnly ? { stage: OpportunityStage.WON } : {}),
      ...(query.pole ? { pole: query.pole } : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.overdueOnly
        ? {
            stage: {
              in: [
                OpportunityStage.PROSPECTION,
                OpportunityStage.QUALIFICATION,
                OpportunityStage.PROPOSAL_SENT,
                OpportunityStage.NEGOTIATION,
              ],
            },
            nextFollowUpAt: { lte: now },
          }
        : {}),
    };

    return prisma.opportunity.findMany({
      where,
      include: opportunityInclude,
      orderBy: [{ nextFollowUpAt: 'asc' }, { updatedAt: 'desc' }],
    });
  },

  async findById(id: string) {
    return prisma.opportunity.findFirst({
      where: { id, isDeleted: false },
      include: {
        ...opportunityInclude,
        quotes: {
          include: {
            document: {
              select: { id: true, fileName: true },
            },
          },
          orderBy: { version: 'desc' },
        },
        contract: true,
        activities: {
          include: {
            author: {
              select: { id: true, firstName: true, lastName: true, role: true },
            },
          },
          orderBy: { occurredAt: 'desc' },
          take: 30,
        },
        documents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  },

  async findCompanyRef(companyId: string) {
    return prisma.company.findFirst({
      where: { id: companyId, isDeleted: false },
      select: { id: true, name: true },
    });
  },

  async findContactRef(contactId: string) {
    return prisma.contact.findFirst({
      where: { id: contactId, isDeleted: false },
      select: { id: true },
    });
  },

  async softDelete(id: string): Promise<void> {
    await prisma.opportunity.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
  },

  opportunityInclude,
};

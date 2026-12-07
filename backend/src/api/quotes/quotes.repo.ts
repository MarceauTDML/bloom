import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListQuotesQuery } from './quotes.validators';

const quoteInclude = {
  opportunity: {
    select: {
      id: true,
      reference: true,
      title: true,
      pole: true,
      stage: true,
      companyId: true,
      ownerId: true,
      company: {
        select: {
          id: true,
          name: true,
          address: true,
          city: true,
          postalCode: true,
          country: true,
        },
      },
      owner: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  },
  document: {
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      fileSize: true,
      storageKey: true,
    },
  },
} satisfies Prisma.QuoteInclude;

export const quotesRepo = {
  async findManyPaginated(query: ListQuotesQuery) {
    const where: Prisma.QuoteWhereInput = {
      ...(query.opportunityId ? { opportunityId: query.opportunityId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.quote.findMany({
        where,
        include: quoteInclude,
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: query.limit,
      }),
      prisma.quote.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.quote.findUnique({
      where: { id },
      include: quoteInclude,
    });
  },

  async findOpportunityRef(opportunityId: string) {
    return prisma.opportunity.findFirst({
      where: { id: opportunityId, isDeleted: false },
      select: { id: true, reference: true, stage: true },
    });
  },

  async getLatestVersionForOpportunity(opportunityId: string): Promise<number> {
    const latest = await prisma.quote.findFirst({
      where: { opportunityId },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    return latest?.version ?? 0;
  },

  async deleteById(id: string): Promise<void> {
    await prisma.quote.delete({ where: { id } });
  },

  quoteInclude,
};

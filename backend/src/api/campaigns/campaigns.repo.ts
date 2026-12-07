import { LeadStatus, OpportunityStage, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListCampaignsQuery } from './campaigns.validators';

export const campaignsRepo = {
  async findManyPaginated(query: ListCampaignsQuery) {
    const where: Prisma.CampaignWhereInput = {
      ...(query.channel ? { channel: query.channel } : {}),
      ...(query.targetSector ? { targetSector: query.targetSector } : {}),
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        include: {
          contacts: {
            where: { isDeleted: false },
            select: { id: true, leadStatus: true },
          },
          opportunities: {
            where: { isDeleted: false },
            select: { id: true, stage: true, amountHT: true },
          },
        },
        orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }],
        skip,
        take: query.limit,
      }),
      prisma.campaign.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.campaign.findUnique({
      where: { id },
      include: {
        contacts: {
          where: { isDeleted: false },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            leadStatus: true,
            leadScore: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
        opportunities: {
          where: { isDeleted: false },
          select: {
            id: true,
            reference: true,
            title: true,
            stage: true,
            amountHT: true,
            pole: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  },

  async findByCode(code: string) {
    return prisma.campaign.findUnique({
      where: { code },
      select: { id: true },
    });
  },

  async create(data: Prisma.CampaignCreateInput) {
    return prisma.campaign.create({ data });
  },

  async update(id: string, data: Prisma.CampaignUpdateInput) {
    return prisma.campaign.update({
      where: { id },
      data,
    });
  },

  async deleteById(id: string): Promise<void> {
    await prisma.campaign.delete({ where: { id } });
  },

  computeCampaignMetrics(
    contacts: readonly { leadStatus: LeadStatus }[],
    opportunities: readonly { stage: OpportunityStage; amountHT: Prisma.Decimal }[],
    budgetHT: Prisma.Decimal | null
  ) {
    const leadsCount = contacts.length;
    const qualifiedLeadsCount = contacts.filter((c) => c.leadStatus === LeadStatus.QUALIFIED).length;
    const opportunitiesCount = opportunities.length;
    const wonOpps = opportunities.filter((o) => o.stage === OpportunityStage.WON);
    const wonRevenueDecimal = wonOpps.reduce(
      (sum, o) => sum.add(o.amountHT),
      new Prisma.Decimal(0)
    );

    let roiPct: number | null = null;
    if (budgetHT && budgetHT.greaterThan(0)) {
      roiPct = Number(
        wonRevenueDecimal.sub(budgetHT).div(budgetHT).mul(100).toFixed(1)
      );
    }

    return {
      leadsCount,
      qualifiedLeadsCount,
      opportunitiesCount,
      wonDealsCount: wonOpps.length,
      wonRevenueHT: wonRevenueDecimal.toFixed(2),
      roiPct,
    };
  },
};

import { OpportunityStage, Prisma, RenewalStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListCompaniesQuery } from './companies.validators';

const ACTIVE_CONTRACT_STATUSES: RenewalStatus[] = [
  RenewalStatus.ACTIVE,
  RenewalStatus.ALERT_TRIGGERED,
  RenewalStatus.PROPOSAL_SENT,
  RenewalStatus.RENEWED,
];

export const companiesRepo = {
  async findManyPaginated(query: ListCompaniesQuery) {
    const where: Prisma.CompanyWhereInput = {
      isDeleted: false,
      ...(query.sector ? { sector: query.sector } : {}),
      ...(query.size ? { size: query.size } : {}),
      ...(query.isClient !== undefined ? { isClient: query.isClient } : {}),
      ...(query.isInternational !== undefined
        ? { isInternational: query.isInternational }
        : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { siret: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [rawItems, total] = await Promise.all([
      prisma.company.findMany({
        where,
        include: {
          owner: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          contacts: {
            where: { isDeleted: false },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              jobTitle: true,
              phone: true,
              email: true,
              isDecisionMaker: true,
            },
            orderBy: [{ isDecisionMaker: 'desc' }, { createdAt: 'asc' }],
            take: 1,
          },
          opportunities: {
            where: { isDeleted: false, stage: OpportunityStage.WON },
            select: { amountHT: true },
          },
          contracts: {
            where: { renewalStatus: { in: ACTIVE_CONTRACT_STATUSES } },
            select: { annualValueHT: true },
          },
          _count: {
            select: {
              contacts: { where: { isDeleted: false } },
              opportunities: { where: { isDeleted: false } },
              projects: { where: { isDeleted: false } },
              contracts: true,
            },
          },
        },
        orderBy: [{ isClient: 'desc' }, { name: 'asc' }],
        skip,
        take: query.limit,
      }),
      prisma.company.count({ where }),
    ]);

    const items = rawItems.map(({ contacts, opportunities, contracts, ...company }) => {
      const wonSum = opportunities.reduce(
        (sum, opp) => sum.add(opp.amountHT),
        new Prisma.Decimal(0)
      );
      const arrSum = contracts.reduce(
        (sum, ctr) => sum.add(ctr.annualValueHT),
        new Prisma.Decimal(0)
      );
      return {
        ...company,
        primaryContact: contacts[0] ?? null,
        totalWonRevenueHT: wonSum.toFixed(2),
        monthlyRecurringHT: arrSum.div(12).toFixed(2),
      };
    });

    return { items, total };
  },

  async findById360(id: string) {
    return prisma.company.findFirst({
      where: { id, isDeleted: false },
      include: {
        owner: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            jobTitle: true,
          },
        },
        contacts: {
          where: { isDeleted: false },
          include: {
            assignedTo: {
              select: { id: true, firstName: true, lastName: true },
            },
            campaign: {
              select: { id: true, code: true, name: true },
            },
          },
          orderBy: [{ isDecisionMaker: 'desc' }, { createdAt: 'desc' }],
        },
        opportunities: {
          where: { isDeleted: false },
          include: {
            owner: {
              select: { id: true, firstName: true, lastName: true },
            },
            quotes: {
              orderBy: { version: 'desc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        projects: {
          where: { isDeleted: false },
          include: {
            projectManager: {
              select: { id: true, firstName: true, lastName: true },
            },
            tickets: {
              orderBy: { createdAt: 'desc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        contracts: {
          include: {
            owner: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: { endDate: 'asc' },
        },
        documents: {
          include: {
            uploadedBy: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: {
            author: {
              select: { id: true, firstName: true, lastName: true, role: true },
            },
          },
          orderBy: { occurredAt: 'desc' },
          take: 50,
        },
      },
    });
  },

  async findByIdSimple(id: string) {
    return prisma.company.findFirst({
      where: { id, isDeleted: false },
      select: { id: true, name: true, siret: true },
    });
  },

  async findBySiret(siret: string) {
    return prisma.company.findUnique({
      where: { siret },
      select: { id: true },
    });
  },

  async create(data: Prisma.CompanyCreateInput) {
    return prisma.company.create({
      data,
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  },

  async update(id: string, data: Prisma.CompanyUpdateInput) {
    return prisma.company.update({
      where: { id },
      data,
      include: {
        owner: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
      },
    });
  },

  async softDelete(id: string): Promise<void> {
    await prisma.company.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
  },

  compute360Aggregates(
    opportunities: readonly { stage: OpportunityStage; amountHT: Prisma.Decimal }[],
    contracts: readonly { npsScore: number | null }[]
  ) {
    const wonRevenueDecimal = opportunities
      .filter((o) => o.stage === OpportunityStage.WON)
      .reduce((sum, o) => sum.add(o.amountHT), new Prisma.Decimal(0));

    const npsValues = contracts
      .map((c) => c.npsScore)
      .filter((score): score is number => score !== null);

    const averageNpsScore =
      npsValues.length > 0
        ? Number((npsValues.reduce((a, b) => a + b, 0) / npsValues.length).toFixed(1))
        : null;

    return {
      totalWonRevenueHT: wonRevenueDecimal.toFixed(2),
      averageNpsScore,
    };
  },
};

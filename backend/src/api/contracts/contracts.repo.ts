import { Prisma, RenewalStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListContractsQuery } from './contracts.validators';

const STATUS_PRIORITY: Record<RenewalStatus, number> = {
  ALERT_TRIGGERED: 0,
  PROPOSAL_SENT: 1,
  ACTIVE: 2,
  RENEWED: 3,
  CHURNED: 4,
};

const contractInclude = {
  company: {
    select: {
      id: true,
      name: true,
      sector: true,
      size: true,
      projects: {
        where: { isDeleted: false },
        select: {
          id: true,
          reference: true,
          name: true,
          pole: true,
          status: true,
          performanceMetrics: true,
          performanceSummary: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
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
  opportunity: {
    select: {
      id: true,
      reference: true,
      title: true,
    },
  },
} satisfies Prisma.ContractInclude;

export const contractsRepo = {
  async findManyPaginated(query: ListContractsQuery) {
    const where: Prisma.ContractWhereInput = {
      ...(query.renewalStatus ? { renewalStatus: query.renewalStatus } : {}),
      ...(query.pole ? { pole: query.pole } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search, mode: 'insensitive' } },
              { title: { contains: query.search, mode: 'insensitive' } },
              { company: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const allMatching = await prisma.contract.findMany({
      where,
      include: contractInclude,
      orderBy: [{ endDate: 'asc' }],
    });

    allMatching.sort((a, b) => {
      const pDiff = STATUS_PRIORITY[a.renewalStatus] - STATUS_PRIORITY[b.renewalStatus];
      if (pDiff !== 0) return pDiff;
      return a.endDate.getTime() - b.endDate.getTime();
    });

    const total = allMatching.length;
    const skip = (query.page - 1) * query.limit;
    const items = allMatching.slice(skip, skip + query.limit);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.contract.findUnique({
      where: { id },
      include: contractInclude,
    });
  },

  async findCompanyRef(companyId: string) {
    return prisma.company.findFirst({
      where: { id: companyId, isDeleted: false },
      select: { id: true, name: true },
    });
  },

  async deleteById(id: string): Promise<void> {
    await prisma.contract.delete({ where: { id } });
  },

  contractInclude,
};

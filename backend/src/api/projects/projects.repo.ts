import { Prisma, ProjectStatus, ServicePole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListProjectsQuery } from './projects.validators';

const projectInclude = {
  company: {
    select: {
      id: true,
      name: true,
      sector: true,
      size: true,
    },
  },
  opportunity: {
    select: {
      id: true,
      reference: true,
      title: true,
      ownerId: true,
      wonAt: true,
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
  projectManager: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      jobTitle: true,
    },
  },
  _count: {
    select: {
      tickets: true,
      documents: true,
    },
  },
} satisfies Prisma.ProjectInclude;

export const projectsRepo = {
  async findManyPaginated(query: ListProjectsQuery, restrictMarketingPole: boolean) {
    const effectivePole = restrictMarketingPole ? ServicePole.MARKETING_DIGITAL : query.pole;

    const where: Prisma.ProjectWhereInput = {
      isDeleted: false,
      ...(query.status ? { status: query.status } : {}),
      ...(effectivePole ? { pole: effectivePole } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.projectManagerId ? { projectManagerId: query.projectManagerId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { reference: { contains: query.search, mode: 'insensitive' } },
              { company: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.project.findMany({
        where,
        include: projectInclude,
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
        skip,
        take: query.limit,
      }),
      prisma.project.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.project.findFirst({
      where: { id, isDeleted: false },
      include: {
        ...projectInclude,
        tickets: {
          include: {
            assignedTo: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: [{ status: 'asc' }, { priority: 'desc' }, { createdAt: 'desc' }],
        },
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

  async countByStatus(restrictMarketingPole: boolean) {
    const whereBase: Prisma.ProjectWhereInput = {
      isDeleted: false,
      ...(restrictMarketingPole ? { pole: ServicePole.MARKETING_DIGITAL } : {}),
    };

    const grouped = await prisma.project.groupBy({
      by: ['status'],
      where: whereBase,
      _count: { _all: true },
    });

    const summary: Record<ProjectStatus, number> = {
      HANDOVER_PENDING: 0,
      IN_PROGRESS: 0,
      ON_HOLD: 0,
      COMPLETED: 0,
      CANCELED: 0,
    };

    for (const row of grouped) {
      summary[row.status] = row._count._all;
    }

    return summary;
  },

  async findCompanyRef(companyId: string) {
    return prisma.company.findFirst({
      where: { id: companyId, isDeleted: false },
      select: { id: true, name: true },
    });
  },

  async softDelete(id: string): Promise<void> {
    await prisma.project.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
  },

  projectInclude,
};

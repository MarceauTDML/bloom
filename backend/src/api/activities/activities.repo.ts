import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListActivitiesQuery } from './activities.validators';

const activityInclude = {
  author: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      jobTitle: true,
      role: true,
      avatarUrl: true,
    },
  },
  company: {
    select: {
      id: true,
      name: true,
    },
  },
  contact: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  },
  opportunity: {
    select: {
      id: true,
      reference: true,
      title: true,
    },
  },
  project: {
    select: {
      id: true,
      reference: true,
      name: true,
    },
  },
} satisfies Prisma.ActivityInclude;

export const activitiesRepo = {
  async findManyPaginated(query: ListActivitiesQuery) {
    const where: Prisma.ActivityWhereInput = {
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.contactId ? { contactId: query.contactId } : {}),
      ...(query.opportunityId ? { opportunityId: query.opportunityId } : {}),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.type ? { type: query.type } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.activity.findMany({
        where,
        include: activityInclude,
        orderBy: { occurredAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.activity.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.activity.findUnique({
      where: { id },
      include: activityInclude,
    });
  },

  async findCompanyRef(id: string) {
    return prisma.company.findFirst({
      where: { id, isDeleted: false },
      select: { id: true },
    });
  },

  async findContactRef(id: string) {
    return prisma.contact.findFirst({
      where: { id, isDeleted: false },
      select: { id: true, companyId: true },
    });
  },

  async findOpportunityRef(id: string) {
    return prisma.opportunity.findFirst({
      where: { id, isDeleted: false },
      select: { id: true, companyId: true },
    });
  },

  async findProjectRef(id: string) {
    return prisma.project.findFirst({
      where: { id, isDeleted: false },
      select: { id: true, companyId: true },
    });
  },

  async create(data: Prisma.ActivityCreateInput) {
    return prisma.activity.create({
      data,
      include: activityInclude,
    });
  },

  async deleteById(id: string): Promise<void> {
    await prisma.activity.delete({
      where: { id },
    });
  },
};

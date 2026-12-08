import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListContactsQuery } from './contacts.validators';

const contactInclude = {
  company: {
    select: {
      id: true,
      name: true,
      sector: true,
      size: true,
      isClient: true,
    },
  },
  campaign: {
    select: {
      id: true,
      code: true,
      name: true,
      channel: true,
      isActive: true,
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
  opportunities: {
    where: { isDeleted: false },
    select: {
      id: true,
      reference: true,
      title: true,
      pole: true,
      amountHT: true,
      stage: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 1,
  },
} satisfies Prisma.ContactInclude;

export const contactsRepo = {
  async findManyPaginated(query: ListContactsQuery) {
    const where: Prisma.ContactWhereInput = {
      isDeleted: false,
      ...(query.leadStatus ? { leadStatus: query.leadStatus } : {}),
      ...(query.campaignId ? { campaignId: query.campaignId } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.channel ? { channel: query.channel } : {}),
      ...(query.unassignedOnly
        ? { assignedToId: null }
        : query.assignedToId
          ? { assignedToId: query.assignedToId }
          : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
              { company: { name: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        include: contactInclude,
        orderBy: [{ leadScore: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: query.limit,
      }),
      prisma.contact.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.contact.findFirst({
      where: { id, isDeleted: false },
      include: {
        ...contactInclude,
        opportunities: {
          where: { isDeleted: false },
          select: {
            id: true,
            reference: true,
            title: true,
            stage: true,
            amountHT: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        activities: {
          include: {
            author: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
          orderBy: { occurredAt: 'desc' },
          take: 20,
        },
      },
    });
  },

  async findByEmail(email: string) {
    return prisma.contact.findUnique({
      where: { email },
      select: { id: true },
    });
  },

  async findCompanyMeta(companyId: string) {
    return prisma.company.findFirst({
      where: { id: companyId, isDeleted: false },
      select: { id: true, name: true, size: true },
    });
  },

  async findCampaignMeta(campaignId: string) {
    return prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { id: true, name: true, isActive: true, channel: true },
    });
  },

  async softDelete(id: string): Promise<void> {
    await prisma.contact.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
  },

  contactInclude,
};

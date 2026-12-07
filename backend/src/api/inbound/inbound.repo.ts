import { AcquisitionChannel, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { PrismaDbClient } from '../../services/automation.service';

export const inboundRepo = {
  async findActiveCampaigns() {
    return prisma.campaign.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        channel: true,
        targetSector: true,
      },
      orderBy: { startDate: 'desc' },
    });
  },

  async resolveCampaign(params: {
    campaignId?: string;
    campaignCode?: string;
    channel: AcquisitionChannel;
  }) {
    if (params.campaignId) {
      return prisma.campaign.findUnique({
        where: { id: params.campaignId },
        select: { id: true, code: true, name: true, channel: true, isActive: true },
      });
    }
    if (params.campaignCode) {
      return prisma.campaign.findUnique({
        where: { code: params.campaignCode },
        select: { id: true, code: true, name: true, channel: true, isActive: true },
      });
    }
    return prisma.campaign.findFirst({
      where: {
        isActive: true,
        channel: params.channel,
      },
      orderBy: { startDate: 'desc' },
      select: { id: true, code: true, name: true, channel: true, isActive: true },
    });
  },

  async findCompanyByNameInsensitive(db: PrismaDbClient, name: string) {
    return db.company.findFirst({
      where: {
        isDeleted: false,
        name: { equals: name, mode: 'insensitive' },
      },
      select: {
        id: true,
        name: true,
        sector: true,
        size: true,
        isClient: true,
        ownerId: true,
      },
    });
  },

  async findContactByEmail(db: PrismaDbClient, email: string) {
    return db.contact.findUnique({
      where: { email },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        jobTitle: true,
        isDecisionMaker: true,
        leadStatus: true,
        leadScore: true,
        channel: true,
        sourceDetail: true,
        companyId: true,
        campaignId: true,
        assignedToId: true,
        isDeleted: true,
      },
    });
  },

  async findLeadMarketingManager(db: PrismaDbClient) {
    return db.user.findFirst({
      where: {
        role: UserRole.MARKETING,
        isActive: true,
        isDeleted: false,
      },
      orderBy: [{ createdAt: 'asc' }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
      },
    });
  },
};

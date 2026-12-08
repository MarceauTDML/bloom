import {
  ClientSector,
  LeadStatus,
  OpportunityStage,
  Prisma,
  ProjectStatus,
  RenewalStatus,
  ServicePole,
  TicketPriority,
  TicketStatus,
} from '@prisma/client';
import { prisma } from '../../config/prisma.config';

export const dashboardRepo = {
  async fetchRawDashboardData(ownerFilterId?: string) {
    const now = new Date();
    const oppOwnerWhere: Prisma.OpportunityWhereInput = ownerFilterId
      ? { isDeleted: false, ownerId: ownerFilterId }
      : { isDeleted: false };

    const [
      wonOpportunities,
      openOpportunities,
      contactsByStatus,
      companiesSummary,
      projects,
      tickets,
      contracts,
      overdueOpportunities,
      pendingHandoverProjects,
      renewalAlertContracts,
      newLeadsToQualify,
      activeCampaignsCount,
    ] = await Promise.all([
      prisma.opportunity.findMany({
        where: { ...oppOwnerWhere, stage: OpportunityStage.WON },
        select: {
          id: true,
          pole: true,
          amountHT: true,
          createdAt: true,
          wonAt: true,
          company: {
            select: {
              sector: true,
              isInternational: true,
            },
          },
        },
      }),
      prisma.opportunity.findMany({
        where: {
          ...oppOwnerWhere,
          stage: {
            in: [
              OpportunityStage.PROSPECTION,
              OpportunityStage.QUALIFICATION,
              OpportunityStage.PROPOSAL_SENT,
              OpportunityStage.NEGOTIATION,
            ],
          },
        },
        select: {
          id: true,
          stage: true,
          pole: true,
          amountHT: true,
          probability: true,
          expectedCloseAt: true,
          nextFollowUpAt: true,
        },
      }),
      prisma.contact.groupBy({
        by: ['leadStatus'],
        where: {
          isDeleted: false,
          ...(ownerFilterId ? { assignedToId: ownerFilterId } : {}),
        },
        _count: { _all: true },
      }),
      prisma.company.groupBy({
        by: ['isClient', 'size'],
        where: { isDeleted: false },
        _count: { _all: true },
      }),
      prisma.project.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          reference: true,
          name: true,
          status: true,
          pole: true,
          budgetHT: true,
          startDate: true,
          deadline: true,
          completedAt: true,
          createdAt: true,
          company: { select: { id: true, name: true } },
        },
        orderBy: { budgetHT: 'desc' },
      }),
      prisma.supportTicket.findMany({
        select: {
          id: true,
          status: true,
          priority: true,
        },
      }),
      prisma.contract.findMany({
        where: ownerFilterId ? { ownerId: ownerFilterId } : undefined,
        select: {
          id: true,
          renewalStatus: true,
          annualValueHT: true,
          npsScore: true,
          csatScore: true,
        },
      }),
      prisma.opportunity.findMany({
        where: {
          ...oppOwnerWhere,
          stage: {
            in: [
              OpportunityStage.PROSPECTION,
              OpportunityStage.QUALIFICATION,
              OpportunityStage.PROPOSAL_SENT,
              OpportunityStage.NEGOTIATION,
            ],
          },
          nextFollowUpAt: { lte: now },
        },
        select: {
          id: true,
          reference: true,
          title: true,
          stage: true,
          amountHT: true,
          nextFollowUpAt: true,
          company: { select: { id: true, name: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { nextFollowUpAt: 'asc' },
        take: 10,
      }),
      prisma.project.findMany({
        where: {
          isDeleted: false,
          status: ProjectStatus.HANDOVER_PENDING,
        },
        select: {
          id: true,
          reference: true,
          name: true,
          pole: true,
          budgetHT: true,
          createdAt: true,
          company: { select: { id: true, name: true } },
          projectManager: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'asc' },
        take: 10,
      }),
      prisma.contract.findMany({
        where: {
          ...(ownerFilterId ? { ownerId: ownerFilterId } : {}),
          renewalStatus: RenewalStatus.ALERT_TRIGGERED,
        },
        select: {
          id: true,
          reference: true,
          title: true,
          annualValueHT: true,
          endDate: true,
          npsScore: true,
          company: { select: { id: true, name: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { endDate: 'asc' },
        take: 10,
      }),
      prisma.contact.findMany({
        where: {
          isDeleted: false,
          leadStatus: { in: [LeadStatus.NEW, LeadStatus.QUALIFYING] },
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          leadStatus: true,
          leadScore: true,
          channel: true,
          company: { select: { id: true, name: true } },
        },
        orderBy: [{ leadScore: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      }),
      prisma.campaign.count({
        where: { isActive: true },
      }),
    ]);

    return {
      wonOpportunities,
      openOpportunities,
      contactsByStatus,
      companiesSummary,
      projects,
      tickets,
      contracts,
      overdueOpportunities,
      pendingHandoverProjects,
      renewalAlertContracts,
      newLeadsToQualify,
      activeCampaignsCount,
      openTicketCount: tickets.filter(
        (t) =>
          t.status === TicketStatus.OPEN ||
          t.status === TicketStatus.IN_PROGRESS ||
          t.status === TicketStatus.WAITING_CLIENT
      ).length,
      urgentTicketCount: tickets.filter(
        (t) =>
          (t.status === TicketStatus.OPEN || t.status === TicketStatus.IN_PROGRESS) &&
          (t.priority === TicketPriority.URGENT || t.priority === TicketPriority.HIGH)
      ).length,
      poles: Object.values(ServicePole),
      sectors: Object.values(ClientSector),
    };
  },
};

import { LeadStatus, Prisma, ProjectStatus, RenewalStatus, UserRole } from '@prisma/client';
import { AuthenticatedUser } from '../../types/auth.types';
import { daysBetween } from '../../utils/date.util';
import { dashboardRepo } from './dashboard.repo';
import { computeKpiControlReport } from './kpi-control.service';
import { DashboardSummaryQuery } from './dashboard.validators';

const ANNUAL_REVENUE_TARGET_HT = new Prisma.Decimal('3600000.00');

export const dashboardService = {
  async getSummary(query: DashboardSummaryQuery, actor: AuthenticatedUser) {
    const ownerFilterId =
      query.scope === 'mine' && actor.role === UserRole.SALES ? actor.id : undefined;

    const [raw, kpiControl] = await Promise.all([
      dashboardRepo.fetchRawDashboardData(ownerFilterId),
      computeKpiControlReport(actor.role),
    ]);
    const now = new Date();

    // 1. Chiffre d'affaires gagné (Decimal exact)
    const wonRevenueDecimal = raw.wonOpportunities.reduce(
      (sum, o) => sum.add(o.amountHT),
      new Prisma.Decimal(0)
    );
    const targetCompletionPct = Number(
      wonRevenueDecimal.div(ANNUAL_REVENUE_TARGET_HT).mul(100).toFixed(1)
    );

    const internationalRevenueDecimal = raw.wonOpportunities
      .filter((o) => o.company.isInternational)
      .reduce((sum, o) => sum.add(o.amountHT), new Prisma.Decimal(0));
    const internationalRevenuePct = wonRevenueDecimal.greaterThan(0)
      ? Number(internationalRevenueDecimal.div(wonRevenueDecimal).mul(100).toFixed(1))
      : 0;

    // 2. Répartition CA par Pôle
    const revenueByPole = raw.poles.map((pole) => {
      const matching = raw.wonOpportunities.filter((o) => o.pole === pole);
      const total = matching.reduce((s, o) => s.add(o.amountHT), new Prisma.Decimal(0));
      const sharePct = wonRevenueDecimal.greaterThan(0)
        ? Number(total.div(wonRevenueDecimal).mul(100).toFixed(1))
        : 0;
      return {
        pole,
        missionsCount: matching.length,
        amountHT: total.toFixed(2),
        sharePct,
      };
    });

    // 3. Répartition CA par Secteur client
    const revenueBySector = raw.sectors.map((sector) => {
      const matching = raw.wonOpportunities.filter((o) => o.company.sector === sector);
      const total = matching.reduce((s, o) => s.add(o.amountHT), new Prisma.Decimal(0));
      const sharePct = wonRevenueDecimal.greaterThan(0)
        ? Number(total.div(wonRevenueDecimal).mul(100).toFixed(1))
        : 0;
      return {
        sector,
        missionsCount: matching.length,
        amountHT: total.toFixed(2),
        sharePct,
      };
    });

    // 4. Cycle de vente moyen (jours)
    const cycleDaysList = raw.wonOpportunities
      .filter((o): o is typeof o & { wonAt: Date } => o.wonAt !== null)
      .map((o) => Math.max(1, daysBetween(o.createdAt, o.wonAt)));
    const averageSalesCycleDays =
      cycleDaysList.length > 0
        ? Math.round(cycleDaysList.reduce((a, b) => a + b, 0) / cycleDaysList.length)
        : 0;

    // 5. Funnel Acquisition -> Pipeline
    const leadCounts: Record<LeadStatus, number> = {
      NEW: 0,
      QUALIFYING: 0,
      QUALIFIED: 0,
      DISQUALIFIED: 0,
    };
    for (const row of raw.contactsByStatus) {
      leadCounts[row.leadStatus] = row._count._all;
    }
    const totalLeads =
      leadCounts.NEW + leadCounts.QUALIFYING + leadCounts.QUALIFIED + leadCounts.DISQUALIFIED;
    const leadToDealRatePct =
      totalLeads > 0 ? Number(((raw.wonOpportunities.length / totalLeads) * 100).toFixed(1)) : 0;

    // 6. Pipeline commercial ouvert
    const pipelineGross = raw.openOpportunities.reduce(
      (s, o) => s.add(o.amountHT),
      new Prisma.Decimal(0)
    );
    const pipelineWeighted = raw.openOpportunities.reduce(
      (s, o) => s.add(o.amountHT.mul(o.probability).div(100)),
      new Prisma.Decimal(0)
    );
    const overdueCount = raw.openOpportunities.filter(
      (o) => o.nextFollowUpAt !== null && o.nextFollowUpAt.getTime() <= now.getTime()
    ).length;

    // 7. Synthèse Portefeuille Entreprises
    let activeClientsCount = 0;
    let prospectsCount = 0;
    for (const row of raw.companiesSummary) {
      if (row.isClient) activeClientsCount += row._count._all;
      else prospectsCount += row._count._all;
    }

    // 8. Synthèse Delivery & Support
    const deliverySummary = {
      handoverPendingCount: raw.projects.filter(
        (p) => p.status === ProjectStatus.HANDOVER_PENDING
      ).length,
      inProgressCount: raw.projects.filter((p) => p.status === ProjectStatus.IN_PROGRESS).length,
      completedCount: raw.projects.filter((p) => p.status === ProjectStatus.COMPLETED).length,
      openTicketsCount: raw.openTicketCount,
      urgentTicketsCount: raw.urgentTicketCount,
    };

    // 9. Synthèse Contrats & Fidélisation
    const activeOrAlertContracts = raw.contracts.filter(
      (c) =>
        c.renewalStatus === RenewalStatus.ACTIVE ||
        c.renewalStatus === RenewalStatus.ALERT_TRIGGERED ||
        c.renewalStatus === RenewalStatus.PROPOSAL_SENT ||
        c.renewalStatus === RenewalStatus.RENEWED
    );
    const arrDecimal = activeOrAlertContracts.reduce(
      (s, c) => s.add(c.annualValueHT),
      new Prisma.Decimal(0)
    );
    const npsValues = raw.contracts
      .map((c) => c.npsScore)
      .filter((v): v is number => v !== null);
    const csatValues = raw.contracts
      .map((c) => c.csatScore)
      .filter((v): v is number => v !== null);

    const retentionSummary = {
      totalContracts: raw.contracts.length,
      alertTriggeredCount: raw.contracts.filter(
        (c) => c.renewalStatus === RenewalStatus.ALERT_TRIGGERED
      ).length,
      annualRecurringRevenueHT: arrDecimal.toFixed(2),
      averageNps:
        npsValues.length > 0
          ? Number((npsValues.reduce((a, b) => a + b, 0) / npsValues.length).toFixed(1))
          : null,
      averageCsat:
        csatValues.length > 0
          ? Number((csatValues.reduce((a, b) => a + b, 0) / csatValues.length).toFixed(1))
          : null,
    };

    // 10. Actions urgentes adaptées au profil RBAC
    const includeSalesUrgent =
      actor.role === UserRole.ADMIN || actor.role === UserRole.SALES;
    const includeDeliveryUrgent =
      actor.role === UserRole.ADMIN || actor.role === UserRole.DELIVERY;
    const includeMarketingUrgent =
      actor.role === UserRole.ADMIN || actor.role === UserRole.MARKETING;

    return {
      roleView: actor.role,
      financials: {
        wonRevenueHT: wonRevenueDecimal.toFixed(2),
        annualRevenueTargetHT: ANNUAL_REVENUE_TARGET_HT.toFixed(2),
        targetCompletionPct,
        wonMissionsCount: raw.wonOpportunities.length,
        internationalRevenueHT: internationalRevenueDecimal.toFixed(2),
        internationalRevenuePct,
        averageSalesCycleDays,
        revenueByPole,
        revenueBySector,
      },
      acquisitionFunnel: {
        activeCampaignsCount: raw.activeCampaignsCount,
        totalLeads,
        leadsByStatus: leadCounts,
        openOpportunitiesCount: raw.openOpportunities.length,
        createdOpportunitiesCount: raw.openOpportunities.length + raw.wonOpportunities.length,
        wonOpportunitiesCount: raw.wonOpportunities.length,
        leadToDealRatePct,
      },
      portfolioSummary: {
        totalCompanies: activeClientsCount + prospectsCount,
        activeClientsCount,
        prospectsCount,
      },
      pipelineSummary: {
        openOpportunitiesCount: raw.openOpportunities.length,
        grossAmountHT: pipelineGross.toFixed(2),
        weightedAmountHT: pipelineWeighted.toFixed(2),
        overdueFollowUpsCount: overdueCount,
      },
      deliverySummary,
      retentionSummary,
      urgentActions: {
        overdueOpportunities: includeSalesUrgent ? raw.overdueOpportunities : [],
        pendingHandoverProjects: includeDeliveryUrgent ? raw.pendingHandoverProjects : [],
        renewalAlertContracts: includeSalesUrgent ? raw.renewalAlertContracts : [],
        newLeadsToQualify: includeMarketingUrgent ? raw.newLeadsToQualify : [],
      },
      kpiControl,
    };
  },
};

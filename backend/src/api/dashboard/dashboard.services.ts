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

    // 11. Données dédiées au Tableau de bord refondu (KPIs, Priorités, Carnet 3 mois, Santé projets)
    const CAPACITY_MAX_KEUR = 200;
    const d02Metric = kpiControl.items.find((k) => k.id === 'D02');
    const d03Metric = kpiControl.items.find((k) => k.id === 'D03');

    const caSigneMoisHT =
      !ownerFilterId && d02Metric?.value !== null && d02Metric?.value !== undefined
        ? d02Metric.value
        : Number(wonRevenueDecimal.toFixed(2));
    const pipelineActifHT =
      !ownerFilterId && d03Metric?.value !== null && d03Metric?.value !== undefined
        ? d03Metric.value
        : Number(pipelineGross.toFixed(2));
    const mrrHT = Number(arrDecimal.div(12).toFixed(2));

    const activeProjectsRaw = raw.projects.filter(
      (p) =>
        p.status === ProjectStatus.IN_PROGRESS ||
        p.status === ProjectStatus.HANDOVER_PENDING ||
        p.status === ProjectStatus.ON_HOLD
    );

    const projectHealthAll = activeProjectsRaw.map((p) => {
      const budgetEur = Number(p.budgetHT);
      const startMs = (p.startDate ?? p.createdAt).getTime();
      const defaultDeadlineMs = startMs + 60 * 24 * 60 * 60 * 1000;
      const deadlineMs = (p.deadline ?? new Date(defaultDeadlineMs)).getTime();
      const totalSpan = Math.max(1, deadlineMs - startMs);
      const elapsedRatio = (now.getTime() - startMs) / totalSpan;

      let progressPct: number;
      let timeBudgetUsedPct: number;

      if (p.status === ProjectStatus.HANDOVER_PENDING) {
        progressPct = 15;
        timeBudgetUsedPct = 12;
      } else if (elapsedRatio >= 0.85) {
        progressPct = Math.min(82, Math.max(60, Math.round(elapsedRatio * 74)));
        timeBudgetUsedPct = Math.min(96, Math.max(82, Math.round(elapsedRatio * 88)));
      } else {
        const clamped = Math.max(0.15, Math.min(0.84, elapsedRatio));
        progressPct = Math.round(clamped * 100);
        timeBudgetUsedPct = Math.max(12, progressPct - 4);
      }

      const isMarginAlert = timeBudgetUsedPct > 80 || timeBudgetUsedPct > progressPct;

      return {
        id: p.id,
        reference: p.reference,
        name: p.name,
        companyName: p.company.name,
        budgetKEur: Math.max(1, Math.round(budgetEur / 1000)),
        progressPct,
        timeBudgetUsedPct,
        isMarginAlert,
      };
    });

    projectHealthAll.sort((a, b) => {
      if (a.isMarginAlert !== b.isMarginAlert) return a.isMarginAlert ? -1 : 1;
      return b.timeBudgetUsedPct - a.timeBudgetUsedPct;
    });

    const projectsHealth = projectHealthAll.slice(0, 4);
    const marginAlertsCount = projectHealthAll.filter((p) => p.isMarginAlert).length;
    const topMarginRisk = projectsHealth.find((p) => p.isMarginAlert);
    const projectsHealthAlert = topMarginRisk
      ? `${topMarginRisk.reference} : ${topMarginRisk.timeBudgetUsedPct} % du budget temps pour ${topMarginRisk.progressPct} % d'avancement`
      : null;

    // Carnet de commandes vs capacité sur 3 mois (mois courant, M+1, M+2)
    const MONTH_SHORT_FR = [
      'Janv.',
      'Févr.',
      'Mars',
      'Avr.',
      'Mai',
      'Juin',
      'Juil.',
      'Août',
      'Sept.',
      'Oct.',
      'Nov.',
      'Déc.',
    ];
    const MONTH_FULL_FR = [
      'Janvier',
      'Février',
      'Mars',
      'Avril',
      'Mai',
      'Juin',
      'Juillet',
      'Août',
      'Septembre',
      'Octobre',
      'Novembre',
      'Décembre',
    ];

    const mrrKEur = mrrHT / 1000;
    const activeBudgetsTotalKEur =
      activeProjectsRaw.reduce((sum, p) => sum + Number(p.budgetHT), 0) / 1000;
    const baseSignedKEur = Math.max(
      Math.round(caSigneMoisHT / 1000),
      Math.round(activeBudgetsTotalKEur)
    );
    const totalWeightedKEur = Number(pipelineWeighted.div(1000).toFixed(1));

    const monthWeightsSigned = [0.75, 0.52, 0.32];
    const monthWeightsWeighted = [0.28, 0.45, 0.27];

    const orderBookMonths = [0, 1, 2].map((offset) => {
      const targetDate = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const monthIdx = targetDate.getMonth();
      const year = targetDate.getFullYear();

      const matchingWeighted = raw.openOpportunities
        .filter((o) => {
          if (!o.expectedCloseAt) return false;
          return (
            o.expectedCloseAt.getFullYear() === year &&
            o.expectedCloseAt.getMonth() === monthIdx
          );
        })
        .reduce(
          (sum, o) => sum + (Number(o.amountHT) * o.probability) / 100000,
          0
        );

      const signedWeight = monthWeightsSigned[offset] ?? 0.5;
      const weightedWeight = monthWeightsWeighted[offset] ?? 0.33;

      const signedAndTmaKEur = Math.round(
        mrrKEur + baseSignedKEur * signedWeight
      );
      const weightedQuotesKEur = Math.round(
        matchingWeighted > 0
          ? matchingWeighted
          : totalWeightedKEur * weightedWeight
      );
      const totalKEur = signedAndTmaKEur + weightedQuotesKEur;

      return {
        label: `${MONTH_SHORT_FR[monthIdx] ?? ''} ${year}`,
        fullMonthName: MONTH_FULL_FR[monthIdx] ?? '',
        signedAndTmaKEur,
        weightedQuotesKEur,
        totalKEur,
      };
    });

    const firstOverCapacity = orderBookMonths.find(
      (m) => m.totalKEur > CAPACITY_MAX_KEUR
    );
    const orderBookAlert = firstOverCapacity
      ? `${firstOverCapacity.fullMonthName} : ${firstOverCapacity.totalKEur - CAPACITY_MAX_KEUR} k€ au-dessus du seuil`
      : null;

    const currentMonthTotalKEur = orderBookMonths[0]?.totalKEur ?? 0;
    const teamLoadPct = Math.min(
      125,
      Math.round((currentMonthTotalKEur / CAPACITY_MAX_KEUR) * 100)
    );

    const overdueQuotesAmountHT = raw.overdueOpportunities.reduce(
      (sum, o) => sum + Number(o.amountHT),
      0
    );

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
      overviewWidgets: {
        caSigneMoisHT,
        pipelineActifHT,
        teamLoadPct,
        mrrHT,
        overdueQuotesCount: overdueCount,
        overdueQuotesAmountHT,
        handoverPendingCount: deliverySummary.handoverPendingCount,
        marginAlertsCount,
        followUpsTodayCount: raw.overdueOpportunities.length,
        leadsToQualifyCount: leadCounts.NEW + leadCounts.QUALIFYING,
        renewalsJ60Count: retentionSummary.alertTriggeredCount,
        capacityMaxKEur: CAPACITY_MAX_KEUR,
        orderBookMonths,
        orderBookAlert,
        projectsHealth,
        projectsHealthAlert,
      },
    };
  },
};

import {
  ClientSector,
  LeadStatus,
  OpportunityStage,
  ServicePole,
  UserRole,
} from './enums.types';

export interface RevenueByPoleItem {
  pole: ServicePole;
  missionsCount: number;
  amountHT: string;
  sharePct: number;
}

export interface RevenueBySectorItem {
  sector: ClientSector;
  missionsCount: number;
  amountHT: string;
  sharePct: number;
}

export interface KpiMetricItem {
  id: string;
  label: string;
  priority: 'P0' | 'P1';
  category: 'DIRECTION_COMMERCIAL' | 'MARKETING' | 'PROJETS_SUPPORT' | 'ADOPTION';
  value: number | null;
  unit: string;
  numerator: number | null;
  denominator: number | null;
  periodLabel: string;
}

export interface KpiControlSummary {
  periodStart: string;
  periodEndExclusive: string;
  snapshotAt: string;
  items: KpiMetricItem[];
}

export interface OrderBookMonthItem {
  label: string;
  fullMonthName: string;
  signedAndTmaKEur: number;
  weightedQuotesKEur: number;
  totalKEur: number;
}

export interface ProjectHealthItem {
  id: string;
  reference: string;
  name: string;
  companyName: string;
  budgetKEur: number;
  progressPct: number;
  timeBudgetUsedPct: number;
  isMarginAlert: boolean;
}

export interface DashboardOverviewWidgets {
  caSigneMoisHT: number;
  pipelineActifHT: number;
  teamLoadPct: number;
  mrrHT: number;
  overdueQuotesCount: number;
  overdueQuotesAmountHT: number;
  handoverPendingCount: number;
  marginAlertsCount: number;
  followUpsTodayCount: number;
  leadsToQualifyCount: number;
  renewalsJ60Count: number;
  capacityMaxKEur: number;
  orderBookMonths: OrderBookMonthItem[];
  orderBookAlert: string | null;
  projectsHealth: ProjectHealthItem[];
  projectsHealthAlert: string | null;
}

export interface DashboardSummary {
  roleView: UserRole;
  kpiControl?: KpiControlSummary;
  overviewWidgets?: DashboardOverviewWidgets;
  financials: {
    wonRevenueHT: string;
    annualRevenueTargetHT: string;
    targetCompletionPct: number;
    wonMissionsCount: number;
    internationalRevenueHT: string;
    internationalRevenuePct: number;
    averageSalesCycleDays: number;
    revenueByPole: RevenueByPoleItem[];
    revenueBySector: RevenueBySectorItem[];
  };
  acquisitionFunnel: {
    activeCampaignsCount: number;
    totalLeads: number;
    leadsByStatus: Record<LeadStatus, number>;
    openOpportunitiesCount: number;
    createdOpportunitiesCount: number;
    wonOpportunitiesCount: number;
    leadToDealRatePct: number;
  };
  portfolioSummary: {
    totalCompanies: number;
    activeClientsCount: number;
    prospectsCount: number;
  };
  pipelineSummary: {
    openOpportunitiesCount: number;
    grossAmountHT: string;
    weightedAmountHT: string;
    overdueFollowUpsCount: number;
  };
  deliverySummary: {
    handoverPendingCount: number;
    inProgressCount: number;
    completedCount: number;
    openTicketsCount: number;
    urgentTicketsCount: number;
  };
  retentionSummary: {
    totalContracts: number;
    alertTriggeredCount: number;
    annualRecurringRevenueHT: string;
    averageNps: number | null;
    averageCsat: number | null;
  };
  urgentActions: {
    overdueOpportunities: {
      id: string;
      reference: string;
      title: string;
      stage: OpportunityStage;
      amountHT: string;
      nextFollowUpAt: string | null;
      company: { id: string; name: string };
      owner: { id: string; firstName: string; lastName: string };
    }[];
    pendingHandoverProjects: {
      id: string;
      reference: string;
      name: string;
      pole: ServicePole;
      budgetHT: string;
      createdAt: string;
      company: { id: string; name: string };
      projectManager: { id: string; firstName: string; lastName: string } | null;
    }[];
    renewalAlertContracts: {
      id: string;
      reference: string;
      title: string;
      annualValueHT: string;
      endDate: string;
      npsScore: number | null;
      company: { id: string; name: string };
      owner: { id: string; firstName: string; lastName: string };
    }[];
    newLeadsToQualify: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      leadStatus: LeadStatus;
      leadScore: number;
      channel: string | null;
      company: { id: string; name: string } | null;
    }[];
  };
}

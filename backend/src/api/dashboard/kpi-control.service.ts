import {
  AuditAction,
  OpportunityStage,
  ProjectStatus,
  QuoteStatus,
  RenewalStatus,
  TicketStatus,
  UserRole,
} from '@prisma/client';
import { prisma } from '../../config/prisma.config';

export interface KpiControlItem {
  id: string;
  label: string;
  category: 'DIRECTION_COMMERCIAL' | 'MARKETING' | 'PROJETS_SUPPORT' | 'ADOPTION';
  priority: 'P0' | 'P1';
  value: number | null;
  unit: string;
  numerator: number | null;
  denominator: number | null;
  periodLabel: string;
}

export interface KpiControlReport {
  periodStart: string;
  periodEndExclusive: string;
  snapshotAt: string;
  items: KpiControlItem[];
}

const DEFAULT_PERIOD_START = '2026-11-01T00:00:00+01:00';
const DEFAULT_PERIOD_END_EXCLUSIVE = '2026-12-01T00:00:00+01:00';
const DEFAULT_SNAPSHOT_AT = '2026-12-07T09:00:00+01:00';

function toParisDateKey(d: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const year = parts.find((p) => p.type === 'year')?.value ?? '0000';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function round2(val: number | null): number | null {
  if (val === null || !Number.isFinite(val)) return null;
  return Math.round(val * 100) / 100;
}

function computeRate(num: number, den: number): number | null {
  if (den <= 0) return null;
  return round2((num / den) * 100);
}

const ROLE_ALLOWED_KPI_IDS: Record<UserRole, Set<string>> = {
  ADMIN: new Set([
    'D01', 'D02', 'D03', 'D04',
    'C01', 'C02', 'C03',
    'M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07',
    'P01', 'P02', 'P03',
    'S01', 'S02', 'S03', 'F01',
    'A01', 'A02',
  ]),
  SALES: new Set(['D01', 'D02', 'D03', 'D04', 'C01', 'C02', 'C03', 'F01']),
  MARKETING: new Set(['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07']),
  DELIVERY: new Set(['P01', 'P02', 'P03', 'S01', 'S02', 'S03', 'F01']),
};

export async function computeKpiControlReport(
  role: UserRole,
  options?: {
    periodStart?: string;
    periodEndExclusive?: string;
    snapshotAt?: string;
  }
): Promise<KpiControlReport> {
  const periodStartStr = options?.periodStart ?? DEFAULT_PERIOD_START;
  const periodEndStr = options?.periodEndExclusive ?? DEFAULT_PERIOD_END_EXCLUSIVE;
  const snapshotStr = options?.snapshotAt ?? DEFAULT_SNAPSHOT_AT;

  const start = new Date(periodStartStr);
  const end = new Date(periodEndStr);
  const snap = new Date(snapshotStr);
  const startDateKey = toParisDateKey(start);
  const endDateKey = toParisDateKey(end);
  const snapDateKey = toParisDateKey(snap);

  const inside = (d: Date | null | undefined): boolean =>
    d !== null && d !== undefined && d >= start && d < end && d <= snap;

  const [
    companies,
    contacts,
    campaigns,
    dailyStats,
    opportunities,
    quotes,
    activities,
    projects,
    tickets,
    satisfactionResponses,
    contracts,
    users,
    loginLogs,
  ] = await Promise.all([
    prisma.company.findMany({ where: { isDeleted: false } }),
    prisma.contact.findMany({ where: { isDeleted: false } }),
    prisma.campaign.findMany(),
    prisma.campaignDailyStat.findMany(),
    prisma.opportunity.findMany({ where: { isDeleted: false } }),
    prisma.quote.findMany(),
    prisma.activity.findMany(),
    prisma.project.findMany({ where: { isDeleted: false } }),
    prisma.supportTicket.findMany(),
    prisma.satisfactionResponse.findMany(),
    prisma.contract.findMany(),
    prisma.user.findMany({ where: { isDeleted: false } }),
    prisma.auditLog.findMany({ where: { action: AuditAction.LOGIN } }),
  ]);

  const companyById = new Map(companies.map((c) => [c.id, c]));
  const contactById = new Map(contacts.map((c) => [c.id, c]));

  // --- DIRECTION & COMMERCIAL ---
  const activeClients = companies.filter(
    (c) => c.isClient && c.relationshipStatus === 'active'
  );
  const wonInPeriod = opportunities.filter(
    (o) => o.stage === OpportunityStage.WON && inside(o.wonAt)
  );
  const lostInPeriod = opportunities.filter(
    (o) => o.stage === OpportunityStage.LOST && inside(o.lostAt)
  );
  const openAtSnap = opportunities.filter(
    (o) =>
      o.stage !== OpportunityStage.WON &&
      o.stage !== OpportunityStage.LOST &&
      o.createdAt <= snap
  );

  const wonAmountHT = round2(
    wonInPeriod.reduce((acc, o) => acc + Number(o.amountHT), 0)
  );
  const openPipelineHT = round2(
    openAtSnap.reduce((acc, o) => acc + Number(o.amountHT), 0)
  );

  const cycleDurationsDays = wonInPeriod
    .filter((o) => o.qualifiedAt !== null && o.wonAt !== null)
    .map((o) => (o.wonAt!.getTime() - o.qualifiedAt!.getTime()) / 86_400_000);
  const cycleSum = cycleDurationsDays.reduce((a, b) => a + b, 0);

  const lateQuoteFollowUps = activities.filter((a) => {
    const meta = a.metadata as Record<string, unknown> | null;
    if (!meta) return false;
    if (meta.rawType !== 'relance_devis' || meta.status !== 'a_faire') return false;
    if (typeof meta.dueAt !== 'string' || !meta.dueAt) return false;
    return new Date(meta.dueAt) < snap;
  });

  const latestQuoteByOpp = new Map<string, (typeof quotes)[number]>();
  for (const q of quotes) {
    const prev = latestQuoteByOpp.get(q.opportunityId);
    if (!prev || q.version > prev.version) {
      latestQuoteByOpp.set(q.opportunityId, q);
    }
  }
  const pendingQuotesCount = Array.from(latestQuoteByOpp.values()).filter(
    (q) => q.status === QuoteStatus.SENT
  ).length;

  // --- MARKETING ---
  const internalCampaignIds = new Set(
    campaigns.filter((c) => c.scope === 'acquisition_interne').map((c) => c.id)
  );
  const periodStats = dailyStats.filter((s) => {
    if (!internalCampaignIds.has(s.campaignId)) return false;
    const dk = toParisDateKey(s.date);
    return dk >= startDateKey && dk < endDateKey;
  });
  const statsComplete = periodStats.length > 0 && periodStats.every((s) => s.isComplete);
  const spendEur = statsComplete
    ? round2(periodStats.reduce((acc, s) => acc + s.spendCents, 0) / 100)
    : null;
  const totalImpressions = statsComplete
    ? periodStats.reduce((acc, s) => acc + s.impressions, 0)
    : null;
  const totalClicks = statsComplete
    ? periodStats.reduce((acc, s) => acc + s.clicks, 0)
    : null;

  const cohortLeads = contacts.filter(
    (c) => c.campaignId !== null && internalCampaignIds.has(c.campaignId) && inside(c.createdAt)
  );
  const cohortContactIds = new Set(cohortLeads.map((c) => c.id));
  const cohortCompanyIds = new Set(
    cohortLeads.map((c) => c.companyId).filter((id): id is string => id !== null)
  );

  const attributedWon = wonInPeriod.filter(
    (o) => o.campaignId !== null && internalCampaignIds.has(o.campaignId)
  );
  const attributedAmountHT = round2(
    attributedWon.reduce((acc, o) => acc + Number(o.amountHT), 0)
  );

  const acquiredCompanyIds = new Set<string>();
  for (const o of opportunities) {
    if (
      o.primaryContactId &&
      cohortContactIds.has(o.primaryContactId) &&
      o.stage === OpportunityStage.WON &&
      o.wonAt &&
      o.wonAt <= snap
    ) {
      const comp = companyById.get(o.companyId);
      if (comp?.firstWonAt && comp.firstWonAt.getTime() === o.wonAt.getTime()) {
        acquiredCompanyIds.add(o.companyId);
      }
    }
  }

  // --- PROJETS & SUPPORT ---
  const activeProjects = projects.filter(
    (p) =>
      p.status === ProjectStatus.HANDOVER_PENDING ||
      p.status === ProjectStatus.IN_PROGRESS ||
      p.status === ProjectStatus.ON_HOLD
  );
  const overdueProjects = activeProjects.filter(
    (p) => p.deadline !== null && toParisDateKey(p.deadline) < snapDateKey
  );
  const deliveredInPeriod = projects.filter(
    (p) => p.status === ProjectStatus.COMPLETED && inside(p.completedAt)
  );
  const onTimeDelivered = deliveredInPeriod.filter(
    (p) =>
      p.completedAt !== null &&
      p.deadline !== null &&
      toParisDateKey(p.completedAt) <= toParisDateKey(p.deadline)
  );

  const openTickets = tickets.filter(
    (t) => t.status === TicketStatus.OPEN || t.status === TicketStatus.IN_PROGRESS
  );
  const resolvedTickets = tickets.filter(
    (t) => t.status === TicketStatus.RESOLVED && inside(t.resolvedAt)
  );
  const resolutionHours = resolvedTickets
    .filter((t) => t.resolvedAt !== null)
    .map((t) => (t.resolvedAt!.getTime() - t.createdAt.getTime()) / 3_600_000);
  const resolutionHoursSum = resolutionHours.reduce((a, b) => a + b, 0);

  const periodSurveys = satisfactionResponses.filter((s) => inside(s.submittedAt));
  const positiveSurveys = periodSurveys.filter((s) => s.score >= 4);

  const dueContracts = contracts.filter((c) => {
    const dk = toParisDateKey(c.endDate);
    return dk >= startDateKey && dk < endDateKey;
  });
  const renewedContracts = dueContracts.filter(
    (c) => c.renewalStatus === RenewalStatus.RENEWED && c.renewedAt !== null && c.renewedAt <= snap
  );

  // --- ADOPTION ---
  const activeUsers = users.filter((u) => u.isActive);
  const activeUserIds = new Set(activeUsers.map((u) => u.id));
  const sevenDaysAgo = new Date(snap.getTime() - 7 * 86_400_000);
  const loggedUserIds = new Set(
    loginLogs
      .filter(
        (l) =>
          l.actorId !== null &&
          activeUserIds.has(l.actorId) &&
          l.createdAt >= sevenDaysAgo &&
          l.createdAt <= snap
      )
      .map((l) => l.actorId!)
  );

  const completeClients = activeClients.filter((c) => {
    if (!c.name || !c.sector || !c.ownerId || !c.primaryContactId) return false;
    const primaryContact = contactById.get(c.primaryContactId);
    return Boolean(primaryContact?.email);
  });

  const allItems: KpiControlItem[] = [
    {
      id: 'D01',
      label: 'Clients actifs',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P0',
      value: activeClients.length,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'D02',
      label: 'Contrats signés HT',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P0',
      value: wonAmountHT,
      unit: 'EUR HT',
      numerator: null,
      denominator: null,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'D03',
      label: 'Pipeline ouvert HT',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P0',
      value: openPipelineHT,
      unit: 'EUR HT',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'D04',
      label: 'Taux de gain',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P0',
      value: computeRate(wonInPeriod.length, wonInPeriod.length + lostInPeriod.length),
      unit: '%',
      numerator: wonInPeriod.length,
      denominator: wonInPeriod.length + lostInPeriod.length,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'C01',
      label: 'Cycle moyen de vente',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P1',
      value: cycleDurationsDays.length > 0 ? round2(cycleSum / cycleDurationsDays.length) : null,
      unit: 'j',
      numerator: round2(cycleSum),
      denominator: cycleDurationsDays.length,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'C02',
      label: 'Relances devis en retard',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P0',
      value: lateQuoteFollowUps.length,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'C03',
      label: 'Devis en attente',
      category: 'DIRECTION_COMMERCIAL',
      priority: 'P1',
      value: pendingQuotesCount,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'M01',
      label: "Dépenses d'acquisition",
      category: 'MARKETING',
      priority: 'P0',
      value: spendEur,
      unit: 'EUR',
      numerator: null,
      denominator: null,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'M02',
      label: 'Prospects générés',
      category: 'MARKETING',
      priority: 'P0',
      value: cohortLeads.length,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'M03',
      label: 'Taux de clic (CTR)',
      category: 'MARKETING',
      priority: 'P0',
      value:
        totalClicks !== null && totalImpressions !== null
          ? computeRate(totalClicks, totalImpressions)
          : null,
      unit: '%',
      numerator: totalClicks,
      denominator: totalImpressions,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'M04',
      label: 'Coût par prospect (CPL)',
      category: 'MARKETING',
      priority: 'P0',
      value: spendEur !== null && cohortLeads.length > 0 ? round2(spendEur / cohortLeads.length) : null,
      unit: 'EUR/prospect',
      numerator: spendEur,
      denominator: cohortLeads.length,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'M05',
      label: 'Contrats attribués campagnes',
      category: 'MARKETING',
      priority: 'P0',
      value: attributedAmountHT,
      unit: 'EUR HT',
      numerator: null,
      denominator: null,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'M06',
      label: 'Conversion cohorte',
      category: 'MARKETING',
      priority: 'P1',
      value: computeRate(acquiredCompanyIds.size, cohortCompanyIds.size),
      unit: '%',
      numerator: acquiredCompanyIds.size,
      denominator: cohortCompanyIds.size,
      periodLabel: 'Cohorte nov. au 07/12',
    },
    {
      id: 'M07',
      label: 'Coût média / nouveau client',
      category: 'MARKETING',
      priority: 'P1',
      value:
        spendEur !== null && acquiredCompanyIds.size > 0
          ? round2(spendEur / acquiredCompanyIds.size)
          : null,
      unit: 'EUR/client',
      numerator: spendEur,
      denominator: acquiredCompanyIds.size,
      periodLabel: 'Cohorte nov. au 07/12',
    },
    {
      id: 'P01',
      label: 'Projets actifs',
      category: 'PROJETS_SUPPORT',
      priority: 'P0',
      value: activeProjects.length,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'P02',
      label: 'Projets en retard',
      category: 'PROJETS_SUPPORT',
      priority: 'P0',
      value: overdueProjects.length,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'P03',
      label: "Livraisons à l'heure (OTD)",
      category: 'PROJETS_SUPPORT',
      priority: 'P1',
      value: computeRate(onTimeDelivered.length, deliveredInPeriod.length),
      unit: '%',
      numerator: onTimeDelivered.length,
      denominator: deliveredInPeriod.length,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'S01',
      label: 'Demandes clients ouvertes',
      category: 'PROJETS_SUPPORT',
      priority: 'P0',
      value: openTickets.length,
      unit: 'nombre',
      numerator: null,
      denominator: null,
      periodLabel: 'Stock au 07/12',
    },
    {
      id: 'S02',
      label: 'Temps moyen résolution',
      category: 'PROJETS_SUPPORT',
      priority: 'P1',
      value:
        resolutionHours.length > 0 ? round2(resolutionHoursSum / resolutionHours.length) : null,
      unit: 'h',
      numerator: round2(resolutionHoursSum),
      denominator: resolutionHours.length,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'S03',
      label: 'Satisfaction client (CSAT)',
      category: 'PROJETS_SUPPORT',
      priority: 'P1',
      value: computeRate(positiveSurveys.length, periodSurveys.length),
      unit: '%',
      numerator: positiveSurveys.length,
      denominator: periodSurveys.length,
      periodLabel: 'Novembre 2026',
    },
    {
      id: 'F01',
      label: 'Taux renouvellement contrats',
      category: 'PROJETS_SUPPORT',
      priority: 'P1',
      value: computeRate(renewedContracts.length, dueContracts.length),
      unit: '%',
      numerator: renewedContracts.length,
      denominator: dueContracts.length,
      periodLabel: 'Échéance nov. 2026',
    },
    {
      id: 'A01',
      label: 'Utilisateurs actifs (7j)',
      category: 'ADOPTION',
      priority: 'P1',
      value: loggedUserIds.size,
      unit: 'nombre',
      numerator: loggedUserIds.size,
      denominator: activeUsers.length,
      periodLabel: '30/11 au 07/12',
    },
    {
      id: 'A02',
      label: 'Complétude fiches clients',
      category: 'ADOPTION',
      priority: 'P1',
      value: computeRate(completeClients.length, activeClients.length),
      unit: '%',
      numerator: completeClients.length,
      denominator: activeClients.length,
      periodLabel: 'Stock au 07/12',
    },
  ];

  const allowed = ROLE_ALLOWED_KPI_IDS[role];
  return {
    periodStart: periodStartStr,
    periodEndExclusive: periodEndStr,
    snapshotAt: snapshotStr,
    items: allItems.filter((item) => allowed.has(item.id)),
  };
}

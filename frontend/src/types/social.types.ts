export interface SocialAccountItem {
  id: string;
  clientId: string;
  network: string;
  handle: string;
  url: string | null;
  verified: boolean;
  connectionMode: string;
  realPublishAllowed: boolean;
}

export interface SocialPublicationDestinationItem {
  id: string;
  publicationId: string;
  accountId: string;
  network: string;
  deliveryStatus: string;
  externalPostId: string | null;
  account: {
    id: string;
    network: string;
    handle: string;
    connectionMode: string;
  };
}

export interface SocialPublicationItem {
  id: string;
  clientId: string;
  title: string;
  body: string;
  mediaPath: string | null;
  mediaType: string | null;
  status: 'publiee' | 'programmee' | 'brouillon';
  publishedAt: string | null;
  scheduledAt: string | null;
  externalUrl: string | null;
  isFictional: boolean;
  mode: string;
  realCreateAllowed: boolean;
  client?: {
    id: string;
    name: string;
    sector: string;
  };
  destinations: SocialPublicationDestinationItem[];
}

export interface SocialCampaignMeasureItem {
  id: string;
  campaignId: string;
  clientId: string;
  measureType: string;
  measureStart: string;
  measureEnd: string;
  referenceDate: string;
  sourcePeriod: string;
  spendEur: number;
  impressions: number;
  platformReach: number;
  clicks: number;
  resultType: string;
  results: number;
  declaredAttributedRevEur: number;
  budgetConsoPct: number;
  frequency: number;
  ctrPct: number;
  cpcEur: number;
  cpmEur: number;
  clickToResultPct: number;
  costPerResultEur: number;
  declaredRoas: number;
  ga4EngagementPct: number | null;
  declaredSource: string;
  sourceConnected: boolean;
  crossPlatformDedup: string;
}

export interface SocialCampaignReportItem {
  id: string;
  campaignId: string;
  clientId: string;
  publicationId: string | null;
  sourcePublicationRef: string | null;
  diagnostic: string;
  strengths: string;
  warnings: string;
  improvements: string;
  aiRecommendation: string;
  nature: string;
  generatedByAi: boolean;
  businessValidation: string;
  autoApplyAllowed: boolean;
}

export interface SocialCampaignItem {
  id: string;
  clientId: string;
  name: string;
  businessScope: string;
  channel: string;
  sourceNetworkLabel: string;
  multichannelToClarify: boolean;
  creativeFormat: string;
  targetAudience: string;
  objective: string;
  status: 'terminee' | 'en_cours' | 'programmee';
  startDate: string;
  endDate: string;
  plannedBudgetEur: number;
  resultType: string;
  publicationId: string | null;
  sourcePublicationRef: string | null;
  publicationLinkStatus: string | null;
  connectionMode: string;
  isFictional: boolean;
  client?: {
    id: string;
    name: string;
    sector: string;
    salesOwnerLabel: string;
  };
  measure: SocialCampaignMeasureItem | null;
  report: SocialCampaignReportItem | null;
}

export interface SocialPendingLinkItem {
  id: string;
  origin: string;
  clientId: string;
  sourceCampaignId: string;
  sourcePublicationId: string;
  reason: string;
  status: string;
  expectedAction: string;
  client?: {
    id: string;
    name: string;
  };
}

export interface ResultTypeSummaryItem {
  typeResultat: string;
  campagnesAvecMesure: number;
  resultats: number | null;
  depensesEur: number | null;
  coutParResultatEur: number | null;
}

export interface WeightedSocialKpis {
  nombreCampagnes: number;
  campagnesAvecMesure: number;
  budgetPrevuEur: number;
  depensesEur: number;
  impressionsNonDedupliquees: number;
  clics: number;
  ctrPonderePct: number | null;
  cpcPondereEur: number | null;
  caAttribueDeclareEur: number;
  ratioCaAttribueSurDepenses: number | null;
  resultatsParType: ResultTypeSummaryItem[];
}

export interface SocialClientRecord {
  id: string;
  name: string;
  sector: string;
  wilsonSector: string;
  legalName: string;
  siren: string;
  nafCode: string;
  size: string;
  location: string;
  legalVerified: boolean;
  demoContact: string;
  demoEmail: string;
  annualBloomBudgetEur: number;
  salesOwnerLabel: string;
  crmCompanyId: string | null;
  crmOwnerId: string | null;
  isFictional: boolean;
  externalSendAllowed: boolean;
}

export interface SocialClientSummary extends SocialClientRecord {
  accounts: SocialAccountItem[];
  _count: {
    publications: number;
    campaigns: number;
    measures: number;
    pendingLinks: number;
  };
  publicationsParStatut: {
    publiee: number;
    programmee: number;
    brouillon: number;
  };
  campagnesParStatut: {
    terminee: number;
    en_cours: number;
    programmee: number;
  };
  kpis: WeightedSocialKpis;
}

export interface SocialOverviewResponse {
  meta: {
    referenceDate: string;
    mode: string;
    perimeterNote: string;
    pendingLinksCount: number;
    budgetAnnuelBloomEur: number;
  };
  kpis: WeightedSocialKpis;
  publicationsParStatut: {
    publiee: number;
    programmee: number;
    brouillon: number;
  };
  campagnesParStatut: {
    terminee: number;
    en_cours: number;
    programmee: number;
  };
  clients: SocialClientSummary[];
}

export interface SocialClientDetailResponse {
  client: SocialClientRecord;
  accounts: SocialAccountItem[];
  publications: SocialPublicationItem[];
  campaigns: SocialCampaignItem[];
  pendingLinks: SocialPendingLinkItem[];
  kpis: WeightedSocialKpis;
}

export interface SocialStagingResponse {
  pendingLinks: SocialPendingLinkItem[];
  multichannelCampaigns: (SocialCampaignItem & { client: { id: string; name: string } })[];
  weeklyStagingSummary: {
    totalRows: number;
    outOfPeriodCount: number;
    outOfPeriodRows: {
      id: string;
      campagne_id: string;
      client_id: string;
      semaine_iso: string;
      debut_semaine: string;
      fin_semaine: string;
      motif_staging: string;
      depenses_eur: number;
      impressions: number;
      clics: number;
      resultats: number;
      ca_attribue_declare_eur: number;
    }[];
    rule: string;
  };
  anomalies: {
    code: string;
    nombre?: number;
    decision?: string;
    campagnes?: string[];
  }[];
}

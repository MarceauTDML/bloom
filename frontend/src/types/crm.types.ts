import {
  AcquisitionChannel,
  ActivityType,
  ClientSector,
  CompanySize,
  LeadStatus,
  OpportunityStage,
  ProjectStatus,
  QuoteStatus,
  RenewalStatus,
  ServicePole,
  TicketPriority,
  TicketStatus,
  UserRole,
} from './enums.types';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface UserRef {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  jobTitle?: string;
  role?: UserRole;
}

export interface CampaignItem {
  id: string;
  code: string;
  name: string;
  channel: AcquisitionChannel;
  targetSector: ClientSector | null;
  budgetHT: string | null;
  startDate: string;
  endDate: string | null;
  isActive: boolean;
  createdAt: string;
  metrics: {
    leadsCount: number;
    qualifiedLeadsCount: number;
    opportunitiesCount: number;
    wonDealsCount: number;
    wonRevenueHT: string;
    roiPct: number | null;
  };
}

export interface CompanyItem {
  id: string;
  name: string;
  siret: string | null;
  sector: ClientSector | null;
  size: CompanySize;
  website: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  country: string;
  isInternational: boolean;
  isClient: boolean;
  annualRevenue: string | null;
  notes: string | null;
  ownerId: string | null;
  owner: UserRef | null;
  primaryContact?: {
    id: string;
    firstName: string;
    lastName: string;
    jobTitle: string | null;
    phone: string | null;
    email: string;
    isDecisionMaker: boolean;
  } | null;
  totalWonRevenueHT?: string;
  monthlyRecurringHT?: string;
  createdAt: string;
  _count?: {
    contacts: number;
    opportunities: number;
    projects: number;
    contracts: number;
  };
}

export interface ContactItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  isDecisionMaker: boolean;
  leadStatus: LeadStatus;
  leadScore: number;
  channel: AcquisitionChannel | null;
  sourceDetail: string | null;
  qualifiedAt: string | null;
  disqualifiedReason: string | null;
  companyId: string | null;
  company: {
    id: string;
    name: string;
    sector?: ClientSector;
    size?: CompanySize;
    isClient?: boolean;
  } | null;
  campaignId: string | null;
  campaign: {
    id: string;
    code: string;
    name: string;
    channel?: AcquisitionChannel;
    isActive?: boolean;
  } | null;
  assignedToId: string | null;
  assignedTo: UserRef | null;
  opportunities?: {
    id: string;
    reference: string;
    title: string;
    pole: ServicePole;
    amountHT: string;
    stage: OpportunityStage;
  }[];
  createdAt: string;
}

export interface QuoteItem {
  id: string;
  reference: string;
  version: number;
  amountHT: string;
  vatRate: string;
  status: QuoteStatus;
  sentAt: string | null;
  validUntil: string | null;
  acceptedAt: string | null;
  notes: string | null;
  opportunityId: string;
  documentId: string | null;
  document?: {
    id: string;
    fileName: string;
  } | null;
  createdAt: string;
}

export interface OpportunityItem {
  id: string;
  reference: string;
  title: string;
  pole: ServicePole;
  amountHT: string;
  probability: number;
  stage: OpportunityStage;
  expectedCloseAt: string | null;
  nextFollowUpAt: string | null;
  followUpCount: number;
  lastContactedAt: string | null;
  wonAt: string | null;
  lostAt: string | null;
  lostReason: string | null;
  commercialSummary: string | null;
  companyId: string;
  company: {
    id: string;
    name: string;
    sector: ClientSector | null;
    size: CompanySize;
    isClient: boolean;
  };
  primaryContactId: string | null;
  primaryContact: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    jobTitle: string | null;
  } | null;
  ownerId: string;
  owner: UserRef;
  campaignId: string | null;
  campaign: {
    id: string;
    code: string;
    name: string;
  } | null;
  project: {
    id: string;
    reference: string;
    name?: string;
    status: ProjectStatus;
    startDate?: string | null;
    deadline?: string | null;
  } | null;
  quotes?: QuoteItem[];
  activities?: ActivityItem[];
  documents?: DocumentItem[];
  isOverdueFollowUp?: boolean;
  _count?: {
    quotes: number;
  };
  createdAt: string;
}

export interface KanbanColumnData {
  stage: OpportunityStage;
  count: number;
  totalAmountHT: string;
  weightedAmountHT: string;
  overdueCount: number;
  items: OpportunityItem[];
}

export interface ProjectItem {
  id: string;
  reference: string;
  name: string;
  pole: ServicePole;
  status: ProjectStatus;
  clientBrief: string;
  targetKpis: string | null;
  deliverablesScope: string | null;
  handoverValidatedAt: string | null;
  performanceMetrics: Record<string, string | number | boolean | null> | null;
  performanceSummary: string | null;
  budgetHT: string;
  startDate: string | null;
  deadline: string | null;
  completedAt: string | null;
  companyId: string;
  company: {
    id: string;
    name: string;
    sector?: ClientSector;
    size?: CompanySize;
  };
  opportunityId: string | null;
  opportunity?: {
    id: string;
    reference: string;
    title: string;
    owner?: UserRef;
  } | null;
  projectManagerId: string | null;
  projectManager: UserRef | null;
  tickets?: TicketItem[];
  activities?: ActivityItem[];
  documents?: DocumentItem[];
  _count?: {
    tickets: number;
    documents: number;
  };
  createdAt: string;
}

export interface TicketItem {
  id: string;
  reference: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  slaDeadline: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  projectId: string | null;
  project?: {
    id: string;
    reference: string;
    name: string;
    pole?: ServicePole;
    company?: {
      id: string;
      name: string;
    };
  } | null;
  company?: {
    id: string;
    name: string;
  } | null;
  assignedToId: string | null;
  assignedTo: UserRef | null;
  createdAt: string;
}

export interface ContractItem {
  id: string;
  reference: string;
  title: string;
  pole: ServicePole;
  annualValueHT: string;
  startDate: string;
  endDate: string;
  alertLeadDays: number;
  alertTriggerDate: string;
  renewalStatus: RenewalStatus;
  autoRenew: boolean;
  npsScore: number | null;
  csatScore: number | null;
  performanceRecap: string | null;
  renewalProposalSentAt: string | null;
  daysUntilExpiration: number;
  companyId: string;
  company: {
    id: string;
    name: string;
    sector: ClientSector | null;
    size: CompanySize;
    projects: {
      id: string;
      reference: string;
      name: string;
      pole: ServicePole;
      status: ProjectStatus;
      performanceMetrics: Record<string, string | number | boolean | null> | null;
      performanceSummary: string | null;
    }[];
  };
  ownerId: string;
  owner: UserRef;
  opportunityId: string | null;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  subject: string;
  content: string | null;
  metadata: Record<string, unknown> | null;
  occurredAt: string;
  authorId: string;
  author: UserRef;
  company?: { id: string; name: string } | null;
  contact?: { id: string; firstName: string; lastName: string; email: string } | null;
  opportunity?: { id: string; reference: string; title: string } | null;
  project?: { id: string; reference: string; name: string } | null;
}

export interface DocumentItem {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageKey: string;
  category: string;
  uploadedById: string;
  uploadedBy?: UserRef;
  createdAt: string;
}

export interface Company360Detail extends CompanyItem {
  contacts: ContactItem[];
  opportunities: OpportunityItem[];
  projects: ProjectItem[];
  contracts: ContractItem[];
  documents: DocumentItem[];
  activities: ActivityItem[];
  aggregates: {
    totalWonRevenueHT: string;
    averageNpsScore: number | null;
  };
}

export interface InboundCaptureResult {
  deduplicated: boolean;
  leadScore: number;
  assignedSalesRep: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    openContactsCount: number;
  } | null;
  company: {
    id: string;
    name: string;
    sector: string;
    size: string;
    isClient: boolean;
  };
  contact: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    leadStatus: LeadStatus;
    leadScore: number;
    assignedToId: string | null;
  };
}

export interface CsvImportReport {
  totalRows: number;
  imported: number;
  updated: number;
  skippedDuplicates: number;
  errors: { row: number; email?: string; reason: string }[];
  createdContactIds: string[];
}

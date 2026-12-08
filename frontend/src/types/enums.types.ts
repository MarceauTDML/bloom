export type UserRole = 'ADMIN' | 'SALES' | 'MARKETING' | 'DELIVERY';

export type Department =
  | 'DIRECTION'
  | 'SALES'
  | 'MARKETING'
  | 'DEV_WEB'
  | 'UX_UI'
  | 'PROJECT_MANAGEMENT'
  | 'INFRASTRUCTURE'
  | 'HR';

export type ClientSector =
  | 'COMMERCE_ECOMMERCE'
  | 'SERVICES_ENTREPRISES'
  | 'TOURISME_LOISIRS'
  | 'INDUSTRIE';

export type CompanySize = 'PME' | 'ETI' | 'GE';

export type ServicePole =
  | 'MARKETING_DIGITAL'
  | 'DEV_WEB_UX'
  | 'MAINTENANCE_HEBERGEMENT';

export type LeadStatus = 'NEW' | 'QUALIFYING' | 'QUALIFIED' | 'DISQUALIFIED';

export type AcquisitionChannel =
  | 'INBOUND_WEB_FORM'
  | 'LINKEDIN_ADS'
  | 'GOOGLE_ADS_SEO'
  | 'EMAIL_CAMPAIGN'
  | 'WEBINAR_EVENT'
  | 'OUTBOUND_PROSPECTION'
  | 'REFERRAL';

export type OpportunityStage =
  | 'PROSPECTION'
  | 'QUALIFICATION'
  | 'PROPOSAL_SENT'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST';

export type QuoteStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';

export type ProjectStatus =
  | 'HANDOVER_PENDING'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'COMPLETED'
  | 'CANCELED';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type TicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'WAITING_CLIENT'
  | 'RESOLVED'
  | 'CLOSED';

export type RenewalStatus =
  | 'ACTIVE'
  | 'ALERT_TRIGGERED'
  | 'PROPOSAL_SENT'
  | 'RENEWED'
  | 'CHURNED';

export type ActivityType =
  | 'NOTE'
  | 'EMAIL'
  | 'CALL'
  | 'MEETING'
  | 'DOCUMENT_UPLOAD'
  | 'QUOTE_SENT'
  | 'STAGE_CHANGE'
  | 'HANDOVER_TRIGGERED'
  | 'RENEWAL_ALERT';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Direction',
  SALES: 'Commercial',
  MARKETING: 'Marketing',
  DELIVERY: 'Delivery / Production',
};

export const DEPARTMENT_LABELS: Record<Department, string> = {
  DIRECTION: 'Direction',
  SALES: 'Commerce',
  MARKETING: 'Marketing & Growth',
  DEV_WEB: 'Développement Web',
  UX_UI: 'Design UX/UI',
  PROJECT_MANAGEMENT: 'Gestion de Projet',
  INFRASTRUCTURE: 'Infrastructure & TMA',
  HR: 'Ressources Humaines',
};

export const SECTOR_LABELS: Record<ClientSector, string> = {
  COMMERCE_ECOMMERCE: 'Commerce & E-commerce',
  SERVICES_ENTREPRISES: 'Services aux entreprises',
  TOURISME_LOISIRS: 'Tourisme & Loisirs',
  INDUSTRIE: 'Industrie',
};

export const COMPANY_SIZE_LABELS: Record<CompanySize, string> = {
  PME: 'PME',
  ETI: 'ETI',
  GE: 'Grande Entreprise',
};

export const POLE_LABELS: Record<ServicePole, string> = {
  MARKETING_DIGITAL: 'Marketing Digital',
  DEV_WEB_UX: 'Développement Web & UX/UI',
  MAINTENANCE_HEBERGEMENT: 'Maintenance & Hébergement',
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'Nouveau',
  QUALIFYING: 'En qualification',
  QUALIFIED: 'Qualifié (SQL)',
  DISQUALIFIED: 'Disqualifié',
};

export const CHANNEL_LABELS: Record<AcquisitionChannel, string> = {
  INBOUND_WEB_FORM: 'Formulaire Web',
  LINKEDIN_ADS: 'LinkedIn Ads',
  GOOGLE_ADS_SEO: 'Google Ads / SEO',
  EMAIL_CAMPAIGN: 'Campagne Emailing',
  WEBINAR_EVENT: 'Webinar / Événement',
  OUTBOUND_PROSPECTION: 'Prospection Outbound',
  REFERRAL: 'Recommandation',
};

export const STAGE_LABELS: Record<OpportunityStage, string> = {
  PROSPECTION: 'Prospection',
  QUALIFICATION: 'Qualification',
  PROPOSAL_SENT: 'Devis envoyé',
  NEGOTIATION: 'Négociation',
  WON: 'Gagné (WON)',
  LOST: 'Perdu',
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: 'Brouillon',
  SENT: 'Envoyé',
  ACCEPTED: 'Accepté',
  REJECTED: 'Refusé',
  EXPIRED: 'Expiré',
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  HANDOVER_PENDING: 'Handover à valider',
  IN_PROGRESS: 'En cours',
  ON_HOLD: 'En attente client',
  COMPLETED: 'Livré',
  CANCELED: 'Annulé',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: 'Basse',
  MEDIUM: 'Moyenne',
  HIGH: 'Haute',
  URGENT: 'Urgente',
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Ouvert',
  IN_PROGRESS: 'En cours',
  WAITING_CLIENT: 'Attente client',
  RESOLVED: 'Résolu',
  CLOSED: 'Clôturé',
};

export const RENEWAL_STATUS_LABELS: Record<RenewalStatus, string> = {
  ACTIVE: 'Actif',
  ALERT_TRIGGERED: 'Alerte J-60',
  PROPOSAL_SENT: 'Proposition envoyée',
  RENEWED: 'Reconduit',
  CHURNED: 'Non renouvelé',
};

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  NOTE: 'Note interne',
  EMAIL: 'Email',
  CALL: 'Appel',
  MEETING: 'Réunion',
  DOCUMENT_UPLOAD: 'Document déposé',
  QUOTE_SENT: 'Devis envoyé',
  STAGE_CHANGE: 'Changement d’étape',
  HANDOVER_TRIGGERED: 'Transmission Delivery',
  RENEWAL_ALERT: 'Alerte renouvellement',
};

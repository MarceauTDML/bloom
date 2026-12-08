import * as fs from 'fs';
import * as path from 'path';
import * as argon2 from 'argon2';
import {
  AcquisitionChannel,
  ActivityType,
  AuditAction,
  ClientSector,
  CompanySize,
  Department,
  LeadStatus,
  OpportunityStage,
  Prisma,
  PrismaClient,
  ProjectStatus,
  QuoteStatus,
  RenewalStatus,
  ServicePole,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

const CSV_DIR = path.resolve(__dirname, 'data', 'csv');

type CsvRow = Record<string, string>;

function col(row: CsvRow | undefined, key: string): string {
  if (!row) return '';
  return row[key] ?? '';
}

// =============================================================================
// PARSEUR CSV UTF-8 (RFC 4180)
// =============================================================================

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i] ?? '';
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function readCsv(fileName: string): CsvRow[] {
  const fullPath = path.join(CSV_DIR, fileName);
  const raw = fs.readFileSync(fullPath, 'utf-8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const headerLine = lines[0];
  if (!headerLine) return [];
  const headers = parseCsvLine(headerLine);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row: CsvRow = {};
    headers.forEach((h, idx) => {
      row[h.trim()] = (values[idx] ?? '').trim();
    });
    return row;
  });
}

function parseOptionalDate(val: string | undefined): Date | null {
  if (!val) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    return new Date(`${val}T12:00:00+01:00`);
  }
  return new Date(val);
}

function centsToDecimal(centsStr: string): Prisma.Decimal {
  const cents = Number(centsStr || '0');
  return new Prisma.Decimal((cents / 100).toFixed(2));
}

function mapUserRole(raw: string): { role: UserRole; department: Department; jobTitle: string } {
  switch (raw) {
    case 'direction':
      return { role: UserRole.ADMIN, department: Department.DIRECTION, jobTitle: 'Direction Générale' };
    case 'admin':
      return { role: UserRole.ADMIN, department: Department.DIRECTION, jobTitle: 'Administration CRM' };
    case 'commercial':
      return { role: UserRole.SALES, department: Department.SALES, jobTitle: 'Commercial B2B' };
    case 'marketing':
      return { role: UserRole.MARKETING, department: Department.MARKETING, jobTitle: 'Chargé Marketing Digital' };
    case 'chef_projet':
      return { role: UserRole.DELIVERY, department: Department.PROJECT_MANAGEMENT, jobTitle: 'Chef de Projet Digital' };
    case 'developpeur':
      return { role: UserRole.DELIVERY, department: Department.DEV_WEB, jobTitle: 'Développeur Fullstack' };
    case 'support':
      return { role: UserRole.DELIVERY, department: Department.INFRASTRUCTURE, jobTitle: 'Support & Relation Client' };
    default:
      return { role: UserRole.SALES, department: Department.SALES, jobTitle: 'Collaborateur' };
  }
}

function splitDisplayName(displayName: string): { firstName: string; lastName: string } {
  const parts = displayName.trim().split(/\s+/);
  const first = parts[0] ?? displayName;
  if (parts.length <= 1) {
    return { firstName: first, lastName: 'Bloom' };
  }
  return {
    firstName: first,
    lastName: parts.slice(1).join(' '),
  };
}

function mapSector(raw: string): ClientSector | null {
  switch (raw) {
    case 'commerce_ecommerce':
      return ClientSector.COMMERCE_ECOMMERCE;
    case 'services_b2b':
      return ClientSector.SERVICES_ENTREPRISES;
    case 'tourisme_loisirs':
      return ClientSector.TOURISME_LOISIRS;
    case 'industrie':
      return ClientSector.INDUSTRIE;
    default:
      return null;
  }
}

function mapCompanySize(raw: string): CompanySize {
  switch (raw) {
    case 'ETI':
      return CompanySize.ETI;
    case 'GE':
      return CompanySize.GE;
    default:
      return CompanySize.PME;
  }
}

function mapChannel(raw: string): AcquisitionChannel {
  switch (raw) {
    case 'google_ads':
      return AcquisitionChannel.GOOGLE_ADS_SEO;
    case 'linkedin_ads':
      return AcquisitionChannel.LINKEDIN_ADS;
    case 'email':
      return AcquisitionChannel.EMAIL_CAMPAIGN;
    default:
      return AcquisitionChannel.INBOUND_WEB_FORM;
  }
}

function mapLeadStatus(raw: string | undefined): LeadStatus {
  switch (raw) {
    case 'nouveau':
      return LeadStatus.NEW;
    case 'qualifie':
    case 'converti':
      return LeadStatus.QUALIFIED;
    case 'perdu':
      return LeadStatus.DISQUALIFIED;
    default:
      return LeadStatus.QUALIFIED;
  }
}

function mapServicePole(raw: string): ServicePole {
  switch (raw) {
    case 'marketing':
      return ServicePole.MARKETING_DIGITAL;
    case 'developpement_web':
      return ServicePole.DEV_WEB_UX;
    case 'maintenance':
      return ServicePole.MAINTENANCE_HEBERGEMENT;
    default:
      return ServicePole.MARKETING_DIGITAL;
  }
}

function poleLabel(pole: ServicePole): string {
  switch (pole) {
    case ServicePole.MARKETING_DIGITAL:
      return 'Marketing Digital';
    case ServicePole.DEV_WEB_UX:
      return 'Développement Web';
    case ServicePole.MAINTENANCE_HEBERGEMENT:
      return 'Maintenance & Support';
  }
}

function mapOpportunityStage(raw: string): { stage: OpportunityStage; probability: number } {
  switch (raw) {
    case 'gagne':
      return { stage: OpportunityStage.WON, probability: 100 };
    case 'perdu':
      return { stage: OpportunityStage.LOST, probability: 0 };
    case 'qualifie':
      return { stage: OpportunityStage.QUALIFICATION, probability: 35 };
    case 'devis_envoye':
      return { stage: OpportunityStage.PROPOSAL_SENT, probability: 60 };
    case 'negociation':
      return { stage: OpportunityStage.NEGOTIATION, probability: 80 };
    default:
      return { stage: OpportunityStage.PROSPECTION, probability: 20 };
  }
}

function mapQuoteStatus(raw: string): QuoteStatus {
  switch (raw) {
    case 'brouillon':
      return QuoteStatus.DRAFT;
    case 'envoye':
      return QuoteStatus.SENT;
    case 'accepte':
      return QuoteStatus.ACCEPTED;
    case 'refuse':
      return QuoteStatus.REJECTED;
    default:
      return QuoteStatus.DRAFT;
  }
}

function mapProjectStatus(raw: string): ProjectStatus {
  switch (raw) {
    case 'livre':
      return ProjectStatus.COMPLETED;
    case 'en_cours':
      return ProjectStatus.IN_PROGRESS;
    case 'bloque':
      return ProjectStatus.ON_HOLD;
    case 'planifie':
      return ProjectStatus.HANDOVER_PENDING;
    default:
      return ProjectStatus.IN_PROGRESS;
  }
}

function mapTicketStatus(raw: string): TicketStatus {
  switch (raw) {
    case 'nouveau':
      return TicketStatus.OPEN;
    case 'en_cours':
      return TicketStatus.IN_PROGRESS;
    case 'resolu':
      return TicketStatus.RESOLVED;
    case 'annule':
      return TicketStatus.CLOSED;
    default:
      return TicketStatus.OPEN;
  }
}

function mapTicketPriority(raw: string): TicketPriority {
  switch (raw) {
    case 'basse':
      return TicketPriority.LOW;
    case 'haute':
      return TicketPriority.HIGH;
    case 'urgente':
      return TicketPriority.URGENT;
    default:
      return TicketPriority.MEDIUM;
  }
}

function mapRenewalStatus(raw: string): RenewalStatus {
  switch (raw) {
    case 'renouvele':
      return RenewalStatus.RENEWED;
    case 'perdu':
      return RenewalStatus.CHURNED;
    case 'a_confirmer':
      return RenewalStatus.ALERT_TRIGGERED;
    default:
      return RenewalStatus.ACTIVE;
  }
}

function mapActivityType(raw: string): ActivityType {
  switch (raw) {
    case 'relance_devis':
      return ActivityType.QUOTE_SENT;
    case 'email_importe':
      return ActivityType.EMAIL;
    default:
      return ActivityType.NOTE;
  }
}

async function clearDatabase(): Promise<void> {
  await prisma.socialPendingLink.deleteMany();
  await prisma.socialCampaignReport.deleteMany();
  await prisma.socialCampaignMeasure.deleteMany();
  await prisma.socialCampaign.deleteMany();
  await prisma.socialPublicationDestination.deleteMany();
  await prisma.socialPublication.deleteMany();
  await prisma.socialAccount.deleteMany();
  await prisma.socialClient.deleteMany();
  await prisma.satisfactionResponse.deleteMany();
  await prisma.campaignDailyStat.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.supportTicket.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.project.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.document.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.company.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
}

interface UnifiedSocialPayload {
  clients: {
    id: string;
    nom: string;
    secteur: string;
    secteur_source_wilson: string;
    raison_sociale_fournie: string;
    siren_fourni: string;
    code_naf_fourni: string;
    taille_fournie: string;
    localisation_fournie: string;
    informations_legales_verifiees: boolean;
    contact_demo: string;
    email_contact_demo: string;
    budget_annuel_bloom_eur: number;
    commercial_referent_libelle: string;
    entreprise_crm_id: string | null;
    commercial_crm_id: string | null;
    relation_fictive: boolean;
    envoi_externe_autorise: boolean;
    source?: string;
  }[];
  comptes_sociaux: {
    id: string;
    client_id: string;
    reseau: string;
    nom_compte: string;
    url: string | null;
    verifie: boolean;
    connexion: string;
    publication_reelle_autorisee: boolean;
  }[];
  publications: {
    id: string;
    client_id: string;
    titre: string;
    texte: string;
    media: string | null;
    type_media: string | null;
    statut: string;
    date_publication: string | null;
    date_programmation: string | null;
    lien_publication: string | null;
    donnee_fictive: boolean;
    mode: string;
    creation_reelle_autorisee: boolean;
  }[];
  destinations_publications: {
    publication_id: string;
    compte_id: string;
    reseau: string;
    statut_livraison: string;
    identifiant_publication_externe: string | null;
  }[];
  campagnes: {
    id: string;
    client_id: string;
    nom: string;
    portee_metier: string;
    canal: string;
    libelle_reseau_source: string;
    multicanal_a_preciser: boolean;
    format_creatif: string;
    audience_cible: string;
    objectif: string;
    statut: string;
    date_debut: string;
    date_fin: string;
    budget_prevu_eur: number;
    type_resultat: string;
    publication_id: string | null;
    publication_reference_source: string | null;
    lien_publication_statut: string | null;
    connexion: string;
    donnee_fictive: boolean;
    source?: string;
  }[];
  mesures_cumulees: {
    id: string;
    campagne_id: string;
    client_id: string;
    type_mesure: string;
    mesure_debut: string;
    mesure_fin: string;
    date_reference: string;
    periode_source: string;
    depenses_eur: number;
    impressions: number;
    portee_plateforme: number;
    clics: number;
    type_resultat: string;
    resultats: number;
    ca_attribue_declare_eur: number;
    conso_budget_pct: number;
    frequence: number;
    ctr_pct: number;
    cpc_eur: number;
    cpm_eur: number;
    taux_resultat_sur_clic_pct: number;
    cout_par_resultat_eur: number;
    roas_declare: number;
    engagement_ga4_pct_fourni: number | null;
    source_chiffres_declaree: string;
    source_reellement_connectee: boolean;
    deduplication_interplateformes: string;
  }[];
  rapports: {
    id: string;
    campagne_id: string;
    client_id: string;
    publication_id: string | null;
    publication_reference_source: string | null;
    diagnostic_source: string;
    points_forts_source: string;
    points_vigilance_source: string;
    ameliorations_source: string;
    recommandation_ia_source: string;
    nature: string;
    genere_par_modele_ia: boolean;
    validation_metier: string;
    application_automatique_autorisee: boolean;
  }[];
  liens_en_attente: {
    id: string;
    origine: string;
    client_id: string;
    campagne_id_source: string;
    publication_id_source: string;
    motif: string;
    statut: string;
    action_attendue: string;
  }[];
}

async function seedSocialModule(): Promise<UnifiedSocialPayload> {
  const jsonPath = path.resolve(__dirname, 'data', 'social', 'donnees_unifiees.json');
  const raw = fs.readFileSync(jsonPath, 'utf-8').replace(/^\uFEFF/, '');
  const data = JSON.parse(raw) as UnifiedSocialPayload;

  await prisma.socialClient.createMany({
    data: data.clients.map((c) => ({
      id: c.id,
      name: c.nom,
      sector: c.secteur,
      wilsonSector: c.secteur_source_wilson,
      legalName: c.raison_sociale_fournie,
      siren: c.siren_fourni,
      nafCode: c.code_naf_fourni,
      size: c.taille_fournie,
      location: c.localisation_fournie,
      legalVerified: c.informations_legales_verifiees,
      demoContact: c.contact_demo,
      demoEmail: c.email_contact_demo,
      annualBloomBudgetEur: c.budget_annuel_bloom_eur,
      salesOwnerLabel: c.commercial_referent_libelle,
      crmCompanyId: c.entreprise_crm_id,
      crmOwnerId: c.commercial_crm_id,
      isFictional: c.relation_fictive,
      externalSendAllowed: c.envoi_externe_autorise,
      source: c.source ?? null,
    })),
  });

  await prisma.socialAccount.createMany({
    data: data.comptes_sociaux.map((a) => ({
      id: a.id,
      clientId: a.client_id,
      network: a.reseau,
      handle: a.nom_compte,
      url: a.url,
      verified: a.verifie,
      connectionMode: a.connexion,
      realPublishAllowed: a.publication_reelle_autorisee,
    })),
  });

  await prisma.socialPublication.createMany({
    data: data.publications.map((p) => ({
      id: p.id,
      clientId: p.client_id,
      title: p.titre,
      body: p.texte,
      mediaPath: p.media ? `/${p.media.replace(/^medias\//, 'social-medias/')}` : null,
      mediaType: p.type_media,
      status: p.statut,
      publishedAt: parseOptionalDate(p.date_publication ?? undefined),
      scheduledAt: parseOptionalDate(p.date_programmation ?? undefined),
      externalUrl: p.lien_publication,
      isFictional: p.donnee_fictive,
      mode: p.mode,
      realCreateAllowed: p.creation_reelle_autorisee,
    })),
  });

  await prisma.socialPublicationDestination.createMany({
    data: data.destinations_publications.map((d) => ({
      publicationId: d.publication_id,
      accountId: d.compte_id,
      network: d.reseau,
      deliveryStatus: d.statut_livraison,
      externalPostId: d.identifiant_publication_externe,
    })),
  });

  await prisma.socialCampaign.createMany({
    data: data.campagnes.map((c) => ({
      id: c.id,
      clientId: c.client_id,
      name: c.nom,
      businessScope: c.portee_metier,
      channel: c.canal,
      sourceNetworkLabel: c.libelle_reseau_source,
      multichannelToClarify: c.multicanal_a_preciser,
      creativeFormat: c.format_creatif,
      targetAudience: c.audience_cible,
      objective: c.objectif,
      status: c.statut,
      startDate: parseOptionalDate(c.date_debut) ?? new Date(),
      endDate: parseOptionalDate(c.date_fin) ?? new Date(),
      plannedBudgetEur: c.budget_prevu_eur,
      resultType: c.type_resultat,
      publicationId: c.publication_id,
      sourcePublicationRef: c.publication_reference_source,
      publicationLinkStatus: c.lien_publication_statut,
      connectionMode: c.connexion,
      isFictional: c.donnee_fictive,
      source: c.source ?? null,
    })),
  });

  await prisma.socialCampaignMeasure.createMany({
    data: data.mesures_cumulees.map((m) => ({
      id: m.id,
      campaignId: m.campagne_id,
      clientId: m.client_id,
      measureType: m.type_mesure,
      measureStart: parseOptionalDate(m.mesure_debut) ?? new Date(),
      measureEnd: parseOptionalDate(m.mesure_fin) ?? new Date(),
      referenceDate: parseOptionalDate(m.date_reference) ?? new Date(),
      sourcePeriod: m.periode_source,
      spendEur: m.depenses_eur,
      impressions: m.impressions,
      platformReach: m.portee_plateforme,
      clicks: m.clics,
      resultType: m.type_resultat,
      results: m.resultats,
      declaredAttributedRevEur: m.ca_attribue_declare_eur,
      budgetConsoPct: m.conso_budget_pct,
      frequency: m.frequence,
      ctrPct: m.ctr_pct,
      cpcEur: m.cpc_eur,
      cpmEur: m.cpm_eur,
      clickToResultPct: m.taux_resultat_sur_clic_pct,
      costPerResultEur: m.cout_par_resultat_eur,
      declaredRoas: m.roas_declare,
      ga4EngagementPct: m.engagement_ga4_pct_fourni,
      declaredSource: m.source_chiffres_declaree,
      sourceConnected: m.source_reellement_connectee,
      crossPlatformDedup: m.deduplication_interplateformes,
    })),
  });

  await prisma.socialCampaignReport.createMany({
    data: data.rapports.map((r) => ({
      id: r.id,
      campaignId: r.campagne_id,
      clientId: r.client_id,
      publicationId: r.publication_id,
      sourcePublicationRef: r.publication_reference_source,
      diagnostic: r.diagnostic_source,
      strengths: r.points_forts_source,
      warnings: r.points_vigilance_source,
      improvements: r.ameliorations_source,
      aiRecommendation: r.recommandation_ia_source,
      nature: r.nature,
      generatedByAi: r.genere_par_modele_ia,
      businessValidation: r.validation_metier,
      autoApplyAllowed: r.application_automatique_autorisee,
    })),
  });

  await prisma.socialPendingLink.createMany({
    data: data.liens_en_attente.map((l) => ({
      id: l.id,
      origin: l.origine,
      clientId: l.client_id,
      sourceCampaignId: l.campagne_id_source,
      sourcePublicationId: l.publication_id_source,
      reason: l.motif,
      status: l.statut,
      expectedAction: l.action_attendue,
    })),
  });

  return data;
}

async function main(): Promise<void> {
  const existingUsersCount = await prisma.user.count();
  const forceSeed = process.env.SEED_FORCE === 'true';

  if (existingUsersCount > 0 && !forceSeed) {
    console.log(
      `[Seed] Base déjà peuplée (${existingUsersCount} utilisateurs). Utilisez SEED_FORCE=true pour réinitialiser avec le jeu CSV de Rajeeva.`
    );
    return;
  }

  console.log('🌱 Démarrage du seed Bloom CRM (jeu CSV exclusif Rajeeva — 07/12/2026)...');
  await clearDatabase();

  const defaultPasswordHash = await argon2.hash('Bloom2026!', {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  // ---------------------------------------------------------------------------
  // 1. UTILISATEURS (10 comptes — users.csv)
  // ---------------------------------------------------------------------------
  const usersRows = readCsv('users.csv');
  const userIdMap = new Map<string, string>();

  for (const row of usersRows) {
    const id = col(row, 'id');
    const { firstName, lastName } = splitDisplayName(col(row, 'display_name'));
    const mapped = mapUserRole(col(row, 'role'));
    const created = await prisma.user.create({
      data: {
        email: col(row, 'email'),
        passwordHash: defaultPasswordHash,
        firstName,
        lastName,
        jobTitle: mapped.jobTitle,
        role: mapped.role,
        department: mapped.department,
        isActive: col(row, 'is_active') === 'true',
      },
    });
    userIdMap.set(id, created.id);
  }

  // ---------------------------------------------------------------------------
  // 2. ENTREPRISES sans primaryContactId (32 entreprises — companies.csv)
  // ---------------------------------------------------------------------------
  const companiesRows = readCsv('companies.csv');
  const companyIdMap = new Map<string, string>();
  const companyNameMap = new Map<string, string>();

  for (const row of companiesRows) {
    const id = col(row, 'id');
    const country = col(row, 'country');
    const ownerCode = col(row, 'owner_id');
    const created = await prisma.company.create({
      data: {
        name: col(row, 'name'),
        sector: mapSector(col(row, 'sector')),
        size: mapCompanySize(col(row, 'customer_type')),
        country: country === 'FR' ? 'France' : country || 'France',
        isInternational: country !== '' && country !== 'FR',
        isClient: col(row, 'lifecycle_stage') === 'client',
        relationshipStatus: col(row, 'relationship_status') || 'active',
        ownerId: ownerCode ? (userIdMap.get(ownerCode) ?? null) : null,
        firstWonAt: parseOptionalDate(col(row, 'first_won_at')),
        createdAt: parseOptionalDate(col(row, 'created_at')) ?? new Date(),
      },
    });
    companyIdMap.set(id, created.id);
    companyNameMap.set(id, created.name);
  }

  // ---------------------------------------------------------------------------
  // 3. CAMPAGNES & STATS QUOTIDIENNES (5 campagnes + 125 stats)
  // ---------------------------------------------------------------------------
  const campaignsRows = readCsv('campaigns.csv');
  const campaignIdMap = new Map<string, string>();
  const campaignChannelMap = new Map<string, AcquisitionChannel>();

  for (const row of campaignsRows) {
    const id = col(row, 'id');
    const channel = mapChannel(col(row, 'channel'));
    const created = await prisma.campaign.create({
      data: {
        code: id,
        name: col(row, 'name'),
        scope: col(row, 'scope') || 'acquisition_interne',
        channel,
        budgetHT: centsToDecimal(col(row, 'budget_cents')),
        startDate: parseOptionalDate(col(row, 'start_date')) ?? new Date(),
        endDate: parseOptionalDate(col(row, 'end_date')),
        isActive: col(row, 'status') !== 'paused',
      },
    });
    campaignIdMap.set(id, created.id);
    campaignChannelMap.set(id, channel);
  }

  const dailyStatsRows = readCsv('campaign_daily_stats.csv');
  await prisma.campaignDailyStat.createMany({
    data: dailyStatsRows.map((row) => ({
      campaignId: campaignIdMap.get(col(row, 'campaign_id'))!,
      date: parseOptionalDate(col(row, 'date'))!,
      spendCents: Number(col(row, 'spend_cents') || '0'),
      impressions: Number(col(row, 'impressions') || '0'),
      clicks: Number(col(row, 'clicks') || '0'),
      isComplete: col(row, 'is_complete') === 'true',
      dataSource: col(row, 'data_source') || 'synthetic_import',
    })),
  });

  // ---------------------------------------------------------------------------
  // 4. CONTACTS & LEADS (40 contacts + 24 leads — contacts.csv & leads.csv)
  // ---------------------------------------------------------------------------
  const leadsRows = readCsv('leads.csv');
  const leadByContactId = new Map<string, CsvRow>();
  const leadById = new Map<string, CsvRow>();
  for (const lead of leadsRows) {
    leadByContactId.set(col(lead, 'contact_id'), lead);
    leadById.set(col(lead, 'id'), lead);
  }

  const contactsRows = readCsv('contacts.csv');
  const contactIdMap = new Map<string, string>();
  const primaryContactIdSet = new Set(
    companiesRows.map((c) => col(c, 'primary_contact_id')).filter((id) => id.length > 0)
  );

  for (const row of contactsRows) {
    const id = col(row, 'id');
    const companyCode = col(row, 'company_id');
    const lead = leadByContactId.get(id);
    const leadCampaignCode = col(lead, 'campaign_id');
    const campaignUuid = leadCampaignCode ? (campaignIdMap.get(leadCampaignCode) ?? null) : null;
    const channel = leadCampaignCode
      ? (campaignChannelMap.get(leadCampaignCode) ?? AcquisitionChannel.INBOUND_WEB_FORM)
      : null;
    const companyRow = companiesRows.find((c) => col(c, 'id') === companyCode);
    const assignedUserCode = col(lead, 'owner_id') || col(companyRow, 'owner_id');
    const leadStatusRaw = col(lead, 'status');

    const created = await prisma.contact.create({
      data: {
        firstName: col(row, 'first_name'),
        lastName: col(row, 'last_name'),
        email: col(row, 'email'),
        jobTitle: col(row, 'job_title') || null,
        isDecisionMaker: primaryContactIdSet.has(id),
        leadStatus: lead ? mapLeadStatus(leadStatusRaw) : LeadStatus.QUALIFIED,
        leadScore: lead
          ? leadStatusRaw === 'converti'
            ? 90
            : leadStatusRaw === 'qualifie'
              ? 75
              : 45
          : 80,
        channel,
        sourceDetail: lead ? col(lead, 'id') : null,
        qualifiedAt: lead ? parseOptionalDate(col(lead, 'qualified_at')) : null,
        companyId: companyIdMap.get(companyCode) ?? null,
        campaignId: campaignUuid,
        assignedToId: assignedUserCode ? (userIdMap.get(assignedUserCode) ?? null) : null,
        createdAt: parseOptionalDate(col(lead, 'created_at') || col(row, 'created_at')) ?? new Date(),
      },
    });
    contactIdMap.set(id, created.id);
  }

  // Mise à jour du primaryContactId sur les entreprises (CO010 reste null)
  for (const row of companiesRows) {
    const primaryCode = col(row, 'primary_contact_id');
    if (primaryCode) {
      const contactUuid = contactIdMap.get(primaryCode);
      const companyUuid = companyIdMap.get(col(row, 'id'));
      if (contactUuid && companyUuid) {
        await prisma.company.update({
          where: { id: companyUuid },
          data: { primaryContactId: contactUuid },
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 5. OPPORTUNITÉS (28 opportunités — opportunities.csv)
  // ---------------------------------------------------------------------------
  const activitiesRows = readCsv('activities.csv');
  const pendingFollowUpByOpp = new Map<string, Date>();
  for (const act of activitiesRows) {
    const oppCode = col(act, 'opportunity_id');
    const dueStr = col(act, 'due_at');
    if (col(act, 'type') === 'relance_devis' && col(act, 'status') === 'a_faire' && dueStr && oppCode) {
      const d = parseOptionalDate(dueStr);
      if (d) {
        const existing = pendingFollowUpByOpp.get(oppCode);
        if (!existing || d.getTime() < existing.getTime()) {
          pendingFollowUpByOpp.set(oppCode, d);
        }
      }
    }
  }

  const oppsRows = readCsv('opportunities.csv');
  const oppIdMap = new Map<string, string>();
  const oppMetaMap = new Map<string, { pole: ServicePole; amountHT: Prisma.Decimal }>();

  for (const row of oppsRows) {
    const id = col(row, 'id');
    const companyCode = col(row, 'company_id');
    const contactCode = col(row, 'contact_id');
    const leadCode = col(row, 'lead_id');
    const ownerCode = col(row, 'owner_id');
    const pole = mapServicePole(col(row, 'service_line'));
    const { stage, probability } = mapOpportunityStage(col(row, 'status'));
    const amountHT = centsToDecimal(col(row, 'amount_cents_ht'));
    const lead = leadCode ? leadById.get(leadCode) : undefined;
    const leadCampaignCode = col(lead, 'campaign_id');
    const campaignUuid = leadCampaignCode ? (campaignIdMap.get(leadCampaignCode) ?? null) : null;
    const closedAt = parseOptionalDate(col(row, 'closed_at'));
    const companyName = companyNameMap.get(companyCode) ?? companyCode;

    const created = await prisma.opportunity.create({
      data: {
        reference: id,
        title: `${poleLabel(pole)} — ${companyName}`,
        pole,
        amountHT,
        probability,
        stage,
        qualifiedAt: parseOptionalDate(col(row, 'qualified_at')),
        expectedCloseAt: parseOptionalDate(col(row, 'expected_close_date')),
        nextFollowUpAt: pendingFollowUpByOpp.get(id) ?? null,
        wonAt: stage === OpportunityStage.WON ? closedAt : null,
        lostAt: stage === OpportunityStage.LOST ? closedAt : null,
        lostReason: col(row, 'loss_reason') || null,
        commercialSummary:
          stage === OpportunityStage.WON
            ? `Contrat signé ${id} (${poleLabel(pole)}) pour ${companyName}.`
            : null,
        companyId: companyIdMap.get(companyCode)!,
        primaryContactId: contactCode ? (contactIdMap.get(contactCode) ?? null) : null,
        ownerId: userIdMap.get(ownerCode)!,
        campaignId: campaignUuid,
        createdAt: parseOptionalDate(col(row, 'created_at')) ?? new Date(),
      },
    });
    oppIdMap.set(id, created.id);
    oppMetaMap.set(id, { pole, amountHT });
  }

  // ---------------------------------------------------------------------------
  // 6. DEVIS (20 devis — quotes.csv)
  // ---------------------------------------------------------------------------
  const quotesRows = readCsv('quotes.csv');
  for (const row of quotesRows) {
    const status = mapQuoteStatus(col(row, 'status'));
    const decisionAt = parseOptionalDate(col(row, 'decision_at'));
    await prisma.quote.create({
      data: {
        reference: col(row, 'id'),
        version: Number(col(row, 'version') || '1'),
        amountHT: centsToDecimal(col(row, 'amount_cents_ht')),
        status,
        sentAt: parseOptionalDate(col(row, 'sent_at')),
        validUntil: parseOptionalDate(col(row, 'valid_until')),
        acceptedAt: status === QuoteStatus.ACCEPTED ? decisionAt : null,
        opportunityId: oppIdMap.get(col(row, 'opportunity_id'))!,
        createdAt: parseOptionalDate(col(row, 'created_at')) ?? new Date(),
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 7. PROJETS (12 projets — projects.csv)
  // ---------------------------------------------------------------------------
  const projectsRows = readCsv('projects.csv');
  const firstProjectByCompany = new Map<string, string>();

  for (const row of projectsRows) {
    const id = col(row, 'id');
    const companyCode = col(row, 'company_id');
    const oppCode = col(row, 'opportunity_id');
    const ownerCode = col(row, 'owner_id');
    const devCode = col(row, 'developer_id');
    const name = col(row, 'name');
    const oppMeta = oppMetaMap.get(oppCode);
    const briefValidated = col(row, 'brief_validated') === 'true';
    const startedAt = parseOptionalDate(col(row, 'started_at'));

    const created = await prisma.project.create({
      data: {
        reference: id,
        name,
        pole: oppMeta?.pole ?? ServicePole.DEV_WEB_UX,
        status: mapProjectStatus(col(row, 'status')),
        clientBrief: briefValidated
          ? `Brief validé pour ${name} (opportunité ${oppCode}).`
          : `Brief en attente de validation pour ${name} (opportunité ${oppCode}).`,
        briefValidated,
        handoverValidatedAt: briefValidated ? startedAt : null,
        budgetHT: oppMeta?.amountHT ?? new Prisma.Decimal('0.00'),
        startDate: startedAt,
        deadline: parseOptionalDate(col(row, 'committed_due_date')),
        completedAt: parseOptionalDate(col(row, 'delivered_at')),
        companyId: companyIdMap.get(companyCode)!,
        opportunityId: oppIdMap.get(oppCode) ?? null,
        projectManagerId: ownerCode ? (userIdMap.get(ownerCode) ?? null) : null,
        developerId: devCode ? (userIdMap.get(devCode) ?? null) : null,
        createdAt: parseOptionalDate(col(row, 'created_at')) ?? new Date(),
      },
    });

    if (!firstProjectByCompany.has(companyCode)) {
      firstProjectByCompany.set(companyCode, created.id);
    }
  }

  // ---------------------------------------------------------------------------
  // 8. ACTIVITÉS (14 activités — activities.csv)
  // ---------------------------------------------------------------------------
  for (const row of activitiesRows) {
    const id = col(row, 'id');
    const rawType = col(row, 'type');
    const status = col(row, 'status');
    const companyCode = col(row, 'company_id');
    const oppCode = col(row, 'opportunity_id');

    await prisma.activity.create({
      data: {
        type: mapActivityType(rawType),
        subject:
          rawType === 'relance_devis'
            ? `Relance devis (${status === 'a_faire' ? 'À faire' : 'Terminée'}) — ${id}`
            : `Échange client — ${id}`,
        content: col(row, 'summary') || null,
        metadata: {
          sourceId: id,
          rawType,
          status,
          dueAt: col(row, 'due_at') || null,
          completedAt: col(row, 'completed_at') || null,
        },
        occurredAt: parseOptionalDate(col(row, 'occurred_at')) ?? new Date(),
        authorId: userIdMap.get(col(row, 'owner_id'))!,
        companyId: companyCode ? (companyIdMap.get(companyCode) ?? null) : null,
        opportunityId: oppCode ? (oppIdMap.get(oppCode) ?? null) : null,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 9. TICKETS SUPPORT & SATISFACTION (12 tickets + 6 réponses CSAT)
  // ---------------------------------------------------------------------------
  const ticketsRows = readCsv('tickets.csv');
  const ticketIdMap = new Map<string, string>();

  for (const row of ticketsRows) {
    const id = col(row, 'id');
    const companyCode = col(row, 'company_id');
    const ownerCode = col(row, 'owner_id');
    const statusRaw = col(row, 'status');
    const subject = col(row, 'subject');
    const openedAt = parseOptionalDate(col(row, 'opened_at')) ?? new Date();

    const created = await prisma.supportTicket.create({
      data: {
        reference: id,
        subject,
        description: `${subject} (statut source : ${statusRaw})`,
        priority: mapTicketPriority(col(row, 'priority')),
        status: mapTicketStatus(statusRaw),
        resolvedAt: parseOptionalDate(col(row, 'resolved_at')),
        companyId: companyIdMap.get(companyCode) ?? null,
        projectId: firstProjectByCompany.get(companyCode) ?? null,
        assignedToId: ownerCode ? (userIdMap.get(ownerCode) ?? null) : null,
        createdAt: openedAt,
      },
    });
    ticketIdMap.set(id, created.id);
  }

  const satisfactionRows = readCsv('satisfaction_responses.csv');
  for (const row of satisfactionRows) {
    const ticketUuid = ticketIdMap.get(col(row, 'ticket_id'));
    const companyUuid = companyIdMap.get(col(row, 'company_id'));
    if (ticketUuid && companyUuid) {
      await prisma.satisfactionResponse.create({
        data: {
          ticketId: ticketUuid,
          companyId: companyUuid,
          score: Number(col(row, 'score_1_to_5')),
          submittedAt: parseOptionalDate(col(row, 'submitted_at')) ?? new Date(),
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 10. CONTRATS (8 contrats — contracts.csv)
  // ---------------------------------------------------------------------------
  const contractsRows = readCsv('contracts.csv');
  for (const row of contractsRows) {
    const id = col(row, 'id');
    const companyCode = col(row, 'company_id');
    const pole = mapServicePole(col(row, 'service_line'));
    const endDate = parseOptionalDate(col(row, 'original_end_date')) ?? new Date();
    const startDate = new Date(endDate);
    startDate.setFullYear(startDate.getFullYear() - 1);
    const alertTriggerDate = new Date(endDate);
    alertTriggerDate.setDate(alertTriggerDate.getDate() - 60);
    const renewedAt = parseOptionalDate(col(row, 'renewed_at'));
    const companyName = companyNameMap.get(companyCode) ?? companyCode;

    await prisma.contract.create({
      data: {
        reference: id,
        title: `Contrat ${poleLabel(pole)} — ${companyName}`,
        pole,
        annualValueHT: centsToDecimal(col(row, 'annual_fee_cents_ht')),
        startDate,
        endDate,
        alertLeadDays: 60,
        alertTriggerDate,
        renewalStatus: mapRenewalStatus(col(row, 'renewal_status')),
        renewedAt,
        renewalProposalSentAt: renewedAt,
        companyId: companyIdMap.get(companyCode)!,
        ownerId: userIdMap.get(col(row, 'owner_id'))!,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 11. CONNEXIONS (10 événements — login_events.csv)
  // ---------------------------------------------------------------------------
  const loginRows = readCsv('login_events.csv');
  for (const row of loginRows) {
    const userUuid = userIdMap.get(col(row, 'user_id'));
    const occurredAt = parseOptionalDate(col(row, 'occurred_at'));
    if (userUuid && occurredAt) {
      await prisma.user.update({
        where: { id: userUuid },
        data: { lastLoginAt: occurredAt },
      });
      await prisma.auditLog.create({
        data: {
          entityType: 'User',
          entityId: userUuid,
          action: AuditAction.LOGIN,
          actorId: userUuid,
          newValues: { sourceId: col(row, 'id'), event: col(row, 'event') },
          createdAt: occurredAt,
        },
      });
    }
  }

  const socialData = await seedSocialModule();

  console.log('✅ Seed Bloom CRM (CSV Rajeeva) terminé avec succès :');
  console.log(`   • Utilisateurs : ${usersRows.length}`);
  console.log(`   • Entreprises : ${companiesRows.length}`);
  console.log(`   • Contacts : ${contactsRows.length} (dont ${leadsRows.length} leads)`);
  console.log(`   • Campagnes : ${campaignsRows.length} (${dailyStatsRows.length} stats quotidiennes)`);
  console.log(`   • Opportunités : ${oppsRows.length}`);
  console.log(`   • Devis : ${quotesRows.length}`);
  console.log(`   • Projets : ${projectsRows.length}`);
  console.log(`   • Activités : ${activitiesRows.length}`);
  console.log(`   • Tickets : ${ticketsRows.length} (${satisfactionRows.length} réponses CSAT)`);
  console.log(`   • Contrats : ${contractsRows.length}`);
  console.log(`   • Événements de connexion : ${loginRows.length}`);
  console.log(
    `   • Module Social & Ads : ${socialData.clients.length} dossiers, ${socialData.comptes_sociaux.length} comptes, ${socialData.publications.length} publications, ${socialData.campagnes.length} campagnes (${socialData.mesures_cumulees.length} mesures, ${socialData.liens_en_attente.length} liens en attente)`
  );
  console.log('   • Mot de passe démo (tous comptes) : Bloom2026!');
}

main()
  .catch((err) => {
    console.error('❌ Erreur lors du seed CSV Rajeeva :', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

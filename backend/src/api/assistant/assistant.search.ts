import { UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { AuthenticatedUser } from '../../types/auth.types';

export function getAssistantScopes(role: UserRole) {
  return {
    canSeeMarketing: role === UserRole.ADMIN || role === UserRole.MARKETING || role === UserRole.SALES,
    canSeeSales: role === UserRole.ADMIN || role === UserRole.SALES || role === UserRole.DELIVERY,
    canSeeDelivery: role === UserRole.ADMIN || role === UserRole.DELIVERY || role === UserRole.SALES,
    isAdmin: role === UserRole.ADMIN,
  };
}

interface SitePage {
  title: string;
  path?: string;
  description: string;
  keywords: string[];
}

// Source unique du guide : sert à la recherche locale et au prompt système Mistral.
export const SITE_PAGES: SitePage[] = [
  {
    title: 'Pilotage',
    path: '/dashboard',
    description:
      '4 cartes KPIs, progression objectif annuel, graphiques CA par pôle et secteur, tunnel de conversion, actions urgentes et grille des 23 KPIs de contrôle. Boutons ADMIN : « Scanner relances devis » et « Scanner contrats J-60 ».',
    keywords: ['pilotage', 'tableau de bord', 'dashboard', 'scanner'],
  },
  {
    title: 'Leads entrants',
    path: '/acquisition/leads',
    description: 'qualification des leads MQL → SQL (attribution Round-Robin).',
    keywords: ['leads entrants', 'qualifier', 'qualification', 'round-robin', 'round robin'],
  },
  {
    title: 'Campagnes',
    path: '/acquisition/campaigns',
    description: 'suivi du ROI des campagnes d’acquisition internes.',
    keywords: ['campagnes internes', 'campagnes d\'acquisition', 'roi'],
  },
  {
    title: 'Formulaire public de démo',
    path: '/capture-lead',
    description: 'formulaire public de demande de démo.',
    keywords: ['formulaire', 'capture-lead', 'demande de demo'],
  },
  {
    title: 'Social & Ads',
    path: '/social/overview',
    description:
      '5 dossiers clients (CLI-001 à CLI-005), 15 publications en mode simulation (création brouillon / programmation simulée), 25 campagnes (20 mesurées + 5 programmées) et 25 rapports pré-rédigés à valider.',
    keywords: ['social & ads', 'social et ads', 'social ads', 'dossiers clients', 'publication', 'publications', 'rapports'],
  },
  {
    title: 'Liens & Staging',
    path: '/social/staging',
    description: 'onglet Social & Ads regroupant les 30 liens en attente et les 3 semaines 2026-S40 hors période.',
    keywords: ['staging', 'liens en attente'],
  },
  {
    title: 'Clients 360° — Entreprises',
    path: '/crm/companies',
    description: 'annuaire entreprises et fiches 360° (contacts, deals, projets, contrats, GED, timeline d’activités).',
    keywords: ['entreprises', 'entreprise', 'fiche 360', 'clients 360', 'fiche client', 'annuaire'],
  },
  {
    title: 'Clients 360° — Contacts',
    path: '/crm/contacts',
    description: 'annuaire des contacts et leads.',
    keywords: ['contacts', 'contact'],
  },
  {
    title: 'Ventes — Pipeline',
    path: '/sales/pipeline',
    description:
      'Kanban 5 colonnes (Prospection, Qualification, Devis envoyé, Négociation, Gagné). Générer un devis PDF + l’envoyer déclenche une relance J+7. Passer en Gagné requiert un brief commercial et crée automatiquement un projet en HANDOVER_PENDING.',
    keywords: ['pipeline', 'kanban', 'devis', 'opportunite', 'opportunites', 'gagne', 'brief commercial'],
  },
  {
    title: 'Projets',
    path: '/delivery/projects',
    description: 'suivi des projets avec validation du handover.',
    keywords: ['projets', 'projet', 'handover'],
  },
  {
    title: 'Tickets support',
    path: '/delivery/tickets',
    description: 'tickets support avec SLA.',
    keywords: ['tickets', 'ticket', 'sla'],
  },
  {
    title: 'Contrats',
    path: '/retention/contracts',
    description: 'contrats avec alertes J-60 et proposition de renouvellement en 1 clic.',
    keywords: ['contrats', 'contrat', 'renouvellement', 'renouveler', 'j-60'],
  },
  {
    title: 'Import CSV',
    path: '/admin/import',
    description: 'import CSV avec dédoublonnage par email.',
    keywords: ['import', 'importer', 'csv', 'doublon', 'doublons', 'dedoublonnage'],
  },
  {
    title: 'Utilisateurs & Rôles',
    path: '/admin/users',
    description: 'gestion des utilisateurs et de leurs rôles.',
    keywords: ['utilisateurs', 'utilisateur', 'roles', 'droits'],
  },
  {
    title: 'Audit Logs',
    path: '/admin/audit-logs',
    description: 'journal d’audit des actions.',
    keywords: ['audit', 'logs', 'journal'],
  },
  {
    title: 'Visite guidée',
    description: 'bouton « ? » en haut à droite pour relancer la visite guidée.',
    keywords: ['visite guidee', 'tutoriel', 'tuto'],
  },
];

const MAX_RESULTS = 5;
// Les écrans ne répondent qu'aux questions d'usage ; « quels tickets sont ouverts ? » part chez Mistral.
const HOW_TO_PATTERN =
  /(^|[^a-z])(comment|ou (trouver|trouve|se trouve|est|sont|voir|aller|acceder)|a quoi sert|c'est quoi|qu'est-ce|explique)([^a-z]|$)/;

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase();
}

// Mot-clé précis : le terme entier doit figurer dans la question, pas un fragment (« demo 2 » ≠ « demo 21 »).
export function containsKeyword(normalizedText: string, term: string | null | undefined): boolean {
  const t = normalize(term ?? '').trim();
  if (t.length < 3) return false;
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(normalizedText);
}

const day = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : '—');
const person = (u: { firstName: string; lastName: string } | null | undefined) =>
  u ? `${u.firstName} ${u.lastName}` : '—';

interface Searchable {
  terms: (string | null | undefined)[];
  line: string;
}

// shortcut: charge tous les enregistrements à chaque question (quelques centaines ici) ; passer à une recherche SQL au-delà de quelques milliers.
async function loadSearchables(actor: AuthenticatedUser): Promise<Searchable[]> {
  const { canSeeMarketing, canSeeSales, canSeeDelivery } = getAssistantScopes(actor.role);

  const [companies, contacts, opportunities, contracts, projects, tickets, campaigns, socialClients, socialCampaigns] =
    await Promise.all([
      prisma.company.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          name: true,
          sector: true,
          size: true,
          city: true,
          isClient: true,
          relationshipStatus: true,
          owner: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.contact.findMany({
        where: { isDeleted: false },
        select: {
          firstName: true,
          lastName: true,
          email: true,
          jobTitle: true,
          leadStatus: true,
          company: { select: { name: true } },
        },
      }),
      canSeeSales
        ? prisma.opportunity.findMany({
            where: { isDeleted: false },
            select: {
              reference: true,
              title: true,
              stage: true,
              amountHT: true,
              nextFollowUpAt: true,
              companyId: true,
              owner: { select: { firstName: true, lastName: true } },
            },
          })
        : Promise.resolve([]),
      canSeeSales
        ? prisma.contract.findMany({
            select: {
              reference: true,
              title: true,
              annualValueHT: true,
              endDate: true,
              renewalStatus: true,
              companyId: true,
            },
          })
        : Promise.resolve([]),
      canSeeDelivery
        ? prisma.project.findMany({
            where: { isDeleted: false },
            select: {
              reference: true,
              name: true,
              status: true,
              deadline: true,
              companyId: true,
              projectManager: { select: { firstName: true, lastName: true } },
            },
          })
        : Promise.resolve([]),
      canSeeDelivery
        ? prisma.supportTicket.findMany({
            select: {
              reference: true,
              subject: true,
              status: true,
              priority: true,
              slaDeadline: true,
              company: { select: { name: true } },
            },
          })
        : Promise.resolve([]),
      canSeeMarketing
        ? prisma.campaign.findMany({
            select: { code: true, name: true, channel: true, budgetHT: true, isActive: true },
          })
        : Promise.resolve([]),
      prisma.socialClient.findMany({
        select: { id: true, name: true, sector: true, annualBloomBudgetEur: true },
      }),
      prisma.socialCampaign.findMany({
        select: {
          id: true,
          name: true,
          channel: true,
          status: true,
          plannedBudgetEur: true,
          client: { select: { name: true } },
        },
      }),
    ]);

  const companyName = new Map(companies.map((c) => [c.id, c.name]));

  return [
    ...companies.map((c) => {
      const opps = opportunities.filter((o) => o.companyId === c.id).map((o) => o.reference);
      const ctrs = contracts.filter((k) => k.companyId === c.id).map((k) => k.reference);
      const prjs = projects.filter((p) => p.companyId === c.id).map((p) => p.reference);
      const related = [
        opps.length ? `opportunités ${opps.join(', ')}` : '',
        ctrs.length ? `contrats ${ctrs.join(', ')}` : '',
        prjs.length ? `projets ${prjs.join(', ')}` : '',
      ].filter(Boolean);
      return {
        terms: [c.name],
        line: `- **${c.name}** (entreprise) : secteur ${c.sector ?? 'non renseigné'}, taille ${c.size}, ${c.city ?? 'ville non renseignée'}, ${c.isClient ? `client (${c.relationshipStatus})` : 'prospect'}, responsable ${person(c.owner)}${related.length ? ` | ${related.join(' | ')}` : ''}. Écran : \`/crm/companies\``,
      };
    }),
    ...contacts.map((c) => ({
      terms: [`${c.firstName} ${c.lastName}`, c.email],
      line: `- **${c.firstName} ${c.lastName}** (contact) : ${c.email}, ${c.jobTitle ?? 'poste non renseigné'}, entreprise ${c.company?.name ?? '—'}, statut lead ${c.leadStatus}. Écran : \`/crm/contacts\``,
    })),
    ...opportunities.map((o) => ({
      terms: [o.reference],
      line: `- **${o.reference}** (opportunité) : ${o.title}, étape ${o.stage}, ${o.amountHT.toString()} € HT, prochaine relance ${day(o.nextFollowUpAt)}, responsable ${person(o.owner)}. Écran : \`/sales/pipeline\``,
    })),
    ...contracts.map((k) => ({
      terms: [k.reference],
      line: `- **${k.reference}** (contrat) : ${k.title}, ${k.annualValueHT.toString()} €/an, fin le ${day(k.endDate)}, renouvellement ${k.renewalStatus}. Écran : \`/retention/contracts\``,
    })),
    ...projects.map((p) => ({
      terms: [p.reference, p.name],
      line: `- **${p.reference} — ${p.name}** (projet) : client ${companyName.get(p.companyId) ?? '—'}, statut ${p.status}, échéance ${day(p.deadline)}, chef de projet ${person(p.projectManager)}. Écran : \`/delivery/projects\``,
    })),
    ...tickets.map((t) => ({
      terms: [t.reference],
      line: `- **${t.reference}** (ticket) : ${t.subject}, client ${t.company?.name ?? '—'}, statut ${t.status}, priorité ${t.priority}, SLA ${day(t.slaDeadline)}. Écran : \`/delivery/tickets\``,
    })),
    ...campaigns.map((c) => ({
      terms: [c.code, c.name],
      line: `- **${c.code} — ${c.name}** (campagne agence) : canal ${c.channel}, budget ${c.budgetHT?.toString() ?? '0'} € HT, ${c.isActive ? 'active' : 'inactive'}. Écran : \`/acquisition/campaigns\``,
    })),
    ...socialClients.map((c) => ({
      terms: [c.id, c.name],
      line: `- **${c.id} — ${c.name}** (dossier Social & Ads) : secteur ${c.sector}, budget annuel Bloom ${c.annualBloomBudgetEur} €. Écran : \`/social/overview\``,
    })),
    ...socialCampaigns.map((c) => ({
      terms: [c.id],
      line: `- **${c.id} — ${c.name}** (campagne Social & Ads de ${c.client.name}) : ${c.channel}, statut ${c.status}, budget prévu ${c.plannedBudgetEur} €. Écran : \`/social/campaigns\``,
    })),
  ];
}

/**
 * Recherche précise par mots-clés dans les données et écrans du CRM, filtrée selon le rôle.
 * Retourne une réponse Markdown, ou null si rien de précis n'est trouvé (Mistral prend alors le relais).
 */
export async function searchSiteByKeywords(message: string, actor: AuthenticatedUser): Promise<string | null> {
  const text = normalize(message);

  const records = (await loadSearchables(actor)).filter((r) => r.terms.some((t) => containsKeyword(text, t)));
  const pages = HOW_TO_PATTERN.test(text)
    ? SITE_PAGES.filter((p) => p.keywords.some((k) => containsKeyword(text, k)))
    : [];

  const lines = [
    ...records.map((r) => r.line),
    ...pages.map((p) => `- **${p.title}**${p.path ? ` (\`${p.path}\`)` : ''} : ${p.description}`),
  ];

  // Trop de résultats = question trop vague pour une réponse par mots-clés.
  if (lines.length === 0 || lines.length > MAX_RESULTS) return null;

  return `**Trouvé dans le CRM** (recherche par mots-clés) :\n\n${lines.join('\n')}`;
}

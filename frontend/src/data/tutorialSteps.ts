import { UserRole } from '@/types/enums.types';

export type TutorialPlacement = 'bottom' | 'bottom-end' | 'right' | 'top';

export interface TutorialStep {
  id: string;
  selector: string;
  placement: TutorialPlacement;
  title: string;
  description: string;
}

export interface RoleTutorialConfig {
  roleLabel: string;
  finalCtaLabel: string;
  finalCtaRoute: string;
  steps: TutorialStep[];
}

export const TUTORIAL_BY_ROLE: Record<UserRole, RoleTutorialConfig> = {
  ADMIN: {
    roleLabel: 'Direction & Admin',
    finalCtaLabel: 'Ouvrir Social & Ads',
    finalCtaRoute: '/social/overview',
    steps: [
      {
        id: 'admin-kpis',
        selector: '[data-tour="dashboard-kpis"]',
        placement: 'bottom',
        title: 'Indicateurs clés',
        description:
          'Retrouvez ici en temps réel le CA signé, le pipeline pondéré, la conversion leads → deals et les alertes Delivery/Contrats.',
      },
      {
        id: 'admin-actions',
        selector: '[data-tour="dashboard-actions"]',
        placement: 'bottom-end',
        title: 'Scans automatisés',
        description:
          'Déclenchez à la demande le scan des relances de devis en retard et des contrats arrivant à échéance J-60.',
      },
      {
        id: 'admin-kpi-control',
        selector: '[data-tour="dashboard-kpi-control"]',
        placement: 'top',
        title: 'Référentiel des 23 KPIs',
        description:
          'Consultez les 23 indicateurs de contrôle (Direction, Commercial, Marketing, Projets, Support et Adoption) calculés sur la base importée.',
      },
      {
        id: 'admin-social',
        selector: '[data-tour="nav-social"]',
        placement: 'right',
        title: 'Social & Ads Clients',
        description:
          'Accédez aux 5 dossiers clients unifiés, leurs 15 publications, 25 campagnes et aux 30 liens en attente dans le staging.',
      },
      {
        id: 'admin-admin',
        selector: '[data-tour="nav-admin"]',
        placement: 'right',
        title: 'Administration & Audit',
        description:
          'Gérez les utilisateurs et rôles RBAC, importez des leads en CSV et vérifiez le journal complet des actions.',
      },
      {
        id: 'admin-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Vous pouvez relancer cette visite guidée à tout moment depuis ce bouton ou depuis votre menu profil.',
      },
    ],
  },

  SALES: {
    roleLabel: 'Commercial',
    finalCtaLabel: 'Ouvrir le Pipeline',
    finalCtaRoute: '/sales/pipeline',
    steps: [
      {
        id: 'sales-actions',
        selector: '[data-tour="dashboard-actions"]',
        placement: 'bottom-end',
        title: 'Équipe ou Mes KPIs',
        description:
          'Basculez en un clic entre la performance globale de l’équipe Bloom et vos propres indicateurs commerciaux.',
      },
      {
        id: 'sales-kpis',
        selector: '[data-tour="dashboard-kpis"]',
        placement: 'bottom',
        title: 'Performance commerciale',
        description:
          'Suivez vos contrats signés HT, votre pipeline pondéré, les relances en retard et les contrats J-60 à renouveler.',
      },
      {
        id: 'sales-leads',
        selector: '[data-tour="nav-acquisition"]',
        placement: 'right',
        title: 'Leads entrants à qualifier',
        description:
          'Retrouvez les prospects scorés et attribués automatiquement par Round-Robin pour les qualifier de MQL à SQL.',
      },
      {
        id: 'sales-pipeline',
        selector: '[data-tour="nav-ventes"]',
        placement: 'right',
        title: 'Pipeline Kanban & Devis',
        description:
          'Faites avancer vos deals par glisser-déposer, générez vos devis PDF et complétez le brief commercial au passage en Gagné.',
      },
      {
        id: 'sales-contracts',
        selector: '[data-tour="nav-delivery"]',
        placement: 'right',
        title: 'Contrats & Alertes J-60',
        description:
          'Surveillez les échéances à 60 jours dans l’onglet Contrats et lancez une proposition de renouvellement en 1 clic.',
      },
      {
        id: 'sales-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Cliquez ici à tout moment pour revoir cette visite guidée ou retrouver rapidement les écrans commerciaux.',
      },
    ],
  },

  MARKETING: {
    roleLabel: 'Marketing',
    finalCtaLabel: 'Ouvrir Social & Ads',
    finalCtaRoute: '/social/overview',
    steps: [
      {
        id: 'mkt-kpi-control',
        selector: '[data-tour="dashboard-kpi-control"]',
        placement: 'top',
        title: 'KPIs d’Acquisition Agence',
        description:
          'Consultez vos dépenses d’acquisition interne, le CTR, le CPL et la conversion de cohorte, séparés des campagnes clients.',
      },
      {
        id: 'mkt-acquisition',
        selector: '[data-tour="nav-acquisition"]',
        placement: 'right',
        title: 'Leads & Campagnes',
        description:
          'Qualifiez les leads entrants et pilotez le ROI des campagnes internes (Google Ads, LinkedIn Ads, Email).',
      },
      {
        id: 'mkt-social',
        selector: '[data-tour="nav-social"]',
        placement: 'right',
        title: 'Social & Ads Clients',
        description:
          'Gérez les 5 dossiers clients unifiés, créez des brouillons en simulation et consultez les 25 rapports de campagnes.',
      },
      {
        id: 'mkt-import',
        selector: '[data-tour="nav-admin"]',
        placement: 'right',
        title: 'Import CSV de Leads',
        description:
          'Importez des fichiers CSV de prospects avec dédoublonnage automatique par email et attribution commerciale.',
      },
      {
        id: 'mkt-search',
        selector: '[data-tour="global-search"]',
        placement: 'bottom',
        title: 'Recherche globale',
        description:
          'Retrouvez immédiatement n’importe quelle entreprise ou fiche client 360° directement depuis la barre supérieure.',
      },
      {
        id: 'mkt-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Ce bouton vous permet de relancer cette visite guidée à tout moment.',
      },
    ],
  },

  DELIVERY: {
    roleLabel: 'Delivery',
    finalCtaLabel: 'Voir mes Projets',
    finalCtaRoute: '/delivery/projects',
    steps: [
      {
        id: 'del-kpis',
        selector: '[data-tour="dashboard-kpis"]',
        placement: 'bottom',
        title: 'Pilotage Delivery & Support',
        description:
          'Repérez immédiatement les dossiers de handover en attente de validation, les projets en production et les tickets ouverts.',
      },
      {
        id: 'del-kpi-control',
        selector: '[data-tour="dashboard-kpi-control"]',
        placement: 'top',
        title: 'Indicateurs Projets & SLA',
        description:
          'Suivez les projets actifs, les projets en retard, les livraisons à l’heure (OTD) et le temps moyen de résolution.',
      },
      {
        id: 'del-delivery',
        selector: '[data-tour="nav-delivery"]',
        placement: 'right',
        title: 'Projets, Handover & Tickets',
        description:
          'Validez les briefs transmis par les commerciaux avant mise en production et résolvez les tickets support dans les délais SLA.',
      },
      {
        id: 'del-clients',
        selector: '[data-tour="nav-clients"]',
        placement: 'right',
        title: 'Fiches Clients 360°',
        description:
          'Accédez à tout l’historique client, aux contacts clés, aux devis signés et aux documents techniques (GED).',
      },
      {
        id: 'del-social',
        selector: '[data-tour="nav-social"]',
        placement: 'right',
        title: 'Dossiers Social & Ads',
        description:
          'Consultez les publications, visuels et performances des campagnes gérées pour les 5 dossiers clients.',
      },
      {
        id: 'del-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Vous pouvez revoir cette visite guidée à tout moment en cliquant ici.',
      },
    ],
  },
};

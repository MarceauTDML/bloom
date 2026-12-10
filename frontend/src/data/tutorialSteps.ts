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
    finalCtaLabel: 'Ouvrir le Pipeline',
    finalCtaRoute: '/sales/pipeline',
    steps: [
      {
        id: 'admin-kpis',
        selector: '[data-tour="dashboard-kpis"]',
        placement: 'bottom',
        title: 'Indicateurs clés',
        description:
          'Retrouvez en un coup d’œil le CA signé du mois, le pipeline actif à 30 jours, le taux de charge équipe et votre MRR.',
      },
      {
        id: 'admin-priorities',
        selector: '[data-tour="dashboard-priorities"]',
        placement: 'bottom',
        title: 'Priorités du jour',
        description:
          'Identifiez immédiatement les devis en retard, les handovers à valider, les alertes marge et cochez votre checklist du jour.',
      },
      {
        id: 'admin-charts',
        selector: '[data-tour="dashboard-charts"]',
        placement: 'top',
        title: 'Carnet & Santé projets',
        description:
          'Comparez votre carnet de commandes sur 3 mois au seuil de capacité (200 k€) et surveillez la marge des projets actifs.',
      },
      {
        id: 'admin-social',
        selector: '[data-tour="nav-social"]',
        placement: 'right',
        title: 'Clients Réseaux sociaux & Publicité',
        description:
          'Accédez aux 5 dossiers clients unifiés, leurs publications, campagnes et liens en attente.',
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
          'Relancez cette visite guidée à tout moment depuis ce bouton à côté des notifications, ou posez vos questions à Assistant Bloom IA en bas à droite.',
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
          'Suivez votre CA signé, votre pipeline actif, la charge équipe et le MRR récurrent en temps réel.',
      },
      {
        id: 'sales-leads',
        selector: '[data-tour="nav-acquisition"]',
        placement: 'right',
        title: 'Demandes entrantes',
        description:
          'Qualifiez les nouveaux prospects à traiter, attribuez-les en Round-Robin et convertissez-les en opportunités.',
      },
      {
        id: 'sales-pipeline',
        selector: '[data-tour="nav-ventes"]',
        placement: 'right',
        title: 'Pipeline Kanban & Liste',
        description:
          'Faites glisser vos opportunités entre les 5 colonnes, cliquez sur une carte pour ouvrir le détail et préparez vos devis.',
      },
      {
        id: 'sales-clients',
        selector: '[data-tour="nav-clients"]',
        placement: 'right',
        title: 'Clients & Contacts',
        description:
          'Consultez chaque fiche entreprise 360° (chiffres clés, interlocuteurs, projets, opportunités et fil d’activité).',
      },
      {
        id: 'sales-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Cliquez ici à tout moment pour revoir cette visite guidée ou utilisez Assistant Bloom IA en bas à droite.',
      },
    ],
  },

  MARKETING: {
    roleLabel: 'Marketing',
    finalCtaLabel: 'Ouvrir Demandes entrantes',
    finalCtaRoute: '/acquisition/leads',
    steps: [
      {
        id: 'mkt-kpis',
        selector: '[data-tour="dashboard-kpis"]',
        placement: 'bottom',
        title: 'Pilotage global',
        description:
          'Suivez l’impact de l’acquisition sur le CA signé, le pipeline actif et le MRR de l’agence.',
      },
      {
        id: 'mkt-priorities',
        selector: '[data-tour="dashboard-priorities"]',
        placement: 'bottom',
        title: 'Actions prioritaires',
        description:
          'Surveillez les nouveaux prospects à qualifier dans la checklist du jour et les alertes en cours.',
      },
      {
        id: 'mkt-acquisition',
        selector: '[data-tour="nav-acquisition"]',
        placement: 'right',
        title: 'Demandes entrantes',
        description:
          'Ajoutez, filtrez et qualifiez les demandes entrantes par onglets (À traiter, Convertis, Archivés).',
      },
      {
        id: 'mkt-social',
        selector: '[data-tour="nav-social"]',
        placement: 'right',
        title: 'Clients Réseaux sociaux & Publicité',
        description:
          'Gérez les 5 dossiers clients unifiés, créez des brouillons en simulation et consultez les rapports de campagnes.',
      },
      {
        id: 'mkt-import',
        selector: '[data-tour="nav-admin"]',
        placement: 'right',
        title: 'Import CSV de Leads',
        description:
          'Importez des fichiers CSV de prospects avec dédoublonnage automatique par email.',
      },
      {
        id: 'mkt-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Relancez cette visite guidée à tout moment depuis ce bouton à côté des notifications.',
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
        title: 'Charge & Capacité',
        description:
          'Suivez le taux de charge équipe et la capacité de production en temps réel.',
      },
      {
        id: 'del-charts',
        selector: '[data-tour="dashboard-charts"]',
        placement: 'top',
        title: 'Santé des projets actifs',
        description:
          'Comparez l’avancement réel et le budget temps consommé de vos projets actifs pour anticiper toute dérive marge.',
      },
      {
        id: 'del-priorities',
        selector: '[data-tour="dashboard-priorities"]',
        placement: 'bottom',
        title: 'Handovers & Alertes',
        description:
          'Repérez immédiatement les projets gagnés en attente de validation CP et les alertes marge > 80 %.',
      },
      {
        id: 'del-delivery',
        selector: '[data-tour="nav-delivery"]',
        placement: 'right',
        title: 'Delivery & Fidélisation',
        description:
          'Validez les handovers, gérez les projets, les tickets support SLA et les renouvellements contrats.',
      },
      {
        id: 'del-clients',
        selector: '[data-tour="nav-clients"]',
        placement: 'right',
        title: 'Clients & Contacts',
        description:
          'Retrouvez les interlocuteurs, projets en cours, contrats TMA et fil d’activité de chaque compte client.',
      },
      {
        id: 'del-help',
        selector: '[data-tour="header-help"]',
        placement: 'bottom-end',
        title: 'Besoin d’aide ?',
        description:
          'Vous pouvez revoir cette visite guidée à tout moment depuis ce bouton.',
      },
    ],
  },
};

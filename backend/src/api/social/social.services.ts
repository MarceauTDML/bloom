import * as fs from 'fs';
import * as path from 'path';
import { AuditAction, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { AppError } from '../../types/api.types';
import {
  CreateSocialPublicationInput,
  ListSocialCampaignsQuery,
  ListSocialPublicationsQuery,
  UpdateSocialPublicationStatusInput,
} from './social.validators';

export interface ResultTypeSummary {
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
  resultatsParType: ResultTypeSummary[];
}

interface WeeklyStagingItem {
  id: string;
  campagne_id: string;
  client_id: string;
  semaine_iso: string;
  debut_semaine: string;
  fin_semaine: string;
  hors_periode_campagne: boolean;
  utilisation_graphique_date_autorisee: boolean;
  motif_staging: string;
  depenses_eur: number;
  impressions: number;
  clics: number;
  resultats: number;
  ca_attribue_declare_eur: number;
}

interface AuditAnomalyPayload {
  anomalies?: {
    code: string;
    nombre?: number;
    decision?: string;
    campagnes?: string[];
    lignes?: Record<string, unknown>[];
  }[];
}

function aggregateCampaignKpis(
  campaigns: {
    id: string;
    plannedBudgetEur: number;
    resultType: string;
    measure: {
      spendEur: number;
      impressions: number;
      clicks: number;
      results: number;
      declaredAttributedRevEur: number;
      resultType: string;
    } | null;
  }[]
): WeightedSocialKpis {
  const measured = campaigns.filter(
    (c): c is typeof c & { measure: NonNullable<typeof c.measure> } => c.measure !== null
  );

  const budgetPrevuEur = campaigns.reduce((sum, c) => sum + c.plannedBudgetEur, 0);
  const depensesEur = measured.reduce((sum, c) => sum + c.measure.spendEur, 0);
  const impressionsNonDedupliquees = measured.reduce((sum, c) => sum + c.measure.impressions, 0);
  const clics = measured.reduce((sum, c) => sum + c.measure.clicks, 0);
  const caAttribueDeclareEur = measured.reduce(
    (sum, c) => sum + c.measure.declaredAttributedRevEur,
    0
  );

  const ctrPonderePct =
    impressionsNonDedupliquees > 0 ? (clics / impressionsNonDedupliquees) * 100 : null;
  const cpcPondereEur = clics > 0 ? depensesEur / clics : null;
  const ratioCaAttribueSurDepenses =
    depensesEur > 0 ? caAttribueDeclareEur / depensesEur : null;

  const byType = new Map<
    string,
    { campagnesAvecMesure: number; resultats: number; depensesEur: number }
  >();
  for (const c of campaigns) {
    const key = c.resultType;
    if (!byType.has(key)) {
      byType.set(key, { campagnesAvecMesure: 0, resultats: 0, depensesEur: 0 });
    }
    if (c.measure) {
      const entry = byType.get(key)!;
      entry.campagnesAvecMesure += 1;
      entry.resultats += c.measure.results;
      entry.depensesEur += c.measure.spendEur;
    }
  }

  const resultatsParType: ResultTypeSummary[] = Array.from(byType.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'fr'))
    .map(([typeResultat, stats]) => ({
      typeResultat,
      campagnesAvecMesure: stats.campagnesAvecMesure,
      resultats: stats.campagnesAvecMesure > 0 ? stats.resultats : null,
      depensesEur: stats.campagnesAvecMesure > 0 ? stats.depensesEur : null,
      coutParResultatEur:
        stats.campagnesAvecMesure > 0 && stats.resultats > 0
          ? stats.depensesEur / stats.resultats
          : null,
    }));

  return {
    nombreCampagnes: campaigns.length,
    campagnesAvecMesure: measured.length,
    budgetPrevuEur,
    depensesEur,
    impressionsNonDedupliquees,
    clics,
    ctrPonderePct,
    cpcPondereEur,
    caAttribueDeclareEur,
    ratioCaAttribueSurDepenses,
    resultatsParType,
  };
}

function resolveSocialDataDir(): string {
  const distCandidate = path.resolve(__dirname, '../../../prisma/data/social');
  if (fs.existsSync(distCandidate)) return distCandidate;
  return path.resolve(process.cwd(), 'prisma/data/social');
}

export const socialService = {
  async getOverview(clientId?: string) {
    const whereClient = clientId ? { clientId } : {};

    const [clients, publications, campaigns, pendingLinksCount] = await Promise.all([
      prisma.socialClient.findMany({
        where: clientId ? { id: clientId } : undefined,
        orderBy: { id: 'asc' },
        include: {
          accounts: { orderBy: { network: 'asc' } },
          _count: {
            select: {
              publications: true,
              campaigns: true,
              measures: true,
              pendingLinks: true,
            },
          },
        },
      }),
      prisma.socialPublication.findMany({
        where: whereClient,
        select: { id: true, clientId: true, status: true },
      }),
      prisma.socialCampaign.findMany({
        where: whereClient,
        include: { measure: true },
        orderBy: { id: 'asc' },
      }),
      prisma.socialPendingLink.count({ where: whereClient }),
    ]);

    if (clientId && clients.length === 0) {
      throw new AppError(404, 'SOCIAL_CLIENT_NOT_FOUND', 'Dossier client social introuvable.');
    }

    const kpis = aggregateCampaignKpis(campaigns);

    const publicationsParStatut = {
      publiee: publications.filter((p) => p.status === 'publiee').length,
      programmee: publications.filter((p) => p.status === 'programmee').length,
      brouillon: publications.filter((p) => p.status === 'brouillon').length,
    };

    const campagnesParStatut = {
      terminee: campaigns.filter((c) => c.status === 'terminee').length,
      en_cours: campaigns.filter((c) => c.status === 'en_cours').length,
      programmee: campaigns.filter((c) => c.status === 'programmee').length,
    };

    const budgetAnnuelBloomEur = clients.reduce((sum, c) => sum + c.annualBloomBudgetEur, 0);

    const clientSummaries = clients.map((client) => {
      const clientCampaigns = campaigns.filter((c) => c.clientId === client.id);
      const clientPubs = publications.filter((p) => p.clientId === client.id);
      return {
        ...client,
        publicationsParStatut: {
          publiee: clientPubs.filter((p) => p.status === 'publiee').length,
          programmee: clientPubs.filter((p) => p.status === 'programmee').length,
          brouillon: clientPubs.filter((p) => p.status === 'brouillon').length,
        },
        campagnesParStatut: {
          terminee: clientCampaigns.filter((c) => c.status === 'terminee').length,
          en_cours: clientCampaigns.filter((c) => c.status === 'en_cours').length,
          programmee: clientCampaigns.filter((c) => c.status === 'programmee').length,
        },
        kpis: aggregateCampaignKpis(clientCampaigns),
      };
    });

    return {
      meta: {
        referenceDate: '2026-12-07',
        mode: 'demonstration',
        perimeterNote:
          'Cumuls de campagnes à périodes différentes (septembre à décembre 2026). Le CA attribué déclaré appartient aux annonceurs et ne constitue pas le CA de BLOOM.',
        pendingLinksCount,
        budgetAnnuelBloomEur,
      },
      kpis,
      publicationsParStatut,
      campagnesParStatut,
      clients: clientSummaries,
    };
  },

  async getClientDetail(clientId: string) {
    const client = await prisma.socialClient.findUnique({
      where: { id: clientId },
      include: {
        accounts: { orderBy: { network: 'asc' } },
        publications: {
          orderBy: { id: 'asc' },
          include: {
            destinations: {
              include: { account: true },
              orderBy: { network: 'asc' },
            },
          },
        },
        campaigns: {
          orderBy: { id: 'asc' },
          include: {
            measure: true,
            report: true,
          },
        },
        pendingLinks: { orderBy: { id: 'asc' } },
      },
    });

    if (!client) {
      throw new AppError(404, 'SOCIAL_CLIENT_NOT_FOUND', 'Dossier client social introuvable.');
    }

    const kpis = aggregateCampaignKpis(client.campaigns);

    return {
      client: {
        id: client.id,
        name: client.name,
        sector: client.sector,
        wilsonSector: client.wilsonSector,
        legalName: client.legalName,
        siren: client.siren,
        nafCode: client.nafCode,
        size: client.size,
        location: client.location,
        legalVerified: client.legalVerified,
        demoContact: client.demoContact,
        demoEmail: client.demoEmail,
        annualBloomBudgetEur: client.annualBloomBudgetEur,
        salesOwnerLabel: client.salesOwnerLabel,
        crmCompanyId: client.crmCompanyId,
        crmOwnerId: client.crmOwnerId,
        isFictional: client.isFictional,
        externalSendAllowed: client.externalSendAllowed,
      },
      accounts: client.accounts,
      publications: client.publications,
      campaigns: client.campaigns,
      pendingLinks: client.pendingLinks,
      kpis,
    };
  },

  async listPublications(query: ListSocialPublicationsQuery) {
    const publications = await prisma.socialPublication.findMany({
      where: {
        ...(query.clientId ? { clientId: query.clientId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.network
          ? { destinations: { some: { network: query.network } } }
          : {}),
      },
      include: {
        client: {
          select: { id: true, name: true, sector: true },
        },
        destinations: {
          include: {
            account: {
              select: { id: true, network: true, handle: true, connectionMode: true },
            },
          },
          orderBy: { network: 'asc' },
        },
      },
      orderBy: [{ id: 'desc' }],
    });

    return publications;
  },

  async createPublication(input: CreateSocialPublicationInput, actorId: string) {
    const client = await prisma.socialClient.findUnique({
      where: { id: input.clientId },
      include: { accounts: true },
    });
    if (!client) {
      throw new AppError(404, 'SOCIAL_CLIENT_NOT_FOUND', 'Dossier client social introuvable.');
    }

    if (input.status === 'programmee' && !input.scheduledAt) {
      throw new AppError(
        400,
        'SCHEDULE_DATE_REQUIRED',
        'Une date de programmation est obligatoire pour programmer une publication.'
      );
    }

    const accountMap = new Map(client.accounts.map((a) => [a.id, a]));
    const uniqueAccountIds = Array.from(new Set(input.accountIds));
    for (const accId of uniqueAccountIds) {
      if (!accountMap.has(accId)) {
        throw new AppError(
          400,
          'INVALID_SOCIAL_ACCOUNT',
          `Le compte social ${accId} n'appartient pas au dossier ${client.name}.`
        );
      }
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const existing = await tx.socialPublication.findMany({ select: { id: true } });
      let maxNum = 0;
      for (const row of existing) {
        const match = /^PUB-(\d+)$/.exec(row.id);
        if (match) {
          const parsed = Number(match[1]);
          if (parsed > maxNum) maxNum = parsed;
        }
      }
      const nextId = `PUB-${String(maxNum + 1).padStart(3, '0')}`;

      const created = await tx.socialPublication.create({
        data: {
          id: nextId,
          clientId: client.id,
          title: input.title,
          body: input.body,
          mediaPath: input.mediaPath ?? null,
          mediaType: input.mediaPath ? 'image/jpeg' : null,
          status: input.status,
          publishedAt: null,
          scheduledAt: input.status === 'programmee' ? (input.scheduledAt ?? null) : null,
          externalUrl: null,
          isFictional: true,
          mode: 'simulation',
          realCreateAllowed: false,
          destinations: {
            create: uniqueAccountIds.map((accId) => {
              const acc = accountMap.get(accId)!;
              return {
                accountId: acc.id,
                network: acc.network,
                deliveryStatus: 'simulation_locale_sans_envoi',
                externalPostId: null,
              };
            }),
          },
        },
        include: {
          client: { select: { id: true, name: true, sector: true } },
          destinations: {
            include: {
              account: {
                select: { id: true, network: true, handle: true, connectionMode: true },
              },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: 'SocialPublication',
          entityId: created.id,
          action: AuditAction.CREATE,
          actorId,
          newValues: {
            clientId: created.clientId,
            title: created.title,
            status: created.status,
            mode: 'simulation',
          },
        },
      });

      return created;
    });
  },

  async updatePublicationStatus(
    id: string,
    input: UpdateSocialPublicationStatusInput,
    actorId: string
  ) {
    const existing = await prisma.socialPublication.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(404, 'SOCIAL_PUBLICATION_NOT_FOUND', 'Publication introuvable.');
    }

    if (input.status === 'programmee' && !input.scheduledAt && !existing.scheduledAt) {
      throw new AppError(
        400,
        'SCHEDULE_DATE_REQUIRED',
        'Une date de programmation est requise.'
      );
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.socialPublication.update({
        where: { id },
        data: {
          status: input.status,
          scheduledAt:
            input.status === 'programmee'
              ? (input.scheduledAt ?? existing.scheduledAt ?? new Date())
              : input.status === 'brouillon'
                ? null
                : existing.scheduledAt,
          publishedAt:
            input.status === 'publiee'
              ? (existing.publishedAt ?? new Date())
              : null,
        },
        include: {
          client: { select: { id: true, name: true, sector: true } },
          destinations: {
            include: {
              account: {
                select: { id: true, network: true, handle: true, connectionMode: true },
              },
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          entityType: 'SocialPublication',
          entityId: updated.id,
          action: AuditAction.UPDATE,
          actorId,
          oldValues: { status: existing.status },
          newValues: { status: updated.status, mode: 'simulation' },
        },
      });

      return updated;
    });
  },

  async listCampaigns(query: ListSocialCampaignsQuery) {
    const campaigns = await prisma.socialCampaign.findMany({
      where: {
        ...(query.clientId ? { clientId: query.clientId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.channel ? { channel: query.channel } : {}),
        ...(query.objective ? { objective: query.objective } : {}),
      },
      include: {
        client: {
          select: { id: true, name: true, sector: true, salesOwnerLabel: true },
        },
        measure: true,
        report: true,
      },
      orderBy: [{ id: 'asc' }],
    });

    const kpis = aggregateCampaignKpis(campaigns);
    return { campaigns, kpis };
  },

  async getStagingData() {
    const [pendingLinks, multichannelCampaigns] = await Promise.all([
      prisma.socialPendingLink.findMany({
        include: {
          client: { select: { id: true, name: true } },
        },
        orderBy: { id: 'asc' },
      }),
      prisma.socialCampaign.findMany({
        where: { multichannelToClarify: true },
        include: {
          client: { select: { id: true, name: true } },
        },
        orderBy: { id: 'asc' },
      }),
    ]);

    const dataDir = resolveSocialDataDir();
    const weeklyPath = path.join(dataDir, 'suivi_hebdomadaire_non_valide.json');
    const auditPath = path.join(dataDir, 'audit_et_transformations.json');

    let weeklyRows: WeeklyStagingItem[] = [];
    if (fs.existsSync(weeklyPath)) {
      weeklyRows = JSON.parse(
        fs.readFileSync(weeklyPath, 'utf-8').replace(/^\uFEFF/, '')
      ) as WeeklyStagingItem[];
    }

    let auditData: AuditAnomalyPayload = {};
    if (fs.existsSync(auditPath)) {
      auditData = JSON.parse(
        fs.readFileSync(auditPath, 'utf-8').replace(/^\uFEFF/, '')
      ) as AuditAnomalyPayload;
    }

    const outOfPeriodWeekly = weeklyRows.filter((row) => row.hors_periode_campagne);

    return {
      pendingLinks,
      multichannelCampaigns,
      weeklyStagingSummary: {
        totalRows: weeklyRows.length,
        outOfPeriodCount: outOfPeriodWeekly.length,
        outOfPeriodRows: outOfPeriodWeekly,
        rule: 'Exclues des graphiques datés (données hebdomadaires non validées dans le temps)',
      },
      anomalies: auditData.anomalies ?? [],
    };
  },
};

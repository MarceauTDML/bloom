import { ActivityType, OpportunityStage, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import {
  executeOpportunityWonHandover,
  generateNextEntityReference,
  STAGE_DEFAULT_PROBABILITY,
} from '../../services/automation.service';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { isOpportunityOverdue, opportunitiesRepo } from './opportunities.repo';
import {
  ChangeOpportunityStageInput,
  CreateOpportunityInput,
  KanbanQuery,
  ListOpportunitiesQuery,
  UpdateOpportunityInput,
} from './opportunities.validators';

const ALL_STAGES: readonly OpportunityStage[] = [
  OpportunityStage.PROSPECTION,
  OpportunityStage.QUALIFICATION,
  OpportunityStage.PROPOSAL_SENT,
  OpportunityStage.NEGOTIATION,
  OpportunityStage.WON,
  OpportunityStage.LOST,
];

export const opportunitiesService = {
  async list(query: ListOpportunitiesQuery, actor: AuthenticatedUser) {
    const restrictWonOnly = actor.role === UserRole.DELIVERY;
    const { items, total } = await opportunitiesRepo.findManyPaginated(query, restrictWonOnly);
    const now = new Date();
    const enriched = items.map((opp) => ({
      ...opp,
      isOverdueFollowUp: isOpportunityOverdue(opp.stage, opp.nextFollowUpAt, now),
    }));
    return { items: enriched, total };
  },

  async getKanban(query: KanbanQuery, actor: AuthenticatedUser) {
    const restrictWonOnly = actor.role === UserRole.DELIVERY;
    const items = await opportunitiesRepo.findAllForKanban(query, restrictWonOnly);
    const now = new Date();

    const columns = ALL_STAGES.map((stage) => {
      const stageItems = items
        .filter((opp) => opp.stage === stage)
        .map((opp) => ({
          ...opp,
          isOverdueFollowUp: isOpportunityOverdue(opp.stage, opp.nextFollowUpAt, now),
        }));

      const totalAmount = stageItems.reduce(
        (sum, opp) => sum.add(opp.amountHT),
        new Prisma.Decimal(0)
      );
      const weightedAmount = stageItems.reduce(
        (sum, opp) => sum.add(opp.amountHT.mul(opp.probability).div(100)),
        new Prisma.Decimal(0)
      );
      const overdueCount = stageItems.filter((opp) => opp.isOverdueFollowUp).length;

      return {
        stage,
        count: stageItems.length,
        totalAmountHT: totalAmount.toFixed(2),
        weightedAmountHT: weightedAmount.toFixed(2),
        overdueCount,
        items: stageItems,
      };
    });

    return { columns };
  },

  async getById(id: string, actor: AuthenticatedUser) {
    const opp = await opportunitiesRepo.findById(id);
    if (!opp) {
      throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité introuvable.');
    }

    if (actor.role === UserRole.DELIVERY && opp.stage !== OpportunityStage.WON) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'L’équipe Delivery ne peut consulter que les opportunités gagnées (WON).'
      );
    }

    return {
      ...opp,
      isOverdueFollowUp: isOpportunityOverdue(opp.stage, opp.nextFollowUpAt),
    };
  },

  async create(input: CreateOpportunityInput, actorId: string) {
    const company = await opportunitiesRepo.findCompanyRef(input.companyId);
    if (!company) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise associée introuvable.');
    }

    if (input.primaryContactId) {
      const contact = await opportunitiesRepo.findContactRef(input.primaryContactId);
      if (!contact) {
        throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contact principal introuvable.');
      }
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const reference = await generateNextEntityReference(tx, 'OPP');
      const probability = input.probability ?? STAGE_DEFAULT_PROBABILITY[input.stage];

      const created = await tx.opportunity.create({
        data: {
          reference,
          title: input.title,
          pole: input.pole,
          amountHT: new Prisma.Decimal(input.amountHT.toFixed(2)),
          probability,
          stage: input.stage,
          expectedCloseAt: input.expectedCloseAt ?? null,
          nextFollowUpAt: input.nextFollowUpAt ?? null,
          commercialSummary: input.commercialSummary ?? null,
          companyId: input.companyId,
          primaryContactId: input.primaryContactId ?? null,
          ownerId: input.ownerId ?? actorId,
          campaignId: input.campaignId ?? null,
        },
        include: opportunitiesRepo.opportunityInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.NOTE,
          subject: `Opportunité créée : ${created.reference}`,
          content: `Création de l’opportunité "${created.title}" (${created.pole}) pour ${company.name}.`,
          authorId: actorId,
          companyId: created.companyId,
          opportunityId: created.id,
        },
      });

      return created;
    });
  },

  async update(id: string, input: UpdateOpportunityInput) {
    const existing = await opportunitiesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité introuvable.');
    }

    if (input.stage === OpportunityStage.WON) {
      throw new AppError(
        400,
        'HANDOVER_BRIEF_REQUIRED',
        "Utilisez l'endpoint de transition d'étape (/stage) avec le brief client et les KPIs cibles pour passer en WON."
      );
    }

    return prisma.opportunity.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.pole !== undefined ? { pole: input.pole } : {}),
        ...(input.amountHT !== undefined
          ? { amountHT: new Prisma.Decimal(input.amountHT.toFixed(2)) }
          : {}),
        ...(input.probability !== undefined ? { probability: input.probability } : {}),
        ...(input.expectedCloseAt !== undefined
          ? { expectedCloseAt: input.expectedCloseAt }
          : {}),
        ...(input.nextFollowUpAt !== undefined ? { nextFollowUpAt: input.nextFollowUpAt } : {}),
        ...(input.lastContactedAt !== undefined
          ? { lastContactedAt: input.lastContactedAt }
          : {}),
        ...(input.commercialSummary !== undefined
          ? { commercialSummary: input.commercialSummary }
          : {}),
        ...(input.primaryContactId !== undefined
          ? { primaryContactId: input.primaryContactId }
          : {}),
        ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
        ...(input.campaignId !== undefined ? { campaignId: input.campaignId } : {}),
        ...(input.stage !== undefined
          ? {
              stage: input.stage,
              probability: input.probability ?? STAGE_DEFAULT_PROBABILITY[input.stage],
            }
          : {}),
      },
      include: opportunitiesRepo.opportunityInclude,
    });
  },

  async changeStage(id: string, input: ChangeOpportunityStageInput, actorId: string) {
    const existing = await opportunitiesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité introuvable.');
    }

    if (input.stage === OpportunityStage.WON) {
      if (
        !input.commercialSummary?.trim() ||
        !input.targetKpis?.trim() ||
        !input.deliverablesScope?.trim()
      ) {
        throw new AppError(
          400,
          'HANDOVER_BRIEF_REQUIRED',
          "Le brief client et les KPIs cibles sont obligatoires pour passer l'opportunité en WON."
        );
      }

      return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const handoverResult = await executeOpportunityWonHandover(
          {
            opportunityId: id,
            actorId,
            commercialSummary: input.commercialSummary ?? '',
            targetKpis: input.targetKpis ?? '',
            deliverablesScope: input.deliverablesScope ?? '',
            projectManagerId: input.projectManagerId ?? null,
            deadline: input.deadline ?? null,
          },
          tx
        );

        const fullOpp = await tx.opportunity.findUniqueOrThrow({
          where: { id },
          include: opportunitiesRepo.opportunityInclude,
        });

        return {
          opportunity: fullOpp,
          project: handoverResult.project,
        };
      });
    }

    if (existing.stage === OpportunityStage.WON) {
      throw new AppError(
        409,
        'OPPORTUNITY_ALREADY_WON',
        'Impossible de rétrograder une opportunité déjà gagnée (WON).'
      );
    }

    const now = new Date();
    const isLost = input.stage === OpportunityStage.LOST;
    const nextProb = input.probability ?? STAGE_DEFAULT_PROBABILITY[input.stage];

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.opportunity.update({
        where: { id },
        data: {
          stage: input.stage,
          probability: nextProb,
          ...(isLost
            ? {
                lostAt: now,
                lostReason: input.lostReason ?? 'Non précisé',
                nextFollowUpAt: null,
              }
            : input.nextFollowUpAt !== undefined
              ? { nextFollowUpAt: input.nextFollowUpAt }
              : {}),
        },
        include: opportunitiesRepo.opportunityInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.STAGE_CHANGE,
          subject: `Changement d'étape pipeline : ${existing.stage} → ${input.stage}`,
          content: isLost
            ? `Opportunité ${existing.reference} marquée LOST (${input.lostReason ?? 'Non précisé'}).`
            : `Opportunité ${existing.reference} passée de ${existing.stage} à ${input.stage} (${nextProb}%).`,
          metadata: {
            previousStage: existing.stage,
            newStage: input.stage,
            probability: nextProb,
          },
          occurredAt: now,
          authorId: actorId,
          companyId: existing.companyId,
          opportunityId: id,
        },
      });

      return { opportunity: updated, project: null };
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await opportunitiesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité introuvable.');
    }
    await opportunitiesRepo.softDelete(id);
  },
};

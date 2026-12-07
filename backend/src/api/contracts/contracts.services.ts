import { ActivityType, OpportunityStage, Prisma, RenewalStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { generateNextEntityReference } from '../../services/automation.service';
import { pdfGeneratorService } from '../../services/pdf-generator.service';
import { AppError } from '../../types/api.types';
import { addDays, calculateAlertTriggerDate, daysBetween } from '../../utils/date.util';
import { contractsRepo } from './contracts.repo';
import {
  CreateContractInput,
  ListContractsQuery,
  RenewProposalInput,
  UpdateContractInput,
} from './contracts.validators';

export const contractsService = {
  async list(query: ListContractsQuery) {
    const { items, total } = await contractsRepo.findManyPaginated(query);
    const now = new Date();
    const enriched = items.map((contract) => ({
      ...contract,
      daysUntilExpiration: daysBetween(now, contract.endDate),
    }));
    return { items: enriched, total };
  },

  async getById(id: string) {
    const contract = await contractsRepo.findById(id);
    if (!contract) {
      throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Contrat introuvable.');
    }
    return {
      ...contract,
      daysUntilExpiration: daysBetween(new Date(), contract.endDate),
    };
  },

  async generateRecapPdfBuffer(id: string): Promise<{ reference: string; buffer: Buffer }> {
    const contract = await contractsRepo.findById(id);
    if (!contract) {
      throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Contrat introuvable.');
    }

    const buffer = await pdfGeneratorService.generateContractRecapPdfBuffer({
      reference: contract.reference,
      title: contract.title,
      pole: contract.pole,
      annualValueHT: contract.annualValueHT,
      startDate: contract.startDate,
      endDate: contract.endDate,
      renewalStatus: contract.renewalStatus,
      npsScore: contract.npsScore,
      csatScore: contract.csatScore,
      performanceRecap: contract.performanceRecap,
      companyName: contract.company.name,
      ownerName: `${contract.owner.firstName} ${contract.owner.lastName}`,
      projects: contract.company.projects,
    });

    return { reference: contract.reference, buffer };
  },

  async create(input: CreateContractInput, actorId: string) {
    if (input.endDate.getTime() <= input.startDate.getTime()) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'La date de fin du contrat doit être postérieure à la date de début.'
      );
    }

    const company = await contractsRepo.findCompanyRef(input.companyId);
    if (!company) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise associée introuvable.');
    }

    const alertTriggerDate = calculateAlertTriggerDate(input.endDate, input.alertLeadDays);

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const reference = await generateNextEntityReference(tx, 'CTR');
      const created = await tx.contract.create({
        data: {
          reference,
          title: input.title,
          pole: input.pole,
          annualValueHT: new Prisma.Decimal(input.annualValueHT.toFixed(2)),
          startDate: input.startDate,
          endDate: input.endDate,
          alertLeadDays: input.alertLeadDays,
          alertTriggerDate,
          renewalStatus: RenewalStatus.ACTIVE,
          autoRenew: input.autoRenew,
          npsScore: input.npsScore ?? null,
          csatScore: input.csatScore ?? null,
          performanceRecap: input.performanceRecap ?? null,
          companyId: input.companyId,
          opportunityId: input.opportunityId ?? null,
          ownerId: input.ownerId ?? actorId,
        },
        include: contractsRepo.contractInclude,
      });

      return {
        ...created,
        daysUntilExpiration: daysBetween(new Date(), created.endDate),
      };
    });
  },

  async update(id: string, input: UpdateContractInput) {
    const existing = await contractsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Contrat introuvable.');
    }

    const nextStartDate = input.startDate ?? existing.startDate;
    const nextEndDate = input.endDate ?? existing.endDate;
    if (nextEndDate.getTime() <= nextStartDate.getTime()) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'La date de fin du contrat doit être postérieure à la date de début.'
      );
    }

    const nextLeadDays = input.alertLeadDays ?? existing.alertLeadDays;
    const alertTriggerDate = calculateAlertTriggerDate(nextEndDate, nextLeadDays);

    const updated = await prisma.contract.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.pole !== undefined ? { pole: input.pole } : {}),
        ...(input.annualValueHT !== undefined
          ? { annualValueHT: new Prisma.Decimal(input.annualValueHT.toFixed(2)) }
          : {}),
        ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
        ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
        ...(input.alertLeadDays !== undefined ? { alertLeadDays: input.alertLeadDays } : {}),
        alertTriggerDate,
        ...(input.renewalStatus !== undefined ? { renewalStatus: input.renewalStatus } : {}),
        ...(input.autoRenew !== undefined ? { autoRenew: input.autoRenew } : {}),
        ...(input.npsScore !== undefined ? { npsScore: input.npsScore } : {}),
        ...(input.csatScore !== undefined ? { csatScore: input.csatScore } : {}),
        ...(input.performanceRecap !== undefined
          ? { performanceRecap: input.performanceRecap }
          : {}),
        ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      },
      include: contractsRepo.contractInclude,
    });

    return {
      ...updated,
      daysUntilExpiration: daysBetween(new Date(), updated.endDate),
    };
  },

  async createRenewalProposal(id: string, input: RenewProposalInput, actorId: string) {
    const existing = await contractsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Contrat introuvable.');
    }

    if (
      existing.renewalStatus === RenewalStatus.RENEWED ||
      existing.renewalStatus === RenewalStatus.CHURNED
    ) {
      throw new AppError(
        400,
        'CONTRACT_ALREADY_CLOSED',
        `Impossible de générer une proposition pour un contrat en statut ${existing.renewalStatus}.`
      );
    }

    const now = new Date();
    const proposedAmount =
      input.proposedAmountHT !== undefined
        ? new Prisma.Decimal(input.proposedAmountHT.toFixed(2))
        : existing.annualValueHT;
    const nextFollowUpAt = addDays(now, input.followUpDays);
    const oppTitle = input.title ?? `Renouvellement ${existing.reference} — ${existing.company.name}`;

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updatedContract = await tx.contract.update({
        where: { id },
        data: {
          renewalStatus: RenewalStatus.PROPOSAL_SENT,
          renewalProposalSentAt: now,
          ...(input.performanceRecap !== undefined
            ? { performanceRecap: input.performanceRecap }
            : {}),
          ...(input.npsScore !== undefined ? { npsScore: input.npsScore } : {}),
          ...(input.csatScore !== undefined ? { csatScore: input.csatScore } : {}),
        },
        include: contractsRepo.contractInclude,
      });

      const oppRef = await generateNextEntityReference(tx, 'OPP');

      const renewalOpportunity = await tx.opportunity.create({
        data: {
          reference: oppRef,
          title: oppTitle,
          pole: existing.pole,
          amountHT: proposedAmount,
          probability: 50,
          stage: OpportunityStage.PROPOSAL_SENT,
          expectedCloseAt: existing.endDate,
          nextFollowUpAt,
          lastContactedAt: now,
          commercialSummary: `Proposition de renouvellement du contrat ${existing.reference} (échéance ${existing.endDate.toLocaleDateString('fr-FR')}).`,
          companyId: existing.companyId,
          ownerId: existing.ownerId,
        },
      });

      await tx.activity.create({
        data: {
          type: ActivityType.QUOTE_SENT,
          subject: `Proposition de renouvellement créée (${renewalOpportunity.reference})`,
          content: `Contrat ${existing.reference} passé en PROPOSAL_SENT. Opportunité de renouvellement ${renewalOpportunity.reference} créée (${proposedAmount.toFixed(2)} € HT).`,
          metadata: {
            contractId: existing.id,
            contractReference: existing.reference,
            renewalOpportunityId: renewalOpportunity.id,
            renewalOpportunityReference: renewalOpportunity.reference,
          },
          occurredAt: now,
          authorId: actorId,
          companyId: existing.companyId,
          opportunityId: renewalOpportunity.id,
        },
      });

      return {
        contract: {
          ...updatedContract,
          daysUntilExpiration: daysBetween(now, updatedContract.endDate),
        },
        renewalOpportunity,
      };
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await contractsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CONTRACT_NOT_FOUND', 'Contrat introuvable.');
    }
    await contractsRepo.deleteById(id);
  },
};

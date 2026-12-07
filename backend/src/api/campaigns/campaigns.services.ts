import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { generateNextEntityReference } from '../../services/automation.service';
import { AppError } from '../../types/api.types';
import { campaignsRepo } from './campaigns.repo';
import {
  CreateCampaignInput,
  ListCampaignsQuery,
  UpdateCampaignInput,
} from './campaigns.validators';

export const campaignsService = {
  async list(query: ListCampaignsQuery) {
    const { items, total } = await campaignsRepo.findManyPaginated(query);
    const enriched = items.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      channel: c.channel,
      targetSector: c.targetSector,
      budgetHT: c.budgetHT ? c.budgetHT.toFixed(2) : null,
      startDate: c.startDate,
      endDate: c.endDate,
      isActive: c.isActive,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      metrics: campaignsRepo.computeCampaignMetrics(c.contacts, c.opportunities, c.budgetHT),
    }));
    return { items: enriched, total };
  },

  async getById(id: string) {
    const campaign = await campaignsRepo.findById(id);
    if (!campaign) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campagne marketing introuvable.');
    }
    return {
      ...campaign,
      budgetHT: campaign.budgetHT ? campaign.budgetHT.toFixed(2) : null,
      metrics: campaignsRepo.computeCampaignMetrics(
        campaign.contacts,
        campaign.opportunities,
        campaign.budgetHT
      ),
    };
  },

  async create(input: CreateCampaignInput) {
    const code = input.code ?? (await generateNextEntityReference(prisma, 'CMP'));
    const existingCode = await campaignsRepo.findByCode(code);
    if (existingCode) {
      throw new AppError(409, 'CAMPAIGN_CODE_EXISTS', 'Ce code campagne existe déjà.');
    }

    if (input.endDate && input.endDate.getTime() < input.startDate.getTime()) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'La date de fin de campagne doit être postérieure à la date de début.'
      );
    }

    return campaignsRepo.create({
      code,
      name: input.name,
      channel: input.channel,
      targetSector: input.targetSector ?? null,
      budgetHT:
        input.budgetHT !== undefined && input.budgetHT !== null
          ? new Prisma.Decimal(input.budgetHT.toFixed(2))
          : null,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      isActive: input.isActive,
    });
  },

  async update(id: string, input: UpdateCampaignInput) {
    const existing = await campaignsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campagne marketing introuvable.');
    }

    const effectiveStart = input.startDate ?? existing.startDate;
    const effectiveEnd = input.endDate !== undefined ? input.endDate : existing.endDate;
    if (effectiveEnd && effectiveEnd.getTime() < effectiveStart.getTime()) {
      throw new AppError(
        400,
        'INVALID_DATE_RANGE',
        'La date de fin de campagne doit être postérieure à la date de début.'
      );
    }

    return campaignsRepo.update(id, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.channel !== undefined ? { channel: input.channel } : {}),
      ...(input.targetSector !== undefined ? { targetSector: input.targetSector } : {}),
      ...(input.budgetHT !== undefined
        ? {
            budgetHT:
              input.budgetHT === null
                ? null
                : new Prisma.Decimal(input.budgetHT.toFixed(2)),
          }
        : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await campaignsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campagne marketing introuvable.');
    }
    await campaignsRepo.deleteById(id);
  },
};

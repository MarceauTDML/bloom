import { ActivityType, LeadStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import {
  assignLeadRoundRobin,
  computeLeadScore,
  resolveSystemActorId,
  SalesRepCandidate,
} from '../../services/automation.service';
import { CsvImportReport, importLeadsFromCsv } from '../../services/csv-import.service';
import { AppError } from '../../types/api.types';
import { inboundRepo } from './inbound.repo';
import { CaptureLeadInput, ImportCsvQuery } from './inbound.validators';

export interface CaptureLeadResult {
  deduplicated: boolean;
  leadScore: number;
  assignedSalesRep: SalesRepCandidate | null;
  company: {
    id: string;
    name: string;
    sector: string | null;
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

export const inboundService = {
  async listPublicCampaigns() {
    return inboundRepo.findActiveCampaigns();
  },

  async capturePublicLead(input: CaptureLeadInput): Promise<CaptureLeadResult> {
    const campaign = await inboundRepo.resolveCampaign({
      campaignId: input.campaignId,
      campaignCode: input.campaignCode,
      channel: input.channel,
    });

    if (input.campaignId && !campaign) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'La campagne spécifiée est introuvable.');
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      let company = await inboundRepo.findCompanyByNameInsensitive(tx, input.companyName);
      if (!company) {
        company = await tx.company.create({
          data: {
            name: input.companyName,
            sector: input.sector,
            size: input.size,
            website: input.website && input.website.length > 0 ? input.website : null,
            isClient: false,
          },
          select: {
            id: true,
            name: true,
            sector: true,
            size: true,
            isClient: true,
            ownerId: true,
          },
        });
      }

      const leadScore = computeLeadScore({
        isDecisionMaker: input.isDecisionMaker,
        companySize: company.size,
        hasPhone: Boolean(input.phone && input.phone.length > 0),
        hasActiveCampaign: Boolean(campaign?.isActive ?? true),
      });

      const existingContact = await inboundRepo.findContactByEmail(tx, input.email);
      const fullName = `${input.firstName} ${input.lastName}`;
      const systemActorId = await resolveSystemActorId(tx);

      if (existingContact) {
        const updatedContact = await tx.contact.update({
          where: { id: existingContact.id },
          data: {
            firstName: input.firstName,
            lastName: input.lastName,
            ...(input.phone ? { phone: input.phone } : {}),
            ...(input.jobTitle ? { jobTitle: input.jobTitle } : {}),
            isDecisionMaker: existingContact.isDecisionMaker || input.isDecisionMaker,
            leadScore: Math.max(existingContact.leadScore, leadScore),
            channel: input.channel,
            sourceDetail: input.sourceDetail,
            ...(campaign ? { campaignId: campaign.id } : {}),
            ...(!existingContact.companyId ? { companyId: company.id } : {}),
            isDeleted: false,
            deletedAt: null,
          },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            leadStatus: true,
            leadScore: true,
            assignedToId: true,
          },
        });

        let assignedSalesRep: SalesRepCandidate | null = null;
        if (input.requestQuote && !updatedContact.assignedToId) {
          assignedSalesRep = await assignLeadRoundRobin(
            {
              contactId: updatedContact.id,
              companyId: company.id,
              contactFullName: fullName,
              companyName: company.name,
              actorId: systemActorId,
              sourceLabel: input.sourceDetail,
            },
            tx
          );
        } else if (systemActorId) {
          await tx.activity.create({
            data: {
              type: ActivityType.NOTE,
              subject: 'Nouvelle soumission inbound (contact dédoublonné)',
              content:
                input.message ??
                `Nouvelle demande entrante de ${fullName} via ${input.channel} (${input.sourceDetail}).`,
              metadata: {
                deduplicated: true,
                channel: input.channel,
                campaignId: campaign?.id ?? null,
              },
              authorId: updatedContact.assignedToId ?? systemActorId,
              companyId: company.id,
              contactId: updatedContact.id,
            },
          });
        }

        const refreshedContact = await tx.contact.findUniqueOrThrow({
          where: { id: updatedContact.id },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            leadStatus: true,
            leadScore: true,
            assignedToId: true,
          },
        });

        return {
          deduplicated: true,
          leadScore: refreshedContact.leadScore,
          assignedSalesRep,
          company: {
            id: company.id,
            name: company.name,
            sector: company.sector,
            size: company.size,
            isClient: company.isClient,
          },
          contact: refreshedContact,
        };
      }

      const createdContact = await tx.contact.create({
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone ?? null,
          jobTitle: input.jobTitle ?? null,
          isDecisionMaker: input.isDecisionMaker,
          leadStatus: input.requestQuote ? LeadStatus.QUALIFIED : LeadStatus.NEW,
          leadScore,
          channel: input.channel,
          sourceDetail: input.sourceDetail,
          qualifiedAt: input.requestQuote ? new Date() : null,
          companyId: company.id,
          campaignId: campaign?.id ?? null,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          leadStatus: true,
          leadScore: true,
          assignedToId: true,
        },
      });

      let assignedSalesRep: SalesRepCandidate | null = null;
      if (input.requestQuote) {
        assignedSalesRep = await assignLeadRoundRobin(
          {
            contactId: createdContact.id,
            companyId: company.id,
            contactFullName: fullName,
            companyName: company.name,
            actorId: systemActorId,
            sourceLabel: input.sourceDetail,
          },
          tx
        );
      } else {
        const marketingLead = await inboundRepo.findLeadMarketingManager(tx);
        if (marketingLead) {
          await tx.notification.create({
            data: {
              userId: marketingLead.id,
              type: 'LEAD_NEW',
              title: 'Nouveau lead entrant à qualifier',
              message: `${fullName} (${company.name}) vient de soumettre le formulaire (${input.sourceDetail}).`,
              actionUrl: '/acquisition/leads?status=NEW',
            },
          });
        }
      }

      const activityAuthorId = assignedSalesRep?.id ?? systemActorId;
      if (activityAuthorId) {
        await tx.activity.create({
          data: {
            type: ActivityType.NOTE,
            subject: 'Nouveau lead capturé via formulaire web',
            content:
              input.message ??
              `Prospect ${fullName} (${company.name}) capturé via ${input.channel} — score ${leadScore}/100.`,
            metadata: {
              channel: input.channel,
              campaignId: campaign?.id ?? null,
              sourceDetail: input.sourceDetail,
              leadScore,
              requestQuote: input.requestQuote,
            },
            authorId: activityAuthorId,
            companyId: company.id,
            contactId: createdContact.id,
          },
        });
      }

      const finalContact = await tx.contact.findUniqueOrThrow({
        where: { id: createdContact.id },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          leadStatus: true,
          leadScore: true,
          assignedToId: true,
        },
      });

      return {
        deduplicated: false,
        leadScore: finalContact.leadScore,
        assignedSalesRep,
        company: {
          id: company.id,
          name: company.name,
          sector: company.sector,
          size: company.size,
          isClient: company.isClient,
        },
        contact: finalContact,
      };
    });
  },

  async importCsv(
    file: Express.Multer.File | undefined,
    query: ImportCsvQuery,
    actorId: string
  ): Promise<CsvImportReport> {
    if (!file) {
      throw new AppError(400, 'CSV_FILE_REQUIRED', 'Un fichier CSV (champ "file") est obligatoire.');
    }

    return importLeadsFromCsv(file.buffer, {
      actorId,
      duplicateStrategy: query.duplicateStrategy,
      autoQualify: query.autoQualify,
      defaultChannel: query.defaultChannel,
      defaultCampaignId: query.defaultCampaignId,
    });
  },
};

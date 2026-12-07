import { ActivityType, OpportunityStage, Prisma, QuoteStatus } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { generateNextEntityReference } from '../../services/automation.service';
import { pdfGeneratorService } from '../../services/pdf-generator.service';
import { storageService } from '../../services/storage.service';
import { AppError } from '../../types/api.types';
import { addDays } from '../../utils/date.util';
import { quotesRepo } from './quotes.repo';
import {
  CreateQuoteInput,
  ListQuotesQuery,
  SendQuoteInput,
  UpdateQuoteInput,
  UpdateQuoteStatusInput,
} from './quotes.validators';

export const quotesService = {
  async list(query: ListQuotesQuery) {
    return quotesRepo.findManyPaginated(query);
  },

  async getById(id: string) {
    const quote = await quotesRepo.findById(id);
    if (!quote) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Devis introuvable.');
    }
    return quote;
  },

  async generatePdfBuffer(id: string): Promise<{ reference: string; buffer: Buffer }> {
    const quote = await quotesRepo.findById(id);
    if (!quote) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Devis introuvable.');
    }

    const buffer = await pdfGeneratorService.generateQuotePdfBuffer({
      reference: quote.reference,
      version: quote.version,
      amountHT: quote.amountHT,
      vatRate: quote.vatRate,
      validUntil: quote.validUntil,
      notes: quote.notes,
      opportunityTitle: quote.opportunity.title,
      opportunityReference: quote.opportunity.reference,
      pole: quote.opportunity.pole,
      companyName: quote.opportunity.company.name,
      companyAddress: quote.opportunity.company.address,
      companyCity: quote.opportunity.company.city,
      companyPostalCode: quote.opportunity.company.postalCode,
      companyCountry: quote.opportunity.company.country,
      ownerName: `${quote.opportunity.owner.firstName} ${quote.opportunity.owner.lastName}`,
      ownerEmail: quote.opportunity.owner.email,
    });

    return { reference: quote.reference, buffer };
  },

  async create(input: CreateQuoteInput) {
    const opp = await quotesRepo.findOpportunityRef(input.opportunityId);
    if (!opp) {
      throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité associée introuvable.');
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const reference = await generateNextEntityReference(tx, 'DEV');
      const latestVersion = await quotesRepo.getLatestVersionForOpportunity(input.opportunityId);

      return tx.quote.create({
        data: {
          reference,
          version: latestVersion + 1,
          amountHT: new Prisma.Decimal(input.amountHT.toFixed(2)),
          vatRate: new Prisma.Decimal(input.vatRate.toFixed(2)),
          status: QuoteStatus.DRAFT,
          validUntil: input.validUntil ?? addDays(new Date(), 30),
          notes: input.notes ?? null,
          opportunityId: input.opportunityId,
        },
        include: quotesRepo.quoteInclude,
      });
    });
  },

  async update(id: string, input: UpdateQuoteInput) {
    const existing = await quotesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Devis introuvable.');
    }

    if (existing.status !== QuoteStatus.DRAFT) {
      throw new AppError(
        400,
        'QUOTE_NOT_EDITABLE',
        'Seul un devis en statut DRAFT peut être modifié.'
      );
    }

    return prisma.quote.update({
      where: { id },
      data: {
        ...(input.amountHT !== undefined
          ? { amountHT: new Prisma.Decimal(input.amountHT.toFixed(2)) }
          : {}),
        ...(input.vatRate !== undefined
          ? { vatRate: new Prisma.Decimal(input.vatRate.toFixed(2)) }
          : {}),
        ...(input.validUntil !== undefined ? { validUntil: input.validUntil } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: quotesRepo.quoteInclude,
    });
  },

  async sendQuote(id: string, input: SendQuoteInput, actorId: string) {
    const existing = await quotesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Devis introuvable.');
    }

    if (existing.status === QuoteStatus.ACCEPTED || existing.status === QuoteStatus.REJECTED) {
      throw new AppError(
        400,
        'QUOTE_ALREADY_FINALIZED',
        'Impossible d’envoyer un devis déjà accepté ou refusé.'
      );
    }

    const now = new Date();
    const validUntil = input.validUntil ?? existing.validUntil ?? addDays(now, 30);
    const nextFollowUpAt = addDays(now, input.followUpDays);

    const pdfBuffer = await pdfGeneratorService.generateQuotePdfBuffer({
      reference: existing.reference,
      version: existing.version,
      amountHT: existing.amountHT,
      vatRate: existing.vatRate,
      validUntil,
      notes: existing.notes,
      opportunityTitle: existing.opportunity.title,
      opportunityReference: existing.opportunity.reference,
      pole: existing.opportunity.pole,
      companyName: existing.opportunity.company.name,
      companyAddress: existing.opportunity.company.address,
      companyCity: existing.opportunity.company.city,
      companyPostalCode: existing.opportunity.company.postalCode,
      companyCountry: existing.opportunity.company.country,
      ownerName: `${existing.opportunity.owner.firstName} ${existing.opportunity.owner.lastName}`,
      ownerEmail: existing.opportunity.owner.email,
    });

    const storedPdf = await storageService.saveBuffer(pdfBuffer, '.pdf', 'quote');

    try {
      return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        const createdDoc = await tx.document.create({
          data: {
            fileName: `${existing.reference}-v${existing.version}.pdf`,
            mimeType: 'application/pdf',
            fileSize: storedPdf.fileSize,
            storageKey: storedPdf.storageKey,
            category: 'QUOTE_PDF',
            uploadedById: actorId,
            companyId: existing.opportunity.companyId,
            opportunityId: existing.opportunityId,
          },
        });

        const updatedQuote = await tx.quote.update({
          where: { id },
          data: {
            status: QuoteStatus.SENT,
            sentAt: now,
            validUntil,
            documentId: createdDoc.id,
          },
          include: quotesRepo.quoteInclude,
        });

        const shouldAdvanceStage =
          existing.opportunity.stage === OpportunityStage.PROSPECTION ||
          existing.opportunity.stage === OpportunityStage.QUALIFICATION;

        await tx.opportunity.update({
          where: { id: existing.opportunityId },
          data: {
            ...(shouldAdvanceStage
              ? { stage: OpportunityStage.PROPOSAL_SENT, probability: 50 }
              : {}),
            nextFollowUpAt,
            lastContactedAt: now,
            followUpCount: { increment: 1 },
          },
        });

        await tx.activity.create({
          data: {
            type: ActivityType.QUOTE_SENT,
            subject: `Devis ${existing.reference} envoyé (${existing.amountHT.toFixed(2)} € HT)`,
            content: `Le devis ${existing.reference} (v${existing.version}) a été généré en PDF et envoyé à ${existing.opportunity.company.name}. Relance planifiée le ${nextFollowUpAt.toLocaleDateString('fr-FR')}.`,
            metadata: {
              quoteId: existing.id,
              quoteReference: existing.reference,
              documentId: createdDoc.id,
              nextFollowUpAt: nextFollowUpAt.toISOString(),
            },
            occurredAt: now,
            authorId: actorId,
            companyId: existing.opportunity.companyId,
            opportunityId: existing.opportunityId,
          },
        });

        return updatedQuote;
      });
    } catch (error: unknown) {
      await storageService.deleteFile(storedPdf.storageKey);
      throw error;
    }
  },

  async updateStatus(id: string, input: UpdateQuoteStatusInput) {
    const existing = await quotesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Devis introuvable.');
    }

    return prisma.quote.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.status === QuoteStatus.ACCEPTED ? { acceptedAt: new Date() } : {}),
      },
      include: quotesRepo.quoteInclude,
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await quotesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'QUOTE_NOT_FOUND', 'Devis introuvable.');
    }
    if (existing.status !== QuoteStatus.DRAFT) {
      throw new AppError(400, 'QUOTE_NOT_DELETABLE', 'Seul un devis en statut DRAFT peut être supprimé.');
    }
    await quotesRepo.deleteById(id);
  },
};

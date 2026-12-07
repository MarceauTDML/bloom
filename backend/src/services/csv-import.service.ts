import {
  AcquisitionChannel,
  ActivityType,
  ClientSector,
  CompanySize,
  LeadStatus,
  Prisma,
} from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { prisma } from '../config/prisma.config';
import { AppError } from '../types/api.types';
import { assignLeadRoundRobin, computeLeadScore } from './automation.service';

export type DuplicateStrategy = 'skip' | 'update';

export interface CsvImportOptions {
  actorId: string;
  duplicateStrategy: DuplicateStrategy;
  autoQualify: boolean;
  defaultChannel?: AcquisitionChannel;
  defaultCampaignId?: string;
}

export interface CsvRowError {
  row: number;
  email?: string;
  reason: string;
}

export interface CsvImportReport {
  totalRows: number;
  imported: number;
  updated: number;
  skippedDuplicates: number;
  errors: CsvRowError[];
  createdContactIds: string[];
}

const booleanStringSchema = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((val): boolean => {
    if (typeof val === 'boolean') return val;
    if (!val) return false;
    const normalized = val.trim().toLowerCase();
    return ['true', '1', 'oui', 'yes', 'y', 'o'].includes(normalized);
  });

const optionalTrimmedString = z
  .string()
  .optional()
  .transform((val): string | undefined => {
    if (val === undefined) return undefined;
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  });

const csvRowSchema = z.object({
  firstName: z.string().trim().min(1, 'Prénom obligatoire'),
  lastName: z.string().trim().min(1, 'Nom obligatoire'),
  email: z.string().trim().toLowerCase().email('Email invalide'),
  phone: optionalTrimmedString,
  jobTitle: optionalTrimmedString,
  isDecisionMaker: booleanStringSchema,
  companyName: optionalTrimmedString,
  siret: optionalTrimmedString,
  sector: z.nativeEnum(ClientSector).optional(),
  size: z.nativeEnum(CompanySize).optional(),
  channel: z.nativeEnum(AcquisitionChannel).optional(),
  campaignCode: optionalTrimmedString,
  sourceDetail: optionalTrimmedString,
});

function detectDelimiter(csvText: string): ',' | ';' {
  const firstLine = csvText.split(/\r?\n/)[0] ?? '';
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  return semicolons > commas ? ';' : ',';
}

function normalizeRowKeys(rawRow: Record<string, string>): Record<string, string> {
  const keyAliases: Record<string, string> = {
    firstname: 'firstName',
    first_name: 'firstName',
    prenom: 'firstName',
    prénom: 'firstName',
    lastname: 'lastName',
    last_name: 'lastName',
    nom: 'lastName',
    email: 'email',
    mail: 'email',
    phone: 'phone',
    telephone: 'phone',
    téléphone: 'phone',
    tel: 'phone',
    jobtitle: 'jobTitle',
    job_title: 'jobTitle',
    poste: 'jobTitle',
    fonction: 'jobTitle',
    isdecisionmaker: 'isDecisionMaker',
    is_decision_maker: 'isDecisionMaker',
    decideur: 'isDecisionMaker',
    décideur: 'isDecisionMaker',
    companyname: 'companyName',
    company_name: 'companyName',
    company: 'companyName',
    entreprise: 'companyName',
    societe: 'companyName',
    société: 'companyName',
    siret: 'siret',
    sector: 'sector',
    secteur: 'sector',
    size: 'size',
    taille: 'size',
    channel: 'channel',
    canal: 'channel',
    campaigncode: 'campaignCode',
    campaign_code: 'campaignCode',
    campagne: 'campaignCode',
    sourcedetail: 'sourceDetail',
    source_detail: 'sourceDetail',
    source: 'sourceDetail',
  };

  const normalized: Record<string, string> = {};
  for (const [rawKey, value] of Object.entries(rawRow)) {
    const cleanKey = rawKey.trim().toLowerCase();
    const mappedKey = keyAliases[cleanKey] ?? rawKey.trim();
    normalized[mappedKey] = value;
  }
  return normalized;
}

export async function importLeadsFromCsv(
  buffer: Buffer,
  options: CsvImportOptions
): Promise<CsvImportReport> {
  const rawContent = buffer.toString('utf8').replace(/^\uFEFF/, '').trim();
  if (rawContent.length === 0) {
    throw new AppError(400, 'EMPTY_CSV_FILE', 'Le fichier CSV fourni est vide.');
  }

  const delimiter = detectDelimiter(rawContent);

  let rawRecords: Record<string, string>[];
  try {
    rawRecords = parse(rawContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      delimiter,
      relax_column_count: false,
    }) as Record<string, string>[];
  } catch (error: unknown) {
    throw new AppError(
      400,
      'INVALID_CSV_FORMAT',
      `Impossible d'analyser le fichier CSV : ${error instanceof Error ? error.message : 'format invalide'}`
    );
  }

  if (rawRecords.length === 0) {
    throw new AppError(400, 'EMPTY_CSV_ROWS', 'Aucune ligne de données détectée dans le CSV.');
  }

  let defaultCampaign: { id: string; code: string; isActive: boolean; channel: AcquisitionChannel } | null = null;
  if (options.defaultCampaignId) {
    defaultCampaign = await prisma.campaign.findUnique({
      where: { id: options.defaultCampaignId },
      select: { id: true, code: true, isActive: true, channel: true },
    });
    if (!defaultCampaign) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'La campagne par défaut spécifiée est introuvable.');
    }
  }

  const seenEmailsInFile = new Set<string>();
  const report: CsvImportReport = {
    totalRows: rawRecords.length,
    imported: 0,
    updated: 0,
    skippedDuplicates: 0,
    errors: [],
    createdContactIds: [],
  };

  for (let idx = 0; idx < rawRecords.length; idx += 1) {
    const rowNumber = idx + 2; // Ligne 1 = en-têtes
    const rawRow = rawRecords[idx];
    if (!rawRow) continue;

    const normalizedRow = normalizeRowKeys(rawRow);
    const parsedRow = csvRowSchema.safeParse(normalizedRow);
    if (!parsedRow.success) {
      report.errors.push({
        row: rowNumber,
        email: normalizedRow.email,
        reason: parsedRow.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      continue;
    }

    const rowData = parsedRow.data;

    if (seenEmailsInFile.has(rowData.email)) {
      report.skippedDuplicates += 1;
      continue;
    }
    seenEmailsInFile.add(rowData.email);

    try {
      const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
        let campaign = defaultCampaign;
        if (rowData.campaignCode) {
          const foundCampaign = await tx.campaign.findUnique({
            where: { code: rowData.campaignCode },
            select: { id: true, code: true, isActive: true, channel: true },
          });
          if (foundCampaign) {
            campaign = foundCampaign;
          }
        }

        const effectiveChannel =
          rowData.channel ??
          options.defaultChannel ??
          campaign?.channel ??
          AcquisitionChannel.OUTBOUND_PROSPECTION;

        const effectiveSourceDetail = rowData.sourceDetail ?? 'Import CSV CRM';

        let companyId: string | null = null;
        let companySize: CompanySize = rowData.size ?? CompanySize.PME;
        let companyNameResolved: string | null = rowData.companyName ?? null;

        if (rowData.companyName || rowData.siret) {
          const existingCompany = await tx.company.findFirst({
            where: {
              isDeleted: false,
              OR: [
                ...(rowData.siret ? [{ siret: rowData.siret }] : []),
                ...(rowData.companyName
                  ? [{ name: { equals: rowData.companyName, mode: 'insensitive' as const } }]
                  : []),
              ],
            },
            select: { id: true, name: true, size: true },
          });

          if (existingCompany) {
            companyId = existingCompany.id;
            companySize = existingCompany.size;
            companyNameResolved = existingCompany.name;
          } else if (rowData.companyName) {
            const newCompany = await tx.company.create({
              data: {
                name: rowData.companyName,
                siret: rowData.siret ?? null,
                sector: rowData.sector ?? ClientSector.SERVICES_ENTREPRISES,
                size: companySize,
                isClient: false,
              },
              select: { id: true, name: true, size: true },
            });
            companyId = newCompany.id;
            companySize = newCompany.size;
            companyNameResolved = newCompany.name;
          }
        }

        const leadScore = computeLeadScore({
          isDecisionMaker: rowData.isDecisionMaker,
          companySize,
          hasPhone: Boolean(rowData.phone),
          hasActiveCampaign: Boolean(campaign?.isActive),
        });

        const existingContact = await tx.contact.findUnique({
          where: { email: rowData.email },
          select: {
            id: true,
            isDeleted: true,
            leadStatus: true,
            assignedToId: true,
            companyId: true,
          },
        });

        if (existingContact) {
          if (options.duplicateStrategy === 'skip') {
            return { outcome: 'skipped' as const };
          }

          await tx.contact.update({
            where: { id: existingContact.id },
            data: {
              firstName: rowData.firstName,
              lastName: rowData.lastName,
              ...(rowData.phone ? { phone: rowData.phone } : {}),
              ...(rowData.jobTitle ? { jobTitle: rowData.jobTitle } : {}),
              isDecisionMaker: rowData.isDecisionMaker,
              leadScore,
              channel: effectiveChannel,
              sourceDetail: effectiveSourceDetail,
              ...(companyId && !existingContact.companyId ? { companyId } : {}),
              ...(campaign ? { campaignId: campaign.id } : {}),
              isDeleted: false,
              deletedAt: null,
            },
          });

          if (options.autoQualify && !existingContact.assignedToId) {
            await assignLeadRoundRobin(
              {
                contactId: existingContact.id,
                companyId: companyId ?? existingContact.companyId,
                contactFullName: `${rowData.firstName} ${rowData.lastName}`,
                companyName: companyNameResolved,
                actorId: options.actorId,
                sourceLabel: 'Import CSV',
              },
              tx
            );
          }

          return { outcome: 'updated' as const };
        }

        const createdContact = await tx.contact.create({
          data: {
            firstName: rowData.firstName,
            lastName: rowData.lastName,
            email: rowData.email,
            phone: rowData.phone ?? null,
            jobTitle: rowData.jobTitle ?? null,
            isDecisionMaker: rowData.isDecisionMaker,
            leadStatus: options.autoQualify ? LeadStatus.QUALIFIED : LeadStatus.NEW,
            leadScore,
            channel: effectiveChannel,
            sourceDetail: effectiveSourceDetail,
            qualifiedAt: options.autoQualify ? new Date() : null,
            companyId,
            campaignId: campaign?.id ?? null,
          },
          select: { id: true },
        });

        await tx.activity.create({
          data: {
            type: ActivityType.NOTE,
            subject: 'Lead importé via CSV',
            content: `Contact ${rowData.firstName} ${rowData.lastName} importé (${effectiveSourceDetail}).`,
            metadata: {
              channel: effectiveChannel,
              campaignCode: campaign?.code ?? null,
              leadScore,
            },
            authorId: options.actorId,
            companyId,
            contactId: createdContact.id,
          },
        });

        if (options.autoQualify) {
          await assignLeadRoundRobin(
            {
              contactId: createdContact.id,
              companyId,
              contactFullName: `${rowData.firstName} ${rowData.lastName}`,
              companyName: companyNameResolved,
              actorId: options.actorId,
              sourceLabel: 'Import CSV',
            },
            tx
          );
        }

        return { outcome: 'imported' as const, contactId: createdContact.id };
      });

      if (result.outcome === 'skipped') {
        report.skippedDuplicates += 1;
      } else if (result.outcome === 'updated') {
        report.updated += 1;
      } else {
        report.imported += 1;
        report.createdContactIds.push(result.contactId);
      }
    } catch (error: unknown) {
      report.errors.push({
        row: rowNumber,
        email: rowData.email,
        reason: error instanceof Error ? error.message : 'Erreur lors du traitement de la ligne',
      });
    }
  }

  return report;
}

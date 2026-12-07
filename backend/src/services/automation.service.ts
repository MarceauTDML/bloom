import {
  ActivityType,
  CompanySize,
  LeadStatus,
  OpportunityStage,
  Prisma,
  PrismaClient,
  ProjectStatus,
  RenewalStatus,
  UserRole,
  Department,
} from '@prisma/client';
import { prisma } from '../config/prisma.config';
import { AppError } from '../types/api.types';
import { generateReference, ReferencePrefix } from '../utils/reference.util';
import { emailService } from './email.service';

export type PrismaDbClient = PrismaClient | Prisma.TransactionClient;

export const STAGE_DEFAULT_PROBABILITY: Record<OpportunityStage, number> = {
  [OpportunityStage.PROSPECTION]: 10,
  [OpportunityStage.QUALIFICATION]: 25,
  [OpportunityStage.PROPOSAL_SENT]: 50,
  [OpportunityStage.NEGOTIATION]: 75,
  [OpportunityStage.WON]: 100,
  [OpportunityStage.LOST]: 0,
};

export interface LeadScoreInput {
  isDecisionMaker: boolean;
  companySize: CompanySize | null | undefined;
  hasPhone: boolean;
  hasActiveCampaign: boolean;
}

export interface SalesRepCandidate {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  jobTitle: string;
  openContactsCount: number;
}

export interface AssignLeadRoundRobinParams {
  contactId: string;
  companyId?: string | null;
  contactFullName: string;
  companyName?: string | null;
  actorId?: string | null;
  sourceLabel: string;
}

export interface WonHandoverParams {
  opportunityId: string;
  actorId: string;
  commercialSummary: string;
  targetKpis: string;
  deliverablesScope: string;
  projectManagerId?: string | null;
  deadline?: Date | null;
}

export interface QuoteRemindersJobResult {
  scannedOverdueCount: number;
  notificationsCreated: number;
}

export interface ContractAlertsJobResult {
  scannedEligibleCount: number;
  contractsTriggered: number;
}

export function extractSequenceFromReference(reference: string | null | undefined): number {
  if (!reference) return 0;
  const parts = reference.split('-');
  const lastPart = parts[parts.length - 1];
  const parsed = Number(lastPart);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export async function generateNextEntityReference(
  db: PrismaDbClient,
  prefix: ReferencePrefix,
  year: number = new Date().getUTCFullYear()
): Promise<string> {
  const startsWith = `${prefix}-${year}-`;
  let latestRef: string | null = null;

  switch (prefix) {
    case 'OPP': {
      const latest = await db.opportunity.findFirst({
        where: { reference: { startsWith } },
        orderBy: { reference: 'desc' },
        select: { reference: true },
      });
      latestRef = latest?.reference ?? null;
      break;
    }
    case 'DEV': {
      const latest = await db.quote.findFirst({
        where: { reference: { startsWith } },
        orderBy: { reference: 'desc' },
        select: { reference: true },
      });
      latestRef = latest?.reference ?? null;
      break;
    }
    case 'PRJ': {
      const latest = await db.project.findFirst({
        where: { reference: { startsWith } },
        orderBy: { reference: 'desc' },
        select: { reference: true },
      });
      latestRef = latest?.reference ?? null;
      break;
    }
    case 'TCK': {
      const latest = await db.supportTicket.findFirst({
        where: { reference: { startsWith } },
        orderBy: { reference: 'desc' },
        select: { reference: true },
      });
      latestRef = latest?.reference ?? null;
      break;
    }
    case 'CTR': {
      const latest = await db.contract.findFirst({
        where: { reference: { startsWith } },
        orderBy: { reference: 'desc' },
        select: { reference: true },
      });
      latestRef = latest?.reference ?? null;
      break;
    }
    case 'CMP': {
      const latest = await db.campaign.findFirst({
        where: { code: { startsWith } },
        orderBy: { code: 'desc' },
        select: { code: true },
      });
      latestRef = latest?.code ?? null;
      break;
    }
  }

  const nextSeq = extractSequenceFromReference(latestRef) + 1;
  return generateReference(prefix, nextSeq, year);
}

export function computeLeadScore(input: LeadScoreInput): number {
  let score = 0;
  if (input.isDecisionMaker) {
    score += 30;
  }
  if (input.companySize === CompanySize.ETI || input.companySize === CompanySize.GE) {
    score += 25;
  }
  if (input.hasPhone) {
    score += 20;
  }
  if (input.hasActiveCampaign) {
    score += 25;
  }
  return Math.min(score, 100);
}

export async function pickNextSalesRepRoundRobin(
  db: PrismaDbClient
): Promise<SalesRepCandidate | null> {
  const salesUsers = await db.user.findMany({
    where: {
      role: UserRole.SALES,
      isActive: true,
      isDeleted: false,
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      jobTitle: true,
      createdAt: true,
    },
  });

  if (salesUsers.length === 0) {
    return null;
  }

  const salesIds = salesUsers.map((u) => u.id);

  const groupedCounts = await db.contact.groupBy({
    by: ['assignedToId'],
    where: {
      isDeleted: false,
      assignedToId: { in: salesIds },
      leadStatus: {
        in: [LeadStatus.NEW, LeadStatus.QUALIFYING, LeadStatus.QUALIFIED],
      },
    },
    _count: {
      _all: true,
    },
  });

  const countByUserId = new Map<string, number>();
  for (const row of groupedCounts) {
    if (row.assignedToId !== null) {
      countByUserId.set(row.assignedToId, row._count._all);
    }
  }

  const ranked: (SalesRepCandidate & { createdAt: Date })[] = salesUsers.map((user) => ({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    jobTitle: user.jobTitle,
    openContactsCount: countByUserId.get(user.id) ?? 0,
    createdAt: user.createdAt,
  }));

  ranked.sort((a, b) => {
    if (a.openContactsCount !== b.openContactsCount) {
      return a.openContactsCount - b.openContactsCount;
    }
    const timeDiff = a.createdAt.getTime() - b.createdAt.getTime();
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return a.id.localeCompare(b.id);
  });

  const chosen = ranked[0];
  if (!chosen) {
    return null;
  }

  return {
    id: chosen.id,
    email: chosen.email,
    firstName: chosen.firstName,
    lastName: chosen.lastName,
    jobTitle: chosen.jobTitle,
    openContactsCount: chosen.openContactsCount,
  };
}

export async function pickNextProjectManager(db: PrismaDbClient) {
  const managers = await db.user.findMany({
    where: {
      role: UserRole.DELIVERY,
      department: Department.PROJECT_MANAGEMENT,
      isActive: true,
      isDeleted: false,
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      createdAt: true,
    },
  });

  if (managers.length === 0) {
    return null;
  }

  const managerIds = managers.map((m) => m.id);

  const projectCounts = await db.project.groupBy({
    by: ['projectManagerId'],
    where: {
      isDeleted: false,
      projectManagerId: { in: managerIds },
      status: {
        in: [ProjectStatus.HANDOVER_PENDING, ProjectStatus.IN_PROGRESS, ProjectStatus.ON_HOLD],
      },
    },
    _count: {
      _all: true,
    },
  });

  const countMap = new Map<string, number>();
  for (const row of projectCounts) {
    if (row.projectManagerId !== null) {
      countMap.set(row.projectManagerId, row._count._all);
    }
  }

  const sorted = [...managers].sort((a, b) => {
    const diff = (countMap.get(a.id) ?? 0) - (countMap.get(b.id) ?? 0);
    if (diff !== 0) return diff;
    const dateDiff = a.createdAt.getTime() - b.createdAt.getTime();
    return dateDiff !== 0 ? dateDiff : a.id.localeCompare(b.id);
  });

  return sorted[0] ?? null;
}

export async function resolveSystemActorId(
  db: PrismaDbClient,
  preferredActorId?: string | null
): Promise<string | null> {
  if (preferredActorId) {
    return preferredActorId;
  }
  const fallbackUser = await db.user.findFirst({
    where: {
      isActive: true,
      isDeleted: false,
    },
    orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });
  return fallbackUser?.id ?? null;
}

export async function assignLeadRoundRobin(
  params: AssignLeadRoundRobinParams,
  db: PrismaDbClient
): Promise<SalesRepCandidate | null> {
  const chosenRep = await pickNextSalesRepRoundRobin(db);
  if (!chosenRep) {
    return null;
  }

  const now = new Date();

  await db.contact.update({
    where: { id: params.contactId },
    data: {
      assignedToId: chosenRep.id,
      leadStatus: LeadStatus.QUALIFIED,
      qualifiedAt: now,
    },
  });

  if (params.companyId) {
    const company = await db.company.findUnique({
      where: { id: params.companyId },
      select: { id: true, ownerId: true },
    });
    if (company && company.ownerId === null) {
      await db.company.update({
        where: { id: company.id },
        data: { ownerId: chosenRep.id },
      });
    }
  }

  const companySuffix = params.companyName ? ` (${params.companyName})` : '';

  await db.notification.create({
    data: {
      userId: chosenRep.id,
      type: 'LEAD_ASSIGNED',
      title: 'Nouveau lead attribué',
      message: `Le prospect ${params.contactFullName}${companySuffix} vous a été attribué automatiquement (${params.sourceLabel}).`,
      actionUrl: '/acquisition/leads',
    },
  });

  const authorId = (await resolveSystemActorId(db, params.actorId)) ?? chosenRep.id;

  await db.activity.create({
    data: {
      type: ActivityType.NOTE,
      subject: 'Attribution automatique du lead (Round-Robin)',
      content: `Lead ${params.contactFullName}${companySuffix} qualifié et attribué à ${chosenRep.firstName} ${chosenRep.lastName} via ${params.sourceLabel}.`,
      metadata: {
        automation: 'ROUND_ROBIN_LEAD_ASSIGNMENT',
        assignedToId: chosenRep.id,
        assignedToName: `${chosenRep.firstName} ${chosenRep.lastName}`,
        previousOpenContactsCount: chosenRep.openContactsCount,
        sourceLabel: params.sourceLabel,
      },
      occurredAt: now,
      authorId,
      companyId: params.companyId ?? null,
      contactId: params.contactId,
    },
  });

  return chosenRep;
}

export async function executeOpportunityWonHandover(
  params: WonHandoverParams,
  tx: Prisma.TransactionClient
) {
  if (
    params.commercialSummary.trim().length < 5 ||
    params.targetKpis.trim().length < 3 ||
    params.deliverablesScope.trim().length < 3
  ) {
    throw new AppError(
      400,
      'HANDOVER_BRIEF_REQUIRED',
      "Le brief client et les KPIs cibles sont obligatoires pour passer l'opportunité en WON."
    );
  }

  const opportunity = await tx.opportunity.findFirst({
    where: { id: params.opportunityId, isDeleted: false },
    include: {
      company: { select: { id: true, name: true } },
      project: { select: { id: true } },
    },
  });

  if (!opportunity) {
    throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité introuvable.');
  }

  if (opportunity.stage === OpportunityStage.WON || opportunity.project) {
    throw new AppError(
      409,
      'OPPORTUNITY_ALREADY_WON',
      'Cette opportunité est déjà gagnée et dispose déjà d’un projet associé.'
    );
  }

  const now = new Date();
  const previousStage = opportunity.stage;

  const updatedOpportunity = await tx.opportunity.update({
    where: { id: opportunity.id },
    data: {
      stage: OpportunityStage.WON,
      probability: 100,
      wonAt: now,
      nextFollowUpAt: null,
      commercialSummary: params.commercialSummary.trim(),
    },
  });

  await tx.company.update({
    where: { id: opportunity.companyId },
    data: { isClient: true },
  });

  let assignedManagerId = params.projectManagerId ?? null;
  if (assignedManagerId) {
    const pmExists = await tx.user.findFirst({
      where: {
        id: assignedManagerId,
        role: UserRole.DELIVERY,
        isActive: true,
        isDeleted: false,
      },
      select: { id: true },
    });
    if (!pmExists) {
      throw new AppError(404, 'PROJECT_MANAGER_NOT_FOUND', 'Chef de projet Delivery introuvable ou inactif.');
    }
  } else {
    const autoPm = await pickNextProjectManager(tx);
    assignedManagerId = autoPm?.id ?? null;
  }

  const projectReference = await generateNextEntityReference(tx, 'PRJ');

  const createdProject = await tx.project.create({
    data: {
      reference: projectReference,
      name: opportunity.title,
      pole: opportunity.pole,
      status: ProjectStatus.HANDOVER_PENDING,
      clientBrief: params.commercialSummary.trim(),
      targetKpis: params.targetKpis.trim(),
      deliverablesScope: params.deliverablesScope.trim(),
      budgetHT: opportunity.amountHT,
      deadline: params.deadline ?? null,
      companyId: opportunity.companyId,
      opportunityId: opportunity.id,
      projectManagerId: assignedManagerId,
    },
  });

  await tx.activity.create({
    data: {
      type: ActivityType.HANDOVER_TRIGGERED,
      subject: `Deal WON — Transmission projet ${createdProject.reference} déclenchée`,
      content: `Opportunité ${opportunity.reference} (${opportunity.company.name}) passée en WON. Projet ${createdProject.reference} créé en attente de validation Delivery.`,
      metadata: {
        previousStage,
        newStage: OpportunityStage.WON,
        projectId: createdProject.id,
        projectReference: createdProject.reference,
        projectManagerId: assignedManagerId,
      },
      occurredAt: now,
      authorId: params.actorId,
      companyId: opportunity.companyId,
      opportunityId: opportunity.id,
      projectId: createdProject.id,
    },
  });

  const recipients: string[] = [];
  if (assignedManagerId) {
    recipients.push(assignedManagerId);
  } else {
    const allPms = await tx.user.findMany({
      where: {
        role: UserRole.DELIVERY,
        department: Department.PROJECT_MANAGEMENT,
        isActive: true,
        isDeleted: false,
      },
      select: { id: true },
    });
    for (const pm of allPms) {
      recipients.push(pm.id);
    }
  }

  for (const recipientId of recipients) {
    await tx.notification.create({
      data: {
        userId: recipientId,
        type: 'PROJECT_HANDOVER',
        title: `Nouveau brief à valider : ${createdProject.reference}`,
        message: `L’opportunité "${opportunity.title}" (${opportunity.company.name}) vient d’être gagnée. Validez le handover pour démarrer la production.`,
        actionUrl: `/delivery/projects/${createdProject.id}`,
      },
    });
  }

  return {
    opportunity: updatedOpportunity,
    project: createdProject,
  };
}

export async function runQuoteRemindersEngine(): Promise<QuoteRemindersJobResult> {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const overdueOpportunities = await prisma.opportunity.findMany({
    where: {
      isDeleted: false,
      stage: {
        in: [
          OpportunityStage.PROSPECTION,
          OpportunityStage.QUALIFICATION,
          OpportunityStage.PROPOSAL_SENT,
          OpportunityStage.NEGOTIATION,
        ],
      },
      nextFollowUpAt: { lte: now },
    },
    include: {
      company: { select: { id: true, name: true } },
      owner: {
        select: {
          id: true,
          email: true,
          firstName: true,
          notifyEmailAlerts: true,
          isActive: true,
          isDeleted: true,
        },
      },
    },
  });

  let notificationsCreated = 0;

  for (const opp of overdueOpportunities) {
    if (!opp.owner.isActive || opp.owner.isDeleted) {
      continue;
    }

    const actionUrl = `/sales/opportunities/${opp.id}`;
    const existingRecent = await prisma.notification.findFirst({
      where: {
        userId: opp.ownerId,
        type: 'QUOTE_FOLLOWUP',
        actionUrl,
        isRead: false,
        createdAt: { gte: oneDayAgo },
      },
      select: { id: true },
    });

    if (existingRecent) {
      continue;
    }

    await prisma.notification.create({
      data: {
        userId: opp.ownerId,
        type: 'QUOTE_FOLLOWUP',
        title: `Relance en retard : ${opp.reference}`,
        message: `L’opportunité "${opp.title}" (${opp.company.name}) a dépassé sa date de relance.`,
        actionUrl,
      },
    });
    notificationsCreated += 1;

    if (opp.owner.notifyEmailAlerts) {
      await emailService.sendAlertEmail({
        to: opp.owner.email,
        subject: `[Bloom CRM] Relance commerciale en retard — ${opp.reference}`,
        text: `Bonjour ${opp.owner.firstName},\n\nL'opportunité ${opp.reference} (${opp.title} - ${opp.company.name}) a dépassé sa date de relance cible.\nMerci de planifier votre relance depuis le pipeline Bloom CRM.`,
      });
    }
  }

  return {
    scannedOverdueCount: overdueOpportunities.length,
    notificationsCreated,
  };
}

export async function runContractRenewalAlertsEngine(): Promise<ContractAlertsJobResult> {
  const now = new Date();

  const eligibleContracts = await prisma.contract.findMany({
    where: {
      renewalStatus: RenewalStatus.ACTIVE,
      alertTriggerDate: { lte: now },
    },
    include: {
      company: { select: { id: true, name: true } },
      owner: {
        select: {
          id: true,
          email: true,
          firstName: true,
          notifyEmailAlerts: true,
        },
      },
    },
  });

  let contractsTriggered = 0;

  for (const contract of eligibleContracts) {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.contract.updateMany({
        where: {
          id: contract.id,
          renewalStatus: RenewalStatus.ACTIVE,
        },
        data: {
          renewalStatus: RenewalStatus.ALERT_TRIGGERED,
        },
      });

      if (updated.count === 0) {
        return;
      }

      await tx.notification.create({
        data: {
          userId: contract.ownerId,
          type: 'CONTRACT_RENEWAL',
          title: `Renouvellement imminent : ${contract.reference}`,
          message: `Le contrat "${contract.title}" (${contract.company.name}) arrive à échéance le ${contract.endDate.toLocaleDateString('fr-FR')}.`,
          actionUrl: '/retention/contracts',
        },
      });

      await tx.activity.create({
        data: {
          type: ActivityType.RENEWAL_ALERT,
          subject: `Alerte renouvellement J-${contract.alertLeadDays} : ${contract.reference}`,
          content: `Le contrat ${contract.reference} (${contract.company.name}) est passé en statut ALERT_TRIGGERED avant son échéance du ${contract.endDate.toLocaleDateString('fr-FR')}.`,
          metadata: {
            contractId: contract.id,
            contractReference: contract.reference,
            endDate: contract.endDate.toISOString(),
            alertLeadDays: contract.alertLeadDays,
          },
          occurredAt: now,
          authorId: contract.ownerId,
          companyId: contract.companyId,
        },
      });

      contractsTriggered += 1;
    });

    if (contract.owner.notifyEmailAlerts) {
      await emailService.sendAlertEmail({
        to: contract.owner.email,
        subject: `[Bloom CRM] Alerte renouvellement J-${contract.alertLeadDays} — ${contract.reference}`,
        text: `Bonjour ${contract.owner.firstName},\n\nLe contrat ${contract.reference} (${contract.company.name}) arrive à échéance le ${contract.endDate.toLocaleDateString('fr-FR')}.\nConsultez le bilan de performance pour préparer la proposition de renouvellement.`,
      });
    }
  }

  return {
    scannedEligibleCount: eligibleContracts.length,
    contractsTriggered,
  };
}

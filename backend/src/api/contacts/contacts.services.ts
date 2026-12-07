import { ActivityType, LeadStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import {
  assignLeadRoundRobin,
  computeLeadScore,
  SalesRepCandidate,
} from '../../services/automation.service';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { contactsRepo } from './contacts.repo';
import {
  CreateContactInput,
  ListContactsQuery,
  QualifyContactInput,
  UpdateContactInput,
} from './contacts.validators';

export const contactsService = {
  async list(query: ListContactsQuery) {
    return contactsRepo.findManyPaginated(query);
  },

  async getById(id: string) {
    const contact = await contactsRepo.findById(id);
    if (!contact) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contact introuvable.');
    }
    return contact;
  },

  async create(input: CreateContactInput, actorId: string) {
    const existingEmail = await contactsRepo.findByEmail(input.email);
    if (existingEmail) {
      throw new AppError(409, 'CONTACT_EMAIL_EXISTS', 'Un contact avec cet email existe déjà.');
    }

    const companyMeta = input.companyId
      ? await contactsRepo.findCompanyMeta(input.companyId)
      : null;
    if (input.companyId && !companyMeta) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise associée introuvable.');
    }

    const campaignMeta = input.campaignId
      ? await contactsRepo.findCampaignMeta(input.campaignId)
      : null;
    if (input.campaignId && !campaignMeta) {
      throw new AppError(404, 'CAMPAIGN_NOT_FOUND', 'Campagne associée introuvable.');
    }

    const leadScore = computeLeadScore({
      isDecisionMaker: input.isDecisionMaker,
      companySize: companyMeta?.size,
      hasPhone: Boolean(input.phone),
      hasActiveCampaign: Boolean(campaignMeta?.isActive),
    });

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.contact.create({
        data: {
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone ?? null,
          jobTitle: input.jobTitle ?? null,
          isDecisionMaker: input.isDecisionMaker,
          leadStatus: input.leadStatus,
          leadScore,
          channel: input.channel ?? campaignMeta?.channel ?? null,
          sourceDetail: input.sourceDetail ?? null,
          qualifiedAt: input.leadStatus === LeadStatus.QUALIFIED ? new Date() : null,
          companyId: input.companyId ?? null,
          campaignId: input.campaignId ?? null,
          assignedToId: input.assignedToId ?? null,
        },
        include: contactsRepo.contactInclude,
      });

      let assignedSalesRep: SalesRepCandidate | null = null;
      if (created.leadStatus === LeadStatus.QUALIFIED && !created.assignedToId) {
        assignedSalesRep = await assignLeadRoundRobin(
          {
            contactId: created.id,
            companyId: created.companyId,
            contactFullName: `${created.firstName} ${created.lastName}`,
            companyName: companyMeta?.name ?? null,
            actorId,
            sourceLabel: input.sourceDetail ?? 'Création manuelle CRM',
          },
          tx
        );
      }

      const refreshed = await tx.contact.findUniqueOrThrow({
        where: { id: created.id },
        include: contactsRepo.contactInclude,
      });

      return { ...refreshed, assignedSalesRep };
    });
  },

  async update(id: string, input: UpdateContactInput, actor: AuthenticatedUser) {
    const existing = await contactsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contact introuvable.');
    }

    if (
      actor.role === UserRole.SALES &&
      existing.assignedToId !== null &&
      existing.assignedToId !== actor.id
    ) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Vous ne pouvez modifier que les contacts qui vous sont attribués ou non attribués.'
      );
    }

    if (input.email && input.email !== existing.email) {
      const duplicate = await contactsRepo.findByEmail(input.email);
      if (duplicate && duplicate.id !== id) {
        throw new AppError(409, 'CONTACT_EMAIL_EXISTS', 'Un contact avec cet email existe déjà.');
      }
    }

    const effectiveCompanyId = input.companyId !== undefined ? input.companyId : existing.companyId;
    const companyMeta = effectiveCompanyId
      ? await contactsRepo.findCompanyMeta(effectiveCompanyId)
      : null;

    const effectiveCampaignId = input.campaignId !== undefined ? input.campaignId : existing.campaignId;
    const campaignMeta = effectiveCampaignId
      ? await contactsRepo.findCampaignMeta(effectiveCampaignId)
      : null;

    const effectiveIsDecisionMaker = input.isDecisionMaker ?? existing.isDecisionMaker;
    const effectivePhone = input.phone !== undefined ? input.phone : existing.phone;

    const leadScore = computeLeadScore({
      isDecisionMaker: effectiveIsDecisionMaker,
      companySize: companyMeta?.size,
      hasPhone: Boolean(effectivePhone),
      hasActiveCampaign: Boolean(campaignMeta?.isActive),
    });

    const nextStatus = input.leadStatus ?? existing.leadStatus;
    const nextAssignee = input.assignedToId !== undefined ? input.assignedToId : existing.assignedToId;

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.contact.update({
        where: { id },
        data: {
          ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
          ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
          ...(input.isDecisionMaker !== undefined ? { isDecisionMaker: input.isDecisionMaker } : {}),
          ...(input.leadStatus !== undefined ? { leadStatus: input.leadStatus } : {}),
          ...(input.channel !== undefined ? { channel: input.channel } : {}),
          ...(input.sourceDetail !== undefined ? { sourceDetail: input.sourceDetail } : {}),
          ...(input.disqualifiedReason !== undefined
            ? { disqualifiedReason: input.disqualifiedReason }
            : {}),
          ...(input.companyId !== undefined ? { companyId: input.companyId } : {}),
          ...(input.campaignId !== undefined ? { campaignId: input.campaignId } : {}),
          ...(input.assignedToId !== undefined ? { assignedToId: input.assignedToId } : {}),
          ...(nextStatus === LeadStatus.QUALIFIED && !existing.qualifiedAt
            ? { qualifiedAt: new Date() }
            : {}),
          leadScore,
        },
        include: contactsRepo.contactInclude,
      });

      if (nextStatus === LeadStatus.QUALIFIED && !nextAssignee) {
        await assignLeadRoundRobin(
          {
            contactId: updated.id,
            companyId: updated.companyId,
            contactFullName: `${updated.firstName} ${updated.lastName}`,
            companyName: companyMeta?.name ?? null,
            actorId: actor.id,
            sourceLabel: updated.sourceDetail ?? 'Mise à jour CRM',
          },
          tx
        );
      }

      return tx.contact.findUniqueOrThrow({
        where: { id },
        include: contactsRepo.contactInclude,
      });
    });
  },

  async qualify(id: string, input: QualifyContactInput, actor: AuthenticatedUser) {
    const existing = await contactsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contact introuvable.');
    }

    const leadScore = computeLeadScore({
      isDecisionMaker: existing.isDecisionMaker,
      companySize: existing.company?.size,
      hasPhone: Boolean(existing.phone),
      hasActiveCampaign: Boolean(existing.campaign?.isActive),
    });

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      if (input.leadStatus === LeadStatus.DISQUALIFIED) {
        const updated = await tx.contact.update({
          where: { id },
          data: {
            leadStatus: LeadStatus.DISQUALIFIED,
            disqualifiedReason: input.disqualifiedReason ?? 'Hors cible Bloom',
            qualifiedAt: null,
            leadScore,
          },
          include: contactsRepo.contactInclude,
        });

        await tx.activity.create({
          data: {
            type: ActivityType.NOTE,
            subject: 'Lead disqualifié',
            content: `Lead ${updated.firstName} ${updated.lastName} disqualifié : ${updated.disqualifiedReason ?? ''}`,
            authorId: actor.id,
            companyId: updated.companyId,
            contactId: updated.id,
          },
        });

        return { contact: updated, assignedSalesRep: null };
      }

      if (input.leadStatus === LeadStatus.QUALIFYING) {
        const updated = await tx.contact.update({
          where: { id },
          data: {
            leadStatus: LeadStatus.QUALIFYING,
            disqualifiedReason: null,
            leadScore,
          },
          include: contactsRepo.contactInclude,
        });
        return { contact: updated, assignedSalesRep: null };
      }

      // Qualification -> QUALIFIED
      const explicitAssigneeId = input.assignedToId ?? existing.assignedToId;
      let assignedSalesRep: SalesRepCandidate | null = null;

      await tx.contact.update({
        where: { id },
        data: {
          leadStatus: LeadStatus.QUALIFIED,
          qualifiedAt: existing.qualifiedAt ?? new Date(),
          disqualifiedReason: null,
          leadScore,
          ...(input.assignedToId ? { assignedToId: input.assignedToId } : {}),
        },
      });

      if (!explicitAssigneeId) {
        assignedSalesRep = await assignLeadRoundRobin(
          {
            contactId: id,
            companyId: existing.companyId,
            contactFullName: `${existing.firstName} ${existing.lastName}`,
            companyName: existing.company?.name ?? null,
            actorId: actor.id,
            sourceLabel: existing.sourceDetail ?? 'Qualification Marketing',
          },
          tx
        );
      } else {
        await tx.notification.create({
          data: {
            userId: explicitAssigneeId,
            type: 'LEAD_ASSIGNED',
            title: 'Lead qualifié attribué',
            message: `Le prospect ${existing.firstName} ${existing.lastName} a été qualifié et vous est attribué.`,
            actionUrl: '/acquisition/leads',
          },
        });

        await tx.activity.create({
          data: {
            type: ActivityType.NOTE,
            subject: 'Lead qualifié et attribué',
            content: `Lead ${existing.firstName} ${existing.lastName} passé en QUALIFIED.`,
            authorId: actor.id,
            companyId: existing.companyId,
            contactId: id,
          },
        });
      }

      const finalContact = await tx.contact.findUniqueOrThrow({
        where: { id },
        include: contactsRepo.contactInclude,
      });

      return { contact: finalContact, assignedSalesRep };
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await contactsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contact introuvable.');
    }
    await contactsRepo.softDelete(id);
  },
};

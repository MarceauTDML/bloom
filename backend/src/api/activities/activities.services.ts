import { Prisma, UserRole } from '@prisma/client';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { activitiesRepo } from './activities.repo';
import { CreateActivityInput, ListActivitiesQuery } from './activities.validators';

export const activitiesService = {
  async list(query: ListActivitiesQuery) {
    return activitiesRepo.findManyPaginated(query);
  },

  async getById(id: string) {
    const activity = await activitiesRepo.findById(id);
    if (!activity) {
      throw new AppError(404, 'ACTIVITY_NOT_FOUND', 'Activité introuvable.');
    }
    return activity;
  },

  async create(input: CreateActivityInput, actorId: string) {
    let resolvedCompanyId: string | undefined = input.companyId;

    if (input.companyId) {
      const company = await activitiesRepo.findCompanyRef(input.companyId);
      if (!company) {
        throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise référencée introuvable.');
      }
    }

    if (input.contactId) {
      const contact = await activitiesRepo.findContactRef(input.contactId);
      if (!contact) {
        throw new AppError(404, 'CONTACT_NOT_FOUND', 'Contact référencé introuvable.');
      }
      if (!resolvedCompanyId && contact.companyId) {
        resolvedCompanyId = contact.companyId;
      }
    }

    if (input.opportunityId) {
      const opportunity = await activitiesRepo.findOpportunityRef(input.opportunityId);
      if (!opportunity) {
        throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité référencée introuvable.');
      }
      if (!resolvedCompanyId) {
        resolvedCompanyId = opportunity.companyId;
      }
    }

    if (input.projectId) {
      const project = await activitiesRepo.findProjectRef(input.projectId);
      if (!project) {
        throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet référencé introuvable.');
      }
      if (!resolvedCompanyId) {
        resolvedCompanyId = project.companyId;
      }
    }

    return activitiesRepo.create({
      type: input.type,
      subject: input.subject,
      content: input.content ?? null,
      occurredAt: input.occurredAt ?? new Date(),
      ...(input.metadata ? { metadata: input.metadata as Prisma.InputJsonValue } : {}),
      author: { connect: { id: actorId } },
      ...(resolvedCompanyId ? { company: { connect: { id: resolvedCompanyId } } } : {}),
      ...(input.contactId ? { contact: { connect: { id: input.contactId } } } : {}),
      ...(input.opportunityId ? { opportunity: { connect: { id: input.opportunityId } } } : {}),
      ...(input.projectId ? { project: { connect: { id: input.projectId } } } : {}),
    });
  },

  async remove(id: string, actor: AuthenticatedUser): Promise<void> {
    const existing = await activitiesRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'ACTIVITY_NOT_FOUND', 'Activité introuvable.');
    }

    if (actor.role !== UserRole.ADMIN && existing.authorId !== actor.id) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Seul un administrateur ou l’auteur de cette activité peut la supprimer.'
      );
    }

    await activitiesRepo.deleteById(id);
  },
};

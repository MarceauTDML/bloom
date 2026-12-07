import { ActivityType, Prisma, ProjectStatus, ServicePole, UserRole } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { generateNextEntityReference } from '../../services/automation.service';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { projectsRepo } from './projects.repo';
import {
  CreateProjectInput,
  ListProjectsQuery,
  UpdateProjectInput,
  UpdateProjectMetricsInput,
  ValidateHandoverInput,
} from './projects.validators';

export const projectsService = {
  async list(query: ListProjectsQuery, actor: AuthenticatedUser) {
    const restrictMarketingPole = actor.role === UserRole.MARKETING;
    const [{ items, total }, statusCounts] = await Promise.all([
      projectsRepo.findManyPaginated(query, restrictMarketingPole),
      projectsRepo.countByStatus(restrictMarketingPole),
    ]);
    return { items, total, statusCounts };
  },

  async getById(id: string, actor: AuthenticatedUser) {
    const project = await projectsRepo.findById(id);
    if (!project) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet introuvable.');
    }

    if (actor.role === UserRole.MARKETING && project.pole !== ServicePole.MARKETING_DIGITAL) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Le pôle Marketing ne peut consulter que les projets MARKETING_DIGITAL.'
      );
    }

    return project;
  },

  async create(input: CreateProjectInput, actorId: string) {
    const company = await projectsRepo.findCompanyRef(input.companyId);
    if (!company) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise associée introuvable.');
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const reference = await generateNextEntityReference(tx, 'PRJ');
      return tx.project.create({
        data: {
          reference,
          name: input.name,
          pole: input.pole,
          status: input.status,
          clientBrief: input.clientBrief,
          targetKpis: input.targetKpis ?? null,
          deliverablesScope: input.deliverablesScope ?? null,
          budgetHT: new Prisma.Decimal(input.budgetHT.toFixed(2)),
          startDate: input.startDate ?? null,
          deadline: input.deadline ?? null,
          companyId: input.companyId,
          projectManagerId: input.projectManagerId ?? actorId,
        },
        include: projectsRepo.projectInclude,
      });
    });
  },

  async update(id: string, input: UpdateProjectInput) {
    const existing = await projectsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet introuvable.');
    }

    return prisma.project.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.pole !== undefined ? { pole: input.pole } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.clientBrief !== undefined ? { clientBrief: input.clientBrief } : {}),
        ...(input.targetKpis !== undefined ? { targetKpis: input.targetKpis } : {}),
        ...(input.deliverablesScope !== undefined
          ? { deliverablesScope: input.deliverablesScope }
          : {}),
        ...(input.budgetHT !== undefined
          ? { budgetHT: new Prisma.Decimal(input.budgetHT.toFixed(2)) }
          : {}),
        ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
        ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
        ...(input.completedAt !== undefined
          ? { completedAt: input.completedAt }
          : input.status === ProjectStatus.COMPLETED && !existing.completedAt
            ? { completedAt: new Date() }
            : {}),
        ...(input.projectManagerId !== undefined
          ? { projectManagerId: input.projectManagerId }
          : {}),
      },
      include: projectsRepo.projectInclude,
    });
  },

  async validateHandover(id: string, input: ValidateHandoverInput, actor: AuthenticatedUser) {
    const existing = await projectsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet introuvable.');
    }

    if (existing.status !== ProjectStatus.HANDOVER_PENDING) {
      throw new AppError(
        400,
        'INVALID_PROJECT_STATUS',
        `Ce projet est déjà en statut ${existing.status} et n'attend pas de validation handover.`
      );
    }

    const now = new Date();
    const projectManagerId = input.projectManagerId ?? existing.projectManagerId ?? actor.id;

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.project.update({
        where: { id },
        data: {
          status: ProjectStatus.IN_PROGRESS,
          handoverValidatedAt: now,
          startDate: input.startDate ?? existing.startDate ?? now,
          deadline: input.deadline ?? existing.deadline,
          projectManagerId,
        },
        include: projectsRepo.projectInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.STAGE_CHANGE,
          subject: `Brief validé par Delivery — Projet ${existing.reference} démarré`,
          content:
            input.comment ??
            `${actor.firstName} ${actor.lastName} a validé le dossier de transmission et démarré la production.`,
          metadata: {
            previousStatus: ProjectStatus.HANDOVER_PENDING,
            newStatus: ProjectStatus.IN_PROGRESS,
            handoverValidatedAt: now.toISOString(),
            projectManagerId,
          },
          occurredAt: now,
          authorId: actor.id,
          companyId: existing.companyId,
          opportunityId: existing.opportunityId,
          projectId: existing.id,
        },
      });

      if (existing.opportunity?.ownerId) {
        await tx.notification.create({
          data: {
            userId: existing.opportunity.ownerId,
            type: 'PROJECT_HANDOVER_VALIDATED',
            title: `Handover validé : ${existing.reference}`,
            message: `Le brief du projet "${existing.name}" (${existing.company.name}) a été accepté par l'équipe Delivery.`,
            actionUrl: `/delivery/projects/${existing.id}`,
          },
        });
      }

      return updated;
    });
  },

  async updateMetrics(id: string, input: UpdateProjectMetricsInput, actorId: string) {
    const existing = await projectsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet introuvable.');
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const updated = await tx.project.update({
        where: { id },
        data: {
          performanceMetrics: input.performanceMetrics as Prisma.InputJsonValue,
          ...(input.performanceSummary !== undefined
            ? { performanceSummary: input.performanceSummary }
            : {}),
        },
        include: projectsRepo.projectInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.NOTE,
          subject: `KPIs de performance mis à jour — ${existing.reference}`,
          content:
            input.performanceSummary ??
            `Nouvelles métriques enregistrées : ${JSON.stringify(input.performanceMetrics)}`,
          metadata: {
            performanceMetrics: input.performanceMetrics as Prisma.InputJsonValue,
          },
          authorId: actorId,
          companyId: existing.companyId,
          projectId: existing.id,
        },
      });

      return updated;
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await projectsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet introuvable.');
    }
    await projectsRepo.softDelete(id);
  },
};

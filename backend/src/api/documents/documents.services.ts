import { ActivityType, Prisma, UserRole } from '@prisma/client';
import path from 'node:path';
import { prisma } from '../../config/prisma.config';
import { storageService } from '../../services/storage.service';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { documentsRepo } from './documents.repo';
import { ListDocumentsQuery, UploadDocumentBody } from './documents.validators';

export const documentsService = {
  async list(query: ListDocumentsQuery) {
    return documentsRepo.findManyPaginated(query);
  },

  async upload(
    file: Express.Multer.File | undefined,
    body: UploadDocumentBody,
    actorId: string
  ) {
    if (!file) {
      throw new AppError(400, 'FILE_REQUIRED', 'Un fichier est obligatoire (champ "file").');
    }

    let storageKey = file.filename;
    if (!storageKey && file.buffer) {
      const saved = await storageService.saveBuffer(
        file.buffer,
        path.extname(file.originalname) || '.bin',
        'ged'
      );
      storageKey = saved.storageKey;
    }

    let resolvedCompanyId = body.companyId;
    if (!resolvedCompanyId && body.opportunityId) {
      const opp = await prisma.opportunity.findFirst({
        where: { id: body.opportunityId, isDeleted: false },
        select: { companyId: true },
      });
      if (!opp) {
        throw new AppError(404, 'OPPORTUNITY_NOT_FOUND', 'Opportunité associée introuvable.');
      }
      resolvedCompanyId = opp.companyId;
    }
    if (!resolvedCompanyId && body.projectId) {
      const project = await prisma.project.findFirst({
        where: { id: body.projectId, isDeleted: false },
        select: { companyId: true },
      });
      if (!project) {
        throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projet associé introuvable.');
      }
      resolvedCompanyId = project.companyId;
    }

    return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const created = await tx.document.create({
        data: {
          fileName: file.originalname,
          mimeType: file.mimetype,
          fileSize: file.size,
          storageKey,
          category: body.category,
          uploadedById: actorId,
          companyId: resolvedCompanyId ?? null,
          opportunityId: body.opportunityId ?? null,
          projectId: body.projectId ?? null,
        },
        include: documentsRepo.documentInclude,
      });

      await tx.activity.create({
        data: {
          type: ActivityType.DOCUMENT_UPLOAD,
          subject: `Document ajouté : ${file.originalname} (${body.category})`,
          content: `Fichier ${file.originalname} (${Math.ceil(file.size / 1024)} Ko) déposé dans la GED.`,
          authorId: actorId,
          companyId: resolvedCompanyId ?? null,
          opportunityId: body.opportunityId ?? null,
          projectId: body.projectId ?? null,
        },
      });

      return created;
    });
  },

  async getDownloadInfo(id: string) {
    const doc = await documentsRepo.findById(id);
    if (!doc) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document introuvable.');
    }
    const filePath = await storageService.getFilePath(doc.storageKey);
    return {
      filePath,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
    };
  },

  async remove(id: string, actor: AuthenticatedUser): Promise<void> {
    const doc = await documentsRepo.findById(id);
    if (!doc) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document introuvable.');
    }

    if (actor.role !== UserRole.ADMIN && doc.uploadedById !== actor.id) {
      throw new AppError(
        403,
        'FORBIDDEN',
        'Seul un administrateur ou l’auteur du dépôt peut supprimer ce document.'
      );
    }

    await documentsRepo.deleteById(id);
    await storageService.deleteFile(doc.storageKey);
  },
};

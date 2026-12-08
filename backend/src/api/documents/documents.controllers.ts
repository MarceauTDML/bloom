import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
} from '../../utils/response.util';
import { documentsService } from './documents.services';
import {
  DocumentIdParam,
  ListDocumentsQuery,
  UploadDocumentBody,
} from './documents.validators';

export const documentsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListDocumentsQuery;
      const { items, total } = await documentsService.list(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async upload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as UploadDocumentBody;
      const created = await documentsService.upload(req.file, body, req.user.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async download(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as DocumentIdParam;
      const { filePath, fileName, mimeType } = await documentsService.getDownloadInfo(id);
      res.setHeader('Content-Type', mimeType);
      res.download(filePath, fileName);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as DocumentIdParam;
      await documentsService.remove(id, req.user);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../types/api.types';
import {
  buildPaginationMeta,
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from '../../utils/response.util';
import { contractsService } from './contracts.services';
import {
  ContractIdParam,
  CreateContractInput,
  ListContractsQuery,
  RenewProposalInput,
  UpdateContractInput,
} from './contracts.validators';

export const contractsController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListContractsQuery;
      const { items, total } = await contractsService.list(query);
      sendPaginated(res, items, buildPaginationMeta(query.page, query.limit, total));
    } catch (error: unknown) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ContractIdParam;
      const contract = await contractsService.getById(id);
      sendSuccess(res, contract);
    } catch (error: unknown) {
      next(error);
    }
  },

  async getRecapPdf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ContractIdParam;
      const { reference, buffer } = await contractsService.generateRecapPdfBuffer(id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${reference}-bilan.pdf"`);
      res.status(200).send(buffer);
    } catch (error: unknown) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const body = req.body as CreateContractInput;
      const created = await contractsService.create(body, req.user.id);
      sendCreated(res, created);
    } catch (error: unknown) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ContractIdParam;
      const body = req.body as UpdateContractInput;
      const updated = await contractsService.update(id, body);
      sendSuccess(res, updated);
    } catch (error: unknown) {
      next(error);
    }
  },

  async renewProposal(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentification requise.');
      }
      const { id } = req.params as unknown as ContractIdParam;
      const body = req.body as RenewProposalInput;
      const result = await contractsService.createRenewalProposal(id, body, req.user.id);
      sendSuccess(res, result);
    } catch (error: unknown) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as unknown as ContractIdParam;
      await contractsService.remove(id);
      sendNoContent(res);
    } catch (error: unknown) {
      next(error);
    }
  },
};

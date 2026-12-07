import { Prisma, UserRole } from '@prisma/client';
import { AppError } from '../../types/api.types';
import { AuthenticatedUser } from '../../types/auth.types';
import { companiesRepo } from './companies.repo';
import {
  CreateCompanyInput,
  ListCompaniesQuery,
  UpdateCompanyInput,
} from './companies.validators';

const MARKETING_ALLOWED_FIELDS = new Set<keyof UpdateCompanyInput>([
  'website',
  'notes',
  'sector',
  'size',
  'city',
  'postalCode',
  'country',
  'isInternational',
]);

export const companiesService = {
  async list(query: ListCompaniesQuery) {
    return companiesRepo.findManyPaginated(query);
  },

  async getById360(id: string) {
    const company = await companiesRepo.findById360(id);
    if (!company) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise introuvable.');
    }

    const aggregates = companiesRepo.compute360Aggregates(
      company.opportunities,
      company.contracts
    );

    return {
      ...company,
      aggregates,
    };
  },

  async create(input: CreateCompanyInput, actorId: string) {
    if (input.siret) {
      const existingSiret = await companiesRepo.findBySiret(input.siret);
      if (existingSiret) {
        throw new AppError(409, 'SIRET_ALREADY_EXISTS', 'Une entreprise avec ce SIRET existe déjà.');
      }
    }

    return companiesRepo.create({
      name: input.name,
      siret: input.siret ?? null,
      sector: input.sector,
      size: input.size,
      website: input.website && input.website.length > 0 ? input.website : null,
      phone: input.phone ?? null,
      address: input.address ?? null,
      city: input.city ?? null,
      postalCode: input.postalCode ?? null,
      country: input.country,
      isInternational: input.isInternational,
      isClient: input.isClient,
      annualRevenue:
        input.annualRevenue !== undefined && input.annualRevenue !== null
          ? new Prisma.Decimal(input.annualRevenue.toFixed(2))
          : null,
      notes: input.notes ?? null,
      owner: { connect: { id: input.ownerId ?? actorId } },
    });
  },

  async update(id: string, input: UpdateCompanyInput, actor: AuthenticatedUser) {
    const existing = await companiesRepo.findByIdSimple(id);
    if (!existing) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise introuvable.');
    }

    if (actor.role === UserRole.MARKETING) {
      const forbiddenKeys = Object.entries(input)
        .filter(([key, val]) => val !== undefined && !MARKETING_ALLOWED_FIELDS.has(key as keyof UpdateCompanyInput))
        .map(([key]) => key);

      if (forbiddenKeys.length > 0) {
        throw new AppError(
          403,
          'FORBIDDEN',
          `Le profil MARKETING ne peut modifier que les champs marketing/descriptifs (champs refusés : ${forbiddenKeys.join(', ')}).`
        );
      }
    }

    if (input.siret && input.siret !== existing.siret) {
      const duplicateSiret = await companiesRepo.findBySiret(input.siret);
      if (duplicateSiret && duplicateSiret.id !== id) {
        throw new AppError(409, 'SIRET_ALREADY_EXISTS', 'Une entreprise avec ce SIRET existe déjà.');
      }
    }

    return companiesRepo.update(id, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.siret !== undefined ? { siret: input.siret } : {}),
      ...(input.sector !== undefined ? { sector: input.sector } : {}),
      ...(input.size !== undefined ? { size: input.size } : {}),
      ...(input.website !== undefined
        ? { website: input.website && input.website.length > 0 ? input.website : null }
        : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.postalCode !== undefined ? { postalCode: input.postalCode } : {}),
      ...(input.country !== undefined ? { country: input.country } : {}),
      ...(input.isInternational !== undefined ? { isInternational: input.isInternational } : {}),
      ...(input.isClient !== undefined ? { isClient: input.isClient } : {}),
      ...(input.annualRevenue !== undefined
        ? {
            annualRevenue:
              input.annualRevenue === null
                ? null
                : new Prisma.Decimal(input.annualRevenue.toFixed(2)),
          }
        : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      ...(input.ownerId !== undefined
        ? input.ownerId === null
          ? { owner: { disconnect: true } }
          : { owner: { connect: { id: input.ownerId } } }
        : {}),
    });
  },

  async remove(id: string): Promise<void> {
    const existing = await companiesRepo.findByIdSimple(id);
    if (!existing) {
      throw new AppError(404, 'COMPANY_NOT_FOUND', 'Entreprise introuvable.');
    }
    await companiesRepo.softDelete(id);
  },
};

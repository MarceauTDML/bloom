import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.config';
import { ListDocumentsQuery } from './documents.validators';

const documentInclude = {
  uploadedBy: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  },
  company: {
    select: { id: true, name: true },
  },
  opportunity: {
    select: { id: true, reference: true, title: true },
  },
  project: {
    select: { id: true, reference: true, name: true },
  },
} satisfies Prisma.DocumentInclude;

export const documentsRepo = {
  async findManyPaginated(query: ListDocumentsQuery) {
    const where: Prisma.DocumentWhereInput = {
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.opportunityId ? { opportunityId: query.opportunityId } : {}),
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.category ? { category: query.category } : {}),
    };

    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.document.findMany({
        where,
        include: documentInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.document.count({ where }),
    ]);

    return { items, total };
  },

  async findById(id: string) {
    return prisma.document.findUnique({
      where: { id },
      include: documentInclude,
    });
  },

  async deleteById(id: string): Promise<void> {
    await prisma.document.delete({ where: { id } });
  },

  documentInclude,
};

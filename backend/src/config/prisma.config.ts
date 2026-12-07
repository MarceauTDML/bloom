import { PrismaClient } from '@prisma/client';
import { env } from './env.config';
import { logger } from './logger.config';

const globalForPrisma = globalThis as unknown as {
  bloomPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    log: [
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'warn' },
    ],
  });

  client.$on('error', (event) => {
    logger.error({ target: event.target, message: event.message }, 'Erreur PrismaClient');
  });

  client.$on('warn', (event) => {
    logger.warn({ target: event.target, message: event.message }, 'Avertissement PrismaClient');
  });

  return client;
}

export const prisma: PrismaClient = globalForPrisma.bloomPrisma ?? createPrismaClient();

if (env.NODE_ENV !== 'production') {
  globalForPrisma.bloomPrisma = prisma;
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
  logger.info('Connexion Prisma fermée proprement.');
}

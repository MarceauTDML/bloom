import http from 'node:http';
import { createApp } from './app';
import { env } from './config/env.config';
import { logger } from './config/logger.config';
import { disconnectPrisma, prisma } from './config/prisma.config';
import { ensureLocalStorageDir } from './config/storage.config';
import { startContractAlertsJob, stopContractAlertsJob } from './jobs/contract-alerts.job';
import { startQuoteRemindersJob, stopQuoteRemindersJob } from './jobs/quote-reminders.job';

async function bootstrap(): Promise<void> {
  await ensureLocalStorageDir();
  await prisma.$connect();
  logger.info('Connexion PostgreSQL établie via Prisma.');

  const app = createApp();
  if (env.ENABLE_CRON_JOBS) {
    try {
      startQuoteRemindersJob();
      startContractAlertsJob();
    } catch (cronError: unknown) {
      logger.error(
        { err: cronError },
        'Impossible de démarrer les cron jobs (le serveur HTTP reste actif)'
      );
    }
  }

  const listenPort = process.env.PORT || env.PORT || 3000;
  const server: http.Server = app.listen(listenPort, () => {
    logger.info(
      {
        port: listenPort,
        env: env.NODE_ENV,
        cronEnabled: env.ENABLE_CRON_JOBS,
      },
      `Serveur Bloom CRM démarré (écoute sur ${String(listenPort)})`
    );
  });

  let isShuttingDown = false;

  const shutdown = async (signal: string, exitCode = 0): Promise<void> => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    logger.info({ signal }, 'Arrêt gracieux du serveur Bloom CRM...');
    stopQuoteRemindersJob();
    stopContractAlertsJob();

    server.close(async (closeError?: Error) => {
      if (closeError) {
        logger.error({ err: closeError }, 'Erreur lors de la fermeture du serveur HTTP');
      }
      await disconnectPrisma();
      process.exit(closeError ? 1 : exitCode);
    });
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT', 0);
  });

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM', 0);
  });

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error({ err: reason }, 'Promesse rejetée non gérée (unhandledRejection)');
    void shutdown('unhandledRejection', 1);
  });

  process.on('uncaughtException', (error: Error) => {
    logger.fatal({ err: error }, 'Exception non interceptée (uncaughtException)');
    void shutdown('uncaughtException', 1);
  });
}

bootstrap().catch(async (error: unknown) => {
  logger.fatal({ err: error }, 'Échec critique au démarrage du serveur Bloom CRM');
  await disconnectPrisma();
  process.exit(1);
});

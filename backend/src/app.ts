import cors from 'cors';
import express, { Application, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.config';
import { logger } from './config/logger.config';
import { prisma } from './config/prisma.config';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware';
import { apiRateLimiter } from './middlewares/rateLimiter.middleware';
import { AppError } from './types/api.types';
import { sendSuccess } from './utils/response.util';
import activitiesRoutes from './api/activities/activities.routes';
import adminRoutes from './api/admin/admin.routes';
import assistantRoutes from './api/assistant/assistant.routes';
import authRoutes from './api/auth/auth.routes';
import campaignsRoutes from './api/campaigns/campaigns.routes';
import companiesRoutes from './api/companies/companies.routes';
import contactsRoutes from './api/contacts/contacts.routes';
import contractsRoutes from './api/contracts/contracts.routes';
import dashboardRoutes from './api/dashboard/dashboard.routes';
import documentsRoutes from './api/documents/documents.routes';
import inboundRoutes from './api/inbound/inbound.routes';
import notificationsRoutes from './api/notifications/notifications.routes';
import opportunitiesRoutes from './api/opportunities/opportunities.routes';
import projectsRoutes from './api/projects/projects.routes';
import quotesRoutes from './api/quotes/quotes.routes';
import socialRoutes from './api/social/social.routes';
import ticketsRoutes from './api/tickets/tickets.routes';
import usersRoutes from './api/users/users.routes';

export function createApp(): Application {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(
      morgan('combined', {
        stream: {
          write: (message: string) => {
            logger.info({ http: message.trim() }, 'HTTP Request');
          },
        },
      })
    );
  }

  app.use('/api/v1', apiRateLimiter);

  app.get('/api/v1/health', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      sendSuccess(res, {
        status: 'ok',
        service: 'bloom-crm-backend',
        environment: env.NODE_ENV,
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      logger.error({ err: error }, 'Échec du healthcheck base de données');
      next(
        new AppError(
          503,
          'DATABASE_UNAVAILABLE',
          'La base de données PostgreSQL est actuellement indisponible.'
        )
      );
    }
  });

  // Routes Étape 2 : Socle Auth, RBAC & Inbound
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/activities', activitiesRoutes);
  app.use('/api/v1/inbound', inboundRoutes);

  // Routes Étape 3 : Modules Métier & Automatisations Bloom
  app.use('/api/v1/campaigns', campaignsRoutes);
  app.use('/api/v1/companies', companiesRoutes);
  app.use('/api/v1/contacts', contactsRoutes);
  app.use('/api/v1/opportunities', opportunitiesRoutes);
  app.use('/api/v1/quotes', quotesRoutes);
  app.use('/api/v1/projects', projectsRoutes);
  app.use('/api/v1/tickets', ticketsRoutes);
  app.use('/api/v1/contracts', contractsRoutes);
  app.use('/api/v1/documents', documentsRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/social', socialRoutes);
  app.use('/api/v1/assistant', assistantRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}

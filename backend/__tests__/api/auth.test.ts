import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma.config';

const app = createApp();

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  error?: {
    code: string;
    message: string;
  };
}

interface LoginPayload {
  user: {
    id: string;
    email: string;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
}

interface InboundLeadPayload {
  deduplicated: boolean;
  leadScore: number;
  assignedSalesRep: {
    id: string;
    email: string;
  } | null;
  company: {
    id: string;
    name: string;
  };
  contact: {
    id: string;
    email: string;
    leadStatus: string;
    leadScore: number;
    assignedToId: string | null;
  };
}

interface CsvImportPayload {
  totalRows: number;
  imported: number;
  updated: number;
  skippedDuplicates: number;
  errors: { row: number; reason: string }[];
  createdContactIds: string[];
}

describe('Étape 2 — Auth, RBAC, Notifications, Activities & Inbound', () => {
  const createdContactEmails: string[] = [];
  const createdCompanyNames: string[] = [];
  const createdActivityIds: string[] = [];

  afterAll(async () => {
    if (createdActivityIds.length > 0) {
      await prisma.activity.deleteMany({
        where: { id: { in: createdActivityIds } },
      });
    }

    if (createdContactEmails.length > 0) {
      const contacts = await prisma.contact.findMany({
        where: { email: { in: createdContactEmails } },
        select: { id: true },
      });
      const contactIds = contacts.map((c) => c.id);
      if (contactIds.length > 0) {
        await prisma.activity.deleteMany({
          where: { contactId: { in: contactIds } },
        });
        await prisma.contact.deleteMany({
          where: { id: { in: contactIds } },
        });
      }
    }

    if (createdCompanyNames.length > 0) {
      await prisma.company.deleteMany({
        where: { name: { in: createdCompanyNames } },
      });
    }

    await prisma.notification.deleteMany({
      where: {
        message: { contains: 'TestInboundCorp' },
      },
    });
    await prisma.notification.deleteMany({
      where: {
        message: { contains: 'CsvTestCorp' },
      },
    });

    await prisma.$disconnect();
  });

  it('refuse le login avec un mauvais mot de passe (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user01@bloom-demo.example', password: 'WrongPassword!' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('authentifie un utilisateur seedé, retourne /me et effectue une rotation de refresh token avec détection de réutilisation', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user01@bloom-demo.example', password: 'Bloom2026!' });

    expect(loginRes.status).toBe(200);
    const loginBody = loginRes.body as ApiEnvelope<LoginPayload>;
    expect(loginBody.success).toBe(true);
    expect(loginBody.data.user.email).toBe('user01@bloom-demo.example');
    expect(loginBody.data.user.role).toBe('ADMIN');
    expect(loginBody.data.accessToken).toBeTruthy();
    expect(loginBody.data.refreshToken).toBeTruthy();

    // /me sans token -> 401
    const unauthMe = await request(app).get('/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);

    // /me avec accessToken -> 200
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginBody.data.accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('user01@bloom-demo.example');
    expect(meRes.body.data.passwordHash).toBeUndefined();

    // Rotation du refreshToken -> 200 avec nouveau token
    const firstRefreshToken = loginBody.data.refreshToken;
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefreshToken });

    expect(refreshRes.status).toBe(200);
    const refreshBody = refreshRes.body as ApiEnvelope<LoginPayload>;
    expect(refreshBody.data.refreshToken).not.toBe(firstRefreshToken);

    // Réutilisation de l'ancien refreshToken -> 401 REFRESH_TOKEN_REUSED
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: firstRefreshToken });

    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.error.code).toBe('REFRESH_TOKEN_REUSED');
  });

  it('applique la matrice RBAC sur /api/v1/users (SALES -> 403, ADMIN -> 200)', async () => {
    const salesLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user02@bloom-demo.example', password: 'Bloom2026!' });
    const salesToken = (salesLogin.body as ApiEnvelope<LoginPayload>).data.accessToken;

    const forbiddenRes = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error.code).toBe('FORBIDDEN');

    // L'annuaire léger est accessible à tout profil authentifié
    const directoryRes = await request(app)
      .get('/api/v1/users/directory')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(directoryRes.status).toBe(200);
    expect(Array.isArray(directoryRes.body.data)).toBe(true);

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user01@bloom-demo.example', password: 'Bloom2026!' });
    const adminToken = (adminLogin.body as ApiEnvelope<LoginPayload>).data.accessToken;

    const adminUsersRes = await request(app)
      .get('/api/v1/users?limit=50')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminUsersRes.status).toBe(200);
    expect(adminUsersRes.body.meta.total).toBe(10);
  });

  it('retourne les notifications de l’utilisateur connecté et son compteur non lu', async () => {
    const salesLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user02@bloom-demo.example', password: 'Bloom2026!' });
    const salesToken = (salesLogin.body as ApiEnvelope<LoginPayload>).data.accessToken;

    const listRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);

    const unreadRes = await request(app)
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${salesToken}`);
    expect(unreadRes.status).toBe(200);
    expect(typeof unreadRes.body.data.unreadCount).toBe('number');
  });

  it('permet de créer et consulter une activité liée à une entreprise', async () => {
    const salesLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user02@bloom-demo.example', password: 'Bloom2026!' });
    const salesToken = (salesLogin.body as ApiEnvelope<LoginPayload>).data.accessToken;

    const someCompany = await prisma.company.findFirst({
      where: { isDeleted: false },
      select: { id: true },
    });
    expect(someCompany).not.toBeNull();

    const createActRes = await request(app)
      .post('/api/v1/activities')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        type: 'CALL',
        subject: 'Appel de test intégration Étape 2',
        content: 'Validation du module activities.',
        companyId: someCompany?.id,
      });

    expect(createActRes.status).toBe(201);
    const createdId = createActRes.body.data.id as string;
    createdActivityIds.push(createdId);

    const listActRes = await request(app)
      .get(`/api/v1/activities?companyId=${someCompany?.id}`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(listActRes.status).toBe(200);
    expect(listActRes.body.data.some((a: { id: string }) => a.id === createdId)).toBe(true);
  });

  it('capture un lead public avec scoring, round-robin, notification et dédoublonnage', async () => {
    const uniqueSuffix = Date.now();
    const email = `lead.test.${uniqueSuffix}@testinboundcorp.fr`;
    const companyName = `TestInboundCorp-${uniqueSuffix}`;
    createdContactEmails.push(email);
    createdCompanyNames.push(companyName);

    const firstRes = await request(app)
      .post('/api/v1/inbound/leads')
      .send({
        firstName: 'Jean',
        lastName: 'Testeur',
        email,
        phone: '+33 6 11 22 33 44',
        jobTitle: 'Directeur Marketing',
        isDecisionMaker: true,
        companyName,
        sector: 'COMMERCE_ECOMMERCE',
        size: 'ETI',
        channel: 'INBOUND_WEB_FORM',
        sourceDetail: 'Formulaire devis test',
        requestQuote: true,
      });

    expect(firstRes.status).toBe(201);
    const firstBody = firstRes.body as ApiEnvelope<InboundLeadPayload>;
    expect(firstBody.data.deduplicated).toBe(false);
    expect(firstBody.data.leadScore).toBe(100);
    expect(firstBody.data.contact.leadStatus).toBe('QUALIFIED');
    expect(firstBody.data.assignedSalesRep).not.toBeNull();

    // Second appel avec le même email -> dédoublonnage (200)
    const secondRes = await request(app)
      .post('/api/v1/inbound/leads')
      .send({
        firstName: 'Jean',
        lastName: 'Testeur',
        email,
        companyName,
        sourceDetail: 'Relance formulaire test',
        requestQuote: true,
      });

    expect(secondRes.status).toBe(200);
    const secondBody = secondRes.body as ApiEnvelope<InboundLeadPayload>;
    expect(secondBody.data.deduplicated).toBe(true);
    expect(secondBody.data.contact.id).toBe(firstBody.data.contact.id);
  });

  it('importe un fichier CSV de leads avec dédoublonnage intra-fichier et attribution round-robin', async () => {
    const marketingLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user04@bloom-demo.example', password: 'Bloom2026!' });
    const marketingToken = (marketingLogin.body as ApiEnvelope<LoginPayload>).data.accessToken;

    const uniqueSuffix = Date.now();
    const email1 = `csv.lead1.${uniqueSuffix}@csvtestcorp.fr`;
    const email2 = `csv.lead2.${uniqueSuffix}@csvtestcorp.fr`;
    const company1 = `CsvTestCorpA-${uniqueSuffix}`;
    const company2 = `CsvTestCorpB-${uniqueSuffix}`;

    createdContactEmails.push(email1, email2);
    createdCompanyNames.push(company1, company2);

    const csvContent = [
      'firstName;lastName;email;phone;isDecisionMaker;companyName;sector;size;channel',
      `Marie;Dupont;${email1};+33610203040;true;${company1};COMMERCE_ECOMMERCE;ETI;LINKEDIN_ADS`,
      `Marie;Dupont;${email1};+33610203040;true;${company1};COMMERCE_ECOMMERCE;ETI;LINKEDIN_ADS`,
      `Paul;Martin;${email2};;false;${company2};INDUSTRIE;PME;EMAIL_CAMPAIGN`,
    ].join('\n');

    const importRes = await request(app)
      .post('/api/v1/inbound/import?duplicateStrategy=skip&autoQualify=true')
      .set('Authorization', `Bearer ${marketingToken}`)
      .attach('file', Buffer.from(csvContent, 'utf8'), 'leads.csv');

    expect(importRes.status).toBe(200);
    const report = (importRes.body as ApiEnvelope<CsvImportPayload>).data;
    expect(report.totalRows).toBe(3);
    expect(report.imported).toBe(2);
    expect(report.skippedDuplicates).toBe(1);
    expect(report.errors.length).toBe(0);
    expect(report.createdContactIds.length).toBe(2);
  });
});

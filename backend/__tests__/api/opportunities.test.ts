import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma.config';
import { storageService } from '../../src/services/storage.service';

const app = createApp();

interface LoginData {
  accessToken: string;
}

describe('Étape 3 — Pipeline Devis, Relances & Transition Transactionnelle WON -> Project', () => {
  let salesToken = '';
  let deliveryToken = '';
  let adminToken = '';

  let testCompanyId = '';
  let testOpportunityId = '';
  let testQuoteId = '';
  let testProjectId = '';
  const storageKeysToClean: string[] = [];

  beforeAll(async () => {
    const [salesLogin, deliveryLogin, adminLogin] = await Promise.all([
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'user02@bloom-demo.example', password: 'Bloom2026!' }),
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'user05@bloom-demo.example', password: 'Bloom2026!' }),
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'user01@bloom-demo.example', password: 'Bloom2026!' }),
    ]);

    salesToken = (salesLogin.body.data as LoginData).accessToken;
    deliveryToken = (deliveryLogin.body.data as LoginData).accessToken;
    adminToken = (adminLogin.body.data as LoginData).accessToken;
  });

  afterAll(async () => {
    if (testProjectId) {
      await prisma.notification.deleteMany({
        where: { actionUrl: `/delivery/projects/${testProjectId}` },
      });
      await prisma.activity.deleteMany({ where: { projectId: testProjectId } });
      await prisma.project.deleteMany({ where: { id: testProjectId } });
    }
    if (testOpportunityId) {
      await prisma.notification.deleteMany({
        where: { actionUrl: `/sales/opportunities/${testOpportunityId}` },
      });
      await prisma.activity.deleteMany({ where: { opportunityId: testOpportunityId } });
      await prisma.quote.deleteMany({ where: { opportunityId: testOpportunityId } });
      await prisma.document.deleteMany({ where: { opportunityId: testOpportunityId } });
      await prisma.opportunity.deleteMany({ where: { id: testOpportunityId } });
    }
    if (testCompanyId) {
      await prisma.activity.deleteMany({ where: { companyId: testCompanyId } });
      await prisma.company.deleteMany({ where: { id: testCompanyId } });
    }
    for (const key of storageKeysToClean) {
      await storageService.deleteFile(key);
    }
    await prisma.$disconnect();
  });

  it('crée une entreprise prospect, une opportunité, un devis, envoie le devis (PDF + J+7), bloque WON sans brief puis exécute WON -> Project HANDOVER_PENDING et validation Delivery', async () => {
    // 1. Créer une entreprise prospect (isClient: false)
    const companyRes = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        name: `HandoverTestCorp-${Date.now()}`,
        sector: 'COMMERCE_ECOMMERCE',
        size: 'ETI',
        isClient: false,
      });
    expect(companyRes.status).toBe(201);
    testCompanyId = companyRes.body.data.id as string;

    // 2. Créer une opportunité en QUALIFICATION
    const oppRes = await request(app)
      .post('/api/v1/opportunities')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        title: 'Refonte E-commerce & SEO',
        pole: 'DEV_WEB_UX',
        amountHT: 45000,
        stage: 'QUALIFICATION',
        companyId: testCompanyId,
      });
    expect(oppRes.status).toBe(201);
    testOpportunityId = oppRes.body.data.id as string;
    expect(oppRes.body.data.probability).toBe(25);

    // 3. Créer un devis DRAFT puis l'envoyer (génération PDF + PROPOSAL_SENT + J+7)
    const quoteRes = await request(app)
      .post('/api/v1/quotes')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        opportunityId: testOpportunityId,
        amountHT: 45000,
        vatRate: 20,
        notes: 'Validité 30 jours, paiement 40% à la signature.',
      });
    expect(quoteRes.status).toBe(201);
    testQuoteId = quoteRes.body.data.id as string;

    const sendRes = await request(app)
      .post(`/api/v1/quotes/${testQuoteId}/send`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({ followUpDays: 7 });
    expect(sendRes.status).toBe(200);
    expect(sendRes.body.data.status).toBe('SENT');
    expect(sendRes.body.data.documentId).toBeTruthy();
    if (sendRes.body.data.document?.storageKey) {
      storageKeysToClean.push(sendRes.body.data.document.storageKey as string);
    }

    // Vérifier téléchargement PDF du devis
    const pdfRes = await request(app)
      .get(`/api/v1/quotes/${testQuoteId}/pdf`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Vérifier que l'opportunité est passée à PROPOSAL_SENT avec nextFollowUpAt fixé
    const oppAfterQuote = await request(app)
      .get(`/api/v1/opportunities/${testOpportunityId}`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(oppAfterQuote.status).toBe(200);
    expect(oppAfterQuote.body.data.stage).toBe('PROPOSAL_SENT');
    expect(oppAfterQuote.body.data.nextFollowUpAt).not.toBeNull();

    // 4. Tenter le passage en WON SANS brief -> 400 HANDOVER_BRIEF_REQUIRED
    const blockedWonRes = await request(app)
      .patch(`/api/v1/opportunities/${testOpportunityId}/stage`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        stage: 'WON',
      });
    expect(blockedWonRes.status).toBe(400);
    expect(blockedWonRes.body.error.code).toBe('HANDOVER_BRIEF_REQUIRED');

    // 5. Passer en WON AVEC brief, KPIs et livrables -> transaction WON -> Project HANDOVER_PENDING
    const wonRes = await request(app)
      .patch(`/api/v1/opportunities/${testOpportunityId}/stage`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        stage: 'WON',
        commercialSummary: 'Refonte complète Shopify Plus + migration SEO sans perte de trafic.',
        targetKpis: 'Lighthouse >= 95, taux de conversion +25%, temps de chargement < 1.2s',
        deliverablesScope: 'Maquettes Figma, thème custom, migration 1200 fiches produits, recette.',
      });
    expect(wonRes.status).toBe(200);
    expect(wonRes.body.data.opportunity.stage).toBe('WON');
    expect(wonRes.body.data.opportunity.probability).toBe(100);
    expect(wonRes.body.data.project).not.toBeNull();
    expect(wonRes.body.data.project.status).toBe('HANDOVER_PENDING');
    testProjectId = wonRes.body.data.project.id as string;

    // Vérifier que l'entreprise est devenue cliente active (isClient: true)
    const company360 = await request(app)
      .get(`/api/v1/companies/${testCompanyId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(company360.status).toBe(200);
    expect(company360.body.data.isClient).toBe(true);

    // 6. Valider le handover côté Delivery -> IN_PROGRESS + handoverValidatedAt
    const validateRes = await request(app)
      .post(`/api/v1/projects/${testProjectId}/validate-handover`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({
        comment: 'Brief complet validé par le pôle Delivery.',
      });
    expect(validateRes.status).toBe(200);
    expect(validateRes.body.data.status).toBe('IN_PROGRESS');
    expect(validateRes.body.data.handoverValidatedAt).not.toBeNull();

    // Mettre à jour les métriques de performance Delivery
    const metricsRes = await request(app)
      .patch(`/api/v1/projects/${testProjectId}/metrics`)
      .set('Authorization', `Bearer ${deliveryToken}`)
      .send({
        performanceMetrics: { lighthouseScore: 97, conversionLiftPct: 31 },
        performanceSummary: 'Déploiement réussi au-dessus des KPIs cibles.',
      });
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.data.performanceMetrics.lighthouseScore).toBe(97);
  });
});

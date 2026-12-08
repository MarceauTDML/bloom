import { RenewalStatus } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma.config';
import { addDays } from '../../src/utils/date.util';

const app = createApp();

interface LoginData {
  accessToken: string;
}

describe('Étape 3 — Contrats, Alertes J-60, Renouvellement & Dashboard KPIs', () => {
  let adminToken = '';
  let salesToken = '';

  let testCompanyId = '';
  let testContractId = '';
  let createdRenewalOppId = '';
  let seededPreAlertContractIds: string[] = [];

  beforeAll(async () => {
    const [adminLogin, salesLogin] = await Promise.all([
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'user01@bloom-demo.example', password: 'Bloom2026!' }),
      request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'user02@bloom-demo.example', password: 'Bloom2026!' }),
    ]);

    adminToken = (adminLogin.body.data as LoginData).accessToken;
    salesToken = (salesLogin.body.data as LoginData).accessToken;

    // Sauvegarder les contrats seedés ACTIVE éligibles au cron pour restaurer l'état exact après le test
    const now = new Date();
    const preEligible = await prisma.contract.findMany({
      where: {
        renewalStatus: RenewalStatus.ACTIVE,
        alertTriggerDate: { lte: now },
      },
      select: { id: true },
    });
    seededPreAlertContractIds = preEligible.map((c) => c.id);
  });

  afterAll(async () => {
    if (createdRenewalOppId) {
      await prisma.activity.deleteMany({ where: { opportunityId: createdRenewalOppId } });
      await prisma.opportunity.deleteMany({ where: { id: createdRenewalOppId } });
    }
    if (testContractId) {
      await prisma.contract.deleteMany({ where: { id: testContractId } });
    }
    if (testCompanyId) {
      await prisma.activity.deleteMany({ where: { companyId: testCompanyId } });
      await prisma.company.deleteMany({ where: { id: testCompanyId } });
    }

    if (seededPreAlertContractIds.length > 0) {
      await prisma.contract.updateMany({
        where: { id: { in: seededPreAlertContractIds } },
        data: { renewalStatus: RenewalStatus.ACTIVE },
      });
    }

    await prisma.notification.deleteMany({
      where: { message: { contains: 'ContractTestCorp' } },
    });

    await prisma.$disconnect();
  });

  it('calcule alertTriggerDate à J-60, déclenche ALERT_TRIGGERED via le job admin, génère la proposition de renouvellement et vérifie les KPIs Dashboard', async () => {
    // 1. Créer une entreprise cliente test
    const companyRes = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        name: `ContractTestCorp-${Date.now()}`,
        sector: 'SERVICES_ENTREPRISES',
        size: 'PME',
        isClient: true,
      });
    expect(companyRes.status).toBe(201);
    testCompanyId = companyRes.body.data.id as string;

    // 2. Créer un contrat expirant dans 35 jours (alertLeadDays = 60 -> alertTriggerDate dans le passé)
    const now = new Date();
    const startDate = addDays(now, -330);
    const endDate = addDays(now, 35);

    const contractRes = await request(app)
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        title: 'Contrat TMA Annuel Test',
        pole: 'MAINTENANCE_HEBERGEMENT',
        annualValueHT: 24000,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        alertLeadDays: 60,
        npsScore: 9,
        csatScore: 5,
        performanceRecap: 'Disponibilité 99.98%, SLA respectés à 100%.',
        companyId: testCompanyId,
      });
    expect(contractRes.status).toBe(201);
    testContractId = contractRes.body.data.id as string;
    expect(contractRes.body.data.renewalStatus).toBe('ACTIVE');

    // 3. Déclencher le job admin contract-alerts
    const jobRes = await request(app)
      .post('/api/v1/admin/jobs/run-contract-alerts')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(jobRes.status).toBe(200);
    expect(jobRes.body.data.contractsTriggered).toBeGreaterThanOrEqual(1);

    // Vérifier que le contrat test est passé en ALERT_TRIGGERED
    const refreshedContract = await request(app)
      .get(`/api/v1/contracts/${testContractId}`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(refreshedContract.status).toBe(200);
    expect(refreshedContract.body.data.renewalStatus).toBe('ALERT_TRIGGERED');

    // Vérifier la génération du PDF de bilan contractuel
    const recapPdfRes = await request(app)
      .get(`/api/v1/contracts/${testContractId}/recap-pdf`)
      .set('Authorization', `Bearer ${salesToken}`);
    expect(recapPdfRes.status).toBe(200);
    expect(recapPdfRes.headers['content-type']).toContain('application/pdf');

    // 4. Générer la proposition de renouvellement en 1 clic
    const renewRes = await request(app)
      .post(`/api/v1/contracts/${testContractId}/renew-proposal`)
      .set('Authorization', `Bearer ${salesToken}`)
      .send({
        proposedAmountHT: 26400,
        followUpDays: 7,
      });
    expect(renewRes.status).toBe(200);
    expect(renewRes.body.data.contract.renewalStatus).toBe('PROPOSAL_SENT');
    expect(renewRes.body.data.renewalOpportunity.stage).toBe('PROPOSAL_SENT');
    createdRenewalOppId = renewRes.body.data.renewalOpportunity.id as string;

    // 5. Déclencher le job admin relances devis
    const remindersRes = await request(app)
      .post('/api/v1/admin/jobs/run-reminders')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(remindersRes.status).toBe(200);
    expect(remindersRes.body.data.scannedOverdueCount).toBeGreaterThanOrEqual(4);

    // 6. Vérifier le Dashboard KPI agrégé (jeu CSV Rajeeva : 16 WON total = 254 000 €, dont 138 000 € en nov.)
    const dashboardRes = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashboardRes.status).toBe(200);
    expect(dashboardRes.body.data.financials.wonRevenueHT).toBe('254000.00');
    expect(dashboardRes.body.data.financials.wonMissionsCount).toBe(16);
    expect(dashboardRes.body.data.financials.revenueByPole).toHaveLength(3);
    expect(dashboardRes.body.data.financials.revenueBySector).toHaveLength(4);
    expect(dashboardRes.body.data.kpiControl.items).toHaveLength(23);
  });
});

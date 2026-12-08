import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';

const app = createApp();

describe('Module Social & Campagnes Unifié (Myriam + Wilson)', () => {
  let token = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user01@bloom-demo.example', password: 'Bloom2026!' });
    expect(loginRes.status).toBe(200);
    token = (loginRes.body.data as { accessToken: string }).accessToken;
  });

  it('retourne les 5 dossiers clients et tous les KPIs pondérés conformes à kpi_reference.json', async () => {
    const res = await request(app)
      .get('/api/v1/social/overview')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const data = res.body.data;

    expect(data.clients).toHaveLength(5);
    expect(data.meta.pendingLinksCount).toBe(30);
    expect(data.meta.budgetAnnuelBloomEur).toBe(264000);

    expect(data.publicationsParStatut).toEqual({
      publiee: 5,
      programmee: 5,
      brouillon: 5,
    });
    expect(data.campagnesParStatut).toEqual({
      terminee: 10,
      en_cours: 10,
      programmee: 5,
    });

    expect(data.kpis.nombreCampagnes).toBe(25);
    expect(data.kpis.campagnesAvecMesure).toBe(20);
    expect(data.kpis.budgetPrevuEur).toBe(273000);
    expect(data.kpis.depensesEur).toBe(162420);
    expect(data.kpis.impressionsNonDedupliquees).toBe(8423000);
    expect(data.kpis.clics).toBe(172383);
    expect(data.kpis.ctrPonderePct).toBeCloseTo(2.04657485, 5);
    expect(data.kpis.cpcPondereEur).toBeCloseTo(0.94220428, 5);
    expect(data.kpis.caAttribueDeclareEur).toBe(808735);
    expect(data.kpis.ratioCaAttribueSurDepenses).toBeCloseTo(4.97928211, 5);
  });

  it('conserve les 5 campagnes programmées sans mesure et les 4 campagnes multicanales marquées à préciser', async () => {
    const res = await request(app)
      .get('/api/v1/social/campaigns')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const campaigns = res.body.data.campaigns as {
      id: string;
      status: string;
      publicationId: string | null;
      multichannelToClarify: boolean;
      measure: unknown | null;
    }[];

    expect(campaigns).toHaveLength(25);
    expect(campaigns.every((c) => c.publicationId === null)).toBe(true);

    const programmed = campaigns.filter((c) => c.status === 'programmee');
    expect(programmed).toHaveLength(5);
    expect(programmed.every((c) => c.measure === null)).toBe(true);

    const multichannel = campaigns
      .filter((c) => c.multichannelToClarify)
      .map((c) => c.id)
      .sort();
    expect(multichannel).toEqual(['CMP-002-05', 'CMP-003-05', 'CMP-004-05', 'CMP-005-05']);
  });

  it('expose les 30 liens en attente et les 3 anomalies hebdomadaires 2026-S40 en staging', async () => {
    const res = await request(app)
      .get('/api/v1/social/staging')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const data = res.body.data;
    expect(data.pendingLinks).toHaveLength(30);
    expect(data.weeklyStagingSummary.totalRows).toBe(60);
    expect(data.weeklyStagingSummary.outOfPeriodCount).toBe(3);
  });

  it('permet de créer un brouillon de publication en simulation sans envoi réel', async () => {
    const res = await request(app)
      .post('/api/v1/social/publications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clientId: 'CLI-001',
        title: 'Test simulation Vitest',
        body: 'Contenu de test créé en mode simulation.',
        status: 'brouillon',
        accountIds: ['CLI-001-INSTAGRAM'],
        mediaPath: '/social-medias/PUB-001.jpg',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.mode).toBe('simulation');
    expect(res.body.data.realCreateAllowed).toBe(false);
    expect(res.body.data.destinations).toHaveLength(1);
  });
});

import { UserRole } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { computeKpiControlReport } from '../../src/api/dashboard/kpi-control.service';

describe('KPIs de contrôle Rajeeva (jeu CSV exclusif)', () => {
  it('calcule exactement les 23 KPIs attendus (D01-D04, C01-C03, M01-M07, P01-P03, S01-S03, F01, A01-A02)', async () => {
    const report = await computeKpiControlReport(UserRole.ADMIN);

    const byId = new Map(report.items.map((item) => [item.id, item]));
    expect(report.items.length).toBe(23);

    const expected: Record<string, number> = {
      D01: 14,
      D02: 138000,
      D03: 120000,
      D04: 61.54,
      C01: 10.38,
      C02: 4,
      C03: 5,
      M01: 3800,
      M02: 24,
      M03: 1.71,
      M04: 158.33,
      M05: 108000,
      M06: 25,
      M07: 633.33,
      P01: 8,
      P02: 3,
      P03: 50,
      S01: 4,
      S02: 32.67,
      S03: 60,
      F01: 60,
      A01: 7,
      A02: 78.57,
    };

    for (const [id, expectedValue] of Object.entries(expected)) {
      const actual = byId.get(id);
      expect(actual, `KPI ${id} manquant`).toBeDefined();
      expect(actual?.value, `KPI ${id}`).toBe(expectedValue);
    }

    expect(byId.get('A01')?.denominator).toBe(10);
    expect(byId.get('A02')?.numerator).toBe(11);
    expect(byId.get('A02')?.denominator).toBe(14);
  });
});

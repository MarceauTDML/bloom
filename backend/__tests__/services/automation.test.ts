import { CompanySize, OpportunityStage } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  computeLeadScore,
  extractSequenceFromReference,
  STAGE_DEFAULT_PROBABILITY,
} from '../../src/services/automation.service';
import { calculateAlertTriggerDate, daysBetween } from '../../src/utils/date.util';
import { generateReference } from '../../src/utils/reference.util';

describe('Automation Service & Date/Reference Utils', () => {
  it('calcule correctement le leadScore selon les critères Bloom (0 à 100)', () => {
    expect(
      computeLeadScore({
        isDecisionMaker: true,
        companySize: CompanySize.ETI,
        hasPhone: true,
        hasActiveCampaign: true,
      })
    ).toBe(100);

    expect(
      computeLeadScore({
        isDecisionMaker: true,
        companySize: CompanySize.PME,
        hasPhone: false,
        hasActiveCampaign: true,
      })
    ).toBe(55);

    expect(
      computeLeadScore({
        isDecisionMaker: false,
        companySize: CompanySize.GE,
        hasPhone: true,
        hasActiveCampaign: false,
      })
    ).toBe(45);

    expect(
      computeLeadScore({
        isDecisionMaker: false,
        companySize: CompanySize.PME,
        hasPhone: false,
        hasActiveCampaign: false,
      })
    ).toBe(0);
  });

  it('calcule alertTriggerDate à exactement J-60 avant endDate', () => {
    const endDate = new Date('2026-12-31T00:00:00.000Z');
    const triggerDate = calculateAlertTriggerDate(endDate, 60);
    expect(daysBetween(triggerDate, endDate)).toBe(60);
  });

  it('expose les probabilités par défaut exactes du pipeline Bloom', () => {
    expect(STAGE_DEFAULT_PROBABILITY[OpportunityStage.PROSPECTION]).toBe(10);
    expect(STAGE_DEFAULT_PROBABILITY[OpportunityStage.QUALIFICATION]).toBe(25);
    expect(STAGE_DEFAULT_PROBABILITY[OpportunityStage.PROPOSAL_SENT]).toBe(50);
    expect(STAGE_DEFAULT_PROBABILITY[OpportunityStage.NEGOTIATION]).toBe(75);
    expect(STAGE_DEFAULT_PROBABILITY[OpportunityStage.WON]).toBe(100);
    expect(STAGE_DEFAULT_PROBABILITY[OpportunityStage.LOST]).toBe(0);
  });

  it('extrait et génère des références séquentielles cohérentes', () => {
    expect(generateReference('OPP', 142, 2026)).toBe('OPP-2026-0142');
    expect(extractSequenceFromReference('OPP-2026-0142')).toBe(142);
    expect(extractSequenceFromReference(null)).toBe(0);
  });
});

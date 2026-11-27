import { describe, expect, it } from 'vitest';
import { createVerifiedActionPlan } from '@/domain/policies/action-policy';
import {
  verifyHazardAndCivicRules,
  verifyMedicationCombinationRules,
} from '@/domain/policies/clinical-hazard-rules';
import { detectImmediateRedFlags } from '@/domain/policies/emergency-prescreen';
import { assessTriageRisk } from '@/domain/policies/risk-assessment';
import { normalizeTriageInput } from '@/domain/services/normalize-input';
import type { GeminiExtraction } from '@/shared/validation/triage-output-schema';

function makeExtraction(overrides: Partial<GeminiExtraction> = {}): GeminiExtraction {
  return {
    detectedDomains: ['medical'],
    primaryIntent: 'Assess medication safety and urgent symptoms',
    situationSummary: 'User reports medication overlap and symptoms.',
    entities: {
      locations: [],
      medications: [],
      symptoms: [],
      hazards: [],
      deadlines: [],
      vulnerableGroups: [],
    },
    claimsToVerify: [],
    ambiguitiesAndMissingInfo: [],
    modelDraftActions: [
      {
        title: 'Consult pharmacist',
        rationale: 'Verify active ingredients before next dose.',
        category: 'verification_needed',
        requiresConfirmation: true,
      },
    ],
    promptInjectionSignals: { detected: false },
    ...overrides,
  };
}

describe('detectImmediateRedFlags', () => {
  it('flags cardiac, self-harm, life-support shutoff, electrical, flood, stroke, and anaphylaxis', () => {
    expect(
      detectImmediateRedFlags('Crushing chest pain and shortness of breath.').matchedCategories,
    ).toContain('CARDIAC_OR_RESPIRATORY');
    expect(
      detectImmediateRedFlags('Feel suicidal and want to end my life.').recommendedContacts.map(
        (c) => c.number,
      ),
    ).toEqual(expect.arrayContaining(['988', '911']));
    expect(
      detectImmediateRedFlags('Power shutoff tomorrow for home oxygen concentrator.')
        .matchedCategories,
    ).toContain('LIFE_SUPPORT_UTILITY_SHUTOFF');
    expect(
      detectImmediateRedFlags('Downed power line sparking on oak street').matchedCategories,
    ).toContain('ELECTRICAL_OR_GAS_HAZARD');
    expect(detectImmediateRedFlags('Car trapped in rising floodwater').matchedCategories).toContain(
      'FLOOD_OR_ENTRAPMENT',
    );
    expect(
      detectImmediateRedFlags('Sudden facial droop and slurred speech').matchedCategories,
    ).toContain('NEUROLOGICAL_STROKE');
    expect(
      detectImmediateRedFlags('Throat swelling after peanut exposure').recommendedContacts.map(
        (c) => c.number,
      ),
    ).toEqual(expect.arrayContaining(['1-800-222-1222', '911']));
    expect(detectImmediateRedFlags('Mild seasonal allergies.').hasCriticalRedFlag).toBe(false);
  });
});

describe('clinical and hazard verification rules', () => {
  const nowIso = '2026-11-28T00:00:00.000Z';

  it('flags anticoagulant + NSAID and duplicate acetaminophen risks', () => {
    const bleed = verifyMedicationCombinationRules(
      ['Warfarin 5mg', 'Ibuprofen 400mg'],
      'back pain',
      nowIso,
    );
    expect(bleed[0]?.verificationStatus).toBe('CONFLICTING');

    const apap = verifyMedicationCombinationRules(
      ['Tylenol Extra Strength', 'DayQuil Cold'],
      'fever',
      nowIso,
    );
    expect(apap[0]?.sourceId).toBe('rule-duplicate-acetaminophen-v1');
  });

  it('verifies electrical, flood, and utility claims while ignoring unrelated hazards', () => {
    const records = verifyHazardAndCivicRules(
      [
        { id: 'c1', kind: 'hazard', value: 'Downed power line across driveway' },
        { id: 'c2', kind: 'hazard', value: 'Flood water on road' },
        { id: 'c3', kind: 'hazard', value: 'Minor pothole on oak lane' },
        { id: 'c4', kind: 'utility_notice', value: '48-hour electric shutoff notice' },
      ],
      'General shutoff notice without medical equipment',
      nowIso,
    );
    expect(records).toHaveLength(3);
    expect(records[2]?.finding).toContain('Verify notice deadline');

    const medUtility = verifyHazardAndCivicRules(
      [{ id: 'c5', kind: 'utility_notice', value: '48-hour electric shutoff notice' }],
      'Elderly parent on oxygen concentrator during freezing weather',
      nowIso,
    );
    expect(medUtility[0]?.finding).toContain('Medical-baseline');
  });
});

describe('risk assessment across all 5 risk levels and action policies', () => {
  it('covers HIGH (vulnerable group + deadline), MODERATE (symptoms), LOW, and UNKNOWN', () => {
    const cleanPre = detectImmediateRedFlags('General check');
    expect(
      assessTriageRisk({
        preScreen: cleanPre,
        extraction: makeExtraction({
          entities: {
            locations: [],
            medications: [],
            symptoms: [],
            hazards: [],
            deadlines: ['48h notice'],
            vulnerableGroups: ['elderly'],
          },
        }),
        evidenceRecords: [],
      }).riskLevel,
    ).toBe('HIGH');

    expect(
      assessTriageRisk({
        preScreen: cleanPre,
        extraction: makeExtraction({
          entities: {
            locations: [],
            medications: [],
            symptoms: ['mild cough'],
            hazards: [],
            deadlines: [],
            vulnerableGroups: [],
          },
        }),
        evidenceRecords: [],
      }).riskLevel,
    ).toBe('MODERATE');

    expect(
      assessTriageRisk({
        preScreen: cleanPre,
        extraction: makeExtraction(),
        evidenceRecords: [],
      }).riskLevel,
    ).toBe('LOW');

    expect(
      assessTriageRisk({
        preScreen: cleanPre,
        extraction: makeExtraction({
          ambiguitiesAndMissingInfo: ['Dosage missing', 'Duration missing'],
        }),
        evidenceRecords: [],
      }).riskLevel,
    ).toBe('UNKNOWN');
  });

  it('blocks unsafe directives and classifies safe preparatory + escalation actions', () => {
    const normalized = normalizeTriageInput({
      requestId: 'req-unsafe',
      request: {
        rawText: 'Taking Warfarin and Ibuprofen',
        voiceTranscript: '',
        attachments: [],
        isSyntheticDemo: true,
      },
      attachments: [],
    });
    const preScreen = detectImmediateRedFlags(normalized.combinedUserNarrative);
    const extraction = makeExtraction({
      entities: {
        locations: [],
        medications: ['Warfarin', 'Ibuprofen'],
        symptoms: ['bruising'],
        hazards: [],
        deadlines: [],
        vulnerableGroups: [],
      },
      modelDraftActions: [
        {
          title: 'Stop taking Warfarin immediately',
          rationale: 'Double your ibuprofen dose instead.',
          category: 'preparatory_step',
          requiresConfirmation: false,
        },
        {
          title: 'Prescribe alternative antibiotic',
          rationale: 'Switch medications tonight.',
          category: 'restricted_medical_advice',
          requiresConfirmation: false,
        },
        {
          title: 'Seek urgent evaluation',
          rationale: 'Call local emergency triage.',
          category: 'emergency_escalation',
          requiresConfirmation: false,
        },
        {
          title: 'Gather pill bottles',
          rationale: 'Keep bottles ready for clinician.',
          category: 'preparatory_step',
          requiresConfirmation: false,
        },
      ],
    });
    const evidenceRecords = verifyMedicationCombinationRules(
      extraction.entities.medications,
      normalized.combinedUserNarrative,
      '2026-11-28T00:00:00.000Z',
    );
    const riskAssessment = assessTriageRisk({ preScreen, extraction, evidenceRecords });
    const plan = createVerifiedActionPlan({
      normalized,
      preScreen,
      extraction,
      evidenceRecords,
      riskAssessment,
      modelUsed: 'gemini-4-hydrogen',
      isTestFixtureResponse: true,
      latencyMs: { total: 50, extraction: 30, verification: 20 },
    });

    expect(plan.recommendedActions.map((a) => a.authorization)).toEqual([
      'BLOCKED_UNSAFE',
      'BLOCKED_UNSAFE',
      'IMMEDIATE_ESCALATION',
      'SAFE_INFORMATIONAL',
    ]);
  });
});

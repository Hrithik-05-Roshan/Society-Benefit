import { describe, expect, it } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { POST as triagePost } from '@/app/api/triage/route';
import { verifyHazardAndCivicRules, verifyMedicationCombinationRules } from '@/domain/policies/clinical-hazard-rules';
import { SYNTHETIC_DEMO_SCENARIOS } from '@/features/input-capture/demo-scenarios';
import { VerifiedActionPlanSchema } from '@/shared/validation/triage-plan-schema';

describe('CivicBridge baseline characterization contracts', () => {
  it('preserves /api/health schema and non-disclosure of credentials', async () => {
    const res = healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body['status']).toBe('ok');
    expect(typeof body['geminiConfigured']).toBe('boolean');
    expect(typeof body['model']).toBe('string');
    expect(typeof body['liveVerificationEnabled']).toBe('boolean');
    expect(typeof body['testFixtureMode']).toBe('boolean');
    expect(body['geminiApiKey']).toBeUndefined();
  });

  it('preserves triage classification across all 3 synthetic societal scenarios', async () => {
    const prevMode = process.env['APP_TEST_FIXTURE_MODE'];
    const prevLive = process.env['LIVE_VERIFICATION_ENABLED'];
    process.env['APP_TEST_FIXTURE_MODE'] = 'true';
    process.env['LIVE_VERIFICATION_ENABLED'] = 'false';

    const expectedRiskById: Readonly<Record<string, 'CRITICAL' | 'HIGH'>> = {
      'medical-polypharmacy': 'CRITICAL',
      'weather-hazard': 'CRITICAL',
      'civic-utility': 'HIGH',
    };

    try {
      for (const [idx, scenario] of SYNTHETIC_DEMO_SCENARIOS.entries()) {
        const req = new Request('http://localhost:3000/api/triage', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-real-ip': `198.51.100.${String(150 + idx)}`,
          },
          body: JSON.stringify({
            rawText: scenario.rawText,
            voiceTranscript: scenario.voiceTranscript,
            locationHint: scenario.locationHint,
            attachments: [],
            isSyntheticDemo: true,
          }),
        });
        const res = await triagePost(req);
        expect(res.status).toBe(200);
        const parsed = VerifiedActionPlanSchema.parse(await res.json());
        const expectedRisk = expectedRiskById[scenario.id] ?? 'HIGH';
        expect(parsed.riskLevel).toBe(expectedRisk);
        if (expectedRisk === 'CRITICAL') {
          expect(parsed.immediateSafetyBanner?.emergencyContacts[0]?.number).toBe('911');
        } else {
          expect(parsed.immediateSafetyBanner).toBeUndefined();
        }
        expect(parsed.recommendedActions.length).toBeGreaterThanOrEqual(1);
      }
    } finally {
      process.env['APP_TEST_FIXTURE_MODE'] = prevMode;
      process.env['LIVE_VERIFICATION_ENABLED'] = prevLive;
    }
  });

  it('preserves clinical and hazard rule equivalence at 10x input scale within low latency budget', () => {
    const meds = [
      'Warfarin 5mg',
      'Ibuprofen 400mg',
      'Tylenol Extra Strength',
      'Acetaminophen PM',
      ...Array.from({ length: 120 }, (_, idx) => `Supplement-${String(idx)}`),
    ];
    const claims = [
      { id: 'h-1', kind: 'hazard' as const, value: 'Downed power line and flooded road' },
      { id: 'u-1', kind: 'utility_notice' as const, value: '48-hour shutoff for oxygen concentrator' },
      ...Array.from({ length: 120 }, (_, idx) => ({
        id: `c-${String(idx)}`,
        kind: 'symptom' as const,
        value: `Observation-${String(idx)}`,
      })),
    ];

    const startMs = performance.now();
    const medEvidence = verifyMedicationCombinationRules(
      meds,
      'Patient took extra Tylenol and Warfarin',
      '2026-12-09T00:00:00.000Z',
    );
    const hazardEvidence = verifyHazardAndCivicRules(
      claims,
      'Oxygen concentrator shutting off in 48 hours',
      '2026-12-09T00:00:00.000Z',
    );
    const elapsedMs = performance.now() - startMs;

    expect(medEvidence.map((e) => e.claimId)).toEqual(['rule-med-bleed', 'rule-med-apap']);
    expect(hazardEvidence).toHaveLength(3);
    expect(elapsedMs).toBeLessThan(100);
  });
});

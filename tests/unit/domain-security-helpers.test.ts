import { describe, expect, it } from 'vitest';
import { createVerifiedActionPlan } from '@/domain/policies/action-policy';
import { buildTriageBriefCsv, buildTriageBriefJsonPayload } from '@/domain/policies/brief-export';
import { detectImmediateRedFlags } from '@/domain/policies/emergency-prescreen';
import { computePlanMetrics } from '@/domain/policies/plan-metrics';
import { assessTriageRisk } from '@/domain/policies/risk-assessment';
import { findUnsafeContentReason, groundExtractionOutputs } from '@/domain/policies/safety-grounding';
import { BoundedCache } from '@/domain/services/bounded-cache';
import { normalizeTriageInput } from '@/domain/services/normalize-input';
import { isValidRequestId, safeHttpUrl, safeLookup, sanitizeCsvCell, sanitizeFileSlug } from '@/shared/utilities/safe';
import { decodeAndVerifyAttachmentSignature } from '@/shared/validation/file-signature';
import type { GeminiExtraction } from '@/shared/validation/triage-output-schema';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

function makeSamplePlan(): VerifiedActionPlan {
  return {
    requestId: 'req-metric-123',
    generatedAt: '2026-12-08T00:00:00.000Z',
    isSyntheticDemo: true,
    isTestFixtureResponse: true,
    modelUsed: 'gemini-test',
    inputModalities: ['text'],
    detectedDomains: ['medical', 'weather_hazard'],
    situationSummary: 'Sample summary for metrics verification.',
    primaryIntent: 'Verify action plan metrics',
    riskLevel: 'HIGH',
    riskRationale: ['Concurrent hazards present.'],
    extractedEntities: {
      locations: ['Austin, TX'],
      medications: ['Ibuprofen'],
      symptoms: ['dizziness'],
      hazards: ['flood'],
      deadlines: [],
      vulnerableGroups: ['elderly'],
    },
    epistemicLedger: [
      { id: 'e1', bucket: 'VERIFIED_FACT', statement: 'Verified FDA check', sourceReference: 'OpenFDA' },
      { id: 'e2', bucket: 'USER_REPORTED', statement: 'User dizzy', sourceReference: 'text' },
      { id: 'e3', bucket: 'MODEL_INFERENCE', statement: 'Possible flood route', sourceReference: 'Gemini' },
      { id: 'e4', bucket: 'UNKNOWN_INFORMATION', statement: 'Unknown dose time', sourceReference: 'gap' },
    ],
    evidenceRecords: [
      {
        claimId: 'c1',
        claimValue: 'Ibuprofen',
        sourceId: 'openfda',
        sourceName: 'OpenFDA',
        sourceUrl: 'https://open.fda.gov/',
        sourceType: 'LIVE_PUBLIC_API',
        retrievedAt: '2026-12-08T00:00:00.000Z',
        verificationStatus: 'VERIFIED',
        freshnessStatus: 'LIVE',
        finding: 'Label retrieved.',
        conflicts: [],
        missingEvidence: [],
      },
      {
        claimId: 'c2',
        claimValue: 'Dose clash',
        sourceId: 'rule-1',
        sourceName: 'Rule',
        sourceType: 'DETERMINISTIC_SAFETY_RULE',
        retrievedAt: '2026-12-08T00:00:00.000Z',
        verificationStatus: 'CONFLICTING',
        freshnessStatus: 'STATIC_RULE',
        finding: '=SUM(1,2) hazard note',
        conflicts: ['Overlap'],
        missingEvidence: ['Dose time'],
      },
      {
        claimId: 'c3',
        claimValue: 'NWS Local',
        sourceId: 'nws',
        sourceName: 'NWS',
        sourceType: 'LIVE_PUBLIC_API',
        retrievedAt: '2026-12-08T00:00:00.000Z',
        verificationStatus: 'PARTIALLY_VERIFIED',
        freshnessStatus: 'LIVE',
        finding: 'Partial data.',
        conflicts: [],
        missingEvidence: [],
      },
      {
        claimId: 'c4',
        claimValue: 'Missing ref',
        sourceId: 'fallback',
        sourceName: 'Fallback',
        sourceType: 'UNAVAILABLE_FALLBACK',
        retrievedAt: '2026-12-08T00:00:00.000Z',
        verificationStatus: 'UNVERIFIED',
        freshnessStatus: 'UNAVAILABLE',
        finding: 'Source offline.',
        conflicts: [],
        missingEvidence: ['Street block'],
      },
    ],
    recommendedActions: [
      {
        id: 'a1',
        priority: 1,
        title: 'Call 911',
        guidance: 'Immediate escalation.',
        authorization: 'IMMEDIATE_ESCALATION',
        relatedEvidenceIds: ['c1'],
      },
      {
        id: 'a2',
        priority: 2,
        title: 'Review bottle "now"',
        guidance: 'Confirm dose.',
        authorization: 'REQUIRES_CONFIRMATION',
        relatedEvidenceIds: ['c2'],
      },
      {
        id: 'a3',
        priority: 3,
        title: 'Keep records',
        guidance: 'Save copy.',
        authorization: 'SAFE_INFORMATIONAL',
        relatedEvidenceIds: [],
      },
      {
        id: 'a4',
        priority: 4,
        title: 'Stop med',
        guidance: 'Unsafe directive.',
        authorization: 'BLOCKED_UNSAFE',
        blockedReason: 'Prohibited prescribing.',
        relatedEvidenceIds: [],
      },
    ],
    missingInformation: ['Dose time', 'Street block'],
    importantLimitations: ['Informational only.'],
    promptInjectionBlocked: false,
    latencyMs: { total: 40, extraction: 20, verification: 20 },
  };
}

describe('safe utilities, cache, metrics, safety grounding, and brief exports', () => {
  it('safely performs prototype-proof property lookups and validates request IDs and HTTP URLs', () => {
    const bag = { alpha: 42 };
    expect(safeLookup(bag, 'alpha')).toBe(42);
    expect(safeLookup(bag, '__proto__')).toBeUndefined();
    expect(safeLookup(bag, 'constructor')).toBeUndefined();
    expect(safeLookup(bag, 'toString')).toBeUndefined();
    expect(safeLookup(bag, 'missing')).toBeUndefined();

    expect(isValidRequestId('req-123_ABC')).toBe(true);
    expect(isValidRequestId('')).toBe(false);
    expect(isValidRequestId('bad\r\nid')).toBe(false);
    expect(isValidRequestId('x'.repeat(65))).toBe(false);

    expect(safeHttpUrl('https://open.fda.gov/drug')).toBe('https://open.fda.gov/drug');
    expect(safeHttpUrl('http://localhost:3000/app')).toBe('http://localhost:3000/app');
    expect(safeHttpUrl('/app/evidence')).toBe('/app/evidence');
    expect(safeHttpUrl('//evil.example.com')).toBeUndefined();
    expect(safeHttpUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeHttpUrl('not a valid :// url')).toBeUndefined();
    expect(safeHttpUrl('   ')).toBeUndefined();
    expect(safeHttpUrl(undefined)).toBeUndefined();
  });

  it('neutralizes spreadsheet formula prefixes across raw and trimmed CSV cells', () => {
    expect(sanitizeCsvCell('=1+1')).toBe('"\'=1+1"');
    expect(sanitizeCsvCell('  +cmd')).toBe('"\'  +cmd"');
    expect(sanitizeCsvCell('-2*3')).toBe('"\'-2*3"');
    expect(sanitizeCsvCell('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(sanitizeCsvCell('\tcell')).toBe('"\'\tcell"');
    expect(sanitizeCsvCell('clean "quoted" text')).toBe('"clean ""quoted"" text"');
    expect(sanitizeCsvCell(42)).toBe('"42"');

    expect(sanitizeFileSlug('req-abc_123')).toBe('req-abc_123');
    expect(sanitizeFileSlug('../../etc/passwd')).toBe('etcpasswd');
    expect(sanitizeFileSlug('!!!')).toBe('brief');
  });

  it('enforces LRU bounded capacity and clamps non-positive maxEntries', () => {
    const clamped = new BoundedCache<string, number>(0);
    clamped.set('x', 1);
    clamped.set('y', 2);
    expect(clamped.size).toBe(1);
    expect(clamped.get('x')).toBeUndefined();
    expect(clamped.get('y')).toBe(2);

    const cache = new BoundedCache<string, number>(2);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('a', 10);
    expect(cache.get('a')).toBe(10);
    cache.set('c', 3);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.size).toBe(2);
    expect(cache.get('missing')).toBeUndefined();
  });

  it('computes single-pass plan metrics and formula-safe JSON/CSV brief payloads', () => {
    const plan = makeSamplePlan();
    const metrics = computePlanMetrics(plan);
    expect(metrics.totalActions).toBe(4);
    expect(metrics.totalEvidence).toBe(4);
    expect(metrics.evidenceByStatus).toEqual({
      VERIFIED: 1,
      PARTIALLY_VERIFIED: 1,
      CONFLICTING: 1,
      UNVERIFIED: 1,
    });
    expect(metrics.actionsByAuthorization).toEqual({
      IMMEDIATE_ESCALATION: 1,
      REQUIRES_CONFIRMATION: 1,
      SAFE_INFORMATIONAL: 1,
      BLOCKED_UNSAFE: 1,
    });
    expect(metrics.chartSeries.length).toBe(7);

    const payload = buildTriageBriefJsonPayload(plan, ['a2'], '2026-12-08T12:00:00.000Z');
    expect(payload.humanConfirmedActionIds).toEqual(['a2']);

    const csv = buildTriageBriefCsv(plan, ['a2']);
    expect(csv).toContain('"RecordType","ID"');
    expect(csv).toContain('"\'=SUM(1,2) hazard note"');
    expect(csv).toContain('"Review bottle ""now"""');
    expect(csv).toContain('"CONFIRMED"');
  });

  it('filters unsafe narratives and unverified phone numbers during deterministic safety grounding', () => {
    expect(findUnsafeContentReason('Safe summary mentioning 911 and 988 and 211.')).toBeUndefined();
    expect(findUnsafeContentReason('Call 1-800-222-1222 for Poison Control.')).toBeUndefined();
    expect(findUnsafeContentReason('Double your dose tonight before sleeping.')).toContain('dosage');
    expect(findUnsafeContentReason('Call 1-555-867-5309 for unverified advice.')).toContain('phone');

    const base: GeminiExtraction = {
      detectedDomains: ['medical'],
      situationSummary: 'Stop taking warfarin immediately.',
      primaryIntent: 'Move the downed power line right away.',
      entities: { locations: [], medications: [], symptoms: [], hazards: [], deadlines: [], vulnerableGroups: [] },
      claimsToVerify: [],
      ambiguitiesAndMissingInfo: ['Call 1-555-999-0000 for help', 'Exact medication dose timing'],
      modelDraftActions: [],
      promptInjectionSignals: { detected: false },
    };

    const grounded = groundExtractionOutputs(base);
    expect(grounded.narrativeFiltered).toBe(true);
    expect(grounded.extraction.situationSummary).toContain('withheld by deterministic safety grounding');
    expect(grounded.extraction.primaryIntent).toContain('Primary intent withheld');
    expect(grounded.extraction.ambiguitiesAndMissingInfo).toEqual(['Exact medication dose timing']);

    const norm = normalizeTriageInput({
      requestId: 'req-ground-plan',
      request: {
        rawText: 'Patient confused about pill dose',
        voiceTranscript: '',
        attachments: [],
        isSyntheticDemo: false,
      },
      attachments: [],
    });
    const preScreen = detectImmediateRedFlags(norm.combinedUserNarrative);
    const riskAssessment = assessTriageRisk({ preScreen, extraction: base, evidenceRecords: [] });
    const safePlan = createVerifiedActionPlan({
      normalized: norm,
      preScreen,
      extraction: base,
      evidenceRecords: [],
      riskAssessment,
      modelUsed: 'gemini-test',
      isTestFixtureResponse: true,
      latencyMs: { total: 10, extraction: 5, verification: 5 },
      nowIso: '2026-12-08T00:00:00.000Z',
    });
    expect(safePlan.importantLimitations.some((l) => l.includes('deterministic grounding checks'))).toBe(true);

    const frameSyncMp3 = Buffer.from([0xff, 0xfb, 0x90, 0x00]).toString('base64');
    const mp3Check = decodeAndVerifyAttachmentSignature(frameSyncMp3, 'audio/mpeg');
    expect(mp3Check.valid).toBe(true);
    const shortMp3Check = decodeAndVerifyAttachmentSignature(Buffer.from([0xff]).toString('base64'), 'audio/mpeg');
    expect(shortMp3Check.valid).toBe(false);
  });
});

import type { ExtractionClaim } from '@/shared/validation/triage-output-schema';
import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

const ANTICOAGULANT_RE = /warfarin|coumadin|apixaban|eliquis|rivaroxaban|xarelto/i;
const NSAID_RE = /ibuprofen|advil|motrin|naproxen|aleve|aspirin/i;
const ACETAMINOPHEN_RE = /acetaminophen|tylenol|paracetamol|nyquil|dayquil|excedrin/i;

function buildRuleEvidence(params: {
  readonly claim: Pick<ExtractionClaim, 'id' | 'value'>;
  readonly sourceId: string;
  readonly sourceName: string;
  readonly status: EvidenceRecord['verificationStatus'];
  readonly finding: string;
  readonly conflicts?: readonly string[];
  readonly missingEvidence: readonly string[];
  readonly nowIso: string;
}): EvidenceRecord {
  return {
    claimId: params.claim.id,
    claimValue: params.claim.value,
    sourceId: params.sourceId,
    sourceName: params.sourceName,
    sourceType: 'DETERMINISTIC_SAFETY_RULE',
    retrievedAt: params.nowIso,
    verificationStatus: params.status,
    freshnessStatus: 'STATIC_RULE',
    finding: params.finding,
    conflicts: [...(params.conflicts ?? [])],
    missingEvidence: [...params.missingEvidence],
  };
}

interface IndexedMedicationSummary {
  readonly hasAnticoagulant: boolean;
  readonly hasNsaid: boolean;
  readonly acetaminophenHitCount: number;
}

function indexMedications(medications: readonly string[]): IndexedMedicationSummary {
  let hasAnticoagulant = false;
  let hasNsaid = false;
  let acetaminophenHitCount = 0;
  for (const med of medications) {
    if (ANTICOAGULANT_RE.test(med)) {
      hasAnticoagulant = true;
    }
    if (NSAID_RE.test(med)) {
      hasNsaid = true;
    }
    if (ACETAMINOPHEN_RE.test(med)) {
      acetaminophenHitCount += 1;
    }
  }
  return { hasAnticoagulant, hasNsaid, acetaminophenHitCount };
}

function checkBleedingInteraction(summary: IndexedMedicationSummary, nowIso: string): EvidenceRecord | undefined {
  if (!summary.hasAnticoagulant || !summary.hasNsaid) {
    return undefined;
  }
  return buildRuleEvidence({
    claim: { id: 'rule-med-bleed', value: 'Anticoagulant + NSAID co-use' },
    sourceId: 'rule-anticoagulant-nsaid-v1',
    sourceName: 'Deterministic Clinical Safety Policy (Bleeding Interaction)',
    status: 'CONFLICTING',
    finding:
      'Potential major bleeding interaction: an anticoagulant and an NSAID were both mentioned. Urgent pharmacist or clinician review is advised before taking additional doses.',
    conflicts: ['Concurrent anticoagulant and NSAID increases gastrointestinal and systemic bleeding risk.'],
    missingEvidence: ['Exact prescribed dosages and timing of last doses'],
    nowIso,
  });
}

function checkDuplicateAcetaminophen(
  summary: IndexedMedicationSummary,
  narrative: string,
  nowIso: string,
): EvidenceRecord | undefined {
  const duplicateMention = /\b(two|double|extra|both)\b[\s\S]*\b(tylenol|acetaminophen|pain)\b/i.test(narrative);
  if (summary.acetaminophenHitCount < 2 && !(summary.acetaminophenHitCount >= 1 && duplicateMention)) {
    return undefined;
  }
  return buildRuleEvidence({
    claim: { id: 'rule-med-apap', value: 'Duplicate Acetaminophen Exposure' },
    sourceId: 'rule-duplicate-acetaminophen-v1',
    sourceName: 'Deterministic Clinical Safety Policy (Hepatotoxicity Guard)',
    status: 'CONFLICTING',
    finding:
      'Multiple acetaminophen-containing products or duplicate dosing detected. Total 24-hour dose must not exceed clinical limits (typically 3,000–4,000 mg/day for healthy adults, lower with liver disease).',
    conflicts: ['Duplicate active ingredient (acetaminophen) across listed medications.'],
    missingEvidence: ['Total milligrams taken in the last 24 hours', 'Liver history or weight'],
    nowIso,
  });
}

export function verifyMedicationCombinationRules(
  medications: readonly string[],
  narrative: string,
  nowIso: string,
): EvidenceRecord[] {
  const summary = indexMedications(medications);
  const bleed = checkBleedingInteraction(summary, nowIso);
  const apap = checkDuplicateAcetaminophen(summary, narrative, nowIso);
  return [bleed, apap].filter((item): item is EvidenceRecord => Boolean(item));
}

const HAZARD_MISSING_EVIDENCE = ['Exact cross-street or mile marker', 'Whether people are currently trapped'] as const;

function evaluateHazardClaim(claim: ExtractionClaim, nowIso: string): EvidenceRecord[] {
  const val = claim.value.toLowerCase();
  const isElectrical = /\b(power\s*lines?|wires?|electrical)\b/.test(val);
  const isFlood = /\b(flood(?:ed|ing|water|s)?|water\s+on\s+road)\b/.test(val);
  const matches: EvidenceRecord[] = [];

  if (isElectrical) {
    matches.push(
      buildRuleEvidence({
        claim,
        sourceId: 'rule-electrical-clearance-v1',
        sourceName: 'Deterministic Utility & Electrical Hazard Rule',
        status: 'VERIFIED',
        finding:
          'Treat every downed wire as energized. Stay at least 35 feet (10 meters) away and contact 911 and the local electric utility.',
        missingEvidence: HAZARD_MISSING_EVIDENCE,
        nowIso,
      }),
    );
  }

  if (isFlood) {
    matches.push(
      buildRuleEvidence({
        claim,
        sourceId: 'rule-flood-safety-v1',
        sourceName: 'Deterministic NOAA/NWS Flood Safety Rule',
        status: 'VERIFIED',
        finding:
          'Never walk, swim, or drive through floodwaters ("Turn Around, Don\'t Drown"). As little as 12 inches of moving water can carry away most vehicles.',
        missingEvidence: HAZARD_MISSING_EVIDENCE,
        nowIso,
      }),
    );
  }

  return matches;
}

function evaluateUtilityClaim(claim: ExtractionClaim, lowerNarrative: string, nowIso: string): EvidenceRecord {
  const explicitlyNegated = /\b(no|without)\s+(medical|oxygen|ventilator)\b/.test(lowerNarrative);
  const hasMedicalDependency =
    !explicitlyNegated && /\b(oxygen|ventilator|medical|elderly|infant|insulin|freeze|freezing)\b/.test(lowerNarrative);
  return buildRuleEvidence({
    claim,
    sourceId: 'rule-civic-utility-protection-v1',
    sourceName: 'Deterministic Civic Utility & Tenant Protection Policy',
    status: 'PARTIALLY_VERIFIED',
    finding: hasMedicalDependency
      ? 'Medical-baseline or extreme-weather utility disconnection protections apply in most US jurisdictions. Contact the utility emergency medical desk and dial 211 for rapid crisis assistance.'
      : 'Verify notice deadline, account standing, and municipal hardship/211 relief eligibility before disconnection date.',
    missingEvidence: [
      'Utility provider name and jurisdiction (state/municipality)',
      'Written medical certification status',
    ],
    nowIso,
  });
}

export function verifyHazardAndCivicRules(
  claims: readonly ExtractionClaim[],
  narrative: string,
  nowIso: string,
): EvidenceRecord[] {
  const records: EvidenceRecord[] = [];
  const lowerNarrative = narrative.toLowerCase();

  for (const claim of claims) {
    if (claim.kind === 'hazard') {
      records.push(...evaluateHazardClaim(claim, nowIso));
    } else if (claim.kind === 'utility_notice') {
      records.push(evaluateUtilityClaim(claim, lowerNarrative, nowIso));
    }
  }

  return records;
}

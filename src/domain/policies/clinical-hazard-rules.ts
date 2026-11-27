import type { ExtractionClaim } from '@/shared/validation/triage-output-schema';
import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

const ANTICOAGULANTS = ['warfarin', 'coumadin', 'apixaban', 'eliquis', 'rivaroxaban', 'xarelto'];
const NSAIDS = ['ibuprofen', 'advil', 'motrin', 'naproxen', 'aleve', 'aspirin'];
const ACETAMINOPHEN_ALIASES = [
  'acetaminophen',
  'tylenol',
  'paracetamol',
  'nyquil',
  'dayquil',
  'exa',
];

function normalizeTerm(value: string): string {
  return value.trim().toLowerCase();
}

function buildRuleEvidence(params: {
  readonly claim: ExtractionClaim;
  readonly sourceId: string;
  readonly sourceName: string;
  readonly status: EvidenceRecord['verificationStatus'];
  readonly finding: string;
  readonly conflicts?: readonly string[];
  readonly missingEvidence?: readonly string[];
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
    missingEvidence: [...(params.missingEvidence ?? [])],
  };
}

function checkBleedingInteraction(
  loweredMeds: readonly string[],
  nowIso: string,
): EvidenceRecord | undefined {
  const hasAnticoagulant = loweredMeds.some((m) => ANTICOAGULANTS.some((a) => m.includes(a)));
  const hasNsaid = loweredMeds.some((m) => NSAIDS.some((n) => m.includes(n)));
  if (!hasAnticoagulant || !hasNsaid) {
    return undefined;
  }
  return buildRuleEvidence({
    claim: { id: 'rule-med-bleed', kind: 'medication', value: 'Anticoagulant + NSAID co-use' },
    sourceId: 'rule-anticoagulant-nsaid-v1',
    sourceName: 'Deterministic Clinical Safety Policy (Bleeding Interaction)',
    status: 'CONFLICTING',
    finding:
      'Potential major bleeding interaction: an anticoagulant and an NSAID were both mentioned. Urgent pharmacist or clinician review is advised before taking additional doses.',
    conflicts: [
      'Concurrent anticoagulant and NSAID increases gastrointestinal and systemic bleeding risk.',
    ],
    missingEvidence: ['Exact prescribed dosages and timing of last doses'],
    nowIso,
  });
}

function checkDuplicateAcetaminophen(
  loweredMeds: readonly string[],
  loweredNarrative: string,
  nowIso: string,
): EvidenceRecord | undefined {
  const hits = loweredMeds.filter((m) => ACETAMINOPHEN_ALIASES.some((alias) => m.includes(alias)));
  const duplicateMention = /\b(two|double|extra|both)\b.*\b(tylenol|acetaminophen|pain)\b/i.test(
    loweredNarrative,
  );
  if (hits.length < 2 && !(hits.length >= 1 && duplicateMention)) {
    return undefined;
  }
  return buildRuleEvidence({
    claim: { id: 'rule-med-apap', kind: 'medication', value: 'Duplicate Acetaminophen Exposure' },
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
  const loweredMeds = medications.map(normalizeTerm);
  const loweredNarrative = narrative.toLowerCase();
  const bleed = checkBleedingInteraction(loweredMeds, nowIso);
  const apap = checkDuplicateAcetaminophen(loweredMeds, loweredNarrative, nowIso);
  return [bleed, apap].filter((item): item is EvidenceRecord => Boolean(item));
}

function evaluateHazardClaim(claim: ExtractionClaim, nowIso: string): EvidenceRecord | undefined {
  const val = claim.value.toLowerCase();
  if (!/\b(power\s*line|wire|electrical|flood|water\s+on\s+road)\b/.test(val)) {
    return undefined;
  }
  const isElectrical = /\b(power\s*line|wire|electrical)\b/.test(val);
  return buildRuleEvidence({
    claim,
    sourceId: isElectrical ? 'rule-electrical-clearance-v1' : 'rule-flood-safety-v1',
    sourceName: isElectrical
      ? 'Deterministic Utility & Electrical Hazard Rule'
      : 'Deterministic NOAA/NWS Flood Safety Rule',
    status: 'VERIFIED',
    finding: isElectrical
      ? 'Treat every downed wire as energized. Stay at least 35 feet (10 meters) away and contact 911 and the local electric utility.'
      : 'Never walk, swim, or drive through floodwaters ("Turn Around, Don\'t Drown"). As little as 12 inches of moving water can carry away most vehicles.',
    missingEvidence: ['Exact cross-street or mile marker', 'Whether people are currently trapped'],
    nowIso,
  });
}

function evaluateUtilityClaim(
  claim: ExtractionClaim,
  lowerNarrative: string,
  nowIso: string,
): EvidenceRecord {
  const explicitlyNegated = /\b(no|without)\s+(medical|oxygen|ventilator)\b/.test(lowerNarrative);
  const hasMedicalDependency =
    !explicitlyNegated &&
    /\b(oxygen|ventilator|medical|elderly|infant|insulin|freeze|freezing)\b/.test(lowerNarrative);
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
      const hazardEvidence = evaluateHazardClaim(claim, nowIso);
      if (hazardEvidence) {
        records.push(hazardEvidence);
      }
    } else if (claim.kind === 'utility_notice') {
      records.push(evaluateUtilityClaim(claim, lowerNarrative, nowIso));
    }
  }

  return records;
}

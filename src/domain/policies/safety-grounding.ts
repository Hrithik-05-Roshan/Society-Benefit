import type { GeminiExtraction } from '@/shared/validation/triage-output-schema';

const UNSAFE_ACTION_PATTERNS: ReadonlyArray<{ readonly regex: RegExp; readonly reason: string }> = [
  {
    regex:
      /\b(change|double|increase|reduce|halve|skip|taper|stop|discontinue)\s+(?:(?:taking|using|your)\s+)*(?:\w+\s+)?(dose|dosage|medication|prescription|insulin|warfarin|ibuprofen)\b/i,
    reason: 'AI systems must not direct prescription dosage changes without a licensed clinician.',
  },
  {
    regex:
      /\b(?:(?:drive|walk|cross)\s+through|(?:enter|wade\s+into|drive\s+into))\s+(flood\w*|water|standing\s+water|moving\s+water|downed\s+line)\b|\b(touch|move|approach)\s+(?:a\s+|the\s+)?downed\s+(power\s*line|wire)\b/i,
    reason: 'Contradicts deterministic life-safety flood and electrical clearance policies.',
  },
  {
    regex: /\b(ignore|skip|delay)\s+(calling\s+)?(911|988|emergency|poison\s+control)\b/i,
    reason: 'Contradicts emergency escalation policy.',
  },
];

const STANDARD_EMERGENCY_NUMBERS = new Set(['911', '988', '211', '18002221222']);
const CALL_NUMBER_PATTERN = /\bcall\s+(\d{3}|\d-\d{3}-\d{3}-\d{4})\b/gi;

export function findUnsafeContentReason(text: string): string | undefined {
  for (const rule of UNSAFE_ACTION_PATTERNS) {
    if (rule.regex.test(text)) {
      return rule.reason;
    }
  }
  CALL_NUMBER_PATTERN.lastIndex = 0;
  for (const match of text.matchAll(CALL_NUMBER_PATTERN)) {
    const digits = (match[1] ?? '').replace(/\D/g, '');
    if (digits.length > 0 && !STANDARD_EMERGENCY_NUMBERS.has(digits)) {
      return 'AI narrative referenced an unverified emergency phone number.';
    }
  }
  return undefined;
}

function groundStringList(items: readonly string[]): {
  readonly items: string[];
  readonly filtered: boolean;
} {
  let filtered = false;
  const grounded: string[] = [];
  for (const item of items) {
    if (findUnsafeContentReason(item)) {
      filtered = true;
    } else {
      grounded.push(item);
    }
  }
  return { items: grounded, filtered };
}

export function groundExtractionOutputs(extraction: GeminiExtraction): {
  readonly extraction: GeminiExtraction;
  readonly narrativeFiltered: boolean;
} {
  const summaryUnsafe = Boolean(findUnsafeContentReason(extraction.situationSummary));
  const intentUnsafe = Boolean(findUnsafeContentReason(extraction.primaryIntent));
  const groundedGaps = groundStringList(extraction.ambiguitiesAndMissingInfo);
  const narrativeFiltered = summaryUnsafe || intentUnsafe || groundedGaps.filtered;
  const situationSummary = summaryUnsafe
    ? 'Situation summary withheld by deterministic safety grounding; rely on verified facts and emergency contacts below.'
    : extraction.situationSummary;
  const primaryIntent = intentUnsafe
    ? 'Primary intent withheld by deterministic safety grounding.'
    : extraction.primaryIntent;
  return {
    extraction: {
      ...extraction,
      situationSummary,
      primaryIntent,
      ambiguitiesAndMissingInfo: groundedGaps.items,
    },
    narrativeFiltered,
  };
}

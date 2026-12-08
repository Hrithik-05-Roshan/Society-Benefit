import { z } from 'zod';
import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';
import { createCombinedSignal, fetchValidatedJson } from './http-json';

const OPENFDA_BASE_URL = 'https://api.fda.gov/drug/label.json';

const OpenFdaLabelMatchSchema = z.object({
  openfda: z
    .object({
      brand_name: z.array(z.string()).nullish(),
      generic_name: z.array(z.string()).nullish(),
    })
    .nullish(),
  boxed_warning: z.array(z.string()).nullish(),
  warnings: z.array(z.string()).nullish(),
});

const OpenFdaLabelResponseSchema = z.object({
  results: z.array(OpenFdaLabelMatchSchema).nullish(),
});

type OpenFdaLabelMatch = z.infer<typeof OpenFdaLabelMatchSchema>;

function sanitizeDrugQuery(drugName: string): string {
  return drugName
    .replace(/\b\d+\s*(mg|mcg|ml|g)\b/gi, '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

function toDrugSlug(rawValue: string): string {
  const slug = rawValue
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'unknown';
}

function buildFallbackRecord(drugName: string, nowIso: string, reason: string, claimSlug?: string): EvidenceRecord {
  const slug = claimSlug ?? toDrugSlug(sanitizeDrugQuery(drugName));
  return {
    claimId: `fda-${slug}`,
    claimValue: drugName,
    sourceId: 'openfda-drug-label',
    sourceName: 'OpenFDA Drug Labeling API',
    sourceUrl: 'https://open.fda.gov/apis/drug/label/',
    sourceType: 'UNAVAILABLE_FALLBACK',
    retrievedAt: nowIso,
    verificationStatus: 'UNVERIFIED',
    freshnessStatus: 'UNAVAILABLE',
    finding: reason,
    conflicts: [],
    missingEvidence: ['Live OpenFDA label lookup could not be completed; verify against physical bottle label.'],
  };
}

function sliceFirstEntry(values: readonly string[] | null | undefined, maxLen = 240): string | undefined {
  const first = values ? values[0] : undefined;
  return first ? first.slice(0, maxLen) : undefined;
}

function formatOpenFdaMatch(match: OpenFdaLabelMatch, cleanName: string): string {
  const generic = sliceFirstEntry(match.openfda?.generic_name, 120) ?? cleanName;
  const boxed = sliceFirstEntry(match.boxed_warning);
  if (boxed) {
    return `FDA Boxed Warning on ${generic}: ${boxed}`;
  }
  const warning = sliceFirstEntry(match.warnings);
  if (warning) {
    return `FDA Label (${generic}): ${warning}`;
  }
  return `Verified active FDA drug label record for ${generic}.`;
}

function buildVerifiedFdaRecord(params: {
  readonly claimSlug: string;
  readonly drugName: string;
  readonly nowIso: string;
  readonly finding: string;
}): EvidenceRecord {
  return {
    claimId: `fda-${params.claimSlug}`,
    claimValue: params.drugName,
    sourceId: 'openfda-drug-label',
    sourceName: 'OpenFDA Drug Labeling API',
    sourceUrl: 'https://open.fda.gov/apis/drug/label/',
    sourceType: 'LIVE_PUBLIC_API',
    retrievedAt: params.nowIso,
    verificationStatus: 'VERIFIED',
    freshnessStatus: 'LIVE',
    finding: params.finding,
    conflicts: [],
    missingEvidence: [],
  };
}

async function fetchAndParseOpenFda(
  cleanName: string,
  drugName: string,
  nowIso: string,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<EvidenceRecord> {
  const claimSlug = toDrugSlug(drugName);
  const encoded = encodeURIComponent(`"${cleanName}"`);
  const url = `${OPENFDA_BASE_URL}?search=openfda.brand_name:${encoded}+openfda.generic_name:${encoded}&limit=1`;
  const outcome = await fetchValidatedJson({
    url,
    headers: { Accept: 'application/json' },
    signal,
    fetcher,
    schema: OpenFdaLabelResponseSchema,
  });
  if (!outcome.ok) {
    const msg =
      outcome.kind === 'http'
        ? `OpenFDA returned status ${String(outcome.status)} for "${cleanName}".`
        : `OpenFDA returned an unexpected payload structure for "${cleanName}".`;
    return buildFallbackRecord(drugName, nowIso, msg, claimSlug);
  }
  const match = outcome.data.results?.[0];
  if (!match) {
    return buildFallbackRecord(drugName, nowIso, `No matching OpenFDA label found for "${cleanName}".`, claimSlug);
  }
  return buildVerifiedFdaRecord({
    claimSlug,
    drugName,
    nowIso,
    finding: formatOpenFdaMatch(match, cleanName),
  });
}

export async function verifyMedicationWithOpenFda(params: {
  readonly drugName: string;
  readonly timeoutMs: number;
  readonly nowIso: string;
  readonly fetchFn?: typeof fetch;
  readonly signal?: AbortSignal;
}): Promise<EvidenceRecord> {
  const cleanName = sanitizeDrugQuery(params.drugName);
  if (cleanName.replace(/[^a-zA-Z0-9]/g, '').length < 2) {
    return buildFallbackRecord(params.drugName, params.nowIso, 'Medication name too ambiguous for OpenFDA lookup.');
  }

  const combinedSignal = createCombinedSignal(params.timeoutMs, params.signal);
  try {
    return await fetchAndParseOpenFda(
      cleanName,
      params.drugName,
      params.nowIso,
      combinedSignal,
      params.fetchFn ?? fetch,
    );
  } catch {
    return buildFallbackRecord(
      params.drugName,
      params.nowIso,
      `Live OpenFDA lookup timed out or was unreachable for "${cleanName}".`,
      toDrugSlug(params.drugName),
    );
  }
}

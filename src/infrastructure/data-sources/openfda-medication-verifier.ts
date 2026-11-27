import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

const OPENFDA_BASE_URL = 'https://api.fda.gov/drug/label.json';

interface OpenFdaLabelMatch {
  readonly openfda?: {
    readonly brand_name?: readonly string[];
    readonly generic_name?: readonly string[];
  };
  readonly boxed_warning?: readonly string[];
  readonly warnings?: readonly string[];
}

interface OpenFdaLabelResponse {
  readonly results?: readonly OpenFdaLabelMatch[];
}

function sanitizeDrugQuery(drugName: string): string {
  return drugName
    .replace(/\b\d+\s*(mg|mcg|ml|g)\b/gi, '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

function toDrugSlug(cleanName: string): string {
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'unknown';
}

function buildFallbackRecord(drugName: string, nowIso: string, reason: string): EvidenceRecord {
  const slug = toDrugSlug(sanitizeDrugQuery(drugName));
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
    missingEvidence: [
      'Live OpenFDA label lookup could not be completed; verify against physical bottle label.',
    ],
  };
}

function formatOpenFdaMatch(match: OpenFdaLabelMatch, cleanName: string): string {
  const generic = match.openfda?.generic_name?.[0] ?? cleanName;
  const boxed = match.boxed_warning?.[0]?.slice(0, 240);
  if (boxed) {
    return `FDA Boxed Warning on ${generic}: ${boxed}`;
  }
  const warning = match.warnings?.[0]?.slice(0, 240);
  if (warning) {
    return `FDA Label (${generic}): ${warning}`;
  }
  return `Verified active FDA drug label record for ${generic}.`;
}

async function fetchAndParseOpenFda(
  cleanName: string,
  drugName: string,
  nowIso: string,
  signal: AbortSignal,
  fetcher: typeof fetch,
): Promise<EvidenceRecord> {
  const encoded = encodeURIComponent(`"${cleanName}"`);
  const url = `${OPENFDA_BASE_URL}?search=openfda.brand_name:${encoded}+openfda.generic_name:${encoded}&limit=1`;
  const response = await fetcher(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    return buildFallbackRecord(
      drugName,
      nowIso,
      `OpenFDA returned status ${String(response.status)} for "${cleanName}".`,
    );
  }
  const payload = (await response.json()) as OpenFdaLabelResponse;
  const match = payload.results?.[0];
  if (!match) {
    return buildFallbackRecord(
      drugName,
      nowIso,
      `No matching OpenFDA label found for "${cleanName}".`,
    );
  }
  return {
    claimId: `fda-${toDrugSlug(cleanName)}`,
    claimValue: drugName,
    sourceId: 'openfda-drug-label',
    sourceName: 'OpenFDA Drug Labeling API',
    sourceUrl: 'https://open.fda.gov/apis/drug/label/',
    sourceType: 'LIVE_PUBLIC_API',
    retrievedAt: nowIso,
    verificationStatus: 'VERIFIED',
    freshnessStatus: 'LIVE',
    finding: formatOpenFdaMatch(match, cleanName),
    conflicts: [],
    missingEvidence: [],
  };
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
    return buildFallbackRecord(
      params.drugName,
      params.nowIso,
      'Medication name too ambiguous for OpenFDA lookup.',
    );
  }

  const timeoutSignal = AbortSignal.timeout(params.timeoutMs);
  const combinedSignal = params.signal
    ? AbortSignal.any([params.signal, timeoutSignal])
    : timeoutSignal;
  const fetcher = params.fetchFn ?? fetch;

  try {
    return await fetchAndParseOpenFda(
      cleanName,
      params.drugName,
      params.nowIso,
      combinedSignal,
      fetcher,
    );
  } catch {
    return buildFallbackRecord(
      params.drugName,
      params.nowIso,
      `Live OpenFDA lookup timed out or was unreachable for "${cleanName}".`,
    );
  }
}

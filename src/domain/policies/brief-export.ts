import { sanitizeCsvCell } from '@/shared/utilities/safe';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

export interface TriageBriefExportPayload {
  readonly exportedAt: string;
  readonly humanConfirmedActionIds: readonly string[];
  readonly plan: VerifiedActionPlan;
}

export function buildTriageBriefJsonPayload(
  plan: VerifiedActionPlan,
  confirmedActionIds: readonly string[],
  exportedAtIso: string,
): TriageBriefExportPayload {
  return {
    exportedAt: exportedAtIso,
    humanConfirmedActionIds: [...confirmedActionIds],
    plan,
  };
}

const CSV_HEADERS = [
  'RecordType',
  'ID',
  'PriorityOrStatus',
  'AuthorizationOrFreshness',
  'HumanConfirmed',
  'TitleOrClaim',
  'DetailsOrFinding',
  'SourceOrBlockReason',
] as const;

function formatActionCsvRow(
  action: VerifiedActionPlan['recommendedActions'][number],
  riskLevel: VerifiedActionPlan['riskLevel'],
  confirmedSet: ReadonlySet<string>,
): string {
  const confirmed = confirmedSet.has(action.id) ? 'CONFIRMED' : 'NOT_CONFIRMED';
  return [
    'ACTION',
    action.id,
    `Priority ${String(action.priority)}`,
    action.authorization,
    confirmed,
    action.title,
    action.guidance,
    action.blockedReason ?? riskLevel,
  ]
    .map(sanitizeCsvCell)
    .join(',');
}

function formatEvidenceCsvRow(evidence: VerifiedActionPlan['evidenceRecords'][number]): string {
  return [
    'EVIDENCE',
    evidence.claimId,
    evidence.verificationStatus,
    evidence.freshnessStatus,
    'N/A',
    evidence.claimValue,
    evidence.finding,
    `${evidence.sourceName} (${evidence.retrievedAt})`,
  ]
    .map(sanitizeCsvCell)
    .join(',');
}

export function buildTriageBriefCsv(plan: VerifiedActionPlan, confirmedActionIds: readonly string[]): string {
  const confirmedSet = new Set(confirmedActionIds);
  const rows: string[] = [
    CSV_HEADERS.map(sanitizeCsvCell).join(','),
    ...plan.recommendedActions.map((action) => formatActionCsvRow(action, plan.riskLevel, confirmedSet)),
    ...plan.evidenceRecords.map(formatEvidenceCsvRow),
  ];

  return `${rows.join('\n')}\n`;
}

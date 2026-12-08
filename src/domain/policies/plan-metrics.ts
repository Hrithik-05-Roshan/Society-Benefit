import type {
  ActionAuthorization,
  EpistemicItem,
  EvidenceRecord,
  VerifiedActionPlan,
} from '@/shared/validation/triage-plan-schema';

export interface DistributionCount {
  readonly key: string;
  readonly label: string;
  readonly count: number;
}

export interface PlanMetricsSummary {
  readonly totalActions: number;
  readonly totalEvidence: number;
  readonly totalEpistemic: number;
  readonly missingInfoCount: number;
  readonly evidenceByStatus: Readonly<{
    readonly VERIFIED: number;
    readonly PARTIALLY_VERIFIED: number;
    readonly CONFLICTING: number;
    readonly UNVERIFIED: number;
  }>;
  readonly actionsByAuthorization: Readonly<{
    readonly IMMEDIATE_ESCALATION: number;
    readonly REQUIRES_CONFIRMATION: number;
    readonly SAFE_INFORMATIONAL: number;
    readonly BLOCKED_UNSAFE: number;
  }>;
  readonly epistemicByBucket: Readonly<{
    readonly VERIFIED_FACT: number;
    readonly USER_REPORTED: number;
    readonly MODEL_INFERENCE: number;
    readonly UNKNOWN_INFORMATION: number;
  }>;
  readonly chartSeries: readonly DistributionCount[];
}

function countEvidenceStatuses(records: readonly EvidenceRecord[]) {
  const counts = { VERIFIED: 0, PARTIALLY_VERIFIED: 0, CONFLICTING: 0, UNVERIFIED: 0 };
  for (const rec of records) {
    counts[rec.verificationStatus] += 1;
  }
  return counts;
}

function countActionAuthorizations(actions: VerifiedActionPlan['recommendedActions']) {
  const counts: Record<ActionAuthorization, number> = {
    IMMEDIATE_ESCALATION: 0,
    REQUIRES_CONFIRMATION: 0,
    SAFE_INFORMATIONAL: 0,
    BLOCKED_UNSAFE: 0,
  };
  for (const act of actions) {
    counts[act.authorization] += 1;
  }
  return counts;
}

function countEpistemicBuckets(items: readonly EpistemicItem[]) {
  const counts: Record<EpistemicItem['bucket'], number> = {
    VERIFIED_FACT: 0,
    USER_REPORTED: 0,
    MODEL_INFERENCE: 0,
    UNKNOWN_INFORMATION: 0,
  };
  for (const item of items) {
    counts[item.bucket] += 1;
  }
  return counts;
}

export function computePlanMetrics(plan: VerifiedActionPlan): PlanMetricsSummary {
  const evidenceByStatus = countEvidenceStatuses(plan.evidenceRecords);
  const actionsByAuthorization = countActionAuthorizations(plan.recommendedActions);
  const epistemicByBucket = countEpistemicBuckets(plan.epistemicLedger);

  const chartSeries: readonly DistributionCount[] = [
    { key: 'verified', label: 'Verified Facts & Claims', count: evidenceByStatus.VERIFIED },
    {
      key: 'partial',
      label: 'Partially Verified',
      count: evidenceByStatus.PARTIALLY_VERIFIED,
    },
    { key: 'conflicting', label: 'Conflicts / High Risk', count: evidenceByStatus.CONFLICTING },
    { key: 'unverified', label: 'Unverified Fallbacks', count: evidenceByStatus.UNVERIFIED },
    { key: 'escalated', label: 'Immediate Escalation', count: actionsByAuthorization.IMMEDIATE_ESCALATION },
    {
      key: 'confirm',
      label: 'Needs Confirmation',
      count: actionsByAuthorization.REQUIRES_CONFIRMATION,
    },
    { key: 'blocked', label: 'Blocked Unsafe AI', count: actionsByAuthorization.BLOCKED_UNSAFE },
  ];

  return {
    totalActions: plan.recommendedActions.length,
    totalEvidence: plan.evidenceRecords.length,
    totalEpistemic: plan.epistemicLedger.length,
    missingInfoCount: plan.missingInformation.length,
    evidenceByStatus,
    actionsByAuthorization,
    epistemicByBucket,
    chartSeries,
  };
}

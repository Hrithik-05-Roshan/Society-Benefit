import type { PlanMetricsSummary } from '@/domain/policies/plan-metrics';

export function PlanKpiStrip(props: { readonly metrics: PlanMetricsSummary }) {
  const { metrics } = props;
  const unverifiedOrConflicting =
    metrics.evidenceByStatus.PARTIALLY_VERIFIED +
    metrics.evidenceByStatus.CONFLICTING +
    metrics.evidenceByStatus.UNVERIFIED;

  const items = [
    {
      label: 'Recommended Actions',
      value: metrics.totalActions,
      hint: `${String(metrics.actionsByAuthorization.BLOCKED_UNSAFE)} blocked`,
    },
    {
      label: 'Verified Claims',
      value: metrics.evidenceByStatus.VERIFIED,
      hint: `${String(metrics.totalEvidence)} total records`,
    },
    {
      label: 'Flagged / Unverified',
      value: unverifiedOrConflicting,
      hint: `${String(metrics.evidenceByStatus.CONFLICTING)} conflicting`,
    },
    {
      label: 'Missing Information',
      value: metrics.missingInfoCount,
      hint: `${String(metrics.epistemicByBucket.UNKNOWN_INFORMATION)} open gaps`,
    },
  ] as const;

  return (
    <section aria-label="Triage plan verification summary metrics" className="kpi-grid">
      {items.map((item) => (
        <div key={item.label} className="kpi-card">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">{item.label}</p>
          <p className="kpi-value">{item.value}</p>
          <p className="mt-1 text-xs text-slate-300">{item.hint}</p>
        </div>
      ))}
    </section>
  );
}

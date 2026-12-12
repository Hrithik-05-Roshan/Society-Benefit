import type { PlanMetricsSummary } from '@/domain/policies/plan-metrics';

function buildKpiItems(metrics: PlanMetricsSummary) {
  const unverifiedOrConflicting =
    metrics.evidenceByStatus.PARTIALLY_VERIFIED +
    metrics.evidenceByStatus.CONFLICTING +
    metrics.evidenceByStatus.UNVERIFIED;

  return [
    {
      label: 'Recommended Actions',
      value: metrics.totalActions,
      hint: `${String(metrics.actionsByAuthorization.BLOCKED_UNSAFE)} blocked`,
      cardClass: 'kpi-card--actions',
      labelClass: 'text-indigo-800',
    },
    {
      label: 'Verified Claims',
      value: metrics.evidenceByStatus.VERIFIED,
      hint: `${String(metrics.totalEvidence)} total records`,
      cardClass: 'kpi-card--verified',
      labelClass: 'text-teal-800',
    },
    {
      label: 'Flagged / Unverified',
      value: unverifiedOrConflicting,
      hint: `${String(metrics.evidenceByStatus.CONFLICTING)} conflicting`,
      cardClass: 'kpi-card--flagged',
      labelClass: 'text-amber-900',
    },
    {
      label: 'Missing Information',
      value: metrics.missingInfoCount,
      hint: `${String(metrics.epistemicByBucket.UNKNOWN_INFORMATION)} open gaps`,
      cardClass: 'kpi-card--missing',
      labelClass: 'text-rose-800',
    },
  ] as const;
}

export function PlanKpiStrip(props: { readonly metrics: PlanMetricsSummary }) {
  const items = buildKpiItems(props.metrics);

  return (
    <section aria-label="Triage plan verification summary metrics" className="kpi-grid">
      {items.map((item) => (
        <div key={item.label} className={`kpi-card ${item.cardClass}`}>
          <p className={`text-xs font-bold uppercase tracking-wide ${item.labelClass}`}>{item.label}</p>
          <p className="kpi-value">{item.value}</p>
          <p className="mt-1 text-xs font-medium text-slate-600">{item.hint}</p>
        </div>
      ))}
    </section>
  );
}

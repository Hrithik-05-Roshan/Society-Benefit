import { Activity, ShieldCheck } from 'lucide-react';
import { computePlanMetrics, type PlanMetricsSummary } from '@/domain/policies/plan-metrics';
import type { WorkspaceState } from '@/features/triage-workspace';
import type { PublicConfigSnapshot } from './workspace-types';

function resolveRiskBadgeClass(riskLevel: string): string {
  if (riskLevel === 'CRITICAL') {
    return 'status-badge status-badge--danger';
  }
  if (riskLevel === 'HIGH' || riskLevel === 'MODERATE') {
    return 'status-badge status-badge--warn';
  }
  if (riskLevel === 'LOW') {
    return 'status-badge status-badge--safe';
  }
  return 'status-badge status-badge--info';
}

function resolveInspectorSummary(state: WorkspaceState) {
  if (state.status !== 'success') {
    return {
      totalLatencyMs: 0,
      metrics: null,
      badgeClass: 'status-badge status-badge--info',
      badgeText: state.status.toUpperCase(),
    };
  }
  return {
    totalLatencyMs: state.plan.latencyMs.total,
    metrics: computePlanMetrics(state.plan),
    badgeClass: resolveRiskBadgeClass(state.plan.riskLevel),
    badgeText: state.plan.riskLevel,
  };
}

function InspectorMetricsList(props: { readonly metrics: PlanMetricsSummary; readonly totalLatencyMs: number }) {
  return (
    <dl className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-800">
      <div className="flex items-center gap-1.5">
        <dt className="text-slate-600">Actions:</dt>
        <dd className="tabular font-bold text-slate-950">{props.metrics.totalActions}</dd>
      </div>
      <div className="flex items-center gap-1.5">
        <dt className="text-slate-600">Verified:</dt>
        <dd className="tabular font-bold text-slate-950">{props.metrics.evidenceByStatus.VERIFIED}</dd>
      </div>
      <div className="flex items-center gap-1.5">
        <dt className="text-slate-600">Missing:</dt>
        <dd className="tabular font-bold text-slate-950">{props.metrics.missingInfoCount}</dd>
      </div>
      <div className="flex items-center gap-1.5">
        <dt className="text-slate-600">Speed:</dt>
        <dd className="tabular font-bold text-slate-950">{props.totalLatencyMs} ms</dd>
      </div>
    </dl>
  );
}

function RuntimeLimitsSection(props: { readonly runtimeConfig: PublicConfigSnapshot | null }) {
  const { runtimeConfig } = props;
  const attachmentText = runtimeConfig
    ? `${String(runtimeConfig.limits.maxAttachmentCount)} files / ${String(runtimeConfig.limits.maxAttachmentMb)} MB`
    : 'Up to 3 files / 4 MB';

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
      <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
        <span>{runtimeConfig?.geminiModel ?? 'Gemini Ready'}</span>
      </span>
      <span className="tabular">Max {attachmentText}</span>
    </div>
  );
}

export function WorkspaceInspector(props: {
  readonly state: WorkspaceState;
  readonly runtimeConfig: PublicConfigSnapshot | null;
  readonly searchQuery: string;
  readonly compactView: boolean;
  readonly onClearSearch: () => void;
}) {
  const { totalLatencyMs, metrics, badgeClass, badgeText } = resolveInspectorSummary(props.state);

  return (
    <aside
      aria-label="Pipeline telemetry and policy inspector"
      className="profile-card flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
          <Activity className="h-4 w-4 text-blue-700" aria-hidden="true" />
          Status
        </span>
        <span className={badgeClass}>{badgeText}</span>
        {metrics && <InspectorMetricsList metrics={metrics} totalLatencyMs={totalLatencyMs} />}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {props.searchQuery && (
          <div className="flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs text-blue-950">
            <span>
              Filter: <strong>{props.searchQuery}</strong>
            </span>
            <button
              type="button"
              onClick={props.onClearSearch}
              className="inline-flex min-h-7 min-w-11 items-center justify-center rounded px-1.5 font-semibold underline hover:bg-blue-100"
            >
              Clear
            </button>
          </div>
        )}
        {!props.compactView && <RuntimeLimitsSection runtimeConfig={props.runtimeConfig} />}
      </div>
    </aside>
  );
}

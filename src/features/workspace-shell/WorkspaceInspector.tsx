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
    <dl className="space-y-2.5 text-xs text-slate-200">
      <div className="flex justify-between">
        <dt className="text-slate-300">Actions Planned</dt>
        <dd className="tabular font-bold text-white">{props.metrics.totalActions}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-slate-300">Verified Claims</dt>
        <dd className="tabular font-bold text-white">{props.metrics.evidenceByStatus.VERIFIED}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-slate-300">Open Gaps</dt>
        <dd className="tabular font-bold text-white">{props.metrics.missingInfoCount}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-slate-300">Pipeline Latency</dt>
        <dd className="tabular font-bold text-white">{props.totalLatencyMs} ms</dd>
      </div>
    </dl>
  );
}

function RuntimeLimitsSection(props: { readonly runtimeConfig: PublicConfigSnapshot | null }) {
  const { runtimeConfig } = props;
  const attachmentText = runtimeConfig
    ? `${String(runtimeConfig.limits.maxAttachmentCount)} files / ${String(runtimeConfig.limits.maxAttachmentMb)} MB`
    : 'Up to 3 files / 4 MB';
  const rateText = runtimeConfig ? `${String(runtimeConfig.limits.rateLimitMaxRequests)} req/min` : '20 req/min';

  return (
    <div className="space-y-2 border-t border-white/15 pt-3 text-xs text-slate-300">
      <p className="inline-flex items-center gap-1.5 font-bold text-white">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        Runtime Limits
      </p>
      <p>
        Model:{' '}
        <span className="font-semibold text-white">{runtimeConfig?.geminiModel ?? 'Configured server model'}</span>
      </p>
      <p className="tabular">Attachments: {attachmentText}</p>
      <p className="tabular">Rate Limit: {rateText}</p>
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
    <aside aria-label="Pipeline telemetry and policy inspector" className="profile-card space-y-4">
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
          <Activity className="h-4 w-4 text-blue-400" aria-hidden="true" />
          Pipeline Inspector
        </span>
        <span className={badgeClass}>{badgeText}</span>
      </div>

      {props.searchQuery && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-blue-400/40 bg-blue-950/70 px-3 py-2 text-xs text-blue-100">
          <span>
            Filter: <strong className="text-white">{props.searchQuery}</strong>
          </span>
          <button
            type="button"
            onClick={props.onClearSearch}
            className="inline-flex min-h-8 min-w-11 items-center justify-center rounded px-2 py-1 font-semibold text-white underline hover:bg-white/10"
          >
            Clear
          </button>
        </div>
      )}

      {metrics && <InspectorMetricsList metrics={metrics} totalLatencyMs={totalLatencyMs} />}
      {!props.compactView && <RuntimeLimitsSection runtimeConfig={props.runtimeConfig} />}
    </aside>
  );
}

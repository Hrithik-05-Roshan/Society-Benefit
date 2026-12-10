import { AlertOctagon, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { MAX_CLARIFICATION_LENGTH } from '@/shared/validation/constants';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';
import { RiskBadge } from './RiskBadge';

export function PlanDisclosures(props: { readonly plan: VerifiedActionPlan }) {
  return (
    <div className="space-y-2">
      {props.plan.isTestFixtureResponse && (
        <p className="rounded-lg border border-amber-400/60 bg-amber-950/75 px-3 py-2 text-xs font-semibold text-amber-100">
          Test Fixture Mode Active: Extraction produced by local deterministic test fixtures, not a live Gemini API
          call.
        </p>
      )}
      {props.plan.isSyntheticDemo && (
        <p className="rounded-lg border border-blue-400/60 bg-blue-950/75 px-3 py-2 text-xs font-semibold text-blue-100">
          Demonstration Data (Synthetic): Names, notes, and scenarios shown are synthetic examples.
        </p>
      )}
      {props.plan.promptInjectionBlocked && (
        <p className="rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-slate-100">
          Security Guard Active: Instruction-override phrasing in untrusted input was isolated and ignored.
        </p>
      )}
    </div>
  );
}

export function SafetyBannerCard(props: { readonly banner: VerifiedActionPlan['immediateSafetyBanner'] }) {
  if (!props.banner) {
    return null;
  }
  return (
    <section
      aria-label="Immediate safety escalation"
      className="rounded-xl border-2 border-red-400 bg-red-950/85 p-4 text-red-100"
    >
      <div className="flex items-start gap-3">
        <AlertOctagon className="mt-0.5 h-6 w-6 shrink-0 text-red-300" aria-hidden="true" />
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">{props.banner.headline}</h3>
          <p className="text-sm">{props.banner.instructions}</p>
          <ul className="space-y-1 text-sm font-semibold text-white">
            {props.banner.emergencyContacts.map((c) => (
              <li key={c.number}>
                {c.label}: <span className="underline">{c.number}</span> ({c.scope})
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function SummaryCard(props: { readonly plan: VerifiedActionPlan }) {
  return (
    <section aria-labelledby="summary-heading" className="cb-cmd-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="summary-heading" className="font-editorial text-2xl text-white">
          2. Structured Intent &amp; Risk Assessment
        </h3>
        <RiskBadge level={props.plan.riskLevel} />
      </div>
      <p className="text-sm font-medium text-white">{props.plan.situationSummary}</p>
      <p className="text-sm text-slate-200">
        <span className="font-semibold text-white">Inferred Intent:</span> {props.plan.primaryIntent}
      </p>
      <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
        {props.plan.riskRationale.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
    </section>
  );
}

export function ClarifyForm(props: {
  readonly isLoading: boolean;
  readonly onClarify: (clarifications: string) => void;
}) {
  const [text, setText] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim().length > 0) {
          props.onClarify(text.trim());
          setText('');
        }
      }}
      className="cb-cmd-card space-y-2.5"
    >
      <label htmlFor="clarification-input" className="block text-sm font-semibold text-white">
        Provide Missing Details &amp; Re-Verify
      </label>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <input
          id="clarification-input"
          type="text"
          maxLength={MAX_CLARIFICATION_LENGTH}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
          }}
          placeholder="Add dosage times, exact intersection, or utility provider name..."
          className="cb-cmd-input min-h-10 flex-1"
        />
        <button
          type="submit"
          disabled={props.isLoading || text.trim().length === 0}
          className="muse-cta-white border-0 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Re-Verify Plan
        </button>
      </div>
    </form>
  );
}

export function LimitationsCard(props: { readonly plan: VerifiedActionPlan }) {
  return (
    <section aria-labelledby="limits-heading" className="cb-cmd-subcard p-4 text-xs text-slate-300">
      <h3 id="limits-heading" className="font-bold text-white">
        Important Limitations &amp; Telemetry
      </h3>
      <ul className="mt-1.5 list-disc space-y-1 pl-4">
        {props.plan.importantLimitations.map((lim) => (
          <li key={lim}>{lim}</li>
        ))}
      </ul>
      <p className="mt-2 font-mono text-slate-300">
        Model: {props.plan.modelUsed} · Total Latency: {props.plan.latencyMs.total} ms (Extraction:{' '}
        {props.plan.latencyMs.extraction} ms, Verification: {props.plan.latencyMs.verification} ms)
      </p>
    </section>
  );
}

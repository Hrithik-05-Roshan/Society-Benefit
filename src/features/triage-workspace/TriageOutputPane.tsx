'use client';

import { AlertTriangle, FileCheck2 } from 'lucide-react';
import { ActionPlanView } from '@/features/action-plan';
import type { WorkspaceState } from './triage-api-client';

function IdleOutputPrompt() {
  return (
    <section
      aria-labelledby="empty-state-heading"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-600"
    >
      <div className="flex items-center gap-2">
        <FileCheck2 className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <h2 id="empty-state-heading" className="font-semibold text-slate-900">
          Verified Action Output Will Appear Here
        </h2>
      </div>
      <span>Submit karte hi clean Page 2 Report khulega.</span>
    </section>
  );
}

function ErrorAlertCard(props: {
  readonly message: string;
  readonly guidance: string;
  readonly retryable: boolean;
  readonly onRetry: () => void;
}) {
  return (
    <section role="alert" className="space-y-3 rounded-xl border-2 border-red-700 bg-red-50 p-6 text-red-950">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-base font-bold">{props.message}</h2>
          <p className="text-sm">{props.guidance}</p>
        </div>
      </div>
      {props.retryable && (
        <button
          type="button"
          onClick={props.onRetry}
          className="inline-flex min-h-10 items-center rounded-full bg-red-800 px-5 py-2 text-sm font-semibold text-white hover:bg-red-900"
        >
          Retry Verification
        </button>
      )}
    </section>
  );
}

export function TriageOutputPane(props: {
  readonly state: WorkspaceState;
  readonly onRetry: () => void;
  readonly onClarify: (clarifications: string) => void;
}) {
  if (props.state.status === 'idle') {
    return <IdleOutputPrompt />;
  }
  if (props.state.status === 'loading') {
    return (
      <section
        aria-label="Processing triage request"
        className="cb-cmd-card border-blue-200 bg-blue-50 p-6 text-blue-950"
      >
        <h2 className="font-editorial text-xl">Thoda ruko — Rules &amp; Public Alerts Check Ho Rahe Hain...</h2>
        <p className="mt-2 text-sm text-blue-900">
          Aapki details safety rules, FDA drug labels, aur live weather alerts ke saath match ki ja rahi hain.
        </p>
      </section>
    );
  }
  if (props.state.status === 'error') {
    return (
      <ErrorAlertCard
        message={props.state.message}
        guidance={props.state.guidance}
        retryable={props.state.retryable}
        onRetry={props.onRetry}
      />
    );
  }
  return (
    <ActionPlanView
      key={props.state.plan.requestId}
      plan={props.state.plan}
      isLoading={false}
      onClarify={props.onClarify}
    />
  );
}

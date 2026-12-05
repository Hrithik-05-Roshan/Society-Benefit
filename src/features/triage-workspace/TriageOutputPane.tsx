'use client';

import { AlertTriangle, ArrowRight } from 'lucide-react';
import { ActionPlanView } from '@/features/action-plan';
import type { WorkspaceState } from './triage-api-client';

function IdleStateCard() {
  const steps = [
    '1. Input Capture & Signature Check',
    '2. Unicode & Safety Normalization',
    '3. Gemini Structured Extraction',
    '4. OpenFDA, NWS & Rule Verification',
    '5. Conservative Risk Classification',
    '6. Policy-Filtered Safe Actions',
  ];
  return (
    <section
      aria-labelledby="empty-state-heading"
      className="rounded-xl border border-slate-300 bg-white p-6"
    >
      <h2 id="empty-state-heading" className="text-lg font-bold text-slate-950">
        Verified Action Output Will Appear Here
      </h2>
      <p className="mt-2 text-sm text-slate-700">
        Submit messy real-world text, voice transcripts, or document/photo evidence on the left (or
        select a synthetic scenario) to run the 6-stage pipeline:
      </p>
      <ol className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
        {steps.map((step) => (
          <li
            key={step}
            className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-900"
          >
            <ArrowRight className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
            <span>{step}</span>
          </li>
        ))}
      </ol>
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
    <section
      role="alert"
      className="space-y-3 rounded-xl border-2 border-red-700 bg-red-50 p-5 text-red-950"
    >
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
          className="inline-flex min-h-10 items-center rounded-md bg-red-800 px-4 py-2 text-sm font-semibold text-white hover:bg-red-900"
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
    return <IdleStateCard />;
  }
  if (props.state.status === 'loading') {
    return (
      <section
        aria-label="Processing triage request"
        className="rounded-xl border border-blue-300 bg-blue-50 p-6 text-blue-950"
      >
        <h2 className="text-lg font-bold">Processing &amp; Verifying Evidence...</h2>
        <p className="mt-2 text-sm">
          Extracting structured entities with Gemini and cross-checking safety rules and public data
          sources.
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

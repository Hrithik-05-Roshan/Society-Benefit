'use client';

import { AlertTriangle, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { ActionPlanView } from '@/features/action-plan';
import type { WorkspaceState } from './triage-api-client';

const IDLE_DOMAIN_PREVIEWS = [
  {
    title: 'Polypharmacy & Symptoms',
    tag: 'OpenFDA Check',
    src: '/images/triage-medical.jpg',
    alt: 'Prescription pill bottles for medication interaction verification',
  },
  {
    title: 'Storm & Flood Hazards',
    tag: 'NWS + Open-Meteo',
    src: '/images/triage-weather.jpg',
    alt: 'Flooded roadway with emergency rescue boat response',
  },
  {
    title: 'Utility & Caregiver Aid',
    tag: '211 Lifeline Gate',
    src: '/images/triage-civic.jpg',
    alt: 'Utility crews restoring residential power distribution lines',
  },
] as const;

function DomainPreviewStrip() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {IDLE_DOMAIN_PREVIEWS.map((item) => (
        <div key={item.title} className="cb-cmd-subcard overflow-hidden">
          <div className="aspect-[16/10] overflow-hidden bg-black">
            <Image src={item.src} alt={item.alt} width={480} height={300} className="h-full w-full object-cover" />
          </div>
          <div className="p-2.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-blue-300">{item.tag}</p>
            <p className="text-xs font-bold text-white">{item.title}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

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
    <section aria-labelledby="empty-state-heading" className="cb-cmd-card">
      <p className="font-mono text-xs uppercase tracking-widest text-slate-300">Ready for Triage Verification</p>
      <h2 id="empty-state-heading" className="font-editorial mt-1 text-3xl text-white">
        Verified Action Output Will Appear Here
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        Submit messy real-world text, voice transcripts, or document/photo evidence on the left (or select a synthetic
        scenario) to run the 6-stage pipeline:
      </p>
      <ol className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
        {steps.map((step) => (
          <li key={step} className="cb-cmd-subcard flex items-center gap-2 px-3 py-2.5 font-medium text-slate-100">
            <ArrowRight className="h-4 w-4 shrink-0 text-blue-300" aria-hidden="true" />
            <span>{step}</span>
          </li>
        ))}
      </ol>
      <DomainPreviewStrip />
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
    <section role="alert" className="space-y-3 rounded-xl border-2 border-red-400 bg-red-950/85 p-5 text-red-100">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-base font-bold text-white">{props.message}</h2>
          <p className="text-sm">{props.guidance}</p>
        </div>
      </div>
      {props.retryable && (
        <button type="button" onClick={props.onRetry} className="muse-cta-white border-0">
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
        className="rounded-xl border border-blue-400/50 bg-blue-950/75 p-6 text-white"
      >
        <h2 className="font-editorial text-2xl text-white">Processing &amp; Verifying Evidence...</h2>
        <p className="mt-2 text-sm text-blue-200">
          Extracting structured entities with Gemini and cross-checking safety rules and public data sources.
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

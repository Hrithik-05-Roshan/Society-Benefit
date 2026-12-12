'use client';

import { AlertTriangle } from 'lucide-react';
import Image from 'next/image';
import { ActionPlanView } from '@/features/action-plan';
import type { WorkspaceState } from './triage-api-client';

const IDLE_DOMAIN_PREVIEWS = [
  {
    title: 'Medications & Symptoms',
    tag: 'FDA Warnings',
    src: '/images/triage-medical.jpg',
    alt: 'Prescription pill bottles for medication interaction verification',
  },
  {
    title: 'Storm & Flood Hazards',
    tag: 'Live Weather',
    src: '/images/triage-weather.jpg',
    alt: 'Flooded roadway with emergency rescue boat response',
  },
  {
    title: 'Power & Home Aid',
    tag: '211 Lifeline',
    src: '/images/triage-civic.jpg',
    alt: 'Utility crews restoring residential power distribution lines',
  },
] as const;

function DomainPreviewStrip() {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
      {IDLE_DOMAIN_PREVIEWS.map((item) => (
        <div key={item.title} className="cb-cmd-subcard overflow-hidden">
          <div className="aspect-[16/10] overflow-hidden bg-slate-100">
            <Image src={item.src} alt={item.alt} width={480} height={300} className="h-full w-full object-cover" />
          </div>
          <div className="p-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">{item.tag}</p>
            <p className="text-xs font-bold text-slate-950">{item.title}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function IdleStateCard() {
  return (
    <section aria-labelledby="empty-state-heading" className="cb-cmd-card">
      <h2 id="empty-state-heading" className="font-editorial text-xl text-slate-950">
        2. Verified Action Output Will Appear Here
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
        Fill out the form on the left (or click any quick example) to get urgent safety warnings, FDA and weather fact
        checks, and a clear checklist you can save.
      </p>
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
    <section role="alert" className="space-y-3 rounded-xl border-2 border-red-700 bg-red-50 p-5 text-red-950">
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
          className="inline-flex min-h-10 items-center rounded-full bg-red-800 px-4 py-2 text-sm font-semibold text-white hover:bg-red-900"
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
        <h2 className="font-editorial text-xl">Checking Safety Rules &amp; Public Alerts...</h2>
        <p className="mt-2 text-sm">Reviewing your details against safety rules, FDA labels, and weather alerts.</p>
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

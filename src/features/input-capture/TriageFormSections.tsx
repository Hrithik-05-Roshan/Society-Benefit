'use client';

import { AlertOctagon, Loader2, ShieldCheck, X } from 'lucide-react';
import { useMemo } from 'react';
import { detectImmediateRedFlags } from '@/domain/policies/emergency-prescreen';
import { MAX_INPUT_TEXT_LENGTH, MAX_LOCATION_LENGTH } from '@/shared/validation/constants';
import { SYNTHETIC_DEMO_SCENARIOS, type DemoScenario } from './demo-scenarios';

export function ScenarioSelector(props: { readonly onSelect: (scenario: DemoScenario) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
        Quick Examples (Click to Try)
      </legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {SYNTHETIC_DEMO_SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            onClick={() => {
              props.onSelect(scenario);
            }}
            className="cb-cmd-subcard min-h-10 cursor-pointer px-3 py-2 text-left text-xs font-semibold text-slate-900 hover:border-blue-700 hover:bg-blue-50"
          >
            <span className="block text-[11px] font-semibold text-blue-700">{scenario.badge}</span>
            <span className="mt-0.5 block leading-snug text-slate-950">{scenario.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function LocalEmergencyNotice(props: { readonly narrative: string }) {
  const preScreen = useMemo(() => detectImmediateRedFlags(props.narrative), [props.narrative]);
  if (!preScreen.hasCriticalRedFlag) {
    return null;
  }
  return (
    <div role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-3.5 text-red-950">
      <div className="flex items-start gap-2.5">
        <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
        <div className="space-y-1 text-sm">
          <p className="font-bold">Immediate Emergency Warning Detected</p>
          <p>{preScreen.reasons.join(' ')}</p>
          <p className="font-semibold">
            Do not wait for AI analysis if someone is in danger:{' '}
            {preScreen.recommendedContacts.map((c) => `${c.label}: ${c.number}`).join(' | ')}
          </p>
        </div>
      </div>
    </div>
  );
}

export function NarrativeTextField(props: { readonly rawText: string; readonly onChangeText: (next: string) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="raw-narrative-input" className="text-sm font-semibold text-slate-900">
          What happened? (Messy notes, symptoms, or notice text)
        </label>
        <span className="tabular font-mono text-xs text-slate-600">
          {props.rawText.length}/{MAX_INPUT_TEXT_LENGTH}
        </span>
      </div>
      <textarea
        id="raw-narrative-input"
        rows={4}
        maxLength={MAX_INPUT_TEXT_LENGTH}
        value={props.rawText}
        onChange={(e) => {
          props.onChangeText(e.target.value);
        }}
        placeholder="Example: Elderly parent took Warfarin and Ibuprofen, feeling dizzy... OR 48-hour power shutoff notice... OR flooded road near..."
        className="cb-cmd-input"
      />
    </div>
  );
}

export function LocationHintField(props: {
  readonly locationHint: string;
  readonly onChangeLocation: (next: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="location-hint-input" className="text-sm font-semibold text-slate-900">
        City / State or Area Context (Optional)
      </label>
      <input
        id="location-hint-input"
        type="text"
        maxLength={MAX_LOCATION_LENGTH}
        value={props.locationHint}
        onChange={(e) => {
          props.onChangeLocation(e.target.value);
        }}
        placeholder="e.g., Austin, TX"
        className="cb-cmd-input min-h-10"
      />
      <span className="field-caption">Used only to query public NWS weather alerts and Open-Meteo forecasts.</span>
    </div>
  );
}

function SubmitActionButton(props: { readonly isLoading: boolean; readonly disabled: boolean }) {
  return (
    <button
      type="submit"
      disabled={props.isLoading || props.disabled}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-600"
    >
      {props.isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Verifying &amp; Assessing...
        </>
      ) : (
        <>
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Analyze &amp; Verify Actions
        </>
      )}
    </button>
  );
}

export function TriageFormActions(props: {
  readonly isLoading: boolean;
  readonly hasAnyContent: boolean;
  readonly hasLocation: boolean;
  readonly onCancel: () => void;
  readonly onReset: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      <SubmitActionButton isLoading={props.isLoading} disabled={!props.hasAnyContent} />
      {props.isLoading ? (
        <button type="button" onClick={props.onCancel} className="cb-cmd-btn">
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel Request
        </button>
      ) : (
        <button
          type="button"
          onClick={props.onReset}
          disabled={!props.hasAnyContent && !props.hasLocation}
          className="cb-cmd-btn"
        >
          Clear Form
        </button>
      )}
    </div>
  );
}

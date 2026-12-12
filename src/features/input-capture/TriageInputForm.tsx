'use client';

import type { ClientAttachmentDraft } from './attachment-utils';
import { AttachmentDropzone } from './AttachmentDropzone';
import type { DemoScenario } from './demo-scenarios';
import {
  InputEntryGuideBox,
  LocalEmergencyNotice,
  LocationHintField,
  NarrativeTextField,
  ScenarioSelector,
  TriageFormActions,
} from './TriageFormSections';
import { VoiceInputControl } from './VoiceInputControl';

export interface TriageFormValues {
  readonly rawText: string;
  readonly voiceTranscript: string;
  readonly locationHint: string;
  readonly attachments: readonly ClientAttachmentDraft[];
  readonly isSyntheticDemo: boolean;
}

export interface TriageInputFormProps {
  readonly values: TriageFormValues;
  readonly isLoading: boolean;
  readonly clientError: string | null;
  readonly onChange: (next: TriageFormValues) => void;
  readonly onAddAttachments: (drafts: readonly ClientAttachmentDraft[], batchError: string | null) => void;
  readonly onRemoveAttachment: (id: string) => void;
  readonly onClientError: (message: string | null) => void;
  readonly onApplyScenario: (scenario: DemoScenario) => void;
  readonly onSubmit: () => void;
  readonly onCancel: () => void;
  readonly onReset: () => void;
}

function IntakeHeader() {
  return (
    <div className="space-y-1 border-b border-slate-200 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="intake-heading" className="font-editorial text-xl text-slate-950 sm:text-2xl">
          1. Situation Intake (Input Form)
        </h2>
        <span className="status-badge status-badge--info">Page 1 of 2</span>
      </div>
      <p className="text-sm text-slate-600">
        Apni situation simple shabdon mein likhein, voice se bolein, ya photo/PDF attach karein — system safety rules
        aur public alerts verify karega.
      </p>
    </div>
  );
}

function hasAnyInputValue(values: TriageFormValues): boolean {
  return Boolean(values.rawText.trim() || values.voiceTranscript.trim() || values.attachments.length);
}

function TriageFormFields(
  props: Pick<
    TriageInputFormProps,
    'values' | 'onChange' | 'onAddAttachments' | 'onRemoveAttachment' | 'onClientError'
  >,
) {
  const updateField = (key: 'rawText' | 'voiceTranscript' | 'locationHint', val: string) => {
    props.onClientError(null);
    props.onChange({ ...props.values, [key]: val, isSyntheticDemo: false });
  };
  return (
    <>
      <NarrativeTextField
        rawText={props.values.rawText}
        onChangeText={(v) => {
          updateField('rawText', v);
        }}
      />
      <VoiceInputControl
        transcript={props.values.voiceTranscript}
        onTranscriptChange={(v) => {
          updateField('voiceTranscript', v);
        }}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <LocationHintField
          locationHint={props.values.locationHint}
          onChangeLocation={(v) => {
            updateField('locationHint', v);
          }}
        />
        <AttachmentDropzone
          attachments={props.values.attachments}
          onAddAttachments={props.onAddAttachments}
          onRemoveAttachment={props.onRemoveAttachment}
          onError={props.onClientError}
        />
      </div>
    </>
  );
}

function TriageFormBody(props: TriageInputFormProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit();
      }}
      className="space-y-5"
    >
      <TriageFormFields
        values={props.values}
        onChange={props.onChange}
        onAddAttachments={props.onAddAttachments}
        onRemoveAttachment={props.onRemoveAttachment}
        onClientError={props.onClientError}
      />
      {props.clientError && (
        <p role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
          {props.clientError}
        </p>
      )}
      <TriageFormActions
        isLoading={props.isLoading}
        hasAnyContent={hasAnyInputValue(props.values)}
        hasLocation={props.values.locationHint.length > 0}
        onCancel={props.onCancel}
        onReset={props.onReset}
      />
    </form>
  );
}

export function TriageInputForm(props: TriageInputFormProps) {
  return (
    <section aria-labelledby="intake-heading" className="cb-cmd-card">
      <IntakeHeader />
      <div className="mt-4 space-y-5">
        <InputEntryGuideBox />
        <ScenarioSelector onSelect={props.onApplyScenario} />
        <LocalEmergencyNotice narrative={`${props.values.rawText} ${props.values.voiceTranscript}`} />
        <TriageFormBody {...props} />
      </div>
    </section>
  );
}

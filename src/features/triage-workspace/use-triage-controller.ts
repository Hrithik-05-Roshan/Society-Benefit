'use client';

import { useEffect, useRef, useState } from 'react';
import {
  mergeAttachmentDrafts,
  revokeAttachmentPreviews,
  type ClientAttachmentDraft,
  type DemoScenario,
  type TriageFormValues,
} from '@/features/input-capture';
import { performTriageCall, type WorkspaceState } from './triage-api-client';

const EMPTY_FORM: TriageFormValues = {
  rawText: '',
  voiceTranscript: '',
  locationHint: '',
  attachments: [],
  isSyntheticDemo: false,
};

function buildScenarioForm(scenario: DemoScenario): TriageFormValues {
  return {
    rawText: scenario.rawText,
    voiceTranscript: scenario.voiceTranscript,
    locationHint: scenario.locationHint,
    attachments: [],
    isSyntheticDemo: true,
  };
}

async function executeControllerAnalysis(params: {
  readonly formValues: TriageFormValues;
  readonly clarifications: string | undefined;
  readonly abortRef: React.RefObject<AbortController | null>;
  readonly setClientError: (val: string | null) => void;
  readonly setState: (val: WorkspaceState) => void;
  readonly setLiveStatus: (val: string) => void;
}) {
  params.abortRef.current?.abort();
  const controller = new AbortController();
  params.abortRef.current = controller;
  params.setClientError(null);
  params.setState({ status: 'loading' });
  params.setLiveStatus('Analyzing input with Gemini and verifying safety rules.');
  const outcome = await performTriageCall({
    values: params.formValues,
    signal: controller.signal,
    ...(params.clarifications ? { clarifications: params.clarifications } : {}),
  });
  if (params.abortRef.current !== controller) {
    return;
  }
  params.setState(outcome.nextState);
  params.setLiveStatus(outcome.statusText);
}

function useLifecycleRefs(formValues: TriageFormValues) {
  const abortRef = useRef<AbortController | null>(null);
  const formValuesRef = useRef<TriageFormValues>(formValues);
  const lastClarificationsRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    formValuesRef.current = formValues;
  }, [formValues]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      revokeAttachmentPreviews(formValuesRef.current.attachments);
    },
    [],
  );

  return { abortRef, formValuesRef, lastClarificationsRef };
}

function useFormOps(
  formValuesRef: React.RefObject<TriageFormValues>,
  setFormValues: (next: TriageFormValues) => void,
  setClientError: (msg: string | null) => void,
) {
  const commitFormValues = (next: TriageFormValues) => {
    formValuesRef.current = next;
    setFormValues(next);
  };

  const addAttachments = (drafts: readonly ClientAttachmentDraft[], batchError: string | null) => {
    const current = formValuesRef.current;
    const merged = mergeAttachmentDrafts(current.attachments, drafts);
    commitFormValues({ ...current, attachments: merged.next, isSyntheticDemo: false });
    setClientError(merged.error ?? batchError);
  };

  const removeAttachment = (id: string) => {
    const current = formValuesRef.current;
    const target = current.attachments.find((item) => item.id === id);
    if (target) {
      revokeAttachmentPreviews([target]);
    }
    commitFormValues({
      ...current,
      attachments: current.attachments.filter((item) => item.id !== id),
      isSyntheticDemo: false,
    });
  };

  return { commitFormValues, addAttachments, removeAttachment };
}

interface ControllerActionDeps {
  readonly abortRef: React.RefObject<AbortController | null>;
  readonly formValuesRef: React.RefObject<TriageFormValues>;
  readonly lastClarificationsRef: React.RefObject<string | undefined>;
  readonly commitFormValues: (next: TriageFormValues) => void;
  readonly setClientError: (msg: string | null) => void;
  readonly setState: (val: WorkspaceState) => void;
  readonly setLiveStatus: (val: string) => void;
}

function resetControllerState(
  deps: ControllerActionDeps,
  nextForm: TriageFormValues,
  statusMessage: string,
) {
  deps.abortRef.current?.abort();
  deps.abortRef.current = null;
  deps.lastClarificationsRef.current = undefined;
  revokeAttachmentPreviews(deps.formValuesRef.current.attachments);
  deps.commitFormValues(nextForm);
  deps.setClientError(null);
  deps.setState({ status: 'idle' });
  deps.setLiveStatus(statusMessage);
}

function buildControllerActions(deps: ControllerActionDeps) {
  const runAnalysis = (clarifications?: string) => {
    deps.lastClarificationsRef.current = clarifications;
    return executeControllerAnalysis({
      formValues: deps.formValuesRef.current,
      clarifications,
      abortRef: deps.abortRef,
      setClientError: deps.setClientError,
      setState: deps.setState,
      setLiveStatus: deps.setLiveStatus,
    });
  };
  return {
    runAnalysis,
    retry: () => runAnalysis(deps.lastClarificationsRef.current),
    cancel: () => deps.abortRef.current?.abort(),
    reset: () => {
      resetControllerState(deps, EMPTY_FORM, 'Cleared triage form.');
    },
    applyScenario: (s: DemoScenario) => {
      resetControllerState(deps, buildScenarioForm(s), `Loaded synthetic scenario: ${s.label}.`);
    },
  };
}

export function useTriageController() {
  const [formValues, setFormValues] = useState<TriageFormValues>(EMPTY_FORM);
  const [clientError, setClientError] = useState<string | null>(null);
  const [state, setState] = useState<WorkspaceState>({ status: 'idle' });
  const [liveStatus, setLiveStatus] = useState('Ready for unstructured input.');
  const { abortRef, formValuesRef, lastClarificationsRef } = useLifecycleRefs(formValues);
  const ops = useFormOps(formValuesRef, setFormValues, setClientError);
  const actions = buildControllerActions({
    abortRef,
    formValuesRef,
    lastClarificationsRef,
    commitFormValues: ops.commitFormValues,
    setClientError,
    setState,
    setLiveStatus,
  });
  return { formValues, ...ops, clientError, setClientError, state, liveStatus, ...actions };
}

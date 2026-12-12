'use client';

import { ArrowLeft, RotateCcw } from 'lucide-react';
import { TriageInputForm } from '@/features/input-capture';
import { TriageOutputPane } from './TriageOutputPane';
import type { useTriageController } from './use-triage-controller';

export type TriageController = ReturnType<typeof useTriageController>;

function ReportNavigationBar(props: {
  readonly isLoading: boolean;
  readonly onBackToForm: () => void;
  readonly onCancel: () => void;
  readonly onClearAll: () => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
      <button type="button" onClick={props.onBackToForm} className="btn-ghost">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Edit Input / Wapas Jao
      </button>
      <div className="flex items-center gap-2">
        <span className="status-badge status-badge--info">Page 2 · Evaluated Report</span>
        {props.isLoading ? (
          <button type="button" onClick={props.onCancel} className="cb-cmd-btn">
            Cancel Request
          </button>
        ) : (
          <button type="button" onClick={props.onClearAll} className="cb-cmd-btn">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Form
          </button>
        )}
      </div>
    </div>
  );
}

export function ReportSheetView(props: {
  readonly ctrl: TriageController;
  readonly onBackToForm: () => void;
  readonly onClearAll: () => void;
  readonly onExitEditMode: () => void;
}) {
  return (
    <div className="space-y-4">
      <ReportNavigationBar
        isLoading={props.ctrl.state.status === 'loading'}
        onBackToForm={props.onBackToForm}
        onCancel={props.ctrl.cancel}
        onClearAll={props.onClearAll}
      />
      <TriageOutputPane
        state={props.ctrl.state}
        onRetry={() => {
          props.onExitEditMode();
          void props.ctrl.retry();
        }}
        onClarify={(clarifications) => {
          props.onExitEditMode();
          void props.ctrl.runAnalysis(clarifications);
        }}
      />
    </div>
  );
}

export function InputSheetView(props: {
  readonly ctrl: TriageController;
  readonly onExitEditMode: () => void;
  readonly onResetAll: () => void;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <TriageInputForm
        values={props.ctrl.formValues}
        isLoading={props.ctrl.state.status === 'loading'}
        clientError={props.ctrl.clientError}
        onChange={props.ctrl.commitFormValues}
        onAddAttachments={props.ctrl.addAttachments}
        onRemoveAttachment={props.ctrl.removeAttachment}
        onClientError={props.ctrl.setClientError}
        onApplyScenario={props.ctrl.applyScenario}
        onSubmit={() => {
          props.onExitEditMode();
          void props.ctrl.runAnalysis();
        }}
        onCancel={props.ctrl.cancel}
        onReset={props.onResetAll}
      />
      <TriageOutputPane
        state={{ status: 'idle' }}
        onRetry={() => {
          void props.ctrl.retry();
        }}
        onClarify={(clarifications) => {
          void props.ctrl.runAnalysis(clarifications);
        }}
      />
    </div>
  );
}

'use client';

import { TriageInputForm } from '@/features/input-capture';
import { TriageOutputPane } from './TriageOutputPane';
import { useTriageController } from './use-triage-controller';

export type TriageController = ReturnType<typeof useTriageController>;

export function TriageWorkspace(props?: { readonly controller?: TriageController }) {
  const internalCtrl = useTriageController();
  const ctrl = props?.controller ?? internalCtrl;

  return (
    <div className="space-y-6">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {ctrl.liveStatus}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        <div className="xl:col-span-6">
          <TriageInputForm
            values={ctrl.formValues}
            isLoading={ctrl.state.status === 'loading'}
            clientError={ctrl.clientError}
            onChange={ctrl.commitFormValues}
            onAddAttachments={ctrl.addAttachments}
            onRemoveAttachment={ctrl.removeAttachment}
            onClientError={ctrl.setClientError}
            onApplyScenario={ctrl.applyScenario}
            onSubmit={() => {
              void ctrl.runAnalysis();
            }}
            onCancel={ctrl.cancel}
            onReset={ctrl.reset}
          />
        </div>
        <div className="xl:col-span-6">
          <TriageOutputPane
            state={ctrl.state}
            onRetry={() => {
              void ctrl.retry();
            }}
            onClarify={(clarifications) => {
              void ctrl.runAnalysis(clarifications);
            }}
          />
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { InputSheetView, ReportSheetView, type TriageController } from './TriageSheetViews';
import { useTriageController } from './use-triage-controller';

export type { TriageController };

export function TriageWorkspace(props?: { readonly controller?: TriageController }) {
  const internalCtrl = useTriageController();
  const ctrl = props?.controller ?? internalCtrl;
  const [editingInput, setEditingInput] = useState(false);

  const showReportPage = ctrl.state.status !== 'idle' && !editingInput;
  const resetAll = () => {
    setEditingInput(false);
    ctrl.reset();
  };
  const exitEditMode = () => {
    setEditingInput(false);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {ctrl.liveStatus}
      </div>

      {showReportPage ? (
        <ReportSheetView
          ctrl={ctrl}
          onBackToForm={() => {
            setEditingInput(true);
          }}
          onClearAll={resetAll}
          onExitEditMode={exitEditMode}
        />
      ) : (
        <InputSheetView ctrl={ctrl} onExitEditMode={exitEditMode} onResetAll={resetAll} />
      )}
    </div>
  );
}

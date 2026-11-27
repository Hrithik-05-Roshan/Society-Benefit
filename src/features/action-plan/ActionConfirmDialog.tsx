'use client';

import { Download, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { RiskLevel, VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

function triggerJsonDownload(plan: VerifiedActionPlan, confirmedIds: readonly string[]) {
  const exportPayload = {
    exportedAt: new Date().toISOString(),
    humanConfirmedActionIds: confirmedIds,
    plan,
  };
  const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `civicbridge-brief-${plan.requestId.slice(0, 8)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function useDialogEscape(
  open: boolean,
  onClose: () => void,
  focusTarget: React.RefObject<HTMLButtonElement | null>,
) {
  useEffect(() => {
    if (!open) {
      return;
    }
    focusTarget.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, focusTarget]);
}

function DialogBodyAndActions(props: {
  readonly riskLevel: RiskLevel;
  readonly confirmedCount: number;
  readonly onClose: () => void;
  readonly onDownload: () => void;
}) {
  return (
    <>
      <p id="confirm-dialog-desc" className="mt-2 text-sm text-slate-700">
        By exporting this brief, you confirm that you have reviewed the verification evidence,
        missing details, and safety limitations. CivicBridge does not transmit this brief
        automatically.
      </p>
      <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
        <p>
          <span className="font-semibold">Risk Level:</span> {props.riskLevel}
        </p>
        <p className="mt-1">
          <span className="font-semibold">Confirmed Checkpoints:</span> {props.confirmedCount}{' '}
          selected
        </p>
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={props.onClose}
          className="min-h-10 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={props.onDownload}
          className="inline-flex min-h-10 items-center gap-2 rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download Action Brief (JSON)
        </button>
      </div>
    </>
  );
}

function DialogModalShell(props: { readonly children: React.ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        className="w-full max-w-lg rounded-xl border border-slate-300 bg-white p-6 shadow-xl"
      >
        {props.children}
      </div>
    </div>
  );
}

export function ActionConfirmDialog(props: {
  readonly open: boolean;
  readonly plan: VerifiedActionPlan;
  readonly confirmedActionIds: readonly string[];
  readonly onClose: () => void;
  readonly onExportConfirmed: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  useDialogEscape(props.open, props.onClose, closeButtonRef);
  if (!props.open) {
    return null;
  }
  return (
    <DialogModalShell>
      <div className="flex items-start justify-between gap-4">
        <h3 id="confirm-dialog-title" className="text-lg font-bold text-slate-950">
          Confirm &amp; Export Verified Action Brief
        </h3>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={props.onClose}
          aria-label="Close confirmation dialog"
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <DialogBodyAndActions
        riskLevel={props.plan.riskLevel}
        confirmedCount={props.confirmedActionIds.length}
        onClose={props.onClose}
        onDownload={() => {
          triggerJsonDownload(props.plan, props.confirmedActionIds);
          props.onExportConfirmed();
        }}
      />
    </DialogModalShell>
  );
}

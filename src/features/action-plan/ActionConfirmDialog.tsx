'use client';

import { Download, X } from 'lucide-react';
import { useRef } from 'react';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';
import { triggerCsvDownload, triggerJsonDownload, useDialogKeyboard } from './confirm-dialog-helpers';

function DialogActionButtons(props: {
  readonly plan: VerifiedActionPlan;
  readonly confirmedActionIds: readonly string[];
  readonly onClose: () => void;
  readonly onExportConfirmed: () => void;
}) {
  return (
    <div className="mt-5 flex flex-wrap justify-end gap-3">
      <button type="button" onClick={props.onClose} className="cb-cmd-btn">
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          triggerCsvDownload(props.plan, props.confirmedActionIds);
          props.onExportConfirmed();
        }}
        className="cb-cmd-btn"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Export CSV
      </button>
      <button
        type="button"
        onClick={() => {
          triggerJsonDownload(props.plan, props.confirmedActionIds);
          props.onExportConfirmed();
        }}
        className="muse-cta-white border-0"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Download Action Brief (JSON)
      </button>
    </div>
  );
}

function DialogBodyAndActions(props: {
  readonly plan: VerifiedActionPlan;
  readonly confirmedActionIds: readonly string[];
  readonly onClose: () => void;
  readonly onExportConfirmed: () => void;
}) {
  return (
    <>
      <p id="confirm-dialog-desc" className="mt-2 text-sm text-slate-300">
        By exporting this brief, you confirm that you have reviewed the verification evidence, missing details, and
        safety limitations. CivicBridge does not transmit this brief automatically.
      </p>
      <div className="cb-cmd-subcard mt-4 p-3 text-xs text-slate-200">
        <p>
          <span className="font-semibold text-white">Risk Level:</span> {props.plan.riskLevel}
        </p>
        <p className="mt-1">
          <span className="font-semibold text-white">Confirmed Checkpoints:</span> {props.confirmedActionIds.length}{' '}
          selected
        </p>
      </div>
      <DialogActionButtons
        plan={props.plan}
        confirmedActionIds={props.confirmedActionIds}
        onClose={props.onClose}
        onExportConfirmed={props.onExportConfirmed}
      />
    </>
  );
}

interface ActionConfirmDialogProps {
  readonly open: boolean;
  readonly plan: VerifiedActionPlan;
  readonly confirmedActionIds: readonly string[];
  readonly onClose: () => void;
  readonly onExportConfirmed: () => void;
}

function ActionConfirmDialogContent(props: Omit<ActionConfirmDialogProps, 'open'>) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogKeyboard(props.onClose, closeButtonRef, dialogRef);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        className="cb-cmd-card w-full max-w-lg shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-dialog-title" className="font-editorial text-2xl text-white">
            Confirm &amp; Export Verified Action Brief
          </h3>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={props.onClose}
            aria-label="Close confirmation dialog"
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-slate-200 hover:bg-white/15"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <DialogBodyAndActions
          plan={props.plan}
          confirmedActionIds={props.confirmedActionIds}
          onClose={props.onClose}
          onExportConfirmed={props.onExportConfirmed}
        />
      </div>
    </div>
  );
}

export function ActionConfirmDialog(props: ActionConfirmDialogProps) {
  if (!props.open) {
    return null;
  }
  return (
    <ActionConfirmDialogContent
      plan={props.plan}
      confirmedActionIds={props.confirmedActionIds}
      onClose={props.onClose}
      onExportConfirmed={props.onExportConfirmed}
    />
  );
}

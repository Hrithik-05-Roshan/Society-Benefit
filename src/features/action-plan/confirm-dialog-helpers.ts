'use client';

import { useEffect, useRef } from 'react';
import type React from 'react';
import { buildTriageBriefCsv, buildTriageBriefJsonPayload } from '@/domain/policies/brief-export';
import { sanitizeFileSlug } from '@/shared/utilities/safe';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

function triggerFileDownload(fileName: string, mimeType: string, content: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.rel = 'noopener noreferrer';
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function triggerJsonDownload(plan: VerifiedActionPlan, confirmedIds: readonly string[]): void {
  const payload = buildTriageBriefJsonPayload(plan, confirmedIds, new Date().toISOString());
  const slug = sanitizeFileSlug(plan.requestId.slice(0, 8));
  triggerFileDownload(`civicbridge-brief-${slug}.json`, 'application/json', JSON.stringify(payload, null, 2));
}

export function triggerCsvDownload(plan: VerifiedActionPlan, confirmedIds: readonly string[]): void {
  const csv = buildTriageBriefCsv(plan, confirmedIds);
  const slug = sanitizeFileSlug(plan.requestId.slice(0, 8));
  triggerFileDownload(`civicbridge-brief-${slug}.csv`, 'text/csv;charset=utf-8', csv);
}

function resolveWrapFocusTarget(
  shiftKey: boolean,
  active: Element | null,
  first: HTMLElement,
  last: HTMLElement,
): HTMLElement | null {
  if (shiftKey && active === first) {
    return last;
  }
  if (!shiftKey && active === last) {
    return first;
  }
  return null;
}

function trapTabWithinDialog(event: KeyboardEvent, dialogEl: HTMLDivElement | null): void {
  if (event.key !== 'Tab' || !dialogEl) {
    return;
  }
  const focusable = Array.from(
    dialogEl.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (!first || !last) {
    return;
  }
  const target = resolveWrapFocusTarget(event.shiftKey, document.activeElement, first, last);
  if (target) {
    event.preventDefault();
    target.focus();
  }
}

export function useDialogKeyboard(
  onClose: () => void,
  focusTarget: React.RefObject<HTMLButtonElement | null>,
  dialogRef: React.RefObject<HTMLDivElement | null>,
): void {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    focusTarget.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      trapTabWithinDialog(event, dialogRef.current);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [focusTarget, dialogRef]);
}

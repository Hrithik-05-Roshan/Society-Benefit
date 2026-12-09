'use client';

import { ChevronDown, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function QuickSettingsPopover(props: {
  readonly compactView: boolean;
  readonly onToggleCompact: (next: boolean) => void;
  readonly onClose: () => void;
}) {
  return (
    <div id="workspace-quick-settings" role="region" aria-label="Workspace quick settings" className="brand-popover">
      <div className="flex items-center justify-between gap-2 pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Workspace Settings
        </span>
        <button
          type="button"
          onClick={props.onClose}
          aria-label="Close workspace settings"
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded text-slate-600 hover:bg-slate-100"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      <label className="flex items-center gap-2 text-xs text-slate-800">
        <input
          type="checkbox"
          checked={props.compactView}
          onChange={(e) => {
            props.onToggleCompact(e.target.checked);
          }}
          className="h-4 w-4 rounded border-slate-400 text-blue-700"
        />
        <span>Compact Inspector Summary</span>
      </label>
    </div>
  );
}

function usePopoverEscape(popoverOpen: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!popoverOpen) {
      return undefined;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [popoverOpen, onClose]);
}

function BrandTriggerLabel() {
  return (
    <span className="flex items-center gap-2">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="text-left">
        <span className="block text-sm font-bold text-slate-950">CivicBridge </span>
        <span className="block text-xs text-slate-600">Triage Command</span>
      </span>
    </span>
  );
}

export function BrandQuickSettings(props: {
  readonly compactView: boolean;
  readonly onToggleCompact: (next: boolean) => void;
}) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const brandBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeAndFocus = () => {
    setPopoverOpen(false);
    brandBtnRef.current?.focus();
  };
  usePopoverEscape(popoverOpen, closeAndFocus);

  return (
    <div className="space-y-2">
      <button
        id="brand-btn"
        ref={brandBtnRef}
        type="button"
        aria-label="CivicBridge Triage Command workspace settings"
        aria-expanded={popoverOpen}
        aria-controls="workspace-quick-settings"
        onClick={() => {
          setPopoverOpen((prev) => !prev);
        }}
        className="brand-trigger"
      >
        <BrandTriggerLabel />
        <ChevronDown className="h-4 w-4 text-slate-600" aria-hidden="true" />
      </button>

      {popoverOpen && (
        <QuickSettingsPopover
          compactView={props.compactView}
          onToggleCompact={props.onToggleCompact}
          onClose={closeAndFocus}
        />
      )}
    </div>
  );
}

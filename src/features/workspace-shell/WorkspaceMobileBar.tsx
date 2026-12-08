'use client';

import { Menu, ShieldCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';

function resolveDrawerWrapTarget(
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

function handleDrawerKeyDown(event: KeyboardEvent, sidebarEl: HTMLElement | null, onClose: () => void): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    onClose();
    return;
  }
  if (event.key !== 'Tab' || !sidebarEl) {
    return;
  }
  const focusables = Array.from(
    sidebarEl.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) {
    return;
  }
  const next = resolveDrawerWrapTarget(event.shiftKey, document.activeElement, first, last);
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

function useDrawerFocusTrap(
  drawerOpen: boolean,
  onCloseDrawer: () => void,
  menuBtnRef: React.RefObject<HTMLButtonElement | null>,
): void {
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (drawerOpen) {
      wasOpenRef.current = true;
      const sidebarEl = document.getElementById('workspace-sidebar');
      sidebarEl?.querySelector<HTMLElement>('button, a, input')?.focus();
      const onKey = (event: KeyboardEvent) => {
        handleDrawerKeyDown(event, sidebarEl, onCloseDrawer);
      };
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('keydown', onKey);
      };
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      menuBtnRef.current?.focus();
    }
    return undefined;
  }, [drawerOpen, onCloseDrawer, menuBtnRef]);
}

export function WorkspaceMobileBar(props: {
  readonly drawerOpen: boolean;
  readonly onOpenDrawer: () => void;
  readonly onCloseDrawer: () => void;
}) {
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  useDrawerFocusTrap(props.drawerOpen, props.onCloseDrawer, menuBtnRef);

  return (
    <>
      <header className="mobilebar">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold text-slate-950">CivicBridge Workspace</span>
        </div>
        <button
          ref={menuBtnRef}
          type="button"
          aria-label="Open workspace navigation menu"
          aria-expanded={props.drawerOpen}
          aria-controls="workspace-sidebar"
          onClick={props.onOpenDrawer}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Menu
        </button>
      </header>
      {props.drawerOpen && <div className="sidebar-scrim lg:hidden" onClick={props.onCloseDrawer} aria-hidden="true" />}
    </>
  );
}

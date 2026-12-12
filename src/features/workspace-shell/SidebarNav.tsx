'use client';

import { BookOpen, Database, Home, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { BrandQuickSettings } from './BrandQuickSettings';
import { InstallAppButton } from './InstallAppButton';
import { WORKSPACE_NAV_ITEMS, type WorkspaceView } from './workspace-types';

function NavIcon(props: { readonly view: WorkspaceView }) {
  switch (props.view) {
    case 'overview':
      return <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'evidence':
      return <Database className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'rules':
      return <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />;
    case 'methodology':
      return <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />;
  }
}

function MobileDrawerHeader(props: { readonly onCloseDrawer: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 lg:hidden">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-700">Menu</span>
      <button
        type="button"
        onClick={props.onCloseDrawer}
        aria-label="Close navigation drawer"
        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-900"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function SidebarSearchField(props: { readonly searchInput: string; readonly onSearchChange: (next: string) => void }) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onGlobalKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => {
      window.removeEventListener('keydown', onGlobalKey);
    };
  }, []);

  return (
    <div>
      <label htmlFor="search" className="sr-only">
        Search evidence ledger and safety rules
      </label>
      <div className="search-input-wrap">
        <input
          id="search"
          ref={inputRef}
          type="search"
          value={props.searchInput}
          onChange={(e) => {
            props.onSearchChange(e.target.value);
          }}
          placeholder="Filter evidence or rules..."
          className="search-input"
        />
        <span className="search-shortcut-hint" aria-hidden="true">
          Ctrl+K
        </span>
      </div>
    </div>
  );
}

function SidebarNavLinks(props: { readonly activeView: WorkspaceView; readonly onCloseDrawer: () => void }) {
  return (
    <nav aria-label="Workspace sections" className="flex-1 space-y-1">
      {WORKSPACE_NAV_ITEMS.map((item) => (
        <Link
          key={item.view}
          href={item.href}
          aria-current={props.activeView === item.view ? 'page' : undefined}
          onClick={() => {
            if (props.activeView === item.view) {
              props.onCloseDrawer();
            }
          }}
          className="sidebar-nav-link"
        >
          <NavIcon view={item.view} />
          <span>{item.label}</span>
        </Link>
      ))}
      <Link href="/" className="sidebar-nav-link mt-3 border-t border-slate-200 pt-3">
        <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Overview Landing</span>
      </Link>
    </nav>
  );
}

export function SidebarNav(props: {
  readonly activeView: WorkspaceView;
  readonly drawerOpen: boolean;
  readonly searchInput: string;
  readonly compactView: boolean;
  readonly onCloseDrawer: () => void;
  readonly onSearchChange: (next: string) => void;
  readonly onToggleCompact: (next: boolean) => void;
}) {
  return (
    <aside
      id="workspace-sidebar"
      data-open={props.drawerOpen ? 'true' : 'false'}
      aria-label="Workspace navigation sidebar"
      className="workspace-sidebar"
    >
      <MobileDrawerHeader onCloseDrawer={props.onCloseDrawer} />
      <BrandQuickSettings compactView={props.compactView} onToggleCompact={props.onToggleCompact} />
      <SidebarSearchField searchInput={props.searchInput} onSearchChange={props.onSearchChange} />
      <SidebarNavLinks activeView={props.activeView} onCloseDrawer={props.onCloseDrawer} />

      <InstallAppButton />

      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-950">
        <p className="font-bold">Immediate Escalation</p>
        <p className="tabular mt-0.5 font-semibold text-red-900">Emergency: 911 · Crisis: 988 · Aid: 211</p>
      </div>
    </aside>
  );
}

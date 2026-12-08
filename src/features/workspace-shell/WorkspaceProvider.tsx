'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useTriageController, type TriageController } from '@/features/triage-workspace';
import type { PublicConfigSnapshot } from './workspace-types';

interface WorkspaceContextValue {
  readonly controller: TriageController;
  readonly searchInput: string;
  readonly debouncedSearch: string;
  readonly setSearchInput: (next: string) => void;
  readonly drawerOpen: boolean;
  readonly setDrawerOpen: (next: boolean) => void;
  readonly compactView: boolean;
  readonly setCompactView: (next: boolean) => void;
  readonly runtimeConfig: PublicConfigSnapshot | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function useRuntimeConfigFetch(setConfig: (next: PublicConfigSnapshot | null) => void): void {
  useEffect(() => {
    if (typeof fetch !== 'function') {
      return undefined;
    }
    const abortController = new AbortController();
    fetch('/api/config', { signal: abortController.signal })
      .then((res) => (res.ok ? (res.json() as Promise<PublicConfigSnapshot>) : null))
      .then((data) => {
        if (data && typeof data === 'object' && 'geminiModel' in data) {
          setConfig(data);
        }
      })
      .catch(() => undefined);

    return () => {
      abortController.abort();
    };
  }, [setConfig]);
}

export function WorkspaceProvider(props: { readonly children: ReactNode }) {
  const controller = useTriageController();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [compactView, setCompactView] = useState(false);
  const [runtimeConfig, setRuntimeConfig] = useState<PublicConfigSnapshot | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 120);
    return () => {
      window.clearTimeout(timer);
    };
  }, [searchInput]);

  useRuntimeConfigFetch(setRuntimeConfig);

  return (
    <WorkspaceContext.Provider
      value={{
        controller,
        searchInput,
        debouncedSearch,
        setSearchInput,
        drawerOpen,
        setDrawerOpen,
        compactView,
        setCompactView,
        runtimeConfig,
      }}
    >
      {props.children}
    </WorkspaceContext.Provider>
  );
}

export function useSharedWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useSharedWorkspace must be used inside WorkspaceProvider.');
  }
  return ctx;
}

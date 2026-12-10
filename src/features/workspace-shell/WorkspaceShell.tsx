'use client';

import { ArrowLeft, Download } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { buildTriageBriefCsv } from '@/domain/policies/brief-export';
import { computePlanMetrics } from '@/domain/policies/plan-metrics';
import { EvidenceDataTable, PlanKpiStrip } from '@/features/action-plan';
import { TriageWorkspace } from '@/features/triage-workspace';
import { sanitizeFileSlug } from '@/shared/utilities/safe';
import { MethodologyView, RulesView } from './RulesAndMethodologyViews';
import { SidebarNav } from './SidebarNav';
import { WorkspaceInspector } from './WorkspaceInspector';
import { WorkspaceMobileBar } from './WorkspaceMobileBar';
import { useSharedWorkspace } from './WorkspaceProvider';
import type { WorkspaceView } from './workspace-types';

function triggerCsvLedgerDownload(requestId: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.rel = 'noopener noreferrer';
  link.download = `civicbridge-evidence-${sanitizeFileSlug(requestId.slice(0, 8))}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function EvidenceDirectoryView(props: { readonly searchQuery: string }) {
  const { controller } = useSharedWorkspace();
  const plan = controller.state.status === 'success' ? controller.state.plan : null;

  return (
    <div className="space-y-4">
      {plan && <PlanKpiStrip metrics={computePlanMetrics(plan)} />}
      <section aria-labelledby="evidence-directory-heading" className="editorial-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="evidence-directory-heading" className="font-editorial text-3xl text-white">
              Independent Verification Evidence Ledger
            </h2>
            <p className="text-sm text-slate-300">
              Sort OpenFDA, NWS, Open-Meteo, and deterministic rule checks or export a formula-safe CSV ledger.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {plan && (
              <button
                type="button"
                onClick={() => {
                  triggerCsvLedgerDownload(plan.requestId, buildTriageBriefCsv(plan, []));
                }}
                className="btn-ghost"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export CSV Ledger
              </button>
            )}
            <Link href="/app" className="btn-ghost">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return to Triage Form
            </Link>
          </div>
        </div>
        <EvidenceDataTable records={plan ? plan.evidenceRecords : []} filterQuery={props.searchQuery} />
      </section>
    </div>
  );
}

function renderActiveView(params: {
  readonly view: WorkspaceView;
  readonly controller: ReturnType<typeof useSharedWorkspace>['controller'];
  readonly searchQuery: string;
  readonly runtimeConfig: ReturnType<typeof useSharedWorkspace>['runtimeConfig'];
}) {
  switch (params.view) {
    case 'overview':
      return <TriageWorkspace controller={params.controller} />;
    case 'evidence':
      return <EvidenceDirectoryView searchQuery={params.searchQuery} />;
    case 'rules':
      return <RulesView searchQuery={params.searchQuery} />;
    case 'methodology':
      return <MethodologyView config={params.runtimeConfig} />;
  }
}

function WorkspaceMainHeader() {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-white/15 pb-4">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-slate-300">
          CivicBridge Command · Societal Safety Bridge
        </p>
        <h1 className="font-editorial mt-1 text-4xl text-white">CivicBridge Triage Command</h1>
        <p className="mt-0.5 text-sm text-slate-300">
          Unstructured-to-verified health, hazard, and civic triage with deterministic policy gating.
        </p>
      </div>
      <div className="muse-aurora-frame">
        <span className="muse-aurora-inner font-mono text-xs">Strict Zod · Nonced CSP · OpenFDA · NWS</span>
      </div>
    </div>
  );
}

function WorkspaceMainArea(props: { readonly activeView: WorkspaceView }) {
  const ws = useSharedWorkspace();
  return (
    <main id="main-content" tabIndex={-1} className="main-panel" inert={ws.drawerOpen ? true : undefined}>
      <WorkspaceMainHeader />
      <div className="workspace-content-grid">
        <div className="min-w-0">
          {renderActiveView({
            view: props.activeView,
            controller: ws.controller,
            searchQuery: ws.debouncedSearch,
            runtimeConfig: ws.runtimeConfig,
          })}
        </div>
        <WorkspaceInspector
          state={ws.controller.state}
          runtimeConfig={ws.runtimeConfig}
          searchQuery={ws.debouncedSearch}
          compactView={ws.compactView}
          onClearSearch={() => {
            ws.setSearchInput('');
          }}
        />
      </div>
    </main>
  );
}

function useCloseDrawerOnViewChange(activeView: WorkspaceView, setDrawerOpen: (next: boolean) => void): void {
  useEffect(() => {
    setDrawerOpen(false);
  }, [activeView, setDrawerOpen]);
}

export function WorkspaceShell(props: { readonly activeView: WorkspaceView }) {
  const ws = useSharedWorkspace();
  const { setDrawerOpen } = ws;
  useCloseDrawerOnViewChange(props.activeView, setDrawerOpen);

  const openDrawer = () => {
    setDrawerOpen(true);
  };
  const closeDrawer = () => {
    setDrawerOpen(false);
  };

  return (
    <div className="app-shell">
      <WorkspaceMobileBar drawerOpen={ws.drawerOpen} onOpenDrawer={openDrawer} onCloseDrawer={closeDrawer} />
      <SidebarNav
        activeView={props.activeView}
        drawerOpen={ws.drawerOpen}
        searchInput={ws.searchInput}
        compactView={ws.compactView}
        onCloseDrawer={closeDrawer}
        onSearchChange={ws.setSearchInput}
        onToggleCompact={ws.setCompactView}
      />
      <WorkspaceMainArea activeView={props.activeView} />
    </div>
  );
}

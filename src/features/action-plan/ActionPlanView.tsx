'use client';

import { Download, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { computePlanMetrics } from '@/domain/policies/plan-metrics';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';
import { ActionChecklistCard } from './ActionChecklistCard';
import { ActionConfirmDialog } from './ActionConfirmDialog';
import { ClarifyForm, LimitationsCard, PlanDisclosures, SafetyBannerCard, SummaryCard } from './ActionPlanSections';
import { EpistemicSection } from './EpistemicSection';
import { EvidenceLedger } from './EvidenceLedger';
import { PlanAnalyticsChart } from './PlanAnalyticsChart';
import { PlanKpiStrip } from './PlanKpiStrip';

function ActionsSectionCard(props: {
  readonly plan: VerifiedActionPlan;
  readonly confirmedIds: readonly string[];
  readonly exportNotice: string;
  readonly onOpenDialog: () => void;
  readonly onToggleConfirm: (id: string) => void;
}) {
  return (
    <section aria-labelledby="actions-heading" className="cb-cmd-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="actions-heading" className="font-editorial text-2xl text-white">
          3. Policy-Filtered Action Plan
        </h3>
        <div className="muse-aurora-frame">
          <button
            id="export-brief-trigger"
            type="button"
            onClick={props.onOpenDialog}
            data-cursor="Export"
            className="muse-aurora-inner cursor-pointer border-0 text-xs"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Confirm &amp; Export Brief
          </button>
        </div>
      </div>
      {props.exportNotice && (
        <p role="status" className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          {props.exportNotice}
        </p>
      )}
      <ActionChecklistCard
        actions={props.plan.recommendedActions}
        confirmedIds={props.confirmedIds}
        onToggleConfirm={props.onToggleConfirm}
      />
    </section>
  );
}

function VerificationAndEpistemicCards(props: { readonly plan: VerifiedActionPlan }) {
  return (
    <>
      <section aria-labelledby="evidence-heading" className="cb-cmd-card space-y-3">
        <h3 id="evidence-heading" className="font-editorial text-2xl text-white">
          4. Independent Verification Evidence
        </h3>
        <EvidenceLedger records={props.plan.evidenceRecords} />
      </section>
      <section aria-labelledby="epistemic-heading" className="cb-cmd-card space-y-3">
        <h3 id="epistemic-heading" className="font-editorial text-2xl text-white">
          5. Certainty &amp; Provenance Breakdown
        </h3>
        <EpistemicSection items={props.plan.epistemicLedger} />
      </section>
    </>
  );
}

function toggleIdInList(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function ActionPlanView(props: {
  readonly plan: VerifiedActionPlan;
  readonly isLoading: boolean;
  readonly onClarify: (clarifications: string) => void;
}) {
  const [confirmedIds, setConfirmedIds] = useState<string[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState('');
  const metrics = computePlanMetrics(props.plan);

  return (
    <div className="space-y-5">
      <PlanDisclosures plan={props.plan} />
      <SafetyBannerCard banner={props.plan.immediateSafetyBanner} />
      <PlanKpiStrip metrics={metrics} />
      <SummaryCard plan={props.plan} />
      <PlanAnalyticsChart series={metrics.chartSeries} />
      <ActionsSectionCard
        plan={props.plan}
        confirmedIds={confirmedIds}
        exportNotice={exportNotice}
        onOpenDialog={() => {
          setDialogOpen(true);
        }}
        onToggleConfirm={(id) => {
          setConfirmedIds((prev) => toggleIdInList(prev, id));
        }}
      />
      <VerificationAndEpistemicCards plan={props.plan} />
      <ClarifyForm isLoading={props.isLoading} onClarify={props.onClarify} />
      <LimitationsCard plan={props.plan} />
      <ActionConfirmDialog
        open={dialogOpen}
        plan={props.plan}
        confirmedActionIds={confirmedIds}
        onClose={() => {
          setDialogOpen(false);
        }}
        onExportConfirmed={() => {
          setDialogOpen(false);
          setExportNotice('Verified Action Brief downloaded after human confirmation.');
        }}
      />
    </div>
  );
}

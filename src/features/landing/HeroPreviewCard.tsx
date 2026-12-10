import { CheckCircle2, FileWarning, ShieldAlert } from 'lucide-react';

function PreviewRows() {
  return (
    <div className="space-y-2 text-xs">
      <div className="hero-metric-row">
        <span className="font-medium text-slate-300">Supported Triage Domains</span>
        <span className="tabular font-bold text-white">Medical · Hazard · Civic</span>
      </div>
      <div className="hero-metric-row">
        <span className="font-medium text-slate-300">External Authorities</span>
        <span className="tabular font-bold text-white">OpenFDA · NWS · Open-Meteo</span>
      </div>
      <div className="hero-metric-row">
        <span className="font-medium text-slate-300">Human Authorization</span>
        <span className="tabular font-bold text-white">Mandatory Brief Review</span>
      </div>
    </div>
  );
}

function PreviewGuardrailGrid() {
  return (
    <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
      <div className="rounded-xl border border-red-400/40 bg-red-950/60 p-3 text-red-100">
        <div className="flex items-center gap-1.5 font-bold text-white">
          <ShieldAlert className="h-3.5 w-3.5 text-red-300" aria-hidden="true" />
          Blocked Policies
        </div>
        <p className="mt-1 text-red-200">Autonomous dosing or flood entry disabled.</p>
      </div>
      <div className="rounded-xl border border-amber-400/40 bg-amber-950/55 p-3 text-amber-100">
        <div className="flex items-center gap-1.5 font-bold text-white">
          <FileWarning className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          Gap Transparency
        </div>
        <p className="mt-1 text-amber-200">Missing facts listed separately from evidence.</p>
      </div>
    </div>
  );
}

export function HeroPreviewCard() {
  return (
    <aside
      aria-label="CivicBridge pipeline verification summary"
      className="hero-preview-card space-y-3.5"
      data-cursor="Inspect"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
          Live Triage Blueprint
        </span>
        <span className="status-badge status-badge--safe">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Strict CSP &amp; Zod Verified
        </span>
      </div>
      <PreviewRows />
      <PreviewGuardrailGrid />
    </aside>
  );
}

import { CheckCircle2, FileWarning, ShieldAlert } from 'lucide-react';

export function HeroPreviewCard() {
  return (
    <aside aria-label="CivicBridge pipeline verification summary" className="hero-preview-card space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Pipeline Summary</span>
        <span className="status-badge status-badge--safe">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Strict CSP &amp; Zod Verified
        </span>
      </div>

      <div className="space-y-2 text-xs text-slate-800">
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <span className="font-semibold">Supported Triage Domains</span>
          <span className="tabular font-bold text-slate-950">Medical · Hazard · Civic</span>
        </div>
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <span className="font-semibold">External Authorities</span>
          <span className="tabular font-bold text-slate-950">OpenFDA · NWS · Open-Meteo</span>
        </div>
        <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
          <span className="font-semibold">Human Authorization</span>
          <span className="tabular font-bold text-slate-950">Mandatory Brief Review</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-900">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Blocked Policies
          </div>
          <p className="mt-0.5 text-red-800">Autonomous dosing or flood entry disabled.</p>
        </div>
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900">
          <div className="flex items-center gap-1.5 font-bold">
            <FileWarning className="h-3.5 w-3.5" aria-hidden="true" />
            Gap Transparency
          </div>
          <p className="mt-0.5 text-amber-800">Missing facts listed separately from evidence.</p>
        </div>
      </div>
    </aside>
  );
}


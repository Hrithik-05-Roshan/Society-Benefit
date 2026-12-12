import { Activity, CheckCircle2, FileWarning, LocateFixed, ShieldAlert } from 'lucide-react';

function PreviewCardHeader() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
      <div className="flex items-center gap-2">
        <Activity className="h-4 w-4 text-cyan-300" aria-hidden="true" />
        <span className="text-xs font-bold uppercase tracking-wider text-slate-200">Verification Pipeline</span>
      </div>
      <span className="hero-safe-pill">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Safe &amp; Ephemeral
      </span>
    </div>
  );
}

function SafetyGateCards() {
  return (
    <div className="grid gap-2.5 pt-1 text-xs sm:grid-cols-2">
      <div className="hero-gate-card hero-gate-card--danger">
        <div className="flex items-center gap-1.5 font-bold text-rose-100">
          <ShieldAlert className="h-3.5 w-3.5 text-rose-300" aria-hidden="true" />
          Strict Safety Gate
        </div>
        <p className="mt-1.5 leading-relaxed text-rose-200">
          Zero dosage guessing — unsafe actions are blocked and escalated cleanly.
        </p>
      </div>
      <div className="hero-gate-card hero-gate-card--warn">
        <div className="flex items-center gap-1.5 font-bold text-amber-100">
          <FileWarning className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          Epistemic Ledger
        </div>
        <p className="mt-1.5 leading-relaxed text-amber-200">
          Missing evidence and conflicting claims stay separated from verified facts.
        </p>
      </div>
    </div>
  );
}

export function HeroPreviewCard() {
  return (
    <aside aria-label="CivicBridge live safety check summary" className="hero-preview-card space-y-3.5">
      <PreviewCardHeader />
      <div className="space-y-2 text-xs">
        <div className="hero-metric-row">
          <span className="font-medium text-slate-300">Medication Safety</span>
          <span className="font-semibold text-cyan-300">OpenFDA Label Cross-Check</span>
        </div>
        <div className="hero-metric-row">
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <LocateFixed className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            Live GPS &amp; Weather
          </span>
          <span className="font-semibold text-emerald-300">NWS + Open-Meteo Alerts</span>
        </div>
        <div className="hero-metric-row">
          <span className="font-medium text-slate-300">Utility &amp; Home Aid</span>
          <span className="font-semibold text-indigo-200">211 Lifeline Escalation</span>
        </div>
      </div>
      <SafetyGateCards />
    </aside>
  );
}

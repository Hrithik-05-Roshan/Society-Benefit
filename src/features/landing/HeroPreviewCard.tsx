import { CheckCircle2, FileWarning, ShieldAlert } from 'lucide-react';

export function HeroPreviewCard() {
  return (
    <aside aria-label="CivicBridge safety check summary" className="hero-preview-card space-y-3" data-cursor="Inspect">
      <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-200">What CivicBridge Checks</span>
        <span className="status-badge status-badge--safe">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Safe &amp; Private
        </span>
      </div>

      <div className="space-y-2 text-xs">
        <div className="hero-metric-row">
          <span className="font-medium text-slate-300">Health &amp; Meds</span>
          <span className="font-bold text-white">FDA Drug Warnings</span>
        </div>
        <div className="hero-metric-row">
          <span className="font-medium text-slate-300">Weather &amp; Storms</span>
          <span className="font-bold text-white">NWS Live Alerts</span>
        </div>
        <div className="hero-metric-row">
          <span className="font-medium text-slate-300">Power &amp; Aid</span>
          <span className="font-bold text-white">211 Lifeline Steps</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
        <div className="rounded-xl border border-red-400/40 bg-red-950/60 p-3 text-red-100">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <ShieldAlert className="h-3.5 w-3.5 text-red-300" aria-hidden="true" />
            Safety First
          </div>
          <p className="mt-1 text-red-200">Never guesses doses or tells you to cross floods.</p>
        </div>
        <div className="rounded-xl border border-amber-400/40 bg-amber-950/55 p-3 text-amber-100">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <FileWarning className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Honest Gaps
          </div>
          <p className="mt-1 text-amber-200">Clearly shows what info is still missing.</p>
        </div>
      </div>
    </aside>
  );
}

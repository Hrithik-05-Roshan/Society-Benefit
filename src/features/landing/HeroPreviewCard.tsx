import { CheckCircle2, FileWarning, ShieldAlert } from 'lucide-react';

export function HeroPreviewCard() {
  return (
    <aside aria-label="CivicBridge safety check summary" className="hero-preview-card space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-700">Kya Check Hota Hai</span>
        <span className="status-badge status-badge--safe">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Safe &amp; Private
        </span>
      </div>

      <div className="space-y-2 text-xs text-slate-800">
        <div className="hero-metric-row">
          <span className="font-medium text-slate-700">Health &amp; Dawaiyan</span>
          <span className="font-bold text-slate-950">FDA Warnings Check</span>
        </div>
        <div className="hero-metric-row">
          <span className="font-medium text-slate-700">Mausam &amp; Flood</span>
          <span className="font-bold text-slate-950">NWS Live Alerts</span>
        </div>
        <div className="hero-metric-row">
          <span className="font-medium text-slate-700">Bijli &amp; Aid</span>
          <span className="font-bold text-slate-950">211 Lifeline Steps</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
          <div className="flex items-center gap-1.5 font-bold text-red-950">
            <ShieldAlert className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
            Strict Safety Gate
          </div>
          <p className="mt-1 text-red-800">Dose guess nahi karte — risky cases seedha escalate hote hain.</p>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
          <div className="flex items-center gap-1.5 font-bold text-amber-950">
            <FileWarning className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
            Verified Evidence
          </div>
          <p className="mt-1 text-amber-800">Jo details missing hongi, report mein clearly highlight hongi.</p>
        </div>
      </div>
    </aside>
  );
}

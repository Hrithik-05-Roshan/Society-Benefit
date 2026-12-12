import { ArrowRight, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export function LandingHeader() {
  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <Link href="/" className="landing-brand">
          <span className="landing-brand-badge">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="landing-brand-title">CivicBridge</span>
            <span className="landing-brand-sub">Safety &amp; Action Assistant</span>
          </span>
        </Link>
        <Link href="/app" className="landing-cta">
          Open Triage Command
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

import { ArrowRight, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { HeroPreviewCard } from './HeroPreviewCard';

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="hero-section">
      <div className="hero-inner">
        <div>
          <p className="hero-eyebrow">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Emergency hai? Call 911 · Crisis: 988 · Aid: 211
          </p>
          <h1 id="hero-title" className="hero-title">
            Turn messy urgent situations into <span className="hero-title-accent">clear, safe</span> next steps.
          </h1>
          <p className="hero-copy">
            Koi tension wali situation ho — dawaiyon ka confusion, baarish-flood, ya bijli katne ka notice — bas yahan
            likho, bolo, ya photo daalo. Hum rules, FDA labels aur weather alerts check karke seedha next steps
            batayenge (bina gyan baante!).
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/app" className="landing-cta">
              Open Triage Command
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <HeroPreviewCard />
      </div>
    </section>
  );
}

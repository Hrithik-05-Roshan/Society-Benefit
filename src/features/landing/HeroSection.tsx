import { ArrowRight, Compass, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { InstallAppButton } from '@/features/workspace-shell';
import { HeroPreviewCard } from './HeroPreviewCard';
import { HERO_STATS } from './landing-content';

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="hero-section">
      <div className="hero-grid-overlay" aria-hidden="true" />
      <div className="hero-inner">
        <div className="relative z-10">
          <p className="hero-eyebrow">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Emergency? Call 911 · Crisis: 988 · Local Aid: 211
          </p>
          <h1 id="hero-title" className="hero-title">
            Turn urgent chaos into <span className="hero-title-accent">verified, safe</span> next steps.
          </h1>
          <p className="hero-copy">
            Medication mix-ups, flooded roads, or utility shutoff notices — type, speak, share live GPS, or attach a
            photo. CivicBridge cross-checks deterministic red-flag policies, OpenFDA warnings, and live NWS weather
            alerts before showing a single action.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/app" className="hero-primary-cta">
              Launch Triage Command
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="#how-it-works" className="hero-secondary-cta">
              <Compass className="h-4 w-4" aria-hidden="true" />
              See How It Verifies
            </Link>
            <InstallAppButton variant="inline" />
          </div>
          <dl className="hero-stats-grid">
            {HERO_STATS.map((stat) => (
              <div key={stat.value} className="hero-stat-item">
                <dt className="hero-stat-value">{stat.value}</dt>
                <dd className="hero-stat-label">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <HeroPreviewCard />
      </div>
    </section>
  );
}

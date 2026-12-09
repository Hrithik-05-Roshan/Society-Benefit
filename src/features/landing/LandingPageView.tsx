import { ArrowRight, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { FeatureSwitcher } from './FeatureSwitcher';
import { HeroPreviewCard } from './HeroPreviewCard';
import { HeroSkyCanvas } from './HeroSkyCanvas';

function LandingHeader() {
  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <Link href="/" className="landing-brand">
          <span className="landing-brand-badge">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-slate-950">CivicBridge</span>
            <span className="block text-xs text-slate-600">Evidence-Verified Societal Triage</span>
          </span>
        </Link>

        <nav aria-label="Primary landing navigation" className="landing-pill-nav">
          <Link href="/app" className="landing-pill-link">
            Triage Command
          </Link>
          <Link href="/app/evidence" className="landing-pill-link">
            Evidence Ledger
          </Link>
          <Link href="/app/rules" className="landing-pill-link">
            Safety Rules
          </Link>
          <Link href="/app/methodology" className="landing-pill-link">
            Methodology
          </Link>
        </nav>

        <Link href="/app" className="landing-cta">
          Open Triage Command
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </header>
  );
}

function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="hero-section">
      <HeroSkyCanvas />
      <div className="hero-inner">
        <div>
          <p className="status-badge status-badge--danger mb-3">
            Emergency: Call 911 · Crisis: 988 · Community Aid: 211
          </p>
          <h1 id="hero-title" className="hero-title">
            Turn messy urgent situations into verified, human-safe action plans.
          </h1>
          <p className="hero-copy">
            CivicBridge bridges fragmented caregiver notes, voice transcripts, medication photos, and severe weather
            warnings through deterministic red-flag policies, OpenFDA and NWS cross-verification, and epistemic clarity.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/app" className="landing-cta">
              Open Triage Command
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/app/methodology" className="btn-ghost">
              Inspect 6-Stage Architecture
            </Link>
          </div>
        </div>
        <HeroPreviewCard />
      </div>
    </section>
  );
}

export function LandingPageView() {
  return (
    <div className="landing-shell">
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <HeroSection />
        <FeatureSwitcher />
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <p>
            <strong>Privacy &amp; AI Disclosure:</strong> Submitted text, transcripts, and attachments are sent over TLS
            to your configured server and Google Gemini API solely for structured triage extraction. Uploaded documents
            are not persisted in server storage by default. CivicBridge is not a medical, legal, or emergency dispatch
            authority.
          </p>
        </div>
      </footer>
    </div>
  );
}

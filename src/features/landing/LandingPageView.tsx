import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { DomainCasesSection } from './DomainCasesSection';
import { FeatureSwitcher } from './FeatureSwitcher';
import { HeroSection } from './HeroSection';
import { LandingHeader } from './LandingHeader';
import { WorkflowShowcaseSection } from './WorkflowShowcaseSection';

export function LandingPageView() {
  return (
    <div className="landing-shell">
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <HeroSection />
        <WorkflowShowcaseSection />
        <DomainCasesSection />
        <div id="safeguards" className="cb-light-section">
          <FeatureSwitcher />
        </div>
        <section aria-labelledby="closing-cta-heading" className="cb-closing-band">
          <div className="cb-closing-inner">
            <div>
              <h2 id="closing-cta-heading" className="font-editorial text-2xl text-white sm:text-3xl">
                Ready when urgency strikes.
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200">
                Open the CivicBridge workspace to test medication safety checks, live GPS weather hazards, or utility
                lifeline planning — zero account required.
              </p>
            </div>
            <Link href="/app" className="hero-primary-cta shrink-0">
              Open Triage Command
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-inner flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-3xl">
            <strong className="text-slate-950">Privacy &amp; AI Disclosure:</strong> Notes and files are sent securely
            only to check safety rules and public alerts. Uploads are not saved by default. CivicBridge does not replace
            911 or licensed medical professionals.
          </p>
          <Link href="/app/rules" className="font-semibold text-blue-800 hover:underline">
            Inspect Safety Rules &rarr;
          </Link>
        </div>
      </footer>
    </div>
  );
}

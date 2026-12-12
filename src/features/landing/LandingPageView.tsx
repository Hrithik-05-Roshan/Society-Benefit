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
        <div className="cb-light-section">
          <FeatureSwitcher />
        </div>
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <p>
            <strong className="text-slate-950">Privacy &amp; AI Disclosure:</strong> Notes and files are sent securely
            only to check safety rules and public alerts. Uploads are not saved by default. CivicBridge does not replace
            911 or medical professionals.
          </p>
        </div>
      </footer>
    </div>
  );
}

import { DomainCasesSection } from './DomainCasesSection';
import { FeatureSwitcher } from './FeatureSwitcher';
import { HeroSection } from './HeroSection';
import { ImpactAndFaqSection } from './ImpactAndFaqSection';
import { LandingHeader } from './LandingHeader';
import { LandingPreloader } from './LandingPreloader';
import { WorkflowShowcaseSection } from './WorkflowShowcaseSection';

export function LandingPageView() {
  return (
    <div className="landing-shell">
      <LandingPreloader />
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <HeroSection />
        <WorkflowShowcaseSection />
        <DomainCasesSection />
        <div className="muse-light-band">
          <FeatureSwitcher />
        </div>
        <ImpactAndFaqSection />
      </main>
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <p>
            <strong className="text-white">Privacy &amp; AI Disclosure:</strong> Submitted text, transcripts, and
            attachments are sent over TLS to your configured server and Google Gemini API solely for structured triage
            extraction. Uploaded documents are not persisted in server storage by default. CivicBridge is not a medical,
            legal, or emergency dispatch authority.
          </p>
        </div>
      </footer>
    </div>
  );
}

import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main id="main-content" tabIndex={-1} className="nf-shell muse-dark-band">
      <section aria-labelledby="nf-title" className="nf-card space-y-4">
        <p className="font-mono text-xs uppercase tracking-widest text-slate-300">HTTP Status · Route Missing</p>
        <p className="nf-code tabular">404</p>
        <h1 id="nf-title" className="font-editorial text-3xl text-white">
          Page Not Found
        </h1>
        <p className="text-sm leading-relaxed text-slate-300">
          The CivicBridge route you requested does not exist. Return to the editorial overview or launch the triage
          command workspace.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/" className="landing-cta">
            Return Home
          </Link>
          <Link href="/app" className="muse-cta-white">
            Open Triage Command
          </Link>
        </div>
      </section>
    </main>
  );
}

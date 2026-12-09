import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main id="main-content" tabIndex={-1} className="nf-shell">
      <section aria-labelledby="nf-title" className="nf-card space-y-4">
        <p className="nf-code">404</p>
        <h1 id="nf-title" className="font-editorial text-3xl text-slate-950">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-700">
          The CivicBridge route you requested does not exist. Return to the editorial overview or launch the triage
          command workspace.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/" className="btn-ghost">
            Return Home
          </Link>
          <Link href="/app" className="landing-cta">
            Open Triage Command
          </Link>
        </div>
      </section>
    </main>
  );
}

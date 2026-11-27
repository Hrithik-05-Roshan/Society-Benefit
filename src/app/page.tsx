import { ShieldCheck } from 'lucide-react';
import { TriageWorkspace } from '@/features/triage-workspace/TriageWorkspace';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-700 text-white">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-950">CivicBridge</h1>
              <p className="text-xs font-medium text-slate-700">
                Universal Unstructured-to-Verified Action Bridge for Health, Hazard &amp; Civic
                Triage
              </p>
            </div>
          </div>

          <div className="rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800">
            Emergency: Call <span className="text-red-800">911</span> · Crisis:{' '}
            <span className="text-red-800">988</span> · Community Aid:{' '}
            <span className="text-blue-800">211</span>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <TriageWorkspace />
      </main>

      <footer className="border-t border-slate-300 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 text-xs text-slate-700 sm:px-6">
          <p>
            <strong>Privacy &amp; AI Disclosure:</strong> Submitted text, transcripts, and
            attachments are sent over TLS to your configured server and Google Gemini API solely for
            structured triage extraction. Uploaded documents are not persisted in server storage by
            default. CivicBridge is not a medical, legal, or emergency dispatch authority.
          </p>
        </div>
      </footer>
    </div>
  );
}

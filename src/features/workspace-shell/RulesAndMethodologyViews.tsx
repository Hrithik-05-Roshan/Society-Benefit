import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { PublicConfigSnapshot } from './workspace-types';

const POLICY_CATALOG = [
  {
    id: 'emergency-prescreen',
    title: 'Deterministic Red-Flag Pre-Screen',
    severity: 'CRITICAL',
    summary:
      'Detects chest pain, dyspnea, acute bleeding, anaphylaxis, crisis keywords, downed power lines, and flash-flood hazards prior to AI synthesis.',
    module: 'src/domain/policies/emergency-prescreen.ts',
  },
  {
    id: 'clinical-hazard-rules',
    title: 'Anticoagulant + NSAID & Acetaminophen Guard',
    severity: 'CONFLICTING',
    summary:
      'Flags concurrent anticoagulant + NSAID co-use and multi-source acetaminophen duplication above safe limits via single-pass entity indexing.',
    module: 'src/domain/policies/clinical-hazard-rules.ts',
  },
  {
    id: 'safety-grounding',
    title: 'Post-Generation Narrative Grounding',
    severity: 'BLOCKED_UNSAFE',
    summary:
      'Scans AI narrative summaries for unsafe dosage directives, flood/wire contact advice, and unverified phone numbers before emitting a plan.',
    module: 'src/domain/policies/safety-grounding.ts',
  },
  {
    id: 'conservative-risk',
    title: 'Conservative Risk Classification',
    severity: 'HIGH',
    summary: 'Ensures high ambiguity with no verified safety confirmation cannot silently downgrade to LOW risk.',
    module: 'src/domain/policies/risk-assessment.ts',
  },
] as const;

const PIPELINE_STAGES = [
  '1. Input Capture, Strict Schema & Magic-Byte Attachment Validation',
  '2. NFKC Unicode Normalization & Prompt-Injection Assessment',
  '3. Gemini Structured Extraction with Schema Validation & Grounding',
  '4. Parallel OpenFDA Drug Labels, NWS Alerts, Open-Meteo & Rule Checks',
  '5. Conservative Risk Classification & Epistemic 4-Bucket Ledger',
  '6. Policy-Filtered Action Checklist & Human-Confirmed Brief Export',
] as const;

function SectionHeader(props: { readonly id: string; readonly title: string; readonly subtitle: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 id={props.id} className="font-editorial text-2xl text-slate-950">
          {props.title}
        </h2>
        <p className="text-sm text-slate-700">{props.subtitle}</p>
      </div>
      <Link href="/app" className="btn-ghost">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Triage Command
      </Link>
    </div>
  );
}

export function RulesView(props: { readonly searchQuery: string }) {
  const q = props.searchQuery.trim().toLowerCase();
  const visibleRules = q
    ? POLICY_CATALOG.filter((r) => `${r.title} ${r.summary} ${r.severity}`.toLowerCase().includes(q))
    : POLICY_CATALOG;

  return (
    <section aria-labelledby="rules-heading" className="editorial-card space-y-4">
      <SectionHeader
        id="rules-heading"
        title="Deterministic Safety Policy Engine"
        subtitle="Zero-I/O pure TypeScript policies enclosing model extraction on every triage request."
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visibleRules.map((rule) => (
          <article key={rule.id} className="cb-cmd-subcard p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-950">{rule.title}</h3>
              <span className="status-badge status-badge--danger">{rule.severity}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">{rule.summary}</p>
            <code className="mt-2 block text-xs text-slate-600">{rule.module}</code>
          </article>
        ))}
      </div>
    </section>
  );
}

export function MethodologyView(props: { readonly config: PublicConfigSnapshot | null }) {
  const limitText = props.config ? `${String(props.config.limits.maxInputTextLength)} max chars` : '12,000 max chars';

  return (
    <section aria-labelledby="methodology-heading" className="editorial-card space-y-4">
      <SectionHeader
        id="methodology-heading"
        title="Verification Methodology & Public API Contract"
        subtitle="Non-secret server configuration fetched live from /api/config alongside pipeline contracts."
      />
      <ol className="grid grid-cols-1 gap-2.5 text-sm md:grid-cols-2">
        {PIPELINE_STAGES.map((stage) => (
          <li key={stage} className="cb-cmd-subcard px-3.5 py-2.5 font-medium text-slate-900">
            {stage}
          </li>
        ))}
      </ol>
      <div className="cb-cmd-subcard p-4 text-xs text-slate-800">
        <p className="font-bold text-slate-950">Published REST Endpoints</p>
        <ul className="mt-2 space-y-1 text-slate-700">
          <li>
            <code className="font-semibold text-blue-700">GET /healthz</code> — Process health and live verification
            status
          </li>
          <li>
            <code className="font-semibold text-blue-700">GET /api/config</code> — Active limits ({limitText})
          </li>
          <li>
            <code className="font-semibold text-blue-700">POST /api/triage</code> — Validated strict JSON pipeline
            execution with <code>X-Request-Id</code>
          </li>
        </ul>
      </div>
    </section>
  );
}

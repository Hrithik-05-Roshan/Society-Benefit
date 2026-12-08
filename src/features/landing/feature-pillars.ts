export interface FeaturePillar {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
  readonly detail: string;
  readonly source: string;
  readonly metricLabel: string;
  readonly metricValue: string;
}

export const FEATURE_PILLARS: readonly [FeaturePillar, ...FeaturePillar[]] = [
  {
    id: 'intake',
    label: 'Multi-Modal Messy Intake',
    summary:
      'Combine freeform text notes, Web Speech voice transcripts, and binary-verified images, PDFs, or audio clips.',
    detail: 'Uploads verify PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, and WEBM magic headers before reaching AI extraction.',
    source: 'src/shared/validation/file-signature.ts',
    metricLabel: 'Max Attachments',
    metricValue: '3 files · 4 MB each',
  },
  {
    id: 'prescreen',
    label: 'Deterministic Red-Flag Guard',
    summary:
      'Acute life-safety symptoms, electrical hazards, floodwaters, and crisis phrases trigger immediate escalation rules.',
    detail:
      'Deterministic pattern policies run before and after model synthesis so emergency 911/988 guidance cannot be suppressed.',
    source: 'src/domain/policies/emergency-prescreen.ts',
    metricLabel: 'Safety Contacts',
    metricValue: '911 · 988 · 211',
  },
  {
    id: 'grounding',
    label: 'OpenFDA & NWS Grounding',
    summary:
      'Claims are cross-checked against public FDA drug labels, National Weather Service alerts, and hazard rules.',
    detail:
      'Each verified claim produces a freshness-stamped evidence ledger entry separating verified facts from unknowns.',
    source: 'src/infrastructure/data-sources/',
    metricLabel: 'Ledger Buckets',
    metricValue: '4 Epistemic Tiers',
  },
  {
    id: 'confirm',
    label: 'Human-Confirmed Brief Export',
    summary:
      'High-stakes actions stay blocked or require manual checkbox review before exporting JSON or formula-safe CSV briefs.',
    detail:
      'CivicBridge never initiates autonomous calls or dosing directives; clinicians and caregivers remain in full control.',
    source: 'src/domain/policies/brief-export.ts',
    metricLabel: 'Export Formats',
    metricValue: 'JSON & CSV (Sanitized)',
  },
];

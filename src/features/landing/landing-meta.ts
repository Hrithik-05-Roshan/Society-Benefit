export interface ImpactMetricItem {
  readonly numeral: string;
  readonly label: string;
  readonly detail: string;
}

export interface FaqEntry {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface MenuCategoryItem {
  readonly id: string;
  readonly index: string;
  readonly title: string;
  readonly subtitle: string;
  readonly apiFocus: string;
  readonly href: string;
  readonly ctaLabel: string;
}

export const IMPACT_METRICS: readonly ImpactMetricItem[] = [
  {
    numeral: '6',
    label: 'Auditable Stages',
    detail: 'From magic-byte intake validation to policy-filtered, human-confirmed brief export.',
  },
  {
    numeral: '3',
    label: 'Critical Domains',
    detail: 'Medical polypharmacy, severe weather/electrical hazards, and civic lifeline shutoffs.',
  },
  {
    numeral: '4',
    label: 'Epistemic Tiers',
    detail: 'Observed Facts, AI Inferences, Verified Authorities, and Explicit Missing Unknowns.',
  },
  {
    numeral: '100%',
    label: 'Human-Gated',
    detail: 'Zero autonomous dosing, zero automatic 911/utility dialing, strict Zod & CSP boundaries.',
  },
];

export const LANDING_FAQS: readonly [FaqEntry, ...FaqEntry[]] = [
  {
    id: 'faq-inputs',
    question: 'What kinds of messy real-world inputs can CivicBridge handle?',
    answer:
      'You can mix freeform caregiver text, live browser Web Speech voice transcripts, city/ZIP location hints, and up to 3 binary-verified images, PDFs, or audio clips (max 4 MB each).',
  },
  {
    id: 'faq-emergency',
    question: 'Does CivicBridge replace 911, 988, or licensed clinicians?',
    answer:
      'No. CivicBridge is a decision-support triage bridge—not a medical, legal, or emergency dispatch authority. Acute red flags immediately highlight 911, 988, or 211 guidance.',
  },
  {
    id: 'faq-grounding',
    question: 'How does CivicBridge prevent AI hallucinations in emergencies?',
    answer:
      'Deterministic TypeScript safety policies evaluate inputs before AI extraction and filter generated summaries afterward, while OpenFDA, NWS, and Open-Meteo cross-check medication and hazard claims.',
  },
  {
    id: 'faq-privacy',
    question: 'How are uploaded documents and sensitive notes protected?',
    answer:
      'Submissions travel over TLS to your configured server for structured Gemini extraction. Documents are not persisted in server databases by default and never leave strict CSP boundaries.',
  },
  {
    id: 'faq-unknowns',
    question: 'What happens when critical details like dosage or allergies are missing?',
    answer:
      'Instead of guessing, CivicBridge conservatively locks higher risk tiers and isolates missing details in an explicit Open Unknowns section with targeted clarification prompts.',
  },
];

export const MENU_CATEGORIES: readonly [MenuCategoryItem, ...MenuCategoryItem[]] = [
  {
    id: 'cmd',
    index: '01',
    title: 'Triage Command',
    subtitle: 'Analyze chaotic notes, voice transcripts, and prescription/hazard files live.',
    apiFocus: 'Gemini Structured Extraction · Red-Flag Policies',
    href: '/app',
    ctaLabel: 'Open Triage Command',
  },
  {
    id: 'evidence',
    index: '02',
    title: 'Evidence Ledger',
    subtitle: 'Inspect timestamped OpenFDA, NWS, and Open-Meteo checks or export sanitized CSV.',
    apiFocus: 'Sortable Audit Table · CSV Formula Sanitization',
    href: '/app/evidence',
    ctaLabel: 'Open Evidence Ledger',
  },
  {
    id: 'rules',
    index: '03',
    title: 'Deterministic Safety Rules',
    subtitle: 'Inspect pure domain rules that block unsafe dosing or flood-entry advice.',
    apiFocus: 'Zero-I/O TypeScript Guardrails · 911/988 Escalation',
    href: '/app/rules',
    ctaLabel: 'Inspect Safety Rules',
  },
  {
    id: 'methodology',
    index: '04',
    title: '6-Stage Methodology',
    subtitle: 'Review system endpoints, payload limits, CSP security, and epistemic separation.',
    apiFocus: 'GET /api/config · POST /api/triage · GET /healthz',
    href: '/app/methodology',
    ctaLabel: 'Read Methodology',
  },
];

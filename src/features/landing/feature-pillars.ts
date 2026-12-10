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
    label: 'Notes, Voice & File Uploads',
    summary: 'Type a quick note, use microphone dictation, or attach photos, PDFs, or audio.',
    detail: 'Every uploaded file is checked for valid type and size (up to 3 files, 4 MB each) before analysis.',
    source: 'Images · PDFs · Audio · Voice',
    metricLabel: 'Upload Limit',
    metricValue: '3 files · 4 MB max',
  },
  {
    id: 'prescreen',
    label: 'Instant Red-Flag Alerts',
    summary: 'Dangerous symptoms, downed power lines, and floodwater trigger immediate 911/988 alerts.',
    detail: 'Hardcoded safety checks run first so urgent warnings are never hidden or delayed.',
    source: 'Built-in Safety Checks',
    metricLabel: 'Help Lines',
    metricValue: '911 · 988 · 211',
  },
  {
    id: 'grounding',
    label: 'Official FDA & Weather Checks',
    summary: 'Claims are checked live against OpenFDA drug labels and National Weather Service alerts.',
    detail: 'Verified facts are separated clearly from guesses and missing details.',
    source: 'OpenFDA · NWS · Open-Meteo',
    metricLabel: 'Fact Separation',
    metricValue: 'Verified vs Unknown',
  },
  {
    id: 'confirm',
    label: 'You Stay in Control',
    summary: 'Review each step yourself before saving a summary brief as JSON or CSV.',
    detail: 'CivicBridge never calls 911, utility companies, or suggests unsafe medical dosages on its own.',
    source: 'Human Review Required',
    metricLabel: 'Downloads',
    metricValue: 'JSON & Safe CSV',
  },
];

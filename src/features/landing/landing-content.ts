export interface LandingNavLink {
  readonly href: string;
  readonly label: string;
}

export interface WorkflowStepItem {
  readonly step: string;
  readonly tag: string;
  readonly title: string;
  readonly summary: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export interface DomainCaseStudy {
  readonly id: string;
  readonly indexLabel: string;
  readonly domain: string;
  readonly severityTag: string;
  readonly title: string;
  readonly summary: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export const LANDING_NAV_LINKS: readonly LandingNavLink[] = [
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#scenarios', label: 'Scenarios' },
  { href: '#safeguards', label: 'Safeguards' },
  { href: '/app/rules', label: 'Safety Rules' },
];

export const HERO_STATS: readonly { readonly value: string; readonly label: string }[] = [
  { value: 'Live GPS + NWS', label: 'Real-time local weather & hazard alerts' },
  { value: 'FDA Label Check', label: 'Cross-verifies medications & interactions' },
  { value: 'Zero Auto-Actions', label: 'Every exported step requires your review' },
];

export const WORKFLOW_STEPS: readonly WorkflowStepItem[] = [
  {
    step: '01',
    tag: 'Capture',
    title: 'Type, speak, share GPS, or upload files',
    summary:
      'Describe the situation naturally, use voice dictation, capture one-tap live coordinates, or attach up to 3 photos, PDFs, or audio clips.',
    imageSrc: '/images/triage-caregiver.jpg',
    imageAlt: 'Caregiver holding hands with an elderly person in a wheelchair',
  },
  {
    step: '02',
    tag: 'Verify Live',
    title: 'Deterministic rules + official public APIs',
    summary:
      'Red-flag safety rules run first, then claims cross-check against live OpenFDA drug warnings and National Weather Service alerts.',
    imageSrc: '/images/triage-tablet.jpg',
    imageAlt: 'Doctor reviewing medical details on a tablet with a family caregiver',
  },
  {
    step: '03',
    tag: 'Decide Safely',
    title: 'Act on a clear, human-approved checklist',
    summary:
      'See verified facts separated from missing unknowns, inspect blocked unsafe suggestions, and export a clean JSON or CSV brief.',
    imageSrc: '/images/triage-response.jpg',
    imageAlt: 'Emergency ambulance on a city street at night',
  },
];

export const DOMAIN_CASE_STUDIES: readonly DomainCaseStudy[] = [
  {
    id: 'medical-safety',
    indexLabel: '01',
    domain: 'Health & Medications',
    severityTag: 'FDA + 911 Gate',
    title: 'Catch dangerous drug overlaps immediately',
    summary:
      'If someone reports dizziness after combining Warfarin and Ibuprofen, CivicBridge surfaces an instant 911 escalation and official FDA bleeding warnings.',
    imageSrc: '/images/triage-medical.jpg',
    imageAlt: 'Prescription medication bottles organized for safety review',
  },
  {
    id: 'weather-hazard',
    indexLabel: '02',
    domain: 'Floods & Power Hazards',
    severityTag: 'GPS + NWS Live',
    title: 'Floodwater & downed-wire protection',
    summary:
      'Reports of flooded streets or sparking wires trigger live NWS alerts for your GPS coordinates and strict 35-foot electrical standoff guidance.',
    imageSrc: '/images/triage-weather.jpg',
    imageAlt: 'Flooded city street with an emergency rescue boat',
  },
  {
    id: 'civic-lifeline',
    indexLabel: '03',
    domain: 'Utilities & Home Aid',
    severityTag: '211 Lifeline Steps',
    title: 'Shutoff notices & oxygen backup planning',
    summary:
      'Upload a 48-hour power shutoff notice PDF alongside cold-weather exposure to align weather advisories, medical device backup steps, and 211 aid.',
    imageSrc: '/images/triage-civic.jpg',
    imageAlt: 'Utility lineworkers repairing overhead power lines',
  },
];

export interface WorkflowStepItem {
  readonly step: string;
  readonly tag: string;
  readonly title: string;
  readonly summary: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly cursorLabel: string;
}

export interface DomainCaseStudy {
  readonly id: string;
  readonly indexLabel: string;
  readonly domain: string;
  readonly title: string;
  readonly summary: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly badgeText: string;
}

export const WORKFLOW_STEPS: readonly WorkflowStepItem[] = [
  {
    step: '01',
    tag: 'Share',
    title: 'Add notes, voice, or files',
    summary: 'Paste a message, speak out loud, or attach up to 3 photos, PDFs, or audio clips.',
    imageSrc: '/images/triage-caregiver.jpg',
    imageAlt: 'Caregiver holding hands with an elderly person in a wheelchair',
    cursorLabel: 'Start',
  },
  {
    step: '02',
    tag: 'Check',
    title: 'Automatic safety & fact checks',
    summary: 'Cross-checks FDA medication warnings, live weather alerts, and built-in danger rules.',
    imageSrc: '/images/triage-tablet.jpg',
    imageAlt: 'Doctor reviewing medical details on a tablet with a family caregiver',
    cursorLabel: 'Verify',
  },
  {
    step: '03',
    tag: 'Act',
    title: 'Clear, safe next steps',
    summary: 'Get a simple checklist showing urgent warnings, missing questions, and verified facts.',
    imageSrc: '/images/triage-response.jpg',
    imageAlt: 'Emergency ambulance on a city street at night',
    cursorLabel: 'Protect',
  },
];

export const DOMAIN_CASE_STUDIES: readonly DomainCaseStudy[] = [
  {
    id: 'medical-safety',
    indexLabel: '01',
    domain: 'Health & Medications',
    title: 'Catch dangerous medicine mix-ups fast',
    summary:
      'If someone takes Warfarin plus Ibuprofen and feels dizzy, CivicBridge flags urgent 911 warning signs and checks official FDA alerts.',
    imageSrc: '/images/triage-medical.jpg',
    imageAlt: 'Prescription medication bottles organized for safety review',
    badgeText: 'Medical · OpenFDA Verified',
  },
  {
    id: 'weather-hazard',
    indexLabel: '02',
    domain: 'Storms & Floods',
    title: 'Live weather and downed power line warnings',
    summary:
      'Reports of rising floodwater or sparking wires trigger real National Weather Service checks and strict 35-foot stay-back safety rules.',
    imageSrc: '/images/triage-weather.jpg',
    imageAlt: 'Flooded city street with an emergency rescue boat',
    badgeText: 'Weather · NWS & Open-Meteo',
  },
  {
    id: 'civic-lifeline',
    indexLabel: '03',
    domain: 'Power & Home Aid',
    title: 'Protect homes with shutoff notices or oxygen needs',
    summary:
      'Upload a 48-hour shutoff letter PDF to pair cold-weather checks with urgent 211 relief and medical-priority utility steps.',
    imageSrc: '/images/triage-civic.jpg',
    imageAlt: 'Utility lineworkers repairing overhead power lines',
    badgeText: 'Civic · 211 Lifeline Aid',
  },
];

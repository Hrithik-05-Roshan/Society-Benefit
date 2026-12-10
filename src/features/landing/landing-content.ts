export interface WorkflowStepItem {
  readonly step: string;
  readonly tag: string;
  readonly title: string;
  readonly summary: string;
  readonly detail: string;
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
  readonly safeguards: readonly string[];
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly photoCredit: string;
  readonly badgeText: string;
}

export const MARQUEE_AUTHORITIES: readonly string[] = [
  'OpenFDA Drug Labels',
  'National Weather Service Alerts',
  'Open-Meteo Live Hydrology',
  'Deterministic Red-Flag Guard',
  '4-Bucket Epistemic Ledger',
  'Magic-Byte Upload Verification',
  'Human-Confirmed Brief Export',
];

export const WORKFLOW_STEPS: readonly WorkflowStepItem[] = [
  {
    step: '01',
    tag: 'Unstructured Intake',
    title: 'Drop messy notes, voice, or photos',
    summary:
      'Caregivers rarely write tidy forms in a crisis. Paste urgent messages, dictate via Web Speech, or attach pill bottle photos and PDF notices.',
    detail: 'Up to 3 binary-verified files (PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, WEBM), max 4 MB each.',
    imageSrc: '/images/triage-caregiver.jpg',
    imageAlt: 'Caregiver holding hands with an elderly person in a wheelchair during home support',
    cursorLabel: 'Intake',
  },
  {
    step: '02',
    tag: 'Deterministic + Live Checks',
    title: 'Cross-verify with public authorities',
    summary:
      'Deterministic red-flag rules inspect input before and after Gemini extraction, while OpenFDA, NWS, and Open-Meteo check every claim live.',
    detail: 'Flags anticoagulant + NSAID bleeding risks, acetaminophen stacking, flash floods, and downed wires.',
    imageSrc: '/images/triage-tablet.jpg',
    imageAlt: 'Clinician reviewing diagnostic scan findings on a digital tablet with a caregiver',
    cursorLabel: 'Verify',
  },
  {
    step: '03',
    tag: 'Human Command',
    title: 'Act only on evidence-tiered guidance',
    summary:
      'Receive a structured checklist separating verified facts from open unknowns—highlighting 911/988/211 escalation when needed, never autonomous orders.',
    detail: 'Requires manual checkbox confirmation before exporting JSON or formula-safe CSV responder briefs.',
    imageSrc: '/images/triage-response.jpg',
    imageAlt: 'Emergency ambulance illuminated at night responding across an urban crosswalk',
    cursorLabel: 'Protect',
  },
];

export const DOMAIN_CASE_STUDIES: readonly DomainCaseStudy[] = [
  {
    id: 'medical-safety',
    indexLabel: 'CASE 01',
    domain: 'Caregiver Medication & Symptom Triage',
    title: 'Prevent silent polypharmacy harm before it escalates',
    summary:
      'When an elderly parent mixes Warfarin, Ibuprofen, and Tylenol Extra Strength amid sudden dizziness, CivicBridge immediately elevates 911 escalation and cross-checks FDA boxed bleeding warnings.',
    safeguards: ['911 Pre-Screen Locked', 'OpenFDA Boxed Warning', 'Autonomous Dosing Blocked'],
    imageSrc: '/images/triage-medical.jpg',
    imageAlt: 'Orange prescription medication bottles organized for caregiver polypharmacy review',
    photoCredit: 'Photo by Haley Lawrence on Unsplash',
    badgeText: 'CRITICAL · OpenFDA Verified',
  },
  {
    id: 'weather-hazard',
    indexLabel: 'CASE 02',
    domain: 'Severe Storm & Downed Power Line Hazards',
    title: 'Live weather telemetry meets physical safety rules',
    summary:
      'Reports of rising underpass water near sparking utility wires trigger immediate NWS alert correlation, enforce the 35-foot downed-wire isolation perimeter, and block flood-crossing suggestions.',
    safeguards: ['NWS Live Alert Sync', 'Open-Meteo Precipitation', '35ft Wire Safety Rule'],
    imageSrc: '/images/triage-weather.jpg',
    imageAlt: 'Flooded city roadway with State Emergency Service rescue boat deployed near buildings',
    photoCredit: 'Photo by Conservation Commons on Unsplash',
    badgeText: 'HIGH · NWS & Open-Meteo',
  },
  {
    id: 'civic-lifeline',
    indexLabel: 'CASE 03',
    domain: '48-Hour Utility Shutoff & Home Oxygen Aid',
    title: 'Protect medically vulnerable households from cold & shutoffs',
    summary:
      'Combines an uploaded shutoff notice PDF with sub-freezing forecast verification and medical-equipment priority flags to guide 211 relief programs and emergency utility restoration calls.',
    safeguards: ['PDF Magic-Byte Check', '211 Relief Escalation', 'Sanitized CSV Brief'],
    imageSrc: '/images/triage-civic.jpg',
    imageAlt: 'Electrical utility linemen working on elevated cherry pickers along distribution power lines',
    photoCredit: 'Photo by American Public Power Association on Unsplash',
    badgeText: 'URGENT · Civic Lifeline 211',
  },
];

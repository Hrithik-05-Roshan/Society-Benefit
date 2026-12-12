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
  readonly title: string;
  readonly summary: string;
  readonly imageSrc: string;
  readonly imageAlt: string;
}

export const WORKFLOW_STEPS: readonly WorkflowStepItem[] = [
  {
    step: '01',
    tag: 'Likho ya Bolo',
    title: 'Apni baat share karo (No jargon!)',
    summary: 'Jo dimaag mein aaye type karo, mic se bolo, ya dawai/notice ki photo ya PDF daal do (max 3 files).',
    imageSrc: '/images/triage-caregiver.jpg',
    imageAlt: 'Caregiver holding hands with an elderly person in a wheelchair',
  },
  {
    step: '02',
    tag: 'Fact Check',
    title: 'Hum rules aur alerts check karte hain',
    summary: 'Built-in danger rules, FDA dawai warnings, aur live mausam alerts turant cross-check hote hain.',
    imageSrc: '/images/triage-tablet.jpg',
    imageAlt: 'Doctor reviewing medical details on a tablet with a family caregiver',
  },
  {
    step: '03',
    tag: 'Action Plan',
    title: 'Saaf, readable checklist pao',
    summary: 'Ek clean report page par dekho kya urgent hai, kya info missing hai, aur ab kya karna sahi rahega.',
    imageSrc: '/images/triage-response.jpg',
    imageAlt: 'Emergency ambulance on a city street at night',
  },
];

export const DOMAIN_CASE_STUDIES: readonly DomainCaseStudy[] = [
  {
    id: 'medical-safety',
    indexLabel: '01',
    domain: 'Health & Dawaiyan',
    title: 'Mix-up mat karo — dawaiyon ka safety check',
    summary:
      'Agar kisi ne Warfarin ke saath Ibuprofen li aur chakkar aa rahe hain, hum turant 911 alert aur official FDA warning dikhate hain.',
    imageSrc: '/images/triage-medical.jpg',
    imageAlt: 'Prescription medication bottles organized for safety review',
  },
  {
    id: 'weather-hazard',
    indexLabel: '02',
    domain: 'Baarish & Hazards',
    title: 'Flood aur toote power wire ka live alert',
    summary:
      'Sadak par paani ya sparking wire ki report par live weather alerts aur 35-foot door rehne ke strict safety rules milte hain.',
    imageSrc: '/images/triage-weather.jpg',
    imageAlt: 'Flooded city street with an emergency rescue boat',
  },
  {
    id: 'civic-lifeline',
    indexLabel: '03',
    domain: 'Bijli & Home Aid',
    title: 'Shutoff notice aur oxygen backup madad',
    summary:
      '48-hour power cut letter ki PDF daalo — thand ke mausam ki warning aur 211 helpline steps ek jagah milenge.',
    imageSrc: '/images/triage-civic.jpg',
    imageAlt: 'Utility lineworkers repairing overhead power lines',
  },
];

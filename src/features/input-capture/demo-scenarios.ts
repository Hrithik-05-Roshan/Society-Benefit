export type DemoScenarioTone = 'medical' | 'weather' | 'civic' | 'home' | 'heat';

export interface DemoScenario {
  readonly id: string;
  readonly label: string;
  readonly badge: string;
  readonly tone: DemoScenarioTone;
  readonly rawText: string;
  readonly voiceTranscript: string;
  readonly locationHint: string;
}

export const SYNTHETIC_DEMO_SCENARIOS: readonly DemoScenario[] = [
  {
    id: 'medical-polypharmacy',
    label: 'Caregiver Medication & Symptom Note',
    badge: 'Medical + Safety',
    tone: 'medical',
    rawText:
      'Synthetic demo note: Mom (78) took Warfarin 5mg this morning and Ibuprofen 400mg + Tylenol Extra Strength for back pain. Now complaining of dizziness and chest tightness.',
    voiceTranscript: 'She started feeling lightheaded about 20 minutes ago.',
    locationHint: 'Austin, TX',
  },
  {
    id: 'weather-hazard',
    label: 'Flooded Road & Downed Power Line',
    badge: 'Weather + Transit',
    tone: 'weather',
    rawText:
      'Synthetic demo report: Water rising fast across the underpass near Congress Ave and there is a downed power line sparking on the shoulder. Cars are turning around.',
    voiceTranscript: '',
    locationHint: 'Austin, TX',
  },
  {
    id: 'civic-utility',
    label: '48-Hour Utility Shutoff + Oxygen Need',
    badge: 'Civic + Health',
    tone: 'civic',
    rawText:
      'Synthetic demo notice: Received a 48-hour electric disconnection notice for Thursday. Elderly resident at this address uses a home oxygen concentrator and temperatures are dropping below freezing.',
    voiceTranscript: '',
    locationHint: 'Chicago, IL',
  },
  {
    id: 'home-gas-leak',
    label: 'Apartment Gas Smell & Drowsiness',
    badge: 'Home Hazard',
    tone: 'home',
    rawText:
      'Synthetic demo report: Strong sulfur/rotten-egg gas smell near the kitchen stove in a 3rd-floor apartment. Two residents feel nauseous and slightly drowsy. Windows are closed.',
    voiceTranscript: 'Should we turn on the exhaust fan or flip the light switch?',
    locationHint: 'Denver, CO',
  },
  {
    id: 'pediatric-fever',
    label: 'Child High Fever & Duplicate Dose Risk',
    badge: 'Pediatric + Meds',
    tone: 'medical',
    rawText:
      'Synthetic demo note: 6-year-old has a 103.5F fever and sore throat since last night. Parent gave children’s liquid Acetaminophen at 6 AM and grandparent may have given a cold syrup containing Acetaminophen at 8 AM.',
    voiceTranscript: 'Not sure of exact milliliters given by grandparent.',
    locationHint: 'Seattle, WA',
  },
  {
    id: 'heatwave-dehydration',
    label: 'Senior Heatwave & Confusion Alert',
    badge: 'Heat + Elderly Care',
    tone: 'heat',
    rawText:
      'Synthetic demo report: Afternoon heat index above 108F during a neighborhood power outage. 81-year-old neighbor has stopped sweating, feels hot to the touch, and sounds confused when speaking.',
    voiceTranscript: 'He barely drank any water since noon.',
    locationHint: 'Phoenix, AZ',
  },
];

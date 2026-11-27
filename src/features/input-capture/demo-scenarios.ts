import {
  MAX_ATTACHMENT_BYTES,
  SUPPORTED_MIME_TYPES,
  type SupportedMimeType,
} from '@/shared/validation/file-signature';
import type { TriageAttachment } from '@/shared/validation/triage-input-schema';

export interface DemoScenario {
  readonly id: string;
  readonly label: string;
  readonly badge: string;
  readonly rawText: string;
  readonly voiceTranscript: string;
  readonly locationHint: string;
}

export const SYNTHETIC_DEMO_SCENARIOS: readonly DemoScenario[] = [
  {
    id: 'medical-polypharmacy',
    label: 'Caregiver Medication & Symptom Note',
    badge: 'Medical + Safety',
    rawText:
      'Synthetic demo note: Mom (78) took Warfarin 5mg this morning and Ibuprofen 400mg + Tylenol Extra Strength for back pain. Now complaining of dizziness and chest tightness.',
    voiceTranscript: 'She started feeling lightheaded about 20 minutes ago.',
    locationHint: 'Austin, TX',
  },
  {
    id: 'weather-hazard',
    label: 'Flooded Road & Downed Power Line',
    badge: 'Weather + Transit',
    rawText:
      'Synthetic demo report: Water rising fast across the underpass near Congress Ave and there is a downed power line sparking on the shoulder. Cars are turning around.',
    voiceTranscript: '',
    locationHint: 'Austin, TX',
  },
  {
    id: 'civic-utility',
    label: '48-Hour Utility Shutoff + Oxygen Need',
    badge: 'Civic + Health',
    rawText:
      'Synthetic demo notice: Received a 48-hour electric disconnection notice for Thursday. Elderly resident at this address uses a home oxygen concentrator and temperatures are dropping below freezing.',
    voiceTranscript: '',
    locationHint: 'Chicago, IL',
  },
];

export interface ClientAttachmentDraft extends TriageAttachment {
  readonly sizeBytes: number;
  readonly previewUrl?: string;
}

function isSupportedMimeType(mime: string): mime is SupportedMimeType {
  return (SUPPORTED_MIME_TYPES as readonly string[]).includes(mime);
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => {
      reject(new Error(`Unable to read file ${file.name}.`));
    };
    reader.readAsDataURL(file);
  });
}

export async function convertFileToDraft(file: File): Promise<ClientAttachmentDraft> {
  if (!isSupportedMimeType(file.type)) {
    throw new Error(
      `Unsupported file format "${file.type || file.name}". Use PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, or WEBM.`,
    );
  }
  if (file.size === 0 || file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error(`File "${file.name}" must be between 1 byte and 4 MB.`);
  }

  const base64Data = await readFileAsBase64(file);
  const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
  return {
    id: `${file.name}-${String(Date.now())}`,
    fileName: file.name,
    mimeType: file.type,
    base64Data,
    sizeBytes: file.size,
    ...(previewUrl ? { previewUrl } : {}),
  };
}

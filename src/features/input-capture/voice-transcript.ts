import { MAX_INPUT_TEXT_LENGTH } from '@/shared/validation/constants';

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string } | undefined;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

export interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

export function extractFinalTranscript(event: SpeechRecognitionEventLike): string {
  let addition = '';
  for (let i = event.resultIndex; i < event.results.length; i += 1) {
    const result = event.results[i];
    if (result?.isFinal && result[0]?.transcript) {
      addition += `${result[0].transcript} `;
    }
  }
  return addition.trim();
}

export function appendBoundedTranscript(
  existing: string,
  addition: string,
  maxLength: number = MAX_INPUT_TEXT_LENGTH,
): { readonly next: string; readonly truncated: boolean } {
  const cleanAddition = addition.trim();
  if (cleanAddition.length === 0) {
    return { next: existing.slice(0, maxLength), truncated: existing.length > maxLength };
  }
  const cappedExisting = existing.slice(0, maxLength);
  const separator = cappedExisting.length > 0 && !/\s$/.test(cappedExisting) ? ' ' : '';
  const combined = `${cappedExisting}${separator}${cleanAddition}`;
  if (combined.length <= maxLength) {
    return { next: combined, truncated: false };
  }
  return { next: combined.slice(0, maxLength), truncated: true };
}

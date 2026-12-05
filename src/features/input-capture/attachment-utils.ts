import {
  MAX_ATTACHMENT_COUNT,
  MAX_ATTACHMENT_ID_LENGTH,
  MAX_ATTACHMENT_MB,
  MAX_ATTACHMENT_SIZE_BYTES,
  SUPPORTED_FORMAT_LABEL,
  SUPPORTED_MIME_TYPES,
  type SupportedMimeType,
} from '@/shared/validation/constants';
import type { TriageAttachment } from '@/shared/validation/triage-input-schema';

export interface ClientAttachmentDraft extends TriageAttachment {
  readonly sizeBytes: number;
  readonly previewUrl?: string;
}

function isSupportedMimeType(mime: string): mime is SupportedMimeType {
  return (SUPPORTED_MIME_TYPES as readonly string[]).includes(mime);
}

function createAttachmentId(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `att-${hex}`.slice(0, MAX_ATTACHMENT_ID_LENGTH);
}

export function revokeAttachmentPreviews(attachments: readonly ClientAttachmentDraft[]): void {
  for (const att of attachments) {
    if (att.previewUrl) {
      URL.revokeObjectURL(att.previewUrl);
    }
  }
}

export function mergeAttachmentDrafts(
  current: readonly ClientAttachmentDraft[],
  incoming: readonly ClientAttachmentDraft[],
): { readonly next: ClientAttachmentDraft[]; readonly error: string | null } {
  const seenIds = new Set(current.map((item) => item.id));
  const uniqueIncoming: ClientAttachmentDraft[] = [];

  for (const draft of incoming) {
    if (seenIds.has(draft.id)) {
      if (draft.previewUrl) {
        URL.revokeObjectURL(draft.previewUrl);
      }
      continue;
    }
    seenIds.add(draft.id);
    uniqueIncoming.push(draft);
  }

  const availableSlots = Math.max(0, MAX_ATTACHMENT_COUNT - current.length);
  if (uniqueIncoming.length > availableSlots) {
    const accepted = uniqueIncoming.slice(0, availableSlots);
    revokeAttachmentPreviews(uniqueIncoming.slice(availableSlots));
    return {
      next: [...current, ...accepted],
      error: `You can attach up to ${String(MAX_ATTACHMENT_COUNT)} files per triage request.`,
    };
  }

  return {
    next: [...current, ...uniqueIncoming],
    error: null,
  };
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
      `Unsupported file format "${file.type || file.name}". Use ${SUPPORTED_FORMAT_LABEL}.`,
    );
  }
  if (file.size === 0 || file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    throw new Error(
      `File "${file.name}" must be between 1 byte and ${String(MAX_ATTACHMENT_MB)} MB.`,
    );
  }

  const base64Data = await readFileAsBase64(file);
  const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
  return {
    id: createAttachmentId(),
    fileName: file.name,
    mimeType: file.type,
    base64Data,
    sizeBytes: file.size,
    ...(previewUrl ? { previewUrl } : {}),
  };
}

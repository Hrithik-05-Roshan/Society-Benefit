export const MAX_INPUT_TEXT_LENGTH = 12000;
export const MAX_LOCATION_LENGTH = 120;
export const MAX_CLARIFICATION_LENGTH = 2000;

export const MAX_ATTACHMENT_SIZE_BYTES = 4 * 1024 * 1024;
export const MAX_ATTACHMENT_MB = MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024);
export const MAX_ATTACHMENT_COUNT = 3;
export const MAX_ATTACHMENT_ID_LENGTH = 64;
export const MAX_ATTACHMENT_FILENAME_LENGTH = 160;
export const MAX_ATTACHMENT_BASE64_LENGTH = 6_000_000;
export const MAX_REQUEST_BODY_BYTES = 18 * 1024 * 1024;

export const SUPPORTED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'audio/wav',
  'audio/mpeg',
  'audio/ogg',
  'audio/webm',
] as const;

export type SupportedMimeType = (typeof SUPPORTED_MIME_TYPES)[number];

export const SUPPORTED_FORMAT_LABEL = 'PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, or WEBM';
export const ATTACHMENT_ACCEPT_ATTRIBUTE =
  '.png,.jpg,.jpeg,.webp,.pdf,.wav,.mp3,.ogg,.webm,image/png,image/jpeg,image/webp,application/pdf,audio/*';

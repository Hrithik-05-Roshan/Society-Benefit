import { z } from 'zod';
import {
  MAX_ATTACHMENT_BASE64_LENGTH,
  MAX_ATTACHMENT_COUNT,
  MAX_ATTACHMENT_FILENAME_LENGTH,
  MAX_ATTACHMENT_ID_LENGTH,
  MAX_CLARIFICATION_LENGTH,
  MAX_INPUT_TEXT_LENGTH,
  MAX_LOCATION_LENGTH,
  SUPPORTED_MIME_TYPES,
} from './constants';

export const InputSourceModalitySchema = z.enum([
  'text',
  'voice_transcript',
  'image',
  'pdf_document',
  'audio_recording',
]);

const TriageAttachmentSchema = z.object({
  id: z.string().trim().min(1).max(MAX_ATTACHMENT_ID_LENGTH),
  fileName: z.string().trim().min(1).max(MAX_ATTACHMENT_FILENAME_LENGTH),
  mimeType: z.enum(SUPPORTED_MIME_TYPES),
  base64Data: z.string().min(4).max(MAX_ATTACHMENT_BASE64_LENGTH),
});

export const TriageRequestSchema = z
  .object({
    rawText: z.string().max(MAX_INPUT_TEXT_LENGTH).default(''),
    voiceTranscript: z.string().max(MAX_INPUT_TEXT_LENGTH).default(''),
    locationHint: z.string().trim().max(MAX_LOCATION_LENGTH).optional(),
    attachments: z.array(TriageAttachmentSchema).max(MAX_ATTACHMENT_COUNT).default([]),
    clarifications: z.string().max(MAX_CLARIFICATION_LENGTH).optional(),
    isSyntheticDemo: z.boolean().default(false),
  })
  .refine(
    (data) =>
      data.rawText.trim().length > 0 ||
      data.voiceTranscript.trim().length > 0 ||
      data.attachments.length > 0,
    {
      error: 'Provide at least text notes, a voice transcript, or a supported attachment.',
    },
  );

export type InputSourceModality = z.infer<typeof InputSourceModalitySchema>;
export type TriageAttachment = z.infer<typeof TriageAttachmentSchema>;
export type TriageRequest = z.infer<typeof TriageRequestSchema>;

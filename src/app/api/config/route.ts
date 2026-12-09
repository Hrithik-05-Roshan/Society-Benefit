import { NextResponse } from 'next/server';
import { loadServerConfig } from '@/shared/configuration/env';
import {
  MAX_ATTACHMENT_COUNT,
  MAX_ATTACHMENT_MB,
  MAX_CLARIFICATION_LENGTH,
  MAX_INPUT_TEXT_LENGTH,
  MAX_LOCATION_LENGTH,
  MAX_REQUEST_BODY_BYTES,
  SUPPORTED_MIME_TYPES,
} from '@/shared/validation/constants';

export function GET(): NextResponse {
  const config = loadServerConfig();
  return NextResponse.json(
    {
      service: 'civicbridge',
      geminiConfigured: Boolean(config.geminiApiKey),
      geminiModel: config.geminiModel,
      liveVerificationEnabled: config.liveVerificationEnabled,
      testFixtureMode: config.testFixtureMode,
      limits: {
        maxInputTextLength: MAX_INPUT_TEXT_LENGTH,
        maxLocationLength: MAX_LOCATION_LENGTH,
        maxClarificationLength: MAX_CLARIFICATION_LENGTH,
        maxAttachmentMb: MAX_ATTACHMENT_MB,
        maxAttachmentCount: MAX_ATTACHMENT_COUNT,
        maxRequestBodyBytes: MAX_REQUEST_BODY_BYTES,
        supportedMimeTypes: [...SUPPORTED_MIME_TYPES],
        rateLimitMaxRequests: config.rateLimitMaxRequests,
        rateLimitWindowMs: config.rateLimitWindowMs,
      },
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    },
  );
}

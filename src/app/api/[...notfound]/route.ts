import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { AppError } from '@/shared/errors/app-error';
import { logEvent } from '@/shared/utilities/logger';
import { isValidRequestId } from '@/shared/utilities/safe';

function respondNotFound(request: Request): NextResponse {
  const inboundId = request.headers.get('x-request-id');
  const requestId = isValidRequestId(inboundId) ? inboundId : randomUUID();
  const notFound = new AppError({
    code: 'NOT_FOUND',
    httpStatus: 404,
    userMessage: 'No API endpoint matches this route.',
    recoveryGuidance:
      'Check the CivicBridge OpenAPI contract for supported endpoints (/api/health, /api/config, /api/triage).',
    retryable: false,
  });

  logEvent('warn', 'Unknown API route requested', {
    requestId,
    stage: 'route',
    errorCode: notFound.code,
    meta: { method: request.method, status: 404 },
  });

  return NextResponse.json(notFound.toPublicResponse(requestId), {
    status: 404,
    headers: {
      'X-Request-Id': requestId,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function GET(request: Request): NextResponse {
  return respondNotFound(request);
}

export function POST(request: Request): NextResponse {
  return respondNotFound(request);
}

export function PUT(request: Request): NextResponse {
  return respondNotFound(request);
}

export function PATCH(request: Request): NextResponse {
  return respondNotFound(request);
}

export function DELETE(request: Request): NextResponse {
  return respondNotFound(request);
}

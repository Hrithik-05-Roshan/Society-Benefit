import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { processTriageRequest } from '@/application/use-cases/process-triage-request';
import { createTriageRuntimeServices } from '@/infrastructure/composition/triage-service-factory';
import { loadServerConfig } from '@/shared/configuration/env';
import { AppError, normalizeUnknownError } from '@/shared/errors/app-error';
import { logEvent } from '@/shared/utilities/logger';

const MAX_REQUEST_BODY_BYTES = 18 * 1024 * 1024;

function resolveClientIdentifier(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }
  return request.headers.get('x-real-ip') ?? 'local-client';
}

function isOriginPermitted(request: Request, allowedOrigins: readonly string[]): boolean {
  const origin = request.headers.get('origin');
  if (!origin) {
    return true;
  }
  const host = request.headers.get('host');
  if (host && (origin === `http://${host}` || origin === `https://${host}`)) {
    return true;
  }
  return allowedOrigins.includes(origin);
}

async function parseJsonPayload(request: Request): Promise<unknown> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new AppError({
      code: 'INVALID_INPUT',
      httpStatus: 415,
      userMessage: 'Content-Type must be application/json.',
      recoveryGuidance: 'Submit requests using JSON encoding.',
      retryable: false,
    });
  }
  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BODY_BYTES) {
    throw new AppError({
      code: 'INVALID_INPUT',
      httpStatus: 413,
      userMessage: 'Request payload exceeds maximum allowed size.',
      recoveryGuidance: 'Reduce attachment sizes under 4 MB each and retry.',
      retryable: false,
    });
  }
  try {
    return await request.json();
  } catch {
    throw new AppError({
      code: 'INVALID_INPUT',
      httpStatus: 400,
      userMessage: 'Malformed JSON request body.',
      recoveryGuidance: 'Verify your request format and retry.',
      retryable: false,
    });
  }
}

function enforceSecurityAndRateLimit(request: Request): void {
  const config = loadServerConfig();
  if (!isOriginPermitted(request, config.allowedOrigins)) {
    throw new AppError({
      code: 'AUTHORIZATION_ERROR',
      httpStatus: 403,
      userMessage: 'Cross-origin request blocked by security policy.',
      recoveryGuidance: 'Use the application from an authorized origin.',
      retryable: false,
    });
  }

  const services = createTriageRuntimeServices();
  const rateDecision = services.rateLimiter.check(resolveClientIdentifier(request));
  if (!rateDecision.allowed) {
    throw new AppError({
      code: 'RATE_LIMITED',
      httpStatus: 429,
      userMessage: 'Too many triage requests from this client.',
      recoveryGuidance:
        'Wait up to one minute before submitting again, or call 911 for urgent emergencies.',
      retryable: true,
    });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const requestId = randomUUID();
  const startMs = Date.now();

  try {
    enforceSecurityAndRateLimit(request);
    const services = createTriageRuntimeServices();
    const rawBody = await parseJsonPayload(request);
    const plan = await processTriageRequest({
      rawBody,
      requestId,
      extractor: services.extractor,
      externalVerifier: services.externalVerifier,
      signal: request.signal,
    });

    logEvent('info', 'Triage pipeline completed', {
      requestId,
      stage: 'complete',
      latencyMs: Date.now() - startMs,
      meta: { riskLevel: plan.riskLevel, domainCount: plan.detectedDomains.length },
    });

    return NextResponse.json(plan, {
      status: 200,
      headers: {
        'X-Request-Id': requestId,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    const normalized = normalizeUnknownError(error);
    logEvent('error', normalized.internalDetail ?? normalized.userMessage, {
      requestId,
      stage: 'error',
      latencyMs: Date.now() - startMs,
      errorCode: normalized.code,
    });

    return NextResponse.json(normalized.toPublicResponse(requestId), {
      status: normalized.httpStatus,
      headers: {
        'X-Request-Id': requestId,
        'Cache-Control': 'no-store',
      },
    });
  }
}

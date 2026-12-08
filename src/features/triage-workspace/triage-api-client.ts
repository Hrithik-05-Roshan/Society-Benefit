import { z } from 'zod';
import type { TriageFormValues } from '@/features/input-capture';
import { VerifiedActionPlanSchema, type VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

export type WorkspaceState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly plan: VerifiedActionPlan }
  | {
      readonly status: 'error';
      readonly message: string;
      readonly guidance: string;
      readonly retryable: boolean;
    };

const PublicErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string().min(1),
    recoveryGuidance: z.string().min(1),
    retryable: z.boolean(),
    requestId: z.string(),
  }),
});

export type TriageResponseState = Extract<WorkspaceState, { readonly status: 'success' | 'error' }>;

function buildSafeErrorState(message: string, guidance: string, retryable = true): TriageResponseState {
  return { status: 'error', message, guidance, retryable };
}

function parseJsonBody(rawText: string, contentType: string): { ok: true; data: unknown } | { ok: false } {
  const trimmed = rawText.trim();
  if (trimmed.length === 0 || contentType.includes('text/html') || trimmed.startsWith('<')) {
    return { ok: false };
  }
  try {
    return { ok: true, data: JSON.parse(rawText) as unknown };
  } catch {
    return { ok: false };
  }
}

function resolveHttpErrorState(status: number, rawText: string, contentType: string): TriageResponseState {
  const parsed = parseJsonBody(rawText, contentType);
  if (parsed.ok) {
    const structured = PublicErrorResponseSchema.safeParse(parsed.data);
    if (structured.success) {
      const { error } = structured.data;
      return buildSafeErrorState(error.message, error.recoveryGuidance, error.retryable);
    }
  }
  const retryable = status >= 500 || status === 429 || status === 408;
  const label = rawText.trim().length === 0 ? 'empty response' : 'unexpected server response';
  return buildSafeErrorState(
    `Unable to complete triage verification (${label}, HTTP ${String(status)}).`,
    'Please retry shortly. For immediate emergencies, call 911.',
    retryable,
  );
}

export async function parseTriageHttpResponse(response: Response): Promise<TriageResponseState> {
  const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
  const rawText = await response.text();

  if (!response.ok) {
    return resolveHttpErrorState(response.status, rawText, contentType);
  }

  if (rawText.trim().length === 0) {
    return buildSafeErrorState(
      `Server returned an empty response (HTTP ${String(response.status)}).`,
      'Please retry your request.',
      true,
    );
  }

  const parsedJson = parseJsonBody(rawText, contentType);
  if (!parsedJson.ok) {
    const kind = contentType.includes('json') ? 'malformed JSON' : 'unexpected non-JSON';
    return buildSafeErrorState(
      `Server returned a ${kind} response (HTTP ${String(response.status)}).`,
      'Please retry your request. For immediate emergencies, call 911.',
      true,
    );
  }

  const validated = VerifiedActionPlanSchema.safeParse(parsedJson.data);
  if (!validated.success) {
    return buildSafeErrorState('Server returned an unexpected triage plan format.', 'Please retry your request.', true);
  }
  return { status: 'success', plan: validated.data };
}

function isAbortException(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { readonly name: unknown }).name === 'AbortError'
  );
}

function statusMessageForResult(nextState: TriageResponseState): string {
  if (nextState.status === 'success') {
    return `Triage complete. Risk level assessed as ${nextState.plan.riskLevel}.`;
  }
  return `Triage failed: ${nextState.message}`;
}

export async function performTriageCall(params: {
  readonly values: TriageFormValues;
  readonly clarifications?: string;
  readonly signal: AbortSignal;
}): Promise<{ readonly nextState: WorkspaceState; readonly statusText: string }> {
  try {
    const nextState = await executeTriageRequest(params);
    return { nextState, statusText: statusMessageForResult(nextState) };
  } catch (error) {
    if (isAbortException(error)) {
      return { nextState: { status: 'idle' }, statusText: 'Triage request cancelled.' };
    }
    return {
      nextState: {
        status: 'error',
        message: 'Network connection interrupted while contacting CivicBridge.',
        guidance: 'Check your connection and retry. For immediate emergencies, call 911.',
        retryable: true,
      },
      statusText: 'Network error during triage request.',
    };
  }
}

async function executeTriageRequest(params: {
  readonly values: TriageFormValues;
  readonly clarifications?: string;
  readonly signal: AbortSignal;
}): Promise<TriageResponseState> {
  const response = await fetch('/api/triage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: params.signal,
    body: JSON.stringify({
      rawText: params.values.rawText,
      voiceTranscript: params.values.voiceTranscript,
      ...(params.values.locationHint.trim().length > 0 ? { locationHint: params.values.locationHint.trim() } : {}),
      attachments: params.values.attachments.map(({ id, fileName, mimeType, base64Data }) => ({
        id,
        fileName,
        mimeType,
        base64Data,
      })),
      ...(params.clarifications ? { clarifications: params.clarifications } : {}),
      isSyntheticDemo: params.values.isSyntheticDemo,
    }),
  });

  return parseTriageHttpResponse(response);
}

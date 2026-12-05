import type { z } from 'zod';

type JsonFetchOutcome<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly kind: 'http'; readonly status: number }
  | { readonly ok: false; readonly kind: 'schema' };

export function createCombinedSignal(timeoutMs: number, externalSignal?: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return externalSignal ? AbortSignal.any([externalSignal, timeoutSignal]) : timeoutSignal;
}

export async function fetchValidatedJson<T>(params: {
  readonly url: string;
  readonly headers?: Record<string, string>;
  readonly signal: AbortSignal;
  readonly fetcher: typeof fetch;
  readonly schema: z.ZodType<T>;
}): Promise<JsonFetchOutcome<T>> {
  const init: RequestInit = params.headers
    ? { method: 'GET', headers: params.headers, signal: params.signal }
    : { signal: params.signal };
  const response = await params.fetcher(params.url, init);
  if (!response.ok) {
    return { ok: false, kind: 'http', status: response.status };
  }
  const rawPayload: unknown = await response.json();
  const parsed = params.schema.safeParse(rawPayload);
  if (!parsed.success) {
    return { ok: false, kind: 'schema' };
  }
  return { ok: true, data: parsed.data };
}

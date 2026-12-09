const FORMULA_PREFIX_RE = /^[=+\-@\t\r\n]/;
const REQUEST_ID_RE = /^[A-Za-z0-9._-]{1,64}$/;
const ASCII_CTRL_RE = /[\u0000-\u001F\u007F]/g;

export function safeLookup<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  if (!Object.hasOwn(record, key)) {
    return undefined;
  }
  return record[key];
}

export function isValidRequestId(value: string | null): value is string {
  return value !== null && REQUEST_ID_RE.test(value);
}

export function safeHttpUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) {
    return undefined;
  }
  const cleaned = rawUrl.replace(ASCII_CTRL_RE, '').trim();
  if (cleaned.length === 0) {
    return undefined;
  }
  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeCsvCell(rawValue: string | number | boolean): string {
  const raw = String(rawValue);
  const trimmedStart = raw.trimStart();
  const needsFormulaGuard = FORMULA_PREFIX_RE.test(raw) || FORMULA_PREFIX_RE.test(trimmedStart);
  const guarded = needsFormulaGuard ? `'${raw}` : raw;
  const escaped = guarded.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function sanitizeFileSlug(rawValue: string, fallback = 'brief'): string {
  const cleaned = rawValue.slice(0, 16).replace(/[^A-Za-z0-9_-]/g, '');
  return cleaned.length > 0 ? cleaned : fallback;
}

function matchesAllowedOrigin(originValue: string, host: string | null, allowedOrigins: readonly string[]): boolean {
  if (host && (originValue === `http://${host}` || originValue === `https://${host}`)) {
    return true;
  }
  return allowedOrigins.includes(originValue);
}

function readRefererOrigin(request: Request): string | null {
  const referer = request.headers.get('referer');
  if (!referer) {
    return null;
  }
  try {
    return new URL(referer).origin;
  } catch {
    return 'invalid-referer';
  }
}

export function isRequestOriginPermitted(request: Request, allowedOrigins: readonly string[]): boolean {
  const host = request.headers.get('host');
  const origin = request.headers.get('origin');
  if (origin) {
    return matchesAllowedOrigin(origin, host, allowedOrigins);
  }
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return false;
  }
  const refOrigin = readRefererOrigin(request);
  return refOrigin ? matchesAllowedOrigin(refOrigin, host, allowedOrigins) : true;
}

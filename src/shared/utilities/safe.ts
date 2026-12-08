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

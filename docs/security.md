# Security & Privacy Posture

See [SECURITY.md](../SECURITY.md) for the complete threat matrix and [openapi.yaml](openapi.yaml) for API error schemas.

## Implemented Controls

- **Content Security Policy & Static Asset Headers**:
  - `src/proxy.ts` issues a fresh Base64 cryptographic nonce per HTML request (`default-src 'self'`, `script-src 'self' 'nonce-...' 'strict-dynamic'`, `style-src 'self' 'nonce-...'` in production with zero `'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, and conditional `upgrade-insecure-requests` on HTTPS origins).
  - `next.config.ts` and `public/_headers` enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(self), payment=(), usb=(), microphone=(self)`, `Strict-Transport-Security`, `/api/*` `default-src 'none'` CSP, and immutable `1y` caching on `/fonts/*`.
- **Input, Streaming Body & Attachment Signature Validation**:
  - `TriageRequestSchema.strict()` rejects unrecognized keys and surfaces field-level `details` inside canonical `AppError` envelopes.
  - `POST /api/triage` validates inbound `X-Request-Id` headers via `isValidRequestId`, enforces `Content-Type: application/json`, bounds streaming reads at `18 MB`, and validates uploaded files by binary **magic-byte signatures** (PNG, JPEG, WEBP, PDF, WAV, MP3 ID3/frame sync, OGG, WEBM).
- **Prompt Injection & Post-Generation Grounding**:
  - `detectPromptInjection` (`normalize-input.ts`) flags override attempts while `safety-grounding.ts` scrubs unsafe dosage directives, flood/electrical contact instructions, and unverified phone numbers from AI narratives before action-plan output.
- **CSV, URL & Prototype Safety**:
  - `src/shared/utilities/safe.ts` provides `safeLookup` (`Object.hasOwn`), `safeHttpUrl` (strictly `http:`/`https:` or single-slash local paths), and `sanitizeCsvCell` (neutralizes raw/whitespace-trimmed `=`, `+`, `-`, `@`, `\t`, `\r`, `\n` formula prefixes).
- **Supply Chain, Rate Limiting & Hygiene**:
  - `SlidingWindowRateLimiter` bounds active IP buckets (`2,000`) with HTTP `Retry-After` on `429`.
  - `GEMINI_API_KEY` stays strictly server-side (`src/shared/configuration/env.ts`); `redactSensitiveFields` masks PII/tokens in JSON logs.
  - `npm audit --omit=dev --audit-level=high` (`0` vulnerabilities) and `node scripts/check-secrets.mjs` (`0` credential matches) pass.

# Security Policy & Architecture Controls

Detailed operational security reference for **CivicBridge** (`Society-Benefit`). See also [docs/security.md](docs/security.md) and [docs/openapi.yaml](docs/openapi.yaml).

## 1. Threat Model & Boundary Controls

| Threat Vector                          | Mitigating Control                                                                                         | Primary Implementation                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Unauthenticated / malformed payloads   | Strict Zod validation (`TriageRequestSchema.strict()`) with field `details`                                | `src/shared/validation/triage-input-schema.ts`, `process-triage-request.ts`                 |
| Spoofed file uploads                   | Binary magic-byte header verification (PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, WEBM)                          | `src/shared/validation/file-signature.ts`                                                   |
| Chunked / oversized request exhaustion | Streaming byte-bounded reader (`readBoundedBodyText`, 18 MB limit) + `Content-Type` guard                  | `src/app/api/triage/route.ts`                                                               |
| Prompt injection & unsafe AI prose     | Untrusted input delimiters, injection flagging, pre-screen rules & post-generation grounding               | `triage-prompt.ts`, `safety-grounding.ts`, `action-policy.ts`                               |
| XSS & script injection                 | Per-request nonced CSP without production `'unsafe-inline'`, `object-src 'none'`, zero `innerHTML`         | `src/proxy.ts`                                                                              |
| Cross-site framing & sniffing          | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security` | `next.config.ts`, `public/_headers`                                                         |
| SSRF / open redirects                  | Allowlisted OpenFDA/NWS/Open-Meteo endpoints + `safeHttpUrl` (`http:`/`https:`/local `/`)                  | `nws-weather-verifier.ts`, `openfda-medication-verifier.ts`, `src/shared/utilities/safe.ts` |
| Prototype pollution                    | Own-property guarded lookups (`Object.hasOwn`) across dynamic keys                                         | `safeLookup` in `src/shared/utilities/safe.ts`                                              |
| CSV spreadsheet formula injection      | Quotes and neutralizes raw/trimmed `=`, `+`, `-`, `@`, `\t`, `\r`, `\n` cell prefixes                      | `sanitizeCsvCell` in `src/shared/utilities/safe.ts`, `brief-export.ts`                      |
| Header / log CRLF & PII leakage        | Strict `isValidRequestId` check (`^[A-Za-z0-9._-]{1,64}$`) + regex scrubbing across logs & `meta`          | `src/app/api/triage/route.ts`, `src/shared/utilities/logger.ts`                             |
| Denial of service / abuse bursts       | Sliding-window per-client rate limiter with bounded LRU bucket eviction & `Retry-After`                    | `src/infrastructure/security/rate-limiter.ts`                                               |

## 2. Supply Chain & Secrets Hygiene

- Production dependency tree scanned via `npm audit --omit=dev --audit-level=high` (`0` vulnerabilities observed).
- Source/config/test files scanned via `node scripts/check-secrets.mjs` (`0` credential patterns observed).
- `Dockerfile` installs dependencies with `--ignore-scripts`, separates build artifacts from the production runtime image, and runs as unprivileged `USER node`.
- `GEMINI_API_KEY` is restricted exclusively to server-side modules (`src/shared/configuration/env.ts`) and never exposed by `/api/config`, `/api/health`, `/healthz`, or client bundles.

# CivicBridge — Code Quality & Engineering Standards Evidence

Central engineering quality, architecture, complexity, static analysis, and verification record for the **CivicBridge** (`Society-Benefit`) repository. Every metric reported in this document reflects direct tool execution against the current codebase and distinguishes objective measurements from engineering assessments.

---

## 1. Executive Code Quality Summary

CivicBridge converts unstructured citizen and caregiver inputs (notes, speech transcripts, images, PDFs, audio clips) into schema-validated, evidence-verified, conservative risk and action plans. To guarantee reliability in high-stakes health, severe weather, and utility-shutoff triage workflows, the codebase enforces automated quality gates across architecture boundaries, complexity caps, type safety, duplication, test coverage, mutation testing, accessibility, and supply-chain security:

- **Zero static analysis defects**: `0` Prettier violations, `0` ESLint errors/warnings (`9.39.5` + `typescript-eslint` strict type-checked + React Compiler/Next.js rules), and `0` TypeScript strict compiler errors (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- **Strictly enforced modular monolith**: `0` dependency violations across `59` analyzed modules and `148` dependencies via `.dependency-cruiser.cjs`.
- **Zero measurable duplication & dead code**: `0` code clones (`0.00%` duplicated lines/tokens across `49` files / `5,100` lines analyzed by `jscpd`), and `0` unused files, exports, or dependencies via `knip`.
- **Bounded file & function complexity**: `0` violations of ESLint's `max-lines` (`<= 200`), `max-lines-per-function` (`<= 45`), `complexity` (`<= 10`), `max-depth` (`<= 3`), and `scripts/check-complexity.mjs` AST cognitive complexity (`<= 15`) across all `51` TS/TSX source files.
- **High automated test & mutation assurance**: `56/56` Vitest unit/contract/integration tests passing (`99.42%` statements, `95.09%` branches, `100.00%` functions, `99.40%` lines; **`100%` across `src/domain/policies/`**), **`99.73%` StrykerJS mutation score** (`373` killed, `0` uncovered, `1` survived), **`8/8` Playwright desktop + mobile E2E and WCAG 2.2 AA scans passing**, clean production build (`next build`), and **`0` production runtime / high / critical security vulnerabilities**.

---

## 2. Repository Architecture Overview

CivicBridge follows a **Hexagonal / Clean Modular Monolith** with strict inward dependency direction:

```text
src/
├── app/            # Next.js App Router UI shell (layout.tsx, page.tsx) & HTTP route handlers (/api/triage, /api/health)
├── features/       # Feature-encapsulated React 19 UI modules (input-capture, action-plan, triage-workspace)
├── application/    # Pipeline orchestration (process-triage-request.ts) & port contracts (ports/*.ts)
├── domain/         # Pure TypeScript models, normalization, emergency prescreen, hazard rules, risk & action policies
├── infrastructure/ # @google/genai extractor, test fixtures, OpenFDA/NWS/Open-Meteo adapters, rate limiter, DI factory
└── shared/         # Zod env loader, typed AppError, redacting JSON logger, magic-byte & Zod schemas
```

- **Authored `src/` inventory**: `52` files total (`51` TypeScript/TSX modules scanned by `scripts/check-complexity.mjs` plus `src/app/globals.css`).
- **Architectural rules**: `.dependency-cruiser.cjs` forbids circular imports, prevents `src/domain` and `src/application` from depending on React/Next.js/infrastructure/`@google/genai`, blocks UI components from importing server infrastructure, and requires cross-feature imports to pass through barrel `index.ts` files (`src/features/action-plan/index.ts`, `src/features/input-capture/index.ts`).

---

## 3. Engineering Principles and Standards

- **DRY (Don't Repeat Yourself)**: Centralized validation bounds (`MAX_INPUT_TEXT_LENGTH`, `MAX_LOCATION_LENGTH`, `MAX_CLARIFICATION_LENGTH`, `MAX_ATTACHMENT_SIZE_BYTES`, `MAX_ATTACHMENT_MB`, `MAX_ATTACHMENT_COUNT`, `MAX_ATTACHMENT_ID_LENGTH`, `MAX_ATTACHMENT_FILENAME_LENGTH`, `MAX_ATTACHMENT_BASE64_LENGTH`, `MAX_REQUEST_BODY_BYTES`, `SUPPORTED_MIME_TYPES`, `SUPPORTED_FORMAT_LABEL`, `ATTACHMENT_ACCEPT_ATTRIBUTE`) live in a single source module (`src/shared/validation/constants.ts`) imported across `file-signature.ts`, `triage-input-schema.ts`, `route.ts`, `process-triage-request.ts`, `normalize-input.ts`, `TriageFormSections.tsx`, `ActionPlanSections.tsx`, `AttachmentDropzone.tsx`, `attachment-utils.ts`, and `VoiceInputControl.tsx`. Shared upstream JSON fetching and schema verification live in `src/infrastructure/data-sources/http-json.ts`. Client attachment batch merging and revocation share `mergeAttachmentDrafts` and `revokeAttachmentPreviews` (`attachment-utils.ts`). Zero code clones exist (`0.00%` duplication in `jscpd`).
- **KISS (Keep It Simple, Stupid)**: No over-engineered state libraries, ORMs, or premature plugin frameworks. State uses concise modular hooks (`useTriageController` in `use-triage-controller.ts`, `useVoiceDictation` in `VoiceInputControl.tsx`) and synchronous pure domain policies (`detectImmediateRedFlags`, `assessTriageRisk`).
- **YAGNI (You Aren't Gonna Need It)**: No unused multi-tenant DB persistence, background queues, or speculative abstractions. `knip` confirms zero unused exports, files, or dependencies. Single-instance rate limiting is isolated behind `SlidingWindowRateLimiter` and documented for edge gateway replacement if horizontally scaled.

---

## 4. SOLID Principles Compliance

| Principle                       | Concrete Compliance Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Single Responsibility (SRP)** | Each concern lives in a focused <=200-line module: HTTP parsing & rate-limit enforcement (`src/app/api/triage/route.ts`), request normalization (`src/domain/services/normalize-input.ts`), life-safety red flags (`src/domain/policies/emergency-prescreen.ts`), hazard/medication rules (`src/domain/policies/clinical-hazard-rules.ts`), conservative risk tiering (`src/domain/policies/risk-assessment.ts`), action gating (`src/domain/policies/action-policy.ts`), and log redaction (`src/shared/utilities/logger.ts`). |
| **Open/Closed (OCP)**           | `RED_FLAG_RULES` (`emergency-prescreen.ts`), `INJECTION_PATTERNS` (`normalize-input.ts`), `UNSAFE_ACTION_PATTERNS` (`action-policy.ts`), `SIGNATURE_MATCHERS` (`file-signature.ts`), `AUTH_BADGE` (`ActionChecklistCard.tsx`), and `RISK_STYLES` (`RiskBadge.tsx`) use declarative rule tables and readonly lookup maps; new safety rules, MIME types, or risk badges extend tables cleanly without modifying core dispatch loops. `GeminiTriageExtractor` and `TestFixtureTriageExtractor` swap behind `TriageExtractorPort`.  |
| **Liskov Substitution (LSP)**   | Both `GeminiTriageExtractor` and `TestFixtureTriageExtractor` implement `TriageExtractorPort.extract(input, signal?)` and satisfy identical `GeminiExtractionSchema` and `ExtractionResult` postconditions, allowing test-fixture substitution in non-production environments without branching inside `processTriageRequest`.                                                                                                                                                                                                  |
| **Interface Segregation (ISP)** | Port interfaces remain narrow (`TriageExtractorPort` exposes 1 method `extract`; `ExternalVerifierPort` exposes 1 method `verifyClaims`). Internal policy helper `buildRuleEvidence` (`clinical-hazard-rules.ts`) picks only the `id` and `value` claim fields rather than requiring irrelevant claim fields.                                                                                                                                                                                                                   |
| **Dependency Inversion (DIP)**  | High-level use case `processTriageRequest` (`src/application/use-cases/process-triage-request.ts`) depends exclusively on `TriageExtractorPort` and `ExternalVerifierPort` abstractions, wired at runtime by the composition root `createTriageRuntimeServices` (`src/infrastructure/composition/triage-service-factory.ts`).                                                                                                                                                                                                   |

---

## 5. Clean Code Practices

- **Small, shallow functions**: ESLint enforces `complexity <= 10`, `max-depth <= 3`, `max-lines-per-function <= 45`, and `max-lines <= 200` on all source files. Complex handlers are decomposed into named helpers (e.g., `enforceSecurityAndRateLimit`, `readBoundedBodyText`, `parseJsonPayload` in `route.ts`; `convertFilesToDrafts` and `processSelectedFiles` in `AttachmentDropzone.tsx`).
- **Immutability & readonly contracts**: Domain models, port contracts, and component props declare `readonly` properties and `readonly T[]` arrays throughout (`NormalizedTriageInput`, `ServerConfig`, `ActionItem`, `TriageFormValues`).
- **Early returns & explicit guards**: Functions return early on missing inputs or invalid guards (`buildRuleEvidence` / `checkBleedingInteraction`, `evaluateHazardClaim`, `assessTriageRisk`, `decodeAndVerifyAttachmentSignature`).
- **Consistent time injection**: `processTriageRequest` captures one `nowIso` per triage execution and injects it into `verifyMedicationCombinationRules`, `verifyHazardAndCivicRules`, `ExternalVerifierPort.verifyClaims`, and required `nowIso` parameter of `createVerifiedActionPlan` so domain policies have zero implicit `new Date()` clock access.

---

## 6. Modularity and Separation of Concerns

Boundaries are mechanically verified by `npm run check:architecture` (`.dependency-cruiser.cjs`):

- **`no-circular`**: Prohibits circular module graphs (`0` cycles).
- **`domain-must-be-pure`**: Prevents `src/domain/**` from importing `application`, `infrastructure`, `features`, `app`, `react`, `next`, or `@google/genai`.
- **`application-must-not-depend-on-infrastructure-or-ui`**: Ensures `src/application/**` talks only to `domain`, `shared`, and `application/ports`.
- **`client-ui-must-not-import-server-infrastructure`**: Prevents `src/features/**` from importing `src/infrastructure/**`, `src/app/api/**`, or `@google/genai` (preventing secret or SDK leakage into browser bundles).
- **`no-cross-feature-private-imports`**: Enforces feature encapsulation via `index.ts` barrels.

---

## 7. Cyclomatic and Cognitive Complexity Analysis

Two independent static analyzers guard complexity across all `51` TS/TSX source files:

1. **ESLint structural rules** (`eslint.config.mjs`):
   - Maximum cyclomatic complexity per function: `<= 10` (`0` violations)
   - Maximum block nesting depth: `<= 3` (`0` violations)
   - Maximum meaningful lines per function: `<= 45` (`0` violations)
   - Maximum meaningful lines per file: `<= 200` (`0` violations)
2. **TypeScript AST cognitive complexity scanner** (`scripts/check-complexity.mjs`):
   - Evaluates control-flow nesting weight + boolean operator chains (`&&`, `||`, `??`) against a `<= 15` limit per function and `<= 200` meaningful lines per file.
   - Result: **`Complexity & length check passed across 51 source files.`**

---

## 8. Code Duplication Analysis

`npm run check:duplication` executes `jscpd src --threshold 3`:

| Format       | Files Analyzed | Total Lines | Total Tokens | Clones Found | Duplicated Lines | Duplicated Tokens |
| ------------ | -------------: | ----------: | -----------: | -----------: | ---------------: | ----------------: |
| `css`        |              1 |          39 |          204 |            0 |      `0 (0.00%)` |       `0 (0.00%)` |
| `tsx`        |             15 |       1,742 |        9,352 |            0 |      `0 (0.00%)` |       `0 (0.00%)` |
| `typescript` |             33 |       3,319 |       18,266 |            0 |      `0 (0.00%)` |       `0 (0.00%)` |
| **Total**    |         **49** |   **5,100** |   **27,822** |        **0** |  **`0 (0.00%)`** |   **`0 (0.00%)`** |

---

## 9. Type Safety and Input Validation

- **Compiler strictness** (`tsconfig.json`): `strict: true`, `allowJs: false`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `useUnknownInCatchVariables: true`.
- **Forbidden unsafe escapes** (`eslint.config.mjs`): `@typescript-eslint/no-explicit-any: error`, `@typescript-eslint/no-non-null-assertion: error`, `typescript-eslint/strictTypeChecked` (`0` violations).
- **Runtime boundary schemas (Zod v4)**:
  - Environment config: `EnvSchema` (`src/shared/configuration/env.ts`) validates types and numeric bounds (e.g., `GEMINI_TIMEOUT_MS`, `RATE_LIMIT_MAX_REQUESTS`), plus forces `testFixtureMode = false` when `NODE_ENV === 'production'`.
  - Centralized limits (`src/shared/validation/constants.ts`): Defines single-source constraints (`MAX_INPUT_TEXT_LENGTH` = `12,000`, `MAX_LOCATION_LENGTH` = `120`, `MAX_CLARIFICATION_LENGTH` = `2,000`, `MAX_ATTACHMENT_SIZE_BYTES` = `4,194,304`, `MAX_ATTACHMENT_MB` = `4`, `MAX_ATTACHMENT_COUNT` = `3`, `MAX_ATTACHMENT_ID_LENGTH` = `64`, `MAX_ATTACHMENT_FILENAME_LENGTH` = `160`, `MAX_ATTACHMENT_BASE64_LENGTH` = `6_000_000`, `MAX_REQUEST_BODY_BYTES`, `SUPPORTED_MIME_TYPES`, `SUPPORTED_FORMAT_LABEL`, `ATTACHMENT_ACCEPT_ATTRIBUTE`).
  - Inbound HTTP payload: `TriageRequestSchema` (`triage-input-schema.ts`) consumes `constants.ts` and requires non-empty input via `.refine(...)`.
  - Binary magic-byte inspection: `decodeAndVerifyAttachmentSignature` (`file-signature.ts`) checks canonical base64 syntax, decoded byte bounds (`1..4 MB`), and actual file headers across `8` MIME types (`PNG`, `JPEG`, `WEBP`, `PDF`, `WAV`, `MP3` ID3/frame-sync, `OGG`, `WEBM`).
  - Upstream external API validation: `OpenFdaLabelResponseSchema`, `GeocodingResponseSchema`, `NwsAlertsResponseSchema`, and `OpenMeteoForecastResponseSchema` validate external API payloads via `fetchValidatedJson` (`http-json.ts`), degrading invalid structures cleanly to `UNAVAILABLE_FALLBACK`.
  - Outbound & AI schemas: `GeminiExtractionSchema` (`triage-output-schema.ts`), `VerifiedActionPlanSchema` (`triage-plan-schema.ts`), and `PublicErrorResponseSchema` (`triage-api-client.ts`) validate server, Gemini, and client HTTP boundaries.

---

## 10. Exception and Error Handling

- **Typed error hierarchy** (`src/shared/errors/app-error.ts`): `AppError` maps 11 explicit `AppErrorCode` variants to exact HTTP status codes, user-facing recovery guidance, `retryable` boolean hints, optional `retryAfterSeconds`, and sanitized internal details (`internalDetail` stays server-side in redacted JSON logs and is excluded from `PublicErrorResponse`).
- **Unknown exception boundary**: `normalizeUnknownError` wraps arbitrary thrown values without leaking stack traces or internal messages.
- **Provider & external resilience**:
  - `GeminiTriageExtractor` (`gemini-triage-extractor.ts`) enforces per-attempt `AbortSignal.timeout` composed with caller abort signals via `AbortSignal.any`, performs 1 bounded inline retry on retryable provider errors except `PROVIDER_TIMEOUT`, and maps `401`/`403` -> `502 AUTHENTICATION_ERROR`, `429` -> `429 RATE_LIMITED`, timeouts -> `504 PROVIDER_TIMEOUT`, and malformed/schema-invalid model JSON -> `502 INVALID_MODEL_RESPONSE`.
  - `CompositeExternalVerifier`, `verifyLocationWeather`, and `verifyMedicationWithOpenFda` settle concurrently via `Promise.allSettled` and degrade gracefully to `UNVERIFIED` / `UNAVAILABLE_FALLBACK` records with explicit `missingEvidence` notices rather than failing the user's triage plan.
- **Client UI recovery**: `useTriageController` (`use-triage-controller.ts`) and `triage-api-client.ts` handle cancellation via `AbortController` (`DOMException` & `Error` `AbortError` checks), ignore stale aborted rejections via `abortRef.current !== controller`, parse empty/HTML/malformed/503 HTTP responses safely via `parseTriageHttpResponse`, and preserve last clarifications on retry (`retry: () => runAnalysis(deps.lastClarificationsRef.current)`).

---

## 11. Dependency Management

- **Lean production runtime (`dependencies` in `package.json`)**: Only 6 runtime packages: `next` (`^16.4.6`), `react` (`^19.3.1`), `react-dom` (`^19.3.1`), `@google/genai` (`^3.6.1`), `zod` (`^4.6.7`), and `lucide-react` (`^1.82.0`).
- **Toolchain & runtime alignment**: `package.json` declares `"type": "module"`, `"engines": { "node": ">=22.13.0 <23 || >=24.0.0" }`, `eslint@9.39.5` (aligned cleanly with `eslint-config-next@16.4.6` plugins), and `jsdom@29.1.1` (Node 22.20.0 compatible), backed by `.nvmrc` (`22.20.0`) and matching `.github/workflows/ci.yml` (`node-version-file: '.nvmrc'`). `npm ci` and `npm ls` exit `0` without peer or engine overrides.
- **Unused dependency/export hygiene**: `npm run check:unused` (`knip`) reports zero unused dependencies, files, or exports.
- **Vulnerability audit**: `npm audit --omit=dev` exits `0` (**`0` production vulnerabilities**); `npm audit --audit-level=high` exits `0` (**`0` high or critical** advisories). Five moderate transitive advisories remain exclusively in dev-only tooling (`@stryker-mutator/core` -> `minimatch`, and `typed-rest-client` -> `qs`), which are excluded from production runtime bundles.

---

## 12. Naming and Formatting Conventions

- **Formatting**: `.prettierrc` enforced via `prettier --check .` (`All matched files use Prettier code style!`).
- **Naming consistency**:
  - `PascalCase` for React components, TS interfaces/types, and JSX component files (`ActionConfirmDialog.tsx`, `EpistemicSection.tsx`, `TriageWorkspace.tsx`).
  - `kebab-case` for domain/infrastructure/shared utility files (`action-policy.ts`, `clinical-hazard-rules.ts`, `file-signature.ts`, `rate-limiter.ts`, `http-json.ts`, `triage-api-client.ts`, `use-triage-controller.ts`, `voice-transcript.ts`).
  - `camelCase` for functions/variables (`detectImmediateRedFlags`, `createVerifiedActionPlan`, `processTriageRequest`, `convertFileToDraft`) and `SCREAMING_SNAKE_CASE` for centralized policy/validation constants (`MAX_ATTACHMENT_SIZE_BYTES`, `MAX_LOCATION_LENGTH`, `MAX_CLARIFICATION_LENGTH`, `RED_FLAG_RULES`, `TRIAGE_SYSTEM_INSTRUCTION`).
  - Strict inline type imports enforced by `@typescript-eslint/consistent-type-imports`.

---

## 13. Maintainability and Extensibility

- Adding a new clinical interaction rule or hazard pattern requires editing declarative constants in `clinical-hazard-rules.ts` or `emergency-prescreen.ts` without touching API routing or React views.
- Adding a new external evidence source requires implementing one verifier function invoked inside `CompositeExternalVerifier.verifyClaims` while emitting typed `EvidenceRecord` items.
- Adding a new AI provider requires implementing `TriageExtractorPort` and switching inside `triage-service-factory.ts`.
- Regression safety is reinforced by strict schemas (`VerifiedActionPlanSchema`) at both server exit (`process-triage-request.ts`) and client intake (`TriageOutputPane.tsx`).

---

## 14. Testing and Regression Protection

- **Vitest unit, contract & integration suite (`vitest.config.mts`)**: **`8` test files, `56` tests passed (`0` skipped/failed)** covering domain normalization, signature inspection across all 8 MIME types, exact schema boundaries, clinical/hazard rules, explicit-timestamp determinism, risk tiers, action policy filtering, Gemini adapter error/retry contracts, OpenFDA/NWS/Open-Meteo adapters with negative Zod schema validation, sliding-window rate limiter, React component controls/races/concurrent multi-file batching/HTTP error parsing/SSR paths, and `/api/triage` + `/api/health` integration paths.
- **Code coverage (Vitest v8 thresholds `99/94/99/99`)**:
  - Overall: **`99.42%` statements | `95.09%` branches | `100.00%` functions | `99.40%` lines**
  - `src/domain/policies/` (`action-policy.ts`, `clinical-hazard-rules.ts`, `emergency-prescreen.ts`, `risk-assessment.ts`): **`100%` statements, `100%` branches, `100%` functions, `100%` lines**.
- **StrykerJS mutation testing (`stryker.config.mjs`)**: **`99.73%` mutation score** (`373` killed, `0` timeouts, `0` uncovered, `1` survived vs `85%` break threshold):
  - `action-policy.ts`: **`100.00%`** (`112/112`)
  - `emergency-prescreen.ts`: **`100.00%`** (`28/28`)
  - `risk-assessment.ts`: **`100.00%`** (`97/97`)
  - `clinical-hazard-rules.ts`: **`99.27%`** (`136/137`)
- **Playwright E2E & Accessibility (`tests/e2e/`, `tests/accessibility/`)**: **`8/8` tests passed** across `desktop-chromium` and `mobile-chromium` (`Pixel 7`) verifying intake, CRITICAL triage flow, error recovery retry, keyboard `Escape` modal dismissal, and WCAG 2.2 AA scans.
- **Live smoke scope**: `tests/contract/live-gemini.smoke.test.ts` is explicitly opt-in (`RUN_LIVE_GEMINI_SMOKE=true` + `GEMINI_API_KEY`) so CI stays deterministic without external API quotas.

---

## 15. Security Engineering Practices

- **Request security ordering (`src/app/api/triage/route.ts`)**: `enforceSecurityAndRateLimit` validates `Origin` (allowlisted / same-host `403`) and per-client sliding-window rate limits (`429` with `Retry-After` computed only when throttled) before requiring `GEMINI_API_KEY` (`503`), preventing configuration probing from disallowed origins.
- **Payload & upload DoS defense**: `readBoundedBodyText` enforces an `18 MB` stream cap regardless of `Content-Length` spoofing or chunked encoding; `SlidingWindowRateLimiter` bounds tracked keys to `2,000` with expired-first + LRU eviction.
- **Prompt injection defense**: `normalize-input.ts` applies NFC normalization, strips control chars, and scans for instruction-override phrasing; `gemini-triage-extractor.ts` wraps untrusted content in explicit `UNTRUSTED_USER_INPUT_START/END` markers; deterministic policies (`action-policy.ts`, `emergency-prescreen.ts`) enforce hard guardrails regardless of AI output.
- **Log PII/credential redaction**: `logger.ts` strips key prefixes (`AIza...`), bearer tokens, emails, US phone numbers, and SSN patterns from both message strings and `context.meta` before JSON logging; `scripts/check-secrets.mjs` scans tracked source/config/test files (`0` findings).
- **CSP & HTTP hardening**: `next.config.ts` applies environment-aware `Content-Security-Policy` (no `'unsafe-eval'` in production), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

---

## 16. Performance Optimization Practices

- **Module-scoped schema caching**: `GEMINI_EXTRACTION_JSON_SCHEMA = z.toJSONSchema(GeminiExtractionSchema)` is compiled once at module load in `gemini-triage-extractor.ts`.
- **Single-call extraction & bounded concurrent verification**: `GeminiTriageExtractor` extracts all entities/claims/actions in one schema-constrained request; `CompositeExternalVerifier` deduplicates medications/locations case-insensitively and caps concurrent lookups (`<= 3` OpenFDA, `<= 2` weather) under `AbortSignal.timeout`.
- **Zero-copy validation & collision-free attachment IDs**: `decodeAndVerifyAttachmentSignature` inspects decoded buffers via zero-copy `Uint8Array` views; `attachment-utils.ts` generates short `crypto.randomUUID()` IDs (with `crypto.getRandomValues` fallback) compatible with `TriageAttachmentSchema` (`max(64)`).
- **Client resource hygiene**: `TriageInputForm` and `useTriageController` revoke `URL.createObjectURL` preview URLs on removal, duplicate-ID/overflow rejection, reset, scenario switch, and unmount; `ActionConfirmDialog` revokes temporary download blob URLs immediately after click; `VoiceInputControl` stops active `SpeechRecognition` on unmount.
- **Measured domain pipeline benchmark** (`npm run perf:benchmark` / `scripts/benchmark-pipeline.mjs`, `200` iterations): Sub-millisecond pure-domain triage evaluation (`0.1841–0.7479 ms/run` across verification runs without Node ESM warnings; `-0.09 MB to +0.11 MB` heap delta).

---

## 17. Accessibility Preservation

- Single `<h1>`, skip-to-main link (`#main-content`), semantic `<header>`, `<main>`, `<footer>`, and labeled `<section>` landmarks (`layout.tsx`, `page.tsx`).
- `ActionConfirmDialog.tsx` implements `role="dialog"`, `aria-modal="true"`, initial focus placement on open, circular `Tab` / `Shift+Tab` trap (`trapTabWithinDialog`), `Escape` close handling backed by a ref (`onCloseRef` prevents focus resets on parent re-renders), and focus restoration on close.
- Screen-reader announcements via `aria-live="polite"` (`TriageWorkspace.tsx`, `VoiceInputControl.tsx`) and `role="alert"` (`TriageFormSections.tsx`, `TriageInputForm.tsx`, `TriageOutputPane.tsx`), paired with non-color icon/text status indicators (`RiskBadge.tsx`, `EvidenceLedger.tsx`) and `prefers-reduced-motion` CSS rules (`globals.css`).
- Verified at **`0` automated `@axe-core/playwright` violations** across `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` tags on both desktop and mobile viewports.

---

## 18. Static Analysis and Linting Results

| Tool                          | Script                       | Scope                                                | Result                                  |
| ----------------------------- | ---------------------------- | ---------------------------------------------------- | --------------------------------------- |
| Prettier `3.10.1`             | `npm run format:check`       | All repository files                                 | Passed (`0` formatting diffs)           |
| ESLint `9.39.5`               | `npm run lint`               | Entire workspace (`strictTypeChecked` + Next vitals) | Passed (`0` errors, `0` warnings)       |
| TypeScript `5.9.3`            | `npm run typecheck`          | `src/`, `tests/`, root TS configs                    | Passed (`0` errors)                     |
| `dependency-cruiser` `18.9.0` | `npm run check:architecture` | `src/` (`59` modules, `148` deps)                    | Passed (`0` violations)                 |
| Knip `6.48.0`                 | `npm run check:unused`       | `src/`, `scripts/`, `tests/`                         | Passed (`0` unused items)               |
| `jscpd` `5.4.3`               | `npm run check:duplication`  | `src/` (`49` analyzed files)                         | Passed (`0` clones, `0.00%`)            |
| Custom TS AST check           | `npm run check:complexity`   | `src/` (`51` TS/TSX files)                           | Passed (`0` violations)                 |
| Security & secret scan        | `npm run security:check`     | Full dependency tree + tracked files                 | Passed (`0` high/critical, `0` secrets) |

---

## 19. File-by-File Quality Assessment

### `src/app/` & `src/application/`

| File                                                  | Responsibility                                           | Key Quality Controls                                                                        |
| ----------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `src/app/layout.tsx`                                  | Root layout, metadata, WCAG skip link                    | Strict `ReactNode` props, semantic landmarks                                                |
| `src/app/page.tsx`                                    | Workspace shell, emergency helpline strip & disclosure   | Server component, clear privacy notice, single `<h1>`                                       |
| `src/app/globals.css`                                 | Tailwind v4 theme variables, focus rings, reduced motion | `:focus-visible` outlines, `prefers-reduced-motion` guard                                   |
| `src/app/api/health/route.ts`                         | Operational readiness JSON (`GET /api/health`)           | Never returns `GEMINI_API_KEY`, sets `Cache-Control: no-store`                              |
| `src/app/api/triage/route.ts`                         | HTTP boundary (`POST /api/triage`)                       | Origin check & rate limit before service resolution, streaming `18 MB` cap, structured logs |
| `src/application/ports/triage-extractor.ts`           | `TriageExtractorPort` contract                           | Narrow interface decoupled from `@google/genai`                                             |
| `src/application/ports/external-verifier.ts`          | `ExternalVerifierPort` contract                          | Narrow interface accepting `nowIso` + optional `AbortSignal`                                |
| `src/application/use-cases/process-triage-request.ts` | 9-stage orchestration pipeline                           | Uses `MAX_ATTACHMENT_MB`, single request clock `nowIso`, inbound/outbound Zod validation    |

### `src/domain/` & `src/shared/`

| File                                            | Responsibility                                                          | Key Quality Controls                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/domain/models/normalized-triage-input.ts`  | Immutable domain types (`NormalizedTriageInput`, etc.)                  | Readonly structures across all fields                                                         |
| `src/domain/services/normalize-input.ts`        | NFC cleanup, control-char stripping, FNV digest, injection scan         | Zero side effects, preserves multi-modality provenance                                        |
| `src/domain/policies/emergency-prescreen.ts`    | `detectImmediateRedFlags` rule engine                                   | `100%` coverage & `100%` mutation score, deduplicated contacts (`911`/`988`/`1-800-222-1222`) |
| `src/domain/policies/clinical-hazard-rules.ts`  | Medication interaction, duplicate APAP, electrical/flood/utility checks | `100%` coverage, `99.27%` mutation score, no redundant narrative lowercasing                  |
| `src/domain/policies/risk-assessment.ts`        | Conservative 5-tier classifier (`assessTriageRisk`)                     | `100%` coverage & `100%` mutation score                                                       |
| `src/domain/policies/action-policy.ts`          | Unsafe directive blocker & 4-bucket epistemic ledger                    | `100%` coverage & `100%` mutation score, required explicit `nowIso`                           |
| `src/shared/configuration/env.ts`               | Zod-validated server env (`loadServerConfig`)                           | Production override forcing `testFixtureMode = false`                                         |
| `src/shared/errors/app-error.ts`                | Typed error model (`AppError`, `normalizeUnknownError`)                 | Splits public user guidance from internal diagnostics                                         |
| `src/shared/utilities/logger.ts`                | Redacting JSON structured logger (`logEvent`)                           | Scrubs keys, bearer tokens, emails, phones, SSNs in message + meta                            |
| `src/shared/validation/constants.ts`            | Centralized validation limits & MIME constants                          | Single source of truth for lengths, counts, 4 MB limits, and supported formats                |
| `src/shared/validation/file-signature.ts`       | Base64 + magic-byte validation (`8` MIME types)                         | `100%` line coverage, imports bounds cleanly from `constants.ts`                              |
| `src/shared/validation/triage-input-schema.ts`  | Request payload schema                                                  | Consumes centralized bounds from `constants.ts`, `100%` coverage                              |
| `src/shared/validation/triage-output-schema.ts` | Gemini structured extraction Zod schema                                 | Enforces bounded arrays and strict domain/claim enums                                         |
| `src/shared/validation/triage-plan-schema.ts`   | Verified action plan contract (`VerifiedActionPlanSchema`)              | Shared validation between server output and client parser                                     |

### `src/infrastructure/`

| File                                                             | Responsibility                                 | Key Quality Controls                                                                             |
| ---------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/infrastructure/composition/triage-service-factory.ts`       | DI composition root & rate-limiter cache       | Exports `getRateLimiter`, supports preloaded `ServerConfig`, throws `503` if key absent          |
| `src/infrastructure/gemini/gemini-triage-extractor.ts`           | `@google/genai` adapter                        | Cached JSON schema, bounded 1 retry, `AbortSignal.any`, `100%` coverage                          |
| `src/infrastructure/gemini/test-fixture-extractor.ts`            | Deterministic non-production fixture extractor | Satisfies `TriageExtractorPort`, blocked in `production`, `100%` coverage                        |
| `src/infrastructure/gemini/triage-prompt.ts`                     | Untrusted-data extraction system prompt        | Explicit prompt-injection isolation boundary                                                     |
| `src/infrastructure/data-sources/composite-external-verifier.ts` | Concurrent verification coordinator            | Case-insensitive deduplication, bounded `Promise.allSettled`, `100%` line coverage               |
| `src/infrastructure/data-sources/http-json.ts`                   | Shared timeout-abort + Zod HTTP JSON client    | DRY response validation shared across OpenFDA & weather adapters (`100%` coverage)               |
| `src/infrastructure/data-sources/weather-schemas.ts`             | Zod v4 schemas for Open-Meteo & NWS responses  | Rejects malformed upstream numeric/array payloads cleanly (`100%` coverage)                      |
| `src/infrastructure/data-sources/openfda-medication-verifier.ts` | OpenFDA Drug Label API verifier                | Query sanitization, dosage-unique claim IDs, Zod response parsing, `100%` line coverage          |
| `src/infrastructure/data-sources/nws-weather-verifier.ts`        | Open-Meteo + US NWS alerts verifier            | Input sanitization, Zod validation, graceful alert/network fallback (`97.5%` lines)              |
| `src/infrastructure/security/rate-limiter.ts`                    | `SlidingWindowRateLimiter`                     | Bounded `2,000`-key capacity with expired-first + LRU eviction (`100%` lines, `93.75%` branches) |

### `src/features/`

| File                                                     | Responsibility                                                | Key Quality Controls                                                                             |
| -------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/features/triage-workspace/triage-api-client.ts`     | Defensive HTTP response parser & API transport                | Safe handling of empty, HTML, malformed JSON, 503, and abort paths                               |
| `src/features/triage-workspace/use-triage-controller.ts` | Modular workspace React controller hook                       | Atomic `formValuesRef` batching, stale-abort race guard, unmount preview revocation              |
| `src/features/triage-workspace/TriageWorkspace.tsx`      | Workspace presentation shell                                  | Concise declarative wiring of `TriageInputForm` & `TriageOutputPane` (`100%` coverage)           |
| `src/features/triage-workspace/TriageOutputPane.tsx`     | State view router & 6-stage pipeline overview                 | Maps 9 backend stages to clear 6-step user summary (`100%` coverage)                             |
| `src/features/input-capture/attachment-utils.ts`         | File MIME/size validation & atomic `mergeAttachmentDrafts`    | `crypto.randomUUID()` + `getRandomValues` fallback, deduplication, capacity + URL revocation     |
| `src/features/input-capture/AttachmentDropzone.tsx`      | Multi-file picker & preview list                              | `Promise.allSettled` batch upload via `onAddAttachments`, deterministic ordering                 |
| `src/features/input-capture/TriageFormSections.tsx`      | Intake form controls & instant client red-flag banner         | Imports `MAX_LOCATION_LENGTH` & `MAX_INPUT_TEXT_LENGTH` from `constants.ts` (`100%` coverage)    |
| `src/features/input-capture/TriageInputForm.tsx`         | Controlled form coordinator                                   | Resets `isSyntheticDemo: false` consistently across `rawText`, `voiceTranscript`, `locationHint` |
| `src/features/input-capture/voice-transcript.ts`         | Pure Web Speech transcript segmenter & length bounding        | Preserves manual notes and bounds transcripts to `MAX_INPUT_TEXT_LENGTH` (`100%` coverage)       |
| `src/features/input-capture/VoiceInputControl.tsx`       | Web Speech API hook (`useVoiceDictation`) & textarea fallback | Synchronous ref updates, live truncation announcement, manual clamp, unmount `stop()`            |
| `src/features/input-capture/demo-scenarios.ts`           | 3 synthetic demonstration scenarios                           | Clearly flagged `isSyntheticDemo` test payloads (`100%` coverage)                                |
| `src/features/input-capture/index.ts`                    | Feature public barrel                                         | Exports `TriageInputForm`, `mergeAttachmentDrafts`, `revokeAttachmentPreviews`                   |
| `src/features/action-plan/ActionPlanView.tsx`            | Action plan orchestration & confirmation state                | Keyed per `requestId`, accessible headings & disclosures (`100%` coverage)                       |
| `src/features/action-plan/ActionChecklistCard.tsx`       | Prioritized action list & confirmation checkboxes             | Non-color badges paired with `ActionIcon` (`100%` coverage)                                      |
| `src/features/action-plan/ActionConfirmDialog.tsx`       | Accessible export modal dialog                                | `onCloseRef` keeps keyboard listener stable across re-renders; Tab/Shift+Tab trap & Escape close |
| `src/features/action-plan/ActionPlanSections.tsx`        | Disclosures, safety banner, summary, clarify form, limits     | Syncs `maxLength` with `MAX_CLARIFICATION_LENGTH` from `constants.ts` (`100%` line coverage)     |
| `src/features/action-plan/EpistemicSection.tsx`          | 4-bucket filterable provenance ledger                         | `aria-pressed` filter buttons (`100%` coverage)                                                  |
| `src/features/action-plan/EvidenceLedger.tsx`            | External/rule evidence cards with `<time>` provenance         | Semantic occurrence-disambiguated keys via `buildStableEvidenceKeys`, `100%` coverage            |
| `src/features/action-plan/RiskBadge.tsx`                 | 5-tier conservative risk indicator badge                      | Pairs icons, borders, and explicit text labels (`100%` coverage)                                 |
| `src/features/action-plan/index.ts`                      | Feature public barrel                                         | Enforces module boundary encapsulation                                                           |

### `scripts/`, Configs & `tests/`

- **Automation scripts**: `scripts/check-complexity.mjs`, `scripts/check-secrets.mjs`, and `scripts/benchmark-pipeline.mjs` provide deterministic CI quality, secret, and performance telemetry.
- **Configurations**: `eslint.config.mjs`, `tsconfig.json`, `.dependency-cruiser.cjs`, `knip.json`, `vitest.config.mts`, `vitest.mutation.config.mts`, `stryker.config.mjs`, `playwright.config.ts`, `next.config.ts`, `.github/workflows/ci.yml`.
- **Automated tests (`tests/`)**: `unit/` (`normalize-input.test.ts`, `safety-policies.test.ts`, `infrastructure-security.test.ts`, `input-controls.test.tsx`, `triage-workspace.test.tsx`), `contract/` (`external-verifiers.test.ts`, `gemini-adapter.test.ts`, opt-in `live-gemini.smoke.test.ts`), `integration/` (`triage-api.test.ts`), `e2e/` (`triage-journey.spec.ts`), and `accessibility/` (`wcag.spec.ts`).

---

## 20. Production Readiness Assessment

**Ready for single-node Node.js 22 deployment** with explicit operational safeguards documented:

- Server-only `GEMINI_API_KEY` enforcement (`env.ts` / `triage-service-factory.ts`) with `APP_TEST_FIXTURE_MODE` disabled automatically when `NODE_ENV === 'production'`.
- Security headers (`next.config.ts`), origin enforcement (`route.ts`), `18 MB` stream cap, magic-byte upload inspection, PII-redacting logs, and `GET /api/health` readiness endpoint.
- Known architectural boundary: `SlidingWindowRateLimiter` is process-local (`2,000` active buckets); horizontal multi-instance deployments should place shared gateway rate limiting (e.g., Cloud Armor / API Gateway / Redis) ahead of `/api/triage` and configure `ALLOWED_ORIGINS` + trusted reverse-proxy `x-forwarded-for` rewriting.

---

## 21. Quantitative Code Quality Scorecard & Evaluation Traceability Matrix

### Scorecard

| Dimension                                        | Baseline Before Audit                  | Final Verified State                                       |
| ------------------------------------------------ | -------------------------------------- | ---------------------------------------------------------- |
| Overall Verification Gate (`npm run verify`)     | Failed (`npm audit` `cross-spawn`)     | **Passed (exit code `0`)**                                 |
| High / Critical Advisories                       | `1` critical (`cross-spawn`)           | **`0` high / critical (`0` runtime advisories)**           |
| Dependency Tree Consistency (`npm ci`, `npm ls`) | ESLint 10 / jsdom 31 peer mismatch     | **Passed cleanly (`exit 0`, ESLint 9.39.5, jsdom 29.1.1)** |
| Unit / Contract / Integration Tests              | `43` passing (`8` files)               | **`56` passing (`8` files)**                               |
| Statement / Branch / Func / Line Coverage        | `97.95% / 90.50% / 98.05% / 97.88%`    | **`99.42% / 95.09% / 100.00% / 99.40%`**                   |
| Domain Policy Coverage (`src/domain/policies/`)  | `100% / 98.71% / 100% / 100%`          | **`100% / 100% / 100% / 100%`**                            |
| StrykerJS Domain Mutation Score                  | `94.78%` (`363` killed, `19` survived) | **`99.73%`** (`373` killed, `1` survived, `0` no cov)      |
| Duplication (`jscpd`) & Unused (`knip`)          | `0.00%` / `0` unused                   | **`0.00%` / `0` unused**                                   |
| Complexity / Lint / TypeScript / Architecture    | `0` violations                         | **`0` violations**                                         |
| Playwright E2E & WCAG 2.2 AA                     | `8/8` passing (`0` violations)         | **`8/8` passing (`0` violations)**                         |
| Domain Pipeline Benchmark (`200` runs)           | `MODULE_TYPELESS_PACKAGE_JSON` warn    | **Clean JSON output (`< 1 ms/run`, zero warnings)**        |

### Evaluation Traceability Matrix

| Quality Criterion           | Target Standard                                                   | Verified Result                                                    | Implementation Evidence                                                                                   | Status |
| --------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ------ |
| Code Formatting             | 100% Prettier conformance                                         | `0` diffs across repo                                              | `.prettierrc`, `npm run format:check`                                                                     | PASS   |
| Static Linting              | `0` errors & warnings                                             | `0` errors, `0` warnings                                           | `eslint.config.mjs` (`strictTypeChecked`, Next vitals)                                                    | PASS   |
| Type Safety                 | Strict TS, zero `any` / `!`                                       | `0` errors                                                         | `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), `npm run typecheck` | PASS   |
| Architecture & Boundaries   | Zero circular or layer violations                                 | `0` violations (`59` modules, `148` deps)                          | `.dependency-cruiser.cjs`, `npm run check:architecture`                                                   | PASS   |
| Cyclomatic Complexity       | `<= 10` per function, depth `<= 3`                                | `0` violations across `51` files                                   | `eslint.config.mjs` (`complexity: 10`, `max-depth: 3`)                                                    | PASS   |
| Cognitive Complexity & Size | `<= 15` cognitive, `<= 200` file, `<= 45` fn                      | `0` violations across `51` files                                   | `scripts/check-complexity.mjs`, `eslint.config.mjs`                                                       | PASS   |
| Code Duplication            | `< 3%` (`jscpd`)                                                  | `0.00%` (`0` clones across `5,100` lines)                          | `npm run check:duplication`                                                                               | PASS   |
| Dead Code & Unused Deps     | `0` unused exports, files, or deps                                | `0` findings                                                       | `knip.json`, `npm run check:unused`                                                                       | PASS   |
| Input & Binary Validation   | Centralized bounds + magic-byte inspection                        | All 8 MIME types & centralized bounds verified                     | `constants.ts`, `triage-input-schema.ts`, `file-signature.ts` (`100%` lines)                              | PASS   |
| Error Handling & Resilience | Typed `AppError`, fail-fast timeouts, safe fallback               | All failure modes tested (incl. HTML/empty/Zod upstream failures)  | `app-error.ts`, `triage-api-client.ts`, `http-json.ts`, `gemini-triage-extractor.ts`                      | PASS   |
| Automated Test Suite        | All suites passing, `>= 99%` lines/funcs/stmts, `>= 94%` branches | `56/56` Vitest (`99.42%` stmts, `95.09%` branch), `8/8` Playwright | `vitest.config.mts`, `tests/unit/*`, `tests/contract/*`, `tests/integration/*`, `tests/e2e/*`             | PASS   |
| Mutation Testing            | `>= 85%` Stryker score on domain policies                         | `99.73%` (`373/374` killed, `0` uncovered)                         | `stryker.config.mjs`, `npm run test:mutation`                                                             | PASS   |
| Security & Secret Hygiene   | `0` high/critical advisories, `0` exposed secrets                 | `0` runtime vulns, `0` high/critical, `0` secrets, CSP/origin caps | `route.ts`, `rate-limiter.ts`, `next.config.ts`, `logger.ts`, `npm run security:check`                    | PASS   |
| Accessibility               | `0` automated WCAG 2.2 AA violations                              | `0` axe violations on initial, results, and modal views            | `tests/accessibility/wcag.spec.ts`, `ActionConfirmDialog.tsx`                                             | PASS   |
| Production Build            | Clean optimized build                                             | Compiled & built cleanly                                           | `npm run build` (`next build`, static `/` + dynamic API routes)                                           | PASS   |

---

## 22. Final Verification Evidence

Executed commands and observed outputs confirming current repository health:

- `npm ci` & `npm ls --depth=0` -> exited `0` (clean deterministic lockfile install, `eslint@9.39.5` + `jsdom@29.1.1`)
- `npm run format:check` -> `All matched files use Prettier code style!`
- `npm run lint` -> exited `0` (`0` errors, `0` warnings)
- `npm run typecheck` -> exited `0` (`tsc --noEmit`)
- `npm run check:architecture` -> `✔ no dependency violations found (59 modules, 148 dependencies cruised)`
- `npm run check:unused` -> exited `0` (`knip`)
- `npm run check:duplication` -> `Found 0 clones` (`0.00%` across `49` files, `5,100` lines, `27,822` tokens)
- `npm run check:complexity` -> `Complexity & length check passed across 51 source files.`
- `npm run test:coverage` -> `Test Files 8 passed (8)`, `Tests 56 passed (56)`, `99.42% Stmts | 95.09% Branch | 100.00% Funcs | 99.40% Lines` (`domain/policies`: `100%` across all 4 metrics)
- `npm run security:check` -> `npm audit --audit-level=high` exited `0` (`0` high/critical; `0` production runtime vulns via `npm audit --omit=dev`); `Secret scan passed: zero hardcoded credential patterns found.`
- `npm run build` -> `next build` (`Next.js 16.4.6` Turbopack) succeeded (`/` static; `/api/health`, `/api/triage` dynamic)
- `npx playwright test` -> `8 passed` across `desktop-chromium` and `mobile-chromium` (`Pixel 7`), `0` WCAG 2.2 AA axe-core violations
- `npm run test:mutation` -> `Final mutation score of 99.73 is greater than or equal to break threshold 85` (`373` killed, `0` timeout, `1` survived, `0` no coverage)
- `npm run perf:benchmark` -> `200` deterministic iterations completed cleanly in sub-millisecond average latency with zero Node ESM warnings

---

## 23. Independent Code Quality Audit — Remediation and Verification

Following the independent software evaluation of commit `df7afa815807318e96bb1c5d62297a3d586b8b57` (Code Quality score `91/100`) and preserving the prior commit `bae64c539b89a22a01ac68ddacc8e8b37657b37b`, all remaining code quality, state integrity, validation, dependency, and documentation weaknesses were remediated across Tasks 01–12:

| Audit Task  | Identified Weakness                                                                                     | Implemented Remediation                                                                                                                                                                                                                                                                              | Regression Tests & Verification                                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Task 01** | Stale closure overwriting concurrent/rapid multi-file attachment selections                             | Introduced batch `onAddAttachments` in `AttachmentDropzone.tsx`, `mergeAttachmentDrafts` + `revokeAttachmentPreviews` in `attachment-utils.ts`, and `formValuesRef`-backed atomic handlers in `use-triage-controller.ts`                                                                             | Simultaneous 2/3-file selections, rapid consecutive uploads, partial `[valid, bad.exe]` batch, duplicate-ID & capacity-overflow `blob:` revocation (`triage-workspace.test.tsx`, `input-controls.test.tsx`)                     |
| **Task 02** | Implicit `new Date()` clock fallback in pure domain `createVerifiedActionPlan`                          | Required explicit `nowIso: string` parameter in `action-policy.ts`; caller `process-triage-request.ts` & `benchmark-pipeline.mjs` inject timestamps cleanly                                                                                                                                          | Fixed-timestamp equality regression test (`safety-policies.test.ts`), `100%` mutation score on `action-policy.ts`                                                                                                               |
| **Task 03** | Redundant narrative `.toLowerCase()` before `/i` regex & stale `isSyntheticDemo` on `locationHint` edit | Removed redundant `.toLowerCase()` in `clinical-hazard-rules.ts`; reset `isSyntheticDemo: false` consistently on `rawText`, `voiceTranscript`, `locationHint` (`TriageInputForm.tsx`) and attachment add/remove (`use-triage-controller.ts`)                                                         | Case-insensitive mixed-case acetaminophen test (`safety-policies.test.ts`), `locationHint` & attachment edit payload verification (`triage-workspace.test.tsx`), `clinical-hazard-rules.ts` mutation score improved to `99.27%` |
| **Task 04** | Validation limits duplicated/scattered across UI, schemas, and API handlers                             | Created `src/shared/validation/constants.ts` and migrated `file-signature.ts`, `triage-input-schema.ts`, `normalize-input.ts`, `route.ts`, `process-triage-request.ts`, `AttachmentDropzone.tsx`, `attachment-utils.ts`, `TriageFormSections.tsx`, `ActionPlanSections.tsx`, `VoiceInputControl.tsx` | Exact boundary suite covering text, location, clarification, attachment count, 4 MB size, ID, filename, and base64 length limits (`normalize-input.test.ts`)                                                                    |
| **Task 05** | Listener churn in `ActionConfirmDialog` + `EvidenceLedger` duplicate-key risk on colliding claim IDs    | Preserved `onCloseRef` in `ActionConfirmDialog.tsx`; added `buildStableEvidenceKeys` (`sourceId::claimId::claimValue::verificationStatus` + occurrence suffix) in `EvidenceLedger.tsx`                                                                                                               | Modal Tab/Shift+Tab focus stability (`triage-workspace.test.tsx`) and identical-claimId `EvidenceLedger` test verifying zero React key console errors (`input-controls.test.tsx`)                                               |
| **Task 06** | Unstructured HTTP error/non-JSON/HTML handling and narrow `AbortError` check in client API flow         | Extracted `src/features/triage-workspace/triage-api-client.ts` with `parseTriageHttpResponse`, `PublicErrorResponseSchema`, HTML/empty/malformed checks, and structural `isAbortException` (`DOMException` & `Error`)                                                                                | Empty 200/504, HTML 502, malformed JSON 200/503, `DOMException` `AbortError`, and schema-mismatch tests (`triage-workspace.test.tsx`)                                                                                           |
| **Task 07** | Rapid speech transcript chunk drops & unbounded speech appending vs `MAX_INPUT_TEXT_LENGTH`             | Extracted `src/features/input-capture/voice-transcript.ts` (`appendBoundedTranscript`, `extractSpeechTranscript` patterns), updated `transcriptRef.current` synchronously on speech results, bounded textarea & announced truncation in `VoiceInputControl.tsx`                                      | `appendBoundedTranscript`, rapid consecutive `onresult` accumulation, truncation notice, and manual clamp tests (`input-controls.test.tsx`)                                                                                     |
| **Task 08** | Missing runtime validation on external API JSON and colliding medication `claimId` slugs                | Extracted `http-json.ts` & `weather-schemas.ts` using Zod v4 `safeParse`; updated `openfda-medication-verifier.ts` & `nws-weather-verifier.ts` to derive dosage/location slugs (`toDrugSlug`, `toWeatherSlug`)                                                                                       | Dosage-distinct `fda-warfarin-5mg` vs `fda-warfarin-10mg` and malformed JSON negative tests for OpenFDA, Open-Meteo geocoding/forecast, and NWS (`external-verifiers.test.ts`)                                                  |
| **Task 09** | `eslint@10` / `jsdom@31` peer/engine mismatches & `MODULE_TYPELESS_PACKAGE_JSON` warning                | Added `"type": "module"`, `"engines"`, `eslint@^9.39.5`, `jsdom@^29.1.0`, `.nvmrc` (`22.20.0`), updated `.github/workflows/ci.yml`, regenerated `package-lock.json`                                                                                                                                  | Clean `npm ci`, `npm ls --depth=0` (exit 0), `npm audit --omit=dev` (0 vulns), `npm run perf:benchmark` with zero Node ESM warnings                                                                                             |
| **Task 10** | Stale metric/file counts and 9-stage vs 6-step workflow discrepancy across documentation                | Reconciled `README.md`, `CODE_QUALITY.md`, `code-quality-report.json`, `TESTING.md`, `testing-report.json`, `docs/*.md` against directly verified post-edit tool outputs                                                                                                                             | Full cross-check against `depcruise`, `knip`, `jscpd`, `check-complexity`, Vitest, Stryker, and Playwright outputs                                                                                                              |
| **Task 11** | Full post-remediation end-to-end verification required                                                  | Executed complete static, build, unit/contract/integration, coverage, mutation, E2E/a11y, security, and benchmark suite after final code edits                                                                                                                                                       | Zero failures across all gates (`56/56` Vitest, `8/8` Playwright, `99.73%` Stryker, clean `next build`)                                                                                                                         |
| **Task 12** | Audit traceability record required inside `CODE_QUALITY.md`                                             | Documented Task 01–12 remediation ledger & verified final scorecard directly in `CODE_QUALITY.md`                                                                                                                                                                                                    | Verified readable, complete, and consistent with `code-quality-report.json` & `testing-report.json`                                                                                                                             |

# CivicBridge — Code Quality & Engineering Standards Evidence

Central engineering quality, architecture, complexity, static analysis, and verification record for the **CivicBridge** (`Society-Benefit`) repository. Every metric reported in this document reflects direct tool execution against the current codebase and distinguishes objective measurements from engineering assessments.

---

## 1. Executive Code Quality Summary

CivicBridge converts unstructured citizen and caregiver inputs (notes, speech transcripts, images, PDFs, audio clips) into schema-validated, evidence-verified, conservative risk and action plans. To guarantee reliability in high-stakes health, severe weather, and utility-shutoff triage workflows, the codebase enforces automated quality gates across architecture boundaries, complexity caps, type safety, duplication, test coverage, mutation testing, accessibility, and supply-chain security:

- **Zero static analysis defects**: `0` Prettier violations, `0` ESLint errors/warnings (`typescript-eslint` strict type-checked + React Compiler/Next.js rules), and `0` TypeScript strict compiler errors (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- **Strictly enforced modular monolith**: `0` dependency violations across `53` analyzed modules and `132` dependencies via `.dependency-cruiser.cjs`.
- **Zero measurable duplication & dead code**: `0` code clones (`0.00%` duplicated lines/tokens across `43` files / `4,780` lines analyzed by `jscpd`), and `0` unused files, exports, or dependencies via `knip`.
- **Bounded file & function complexity**: `0` violations of ESLint's `max-lines` (`<= 200`), `max-lines-per-function` (`<= 45`), `complexity` (`<= 10`), `max-depth` (`<= 3`), and `scripts/check-complexity.mjs` AST cognitive complexity (`<= 15`) across all `45` TS/TSX source files.
- **High automated test & mutation assurance**: `49/49` Vitest unit/contract/integration tests passing (`99.46%` statements, `95.34%` branches, `100.00%` functions, `99.44%` lines; **`100%` across `src/domain/policies/`**), **`99.47%` StrykerJS mutation score** (`374` killed, `0` uncovered, `2` survived), **`8/8` Playwright desktop + mobile E2E and WCAG 2.2 AA scans passing**, clean production build (`next build`), and **`0` high/critical security vulnerabilities**.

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

- **Authored `src/` inventory**: `46` files total (`45` TypeScript/TSX modules scanned by `scripts/check-complexity.mjs` plus `src/app/globals.css`).
- **Architectural rules**: `.dependency-cruiser.cjs` forbids circular imports, prevents `src/domain` and `src/application` from depending on React/Next.js/infrastructure/`@google/genai`, blocks UI components from importing server infrastructure, and requires cross-feature imports to pass through barrel `index.ts` files (`src/features/action-plan/index.ts`, `src/features/input-capture/index.ts`).

---

## 3. Engineering Principles and Standards

- **DRY (Don't Repeat Yourself)**: Shared validation bounds (`MAX_ATTACHMENT_BYTES`, `MAX_ATTACHMENT_MB`, `MAX_ATTACHMENTS_COUNT`, `MAX_LOCATION_LENGTH`, `MAX_CLARIFICATIONS_LENGTH`, `MAX_INPUT_TEXT_LENGTH`) live in `src/shared/validation/file-signature.ts` and `src/shared/validation/triage-input-schema.ts` and are imported across UI forms (`TriageFormSections.tsx`, `ActionPlanSections.tsx`, `AttachmentDropzone.tsx`) and application validation (`process-triage-request.ts`). Client-side attachment appending and removal share immutable helpers (`appendAttachmentDrafts`, `removeAttachmentById` in `TriageInputForm.tsx`). Zero code clones exist (`0.00%` duplication in `jscpd`).
- **KISS (Keep It Simple, Stupid)**: No over-engineered state libraries, ORMs, or premature plugin frameworks. State uses concise React hooks (`useTriageController` in `TriageWorkspace.tsx`, `useVoiceDictation` in `VoiceInputControl.tsx`) and synchronous domain policies (`detectImmediateRedFlags`, `assessTriageRisk`).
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
- **Consistent time injection**: `processTriageRequest` captures one `nowIso` per triage execution and injects it into `verifyMedicationCombinationRules`, `verifyHazardAndCivicRules`, `ExternalVerifierPort.verifyClaims`, and `createVerifiedActionPlan` so domain policies avoid hidden wall-clock side effects during deterministic tests.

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

Two independent static analyzers guard complexity across all `45` TS/TSX source files:

1. **ESLint structural rules** (`eslint.config.mjs`):
   - Maximum cyclomatic complexity per function: `<= 10` (`0` violations)
   - Maximum block nesting depth: `<= 3` (`0` violations)
   - Maximum meaningful lines per function: `<= 45` (`0` violations)
   - Maximum meaningful lines per file: `<= 200` (`0` violations)
2. **TypeScript AST cognitive complexity scanner** (`scripts/check-complexity.mjs`):
   - Evaluates control-flow nesting weight + boolean operator chains (`&&`, `||`, `??`) against a `<= 15` limit per function and `<= 200` meaningful lines per file.
   - Result: **`Complexity & length check passed across 45 source files.`**

---

## 8. Code Duplication Analysis

`npm run check:duplication` executes `jscpd src --threshold 3`:

| Format       | Files Analyzed | Total Lines | Total Tokens | Clones Found | Duplicated Lines | Duplicated Tokens |
| ------------ | -------------: | ----------: | -----------: | -----------: | ---------------: | ----------------: |
| `css`        |              1 |          39 |          204 |            0 |      `0 (0.00%)` |       `0 (0.00%)` |
| `tsx`        |             15 |       1,993 |       10,785 |            0 |      `0 (0.00%)` |       `0 (0.00%)` |
| `typescript` |             27 |       2,748 |       14,797 |            0 |      `0 (0.00%)` |       `0 (0.00%)` |
| **Total**    |         **43** |   **4,780** |   **25,786** |        **0** |  **`0 (0.00%)`** |   **`0 (0.00%)`** |

---

## 9. Type Safety and Input Validation

- **Compiler strictness** (`tsconfig.json`): `strict: true`, `allowJs: false`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `useUnknownInCatchVariables: true`.
- **Forbidden unsafe escapes** (`eslint.config.mjs`): `@typescript-eslint/no-explicit-any: error`, `@typescript-eslint/no-non-null-assertion: error`, `typescript-eslint/strictTypeChecked` (`0` violations).
- **Runtime boundary schemas (Zod v4)**:
  - Environment config: `EnvSchema` (`src/shared/configuration/env.ts`) validates types and numeric bounds (e.g., `GEMINI_TIMEOUT_MS`, `RATE_LIMIT_MAX_REQUESTS`), plus forces `testFixtureMode = false` when `NODE_ENV === 'production'`.
  - Inbound HTTP payload: `TriageRequestSchema` (`triage-input-schema.ts`) bounds text (`12,000`), location (`120`), clarifications (`2,000`), attachment array length (`3`), and base64 size (`6_000_000`), and requires non-empty input via `.refine(...)`.
  - Binary magic-byte inspection: `decodeAndVerifyAttachmentSignature` (`file-signature.ts`) checks canonical base64 syntax, decoded byte bounds (`1..4 MB`), and actual file headers across `8` MIME types (`PNG`, `JPEG`, `WEBP`, `PDF`, `WAV`, `MP3` ID3/frame-sync, `OGG`, `WEBM`).
  - Outbound & AI schemas: `GeminiExtractionSchema` (`triage-output-schema.ts`) and `VerifiedActionPlanSchema` (`triage-plan-schema.ts`) validate both Gemini structured outputs and final API responses before serialization.

---

## 10. Exception and Error Handling

- **Typed error hierarchy** (`src/shared/errors/app-error.ts`): `AppError` maps 11 explicit `AppErrorCode` variants to exact HTTP status codes, user-facing recovery guidance, `retryable` boolean hints, optional `retryAfterSeconds`, and sanitized internal details (`internalDetail` stays server-side in redacted JSON logs and is excluded from `PublicErrorResponse`).
- **Unknown exception boundary**: `normalizeUnknownError` wraps arbitrary thrown values without leaking stack traces or internal messages.
- **Provider & external resilience**:
  - `GeminiTriageExtractor` (`gemini-triage-extractor.ts`) enforces per-attempt `AbortSignal.timeout` composed with caller abort signals via `AbortSignal.any`, performs 1 bounded inline retry on retryable provider errors except `PROVIDER_TIMEOUT`, and maps `401`/`403` -> `502 AUTHENTICATION_ERROR`, `429` -> `429 RATE_LIMITED`, timeouts -> `504 PROVIDER_TIMEOUT`, and malformed/schema-invalid model JSON -> `502 INVALID_MODEL_RESPONSE`.
  - `CompositeExternalVerifier`, `verifyLocationWeather`, and `verifyMedicationWithOpenFda` settle concurrently via `Promise.allSettled` and degrade gracefully to `UNVERIFIED` / `UNAVAILABLE_FALLBACK` records with explicit `missingEvidence` notices rather than failing the user's triage plan.
- **Client UI recovery**: `TriageWorkspace.tsx` handles cancellation via `AbortController`, ignores stale aborted promise rejections using `params.abortRef.current !== controller`, and surfaces retryable error alerts preserving last clarifications (`retry: () => runAnalysis(lastClarificationsRef.current)`).

---

## 11. Dependency Management

- **Lean production runtime (`dependencies` in `package.json`)**: Only 6 runtime packages: `next` (`^16.4.6`), `react` (`^19.3.1`), `react-dom` (`^19.3.1`), `@google/genai` (`^3.6.1`), `zod` (`^4.6.7`), and `lucide-react` (`^1.82.0`).
- **Unused dependency/export hygiene**: `npm run check:unused` (`knip`) reports zero unused dependencies, files, or exports.
- **Vulnerability audit**: `npm audit --audit-level=high` exits `0` (**`0` high or critical** advisories). Five moderate transitive advisories remain exclusively in dev-only tooling (`@stryker-mutator/core` -> `minimatch`, and `typed-rest-client` -> `qs`), which have no upstream non-breaking fix and are excluded from production runtime bundles.

---

## 12. Naming and Formatting Conventions

- **Formatting**: `.prettierrc` enforced via `prettier --check .` (`All matched files use Prettier code style!`).
- **Naming consistency**:
  - `PascalCase` for React components, TS interfaces/types, and JSX component files (`ActionConfirmDialog.tsx`, `EpistemicSection.tsx`, `TriageWorkspace.tsx`).
  - `kebab-case` for domain/infrastructure/shared utility files (`action-policy.ts`, `clinical-hazard-rules.ts`, `file-signature.ts`, `rate-limiter.ts`).
  - `camelCase` for functions/variables (`detectImmediateRedFlags`, `createVerifiedActionPlan`, `processTriageRequest`, `convertFileToDraft`) and `SCREAMING_SNAKE_CASE` for policy/validation constants (`MAX_ATTACHMENT_BYTES`, `MAX_LOCATION_LENGTH`, `RED_FLAG_RULES`, `TRIAGE_SYSTEM_INSTRUCTION`).
  - Strict inline type imports enforced by `@typescript-eslint/consistent-type-imports`.

---

## 13. Maintainability and Extensibility

- Adding a new clinical interaction rule or hazard pattern requires editing declarative constants in `clinical-hazard-rules.ts` or `emergency-prescreen.ts` without touching API routing or React views.
- Adding a new external evidence source requires implementing one verifier function invoked inside `CompositeExternalVerifier.verifyClaims` while emitting typed `EvidenceRecord` items.
- Adding a new AI provider requires implementing `TriageExtractorPort` and switching inside `triage-service-factory.ts`.
- Regression safety is reinforced by strict schemas (`VerifiedActionPlanSchema`) at both server exit (`process-triage-request.ts`) and client intake (`TriageOutputPane.tsx`).

---

## 14. Testing and Regression Protection

- **Vitest unit, contract & integration suite (`vitest.config.mts`)**: **`8` test files, `49` tests passed (`0` skipped/failed)** covering domain normalization, signature inspection across all 8 MIME types, exact schema boundaries, clinical/hazard rules, risk tiers, action policy filtering, Gemini adapter error/retry contracts, OpenFDA/NWS/Open-Meteo adapters, sliding-window rate limiter, React component controls/races/multi-file/SSR paths, and `/api/triage` + `/api/health` integration paths.
- **Code coverage (Vitest v8 thresholds `99/94/99/99`)**:
  - Overall: **`99.46%` statements | `95.34%` branches | `100.00%` functions | `99.44%` lines**
  - `src/domain/policies/` (`action-policy.ts`, `clinical-hazard-rules.ts`, `emergency-prescreen.ts`, `risk-assessment.ts`): **`100%` statements, `100%` branches, `100%` functions, `100%` lines**.
- **StrykerJS mutation testing (`stryker.config.mjs`)**: **`99.47%` mutation score** (`374` killed, `0` timeouts, `0` uncovered, `2` survived vs `85%` break threshold):
  - `action-policy.ts`: **`100.00%`** (`113/113`)
  - `emergency-prescreen.ts`: **`100.00%`** (`28/28`)
  - `risk-assessment.ts`: **`100.00%`** (`97/97`)
  - `clinical-hazard-rules.ts`: **`98.55%`** (`136/138`)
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
- **Zero-copy validation & collision-free attachment IDs**: `decodeAndVerifyAttachmentSignature` inspects decoded buffers via zero-copy `Uint8Array` views; `attachment-utils.ts` generates short `crypto.randomUUID()` IDs compatible with `TriageAttachmentSchema` (`max(64)`).
- **Client resource hygiene**: `TriageInputForm` and `TriageWorkspace` revoke `URL.createObjectURL` preview URLs on removal, reset, scenario switch, and unmount; `ActionConfirmDialog` revokes temporary download blob URLs immediately after click; `VoiceInputControl` stops active `SpeechRecognition` on unmount.
- **Measured domain pipeline benchmark** (`scripts/benchmark-pipeline.mjs`, `200` iterations): Sub-millisecond pure-domain triage evaluation (`0.2496–0.3194 ms/run` across verification runs; `0.08–0.11 MB` heap delta).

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
| ESLint `10.16.0`              | `npm run lint`               | Entire workspace (`strictTypeChecked` + Next vitals) | Passed (`0` errors, `0` warnings)       |
| TypeScript `5.9.3`            | `npm run typecheck`          | `src/`, `tests/`, root TS configs                    | Passed (`0` errors)                     |
| `dependency-cruiser` `18.9.0` | `npm run check:architecture` | `src/` (`53` modules, `132` deps)                    | Passed (`0` violations)                 |
| Knip `6.48.0`                 | `npm run check:unused`       | `src/`, `scripts/`, `tests/`                         | Passed (`0` unused items)               |
| `jscpd` `5.4.3`               | `npm run check:duplication`  | `src/` (`43` analyzed files)                         | Passed (`0` clones, `0.00%`)            |
| Custom TS AST check           | `npm run check:complexity`   | `src/` (`45` TS/TSX files)                           | Passed (`0` violations)                 |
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
| `src/domain/policies/clinical-hazard-rules.ts`  | Medication interaction, duplicate APAP, electrical/flood/utility checks | `100%` coverage, `98.55%` mutation score, narrowed `buildRuleEvidence` interface              |
| `src/domain/policies/risk-assessment.ts`        | Conservative 5-tier classifier (`assessTriageRisk`)                     | `100%` coverage & `100%` mutation score                                                       |
| `src/domain/policies/action-policy.ts`          | Unsafe directive blocker & 4-bucket epistemic ledger                    | `100%` coverage & `100%` mutation score, injectable `nowIso`, redundant branch removed        |
| `src/shared/configuration/env.ts`               | Zod-validated server env (`loadServerConfig`)                           | Production override forcing `testFixtureMode = false`                                         |
| `src/shared/errors/app-error.ts`                | Typed error model (`AppError`, `normalizeUnknownError`)                 | Splits public user guidance from internal diagnostics                                         |
| `src/shared/utilities/logger.ts`                | Redacting JSON structured logger (`logEvent`)                           | Scrubs keys, bearer tokens, emails, phones, SSNs in message + meta                            |
| `src/shared/validation/file-signature.ts`       | Base64 + magic-byte validation (`8` MIME types)                         | `100%` line coverage, exports `MAX_ATTACHMENT_MB`, dead branch removed                        |
| `src/shared/validation/triage-input-schema.ts`  | Request payload schema & exported bounds                                | Single source for `MAX_LOCATION_LENGTH`, `MAX_CLARIFICATIONS_LENGTH`, `MAX_INPUT_TEXT_LENGTH` |
| `src/shared/validation/triage-output-schema.ts` | Gemini structured extraction Zod schema                                 | Enforces bounded arrays and strict domain/claim enums                                         |
| `src/shared/validation/triage-plan-schema.ts`   | Verified action plan contract (`VerifiedActionPlanSchema`)              | Shared validation between server output and client parser                                     |

### `src/infrastructure/`

| File                                                             | Responsibility                                 | Key Quality Controls                                                                    |
| ---------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------- |
| `src/infrastructure/composition/triage-service-factory.ts`       | DI composition root & rate-limiter cache       | Exports `getRateLimiter`, supports preloaded `ServerConfig`, throws `503` if key absent |
| `src/infrastructure/gemini/gemini-triage-extractor.ts`           | `@google/genai` adapter                        | Cached JSON schema, bounded 1 retry, `AbortSignal.any`, `100%` coverage                 |
| `src/infrastructure/gemini/test-fixture-extractor.ts`            | Deterministic non-production fixture extractor | Satisfies `TriageExtractorPort`, blocked in `production`, `100%` coverage               |
| `src/infrastructure/gemini/triage-prompt.ts`                     | Untrusted-data extraction system prompt        | Explicit prompt-injection isolation boundary                                            |
| `src/infrastructure/data-sources/composite-external-verifier.ts` | Concurrent verification coordinator            | Case-insensitive deduplication, bounded `Promise.allSettled`, `100%` line coverage      |
| `src/infrastructure/data-sources/openfda-medication-verifier.ts` | OpenFDA Drug Label API verifier                | Query sanitization, boxed-warning prioritization, `100%` line coverage                  |
| `src/infrastructure/data-sources/nws-weather-verifier.ts`        | Open-Meteo + US NWS alerts verifier            | Input sanitization, graceful alert/network fallback (`97.5%` lines)                     |
| `src/infrastructure/security/rate-limiter.ts`                    | `SlidingWindowRateLimiter`                     | Bounded `2,000`-key capacity with expired-first + LRU eviction (`96.42%` lines)         |

### `src/features/`

| File                                                 | Responsibility                                                | Key Quality Controls                                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/features/triage-workspace/TriageWorkspace.tsx`  | Top-level stateful client workspace & `useTriageController`   | Stale-abort race guard, unmount abort & preview revocation (`98.48%` stmts)                      |
| `src/features/triage-workspace/TriageOutputPane.tsx` | Response parser & state view router                           | `VerifiedActionPlanSchema.safeParse` defensive client check                                      |
| `src/features/input-capture/attachment-utils.ts`     | File MIME/size checks & base64 conversion                     | `crypto.randomUUID()` IDs (<= 64 chars, collision-free), dynamic `MAX_ATTACHMENT_BYTES` message  |
| `src/features/input-capture/AttachmentDropzone.tsx`  | Multi-file picker & preview list                              | Atomic `onAddAttachments` batch upload, uses `MAX_ATTACHMENT_MB`, `convertFilesToDrafts` helper  |
| `src/features/input-capture/TriageFormSections.tsx`  | Intake form controls & instant client red-flag banner         | Syncs `maxLength` with `MAX_LOCATION_LENGTH` & `MAX_INPUT_TEXT_LENGTH` (`100%` coverage)         |
| `src/features/input-capture/TriageInputForm.tsx`     | Controlled form coordinator                                   | `appendAttachmentDrafts` + `removeAttachmentById` lifecycle (`100%` coverage)                    |
| `src/features/input-capture/VoiceInputControl.tsx`   | Web Speech API hook (`useVoiceDictation`) & textarea fallback | `useSyncExternalStore` capability check, permission-error handling, unmount cleanup              |
| `src/features/input-capture/demo-scenarios.ts`       | 3 synthetic demonstration scenarios                           | Clearly flagged `isSyntheticDemo` test payloads (`100%` coverage)                                |
| `src/features/input-capture/index.ts`                | Feature public barrel                                         | Enforces module boundary encapsulation                                                           |
| `src/features/action-plan/ActionPlanView.tsx`        | Action plan orchestration & confirmation state                | Keyed per `requestId`, accessible headings & disclosures (`100%` coverage)                       |
| `src/features/action-plan/ActionChecklistCard.tsx`   | Prioritized action list & confirmation checkboxes             | Non-color badges paired with `ActionIcon` (`100%` coverage)                                      |
| `src/features/action-plan/ActionConfirmDialog.tsx`   | Accessible export modal dialog                                | `onCloseRef` keeps keyboard listener stable across re-renders; Tab/Shift+Tab trap & Escape close |
| `src/features/action-plan/ActionPlanSections.tsx`    | Disclosures, safety banner, summary, clarify form, limits     | Syncs `maxLength` with `MAX_CLARIFICATIONS_LENGTH` (`100%` line coverage)                        |
| `src/features/action-plan/EpistemicSection.tsx`      | 4-bucket filterable provenance ledger                         | `aria-pressed` filter buttons (`100%` coverage)                                                  |
| `src/features/action-plan/EvidenceLedger.tsx`        | External/rule evidence cards with `<time>` provenance         | Invalid-timestamp safe fallback, `rel="noopener noreferrer"` links (`100%` coverage)             |
| `src/features/action-plan/RiskBadge.tsx`             | 5-tier conservative risk indicator badge                      | Pairs icons, borders, and explicit text labels (`100%` coverage)                                 |
| `src/features/action-plan/index.ts`                  | Feature public barrel                                         | Enforces module boundary encapsulation                                                           |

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

| Dimension                                       | Baseline Before Audit                  | Final Verified State                                  |
| ----------------------------------------------- | -------------------------------------- | ----------------------------------------------------- |
| Overall Verification Gate (`npm run verify`)    | Failed (`npm audit` `cross-spawn`)     | **Passed (exit code `0`)**                            |
| High / Critical Advisories                      | `1` critical (`cross-spawn`)           | **`0` high / critical**                               |
| Unit / Contract / Integration Tests             | `43` passing (`8` files)               | **`49` passing (`8` files)**                          |
| Statement / Branch / Func / Line Coverage       | `97.95% / 90.50% / 98.05% / 97.88%`    | **`99.46% / 95.34% / 100.00% / 99.44%`**              |
| Domain Policy Coverage (`src/domain/policies/`) | `100% / 98.71% / 100% / 100%`          | **`100% / 100% / 100% / 100%`**                       |
| StrykerJS Domain Mutation Score                 | `94.78%` (`363` killed, `19` survived) | **`99.47%`** (`374` killed, `2` survived, `0` no cov) |
| Duplication (`jscpd`) & Unused (`knip`)         | `0.00%` / `0` unused                   | **`0.00%` / `0` unused**                              |
| Complexity / Lint / TypeScript / Architecture   | `0` violations                         | **`0` violations**                                    |
| Playwright E2E & WCAG 2.2 AA                    | `8/8` passing (`0` violations)         | **`8/8` passing (`0` violations)**                    |
| Domain Pipeline Benchmark (`200` runs)          | Prior doc: `53.46 ms`                  | **`0.2496–0.3194 ms/run`** (verified sub-ms)          |

### Evaluation Traceability Matrix

| Quality Criterion           | Target Standard                                                   | Verified Result                                                    | Implementation Evidence                                                                                   | Status |
| --------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ------ |
| Code Formatting             | 100% Prettier conformance                                         | `0` diffs across repo                                              | `.prettierrc`, `npm run format:check`                                                                     | PASS   |
| Static Linting              | `0` errors & warnings                                             | `0` errors, `0` warnings                                           | `eslint.config.mjs` (`strictTypeChecked`, Next vitals)                                                    | PASS   |
| Type Safety                 | Strict TS, zero `any` / `!`                                       | `0` errors                                                         | `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), `npm run typecheck` | PASS   |
| Architecture & Boundaries   | Zero circular or layer violations                                 | `0` violations (`53` modules, `132` deps)                          | `.dependency-cruiser.cjs`, `npm run check:architecture`                                                   | PASS   |
| Cyclomatic Complexity       | `<= 10` per function, depth `<= 3`                                | `0` violations across `45` files                                   | `eslint.config.mjs` (`complexity: 10`, `max-depth: 3`)                                                    | PASS   |
| Cognitive Complexity & Size | `<= 15` cognitive, `<= 200` file, `<= 45` fn                      | `0` violations across `45` files                                   | `scripts/check-complexity.mjs`, `eslint.config.mjs`                                                       | PASS   |
| Code Duplication            | `< 3%` (`jscpd`)                                                  | `0.00%` (`0` clones across `4,780` lines)                          | `npm run check:duplication`                                                                               | PASS   |
| Dead Code & Unused Deps     | `0` unused exports, files, or deps                                | `0` findings                                                       | `knip.json`, `npm run check:unused`                                                                       | PASS   |
| Input & Binary Validation   | Strict schema + magic-byte inspection                             | All 8 MIME types & bounds verified                                 | `triage-input-schema.ts`, `file-signature.ts` (`100%` lines)                                              | PASS   |
| Error Handling & Resilience | Typed `AppError`, fail-fast timeouts, safe fallback               | All failure modes tested                                           | `app-error.ts`, `gemini-triage-extractor.ts`, `composite-external-verifier.ts`                            | PASS   |
| Automated Test Suite        | All suites passing, `>= 99%` lines/funcs/stmts, `>= 94%` branches | `49/49` Vitest (`99.46%` stmts, `95.34%` branch), `8/8` Playwright | `vitest.config.mts`, `tests/unit/*`, `tests/contract/*`, `tests/integration/*`, `tests/e2e/*`             | PASS   |
| Mutation Testing            | `>= 85%` Stryker score on domain policies                         | `99.47%` (`374/376` killed, `0` uncovered)                         | `stryker.config.mjs`, `npm run test:mutation`                                                             | PASS   |
| Security & Secret Hygiene   | `0` high/critical advisories, `0` exposed secrets                 | `0` high/critical, `0` secrets, CSP + origin + rate-limit guards   | `route.ts`, `rate-limiter.ts`, `next.config.ts`, `logger.ts`, `npm run security:check`                    | PASS   |
| Accessibility               | `0` automated WCAG 2.2 AA violations                              | `0` axe violations on initial, results, and modal views            | `tests/accessibility/wcag.spec.ts`, `ActionConfirmDialog.tsx`                                             | PASS   |
| Production Build            | Clean optimized build                                             | Compiled & built cleanly                                           | `npm run build` (`next build`, static `/` + dynamic API routes)                                           | PASS   |

---

## 22. Final Verification Evidence

Executed commands and observed outputs confirming current repository health:

- `npm run format:check` -> `All matched files use Prettier code style!`
- `npm run lint` -> exited `0` (`0` errors, `0` warnings)
- `npm run typecheck` -> exited `0` (`tsc --noEmit`)
- `npm run check:architecture` -> `✔ no dependency violations found (53 modules, 132 dependencies cruised)`
- `npm run check:unused` -> exited `0` (`knip`)
- `npm run check:duplication` -> `Found 0 clones` (`0.00%` across `43` files, `4,780` lines, `25,786` tokens)
- `npm run check:complexity` -> `Complexity & length check passed across 45 source files.`
- `npm run test:coverage` -> `Test Files 8 passed (8)`, `Tests 49 passed (49)`, `99.46% Stmts | 95.34% Branch | 100.00% Funcs | 99.44% Lines` (`domain/policies`: `100%` across all 4 metrics)
- `npm run security:check` -> `npm audit --audit-level=high` exited `0` (`0` high/critical vulnerabilities; 5 moderate dev-only advisories); `Secret scan passed: zero hardcoded credential patterns found.`
- `npm run build` -> `next build` succeeded (`/` static; `/api/health`, `/api/triage` dynamic)
- `npx playwright test` -> `8 passed` across `desktop-chromium` and `mobile-chromium` (`Pixel 7`), `0` WCAG 2.2 AA axe-core violations
- `npm run test:mutation` -> `Final mutation score of 99.47 is greater than or equal to break threshold 85` (`374/376` non-surviving, `2` survived, `0` no coverage)
- `node --experimental-strip-types scripts/benchmark-pipeline.mjs` -> `200` deterministic iterations completed in `< 65 ms` (`< 0.35 ms/run`)

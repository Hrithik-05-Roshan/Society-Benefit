# CivicBridge — Comprehensive Testing & QA Architecture Report

Central testing methodology, coverage verification, edge-case assurance, mutation testing, and traceability record for the **CivicBridge** (`Society-Benefit`) repository. Every metric reported below is backed by direct command output from Vitest 5, Playwright, `@axe-core/playwright`, StrykerJS 10, and Next.js builds.

---

## 1. Executive Testing Summary

CivicBridge verifies high-stakes civic, health, severe weather, and utility-shutoff triage workflows across five distinct testing layers (unit, contract, API integration, end-to-end/accessibility, and domain mutation testing):

- **Test Execution & Reliability**: **`56/56` Vitest tests (`8` suites)** and **`8/8` Playwright desktop + mobile E2E/WCAG scans (`2` spec files)** pass (**`100%` pass rate, `0` failed, `0` skipped, `0` flaky**).
- **Verified Code Coverage (Vitest v8)**:
  - **Statements**: **`99.42%`** (enforced threshold: `99%`)
  - **Branches**: **`95.09%`** (enforced threshold: `94%`)
  - **Functions**: **`100.00%`** (enforced threshold: `99%`)
  - **Lines**: **`99.40%`** (enforced threshold: `99%`)
- **Domain Safety Mutation Score (`StrykerJS`)**: **`99.73%`** (`373` killed, `1` survived, `0` uncovered vs `85%` CI break threshold), including **`100.00%`** across `action-policy.ts`, `emergency-prescreen.ts`, and `risk-assessment.ts`.
- **Full Static, Security & Build Integrity**: `0` ESLint/Prettier/TypeScript/architecture/unused/duplication/complexity errors, `0` high/critical `npm audit` findings, `0` secret scan findings, and clean Next.js `16.4.6` production build.

---

## 2. Testing Architecture

```text
tests/
├── setup.ts                         # Global React Testing Library DOM cleanup & jest-dom matchers
├── unit/
│   ├── normalize-input.test.ts      # Env config, log PII redaction, Unicode/injection, base64/magic-byte & schema limits
│   ├── safety-policies.test.ts      # Red-flag prescreen, drug/hazard/utility rules, 5-tier risk, epistemic ledger & action policy
│   ├── infrastructure-security.test.ts # Sliding-window rate limiter, LRU/capacity eviction, DI factory, headless use-case call
│   ├── input-controls.test.tsx      # AttachmentDropzone, VoiceInputControl (Web Speech + SSR + FileReader error), EvidenceLedger
│   └── triage-workspace.test.tsx    # End-to-end React controller flows, abort/race guards, clarifications, export modal trap
├── contract/
│   ├── external-verifiers.test.ts   # OpenFDA, Open-Meteo geocoding + forecast, US NWS alerts, bounded concurrency & fallbacks
│   ├── gemini-adapter.test.ts       # @google/genai schema validation, inline parts, 429 retry, 504/401/403/502 error mappings
│   └── live-gemini.smoke.test.ts    # Opt-in live Gemini endpoint verification (RUN_LIVE_GEMINI_SMOKE=true)
├── integration/
│   └── triage-api.test.ts           # /api/health & /api/triage full HTTP pipeline (CORS, rate-limit 429, 413/415/503/400/200)
├── e2e/
│   └── triage-journey.spec.ts       # Desktop & mobile Chromium user journeys, Escape key, transient 503 Retry recovery
└── accessibility/
    └── wcag.spec.ts                 # Automated @axe-core/playwright WCAG 2.2 AA scans (initial, results, open modal)
```

---

## 3. Testing Frameworks and Tools

| Tool / Library                      | Role in Suite                                                                        | Configuration                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------- |
| **Vitest `5.1.2`**                  | Unit, contract & API integration runner (`jsdom` + `node` mutation config)           | `vitest.config.mts`, `vitest.mutation.config.mts` |
| **`@vitest/coverage-v8`**           | V8 statement, branch, function & line coverage reporter and threshold gate           | `vitest.config.mts` (`99/94/99/99`)               |
| **React Testing Library `16.3.3`**  | Component DOM queries, user-centric event simulation (`@testing-library/user-event`) | `tests/setup.ts`, `tests/unit/*.test.tsx`         |
| **Playwright `1.65.1`**             | Multi-viewport (`desktop-chromium`, `mobile-chromium` Pixel 7) browser E2E testing   | `playwright.config.ts` (`timeout: 45_000`)        |
| **`@axe-core/playwright` `4.14.1`** | Automated WCAG 2.0/2.1/2.2 A & AA accessibility rule verification                    | `tests/accessibility/wcag.spec.ts`                |
| **StrykerJS `10.1.1`**              | Mutation testing over `src/domain/policies/*.ts`                                     | `stryker.config.mjs` (`break: 85%`)               |

---

## 4. Testing Methodology

- **Arrange–Act–Assert (AAA)**: Every test constructs explicit inputs/mocks, executes a user action or public API call, and asserts observable DOM, HTTP, schema, or domain outcomes.
- **Safety-First Verification Pyramid**: Pure deterministic safety rules (`src/domain/policies/`) carry both `100%` structural coverage and `99.73%` mutation resistance; external I/O adapters verify HTTP status/error contracts cleanly; browser E2E validates real hydration, routing, and ARIA landmarks.
- **Schema Contract Discipline**: Tests validate API responses and Gemini fixtures through the exact runtime Zod schemas (`VerifiedActionPlanSchema`, `GeminiExtractionSchema`, `TriageRequestSchema`).

---

## 5. Unit Testing Assessment

Unit suites (`44` test cases across `5` files) exercise all pure domain functions, shared schemas, security utilities, DI composition root, and React client components:

- `tests/unit/safety-policies.test.ts` (`15` tests): Verifies `detectImmediateRedFlags`, `verifyMedicationCombinationRules`, `verifyHazardAndCivicRules`, `assessTriageRisk`, and `createVerifiedActionPlan` (including required explicit `nowIso` determinism, case-insensitive narrative rules, all 5 risk tiers, all 4 epistemic buckets, and unsafe medical/flood/electrical action blocks).
- `tests/unit/normalize-input.test.ts` (`9` tests): Verifies production `testFixtureMode` lockdown, PII log scrubbing, unknown exception normalization, NFC + control character cleanup, prompt injection flagging, magic-byte inspection across all 8 MIME types, and exact centralized schema length/count/byte/ID/filename/base64 boundaries.
- `tests/unit/infrastructure-security.test.ts` (`5` tests): Verifies sliding-window rate limits, window expiry reset, LRU/expired bucket eviction (`2,000` default & custom caps including `0`), factory cache invalidation on config change, `503` missing-key guard, and direct use-case invocation without `AbortSignal`.
- `tests/unit/input-controls.test.tsx` (`6` tests): Verifies file MIME/size/count rejection, partial-batch failure handling, `crypto.randomUUID()` & `getRandomValues` fallback IDs, `mergeAttachmentDrafts` duplicate-ID/capacity `blob:` revocation, `FileReader.onerror` handling, `VoiceInputControl` (`SpeechRecognition`, `webkitSpeechRecognition`, rapid event accumulation, `MAX_INPUT_TEXT_LENGTH` bounded appending + truncation notice + manual clamp, SSR snapshot, unmount `stop()`), and `EvidenceLedger` semantic key disambiguation & timestamp fallback rendering.
- `tests/unit/triage-workspace.test.tsx` (`9` tests): Verifies semantic landmarks, scenario loading, synthetic-demo reset on `locationHint` and attachment edits, concurrent/rapid multi-file selection & capacity limits, epistemic filter toggles, clarification re-verification, empty clarification no-op, defensive HTTP response parsing (`parseTriageHttpResponse` on empty/HTML/malformed/503), `DOMException` & `Error` `AbortError` handling, stale-abort race protection, modal Tab/Shift+Tab focus trap, and brief JSON download.

---

## 6. Integration Testing Assessment

`tests/integration/triage-api.test.ts` (`5` test cases) invokes the Next.js App Router handlers (`GET /api/health` and `POST /api/triage`) directly through full pipeline composition (`enforceSecurityAndRateLimit` -> `parseJsonPayload` -> `readBoundedBodyText` -> `processTriageRequest` -> `VerifiedActionPlanSchema.parse`):

- Verifies credential non-disclosure in `/api/health`.
- Verifies full `CRITICAL` medical + prompt-injection triage flow returning valid `VerifiedActionPlan` with `911` escalation and `CONFLICTING` medication evidence.
- Verifies malformed JSON (`400`), wrong `Content-Type` (`415`), invalid/oversized `Content-Length` (`400`/`413`), streaming `19 MB` payload without `Content-Length` (`413`), null request body (`400`), spoofed PNG magic bytes (`400`), and empty request rejection (`400`).
- Verifies security ordering (`403` cross-origin blocked even when `GEMINI_API_KEY` is unset), same-host HTTPS origin match (`200`), `ALLOWED_ORIGINS` match (`200`), multi-hop `x-forwarded-for` IP extraction, `429` rate limiting with `Retry-After` header, and `503 CONFIGURATION_ERROR` on valid requests when key is absent and fixture mode is disabled.

---

## 7. End-to-End Testing Assessment

`tests/e2e/triage-journey.spec.ts` (`3` scenarios x `2` browser projects = `6` E2E runs) executes against a live Next.js server in test-fixture mode:

1. Caregiver medical red-flag emergency note -> immediate warning banner -> API verification -> `CRITICAL` badge, `CONFLICTING` evidence, `AI Inferences` epistemic filter, human confirmation checkbox -> export confirmation dialog -> `Escape` dismissal.
2. Flooded roadway & downed power line scenario -> electrical clearance recommendation & verification ledger.
3. Simulated `503` API failure (`page.route('**/api/triage')`) -> accessible error alert -> `Retry Verification` recovery -> verified plan.

---

## 8. Functional Testing Coverage

Every stage of the CivicBridge 9-stage workflow (`Input Capture`, `Normalization`, `Intent & Entity Extraction`, `Deterministic Rule + Live API Verification`, `Conservative Risk Classification`, `Policy Action Gating`, `Accessible Presentation`, `Clarification & Re-Verify`, `Confirmation & JSON Brief Export`) is covered by automated functional assertions in unit, integration, and Playwright E2E suites.

---

## 9. Statement Coverage

- **Verified total (`vitest run --coverage`)**: **`99.42%` statements** across `src/` (`exclude: ['src/app/layout.tsx']` in `vitest.config.mts`), exceeding the enforced `99%` threshold.
- Every server module (`route.ts`, `health/route.ts`, `process-triage-request.ts`, all `domain/` modules, all `infrastructure/` modules except one graceful weather catch branch, and all `shared/` modules) achieves **`100%` statement coverage**.

---

## 10. Branch Coverage

- **Verified total**: **`95.09%` branches**, exceeding the enforced `94%` threshold.
- `src/domain/policies/` (`action-policy.ts`, `clinical-hazard-rules.ts`, `emergency-prescreen.ts`, `risk-assessment.ts`), `ActionPlanSections.tsx`, `ActionChecklistCard.tsx`, `EpistemicSection.tsx`, `EvidenceLedger.tsx`, `RiskBadge.tsx`, `TriageFormSections.tsx`, `TriageInputForm.tsx`, `voice-transcript.ts`, `composite-external-verifier.ts`, `http-json.ts`, `openfda-medication-verifier.ts`, `weather-schemas.ts`, `Gemini` extractors, and all `env`/`error`/`logger`/output/constant schemas hit **`100%` branch coverage**.

---

## 11. Function Coverage

- **Verified total**: **`100.00%` functions** across all measured files in `src/` (`All files: 100%`), exceeding the enforced `99%` threshold.

---

## 12. Line Coverage

- **Verified total**: **`99.40%` lines**, exceeding the enforced `99%` threshold.
- Only 4 client/adapter modules remain slightly below `100%` due to SSR/unreachable DOM or defensive catch guards (`ActionConfirmDialog.tsx`: `97.87%`, `VoiceInputControl.tsx`: `94.91%`, `triage-api-client.ts`: `97.82%`, `nws-weather-verifier.ts`: `97.50%`).

---

## 13. Edge-Case Testing

Covered edge cases across unit, contract, and integration suites include:

- Unicode combining accents (`Cafe\u0301` NFC normalized to `Café`), null bytes (`\u0000`), excess whitespace/newlines.
- Case-insensitive deduplication (`['Aspirin', 'aspirin ', ...]` and `['Austin, TX', 'austin, tx', ...]`), punctuation-only API queries (`'---'`, `'X'`, `'A'`).
- Compound hazard strings matching both electrical and flood rules, multi-line life-support shutoff signals, negated medical equipment (`no  medical`, `WITHOUT MEDICAL`), and >50-char filenames generating unique `<= 64`-char UUID attachment IDs.
- Attachment-only Gemini inputs (empty narrative fallback prompt), non-JSON / non-object API error payloads, invalid ISO date strings in `EvidenceLedger`, non-US geocoding without NWS alerts, and zero-capacity rate-limiter edge cases.

---

## 14. Boundary Value Testing

Directly verified exact inclusive vs `+1` off-by-one boundaries:

- Text length: `12,000` accepted vs `12,001` rejected (`MAX_INPUT_TEXT_LENGTH`)
- Location hint: `120` accepted vs `121` rejected (`MAX_LOCATION_LENGTH`)
- Clarifications: `2,000` accepted vs `2,001` rejected (`MAX_CLARIFICATION_LENGTH`)
- Attachments count: `3` accepted vs `4` rejected (`MAX_ATTACHMENT_COUNT`)
- Attachment binary size: `0` rejected, `4,194,304` (`4 MB`) exact JPEG accepted vs `4,194,305` (`4 MB + 1`) rejected (`MAX_ATTACHMENT_SIZE_BYTES`)
- Attachment metadata bounds: ID (`64`/`65`), filename (`160`/`161`), base64 payload (`6,000,000`/`6,000,001`)
- Risk tier `UNKNOWN` threshold: `1` ambiguity -> `LOW` vs `>= 2` ambiguities without verified evidence -> `UNKNOWN`
- Lookup caps: max `3` unique medications (OpenFDA) and `2` unique locations (Open-Meteo/NWS) verified across `5` medications and `4` locations (`expect(results).toHaveLength(5)`)

---

## 15. Negative and Failure Scenario Testing

- **Invalid/spoofed media**: `<script>` bytes disguised as `image/png`, short byte headers, invalid base64 padding/characters, unsupported MIME `.exe`, `FileReader.onerror` read failures.
- **Malformed HTTP inputs**: Wrong `Content-Type` (`415`), negative `Content-Length` (`400`), oversized `Content-Length` (`413`), null body (`400`), streaming chunked body > 18 MB (`413`), disallowed `Origin` (`403`), rate-limit burst (`429`), unconfigured key (`503`).
- **Provider/API failures**: Empty Gemini text, malformed JSON, schema mismatch (`INVALID_MODEL_RESPONSE`), `AbortError`/`TimeoutError` (`504 PROVIDER_TIMEOUT`), `401`/`403` (`AUTHENTICATION_ERROR`), `429` (`RATE_LIMITED` + retry), `503` (`EXTERNAL_SERVICE_ERROR`), OpenFDA 503/DNS timeout, Open-Meteo 500/offline, NWS 500/connection reset while Open-Meteo remains `VERIFIED`.
- **UI error/empty states**: Empty `ClarifyForm` submit no-op, network error -> `500` empty body -> `429` structured error -> invalid schema `200` -> retry recovery.

---

## 16. API and Asynchronous Testing

- Asynchronous cancellation and race protection tested via deferred `Promise` mocks in `TriageWorkspace` (`Cancel Request` button aborting in-flight fetch + stale aborted request resolution ignored after newer request completes).
- Simultaneous `multiple` file selection tested with `[rx2.png, notice.pdf]` array upload ensuring atomic batch state update without stale-closure loss.
- Bounded stream cancellation tested with `ReadableStream` exceeding `18 MB` in `tests/integration/triage-api.test.ts`.
- `AbortSignal` composition (`AbortSignal.any`) tested in both `GeminiTriageExtractor` and `CompositeExternalVerifier`.

---

## 17. Security Testing

- Magic-byte signature enforcement across all 8 MIME types (`PNG`, `JPEG`, `WEBP`, `PDF`, `WAV`, `MP3` ID3 & frame-sync, `OGG`, `WEBM`).
- Prompt injection detection (`instruction_override`, `system_prompt_probe`, role hijack, safety bypass, shell execution) verified in unit and `/api/triage` integration tests without suppressing emergency red-flag alerts.
- Log redaction verified against synthetic API keys (`AIza...`), bearer tokens, emails, phone numbers, and SSNs across both messages and `meta` fields.
- Production fixture-mode lockdown (`APP_TEST_FIXTURE_MODE=true` overridden to `false` when `NODE_ENV === 'production'`).
- Cross-origin blocking tested both with and without `GEMINI_API_KEY` (`403` before `503`).

---

## 18. Accessibility Testing

`tests/accessibility/wcag.spec.ts` (`desktop-chromium` + `mobile-chromium` Pixel 7 = `2` automated runs) verifies `@axe-core/playwright` with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`:

- Initial page load: `0` violations + keyboard `Tab` focus on `#main-content` skip link.
- Results view after triage completion: `0` violations.
- Confirmation modal (`role="dialog"` open): `0` violations.
- Unit focus-management tests verify initial focus on Close button, `Tab` / `Shift+Tab` wraparound inside dialog, focus stability on non-`Escape` keys, `Escape` dismissal, and focus restoration to trigger button.

---

## 19. Regression Protection

Regression prevention is enforced at four layers:

1. **GitHub Actions CI (`.github/workflows/ci.yml`)**: Executes `npm run verify`, `npx playwright test`, and `npm run test:mutation` on pushes/PRs.
2. **Vitest V8 Coverage Gate (`vitest.config.mts`)**: Fails builds if statements `< 99%`, lines `< 99%`, functions `< 99%`, or branches `< 94%`.
3. **Stryker Mutation Break Threshold (`stryker.config.mjs`)**: Fails builds if domain safety policy mutation score falls below `85%` (current: `99.73%`).
4. **Static Gates (`npm run verify`)**: Prettier, ESLint `strictTypeChecked`, TypeScript strict, `dependency-cruiser`, `knip`, `jscpd`, `check-complexity`, `security:check`, and `next build`.

---

## 20. Test Isolation and Reliability

- Global `afterEach(() => cleanup())` in `tests/setup.ts` isolates every React render.
- Tests restore every spy and global stub (`vi.unstubAllGlobals()`, `.mockRestore()`, `try / finally` restoring `process.env`) and avoid arbitrary `sleep()` timeouts, relying instead on deterministic `waitFor`, deferred promises, and unique client IPs per rate-limit integration sub-case.
- Repeated post-edit executions of `npm run verify` and `npx playwright test` completed with zero failures and zero flakiness.

---

## 21. Mocking Strategy

- **Domain logic (`src/domain/**`)**: Zero mocks — runs directly against real functions and data.
- **React component & hook tests**: Mock only browser boundary globals (`fetch`, `URL.createObjectURL`/`revokeObjectURL`, `FileReader` for read-error test, `SpeechRecognition`/`webkitSpeechRecognition`, `HTMLAnchorElement.prototype.click`) while testing real component trees (`HomePage`, `TriageWorkspace`, `TriageInputForm`, `ActionPlanView`, `ActionConfirmDialog`).
- **Contract tests (`tests/contract/`)**: Inject deterministic mock `fetch` handlers or `GoogleGenAI` client doubles to test HTTP status/timeout/retry/malformed-response parsing cleanly; real SDK/schema shapes run live.
- **API integration (`tests/integration/triage-api.test.ts`)**: Uses non-production `APP_TEST_FIXTURE_MODE=true` for end-to-end HTTP route pipeline execution, plus explicitly toggles it off to verify `403` pre-key ordering and `503` unconfigured behavior.

---

## 22. File-by-File Testing Assessment

| Test File                                    | Scope                                                                                                  | Test Count | Key Verified Modules                                                          |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------: | ----------------------------------------------------------------------------- |
| `tests/unit/safety-policies.test.ts`         | Emergency prescreen, med/hazard rules, risk tiers, action policy & explicit-timestamp checks           |         15 | `src/domain/policies/*`                                                       |
| `tests/unit/normalize-input.test.ts`         | Env, logger, error normalization, Unicode/injection, magic bytes, centralized schema bounds            |          9 | `src/domain/services/*`, `src/shared/**`                                      |
| `tests/unit/infrastructure-security.test.ts` | Rate limiter, LRU eviction, DI factory, headless use-case call                                         |          5 | `src/infrastructure/security/*`, `composition/*`, `process-triage-request.ts` |
| `tests/unit/input-controls.test.tsx`         | Dropzone, `attachment-utils`, `VoiceInputControl` + `voice-transcript`, `EvidenceLedger`               |          6 | `src/features/input-capture/*`, `EvidenceLedger.tsx`                          |
| `tests/unit/triage-workspace.test.tsx`       | Controller state, `triage-api-client`, abort races, concurrent attachments, clarifications, modal trap |          9 | `src/features/triage-workspace/*`, `src/features/action-plan/*`               |
| `tests/contract/external-verifiers.test.ts`  | OpenFDA, Open-Meteo geocoding/forecast, NWS alerts, Zod schema validation & dosage claimIds            |          4 | `src/infrastructure/data-sources/*`                                           |
| `tests/contract/gemini-adapter.test.ts`      | Gemini JSON schema, multimodal parts, 429 retry, error mapping, test fixtures                          |          3 | `src/infrastructure/gemini/*`                                                 |
| `tests/integration/triage-api.test.ts`       | `/api/health` and `/api/triage` full HTTP contract, CORS, DoS, rate-limit, 503                         |          5 | `src/app/api/health/route.ts`, `src/app/api/triage/route.ts`                  |
| `tests/e2e/triage-journey.spec.ts`           | Full browser journeys (`desktop-chromium`, `mobile-chromium`)                                          |      3 x 2 | Full Next.js App Router UI + API                                              |
| `tests/accessibility/wcag.spec.ts`           | WCAG 2.2 AA axe-core scans (`desktop-chromium`, `mobile-chromium`)                                     |      1 x 2 | `layout.tsx`, `page.tsx`, all features                                        |
| `tests/contract/live-gemini.smoke.test.ts`   | Opt-in live Gemini endpoint smoke (`RUN_LIVE_GEMINI_SMOKE=true`)                                       | 1 (opt-in) | Live Gemini API integration                                                   |

---

## 23. Feature-to-Test Traceability Matrix

| Application Feature                             | Source File                                                                         | Test File                                                                  | Test Scenarios                                                                                                             | Verified Coverage                   | Status |
| ----------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------ |
| Emergency red-flag prescreen (911/988/Poison)   | `src/domain/policies/emergency-prescreen.ts`                                        | `tests/unit/safety-policies.test.ts`                                       | Cardiac, stroke, anaphylaxis, self-harm, electrical, life-support shutoff, flood, benign                                   | `100%` Stmt/Br/Fn/Ln (`100%` mut)   | PASS   |
| Clinical & hazard rule verification             | `src/domain/policies/clinical-hazard-rules.ts`                                      | `tests/unit/safety-policies.test.ts`                                       | Warfarin+NSAID bleed risk, case-insensitive duplicate APAP, electrical clearance, NWS flood rule, medical baseline utility | `100%` Stmt/Br/Fn/Ln (`99.27%` mut) | PASS   |
| Conservative 5-tier risk classification         | `src/domain/policies/risk-assessment.ts`                                            | `tests/unit/safety-policies.test.ts`                                       | CRITICAL banner, HIGH conflicts/vulnerable/hazards/crisis, MODERATE meds/symptoms, UNKNOWN (`>=2` gaps), LOW               | `100%` Stmt/Br/Fn/Ln (`100%` mut)   | PASS   |
| Action gating & 4-bucket epistemic ledger       | `src/domain/policies/action-policy.ts`                                              | `tests/unit/safety-policies.test.ts`                                       | Prepended emergency contacts, blocked dosage/prescribing/flood/wire actions, confirmation gating, explicit `nowIso`        | `100%` Stmt/Br/Fn/Ln (`100%` mut)   | PASS   |
| Text normalization & prompt-injection detection | `src/domain/services/normalize-input.ts`                                            | `tests/unit/normalize-input.test.ts`                                       | NFC normalization, control-char stripping, modality merge, override phrase detection                                       | `100%` Stmt/Fn/Ln (`95.45%` Br)     | PASS   |
| File magic-byte & Zod schema validation         | `src/shared/validation/constants.ts`, `file-signature.ts`, `triage-input-schema.ts` | `tests/unit/normalize-input.test.ts`                                       | Valid/spoofed 8 MIME types, bad base64, exact text/location/clarification/count/4 MB/ID/filename/base64 limits             | `100%` Stmt/Fn/Ln (`95.45–100%` Br) | PASS   |
| Structured logging & env/error safety           | `src/shared/utilities/logger.ts`, `env.ts`, `app-error.ts`                          | `tests/unit/normalize-input.test.ts`                                       | Secret/PII scrubbing in message + meta, prod fixture lockdown, Error/non-Error wrapping                                    | `100%` Stmt/Br/Fn/Ln                | PASS   |
| Multimodal input capture & voice dictation      | `src/features/input-capture/*`                                                      | `tests/unit/input-controls.test.tsx`, `triage-workspace.test.tsx`          | Concurrent multi-file batches, duplicate/overflow revoke, Speech & webkitSpeech, bounded append, SSR snapshot              | `98.40%` Stmt, `100%` Fn            | PASS   |
| Client triage state & HTTP transport parsing    | `src/features/triage-workspace/*`                                                   | `tests/unit/triage-workspace.test.tsx`                                     | Scenario load, `locationHint`/attachment `isSyntheticDemo` reset, stale-abort guard, empty/HTML/503 HTTP parsing           | `99.22%` Stmt, `100%` Fn            | PASS   |
| Accessible action plan & export modal           | `src/features/action-plan/*`                                                        | `tests/unit/triage-workspace.test.tsx`, `tests/accessibility/wcag.spec.ts` | Epistemic filter, `EvidenceLedger` duplicate-key guard, Tab/Shift+Tab trap, Escape/key stability, JSON brief download      | `99.24%` Stmt, `100%` Fn            | PASS   |
| Gemini structured extraction adapter            | `src/infrastructure/gemini/*`                                                       | `tests/contract/gemini-adapter.test.ts`                                    | Valid JSON schema, multimodal parts, attachment-only prompt, 429 retry, 504/401/403/502 error mapping                      | `100%` Stmt/Br/Fn/Ln                | PASS   |
| OpenFDA, NWS & Open-Meteo verification          | `src/infrastructure/data-sources/*`                                                 | `tests/contract/external-verifiers.test.ts`                                | Dosage-unique FDA claimIds, Open-Meteo+NWS alerts, Zod schema rejection of malformed JSON, US NWS fallback, deduplication  | `99.15%` Stmt, `100%` Fn            | PASS   |
| HTTP `/api/triage` & `/api/health` routes       | `src/app/api/triage/route.ts`, `health/route.ts`                                    | `tests/integration/triage-api.test.ts`                                     | CORS `403` before `503`, same-host origin, `429` + `Retry-After`, `413`/`415`/`400`/`200` end-to-end                       | `100%` Stmt/Fn/Ln (`87.17–100%` Br) | PASS   |
| Browser E2E & WCAG 2.2 AA compliance            | `src/app/*`, `src/features/*`                                                       | `tests/e2e/triage-journey.spec.ts`, `tests/accessibility/wcag.spec.ts`     | Desktop + mobile Chromium intake-to-export, retry after 503, zero axe-core WCAG 2.2 AA violations                          | `8/8` Playwright specs passed       | PASS   |

---

## 24. Quantitative Testing Scorecard

| Testing Criterion                        | Target                         | Actual Result                                        | Verification Evidence                                                     | Status |
| ---------------------------------------- | ------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------- | ------ |
| Unit / Contract / Integration Pass Rate  | `100%` (`0` failed/skipped)    | **`56/56` passed (`100%`, `0` failed, `0` skipped)** | `npm run test:coverage` (`8` test files)                                  | PASS   |
| E2E & WCAG 2.2 AA Pass Rate              | `100%` (`0` failed/violations) | **`8/8` passed (`0` axe violations)**                | `npx playwright test` (`desktop-chromium`, `mobile-chromium`)             | PASS   |
| Statement Coverage                       | `100%` (enforced `>= 99%`)     | **`99.42%`** (`100%` on domain/API/shared core)      | `vitest run --coverage` (`vitest.config.mts`)                             | PASS   |
| Branch Coverage                          | `>= 94%` (ideal `100%`)        | **`95.09%`** (`100%` on `src/domain/policies/*`)     | `vitest run --coverage` (`vitest.config.mts`)                             | PASS   |
| Function Coverage                        | `100%` (enforced `>= 99%`)     | **`100.00%`**                                        | `vitest run --coverage` (`All files: 100%`)                               | PASS   |
| Line Coverage                            | `100%` (enforced `>= 99%`)     | **`99.40%`**                                         | `vitest run --coverage` (`vitest.config.mts`)                             | PASS   |
| Mutation Score (`src/domain/policies/*`) | `>= 85%` (ideal `99%+`)        | **`99.73%` (`373/374` killed, `0` uncovered)**       | `npm run test:mutation` (`stryker.config.mjs`)                            | PASS   |
| Production Build & Static Checks         | `0` errors across all gates    | `0` lint/TS/architecture/unused/dup/secret errors    | `npm run verify` (`prettier`, `eslint`, `tsc`, `build`, `security:check`) | PASS   |

---

## 25. Test Execution Instructions

```bash
# Run full deterministic verification gate (formatting, lint, typecheck, architecture, unused, duplication, complexity, Vitest coverage, security audit/secrets, Next.js build)
npm run verify

# Run unit, contract, and integration suites
npm run test              # Single run without coverage report
npm run test:coverage     # Full run with V8 coverage thresholds (99/94/99/99)

# Run targeted suites individually
npx vitest run tests/unit/safety-policies.test.ts
npx vitest run tests/integration/triage-api.test.ts
npx vitest run tests/contract/

# Run browser E2E and WCAG 2.2 AA accessibility suites
npm run test:e2e
npm run test:a11y
npx playwright test

# Run StrykerJS domain policy mutation testing
npm run test:mutation

# Run production build & static checks individually
npm run build
npm run lint
npm run typecheck
```

---

## 26. Verified Test Results

All checks below exited with code `0` on the final codebase:

- **`npm run test:coverage`**: `8` test files passed (`8`), `56` tests passed (`56`), `0` failed, `0` skipped, duration `53.47s` — **`99.42%` Statements | `95.09%` Branches | `100.00%` Functions | `99.40%` Lines** (`domain/policies`: `100%` across all 4 metrics).
- **`npx playwright test`**: `8` passed (`38.7s`) across `desktop-chromium` (`4/4`) and `mobile-chromium` Pixel 7 (`4/4`), `0` automated WCAG 2.2 AA violations.
- **`npm run test:mutation`**: `Final mutation score of 99.73 is greater than or equal to break threshold 85` (`373` killed, `0` timeout, `1` survived, `0` no coverage).
- **`npm run verify`**: Passed end-to-end (`format:check`, `lint`, `typecheck`, `check:architecture`, `check:unused`, `check:duplication`, `check:complexity`, `test:coverage`, `security:check`, `build`).

---

## 27. Remaining Limitations

1. **Opt-in live Gemini smoke suite**: `tests/contract/live-gemini.smoke.test.ts` is excluded from default runs (`vitest.config.mts`) because it requires a user-supplied `GEMINI_API_KEY` and `RUN_LIVE_GEMINI_SMOKE=true`; it was not executed in this offline audit environment.
2. **Manual screen-reader verification**: Automated `@axe-core/playwright` checks cover WCAG 2.2 AA programmatic rules cleanly (`0` violations), while physical screen-reader testing (NVDA, JAWS, VoiceOver) remains manual outside CI.
3. **Unreachable browser-DOM / server-bundle edge guards**: Defensive SSR/empty-DOM/fallback guards (`ActionConfirmDialog.tsx:34` empty focusable element guard when Close is always mounted, `VoiceInputControl.tsx:19` server-side `window === undefined` branch and lines `144-145` unreachable microphone catch paths in jsdom, `triage-api-client.ts:123` defensive non-JSON 200 status message, `use-triage-controller.ts:97`, and `nws-weather-verifier.ts:87` malformed forecast JSON catch) stay intentionally defensive in production code without coverage hacks or exclusions.
4. **Equivalent whitespace mutant (`1` of `374`)**: `clinical-hazard-rules.ts:107` (`water\s+on\s+road` multi-space variant after `on`) accounts for the sole surviving mutant (`99.73%` total mutation score), with zero functional test gaps.

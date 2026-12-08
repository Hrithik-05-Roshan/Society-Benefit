# Testing Strategy & Verification

## Automated Test Layers

1. **Unit & Behavioral Tests (`tests/unit/` — 9 test files)**:
   - `normalize-input.test.ts`: Production `testFixtureMode` lock, PII log scrubbing, error normalization, Unicode NFC + control stripping, prompt-injection detection, and magic-byte/schema limits.
   - `safety-policies.test.ts`: Red-flag pre-screening, drug-interaction & case-insensitive hazard rules, explicit-timestamp determinism (`nowIso`), 5 risk levels, 4 epistemic buckets, and unsafe directive blocking.
   - `domain-security-helpers.test.ts`: `safeLookup`, `isValidRequestId`, `safeHttpUrl`, `sanitizeCsvCell`, `BoundedCache`, `computePlanMetrics`, `groundExtractionOutputs`, and `buildTriageBriefCsv` / `buildTriageBriefJsonPayload`.
   - `characterization.test.ts`: Locks all 3 triage scenarios (`medical-polypharmacy`=`CRITICAL`, `weather-hazard`=`CRITICAL`, `civic-utility`=`HIGH`), `/api/health`, and 10x rule scale performance (`< 100 ms`).
   - `infrastructure-security.test.ts`: Sliding-window rate limiter eviction, DI factory cache & missing-key guards, and direct use-case pipeline tests.
   - `input-controls.test.tsx`, `triage-workspace.test.tsx`, `landing-and-shell.test.tsx`, `coverage-edges.test.tsx`: Attachment lifecycle, `SpeechRecognition` dictation, defensive HTTP parsing, abort race safety, `FeatureSwitcher` keyboard tabs & pause/play, `HeroSkyCanvas` WebGL/reduced-motion/`IntersectionObserver` lifecycle, `PlanAnalyticsChart` SVG/table toggle, sortable `EvidenceDataTable`, `WorkspaceShell` (`Ctrl/Cmd+K`, `#brand-btn` `Escape` restore, `inert` drawer trap, `/app/[[...view]]` resolution), and `NotFoundPage`.
   - `design-system-a11y.test.ts`: Single-owner CSS token validation, zero external font CDNs, programmatic `>= 4.5:1` luminance contrast across palette tokens, and direct `axe-core` JSDOM audits on Landing, WorkspaceShell, and 404.
2. **Contract Tests (`tests/contract/`)**: `gemini-adapter.test.ts`, `external-verifiers.test.ts`, and opt-in `live-gemini.smoke.test.ts`.
3. **API & Proxy Integration Tests (`tests/integration/`)**: `triage-api.test.ts` and `routes-and-proxy.test.ts` validating `/healthz`, `/api/health`, `/api/config`, `/api/triage` (including `.strict()` details, `X-Request-Id`, `403`, `413`, `415`, `429`), `/api/[...notfound]` (`404`), `src/proxy.ts` nonced CSP, and `public/_headers`.
4. **End-to-End & Accessibility (`tests/e2e/`, `tests/accessibility/`)**: Playwright Chromium desktop (`Desktop Chrome`) + mobile (`Pixel 7`) specs covering `/`, `/app`, `/app/evidence`, `/app/rules`, `/404`, multi-viewport zero overflow (`1440px` to `320px`), and `@axe-core/playwright` (`wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa`/`wcag22aa`).
5. **Mutation Testing (`stryker.config.mjs`)**: StrykerJS configured across `src/domain/policies/*.ts` (including `safety-grounding.ts`) with an `85%` break threshold.

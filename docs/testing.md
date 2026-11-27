# Testing Strategy & Verification

## Test Layers

1. **Unit Tests (`tests/unit/`)**:
   - `normalize-input.test.ts`: Env production safety guard, log PII/secret redaction, error normalization, Unicode normalization, prompt injection detection, magic-byte file signature checks across all 8 MIME types.
   - `safety-policies.test.ts`: Emergency red-flag pre-screening (911/988/Poison Control), clinical drug-interaction & hazard rules, all 5 risk levels, unsafe action blocking, and epistemic ledger construction.
   - `infrastructure-security.test.ts`: Sliding-window rate limiter, composition root missing-key error, direct pipeline execution.
   - `triage-workspace.test.tsx` & `input-controls.test.tsx`: React Testing Library behavioral tests covering scenario loading, attachments, mocked SpeechRecognition dictation, error recovery, cancellation, epistemic filters, and confirmation dialog export.
2. **Contract Tests (`tests/contract/`)**:
   - `gemini-adapter.test.ts`: Structured JSON schema validation, multimodal inline parts, bounded retry on 429, 401/403 non-retry mapping, timeout `AbortError`, and malformed/empty response handling.
   - `external-verifiers.test.ts`: OpenFDA label/boxed-warning parsing, Open-Meteo geocoding + NWS alerts aggregation, and graceful `UNAVAILABLE_FALLBACK` degradation.
   - `live-gemini.smoke.test.ts`: Opt-in live Gemini API smoke test (`RUN_LIVE_GEMINI_SMOKE=true`).
3. **Integration Tests (`tests/integration/triage-api.test.ts`)**:
   - Tests `/api/health` and `/api/triage` end-to-end including spoofed attachments (`400`), wrong `Content-Type` (`415`), malformed JSON (`400`), oversized payload (`413`), disallowed `Origin` (`403`), and rate limiting (`429`).
4. **End-to-End & Accessibility (`tests/e2e/`, `tests/accessibility/`)**:
   - Playwright across `desktop-chromium` and `mobile-chromium` (`Pixel 7`) verifying intake, triage plan rendering, error recovery via Retry, keyboard Escape handling, and `@axe-core/playwright` WCAG 2.2 AA compliance.
5. **Mutation Testing (`stryker.config.mjs`)**:
   - Runs StrykerJS against `src/domain/policies/*.ts` with an enforced 85% break threshold.

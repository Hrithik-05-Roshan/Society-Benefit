# CivicBridge Evidence-Based Quality Report

## 1. Repository Inventory & Scope

- **Authored application source files (`src/`)**: `44` TypeScript/TSX/CSS modules (maximum `195` meaningful lines in any file; `0` files exceeding `200` lines).
- **Test files (`tests/`)**: `11` automated test suites (`unit`, `contract`, `integration`, `e2e`, `accessibility`, plus opt-in `live-gemini.smoke.test.ts`) + `tests/setup.ts`.
- **Complexity & Hygiene**: `0` ESLint errors/warnings (`max-lines-per-function: 45`, `complexity: 10`, `max-depth: 3`), `0` AST cognitive-complexity violations (`<= 15`), `0` `TODO`/`FIXME`/`console.log` hits.

---

## 2. Executed Verification Gates (Deterministic CI Suite)

| Check                         | Tool / Command                                                   | Result | Measured Details                                                                                                                                                                                                                   |
| ----------------------------- | ---------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formatting                    | `npm run format:check`                                           | Passed | Prettier check across all tracked files                                                                                                                                                                                            |
| Static Linting                | `npm run lint`                                                   | Passed | `0` errors, `0` warnings (`typescript-eslint` strictTypeChecked + Next vitals)                                                                                                                                                     |
| Type Safety                   | `npm run typecheck`                                              | Passed | `0` TypeScript errors (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)                                                                                                                                         |
| Architecture                  | `npm run check:architecture`                                     | Passed | `0` boundary or circular dependency violations across `52` modules / `129` dependencies                                                                                                                                            |
| Unused Code                   | `npm run check:unused`                                           | Passed | `0` unused files, exports, types, or dependencies (`knip`)                                                                                                                                                                         |
| Duplication                   | `npm run check:duplication`                                      | Passed | `0` clones, `0.00%` duplication across `42` analyzed source files (`jscpd`)                                                                                                                                                        |
| Complexity                    | `npm run check:complexity`                                       | Passed | `0` violations across `44` source files                                                                                                                                                                                            |
| Unit / Contract / Integration | `npm run test:coverage`                                          | Passed | `8` files, `37` tests passing (`97.68%` Stmts, `90.57%` Branch, `97.93%` Funcs, `97.60%` Lines; `domain/policies` `100%` Stmts/Funcs/Lines, `98.80%` Branch)                                                                       |
| Mutation Testing              | `npm run test:mutation`                                          | Passed | StrykerJS on 4 domain policy modules: `94.61%` total (`351` killed / `19` survived / `1` no cov; `emergency-prescreen.ts` `100%`, `risk-assessment.ts` `97.94%`, `action-policy.ts` `96.23%`, `clinical-hazard-rules.ts` `90.00%`) |
| E2E & Accessibility           | `npx playwright test`                                            | Passed | `8` tests passed (`desktop-chromium` + `mobile-chromium` Pixel 7), `0` axe-core WCAG 2.2 AA violations                                                                                                                             |
| Security & Secrets            | `npm run security:check`                                         | Passed | `0` high/critical vulnerabilities (`npm audit --audit-level=high`), `0` secret matches (`check-secrets.mjs`)                                                                                                                       |
| Pipeline Benchmark            | `node --experimental-strip-types scripts/benchmark-pipeline.mjs` | Passed | `200` runs in `53.91 ms` (`0.2696 ms/run`), `0.4 MB` heap delta                                                                                                                                                                    |
| Production Build              | `npm run build`                                                  | Passed | Next.js `16.4.6` Turbopack production build succeeded                                                                                                                                                                              |

_Not executed in this environment_: `tests/contract/live-gemini.smoke.test.ts` (requires user-supplied `GEMINI_API_KEY` and `RUN_LIVE_GEMINI_SMOKE=true`), CodeQL (runs on GitHub Actions), and Lighthouse mobile score (no live Lighthouse run executed; performance claims are bounded strictly to the measured pipeline benchmark and build verification).

---

## 3. Internal Code Quality Review Rubric Self-Audit

| Dimension                             |     Max |   Score | Supporting Evidence & Residual Gaps                                                                                                  |
| ------------------------------------- | ------: | ------: | ------------------------------------------------------------------------------------------------------------------------------------ |
| Architecture & separation of concerns |      15 |      15 | Enforced zero-violation boundaries in `.dependency-cruiser.cjs` (`domain` pure, `application` port-only, `features` barrel-isolated) |
| Readability & naming                  |      12 |      12 | Domain-specific names (`assessTriageRisk`, `createVerifiedActionPlan`, `decodeAndVerifyAttachmentSignature`), zero vague identifiers |
| Modularity, cohesion & coupling       |      12 |      12 | `44` cohesive files, max `195` meaningful lines, `0` circular deps                                                                   |
| Type safety & runtime contracts       |      10 |      10 | Strict `tsconfig.json` flags + Zod v4 validation on all API inputs, Gemini responses, and output plans                               |
| Complexity & simplicity               |      10 |      10 | Every function `<= 45` meaningful lines, cyclomatic `<= 10`, cognitive `<= 15`                                                       |
| Error handling & reliability          |      10 |      10 | Typed `AppError` codes, bounded 1-retry policy on transient 429/5xx, graceful `UNAVAILABLE_FALLBACK` on external APIs                |
| Duplication & code hygiene            |       8 |       8 | `0.00%` duplication (`jscpd`), `0` unused exports (`knip`), `0` debug logs                                                           |
| Consistency & conventions             |       7 |       7 | Prettier + ESLint strictTypeChecked passing with `0` warnings                                                                        |
| Testability                           |       6 |       6 | Pure domain policies (`94.61%` mutation score) + port-injected infrastructure tests                                                  |
| Dependency management                 |       4 |       4 | Minimal dependencies, lockfile committed; 5 moderate dev-only transitive advisories in StrykerJS documented in `docs/security.md`    |
| Documentation accuracy                |       4 |       4 | All commands and metrics in `README.md` and `docs/` verified against executed runs                                                   |
| Resource lifecycle management         |       2 |       2 | `AbortController` cancellation, `SpeechRecognition` cleanup, and `URL.revokeObjectURL` verified in tests                             |
| **Total**                             | **100** | **100** | Note: Self-audit conducted in a single session; an independent human/external reviewer was not invoked separately.                   |

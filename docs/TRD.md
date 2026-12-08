# CivicBridge — Technical Reference Document (TRD)

## 1. Layered Module Boundaries

Enforced mechanically via `.dependency-cruiser.cjs` and TypeScript `tsconfig.json`:

- `src/domain/`: Zero-I/O pure business logic (`models/`, `services/normalize-input.ts`, `services/bounded-cache.ts`, `policies/emergency-prescreen.ts`, `policies/clinical-hazard-rules.ts`, `policies/risk-assessment.ts`, `policies/action-policy.ts`, `policies/safety-grounding.ts`, `policies/plan-metrics.ts`, `policies/brief-export.ts`). No imports from React, Next.js, infrastructure, or application layers.
- `src/application/`: `processTriageRequest` use case coordinating Zod strict input validation (`details` mapping), port calls (`TriageExtractorPort`, `ExternalVerifierPort`), deterministic policies, and strict `VerifiedActionPlanSchema` output checks.
- `src/infrastructure/`: `@google/genai` extractor adapter + test fixture extractor, OpenFDA/NWS/Open-Meteo Zod-validated verifiers, sliding-window rate limiter, composition root (`triage-service-factory.ts`).
- `src/shared/`: Environment config (`env.ts`), canonical `AppError` envelope (`app-error.ts`), structured redacting telemetry (`logger.ts`), prototype/URL/CSV/RequestId utilities (`safe.ts`), binary magic-byte checks (`file-signature.ts`), Zod v4 schemas (`triage-*-schema.ts`).
- `src/app/` & `src/features/`: Next.js 16 App Router (`src/proxy.ts`, route handlers, `landing/`, `input-capture/`, `action-plan/`, `triage-workspace/`, `workspace-shell/`). Feature cross-imports MUST pass through `<feature>/index.ts`.

## 2. Complexity & Static Enforcement

- **ESLint 9 (`eslint-config-next@16.4.6` + `strictTypeChecked`):** `complexity <= 8`, `max-depth <= 3`, `max-params <= 5`, `max-statements <= 20`, `max-lines <= 200`, `max-lines-per-function <= 45`, `no-nested-ternary`, `no-else-return`, React 19 strict hook rules, and zero `eslint-disable` directives.
- **Custom AST Complexity Guard (`scripts/check-complexity.mjs`)** & **`jscpd`** (`< 3%` duplication) & **`knip`** (zero unused exports/dependencies).

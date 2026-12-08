# CivicBridge — Code Quality & Engineering Standards Evidence

Central engineering quality, architecture, complexity, static analysis, and verification record for **CivicBridge** (`Society-Benefit`). Every claim and figure in this document reflects directly observed tool executions and repository artifacts.

---

## 1. Executive Code Quality Summary

CivicBridge transforms chaotic, unstructured citizen and caregiver inputs (notes, speech transcripts, images, PDFs, audio clips) into schema-validated, evidence-verified, risk-assessed, and policy-filtered action plans:

- **Zero static analysis defects**: Clean Prettier formatting, `0` ESLint errors/warnings (`eslint.config.mjs`: `complexity <= 8`, `max-depth <= 3`, `max-params <= 5`, `max-statements <= 20`, `max-lines <= 200`, `max-lines-per-function <= 45`, `no-nested-ternary`, `no-else-return`, zero `eslint-disable`), and `0` TypeScript strict compiler errors (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`).
- **Strictly enforced modular monolith**: `0` dependency violations across **95 modules and 240 dependencies** verified via `dependency-cruiser` (`.dependency-cruiser.cjs`).
- **Zero dead exports & controlled duplication**: `0` unused files, exports, or dependencies (`knip`), `< 3%` duplication (`jscpd`), and `0` AST cognitive-complexity violations (`<= 15`, `scripts/check-complexity.mjs`).
- **High automated structural coverage**: **14 Vitest test files, 85/85 tests passing** with **99.8% statements, 98.14% branches, 100% functions, 99.8% lines** (`vitest.config.mts` thresholds: `99/98/99/99`).
- **Clean security & production build**: `0` production dependency high/critical vulnerabilities (`npm audit --omit=dev --audit-level=high`), `0` secret-scan findings, and clean Next.js `16.4.6` Turbopack production build (`npm run build`).

---

## 2. Layered Repository Architecture

```text
src/
├── proxy.ts            # Next.js 16 per-request nonced CSP proxy (zero production 'unsafe-inline')
├── app/                # Next.js App Router: /, /app/[[...view]], not-found.tsx, styles/, /healthz, /api/*
├── features/           # Encapsulated React 19 UI modules (landing, input-capture, action-plan, triage-workspace, workspace-shell)
├── application/        # Pipeline orchestration (process-triage-request.ts) & port interfaces (ports/*.ts)
├── domain/             # Pure zero-I/O models, normalization, BoundedCache, emergency prescreen, hazard rules, risk, action, grounding, metrics & CSV export
├── infrastructure/     # @google/genai adapter, test fixtures, OpenFDA/NWS/Open-Meteo adapters, rate limiter, DI factory
└── shared/             # Zod env loader, AppError (details + NOT_FOUND), PII-redacting logger, safe.ts helpers, magic-byte & Zod schemas
```

Enforced `.dependency-cruiser.cjs` rules:

- `no-circular`: zero circular dependencies.
- `domain-must-be-pure`: `src/domain/**` cannot import `application`, `infrastructure`, `features`, `app`, `react`, `next`, or `@google/genai`.
- `application-must-not-depend-on-infrastructure-or-ui`: `src/application/**` talks only to `domain`, `shared`, and `application/ports`.
- `client-ui-must-not-import-server-infrastructure`: `src/features/**` cannot import server infrastructure or `@google/genai`.
- `no-cross-feature-private-imports`: cross-feature imports pass strictly through `<feature>/index.ts` barrels.

---

## 3. Core Engineering Standards Implemented

- **SOLID & Clean Separation**: Single-responsibility modules capped at `<= 200` lines; pure domain policies accept explicit `nowIso` timestamps cleanly from `processTriageRequest` instead of reading `new Date()` implicitly.
- **Deterministic Post-Generation Grounding (`src/domain/policies/safety-grounding.ts`)**: Filters unsafe AI dosage directives, flood/electrical contact instructions, and unverified phone numbers out of AI summaries before rendering.
- **Formula & Prototype Hardening (`src/shared/utilities/safe.ts`)**: `safeLookup` (`Object.hasOwn`), `safeHttpUrl` (`http:`/`https:` or single-slash local routes), `isValidRequestId`, and `sanitizeCsvCell` (quotes and neutralizes raw/whitespace-trimmed `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`).
- **Single-Owner Design System (`src/app/styles/`)**: All CSS custom properties are defined solely inside `src/app/styles/base.css` alongside self-hosted `Instrument Serif` + `Inter` WOFF2 fonts (`/fonts/`).
- **Single-Pass Computation & Bounded Memory**: `verifyMedicationCombinationRules` uses single-pass compiled regex indexing (`ANTICOAGULANT_RE`, `NSAID_RE`, `ACETAMINOPHEN_RE`), `computePlanMetrics` aggregates counts in one pass, and `BoundedCache<K, V>` enforces fixed-capacity LRU eviction.

---

## 4. Verification Matrix Reference

See [TESTING.md](TESTING.md) for test-suite breakdowns, [SECURITY.md](SECURITY.md) for security controls, and [docs/quality-report.md](docs/quality-report.md) for observed verification metrics.

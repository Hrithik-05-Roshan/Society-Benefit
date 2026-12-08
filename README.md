# CivicBridge

**Unstructured-to-Verified Societal Triage Bridge for Medical, Weather/Hazard, and Civic Emergencies**

CivicBridge transforms chaotic, real-world caregiver notes, Web Speech voice transcripts, medication bottle photos, utility shutoff PDFs, and weather alerts into structured, evidence-verified, risk-assessed, and policy-filtered action plans powered by Next.js 16, React 19, TypeScript, Zod v4, and the official Google Gen AI SDK (`@google/genai`).

---

## 1. Problem Statement & Core Architecture

In urgent situations—medication overlaps with cardiac symptoms, flash flooding near downed power lines, or a utility shutoff notice affecting a medical-baseline household—users carry fragmented, unstructured information across text, audio, and scanned documents.

CivicBridge pairs bounded multimodal extraction (`TriageExtractorPort`) with a zero-I/O deterministic policy kernel (`src/domain/`) and live public verification sources (**OpenFDA Drug Labeling API**, **US National Weather Service Alerts**, and **Open-Meteo Geocoding/Forecast**).

### Layered Hexagonal / Modular Architecture

Dependency boundaries are mechanically enforced by `dependency-cruiser` (`.dependency-cruiser.cjs`):

- **`src/domain/`**: Zero-I/O pure TypeScript models, NFKC normalization & prompt-injection detection (`normalize-input.ts`), bounded LRU cache (`bounded-cache.ts`), deterministic red-flag pre-screen (`emergency-prescreen.ts`), clinical & hazard rules (`clinical-hazard-rules.ts`), conservative 5-tier risk assessment (`risk-assessment.ts`), action policy gating (`action-policy.ts`), post-generation narrative grounding (`safety-grounding.ts`), plan metrics (`plan-metrics.ts`), and formula-safe CSV/JSON brief formatting (`brief-export.ts`). Zero imports from React, Next.js, or infrastructure SDKs.
- **`src/application/`**: Orchestrates `processTriageRequest` across ports (`TriageExtractorPort`, `ExternalVerifierPort`), injects explicit `nowIso` timestamps, validates strict input (`TriageRequestSchema.strict()` with field-level `details`), and validates output (`VerifiedActionPlanSchema`).
- **`src/infrastructure/`**: `@google/genai` adapter (`gemini-triage-extractor.ts`), non-production fixture extractor (`test-fixture-extractor.ts`), OpenFDA/NWS/Open-Meteo HTTP/Zod verifiers, sliding-window rate limiter (`rate-limiter.ts`), and composition root (`triage-service-factory.ts`).
- **`src/shared/`**: Validated env loader (`env.ts`), canonical `AppError` envelope with optional validation `details` & `NOT_FOUND` (`app-error.ts`), PII/secret-redacting JSON logger (`logger.ts`), prototype-safe lookup / URL / request-ID / CSV formula sanitization (`safe.ts`), binary magic-byte checks (`file-signature.ts`), and shared constants (`constants.ts`).
- **`src/app/` & `src/features/`**:
  - **Editorial Landing (`/`)**: Hero with `prefers-reduced-motion`-aware WebGL sky/ridge `<canvas>` (`HeroSkyCanvas`), WAI-ARIA `role="tablist"` feature switcher (`FeatureSwitcher`) with keyboard arrows/`Home`/`End` and `Pause`/`Resume`, pipeline summary card (`HeroPreviewCard`), and Privacy & AI Disclosure footer.
  - **Multi-View Sticky Command Workspace (`/app`, `/app/evidence`, `/app/rules`, `/app/methodology`)**: Persistent context (`WorkspaceProvider`), sticky `260px` sidebar with quick-settings popover (`Escape` focus restore), `Ctrl/Cmd+K` debounced live filter, mobile `inert` drawer with focus trap/restoration, `.kpi-grid` summary (`PlanKpiStrip`), toggleable SVG/data-table analytics chart (`PlanAnalyticsChart`), sortable `EvidenceDataTable`, confirmation-gated JSON/CSV export (`ActionConfirmDialog`), and branded `404` route (`not-found.tsx`).

---

## 2. Public API & Security Controls

Full REST contract documented in [docs/openapi.yaml](docs/openapi.yaml):

| Endpoint      | Method | Purpose                                          | Cache & Trace Headers                     |
| ------------- | ------ | ------------------------------------------------ | ----------------------------------------- |
| `/healthz`    | `GET`  | Process health & verification readiness          | `Cache-Control: no-store`                 |
| `/api/health` | `GET`  | Legacy health endpoint exposing configured model | `Cache-Control: no-store`                 |
| `/api/config` | `GET`  | Non-secret runtime limits & verification flags   | `Cache-Control: no-store`                 |
| `/api/triage` | `POST` | Strict JSON 6-stage triage pipeline              | `X-Request-Id`, `Cache-Control: no-store` |
| `/api/*`      | Any    | Canonical `404` `ErrorEnvelope` (`NOT_FOUND`)    | `X-Request-Id`, `Cache-Control: no-store` |

- **Nonced Content Security Policy (`src/proxy.ts`)**: Per-request cryptographic nonce (`script-src 'self' 'nonce-...' 'strict-dynamic'`, `style-src 'self' 'nonce-...'` in production with **zero `'unsafe-inline'`**), `object-src 'none'`, `frame-ancestors 'none'`, and conditional `upgrade-insecure-requests` on HTTPS origins.
- **OWASP & Asset Headers (`next.config.ts`, `public/_headers`)**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, and immutable `1y` caching on self-hosted `/fonts/*` (`Instrument Serif` + variable `Inter`, SIL OFL 1.1).
- **Abuse & Secret Hygiene**: Sliding-window rate limiting (`429` + `Retry-After`), stream-bounded body reads (`18 MB`), magic-byte upload inspection, strict `Origin` checks, PII log scrubbing, and server-only `GEMINI_API_KEY`.

---

## 3. Verification & Observed Tooling Evidence

See detailed dossiers in [CODE_QUALITY.md](CODE_QUALITY.md), [TESTING.md](TESTING.md), [SECURITY.md](SECURITY.md), and `docs/`:

- **Static Quality (`npm run check` / `knip` / `tsc`)**: ESLint 9 strict type-checked + complexity caps (`complexity <= 8`, `max-depth <= 3`, `max-params <= 5`, `max-statements <= 20`, `max-lines <= 200`, `max-lines-per-function <= 45`, zero `eslint-disable`), TypeScript 5.9 (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`), `dependency-cruiser` (`0` violations across `95` modules / `240` dependencies), `knip` (`0` unused exports/files), `jscpd` (`< 3%`), `scripts/check-complexity.mjs`, and `scripts/check-secrets.mjs`.
- **Vitest Coverage Gate (`npm run test:coverage`)**: Observed **14 test files, 85/85 tests passing** with **99.8% statements, 98.14% branches, 100% functions, 99.8% lines** against enforced `99/98/99/99` thresholds (`vitest.config.mts`).
- **Accessibility & UI Design System**: Direct `axe-core` JSDOM audits pass (`0` violations) across Landing, WorkspaceShell, and NotFound, plus programmatic WCAG `>= 4.5:1` token contrast verification and single-owner CSS token validation (`tests/unit/design-system-a11y.test.ts`). Playwright `@axe-core/playwright` (`wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa`/`wcag22aa`) passed with `0` violations across `/`, `/app`, results, confirmation dialog, and `404` on both desktop and mobile viewports (note: after a subsequent mobile drawer route-reset fix in `WorkspaceShell.tsx`, live Playwright re-execution was skipped per user request).
- **Production Build, Dependency Audit & Pipeline Benchmark**: `npm audit --omit=dev --audit-level=high` (`0` vulnerabilities), `npm run build` (Next.js 16.4.6 Turbopack clean build), and `npm run perf:benchmark` (`200` domain runs in `55.82 ms`, `0.2791 ms/run`, `0.13 MB` heap delta).

---

## 4. Development, Container & Verification Commands

```bash
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev                  # Start Next.js development server
npm run build                # Build optimized production bundle
npm run check                # Prettier, ESLint, tsc, depcruise, jscpd, complexity, coverage
npm run check:unused         # Knip unused files/exports/deps check
npm run verify               # Full deterministic gate + security checks + build
npx playwright test          # Desktop + Pixel 7 mobile Playwright E2E and WCAG 2.2 AA scans
npm run test:mutation        # StrykerJS mutation testing (src/domain/policies/*.ts)
```

Multi-stage non-root container support is configured in [Dockerfile](Dockerfile) (`USER node`, `PORT 8080`, `HEALTHCHECK` against `/healthz`) alongside automated CI & Dependabot workflows in [.github/workflows/ci.yml](.github/workflows/ci.yml) and [.github/dependabot.yml](.github/dependabot.yml).

---

## 5. Additional Documentation Index

- **Architecture & Flows**: [docs/architecture.md](docs/architecture.md), [docs/TRD.md](docs/TRD.md), [docs/PROCESS_FLOW.md](docs/PROCESS_FLOW.md), [docs/PRD.md](docs/PRD.md), [docs/MVP.md](docs/MVP.md)
- **API & Traceability**: [docs/openapi.yaml](docs/openapi.yaml), [docs/requirements-traceability.md](docs/requirements-traceability.md)
- **Engineering Quality & Testing**: [CODE_QUALITY.md](CODE_QUALITY.md), [TESTING.md](TESTING.md), [docs/testing.md](docs/testing.md), [docs/quality-report.md](docs/quality-report.md), [docs/performance.md](docs/performance.md)
- **Security, Accessibility & Maintenance**: [SECURITY.md](SECURITY.md), [docs/security.md](docs/security.md), [docs/accessibility.md](docs/accessibility.md), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), [docs/AGENT.md](docs/AGENT.md)

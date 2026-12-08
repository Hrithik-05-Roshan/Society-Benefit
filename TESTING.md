# CivicBridge — Testing & QA Verification Report

Central testing architecture, observed V8 coverage metrics, edge-case coverage, and execution guide for **CivicBridge** (`Society-Benefit`).

---

## 1. Executive Testing Summary

CivicBridge validates high-stakes medical, hazard, and civic triage across unit, contract, API/proxy integration, accessibility, domain mutation, and Playwright end-to-end layers:

- **Vitest Unit, Contract & Integration (`npm run test:coverage`)**: **14 test files, 85/85 tests passing** (`0` failed, `0` skipped).
- **Verified V8 Coverage (`vitest.config.mts` enforced thresholds: `99/98/99/99`)**:
  - **Statements**: **`99.8%`**
  - **Branches**: **`98.14%`**
  - **Functions**: **`100%`**
  - **Lines**: **`99.8%`**
- **WCAG 2.2 AA & CSS Contrast**:
  - `tests/unit/design-system-a11y.test.ts` passes direct JSDOM `axe-core` audits (`0` violations across Landing, WorkspaceShell, and NotFound), verifies `>= 4.5:1` WCAG contrast across all palette token pairings, and enforces single-owner CSS tokens with zero external font CDNs.
  - Playwright `@axe-core/playwright` (`wcag2a`/`wcag2aa`/`wcag21a`/`wcag21aa`/`wcag22aa`) passed with `0` violations on both `desktop-chromium` and `mobile-chromium` (`Pixel 7`) across `/`, `/app`, results, confirmation dialog, and `404` prior to a final mobile drawer route-reset tweak in `WorkspaceShell.tsx` (Playwright re-run paused per user request).
- **Pipeline Benchmark (`npm run perf:benchmark`)**: `200` iterations completed in `55.82 ms` (`0.2791 ms/run`, `0.13 MB` heap delta).

---

## 2. Complete Test Suite Inventory

```text
tests/
├── setup.ts                              # Testing Library cleanup & jest-dom matchers
├── unit/
│   ├── normalize-input.test.ts           # Env guards, PII log redaction, Unicode/injection, base64/magic-byte validation
│   ├── safety-policies.test.ts           # Red flags, drug/hazard/utility rules, 5 risk tiers, epistemic ledger, action policy
│   ├── domain-security-helpers.test.ts   # safeLookup, safeHttpUrl, sanitizeCsvCell, BoundedCache, plan-metrics, safety-grounding, brief-export
│   ├── characterization.test.ts          # Baseline locks for /api/health, all 3 scenarios, and 10x rule scale performance
│   ├── infrastructure-security.test.ts   # Sliding-window rate limiter eviction, DI composition root, missing-key guards
│   ├── input-controls.test.tsx           # AttachmentDropzone, VoiceInputControl, EvidenceLedger controls
│   ├── triage-workspace.test.tsx         # Workspace controller flows, abort guards, clarification retry, confirmation modal trap
│   ├── landing-and-shell.test.tsx        # HeroSkyCanvas, FeatureSwitcher tabs/pause, PlanAnalyticsChart SVG/table, EvidenceDataTable, Ctrl+K, Escape popovers, drawer trap, /app views, 404
│   ├── coverage-edges.test.tsx           # Edge transitions, empty drawer Tab guard, 3-cycle sorting, reduced-motion GL cleanup, HTTP status fallbacks
│   └── design-system-a11y.test.ts        # Single-owner CSS tokens, self-hosted fonts, WCAG contrast math, direct axe-core JSDOM scans
├── contract/
│   ├── external-verifiers.test.ts        # OpenFDA, Open-Meteo, NWS alerts + fallbacks
│   ├── gemini-adapter.test.ts            # @google/genai schema validation, retries, and error mapping
│   └── live-gemini.smoke.test.ts         # Opt-in live Gemini API verification
├── integration/
│   ├── triage-api.test.ts                # /api/health & /api/triage full HTTP security & error envelope pipeline
│   └── routes-and-proxy.test.ts          # /healthz, /api/config, /api/[...notfound] 404, X-Request-Id, .strict() details, src/proxy.ts CSP, public/_headers
├── e2e/
│   └── triage-journey.spec.ts            # Desktop & mobile Chromium journeys, / -> /app, views, Retry recovery, 1440-320px overflow checks, 404
└── accessibility/
    └── wcag.spec.ts                      # Multi-route @axe-core/playwright WCAG 2.2 AA scans
```

---

## 3. Running Verification Commands

```bash
npm run test                 # Run all Vitest unit, contract & integration tests
npm run test:coverage        # Run Vitest with V8 99/98/99/99 threshold enforcement
npm run test:e2e             # Run Playwright E2E specs
npm run test:a11y            # Run Playwright + axe-core WCAG 2.2 AA specs
npm run test:mutation        # Run StrykerJS mutation suite against src/domain/policies/*.ts
npm run verify               # Full Prettier, ESLint, tsc, depcruise, knip, jscpd, complexity, coverage, security & Next build gate
```

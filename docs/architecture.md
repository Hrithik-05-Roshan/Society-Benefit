# Architecture Documentation

## Design Philosophy

CivicBridge uses a **hexagonal / layered modular monolith** with strict inward dependency direction enforced mechanically by `dependency-cruiser` (`.dependency-cruiser.cjs`):

- **`src/domain/`**: Zero-I/O pure TypeScript models (`models/`), Unicode NFC + prompt-injection normalization (`services/normalize-input.ts`), LRU bounded cache (`services/bounded-cache.ts`), emergency red-flag pre-screening (`policies/emergency-prescreen.ts`), single-pass clinical/hazard verification rules (`policies/clinical-hazard-rules.ts`), conservative 5-tier risk assessment (`policies/risk-assessment.ts`), action gating (`policies/action-policy.ts`), post-generation AI narrative grounding (`policies/safety-grounding.ts`), single-pass plan metrics (`policies/plan-metrics.ts`), and JSON/formula-safe CSV brief formatting (`policies/brief-export.ts`). Contains **zero** imports from React, Next.js, browser APIs, `fetch`, `fs`, or `@google/genai`.
- **`src/application/`**: Orchestrates `processTriageRequest` against narrow port interfaces (`TriageExtractorPort`, `ExternalVerifierPort`), injects explicit `nowIso` timestamps cleanly at the boundary, and validates strict input (`TriageRequestSchema.strict()` with field-level `details`) and output contracts (`VerifiedActionPlanSchema`).
- **`src/infrastructure/`**: Implements ports for `@google/genai` (`GeminiTriageExtractor`), non-production test fixture extraction (`TestFixtureTriageExtractor`), Zod-validated public APIs (`http-json.ts`, `openfda-medication-verifier.ts`, `nws-weather-verifier.ts`, `weather-schemas.ts`), sliding-window rate limiting (`rate-limiter.ts`), and the composition root (`triage-service-factory.ts`).
- **`src/shared/`**: Environment configuration (`env.ts`), canonical error envelope (`app-error.ts`), PII/key-redacting structured JSON logger (`logger.ts`), prototype/URL/request-ID/CSV sanitization helpers (`safe.ts`), binary magic-byte checks (`file-signature.ts`), centralized validation limits (`constants.ts`), and Zod schemas (`triage-*-schema.ts`).
- **`src/app/` & `src/features/`**: Next.js 16 App Router (`src/proxy.ts`, route handlers `/healthz`, `/api/health`, `/api/config`, `/api/triage`, `/api/[...notfound]`, editorial `/` landing route, `/app/[[...view]]` shared workspace shell, `not-found.tsx`) and feature-encapsulated React 19 UI modules (`landing`, `input-capture`, `action-plan`, `triage-workspace`, `workspace-shell`) exposing public surfaces exclusively through `index.ts` barrels.

## Data & Security Request Flow

```mermaid
sequenceDiagram
  participant User
  participant Proxy as src/proxy.ts (CSP Nonce)
  participant UI as /app WorkspaceShell
  participant API as POST /api/triage
  participant UC as processTriageRequest
  participant Gem as GeminiTriageExtractor
  participant Ver as Rules + OpenFDA/NWS/Open-Meteo

  User->>Proxy: GET /app (or /)
  Proxy-->>User: Fresh cryptographic nonce CSP + self-hosted fonts
  User->>UI: Enter text / voice / attachments
  UI->>UI: Local red-flag pre-screen & magic-byte preview
  UI->>API: Validated strict JSON + optional X-Request-Id
  API->>API: Origin, Content-Type, Streaming Size, RequestId & Rate-Limit checks
  API->>UC: Invoke use case (nowIso injected)
  UC->>UC: TriageRequestSchema.strict() + Magic-byte check + NFKC normalize
  UC->>Gem: Multimodal structured extraction (untrusted data boundary)
  Gem-->>UC: Zod-validated GeminiExtraction
  UC->>Ver: Concurrent rule + public API verification
  Ver-->>UC: EvidenceRecord[] with freshness & conflicts
  UC->>UC: Risk assessment + safety-grounding + action policy
  UC-->>API: VerifiedActionPlan
  API-->>UI: 200 OK JSON + X-Request-Id + Cache-Control: no-store
```

See [PROCESS_FLOW.md](PROCESS_FLOW.md), [TRD.md](TRD.md), and [openapi.yaml](openapi.yaml) for endpoint and state schemas.

## Architectural Trade-Offs

1. **Privacy-by-default ephemeral execution**: Uploaded documents and triage outputs stay in memory without default server persistence to minimize sensitive health/legal PII exposure; brief export happens client-side (`JSON` & formula-safe `CSV`) after explicit human review.
2. **Process-local rate limiting**: `SlidingWindowRateLimiter` protects single-node or container instances with bounded key eviction (`2,000` buckets) without Redis overhead; multi-replica production deployments should front `/api/triage` with a shared gateway limit.
3. **Production fixture lockdown**: `APP_TEST_FIXTURE_MODE` is programmatically disabled when `NODE_ENV === 'production'` in `src/shared/configuration/env.ts`, ensuring live deployments cannot return fixture responses.

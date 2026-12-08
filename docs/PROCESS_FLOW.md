# CivicBridge — End-to-End Request & Data Flow

```mermaid
sequenceDiagram
  autonumber
  actor U as Caregiver / User
  participant UI as /app Workspace Shell
  participant P as src/proxy.ts (CSP Nonce)
  participant API as POST /api/triage
  participant UC as processTriageRequest
  participant GEM as Gemini Extractor / Fixture
  participant EXT as OpenFDA · NWS · Rules
  participant POL as Domain Safety Policies

  U->>UI: Enter text, voice, location & attachments
  UI->>UI: Local red-flag pre-screen & magic-byte preview
  U->>API: POST /api/triage (strict JSON)
  Note over P,API: Validates Origin, Content-Type, Content-Length, Rate Limit, X-Request-Id
  API->>UC: Invoke pipeline with X-Request-Id
  UC->>UC: TriageRequestSchema.safeParse().strict() + NFKC normalize
  UC->>GEM: Extract entities & claimsToVerify (timeout-bounded)
  par Parallel Verification
    UC->>POL: verifyMedicationCombinationRules & verifyHazardAndCivicRules
    UC->>EXT: OpenFDA Drug Labels + Open-Meteo + NWS Alerts
  end
  UC->>POL: assessTriageRisk + safety-grounding + createVerifiedActionPlan
  UC-->>API: VerifiedActionPlanSchema validated JSON
  API-->>UI: 200 OK (X-Request-Id, Cache-Control: no-store)
  UI->>U: Render KPI strip, SVG/Table chart, Action Checklist & Evidence Ledger
  U->>API: Optional Confirm & Export JSON / Formula-Safe CSV
```

# CivicBridge — MVP Scope & Architecture Boundaries

## Included in MVP

1. **Landing Showcase (`/`):** Editorial daytime hero with `prefers-reduced-motion`-respecting WebGL sky backdrop, verified safeguards switcher (`role="tablist"`), and Privacy & AI Disclosure.
2. **Triage Command (`/app`):** Multi-modal form (text, voice dictation, concurrent magic-byte-verified attachments, 3 synthetic emergency scenarios), deterministic safety pre-screen alert, structured 6-stage pipeline execution, KPI cards (`PlanKpiStrip`), toggleable SVG/data-table distribution chart (`PlanAnalyticsChart`), epistemic 4-bucket tabs, clarification re-verification, and confirmation-gated JSON/CSV brief download.
3. **Multi-View Navigation (`/app/evidence`, `/app/rules`, `/app/methodology`):** Shared React context preserves active intake & plan across sortable Evidence Ledger, Deterministic Safety Rules catalog, and public REST contract overview.
4. **Hardened API & Health:** `GET /healthz`, `GET /api/health`, `GET /api/config`, `POST /api/triage`, canonical `404` JSON fallback (`/api/[...notfound]`), `X-Request-Id` validation, and sliding-window rate limiting.

## Explicitly Excluded (Non-Goals)

- Persistent server-side PHI/PII database storage (privacy-by-default ephemeral request processing).
- Autonomous EMS dispatch, telehealth prescribing, or unconfirmed automated external actions.
- External font CDNs or ungrounded LLM prose execution.

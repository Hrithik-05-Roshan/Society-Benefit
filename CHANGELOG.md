# Changelog

All notable engineering milestones and hardening updates for **CivicBridge** (`Society-Benefit`).

## [Unreleased] — Architecture, Design System, Security & Testing Transformation

### Added

- **Editorial Landing Showcase (`/`)**: Added `HeroSkyCanvas` (procedural WebGL backdrop with `prefers-reduced-motion` and `IntersectionObserver` pause), `HeroPreviewCard`, keyboard-operable WAI-ARIA `role="tablist"` `FeatureSwitcher` with auto-rotation pause/resume, and self-hosted `Instrument Serif` + `Inter` WOFF2 fonts (`public/fonts/`).
- **Sticky-Sidebar Command Workspace (`/app`, `/app/evidence`, `/app/rules`, `/app/methodology`)**: Added shared `WorkspaceProvider`, `SidebarNav`, `BrandQuickSettings` (`Escape` focus restore), `Ctrl/Cmd+K` debounced live filter, mobile `inert` drawer with focus trapping (`WorkspaceMobileBar`), sticky `WorkspaceInspector`, `PlanKpiStrip`, toggleable pure SVG/table `PlanAnalyticsChart`, sortable `EvidenceDataTable`, and branded 404 route (`not-found.tsx`).
- **Hardened HTTP Proxy & Endpoints**: Added `src/proxy.ts` per-request nonced strict CSP (zero `'unsafe-inline'` in production, conditional `upgrade-insecure-requests` on HTTPS), `GET /healthz`, `GET /api/config`, `ALL /api/[...notfound]` canonical `404` JSON handler, and `public/_headers`.
- **Pure Security & Export Domain Helpers**: Added `src/shared/utilities/safe.ts` (`safeLookup`, `isValidRequestId`, `safeHttpUrl`, `sanitizeCsvCell`), `BoundedCache`, `plan-metrics.ts`, `safety-grounding.ts`, and `brief-export.ts` (JSON & formula-safe CSV brief downloads).
- **DevOps & Governance**: Added multi-stage non-root `Dockerfile`, `.dockerignore`, `.github/dependabot.yml`, `.husky` pre-commit/pre-push hooks, `docs/openapi.yaml`, `docs/PRD.md`, `docs/MVP.md`, `docs/TRD.md`, `docs/PROCESS_FLOW.md`, `docs/AGENT.md`, `SECURITY.md`, and `CONTRIBUTING.md`.

### Changed

- Tightened ESLint rules (`complexity <= 8`, `max-statements <= 20`, `no-nested-ternary`, `no-else-return`) and TypeScript (`noImplicitOverride`), removing all inline `eslint-disable` directives.
- Upgraded OpenFDA/NWS matching & clinical medication hazard rules to single-pass indexing (`0.2791 ms/run` domain benchmark).
- Extended `AppError` (`NOT_FOUND` + field validation `details`) and added `.strict()` unknown-key rejection on `TriageRequestSchema`.
- Raised `vitest.config.mts` branch coverage gate from `94%` to `98%` (`99/98/99/99`) and expanded test coverage to `85` automated unit/contract/integration tests (`99.8%` statements, `98.14%` branches, `100%` functions, `99.8%` lines).

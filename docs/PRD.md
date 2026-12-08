# CivicBridge — Product Requirements Document (PRD)

## 1. Purpose & Societal Problem

CivicBridge solves acute information fragmentation when caregivers, residents, or intake volunteers encounter urgent multi-domain situations (overlapping medications, flash floods near downed lines, or utility shutoff notices affecting medical life-support equipment) with messy notes, spoken transcripts, photos, or scanned letters.

## 2. Functional Requirements (RFC 2119)

- **FR-01 Multi-Modal Intake:** The UI MUST accept freeform text (`<= 12,000` chars), Web Speech transcripts (or fallback text), location hints (`<= 120` chars), and up to `3` attachments (`<= 4 MB` each) checked against PNG, JPEG, WEBP, PDF, WAV, MP3, OGG, and WEBM magic bytes.
- **FR-02 Deterministic Pre-Screen & Prompt Defense:** The server and client MUST detect acute red flags (cardiac/respiratory symptoms, self-harm crisis phrases, electrical hazards, flood hazards) deterministically without waiting for LLM output, and normalize inputs via NFKC while flagging prompt-injection attempts.
- **FR-03 Independent External Verification:** The application MUST cross-verify medication and weather claims concurrently via OpenFDA, Open-Meteo, and US National Weather Service APIs with `4,000 ms` timeouts and graceful unavailable fallbacks.
- **FR-04 Policy-Filtered & Epistemic Output:** Action plans MUST separate `VERIFIED_FACT`, `USER_REPORTED`, `MODEL_INFERENCE`, and `UNKNOWN_INFORMATION`, block unsafe dosing/hazard directives (`BLOCKED_UNSAFE`), filter unsafe post-generation AI narratives (`safety-grounding.ts`), and require explicit human review before exporting JSON or formula-safe CSV briefs.
- **FR-05 Editorial Workspace & Accessibility:** Both `/` landing and `/app/*` command views MUST conform to WCAG 2.2 AA (`>= 4.5:1` contrast, keyboard `role="tablist"`, `inert` drawer trapping, `Ctrl/Cmd+K` search focus, `Escape` focus restoration, and accessible SVG/table toggle charts).

## 3. Non-Functional Requirements

- Strict layered TypeScript (`strict`, `noUncheckedIndexedAccess`, zero dependency cycles).
- Nonced Content Security Policy (`src/proxy.ts`) with zero `'unsafe-inline'` in production scripts/styles and self-hosted WOFF2 typography.
- Automated coverage thresholds: `>= 99%` statements/lines/functions and `>= 98%` branches.

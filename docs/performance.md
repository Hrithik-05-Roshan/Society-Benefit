# Performance & Efficiency Engineering

## Architecture & Runtime Optimizations

- **Zero External Font Network Blocking**: Self-hosted `Instrument Serif` (`400` normal/italic) and variable `Inter` WOFF2 font files served from `/fonts/` with `font-display: swap` and immutable `max-age=31536000` headers eliminate third-party DNS/TLS font stalls and prevent CLS.
- **Single-Pass Domain Processing**: `verifyMedicationCombinationRules` uses single-pass compiled entity indexing (`ANTICOAGULANT_RE`, `NSAID_RE`, `ACETAMINOPHEN_RE`), and `computePlanMetrics` aggregates counts and chart series in one scan per plan.
- **Bounded Memory & Concurrency**:
  - `BoundedCache<K, V>` enforces fixed-capacity LRU storage without unbounded map growth.
  - `CompositeExternalVerifier` deduplicates claims case-insensitively and caps concurrent external lookups (up to `3` medication + `2` weather queries via `Promise.allSettled` with `4,000 ms` `AbortSignal.timeout`).
- **Animation & Resource Lifecycle**:
  - `HeroSkyCanvas` checks `(prefers-reduced-motion: reduce)`, pauses WebGL `requestAnimationFrame` via `IntersectionObserver` when scrolled offscreen, and calls `WEBGL_lose_context` cleanup on unmount.
  - Client intake (`TriageWorkspace`, `AttachmentDropzone`, `ActionConfirmDialog`, `WorkspaceProvider`) revokes temporary `blob:` object URLs and aborts obsolete `/api/triage` & `/api/config` fetches on replacement, cancel, reset, or unmount.

## Measured Domain Pipeline Benchmark

Executed via `npm run perf:benchmark` (`node scripts/benchmark-pipeline.mjs`, 200 sequential runs across normalization, emergency pre-screen, medication/hazard rules, conservative risk assessment, and action policy):

- **Total elapsed (200 iterations)**: `55.82 ms`
- **Average per run**: `0.2791 ms/run`
- **Heap delta**: `0.13 MB`

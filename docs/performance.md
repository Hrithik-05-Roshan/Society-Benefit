# Performance & Efficiency Engineering

## Design Optimizations

- **Single-Call Structured Extraction**: `GeminiTriageExtractor` extracts domains, entities, verifiable claims, uncertainties, and draft actions in one schema-constrained request to `gemini-4-hydrogen` (`temperature: 0.1`, bounded `maxOutputTokens`), avoiding redundant LLM calls.
- **Bounded Concurrent Verification**: `CompositeExternalVerifier` executes at most 3 medication lookups and 2 location weather lookups concurrently via `Promise.allSettled` with strict per-request timeouts (`AbortSignal.timeout`).
- **Client Resource Lifecycle**:
  - `TriageWorkspace` aborts obsolete or cancelled `fetch('/api/triage')` calls via `AbortController` and cleans up on unmount.
  - `VoiceInputControl` stops `SpeechRecognition` on unmount.
  - `AttachmentDropzone`, `TriageInputForm`, and `ActionConfirmDialog` revoke temporary `URL.createObjectURL` blob URLs immediately on removal, reset, or download.
- **Zero External Webfont Blocking**: System UI font stack eliminates webfont download latency and CLS (`0`).

## Measured Pipeline Benchmark

Executed via `node --experimental-strip-types scripts/benchmark-pipeline.mjs` (200 iterations of normalization + red-flag pre-screen + clinical/hazard rules + risk assessment + action policy):

- **Total elapsed (200 runs)**: `53.91 ms`
- **Average per triage evaluation**: `0.2696 ms`
- **Heap delta**: `0.4 MB`

_Note: External Gemini API and public API (`api.fda.gov`, `api.weather.gov`, `api.open-meteo.com`) latencies depend on external network conditions and are tracked separately in `plan.latencyMs.extraction` and `plan.latencyMs.verification`._

# Performance & Efficiency Engineering

## Design Optimizations

- **Single-Call Structured Extraction & Cached Schema**: `GeminiTriageExtractor` extracts domains, entities, verifiable claims, uncertainties, and draft actions in one schema-constrained request to `gemini-4-hydrogen` (`temperature: 0.1`, bounded `maxOutputTokens`) using a module-cached `GEMINI_EXTRACTION_JSON_SCHEMA`.
- **Bounded Concurrent Verification & Deduplication**: `CompositeExternalVerifier` deduplicates medications and locations case-insensitively and executes at most 3 medication lookups and 2 location weather lookups concurrently via `Promise.allSettled` with strict per-request timeouts (`AbortSignal.timeout`).
- **Zero-Copy Media Validation & Single-Pass Composition**: `decodeAndVerifyAttachmentSignature` inspects decoded attachment buffers via a zero-copy `Uint8Array` view, and `POST /api/triage` initializes runtime services once per request.
- **Client Resource Lifecycle**:
  - `TriageWorkspace` aborts obsolete or cancelled `fetch('/api/triage')` calls via `AbortController`, guards against stale aborted responses clobbering newer requests, and revokes draft `URL.createObjectURL` previews on clear, scenario switch, removal, or unmount.
  - `VoiceInputControl` stops `SpeechRecognition` on unmount and handles synchronous `start()` permission errors gracefully.
  - `AttachmentDropzone`, `TriageInputForm`, and `ActionConfirmDialog` revoke temporary `URL.createObjectURL` blob URLs immediately on removal, reset, or download.
- **Zero External Webfont Blocking**: System UI font stack eliminates webfont download latency and CLS (`0`).

## Measured Pipeline Benchmark

Executed via `npm run perf:benchmark` (`node scripts/benchmark-pipeline.mjs`, 200 iterations of normalization + red-flag pre-screen + clinical/hazard rules + risk assessment + action policy):

- **Total elapsed (200 runs)**: Sub-200 ms across verification runs (`36.82–149.59 ms`)
- **Average per triage evaluation**: `< 1.0 ms/run` (`0.1841–0.7479 ms/run`)
- **Heap delta**: `-0.09 MB to +0.11 MB`

_Note: External Gemini API and public API (`api.fda.gov`, `api.weather.gov`, `api.open-meteo.com`) latencies depend on external network conditions and are tracked separately in `plan.latencyMs.extraction` and `plan.latencyMs.verification`._

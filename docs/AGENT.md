# AGENT.md — Engineering Maintenance Guide

This repository uses strict architectural boundaries and quality gates for AI and human contributors alike.

## Non-Negotiable Rules

1. **Preserve Next.js 16 Conventions:** Inspect `node_modules/next/dist/docs/` before modifying Next.js App Router, font, image, or `src/proxy.ts` code (`AGENTS.md` rule).
2. **Never Bypass Gates:** Zero `eslint-disable` comments, zero `@ts-ignore`, zero weakened assertions, and never mutate `vitest.config.mts` exclusions to game coverage (`99/99/98/99`).
3. **Pure Domain Isolation:** Never import React, Next.js, `fetch`, `fs`, or wall-clock calls directly inside `src/domain/` policies; inject `nowIso` from `src/application/` or `src/app/api/`.
4. **Verification Command:** Run `npm run verify` (`format:check`, `lint`, `typecheck`, `check:architecture`, `check:unused`, `check:duplication`, `check:complexity`, `test:coverage`, `security:check`, `build`) before committing or merging.

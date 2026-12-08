# Contributing to CivicBridge

Thank you for contributing to CivicBridge.

## Local Development Setup

```bash
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev
```

## Pre-Commit & Verification Gates

1. Husky hooks run `lint-staged` (`eslint --fix`, `prettier --write`) on commit and `npm run typecheck && npm run check:architecture && npm run test` on push.
2. Keep every file cleanly below ESLint thresholds (`complexity <= 8`, `max-lines <= 200`, `max-lines-per-function <= 45`) and maintain single-owner CSS tokens inside `src/app/styles/base.css`.
3. Verify full compliance before opening a PR:

```bash
npm run verify
npx playwright test
```

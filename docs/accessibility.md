# Accessibility Documentation (WCAG 2.2 AA Target)

## Implemented Controls

- **Typography & Tokenized Contrast (`src/app/styles/`)**:
  - Self-hosted WOFF2 typography (`Instrument Serif` display & `Inter` body/tabular numerals, SIL OFL 1.1) with single-owner CSS custom properties declared solely in `src/app/styles/base.css` and zero external font CDN requests.
  - Programmatic contrast tests (`tests/unit/design-system-a11y.test.ts`) verify `>= 4.5:1` relative luminance contrast across all ink, surface, CTA, status, and badge token pairings.
- **Landmarks, Skip Link & Responsive Workspace Navigation**:
  - Single semantic `<h1>`, skip-to-content link (`#main-content`), `<header>`, `<nav>`, `<main>`, `<aside>`, and `<footer>`.
  - Mobile drawer (`WorkspaceMobileBar`, `SidebarNav`, `app-shell.css`) sets `inert` on `<main>` when open, hides collapsed offscreen links with `visibility: hidden` below `1024px`, traps `Tab` / `Shift+Tab`, closes cleanly on `Escape` or route change, and restores focus to the hamburger button (`Menu`) on close.
  - `#brand-btn` quick-settings popover and `ActionConfirmDialog` trap/restore focus cleanly on `Escape`.
  - Global `Ctrl/Cmd+K` focuses `#search`; live debounce filtering (`120 ms`) preserves search box focus.
- **Interactive Visualization & Component Semantics**:
  - `FeatureSwitcher` implements WAI-ARIA `role="tablist"` / `role="tab"` / `role="tabpanel"` with `ArrowRight`/`ArrowLeft`/`ArrowUp`/`ArrowDown`/`Home`/`End` keyboard navigation, `prefers-reduced-motion` awareness, and an explicit `Pause`/`Resume` button.
  - `HeroSkyCanvas` checks `(prefers-reduced-motion: reduce)` and pauses rendering frames via `IntersectionObserver` when offscreen.
  - `PlanAnalyticsChart` provides a pure `<svg role="img">` with `<title>` and `<desc>` alongside a `"View as data table"` toggle rendering `<table class="data-table">` with `<caption class="sr-only">`, `<th scope="col">`, and `<th scope="row">`.
  - `EvidenceDataTable` provides keyboard-sortable headers with dynamic `aria-sort` (`ascending` / `descending` / `none`).

## Verification & Known Limits

- Automated JSDOM `axe-core` (`tests/unit/design-system-a11y.test.ts`) passes with `0` violations across `LandingPageView`, `WorkspaceShell`, and `NotFoundPage`.
- Playwright `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) passed with `0` violations across `/`, `/app`, results, dialog, and `404` on both desktop and mobile viewports before the follow-up drawer-reset patch in `WorkspaceShell.tsx`.
- Manual testing with physical screen readers (NVDA/JAWS/VoiceOver) was not performed automatically in this environment.

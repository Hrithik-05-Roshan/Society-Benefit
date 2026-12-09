import fs from 'node:fs';
import path from 'node:path';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import NotFoundPage from '@/app/not-found';
import { LandingPageView } from '@/features/landing/LandingPageView';
import { WorkspaceProvider } from '@/features/workspace-shell/WorkspaceProvider';
import { WorkspaceShell } from '@/features/workspace-shell/WorkspaceShell';

function parseHexChannel(hexPair: string): number {
  const srgb = parseInt(hexPair, 16) / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseHexChannel(clean.slice(0, 2));
  const g = parseHexChannel(clean.slice(2, 4));
  const b = parseHexChannel(clean.slice(4, 6));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Single-Owner CSS Tokens, Self-Hosted Fonts, WCAG Contrast, and Axe-Core Audits', () => {
  it('enforces single-owner CSS custom properties and zero external font CDNs across stylesheets', () => {
    const stylesDir = path.resolve(process.cwd(), 'src/app/styles');
    const cssFiles = fs.readdirSync(stylesDir).filter((file) => file.endsWith('.css'));
    const tokenOwners = new Map<string, string[]>();

    for (const file of cssFiles) {
      const content = fs.readFileSync(path.join(stylesDir, file), 'utf8');
      expect(content).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\./i);
      const declMatches = content.match(/--[a-z0-9-]+\s*:/g) ?? [];
      for (const decl of declMatches) {
        const token = decl.replace(':', '').trim();
        const existing = tokenOwners.get(token) ?? [];
        existing.push(file);
        tokenOwners.set(token, existing);
      }
    }

    for (const [token, owners] of tokenOwners.entries()) {
      expect(owners, `Duplicate CSS token owner found for ${token}`).toEqual(['base.css']);
    }

    const baseCss = fs.readFileSync(path.join(stylesDir, 'base.css'), 'utf8');
    expect(baseCss).toContain('@media (forced-colors: active)');
    expect(baseCss).toContain('@media print');
  });

  it('meets WCAG 2.2 AA (>= 4.5:1) luminance contrast across all palette token pairings', () => {
    const pairs: ReadonlyArray<readonly [string, string, string]> = [
      ['--ink-primary on --bg-canvas', '#0d0d0d', '#ececeb'],
      ['--ink-primary on --bg-surface', '#0d0d0d', '#ffffff'],
      ['--ink-secondary on --bg-canvas', '#3f3f46', '#ececeb'],
      ['--ink-muted on --bg-canvas', '#52525b', '#ececeb'],
      ['white on --cta-bg', '#ffffff', '#151515'],
      ['white on --accent-primary', '#ffffff', '#1d4ed8'],
      ['--status-safe on --status-safe-bg', '#15803d', '#ecfdf5'],
      ['--status-warn on --status-warn-bg', '#92400e', '#fffbeb'],
      ['--status-danger on --status-danger-bg', '#b91c1c', '#fef2f2'],
      ['--status-info on --status-info-bg', '#1d4ed8', '#eff6ff'],
    ];

    for (const [label, fg, bg] of pairs) {
      expect(contrastRatio(fg, bg), `${label} fell below 4.5:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('passes direct axe-core WCAG scans on LandingPageView, WorkspaceShell, and NotFoundPage', async () => {
    const landingView = render(createElement(LandingPageView));
    expect(landingView.container.querySelector('#main-content')).toHaveAttribute('tabindex', '-1');
    const landingAudit = await axe.run(landingView.container, {
      rules: { region: { enabled: false } },
    });
    expect(landingAudit.violations).toEqual([]);
    landingView.unmount();

    const workspaceView = render(
      createElement(WorkspaceProvider, null, createElement(WorkspaceShell, { activeView: 'overview' })),
    );
    expect(workspaceView.container.querySelector('#main-content')).toHaveAttribute('tabindex', '-1');
    const workspaceAudit = await axe.run(workspaceView.container, {
      rules: { region: { enabled: false } },
    });
    expect(workspaceAudit.violations).toEqual([]);
    workspaceView.unmount();

    const notFoundView = render(createElement(NotFoundPage));
    expect(notFoundView.container.querySelector('#main-content')).toHaveAttribute('tabindex', '-1');
    const nfAudit = await axe.run(notFoundView.container);
    expect(nfAudit.violations).toEqual([]);
  }, 15000);
});

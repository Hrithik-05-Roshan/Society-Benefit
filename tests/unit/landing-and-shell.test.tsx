import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WorkspaceLayout from '@/app/app/layout';
import WorkspaceViewPage from '@/app/app/[[...view]]/page';
import NotFoundPage from '@/app/not-found';
import { EvidenceDataTable } from '@/features/action-plan/EvidenceDataTable';
import { PlanAnalyticsChart } from '@/features/action-plan/PlanAnalyticsChart';
import { FeatureSwitcher } from '@/features/landing/FeatureSwitcher';
import { HeroSkyCanvas } from '@/features/landing/HeroSkyCanvas';
import { parseWorkspaceView } from '@/features/workspace-shell/workspace-types';
import { useSharedWorkspace, WorkspaceProvider } from '@/features/workspace-shell/WorkspaceProvider';
import { WorkspaceShell } from '@/features/workspace-shell/WorkspaceShell';
import type { EvidenceRecord } from '@/shared/validation/triage-plan-schema';

function createMockWebGlContext(shouldFailCompile = false) {
  return {
    VERTEX_SHADER: 35633,
    FRAGMENT_SHADER: 35632,
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    ARRAY_BUFFER: 34962,
    STATIC_DRAW: 35044,
    FLOAT: 5126,
    TRIANGLE_STRIP: 5,
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => !shouldFailCompile),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => !shouldFailCompile),
    deleteProgram: vi.fn(),
    createBuffer: vi.fn(() => ({})),
    bindBuffer: vi.fn(),
    bufferData: vi.fn(),
    useProgram: vi.fn(),
    getAttribLocation: vi.fn(() => 0),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    getUniformLocation: vi.fn(() => ({})),
    viewport: vi.fn(),
    uniform1f: vi.fn(),
    uniform2f: vi.fn(),
    drawArrays: vi.fn(),
    deleteBuffer: vi.fn(),
    getExtension: vi.fn(() => ({ loseContext: vi.fn() })),
  };
}

const SAMPLE_EVIDENCE: readonly EvidenceRecord[] = [
  {
    claimId: 'ev-a',
    claimValue: 'Warfarin',
    sourceId: 'openfda',
    sourceName: 'OpenFDA Drug Labels',
    sourceUrl: 'https://open.fda.gov/',
    sourceType: 'LIVE_PUBLIC_API',
    retrievedAt: '2026-12-08T00:00:00.000Z',
    verificationStatus: 'VERIFIED',
    freshnessStatus: 'LIVE',
    finding: 'Boxed warning present.',
    conflicts: [],
    missingEvidence: ['Dose time'],
  },
  {
    claimId: 'ev-b',
    claimValue: 'Ibuprofen overlap',
    sourceId: 'rule-1',
    sourceName: 'Safety Policy Engine',
    sourceType: 'DETERMINISTIC_SAFETY_RULE',
    retrievedAt: '2026-12-08T00:00:00.000Z',
    verificationStatus: 'CONFLICTING',
    freshnessStatus: 'STATIC_RULE',
    finding: 'NSAID bleeding risk.',
    conflicts: ['Co-use risk'],
    missingEvidence: [],
  },
];

describe('Editorial Landing, Charts, Evidence Table, Workspace Shell, and 404 UI', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('supports keyboard tablist navigation and pause/resume in FeatureSwitcher', () => {
    vi.useFakeTimers();
    render(<FeatureSwitcher />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'ArrowRight' });
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[1] as HTMLElement, { key: 'End' });
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[3] as HTMLElement, { key: 'Home' });
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[0] as HTMLElement, { key: 'ArrowLeft' });
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');

    const pauseBtn = screen.getByRole('button', { name: /Pause Rotation/i });
    fireEvent.click(pauseBtn);
    expect(screen.getByRole('button', { name: /Resume Rotation/i })).toHaveAttribute('aria-pressed', 'true');

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');
  });

  it('renders and disposes HeroSkyCanvas WebGL scene cleanly under reduced and active motion', () => {
    const glMock = createMockWebGlContext(false);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(glMock as unknown as RenderingContext);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));

    const { unmount } = render(<HeroSkyCanvas />);
    expect(glMock.drawArrays).toHaveBeenCalled();
    unmount();
    expect(glMock.deleteProgram).toHaveBeenCalled();

    const failGl = createMockWebGlContext(true);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(failGl as unknown as RenderingContext);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const failRender = render(<HeroSkyCanvas />);
    expect(failGl.deleteShader).toHaveBeenCalled();
    failRender.unmount();
  });

  it('toggles SVG analytics chart to accessible data table and sorts EvidenceDataTable', async () => {
    const user = userEvent.setup({ delay: null });
    render(
      <div>
        <PlanAnalyticsChart
          series={[
            { key: 'BLOCKED_UNSAFE', label: 'Blocked Unsafe', count: 2 },
            { key: 'VERIFIED', label: 'Verified Claims', count: 1 },
            { key: 'REQUIRES_CONFIRMATION', label: 'Requires Confirmation', count: 1 },
            { key: 'OTHER', label: 'Other', count: 0 },
          ]}
        />
        <EvidenceDataTable records={SAMPLE_EVIDENCE} />
      </div>,
    );

    expect(screen.getByRole('img', { name: /CivicBridge Safety Authorization/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /View as data table/i }));
    expect(
      screen.getByText('Tabular breakdown of safety action authorizations and evidence counts'),
    ).toBeInTheDocument();

    const claimSortBtn = screen.getByRole('button', { name: /Claim/i });
    await user.click(claimSortBtn);
    await user.click(claimSortBtn);
    const claimHeader = claimSortBtn.closest('th');
    expect(claimHeader).toHaveAttribute('aria-sort', 'descending');
  });

  it('supports Ctrl+K search focus, brand popover Escape restoration, mobile drawer trap, and views', async () => {
    const user = userEvent.setup({ delay: null });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            service: 'civicbridge',
            geminiConfigured: true,
            geminiModel: 'gemini-test',
            liveVerificationEnabled: true,
            testFixtureMode: true,
            limits: {
              maxInputTextLength: 12000,
              maxLocationLength: 120,
              maxClarificationLength: 2000,
              maxAttachmentMb: 4,
              maxAttachmentCount: 3,
              maxRequestBodyBytes: 18000000,
              supportedMimeTypes: ['image/png'],
              rateLimitMaxRequests: 20,
              rateLimitWindowMs: 60000,
            },
          }),
          { status: 200 },
        ),
      ),
    );

    const view = render(
      <WorkspaceProvider>
        <WorkspaceShell activeView="rules" />
      </WorkspaceProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('gemini-test')).toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const searchInput = screen.getByRole('searchbox');
    expect(searchInput).toHaveFocus();

    await user.type(searchInput, 'anticoagulant');
    expect(searchInput).toHaveFocus();
    await waitFor(() => {
      expect(screen.getByText('Clear')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Clear' }));

    const brandBtn = screen.getByRole('button', { name: /CivicBridge Triage Command/i });
    await user.click(brandBtn);
    expect(screen.getByRole('region', { name: /Workspace quick settings/i })).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /Compact Inspector Summary/i }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(brandBtn).toHaveFocus();

    const menuBtn = screen.getByRole('button', { name: /Open workspace navigation menu/i });
    await user.click(menuBtn);
    expect(document.getElementById('main-content')).toHaveAttribute('inert');
    await user.click(screen.getByRole('link', { name: 'Safety Rules' }));
    expect(document.getElementById('main-content')).not.toHaveAttribute('inert');

    await user.click(menuBtn);
    await user.click(screen.getByRole('link', { name: 'Evidence Ledger' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(menuBtn).toHaveFocus();

    view.rerender(
      <WorkspaceProvider>
        <WorkspaceShell activeView="methodology" />
      </WorkspaceProvider>,
    );
    expect(screen.getByRole('heading', { name: /Verification Methodology/i })).toBeInTheDocument();

    view.rerender(
      <WorkspaceProvider>
        <WorkspaceShell activeView="evidence" />
      </WorkspaceProvider>,
    );
    expect(screen.getByRole('heading', { name: /Independent Verification Evidence Ledger/i })).toBeInTheDocument();
  });

  it('renders branded 404 NotFoundPage with clean links home and to /app', () => {
    render(<NotFoundPage />);
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Return Home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /Open Triage Command/i })).toHaveAttribute('href', '/app');
  });

  it('parses workspace views, renders WorkspaceViewPage and WorkspaceLayout, and guards context', async () => {
    expect(parseWorkspaceView(undefined)).toBe('overview');
    expect(parseWorkspaceView([])).toBe('overview');
    expect(parseWorkspaceView(['evidence'])).toBe('evidence');
    expect(parseWorkspaceView(['rules'])).toBe('rules');
    expect(parseWorkspaceView(['methodology'])).toBe('methodology');
    expect(parseWorkspaceView(['a', 'b'])).toBeNull();
    expect(parseWorkspaceView(['unknown'])).toBeNull();

    const validPage = await WorkspaceViewPage({ params: Promise.resolve({ view: ['rules'] }) });
    render(<WorkspaceLayout>{validPage}</WorkspaceLayout>);
    expect(screen.getByRole('heading', { name: /Deterministic Safety Policy Engine/i })).toBeInTheDocument();

    function BrokenConsumer() {
      useSharedWorkspace();
      return null;
    }
    expect(() => render(<BrokenConsumer />)).toThrow(/WorkspaceProvider/);

    await expect(WorkspaceViewPage({ params: Promise.resolve({ view: ['bad-route'] }) })).rejects.toThrow();
  });
});

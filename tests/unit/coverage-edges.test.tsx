import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActionConfirmDialog } from '@/features/action-plan/ActionConfirmDialog';
import { ActionPlanView, EvidenceDataTable } from '@/features/action-plan';
import { convertFileToDraft, mergeAttachmentDrafts } from '@/features/input-capture/attachment-utils';
import { VoiceInputControl } from '@/features/input-capture/VoiceInputControl';
import { FeatureSwitcher } from '@/features/landing/FeatureSwitcher';
import { HeroSkyCanvas } from '@/features/landing/HeroSkyCanvas';
import { LandingPageView } from '@/features/landing';
import { TriageWorkspace, useTriageController } from '@/features/triage-workspace';
import { parseTriageHttpResponse } from '@/features/triage-workspace/triage-api-client';
import { WorkspaceProvider, WorkspaceShell, type WorkspaceView } from '@/features/workspace-shell';
import { MethodologyView } from '@/features/workspace-shell/RulesAndMethodologyViews';
import { WorkspaceInspector } from '@/features/workspace-shell/WorkspaceInspector';
import { WorkspaceMobileBar } from '@/features/workspace-shell/WorkspaceMobileBar';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

function extractFetchUrl(input: string | URL | Request): string {
  if (typeof input === 'string') {
    return input;
  }
  return input instanceof URL ? input.href : input.url;
}

function makePlanWithRisk(riskLevel: VerifiedActionPlan['riskLevel']): VerifiedActionPlan {
  return {
    requestId: 'req-cov-1',
    generatedAt: '2026-12-08T00:00:00.000Z',
    isSyntheticDemo: true,
    isTestFixtureResponse: true,
    modelUsed: 'gemini-test',
    inputModalities: ['text'],
    detectedDomains: ['medical'],
    situationSummary: 'Sample summary.',
    primaryIntent: 'Assess risk.',
    riskLevel,
    riskRationale: ['Deterministic test risk.'],
    extractedEntities: {
      locations: [],
      medications: [],
      symptoms: [],
      hazards: [],
      deadlines: [],
      vulnerableGroups: [],
    },
    epistemicLedger: [{ id: 'ep-1', bucket: 'VERIFIED_FACT', statement: 'Fact', sourceReference: 'Rule' }],
    evidenceRecords: [
      {
        claimId: 'c1',
        claimValue: 'Ibuprofen',
        sourceId: 'openfda',
        sourceName: 'OpenFDA',
        sourceUrl: 'https://open.fda.gov/',
        sourceType: 'LIVE_PUBLIC_API',
        retrievedAt: '2026-12-08T00:00:00.000Z',
        verificationStatus: 'UNVERIFIED',
        freshnessStatus: 'UNAVAILABLE',
        finding: 'Source unavailable.',
        conflicts: [],
        missingEvidence: [],
      },
    ],
    recommendedActions: [
      {
        id: 'act-1',
        priority: 1,
        title: 'Call 911',
        guidance: 'Escalate.',
        authorization: 'IMMEDIATE_ESCALATION',
        relatedEvidenceIds: ['c1'],
      },
    ],
    missingInformation: ['Last dose time'],
    importantLimitations: ['Informational only.'],
    promptInjectionBlocked: false,
    latencyMs: { total: 42, extraction: 20, verification: 22 },
  };
}

describe('Targeted behavioral edge coverage for Landing, ActionPlan, and WorkspaceShell', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('covers FeatureSwitcher click, ArrowDown/ArrowUp keys, and full auto-rotation wrap', () => {
    vi.useFakeTimers();
    render(<FeatureSwitcher />);
    const tabs = screen.getAllByRole('tab');

    fireEvent.click(tabs[2] as HTMLElement);
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[2] as HTMLElement, { key: 'ArrowDown' });
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(tabs[3] as HTMLElement, { key: 'ArrowUp' });
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');
  });

  it('covers HeroSkyCanvas IntersectionObserver toggle, resize, animation tick, and null program fallback', () => {
    vi.useFakeTimers();
    let ioCallback: ((entries: Array<{ isIntersecting: boolean }>) => void) | undefined;
    vi.stubGlobal(
      'IntersectionObserver',
      vi.fn(function MockIntersectionObserver(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {
        ioCallback = cb;
        return { observe: vi.fn(), disconnect: vi.fn() };
      }),
    );

    const gl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ARRAY_BUFFER: 5,
      STATIC_DRAW: 6,
      FLOAT: 7,
      TRIANGLE_STRIP: 8,
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      deleteShader: vi.fn(),
      createProgram: vi.fn(() => ({})),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn(() => true),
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
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as RenderingContext);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));

    const { unmount } = render(<HeroSkyCanvas />);
    act(() => {
      ioCallback?.([{ isIntersecting: false }]);
      vi.advanceTimersByTime(32);
      ioCallback?.([{ isIntersecting: true }]);
      vi.advanceTimersByTime(32);
    });
    unmount();

    const badLinkGl = { ...gl, getProgramParameter: vi.fn(() => false) };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(badLinkGl as unknown as RenderingContext);
    const badProgram = render(<HeroSkyCanvas />);
    expect(badLinkGl.deleteProgram).toHaveBeenCalled();
    badProgram.unmount();
  });

  it('covers ActionConfirmDialog CSV export button and EvidenceDataTable UNVERIFIED filter', async () => {
    const user = userEvent.setup({ delay: null });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:csv-test');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    const onExportConfirmed = vi.fn();

    const plan = makePlanWithRisk('HIGH');
    render(
      <div>
        <ActionConfirmDialog
          open={true}
          plan={plan}
          confirmedActionIds={['act-1']}
          onClose={vi.fn()}
          onExportConfirmed={onExportConfirmed}
        />
        <EvidenceDataTable records={plan.evidenceRecords} filterQuery="Ibuprofen" />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(onExportConfirmed).toHaveBeenCalledTimes(1);
    expect(screen.getByText('UNVERIFIED')).toBeInTheDocument();
  });

  it('covers WorkspaceInspector risk badges, Methodology fallback, and WorkspaceMobileBar Tab focus wrapping', async () => {
    const user = userEvent.setup({ delay: null });
    const onClose = vi.fn();

    render(
      <div>
        <WorkspaceInspector
          state={{ status: 'success', plan: makePlanWithRisk('CRITICAL') }}
          runtimeConfig={null}
          searchQuery=""
          compactView={false}
          onClearSearch={vi.fn()}
        />
        <WorkspaceInspector
          state={{ status: 'success', plan: makePlanWithRisk('HIGH') }}
          runtimeConfig={null}
          searchQuery=""
          compactView={true}
          onClearSearch={vi.fn()}
        />
        <WorkspaceInspector
          state={{ status: 'success', plan: makePlanWithRisk('LOW') }}
          runtimeConfig={null}
          searchQuery=""
          compactView={true}
          onClearSearch={vi.fn()}
        />
        <WorkspaceInspector
          state={{ status: 'success', plan: makePlanWithRisk('UNKNOWN') }}
          runtimeConfig={null}
          searchQuery=""
          compactView={true}
          onClearSearch={vi.fn()}
        />
        <MethodologyView config={null} />
        <aside id="workspace-sidebar">
          <button type="button">First</button>
          <button type="button">Last</button>
        </aside>
        <WorkspaceMobileBar drawerOpen={true} onOpenDrawer={vi.fn()} onCloseDrawer={onClose} />
      </div>,
    );

    expect(screen.getByText('CRITICAL')).toBeInTheDocument();
    expect(screen.getByText('HIGH')).toBeInTheDocument();
    expect(screen.getByText('LOW')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();

    const firstBtn = screen.getByRole('button', { name: 'First' });
    const lastBtn = screen.getByRole('button', { name: 'Last' });

    firstBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(lastBtn).toHaveFocus();

    lastBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: false });
    expect(firstBtn).toHaveFocus();

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    await user.click(document.querySelector('.sidebar-scrim') as Element);
    expect(onClose).toHaveBeenCalled();
  });

  it('covers EvidenceDirectoryView CSV ledger export when plan succeeds and non-ok /api/config fetch', async () => {
    const user = userEvent.setup({ delay: null });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:ledger-csv');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const plan = makePlanWithRisk('CRITICAL');
    vi.stubGlobal(
      'fetch',
      vi.fn((input: string | URL | Request) => {
        const url = extractFetchUrl(input);
        if (url.includes('/api/config')) {
          return Promise.resolve(new Response('{}', { status: 500 }));
        }
        return Promise.resolve(new Response(JSON.stringify(plan), { status: 200 }));
      }),
    );

    function Harness() {
      const [view, setView] = useState<WorkspaceView>('overview');
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              setView('evidence');
            }}
          >
            Switch To Evidence View
          </button>
          <WorkspaceShell activeView={view} />
        </div>
      );
    }

    render(
      <WorkspaceProvider>
        <Harness />
      </WorkspaceProvider>,
    );

    expect(LandingPageView).toBeTypeOf('function');
    expect(ActionPlanView).toBeTypeOf('function');
    expect(TriageWorkspace).toBeTypeOf('function');

    await user.click(screen.getByRole('button', { name: /Caregiver Medication/i }));
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    expect(await screen.findByText(/3\. Policy-Filtered Action Plan/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Switch To Evidence View' }));
    const exportLedgerBtn = screen.getByRole('button', { name: /Export CSV Ledger/i });
    await user.click(exportLedgerBtn);
    expect(clickSpy).toHaveBeenCalled();
  });

  it('covers HeroSkyCanvas shader fail/steady frame, FeatureSwitcher non-arrow, duplicate attachments, and drawer edge paths', async () => {
    const user = userEvent.setup({ delay: null });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    const dupResult = mergeAttachmentDrafts(
      [
        {
          id: 'dup',
          fileName: 'a.png',
          mimeType: 'image/png',
          sizeBytes: 10,
          base64Data: 'AA==',
          previewUrl: 'blob:keep',
        },
      ],
      [
        {
          id: 'dup',
          fileName: 'a.png',
          mimeType: 'image/png',
          sizeBytes: 10,
          base64Data: 'AA==',
          previewUrl: 'blob:drop',
        },
        {
          id: 'dup',
          fileName: 'a.png',
          mimeType: 'image/png',
          sizeBytes: 10,
          base64Data: 'AA==',
        },
      ],
    );
    expect(dupResult.next).toHaveLength(1);
    await expect(convertFileToDraft(new File(['data'], 'mystery.bin', { type: '' }))).rejects.toThrow(/mystery\.bin/);

    const steadyGl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ARRAY_BUFFER: 5,
      STATIC_DRAW: 6,
      FLOAT: 7,
      TRIANGLE_STRIP: 8,
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      deleteShader: vi.fn(),
      createProgram: vi.fn(() => ({})),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn(() => true),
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
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(steadyGl as unknown as RenderingContext);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const canvasRender = render(<HeroSkyCanvas />);
    act(() => {
      vi.advanceTimersByTime(50);
    });
    canvasRender.unmount();

    const nullShaderGl = { ...steadyGl, createShader: vi.fn(() => null) };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nullShaderGl as unknown as RenderingContext);
    const failedShader = render(<HeroSkyCanvas />);
    failedShader.unmount();

    const tabRender = render(<FeatureSwitcher />);
    const firstTab = screen.getAllByRole('tab')[0] as HTMLElement;
    fireEvent.keyDown(firstTab, { key: 'a' });
    expect(firstTab).toHaveAttribute('aria-selected', 'true');
    tabRender.unmount();

    vi.useRealTimers();
    vi.stubGlobal('fetch', undefined);
    render(
      <div>
        <aside id="workspace-sidebar">
          <button type="button">One</button>
          <button type="button">Middle</button>
          <button type="button">End</button>
        </aside>
        <WorkspaceMobileBar drawerOpen={true} onOpenDrawer={vi.fn()} onCloseDrawer={vi.fn()} />
        <WorkspaceProvider>
          <WorkspaceShell activeView="rules" />
        </WorkspaceProvider>
      </div>,
    );
    const middleBtn = screen.getByRole('button', { name: 'Middle' });
    middleBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: false });
    expect(middleBtn).toHaveFocus();

    const brandBtn = screen.getByRole('button', { name: /CivicBridge Triage Command workspace settings/i });
    await user.click(brandBtn);
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByRole('region', { name: /Workspace quick settings/i })).toBeInTheDocument();
  });

  it('covers reduced-motion valid GL disposal, empty sidebar Tab guard, and 3-cycle EvidenceDataTable sort', async () => {
    const user = userEvent.setup({ delay: null });
    const gl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ARRAY_BUFFER: 5,
      STATIC_DRAW: 6,
      FLOAT: 7,
      TRIANGLE_STRIP: 8,
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      deleteShader: vi.fn(),
      createProgram: vi.fn(() => ({})),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn(() => true),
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
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as RenderingContext);
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const reducedRender = render(<HeroSkyCanvas />);
    reducedRender.unmount();
    expect(gl.deleteProgram).toHaveBeenCalled();

    const plan = makePlanWithRisk('HIGH');
    const [firstEv] = plan.evidenceRecords;
    const altRecords = firstEv ? [firstEv, { ...firstEv, claimId: 'c2', claimValue: 'Zeta' }] : plan.evidenceRecords;
    render(
      <div>
        <aside id="workspace-sidebar">
          <span>Empty Drawer</span>
        </aside>
        <WorkspaceMobileBar drawerOpen={true} onOpenDrawer={vi.fn()} onCloseDrawer={vi.fn()} />
        <EvidenceDataTable records={altRecords} />
        <ActionConfirmDialog
          open={true}
          plan={plan}
          confirmedActionIds={[]}
          onClose={vi.fn()}
          onExportConfirmed={vi.fn()}
        />
      </div>,
    );
    fireEvent.keyDown(window, { key: 'Tab' });

    const claimBtn = screen.getByRole('button', { name: /Claim/i });
    await user.click(claimBtn);
    await user.click(claimBtn);
    await user.click(claimBtn);
    expect(claimBtn.closest('th')).toHaveAttribute('aria-sort', 'ascending');

    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    cancelBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: false });
    expect(cancelBtn).toHaveFocus();
  });

  it('covers VoiceInputControl missing constructor at click, ArrayBuffer FileReader result, and missing removeAttachment', async () => {
    const user = userEvent.setup({ delay: null });

    class BufferFileReader {
      result: string | ArrayBuffer | null = new ArrayBuffer(4);
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', BufferFileReader);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:buf');
    const draftFromBuf = await convertFileToDraft(new File(['ab'], 'buf.png', { type: 'image/png' }));
    expect(draftFromBuf.base64Data).toBe('');

    class PlainTextFileReader {
      result: string | ArrayBuffer | null = 'RAWBASE64ONLY';
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', PlainTextFileReader);
    const draftPlain = await convertFileToDraft(new File(['ab'], 'plain.png', { type: 'image/png' }));
    expect(draftPlain.base64Data).toBe('RAWBASE64ONLY');

    const speechMock = vi.fn();
    vi.stubGlobal('SpeechRecognition', speechMock);
    render(<VoiceInputControl transcript="" onTranscriptChange={vi.fn()} />);
    vi.stubGlobal('SpeechRecognition', undefined);
    vi.stubGlobal('webkitSpeechRecognition', undefined);
    await user.click(screen.getByRole('button', { name: /Start Voice Dictation/i }));
    expect(screen.getByText(/Browser voice dictation is unavailable/i)).toBeInTheDocument();

    function MissingIdTester() {
      const ctrl = useTriageController();
      return (
        <button
          type="button"
          onClick={() => {
            ctrl.removeAttachment('does-not-exist');
          }}
        >
          Remove Missing
        </button>
      );
    }
    render(<MissingIdTester />);
    await user.click(screen.getByRole('button', { name: 'Remove Missing' }));

    const res408 = await parseTriageHttpResponse(new Response('timeout', { status: 408 }));
    expect(res408.status === 'error' && res408.retryable).toBe(true);
    const res404 = await parseTriageHttpResponse(new Response('missing', { status: 404 }));
    expect(res404.status === 'error' && res404.retryable).toBe(false);
    const res200NoCt = await parseTriageHttpResponse(new Response('plain text', { status: 200 }));
    expect(res200NoCt.status === 'error' && res200NoCt.message).toContain('unexpected non-JSON');
  });
});

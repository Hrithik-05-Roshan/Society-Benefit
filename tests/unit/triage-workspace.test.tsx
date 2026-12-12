import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import HomePage from '@/app/page';
import { TriageWorkspace } from '@/features/triage-workspace/TriageWorkspace';
import { parseTriageHttpResponse } from '@/features/triage-workspace/triage-api-client';
import type { VerifiedActionPlan } from '@/shared/validation/triage-plan-schema';

function createAbortPendingFetch() {
  return vi.fn(
    (_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      }),
  );
}

function makeSuccessPlan(): VerifiedActionPlan {
  return {
    requestId: 'req-ui-1',
    generatedAt: '2026-11-28T00:00:00.000Z',
    isSyntheticDemo: true,
    isTestFixtureResponse: true,
    modelUsed: 'gemini-4-hydrogen (test-fixture)',
    inputModalities: ['text'],
    detectedDomains: ['medical'],
    situationSummary: 'Overlapping medications detected with chest tightness.',
    primaryIntent: 'Assess medication interaction and cardiac red flags',
    riskLevel: 'CRITICAL',
    riskRationale: ['Potential acute cardiac or respiratory emergency reported.'],
    immediateSafetyBanner: {
      headline: 'Immediate Safety Escalation Recommended',
      instructions: 'Contact emergency services immediately.',
      emergencyContacts: [{ label: 'Emergency Services', number: '911', scope: 'US & Canada' }],
    },
    extractedEntities: {
      locations: ['Austin, TX'],
      medications: ['Warfarin', 'Ibuprofen'],
      symptoms: ['chest tightness'],
      hazards: [],
      deadlines: [],
      vulnerableGroups: ['elderly'],
    },
    epistemicLedger: [
      {
        id: 'epi-1',
        bucket: 'VERIFIED_FACT',
        statement: 'Anticoagulant + NSAID bleeding risk verified.',
        sourceReference: 'Deterministic Clinical Safety Policy',
      },
      {
        id: 'epi-2',
        bucket: 'USER_REPORTED',
        statement: 'Reported symptom: chest tightness',
        sourceReference: 'text',
      },
    ],
    evidenceRecords: [
      {
        claimId: 'rule-med-bleed',
        claimValue: 'Anticoagulant + NSAID co-use',
        sourceId: 'rule-anticoagulant-nsaid-v1',
        sourceName: 'Deterministic Clinical Safety Policy',
        sourceUrl: 'https://open.fda.gov/',
        sourceType: 'DETERMINISTIC_SAFETY_RULE',
        retrievedAt: '2026-11-28T00:00:00.000Z',
        verificationStatus: 'CONFLICTING',
        freshnessStatus: 'STATIC_RULE',
        finding: 'Bleeding risk detected.',
        conflicts: ['Concurrent use increases bleeding risk.'],
        missingEvidence: ['Last dose time'],
      },
    ],
    recommendedActions: [
      {
        id: 'act-1',
        priority: 1,
        title: 'Contact Emergency Services (911) immediately',
        guidance: 'Share exact location.',
        authorization: 'IMMEDIATE_ESCALATION',
        relatedEvidenceIds: [],
      },
      {
        id: 'act-2',
        priority: 2,
        title: 'Hold additional NSAID doses until pharmacist review',
        guidance: 'Confirm with clinician.',
        authorization: 'REQUIRES_CONFIRMATION',
        relatedEvidenceIds: ['rule-med-bleed'],
      },
      {
        id: 'act-3',
        priority: 3,
        title: 'Do not alter prescribed dosage',
        guidance: 'Blocked unsafe recommendation.',
        authorization: 'BLOCKED_UNSAFE',
        blockedReason: 'Clinician review required.',
        relatedEvidenceIds: [],
      },
      {
        id: 'act-4',
        priority: 4,
        title: 'Gather medication bottles',
        guidance: 'Have labels ready.',
        authorization: 'SAFE_INFORMATIONAL',
        relatedEvidenceIds: [],
      },
    ],
    missingInformation: ['Last dose time'],
    importantLimitations: ['Informational triage only.'],
    promptInjectionBlocked: true,
    latencyMs: { total: 42, extraction: 25, verification: 17 },
  };
}

describe('HomePage and TriageWorkspace component behavior', () => {
  it('renders HomePage semantic landmarks and privacy disclosure', () => {
    render(<HomePage />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Privacy & AI Disclosure/i);
  });

  it('handles scenario, evidence filtering, clarification re-verify, and brief download', async () => {
    const user = userEvent.setup({ delay: null });
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-brief');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(makeSuccessPlan()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<TriageWorkspace />);
    await user.click(screen.getByRole('button', { name: /Caregiver Medication & Symptom Note/i }));
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));

    await waitFor(() => {
      expect(screen.getByText(/CRITICAL — IMMEDIATE ESCALATION/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Security Guard Active/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Reference/i })).toHaveAttribute('href', 'https://open.fda.gov/');

    await user.click(screen.getByRole('button', { name: 'Missing Info' }));
    expect(screen.getByText(/No items recorded under Missing Info/i)).toBeInTheDocument();

    // Re-verify with clarification
    await user.type(screen.getByLabelText(/Provide Missing Details/i), 'Took Warfarin at 8am');
    await user.click(screen.getByRole('button', { name: /Re-Verify Plan/i }));
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Confirm, uncheck, re-check, and export JSON brief
    const checkbox = screen.getByRole('checkbox');
    await user.click(checkbox);
    await user.click(checkbox);
    await user.click(checkbox);
    await user.click(screen.getByRole('button', { name: /Confirm & Export Brief/i }));
    const closeBtn = screen.getByRole('button', { name: /Close confirmation dialog/i });
    expect(closeBtn).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: /Download Action Brief/i })).toHaveFocus();
    await user.tab();
    expect(closeBtn).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm & Export Brief/i })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: /Confirm & Export Brief/i }));
    await user.click(screen.getByRole('button', { name: /Download Action Brief/i }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Verified Action Brief downloaded/i)).toBeInTheDocument();

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  }, 15000);

  it('recovers from API errors, network interruptions, and supports clearing form', async () => {
    const user = userEvent.setup({ delay: null });
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 500 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'RATE_LIMITED',
              message: 'Too many requests',
              recoveryGuidance: 'Wait briefly and retry.',
              retryable: true,
              requestId: 'req-err-1',
            },
          }),
          { status: 429 },
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ invalid: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(<TriageWorkspace />);
    await user.type(screen.getByLabelText(/Messy Notes/i), 'Flooded street near Austin TX');
    await user.type(screen.getByLabelText(/City \/ State/i), 'Austin, TX');
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Network connection interrupted/i);
    });

    await user.click(screen.getByRole('button', { name: /Retry Verification/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to complete triage verification/i);
    });

    await user.click(screen.getByRole('button', { name: /Retry Verification/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Too many requests');
    });

    await user.click(screen.getByRole('button', { name: /Retry Verification/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/unexpected triage plan format/i);
    });

    await user.click(screen.getByRole('button', { name: /Clear Form/i }));
    expect(screen.getByText(/Verified Action Output Will Appear Here/i)).toBeInTheDocument();
    vi.unstubAllGlobals();
  }, 15000);

  it('supports attachment lifecycle, validation alerts, and in-flight request cancellation', async () => {
    const user = userEvent.setup({ delay: null });
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-att');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    render(<TriageWorkspace />);
    await user.type(screen.getByLabelText(/Voice Dictation/i), 'Patient dizzy');
    const fileInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);
    await user.upload(fileInput, new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'rx.png', { type: 'image/png' }));
    await waitFor(() => {
      expect(screen.getByText('rx.png')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /Clear Form/i }));
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-att');

    await user.type(screen.getByLabelText(/Voice Dictation/i), 'Patient dizzy');
    await user.upload(fileInput, [
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'rx2.png', { type: 'image/png' }),
      new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])], 'notice.pdf', {
        type: 'application/pdf',
      }),
    ]);
    await waitFor(() => {
      expect(screen.getByText('rx2.png')).toBeInTheDocument();
      expect(screen.getByText('notice.pdf')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /Remove attachment rx2.png/i }));
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-att');
    await user.click(screen.getByRole('button', { name: /Remove attachment notice.pdf/i }));

    fireEvent.change(fileInput, {
      target: { files: [new File(['bad'], 'bad.exe', { type: 'application/x-msdownload' })] },
    });
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported file format/i);
    });

    const pendingFetch = createAbortPendingFetch();
    vi.stubGlobal('fetch', pendingFetch);
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    await user.click(screen.getByRole('button', { name: /Cancel Request/i }));
    await waitFor(() => {
      expect(screen.getByText(/Verified Action Output Will Appear Here/i)).toBeInTheDocument();
    });

    createSpy.mockRestore();
    revokeSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('prevents stale aborted requests from clobbering newer requests and preserves clarifications on retry', async () => {
    const user = userEvent.setup({ delay: null });
    let firstReject: ((err: Error) => void) | undefined;
    const raceFetch = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((_resolve, reject) => {
            firstReject = reject;
          }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(makeSuccessPlan()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockRejectedValueOnce(new Error('transient error'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(makeSuccessPlan()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    vi.stubGlobal('fetch', raceFetch);

    render(<TriageWorkspace />);
    await user.click(screen.getByRole('button', { name: /Flooded Road & Downed Power Line/i }));
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    await user.click(screen.getByRole('button', { name: /Edit Input \/ Wapas Jao/i }));
    await user.click(screen.getByRole('button', { name: /Caregiver Medication & Symptom Note/i }));
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    const abortErr = new Error('aborted');
    abortErr.name = 'AbortError';
    firstReject?.(abortErr);
    await waitFor(() => {
      expect(screen.getByText(/CRITICAL — IMMEDIATE ESCALATION/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Provide Missing Details/i), 'Last dose at 07:30');
    await user.click(screen.getByRole('button', { name: /Re-Verify Plan/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Retry Verification/i })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /Retry Verification/i }));
    await waitFor(() => {
      expect(raceFetch).toHaveBeenCalledTimes(4);
    });
    const rawBody = (raceFetch.mock.calls[3]?.[1] as RequestInit | undefined)?.body;
    const retryBody = JSON.parse(typeof rawBody === 'string' ? rawBody : '{}') as {
      clarifications?: string;
    };
    expect(retryBody.clarifications).toBe('Last dose at 07:30');

    vi.unstubAllGlobals();
  });

  it('renders non-critical plans without a safety banner and handles non-object error responses', async () => {
    const user = userEvent.setup({ delay: null });
    const nonCriticalPlan: VerifiedActionPlan = {
      ...makeSuccessPlan(),
      requestId: 'req-ui-low',
      riskLevel: 'LOW',
      immediateSafetyBanner: undefined,
      isTestFixtureResponse: false,
      isSyntheticDemo: false,
      promptInjectionBlocked: false,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify('unexpected'), { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(nonCriticalPlan), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<TriageWorkspace />);
    await user.type(screen.getByLabelText(/Messy Notes/i), 'Routine clinic schedule question');
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Unable to complete triage verification/i);
    });

    await user.click(screen.getByRole('button', { name: /Retry Verification/i }));
    await waitFor(() => {
      expect(screen.getByText(/LOW BASELINE RISK/i)).toBeInTheDocument();
    });
    expect(screen.queryByLabelText(/Immediate safety escalation/i)).not.toBeInTheDocument();

    // Empty clarification submission safely no-ops without firing additional fetches
    const clarifyInput = screen.getByLabelText(/Provide Missing Details/i);
    const clarifyForm = clarifyInput.closest('form');
    expect(clarifyForm).not.toBeNull();
    if (clarifyForm) {
      fireEvent.submit(clarifyForm);
    }
    expect(fetchMock).toHaveBeenCalledTimes(2);

    vi.unstubAllGlobals();
  });

  it('submits attachment drafts inside API payload and keeps dialog focus on non-Escape keys', async () => {
    const user = userEvent.setup({ delay: null });
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:att-submit');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(makeSuccessPlan()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<TriageWorkspace />);
    const fileInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);
    await user.upload(
      fileInput,
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'rx.png', {
        type: 'image/png',
      }),
    );
    await waitFor(() => {
      expect(screen.getByText('rx.png')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    await waitFor(() => {
      expect(screen.getByText(/CRITICAL — IMMEDIATE ESCALATION/i)).toBeInTheDocument();
    });

    const sentBody = JSON.parse(
      ((fetchMock.mock.calls[0]?.[1] as RequestInit | undefined)?.body as string | undefined) ?? '{}',
    ) as { attachments?: Array<{ fileName: string; mimeType: string }> };
    expect(sentBody.attachments).toHaveLength(1);
    expect(sentBody.attachments?.[0]?.fileName).toBe('rx.png');

    await user.click(screen.getByRole('button', { name: /Confirm & Export Brief/i }));
    const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
    cancelBtn.focus();
    await user.keyboard('a');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(cancelBtn).toHaveFocus();

    createSpy.mockRestore();
    revokeSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('preserves concurrent/rapid multi-file selections, enforces capacity, and resets synthetic demo on edits', async () => {
    const user = userEvent.setup({ delay: null });
    let blobIndex = 0;
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      blobIndex += 1;
      return `blob:multi-${String(blobIndex)}`;
    });
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(makeSuccessPlan()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(<TriageWorkspace />);
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    const fileInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);

    // 1. Load synthetic demo then edit locationHint -> resets isSyntheticDemo to false
    await user.click(screen.getByRole('button', { name: /Caregiver Medication & Symptom Note/i }));
    const locationInput = screen.getByLabelText(/City \/ State or Area Context/i);
    await user.clear(locationInput);
    await user.type(locationInput, 'Dallas, TX');

    // 2. Upload 1 file, then rapidly trigger 2 more files + partial invalid file
    fireEvent.change(fileInput, {
      target: { files: [new File([pngBytes], 'one.png', { type: 'image/png' })] },
    });
    fireEvent.change(fileInput, {
      target: {
        files: [
          new File([pngBytes], 'two.png', { type: 'image/png' }),
          new File([pdfBytes], 'three.pdf', { type: 'application/pdf' }),
        ],
      },
    });

    await waitFor(() => {
      expect(screen.getByText('one.png')).toBeInTheDocument();
      expect(screen.getByText('two.png')).toBeInTheDocument();
      expect(screen.getByText('three.pdf')).toBeInTheDocument();
    });

    // Overflow upload while 3 files exist rejects additional batch and triggers alert
    fireEvent.change(fileInput, {
      target: { files: [new File([pngBytes], 'four.png', { type: 'image/png' })] },
    });
    await waitFor(() => {
      expect(screen.getByText(/up to 3 files/i)).toHaveAttribute('role', 'alert');
    });

    // Removing two leaves 1 slot used; submitting [partial.png, bad.exe] (1+2<=3) accepts partial.png and alerts bad.exe
    await user.click(screen.getByRole('button', { name: /Remove attachment three.pdf/i }));
    await user.click(screen.getByRole('button', { name: /Remove attachment two.png/i }));
    fireEvent.change(fileInput, {
      target: {
        files: [
          new File([pngBytes], 'partial.png', { type: 'image/png' }),
          new File(['bad'], 'bad.exe', { type: 'application/x-msdownload' }),
        ],
      },
    });
    await waitFor(() => {
      expect(screen.getByText('partial.png')).toBeInTheDocument();
      expect(screen.getByText(/Unsupported file format/i)).toHaveAttribute('role', 'alert');
    });

    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const reqBody = JSON.parse(
      ((fetchMock.mock.calls[0]?.[1] as RequestInit | undefined)?.body as string | undefined) ?? '{}',
    ) as {
      isSyntheticDemo?: boolean;
      attachments?: ReadonlyArray<{ fileName: string }>;
    };
    expect(reqBody.isSyntheticDemo).toBe(false);
    expect(reqBody.attachments?.map((a) => a.fileName)).toEqual(['one.png', 'partial.png']);

    createSpy.mockRestore();
    revokeSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('safely handles empty, HTML, malformed JSON, DOMException AbortError, and 503 API responses', async () => {
    const empty200 = await parseTriageHttpResponse(new Response('', { status: 200 }));
    expect(empty200.status).toBe('error');
    if (empty200.status === 'error') {
      expect(empty200.message).toContain('empty response');
    }

    const malformedJson200 = await parseTriageHttpResponse(
      new Response('{corrupt', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    expect(malformedJson200.status).toBe('error');
    if (malformedJson200.status === 'error') {
      expect(malformedJson200.message).toContain('malformed JSON');
    }

    const html502 = await parseTriageHttpResponse(
      new Response('<html><body>Bad Gateway</body></html>', {
        status: 502,
        headers: { 'Content-Type': 'text/html' },
      }),
    );
    expect(html502.status).toBe('error');
    if (html502.status === 'error') {
      expect(html502.message).not.toContain('<html>');
      expect(html502.message).toContain('HTTP 502');
    }

    const badJson503 = await parseTriageHttpResponse(new Response('{bad-json', { status: 503 }));
    expect(badJson503.status).toBe('error');
    if (badJson503.status === 'error') {
      expect(badJson503.message).toContain('HTTP 503');
    }

    const empty504 = await parseTriageHttpResponse(new Response('   ', { status: 504 }));
    expect(empty504.status).toBe('error');
    if (empty504.status === 'error') {
      expect(empty504.message).toContain('HTTP 504');
      expect(empty504.message).toContain('empty response');
    }

    const domAbortFetch = vi.fn(() => Promise.reject(new DOMException('Request aborted by user', 'AbortError')));
    vi.stubGlobal('fetch', domAbortFetch);
    const user = userEvent.setup({ delay: null });
    render(<TriageWorkspace />);
    await user.type(screen.getByLabelText(/Messy Notes/i), 'Test DOMException abort');
    await user.click(screen.getByRole('button', { name: /Analyze & Verify Actions/i }));
    await waitFor(() => {
      expect(screen.getByText(/Verified Action Output Will Appear Here/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});

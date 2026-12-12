import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { convertFileToDraft, mergeAttachmentDrafts } from '@/features/input-capture/attachment-utils';
import { EvidenceLedger } from '@/features/action-plan/EvidenceLedger';
import { AttachmentDropzone } from '@/features/input-capture/AttachmentDropzone';
import { MAX_INPUT_TEXT_LENGTH } from '@/shared/validation/constants';
import { appendBoundedTranscript } from '@/features/input-capture/voice-transcript';
import { LocationInputControl } from '@/features/input-capture/LocationInputControl';
import { VoiceInputControl } from '@/features/input-capture/VoiceInputControl';

interface MockSpeechResultEvent {
  readonly resultIndex: number;
  readonly results: ReadonlyArray<{
    readonly isFinal: boolean;
    readonly 0: { readonly transcript: string };
  }>;
}

interface MockRecShape {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: MockSpeechResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

describe('AttachmentDropzone, VoiceInputControl, and EvidenceLedger controls', () => {
  it('validates attachments, creates/revokes object URLs, and handles removal', async () => {
    const user = userEvent.setup();
    const createSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview-1');
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    const onError = vi.fn();

    const { rerender } = render(
      <AttachmentDropzone attachments={[]} onAddAttachments={onAdd} onRemoveAttachment={onRemove} onError={onError} />,
    );

    const fileInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);
    const validImg = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'bottle.png', {
      type: 'image/png',
    });
    // Partial failure test runs after real user.upload checks so mock FileList never breaks userEvent.upload
    await user.upload(fileInput, validImg);

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledWith([expect.objectContaining({ fileName: 'bottle.png' })], null);
    });

    rerender(
      <AttachmentDropzone
        attachments={[
          {
            id: 'att-1',
            fileName: 'bottle.png',
            mimeType: 'image/png',
            base64Data: 'iVBORw==',
            sizeBytes: 1024,
            previewUrl: 'blob:preview-1',
          },
          {
            id: 'att-2',
            fileName: 'note.pdf',
            mimeType: 'application/pdf',
            base64Data: 'JVBERi0=',
            sizeBytes: 2048,
          },
        ]}
        onAddAttachments={onAdd}
        onRemoveAttachment={onRemove}
        onError={onError}
      />,
    );

    expect(screen.getByAltText(/Preview of attached evidence bottle.png/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Remove attachment bottle.png/i }));
    expect(onRemove).toHaveBeenCalledWith('att-1');

    // Exceeding MAX_ATTACHMENT_COUNT (3)
    const twoMore = [
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'a.png', { type: 'image/png' }),
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'b.png', { type: 'image/png' }),
    ];
    await user.upload(fileInput, twoMore);
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('up to 3 files'));

    // Partial failure in simultaneous batch (after empty-list check): resets attachments=0 and tests [valid, bad.exe]
    rerender(
      <AttachmentDropzone attachments={[]} onAddAttachments={onAdd} onRemoveAttachment={onRemove} onError={onError} />,
    );
    const validSecond = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'ok.png', {
      type: 'image/png',
    });
    const invalidMixed = new File(['bad'], 'bad.exe', { type: 'application/x-msdownload' });
    fireEvent.change(fileInput, { target: { files: [validSecond, invalidMixed] } });
    await waitFor(() => {
      expect(onAdd).toHaveBeenLastCalledWith(
        [expect.objectContaining({ fileName: 'ok.png' })],
        expect.stringContaining('Unsupported file format'),
      );
    });

    // Empty selection and all-invalid MIME batch directly via change event
    fireEvent.change(fileInput, { target: { files: [] } });
    const badMime = new File(['bad'], 'bad.exe', { type: 'application/x-msdownload' });
    fireEvent.change(fileInput, { target: { files: [badMime] } });
    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(expect.stringContaining('Unsupported file format'));
    });

    await expect(convertFileToDraft(new File(['hi'], 'bad.exe', { type: 'application/x-msdownload' }))).rejects.toThrow(
      /Unsupported file format/i,
    );
    await expect(convertFileToDraft(new File([], 'empty.png', { type: 'image/png' }))).rejects.toThrow(
      /between 1 byte and 4 MB/i,
    );

    const longName = `${'very-long-caregiver-medication-photo-filename-'.repeat(2)}v1.png`;
    const firstDraft = await convertFileToDraft(
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], longName, { type: 'image/png' }),
    );
    const secondDraft = await convertFileToDraft(
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], longName, { type: 'image/png' }),
    );
    expect(firstDraft.id.length).toBeLessThanOrEqual(64);
    expect(firstDraft.id).not.toBe(secondDraft.id);
    createSpy.mockRestore();
  });

  it('supports mocked browser SpeechRecognition start, transcript capture, and stop', async () => {
    const user = userEvent.setup();
    const stopMock = vi.fn();
    const startMock = vi.fn();

    const instance: MockRecShape = {
      continuous: false,
      interimResults: false,
      lang: 'en-US',
      onresult: null,
      onerror: null,
      onend: null,
      start: startMock,
      stop: stopMock,
    };

    function MockSpeechRecognition() {
      return instance;
    }

    vi.stubGlobal('SpeechRecognition', MockSpeechRecognition);
    const onTranscriptChange = vi.fn();
    render(<VoiceInputControl transcript="" onTranscriptChange={onTranscriptChange} />);

    await user.click(screen.getByRole('button', { name: /Start Voice Dictation/i }));
    expect(startMock).toHaveBeenCalledTimes(1);

    if (instance.onresult) {
      instance.onresult({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'Shortness of breath' } }],
      });
    }
    expect(onTranscriptChange).toHaveBeenCalledWith('Shortness of breath');

    await user.click(screen.getByRole('button', { name: /Stop Dictation/i }));
    expect(stopMock).toHaveBeenCalledTimes(1);

    // Trigger error and end callbacks
    await user.click(screen.getByRole('button', { name: /Start Voice Dictation/i }));
    act(() => {
      instance.onerror?.();
    });
    expect(screen.getByText(/Microphone dictation error/i)).toBeInTheDocument();
    act(() => {
      instance.onend?.();
    });
    vi.unstubAllGlobals();

    // Synchronous start() failure degrades gracefully
    const failingStart = vi.fn(() => {
      throw new Error('Permission denied');
    });
    function ThrowingSpeechRecognition() {
      return { ...instance, start: failingStart };
    }
    vi.stubGlobal('SpeechRecognition', ThrowingSpeechRecognition);
    render(<VoiceInputControl transcript="" onTranscriptChange={onTranscriptChange} />);
    const startButtons = screen.getAllByRole('button', { name: /Start Voice Dictation/i });
    expect(startButtons[0]).toBeDefined();
    if (startButtons[0]) {
      await user.click(startButtons[0]);
    }
    expect(screen.getByText(/Microphone permission denied or unavailable/i)).toBeInTheDocument();
    vi.unstubAllGlobals();

    // Unavailable SpeechRecognition fallback rendering
    render(<VoiceInputControl transcript="Typed memo" onTranscriptChange={onTranscriptChange} />);
    expect(screen.getByRole('button', { name: /Mic Unavailable/i })).toBeDisabled();
  });

  it('renders empty state and verified/unverified icons in EvidenceLedger', () => {
    const { rerender } = render(<EvidenceLedger records={[]} />);
    expect(screen.getByText(/No specific medication, weather, or civic rule claims/i)).toBeInTheDocument();

    rerender(
      <EvidenceLedger
        records={[
          {
            claimId: 'v1',
            claimValue: 'Austin, TX',
            sourceId: 'nws',
            sourceName: 'NWS',
            sourceType: 'LIVE_PUBLIC_API',
            retrievedAt: '2026-11-28T00:00:00.000Z',
            verificationStatus: 'VERIFIED',
            freshnessStatus: 'LIVE',
            finding: 'Clear',
            conflicts: [],
            missingEvidence: [],
          },
          {
            claimId: 'u1',
            claimValue: 'Unknown',
            sourceId: 'fda',
            sourceName: 'OpenFDA',
            sourceType: 'UNAVAILABLE_FALLBACK',
            retrievedAt: 'not-a-timestamp',
            verificationStatus: 'UNVERIFIED',
            freshnessStatus: 'UNAVAILABLE',
            finding: 'Unavailable',
            conflicts: [],
            missingEvidence: [],
          },
        ]}
      />,
    );
    expect(screen.getByText('Austin, TX')).toBeInTheDocument();
    expect(screen.getByText('Unknown')).toBeInTheDocument();
    expect(screen.getByText('not-a-timestamp')).toBeInTheDocument();
  });

  it('handles FileReader read errors, non-Error attachment throws, SSR snapshot, webkitSpeechRecognition, and unmount stop', async () => {
    const user = userEvent.setup({ delay: null });

    class FailingFileReader {
      result: string | ArrayBuffer | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.onerror?.();
      }
    }
    vi.stubGlobal('FileReader', FailingFileReader);
    await expect(
      convertFileToDraft(new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'err.png', { type: 'image/png' })),
    ).rejects.toThrow(/Unable to read file err.png/i);

    const onError = vi.fn();
    render(
      <AttachmentDropzone attachments={[]} onAddAttachments={vi.fn()} onRemoveAttachment={vi.fn()} onError={onError} />,
    );
    await user.click(screen.getByRole('button', { name: /Attach Evidence File/i }));
    const hiddenInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);
    fireEvent.change(hiddenInput, {
      target: {
        files: [new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'err2.png', { type: 'image/png' })],
      },
    });
    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(expect.stringContaining('Unable to read file err2.png'));
    });
    vi.unstubAllGlobals();

    // Server-side render snapshot of VoiceInputControl hits useSyncExternalStore server branch
    const ssrHtml = renderToString(<VoiceInputControl transcript="" onTranscriptChange={vi.fn()} />);
    expect(ssrHtml).toContain('Mic Unavailable');

    // webkitSpeechRecognition fallback, non-final results, and unmount stop()
    const stopMock = vi.fn();
    const rec: MockRecShape = {
      continuous: false,
      interimResults: false,
      lang: 'en-US',
      onresult: null,
      onerror: null,
      onend: null,
      start: vi.fn(),
      stop: stopMock,
    };
    vi.stubGlobal('webkitSpeechRecognition', function MockWebkit() {
      return rec;
    });
    const onTranscript = vi.fn();
    const { unmount } = render(<VoiceInputControl transcript="" onTranscriptChange={onTranscript} />);
    await user.click(screen.getByRole('button', { name: /Start Voice Dictation/i }));
    act(() => {
      rec.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: false, 0: { transcript: 'interim' } }],
      });
    });
    expect(onTranscript).not.toHaveBeenCalled();
    unmount();
    expect(stopMock).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('bounds rapid speech recognition and manual transcript edits without dropping prior words', async () => {
    const user = userEvent.setup({ delay: null });
    expect(appendBoundedTranscript('Patient took aspirin', 'and warfarin')).toEqual({
      next: 'Patient took aspirin and warfarin',
      truncated: false,
    });
    expect(appendBoundedTranscript('Existing ', '   ')).toEqual({
      next: 'Existing ',
      truncated: false,
    });
    expect(appendBoundedTranscript('A'.repeat(10), 'BCDE', 12)).toEqual({
      next: `${'A'.repeat(10)} B`,
      truncated: true,
    });

    const instance: MockRecShape = {
      continuous: false,
      interimResults: false,
      lang: 'en-US',
      onresult: null,
      onerror: null,
      onend: null,
      start: vi.fn(),
      stop: vi.fn(),
    };
    vi.stubGlobal('SpeechRecognition', function MockSpeech() {
      return instance;
    });

    const initialNearLimit = 'a'.repeat(MAX_INPUT_TEXT_LENGTH - 12);
    const onTranscript = vi.fn();
    render(<VoiceInputControl transcript={initialNearLimit} onTranscriptChange={onTranscript} />);
    await user.click(screen.getByRole('button', { name: /Start Voice Dictation/i }));

    act(() => {
      instance.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'word1' } }],
      });
      instance.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'overflowspeech' } }],
      });
    });

    const secondCall = onTranscript.mock.calls[1]?.[0] as string | undefined;
    expect(onTranscript).toHaveBeenCalledTimes(2);
    expect(secondCall).toHaveLength(MAX_INPUT_TEXT_LENGTH);
    expect(secondCall).toContain('word1');
    expect(screen.getByText(/extra speech was truncated/i)).toBeInTheDocument();

    const textarea = screen.getByLabelText(/Voice Dictation \/ Spoken Transcript/i);
    fireEvent.change(textarea, { target: { value: 'z'.repeat(MAX_INPUT_TEXT_LENGTH + 25) } });
    expect(onTranscript).toHaveBeenLastCalledWith('z'.repeat(MAX_INPUT_TEXT_LENGTH));
    vi.unstubAllGlobals();
  });

  it('uses getRandomValues ID fallback when randomUUID is missing and disambiguates EvidenceLedger keys', async () => {
    const cryptoMock = {
      getRandomValues: vi.fn((buf: Uint8Array) => {
        buf.fill(0xab);
        return buf;
      }),
    };
    vi.stubGlobal('crypto', cryptoMock);
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:fallback');

    const draft = await convertFileToDraft(
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'id.png', { type: 'image/png' }),
    );
    expect(draft.id).toMatch(/^att-(ab)+$/);
    vi.unstubAllGlobals();

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <EvidenceLedger
        records={[
          {
            claimId: 'fda-warfarin',
            claimValue: 'Warfarin',
            sourceId: 'openfda-drug-label',
            sourceName: 'OpenFDA',
            sourceType: 'LIVE_PUBLIC_API',
            retrievedAt: '2026-11-28T00:00:00.000Z',
            verificationStatus: 'VERIFIED',
            freshnessStatus: 'LIVE',
            finding: 'Label check 1',
            conflicts: [],
            missingEvidence: [],
          },
          {
            claimId: 'fda-warfarin',
            claimValue: 'Warfarin',
            sourceId: 'openfda-drug-label',
            sourceName: 'OpenFDA',
            sourceType: 'LIVE_PUBLIC_API',
            retrievedAt: '2026-11-28T00:00:00.000Z',
            verificationStatus: 'VERIFIED',
            freshnessStatus: 'LIVE',
            finding: 'Label check 2',
            conflicts: [],
            missingEvidence: [],
          },
        ]}
      />,
    );
    expect(screen.getByText('Label check 1')).toBeInTheDocument();
    expect(screen.getByText('Label check 2')).toBeInTheDocument();
    const keyErrors = errorSpy.mock.calls.filter((args) => String(args[0]).includes('same key'));
    expect(keyErrors).toHaveLength(0);
    errorSpy.mockRestore();

    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const makeDraft = (id: string) => ({
      id,
      fileName: `${id}.png`,
      mimeType: 'image/png' as const,
      base64Data: 'iVBORw==',
      sizeBytes: 64,
      previewUrl: `blob:${id}`,
    });
    const merged = mergeAttachmentDrafts(
      [makeDraft('a'), makeDraft('b')],
      [makeDraft('b'), makeDraft('c'), makeDraft('d')],
    );
    expect(merged.next.map((item) => item.id)).toEqual(['a', 'b', 'c']);
    expect(merged.error).toContain('up to 3 files');
    expect(revokeSpy).toHaveBeenCalledWith('blob:b');
    expect(revokeSpy).toHaveBeenCalledWith('blob:d');
    revokeSpy.mockRestore();
  });

  it('captures live GPS coordinates, maps geolocation errors, and cancels stale requests on manual edits', async () => {
    const ssrHtml = renderToString(<LocationInputControl locationHint="" onChangeLocation={vi.fn()} />);
    expect(ssrHtml).toContain('GPS Unavailable (Type Area)');

    const unsupported = render(<LocationInputControl locationHint="" onChangeLocation={vi.fn()} />);
    expect(screen.getByRole('button', { name: /GPS Unavailable \(Type Area\)/i })).toBeDisabled();
    unsupported.unmount();

    const pendingCallbacks: Array<{
      onSuccess: PositionCallback;
      onError?: PositionErrorCallback | null | undefined;
      options?: PositionOptions | undefined;
    }> = [];
    const getCurrentPositionMock = vi.fn(
      (onSuccess: PositionCallback, onError?: PositionErrorCallback | null, options?: PositionOptions) => {
        pendingCallbacks.push({ onSuccess, onError, options });
      },
    );

    const originalGeoDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation');
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: getCurrentPositionMock },
    });

    try {
      const user = userEvent.setup();
      const onChangeLocation = vi.fn();
      const { rerender, unmount } = render(
        <LocationInputControl locationHint="" onChangeLocation={onChangeLocation} />,
      );

      const useBtn = screen.getByRole('button', { name: /Use Live Location/i });
      expect(useBtn).toBeEnabled();
      await user.click(useBtn);

      expect(screen.getByRole('button', { name: /Detecting Location\.\.\./i })).toBeDisabled();
      expect(pendingCallbacks).toHaveLength(1);
      expect(pendingCallbacks[0]?.options).toEqual({
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 60_000,
      });

      act(() => {
        pendingCallbacks[0]?.onSuccess({
          coords: { latitude: 30.26724, longitude: -97.74312 } as GeolocationCoordinates,
          timestamp: Date.now(),
          toJSON: () => ({}),
        });
      });

      expect(onChangeLocation).toHaveBeenCalledWith('30.2672, -97.7431');
      expect(screen.getByText(/Live coordinates captured \(30\.2672, -97\.7431\)/i)).toBeInTheDocument();

      // Error mappings: 1 (permission denied), 2 (position unavailable), 3 (timeout), fallback (99)
      for (const [code, snippet] of [
        [1, /Location permission denied/i],
        [2, /Live GPS position is unavailable right now/i],
        [3, /Live location request timed out/i],
        [99, /Unable to retrieve live location/i],
      ] as const) {
        await user.click(screen.getByRole('button', { name: /Use Live Location/i }));
        const latest = pendingCallbacks.at(-1);
        act(() => {
          latest?.onError?.({
            code,
            message: 'geo error',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          });
        });
        expect(screen.getByText(snippet)).toBeInTheDocument();
      }

      // Manual edit cancels in-flight success and error callbacks cleanly
      await user.click(screen.getByRole('button', { name: /Use Live Location/i }));
      const canceledForSuccess = pendingCallbacks.at(-1);
      rerender(<LocationInputControl locationHint="" onChangeLocation={onChangeLocation} />);
      fireEvent.change(screen.getByLabelText(/City \/ State/i), { target: { value: 'Austin, TX' } });
      expect(onChangeLocation).toHaveBeenCalledWith('Austin, TX');
      onChangeLocation.mockClear();

      act(() => {
        canceledForSuccess?.onSuccess({
          coords: { latitude: 29.7604, longitude: -95.3698 } as GeolocationCoordinates,
          timestamp: Date.now(),
          toJSON: () => ({}),
        });
      });
      expect(onChangeLocation).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: /Use Live Location/i }));
      const canceledForError = pendingCallbacks.at(-1);
      fireEvent.change(screen.getByLabelText(/City \/ State/i), { target: { value: 'Dallas, TX' } });
      act(() => {
        canceledForError?.onError?.({
          code: 1,
          message: 'denied late',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        });
      });
      expect(screen.queryByText(/Location permission denied/i)).not.toBeInTheDocument();

      unmount();

      // Dynamic disappearance between render and click falls back gracefully
      render(<LocationInputControl locationHint="" onChangeLocation={onChangeLocation} />);
      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: undefined,
      });
      fireEvent.click(screen.getByRole('button', { name: /Use Live Location/i }));
      expect(screen.getByText(/Browser geolocation is unavailable/i)).toBeInTheDocument();
    } finally {
      if (originalGeoDescriptor) {
        Object.defineProperty(navigator, 'geolocation', originalGeoDescriptor);
      } else {
        Reflect.deleteProperty(navigator, 'geolocation');
      }
    }
  });
});

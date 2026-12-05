import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { convertFileToDraft } from '@/features/input-capture/attachment-utils';
import { EvidenceLedger } from '@/features/action-plan/EvidenceLedger';
import { AttachmentDropzone } from '@/features/input-capture/AttachmentDropzone';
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
      <AttachmentDropzone
        attachments={[]}
        onAddAttachment={onAdd}
        onRemoveAttachment={onRemove}
        onError={onError}
      />,
    );

    const fileInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);
    const validImg = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'bottle.png', {
      type: 'image/png',
    });
    await user.upload(fileInput, validImg);

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledTimes(1);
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
        onAddAttachment={onAdd}
        onRemoveAttachment={onRemove}
        onError={onError}
      />,
    );

    expect(screen.getByAltText(/Preview of attached evidence bottle.png/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Remove attachment bottle.png/i }));
    expect(onRemove).toHaveBeenCalledWith('att-1');

    // Exceeding MAX_ATTACHMENTS_COUNT (3)
    const threeMore = [
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'a.png', { type: 'image/png' }),
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'b.png', { type: 'image/png' }),
    ];
    await user.upload(fileInput, threeMore);
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('up to 3 files'));

    // Empty selection and invalid MIME directly via change event
    fireEvent.change(fileInput, { target: { files: [] } });
    const badMime = new File(['bad'], 'bad.exe', { type: 'application/x-msdownload' });
    fireEvent.change(fileInput, { target: { files: [badMime] } });
    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(expect.stringContaining('Unsupported file format'));
    });

    await expect(
      convertFileToDraft(new File(['hi'], 'bad.exe', { type: 'application/x-msdownload' })),
    ).rejects.toThrow(/Unsupported file format/i);
    await expect(
      convertFileToDraft(new File([], 'empty.png', { type: 'image/png' })),
    ).rejects.toThrow(/between 1 byte and 4 MB/i);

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
    expect(
      screen.getByText(/No specific medication, weather, or civic rule claims/i),
    ).toBeInTheDocument();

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
      convertFileToDraft(
        new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'err.png', { type: 'image/png' }),
      ),
    ).rejects.toThrow(/Unable to read file err.png/i);

    const onError = vi.fn();
    render(
      <AttachmentDropzone
        attachments={[]}
        onAddAttachment={vi.fn()}
        onRemoveAttachment={vi.fn()}
        onError={onError}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Attach Evidence File/i }));
    const hiddenInput = screen.getByLabelText(/Attach photo, PDF document, or audio clip/i);
    fireEvent.change(hiddenInput, {
      target: {
        files: [
          new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'err2.png', { type: 'image/png' }),
        ],
      },
    });
    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(expect.stringContaining('Unable to read file err2.png'));
    });
    vi.unstubAllGlobals();

    // Server-side render snapshot of VoiceInputControl hits useSyncExternalStore server branch
    const ssrHtml = renderToString(
      <VoiceInputControl transcript="" onTranscriptChange={vi.fn()} />,
    );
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
    const { unmount } = render(
      <VoiceInputControl transcript="" onTranscriptChange={onTranscript} />,
    );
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
});

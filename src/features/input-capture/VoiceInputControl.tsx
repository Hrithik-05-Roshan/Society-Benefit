'use client';

import { Mic, MicOff } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { MAX_INPUT_TEXT_LENGTH } from '@/shared/validation/constants';
import { appendBoundedTranscript, extractFinalTranscript, type SpeechRecognitionLike } from './voice-transcript';

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

function getSpeechConstructor(): (new () => SpeechRecognitionLike) | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition;
}

const emptySubscribe = () => () => undefined;

function startRecognition(params: {
  readonly SpeechCtor: new () => SpeechRecognitionLike;
  readonly onFinalText: (addition: string) => void;
  readonly onError: () => void;
  readonly onEnd: () => void;
}): SpeechRecognitionLike {
  const instance = new params.SpeechCtor();
  instance.continuous = true;
  instance.interimResults = false;
  instance.lang = 'en-US';
  instance.onresult = (event) => {
    const addition = extractFinalTranscript(event);
    if (addition.length > 0) {
      params.onFinalText(addition);
    }
  };
  instance.onerror = params.onError;
  instance.onend = params.onEnd;
  instance.start();
  return instance;
}

function getDictationButtonLabel(isListening: boolean, speechSupported: boolean): string {
  if (isListening) {
    return 'Stop Dictation';
  }
  return speechSupported ? 'Start Voice Dictation' : 'Mic Unavailable (Use Text)';
}

function VoiceHeaderBar(props: {
  readonly isListening: boolean;
  readonly speechSupported: boolean;
  readonly onToggle: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor="voice-transcript-input" className="text-sm font-semibold text-slate-900">
        Voice Dictation / Spoken Transcript (Optional)
      </label>
      <button
        type="button"
        onClick={props.onToggle}
        disabled={!props.speechSupported}
        aria-pressed={props.isListening}
        className="inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.isListening ? (
          <MicOff className="h-4 w-4 text-red-700" aria-hidden="true" />
        ) : (
          <Mic className="h-4 w-4 text-blue-700" aria-hidden="true" />
        )}
        {getDictationButtonLabel(props.isListening, props.speechSupported)}
      </button>
    </div>
  );
}

function beginSpeechSession(params: {
  readonly SpeechCtor: new () => SpeechRecognitionLike;
  readonly transcriptRef: React.RefObject<string>;
  readonly onTranscriptChange: (next: string) => void;
  readonly setIsListening: (val: boolean) => void;
  readonly setStatusMessage: (msg: string) => void;
}): SpeechRecognitionLike | null {
  try {
    const instance = startRecognition({
      SpeechCtor: params.SpeechCtor,
      onFinalText: (addition) => {
        const { next, truncated } = appendBoundedTranscript(params.transcriptRef.current, addition);
        params.transcriptRef.current = next;
        params.onTranscriptChange(next);
        if (truncated) {
          params.setStatusMessage(
            `Transcript reached the ${String(MAX_INPUT_TEXT_LENGTH)}-character limit; extra speech was truncated.`,
          );
        }
      },
      onError: () => {
        params.setIsListening(false);
        params.setStatusMessage('Microphone dictation error. You can type directly below.');
      },
      onEnd: () => {
        params.setIsListening(false);
      },
    });
    params.setIsListening(true);
    params.setStatusMessage('Listening for voice input. Press Stop Dictation when finished.');
    return instance;
  } catch {
    params.setIsListening(false);
    params.setStatusMessage('Microphone permission denied or unavailable; type directly below.');
    return null;
  }
}

function useVoiceDictation(transcript: string, onTranscriptChange: (next: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef(transcript);
  const speechSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechConstructor()),
    () => false,
  );

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);
  useEffect(() => () => recognitionRef.current?.stop(), []);

  function toggleListening() {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setStatusMessage('Voice dictation stopped.');
      return;
    }
    const SpeechCtor = getSpeechConstructor();
    if (!SpeechCtor) {
      setStatusMessage('Browser voice dictation is unavailable; type in the transcript box.');
      return;
    }
    recognitionRef.current = beginSpeechSession({
      SpeechCtor,
      transcriptRef,
      onTranscriptChange,
      setIsListening,
      setStatusMessage,
    });
  }

  return { isListening, statusMessage, speechSupported, toggleListening };
}

export function VoiceInputControl(props: {
  readonly transcript: string;
  readonly onTranscriptChange: (next: string) => void;
}) {
  const voice = useVoiceDictation(props.transcript, props.onTranscriptChange);
  return (
    <div className="space-y-2">
      <VoiceHeaderBar
        isListening={voice.isListening}
        speechSupported={voice.speechSupported}
        onToggle={voice.toggleListening}
      />
      <textarea
        id="voice-transcript-input"
        rows={2}
        maxLength={MAX_INPUT_TEXT_LENGTH}
        value={props.transcript}
        onChange={(e) => {
          props.onTranscriptChange(e.target.value.slice(0, MAX_INPUT_TEXT_LENGTH));
        }}
        placeholder="Speak using Start Voice Dictation or type/paste a voice memo transcript here..."
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500"
      />
      {voice.statusMessage && (
        <p className="text-xs text-slate-700" aria-live="polite">
          {voice.statusMessage}
        </p>
      )}
    </div>
  );
}

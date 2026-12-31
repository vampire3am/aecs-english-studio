'use client';
import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ACCENT_OPTIONS, readAccent, writeAccent, type AccentCode } from '@/lib/accent';
type Speech = {
  start(): void;
  stop(): void;
  abort(): void;
  lang: string;
  onresult: (event: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
};
export default function Dictate({
  insert,
  busy,
}: {
  insert: (value: string) => void;
  busy: boolean;
}) {
  const rec = useRef<Speech | null>(null);
  const [state, set] = useState('');
  const [accent, setAccent] = useState<AccentCode>(() => readAccent());
  useEffect(
    () => () => {
      rec.current?.abort();
      rec.current = null;
    },
    [],
  );
  const start = () => {
    if (rec.current) {
      rec.current.stop();
      return;
    }
    const w = window as Window & {
      SpeechRecognition?: new () => Speech;
      webkitSpeechRecognition?: new () => Speech;
    };
    const Engine = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Engine) {
      set('Dictation is unavailable in this browser. Type your question instead.');
      return;
    }
    if (
      !confirm(
        'Your browser may send audio to its speech service. You can edit the transcript before sending. Continue?',
      )
    )
      return;
    try {
      const r = new Engine();
      r.lang = accent;
      rec.current = r;
      r.onresult = (e) => {
        if (rec.current === r) insert(e.results[0][0].transcript);
      };
      r.onerror = () =>
        set('Could not hear you. Check microphone permissions or type your message.');
      r.onend = () => {
        rec.current = null;
        set((old) => (old === 'Listening' ? '' : old));
      };
      r.start();
      set('Listening');
    } catch {
      set('Could not start the microphone.');
      rec.current = null;
    }
  };
  return (
    <>
      <select
        aria-label="Speech recognition accent"
        value={accent}
        disabled={busy}
        onChange={(e) => {
          const next = e.target.value as AccentCode;
          setAccent(next);
          writeAccent(next);
        }}
      >
        {ACCENT_OPTIONS.map((o) => (
          <option key={o.code} value={o.code}>
            {o.label}
          </option>
        ))}
      </select>
      <button type="button" className="quiet" disabled={busy} onClick={start}>
        {state === 'Listening' ? (
          <>
            <Square />
            Stop
          </>
        ) : (
          <>
            <Mic />
            Dictate
          </>
        )}
      </button>
      {state && <small role="status">{state}</small>}
    </>
  );
}

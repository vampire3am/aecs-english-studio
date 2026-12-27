'use client';
import { useEffect, useRef, useState } from 'react';
export function Playback({ source, limit }: { source: string; limit: number }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [plays, set] = useState(0),
    [busy, wait] = useState(false),
    [error, warn] = useState('');
  return limit ? (
    <div>
      <audio
        ref={audio}
        src={source}
        onEnded={() => wait(false)}
        onError={() => {
          wait(false);
          warn('Unable to play the recording.');
        }}
      />
      <button
        className="quiet"
        disabled={busy || plays >= limit}
        onClick={async () => {
          if (!audio.current) return;
          wait(true);
          try {
            await audio.current.play();
            set((n) => n + 1);
          } catch {
            wait(false);
            warn('Check device playback and retry.');
          }
        }}
      >
        {busy ? 'Playing…' : 'Play recording'} · {limit - plays} left
      </button>
      <span role="status">{error}</span>
    </div>
  ) : (
    <audio controls aria-label="Question recording" src={source} />
  );
}
export function Recorder() {
  const recorder = useRef<MediaRecorder | null>(null),
    clip = useRef(''),
    alive = useRef(true);
  const [busy, wait] = useState(false),
    [playing, set] = useState(false),
    [url, save] = useState(''),
    [error, warn] = useState('');
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
      URL.revokeObjectURL(clip.current);
    };
  }, []);
  async function start() {
    if (playing) {
      recorder.current?.stop();
      return;
    }
    wait(true);
    warn('');
    let stream: MediaStream | undefined;
    try {
      if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) throw Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        clearTimeout(timer);
        r.stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        URL.revokeObjectURL(clip.current);
        clip.current = URL.createObjectURL(new Blob(chunks, { type: r.mimeType }));
        save(clip.current);
        set(false);
      };
      r.start();
      set(true);
      const timer = setTimeout(() => {
        if (r.state === 'recording') r.stop();
      }, 120000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      warn('Microphone unavailable. You can type your transcript.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="line">
      <p>
        Listen back privately. Up to two minutes stay on this device and are discarded when you
        leave this question.
      </p>
      <button disabled={busy} className="quiet" onClick={start}>
        {playing ? 'Stop recording' : 'Record for myself'}
      </button>
      {url && <audio className="mt-3" aria-label="Your recording" controls src={url} />}
      <span role="status">{error}</span>
    </section>
  );
}

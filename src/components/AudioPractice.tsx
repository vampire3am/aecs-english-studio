'use client';
import type { Mark } from '@/data/journey';
import { AudioResult } from './AudioResult';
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
export function Recorder({ task }: { task?: string }) {
  const [report, show] = useState<Mark['acoustic']>();
  async function assess() {
    if (
      !task ||
      !confirm(
        'Send this recording to Google Gemini for pronunciation analysis? Gemini analyses the audio twice. The studio saves scores and short sound estimates without storing audio.',
      )
    )
      return;
    wait(true);
    warn('');
    try {
      const bytes = await (await fetch(url)).arrayBuffer();
      const decoder = new OfflineAudioContext(1, 1, 16000);
      const audio = await decoder.decodeAudioData(bytes);
      if (audio.duration > 30) throw Error('Record a shorter clip of up to 30 seconds.');
      const samples = audio.getChannelData(0);
      const pcm = new DataView(new ArrayBuffer(samples.length * 2));
      samples.forEach((s, i) => pcm.setInt16(i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
      const data = new Uint8Array(pcm.buffer);
      let binary = '';
      for (let i = 0; i < data.length; i += 8192)
        binary += String.fromCharCode(...data.subarray(i, i + 8192));
      const res = await fetch('/api/pronunciation', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key: task, consent: true, pcm: btoa(binary) }),
      });
      const value = await res.json();
      if (!res.ok) throw Error(value.error);
      show(value);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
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
      const candidates = [
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m));
      const r = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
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
      const timer = setTimeout(
        () => {
          if (r.state === 'recording') r.stop();
        },
        task ? 29500 : 120000,
      );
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
        Playback stays local unless you choose to send audio.{' '}
        {task
          ? 'Record up to 30 seconds for one optional Gemini assessment. Scores are approximate. Start a new attempt to assess another recording.'
          : 'Record up to two minutes for playback. Feedback uses your transcript only. Pronunciation is not scored.'}
      </p>
      <button disabled={busy || !!report} className="quiet" onClick={start}>
        {playing ? 'Stop recording' : 'Record for myself'}
      </button>
      {url && <audio className="mt-3" aria-label="Your recording" controls src={url} />}
      {task && url && !playing && !report && (
        <button className="quiet" disabled={busy} onClick={assess}>
          Send for pronunciation feedback
        </button>
      )}
      <p role="status">
        {error ||
          (report ? 'Gemini practice estimate · Submit your answer to save this to progress.' : '')}
      </p>
      {report && <AudioResult report={report} />}
    </section>
  );
}

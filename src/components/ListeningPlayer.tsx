'use client';
import { useEffect, useState, useRef } from 'react';
async function loadPiece(key: string, part: number, piece: number, signal: AbortSignal) {
  for (let tries = 0; tries < 36; tries++) {
    const res = await fetch('/api/academic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'clip', key, part, piece }),
      signal,
    });
    if ((res.status === 503 || res.status === 429) && tries < 2) {
      await new Promise((resolve) => setTimeout(resolve, tries ? 60000 : 15000));
      continue;
    }
    if (res.status === 202) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      continue;
    }
    if (!res.ok || res.headers.get('content-type') !== 'audio/mpeg')
      throw Error('Recording unavailable');
    return { data: await res.arrayBuffer(), count: Number(res.headers.get('X-Clip-Count')) };
  }
  throw Error('Audio timeout');
}

export default function ListeningPlayer({
  paper,
  part,
  played,
  disabled,
  claim,
}: {
  paper: string;
  part: number;
  played: number[];
  disabled: boolean;
  claim: () => void;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [files, set] = useState<Record<number, string>>({});
  const [playing, play] = useState<number | null>(null);
  const [failed, fail] = useState<number[]>([]);
  const [attempt, retry] = useState(0);
  const cache = useRef(new Map<number, string>());
  const history = useRef(played);
  useEffect(() => {
    history.current = played;
  }, [played]);
  useEffect(() => {
    const urls = cache.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController(),
      signal = controller.signal;
    async function preload() {
      for (const n of [part, ...[0, 1, 2, 3].filter((x) => x !== part)]) {
        if (signal.aborted) return;
        if (history.current.includes(n) || cache.current.has(n)) continue;
        try {
          const head = await loadPiece(paper, n, 0, signal);
          const rest = await Promise.all(
            Array.from({ length: head.count - 1 }, (_, i) => loadPiece(paper, n, i + 1, signal)),
          );
          if (signal.aborted) return;
          const url = URL.createObjectURL(
            new Blob(
              [head, ...rest].map((c) => c.data),
              { type: 'audio/mpeg' },
            ),
          );
          cache.current.set(n, url);
          set((old) => ({ ...old, [n]: url }));
        } catch {
          if (!signal.aborted) fail((old) => [...old, n]);
        }
      }
    }
    void preload();
    return () => controller.abort();
  }, [paper, part, attempt]);
  const used = played.includes(part),
    broken = failed.includes(part) && !files[part];
  return (
    <div className="listenStrip">
      <audio
        ref={audio}
        preload="auto"
        src={files[playing ?? part]}
        onEnded={() => play(null)}
        onError={() => {
          if (playing !== null) play(null);
        }}
      />
      <div>
        <strong>Sarah &amp; James</strong>
        <small>Part {part + 1} · One playback</small>
      </div>
      <button
        className="btn"
        disabled={disabled || used || playing !== null || (!files[part] && !broken)}
        onClick={() => {
          if (broken) {
            fail([]);
            retry((n) => n + 1);
            return;
          }
          const player = audio.current;
          if (!player) return;
          play(part);
          player
            .play()
            .then(claim)
            .catch(() => {
              play(null);
              player.load();
            });
        }}
      >
        {playing !== null
          ? 'Playing part ' + (playing + 1)
          : used
            ? 'Played'
            : broken
              ? 'Retry audio'
              : files[part]
                ? 'Play once'
                : 'Loading audio…'}
      </button>
    </div>
  );
}

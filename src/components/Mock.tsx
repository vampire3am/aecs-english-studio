'use client';
import { useState, useEffect, useRef } from 'react';
import { post } from './request';
import { sections, durations, overall, boundaries, type View } from '@/data/mock';
import Link from 'next/link';
import StudioHeader from './StudioHeader';
import ListeningPlayer from './ListeningPlayer';
import { useRouter } from 'next/navigation';
const api = (data: object) => post<View>(data, 'academic', AbortSignal.timeout(115000));
export default function Mock({
  attempts,
  ready,
}: {
  ready: { id: number; block: View['blocks'][number] } | null;
  attempts: { key: string; day: string; done: number }[];
}) {
  const router = useRouter();
  const [v, set] = useState<View>(),
    [busy, wait] = useState(''),
    [error, warn] = useState('');
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);
  const [empty, markEmpty] = useState(false);
  const fast = !!ready && !empty && !v;
  const requestKey = useRef('');
  const running = v && v.section < 4 && v.blocks.length ? v.key : '';
  useEffect(() => {
    if (!running) return;
    let stopped = false;
    async function fill() {
      // Leave an unused paper ready without holding up the timer, audio or saves.
      let failures = 0;
      while (!stopped) {
        try {
          const result = await post<{ more: boolean }>(
            { action: 'stock', key: running },
            'academic',
            AbortSignal.timeout(115000),
          );
          if (!result.more) break;
          failures = 0;
        } catch {
          if (++failures > 2) break;
          await new Promise((resolve) => setTimeout(resolve, 125000));
        }
      }
    }
    const timer = setTimeout(() => void fill(), 15000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [running]);
  async function open(key?: string, begin = false) {
    if (lock.current) return;
    lock.current = true;
    warn('');
    wait('Opening paper…');
    try {
      if (begin && ready) {
        requestKey.current ||= crypto.randomUUID();
        set({
          key: requestKey.current,
          section: 0,
          ready: 9,
          blocks: [ready.block],
          draft: Array(40).fill(''),
          played: [],
          reviews: [],
          remaining: 0,
          revision: 1,
        });
        const active = await api({ action: 'begin', key: requestKey.current, paper: ready.id });
        requestKey.current = '';
        set(active);
        return;
      }
      let paper = await api(key ? { key, action: 'load' } : { action: 'create' });
      set(paper);
      let retries = 0;
      while (mounted.current && paper.ready < 9) {
        wait(
          'Preparing ' +
            sections[boundaries.findIndex((n) => n > paper.ready) - 1] +
            ' · ' +
            (paper.ready + 1) +
            ' of 9',
        );
        const request = { action: 'prepare', key: paper.key, revision: paper.revision };
        try {
          paper = await api(request);
        } catch (e) {
          let status = (e as { status?: number }).status;
          // A lost response can still mean the database committed the part.
          if (!status || [409, 502, 504].includes(status)) {
            const stored = await api({ action: 'load', key: paper.key });
            if (stored.revision > paper.revision) {
              paper = stored;
              set(paper);
              retries = 0;
              continue;
            }
            if (!status || status === 504) status = 503;
          }
          if (
            !(e instanceof Error) ||
            !status ||
            ![429, 422, 503].includes(status) ||
            retries >= 2 ||
            e.message.startsWith('Daily')
          )
            throw e;
          const seconds = status === 429 ? 65 : status === 422 ? 3 : retries ? 45 : 15;
          retries++;
          for (let n = seconds; n > 0 && mounted.current; n--) {
            wait(
              'Part ' +
                (paper.ready + 1) +
                ' of 9 · Retrying in ' +
                n +
                's. Completed parts saved.',
            );
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
          continue;
        }
        retries = 0;
        set(paper);
      }
      if (mounted.current && paper.section === 0 && !paper.blocks.length) {
        wait('Preparing Sarah and James…');
        while (
          mounted.current &&
          (await post<{ more: boolean }>({ action: 'prime', key: paper.key }, 'academic')).more
        ) {
          /* Each response commits one clip. */
        }
      }
    } catch (e) {
      if (begin) set(undefined);
      if (begin && (e as { status?: number }).status === 409) markEmpty(true);
      warn((e as Error).message);
    } finally {
      lock.current = false;
      wait('');
    }
  }
  return (
    <div className="mock">
      <Link href="/learn/exams?path=IELTS%20Academic">← IELTS Academic</Link>
      <StudioHeader title="IELTS Academic" label="Full practice test">
        Full mock · Unofficial band estimate
      </StudioHeader>
      {error && <p role="alert">{error}</p>}
      {!v || v.ready < 9 || (v.section === 0 && !v.blocks.length && !!(busy || error)) ? (
        <>
          <section className="box">
            <h2>Four timed modules</h2>
            <p>
              {fast
                ? 'Your paper is ready. Start Listening to begin the 30-minute timer.'
                : 'Prepare a fresh paper before starting the clock.'}{' '}
              You can resume here. The timer continues if you leave.
            </p>
            {sections.map((s, i) => (
              <div className="line bar" key={s}>
                <b>{s}</b>
                <span>
                  {['40 questions', '40 questions', '2 tasks', '3 parts'][i]} · {durations[i]} min
                </span>
              </div>
            ))}
            <p>
              Listen once to Sarah and James. The recordings load as you read. For speaking, use a
              microphone in a WebM-compatible browser or submit a transcript. Review all answers
              after the final module.
            </p>
            {busy ? (
              <>
                {v && <progress aria-label="Preparing paper" value={v.ready} max={9} />}
                <p role="status">{busy}</p>
              </>
            ) : (
              <button className="btn" onClick={() => open(v?.key, fast)}>
                {fast ? 'Start Listening' : v ? 'Retry preparation' : 'Generate full mock'}
              </button>
            )}
          </section>
          {!busy &&
            attempts.map((a) => (
              <button className="quiet" key={a.key} onClick={() => open(a.key)}>
                {a.done === 4 ? 'Review' : 'Resume'} · {a.day} · {a.done}/4
              </button>
            ))}
        </>
      ) : v.section === 4 ? (
        <Report
          v={v}
          close={() => {
            set(undefined);
            router.refresh();
          }}
        />
      ) : (
        <Module pending={!!busy} key={v.section} initial={v} advance={set} />
      )}
    </div>
  );
}
function Report({ v, close }: { v: View; close: () => void }) {
  return (
    <>
      <section className="box">
        <span className="levelTag">Unofficial practice estimate</span>
        <h2>Estimated overall band · {overall(v.reviews).toFixed(1)}</h2>
        <p>
          Unofficial practice estimate only. Raw score boundaries vary by paper. Writing Task 2
          counts twice. The overall mean is rounded to the nearest half band.
        </p>
        {v.reviews.map((r, i) => (
          <div className="line bar" key={i}>
            <b>{sections[i]}</b>
            <span>
              {r.points !== undefined ? r.points + '/40 · ' : ''}
              {r.bandRange ? `Band ${r.bandRange} (est. ${r.band.toFixed(1)})` : `Band ${r.band.toFixed(1)}`}
            </span>
          </div>
        ))}
      </section>
      {v.reviews.map((r, i) => {
        let k = 0;
        return (
          <details key={i} className="box">
            <summary>{sections[i]} · Answer review</summary>
            <p className="passage">{r.feedback}</p>
            {v.blocks.slice(boundaries[i], boundaries[i + 1]).map((b, j) => (
              <section key={j}>
                <h3>{b.title}</h3>
                <p className="passage">{b.source}</p>
                {b.items.map((t, n) => {
                  const a = r.answers[k++];
                  return (
                    <div key={n} className="line">
                      <b>
                        {k}. {t.prompt}
                      </b>
                      <p>Your answer · {a ? t.options[Number(a)] || a : 'Unanswered'}</p>
                      {t.options.length > 0 && (
                        <>
                          <b>Correct · {t.options[t.correct]}</b>
                          <p>{t.reason}</p>
                        </>
                      )}
                    </div>
                  );
                })}
              </section>
            ))}
          </details>
        );
      })}
      <button className="go" onClick={close}>
        Back to tests →
      </button>
    </>
  );
}
function Module({
  initial,
  advance,
  pending,
}: {
  pending: boolean;
  initial: View;
  advance: (v: View) => void;
}) {
  const [updated, set] = useState<View>(),
    v = updated ?? initial,
    [answers, change] = useState(initial.draft),
    [part, select] = useState(0),
    [busy, wait] = useState(''),
    [error, warn] = useState(''),
    [remaining, tick] = useState(pending ? durations[0] * 60 : initial.remaining),
    [recording, record] = useState(false),
    [clip, saveClip] = useState<Blob>(),
    [clipMime, setClipMime] = useState<'audio/webm' | 'audio/mp4' | 'audio/ogg'>('audio/webm'),
    [micStatus, setMicStatus] = useState('');
  const revision = useRef(initial.revision),
    lock = useRef(false),
    rec = useRef<MediaRecorder | null>(null),
    auto = useRef(false);
  const i = v.section,
    b = v.blocks[i >= 2 ? 0 : part],
    offset = v.blocks.slice(0, part).reduce((s, t) => s + t.items.length, 0);
  const active = !!b;
  useEffect(() => {
    if (!active || pending) return;
    const end = Date.now() + v.remaining * 1000;
    const id = setInterval(() => tick(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 500);
    return () => clearInterval(id);
  }, [active, v, pending]);
  useEffect(
    () => () => {
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function send(action: string) {
    if (lock.current) return;
    lock.current = true;
    wait(action);
    if (action === 'submit' && !remaining) auto.current = true;
    warn('');
    try {
      let audio;
      if (clip && action === 'submit') {
        const bytes = new Uint8Array(await clip.arrayBuffer());
        let s = '';
        for (let j = 0; j < bytes.length; j += 8192)
          s += String.fromCharCode(...bytes.subarray(j, j + 8192));
        audio = btoa(s);
      }
      const next = await api({
        action,
        key: v.key,
        revision: revision.current,
        ...(action === 'start' ? {} : action === 'audio' ? { part } : { answers }),
        ...(audio ? { audio, audioMime: clipMime, consent: true } : {}),
      });
      revision.current = next.revision;
      if (action === 'submit') {
        advance(next);
        return;
      }
      if (action === 'save') return;
      if (action === 'start') change(next.draft);
      tick(next.remaining);
      set(next);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      lock.current = false;
      wait('');
    }
  }
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (!auto.current) void latest.current('save');
    }, 30000);
    return () => clearInterval(timer);
  }, [active]);
  useEffect(() => {
    if (pending || !active || remaining || auto.current || busy) return;
    if (recording) {
      if (rec.current?.state === 'recording') rec.current.stop();
      return;
    }
    auto.current = true;
    void latest.current('submit');
  }, [remaining, active, busy, recording, pending]);
  async function microphone() {
    if (recording) {
      rec.current?.stop();
      return;
    }
    if (
      !confirm(
        'Send this recording to Gemini for feedback on submission? Only the transcript and feedback are saved. Use fictional details.',
      )
    )
      return;
    let stream;
    try {
      const candidates = [
        ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4'],
        ['audio/mp4', 'audio/mp4'],
        ['audio/webm;codecs=opus', 'audio/webm'],
        ['audio/webm', 'audio/webm'],
        ['audio/ogg;codecs=opus', 'audio/ogg'],
        ['audio/ogg', 'audio/ogg'],
      ] as const;
      const chosen = candidates.find(([mime]) => MediaRecorder.isTypeSupported(mime));
      if (!chosen) throw Error();
      const [recorderMime, baseMime] = chosen;
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, {
        mimeType: recorderMime,
        audioBitsPerSecond: 20000,
      });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        record(false);
        const data = new Blob(chunks, { type: baseMime });
        if (data.size > 2900000 || !data.size) {
          warn('Recording unavailable. Submit a transcript.');
          return;
        }
        setClipMime(baseMime);
        saveClip(data);
      };
      rec.current = r;
      r.start();
      record(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      warn('Use a browser supporting WebM or MP4 recording and microphone access, or type your transcript.');
    }
  }
  async function testMic() {
    let stream: MediaStream | undefined;
    try {
      if (typeof MediaRecorder === 'undefined') {
        setMicStatus('Recording is unavailable on this browser. You can still type a transcript.');
        return;
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStatus('Microphone ready for WebM/MP4 recording.');
    } catch {
      setMicStatus('Microphone permission blocked or missing. Allow microphone access or type your transcript.');
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
    }
  }
  if (!active)
    return (
      <section className="box">
        <h2>
          {i + 1} / 4 · {sections[i]}
        </h2>
        <p>
          {durations[i]} minutes ·{' '}
          {
            [
              'Sarah and James · Read the questions first. Each recording plays once.',
              'Read three passages and answer all 40 questions.',
              'Allow 20 minutes for the report and 40 for the essay.',
              'Record all three parts in one take. Allow 4–5 minutes each for the interview and discussion. Prepare for one minute before your two-minute talk.',
            ][i]
          }
        </p>
        {i === 3 && (
          <div className="en-row" style={{ marginBottom: 12 }}>
            <button type="button" className="quiet" onClick={testMic}>
              Test microphone
            </button>
            {micStatus && <small role="status">{micStatus}</small>}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={!!busy} onClick={() => send('start')}>
          Start {sections[i]}
        </button>
      </section>
    );
  const items = i >= 2 ? [b.items[part]] : b.items;
  const fullOffset = i >= 2 ? part : offset;
  return (
    <>
      <div className="mockClock">
        <b>{sections[i]}</b>
        <span>
          {answers.filter((s) => s.trim()).length} / {answers.length} answered
        </span>
        {pending ? (
          <small role="status">Read the questions</small>
        ) : (
          <b role="timer">
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
          </b>
        )}
      </div>
      <div className="actionStrip">
        {Array.from({ length: i >= 2 ? b.items.length : v.blocks.length }, (_, n) => (
          <button className={part === n ? 'btn' : 'quiet'} key={n} onClick={() => select(n)}>
            {i === 2 ? 'Task' : 'Part'} {n + 1}
          </button>
        ))}
      </div>
      {i === 3 && (
        <div className="box">
          <button className="quiet" disabled={!!busy || !remaining} onClick={microphone}>
            {recording ? 'Stop recording' : clip ? 'Record again' : 'Record all parts'}
          </button>
          <p>
            {clip
              ? 'Recording ready. Audio takes precedence over text.'
              : 'Or type a transcript. Text cannot establish pronunciation or fluency.'}
          </p>
        </div>
      )}
      <section className="box">
        <h2>{b.title}</h2>
        {i === 0 ? (
          pending ? (
            <p role="status">Opening recording…</p>
          ) : (
            <ListeningPlayer
              paper={v.key}
              part={part}
              played={v.played}
              disabled={!!busy || !remaining}
              claim={() => void send('audio')}
            />
          )
        ) : (
          <p className="passage">{b.source}</p>
        )}
        {items.map((t, j) => {
          const n = fullOffset + j;
          const write = (s: string) => change((prev) => prev.map((a, k) => (n === k ? s : a)));
          return (
            <fieldset className="line" key={n} disabled={!remaining || busy === 'submit'}>
              <legend>
                {n + 1}. {t.prompt}
              </legend>
              {i < 2 ? (
                t.options.map((o, k) => (
                  <label key={k}>
                    <input
                      type="radio"
                      name={'slot' + n}
                      checked={answers[n] === String(k)}
                      onChange={() => write(String(k))}
                    />
                    {o}
                  </label>
                ))
              ) : (
                <>
                  <textarea
                    rows={10}
                    aria-label={'Response ' + (n + 1)}
                    maxLength={5000}
                    value={answers[n]}
                    onChange={(e) => write(e.target.value)}
                  />
                  <small>{answers[n].trim().split(/\s+/).filter(Boolean).length} words</small>
                </>
              )}
            </fieldset>
          );
        })}
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="bar">
        <button
          disabled={pending || !!busy || recording}
          className="btn"
          onClick={() => {
            if (
              !remaining ||
              confirm('Submit this entire module? You cannot change it afterwards.')
            )
              void send('submit');
          }}
        >
          {busy === 'submit' ? 'Scoring…' : 'Submit module'}
        </button>
        <button
          className="quiet"
          disabled={pending || !!busy || !remaining}
          onClick={() => send('save')}
        >
          Save answers
        </button>
      </div>
    </>
  );
}

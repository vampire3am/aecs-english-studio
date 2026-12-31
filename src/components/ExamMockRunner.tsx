'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Dictate from './Dictate';
import type { ExamMockPaper } from '@/data/examBlueprints';

interface SubmitReport {
  submitted: boolean;
  exam: string;
  estimateLabel: string;
  averagePercent: number;
  itemResults: Array<{
    itemKey: string;
    taskName: string;
    skill: string;
    criteria: string;
    scorePercent: number;
    feedback: string;
    usedAudio: boolean;
  }>;
}

export default function ExamMockRunner({
  initialPaper,
  mode,
  taskId,
  micAllowed,
}: {
  initialPaper: ExamMockPaper;
  mode: 'mock' | 'task';
  taskId?: string;
  micAllowed: boolean;
}) {
  const [key, setKey] = useState('');
  const [paper, setPaper] = useState<ExamMockPaper>(initialPaper);
  const [timed, setTimed] = useState(mode === 'mock');
  const [started, setStarted] = useState(false);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [audioByItem, setAudioByItem] = useState<
    Record<string, { data: string; mime: 'audio/webm' | 'audio/mp4' | 'audio/ogg' }>
  >({});
  const [recordingKey, setRecordingKey] = useState('');
  const [micStatus, setMicStatus] = useState('');
  const [report, setReport] = useState<SubmitReport | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const recRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (!started || !timed || report) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [started, timed, report]);

  useEffect(
    () => () => {
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function startSession() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/exams/mock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          exam: initialPaper.exam,
          mode,
          taskId,
          timed,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.error || 'Could not start session.');
      setKey(json.key);
      setPaper(json.paper);
      setResponses(json.draft || {});
      setSecondsLeft(json.paper.totalMinutes * 60);
      setStarted(true);
      setSectionIdx(0);
      setReport(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start exam session.');
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft() {
    if (!key) return;
    await fetch('/api/exams/mock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save', key, responses }),
    }).catch(() => null);
  }

  async function testMic() {
    let stream: MediaStream | undefined;
    try {
      if (typeof MediaRecorder === 'undefined') {
        setMicStatus('Recording unavailable here; you can enter or dictate transcripts.');
        return;
      }
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicStatus('Microphone ready (WebM / MP4 / Ogg recording supported).');
    } catch {
      setMicStatus('Microphone blocked or absent; enable mic permission to record audio.');
    } finally {
      stream?.getTracks().forEach((t) => t.stop());
    }
  }

  async function toggleRecord(itemKey: string) {
    if (recordingKey === itemKey) {
      recRef.current?.stop();
      return;
    }
    let stream: MediaStream | undefined;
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
      const [recMime, baseMime] = chosen;
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, { mimeType: recMime, audioBitsPerSecond: 24000 });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        r.stream.getTracks().forEach((t) => t.stop());
        setRecordingKey('');
        const blob = new Blob(chunks, { type: baseMime });
        if (!blob.size || blob.size > 2900000) {
          setError('Audio clip too large or empty; keep speaking clip concise or submit transcript.');
          return;
        }
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 8192) {
          bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
        }
        setAudioByItem((prev) => ({
          ...prev,
          [itemKey]: { data: btoa(bin), mime: baseMime },
        }));
      };
      recRef.current = r;
      r.start();
      setRecordingKey(itemKey);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setError('Microphone recording failed. Check permissions or type/dictate your transcript.');
    }
  }

  function playPromptAudio(script: string) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(script);
      utt.lang = paper.exam === 'TOEFL iBT' ? 'en-US' : 'en-GB';
      window.speechSynthesis.speak(utt);
    }
  }

  async function submitExam() {
    if (!key) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/exams/mock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit', key, responses, audioByItem }),
      });
      const json = await res.json();
      if (!res.ok) throw Error(json.error || 'Submission failed.');
      setReport(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submission interrupted — keep this tab open to retry.');
    } finally {
      setBusy(false);
    }
  }

  if (report) {
    return (
      <section className="box space-y-5">
        <span className="levelTag">Beta · {report.estimateLabel}</span>
        <h2>
          {paper.title} · {report.averagePercent}% overall accuracy
        </h2>
        <div className="space-y-3">
          {report.itemResults.map((r) => (
            <div key={r.itemKey} className="box space-y-1">
              <div className="bar">
                <b>
                  {r.skill} · {r.taskName}
                </b>
                <span>
                  {r.scorePercent}%{r.usedAudio ? ' (Audio recorded)' : ''}
                </span>
              </div>
              <small>Criteria: {r.criteria}</small>
              <p>{r.feedback}</p>
            </div>
          ))}
        </div>
        <div className="en-row" style={{ gap: 12 }}>
          <button type="button" className="btn" onClick={() => setStarted(false)}>
            Run another session
          </button>
          <Link className="quiet" href={'/learn/exams?path=' + encodeURIComponent(paper.exam)}>
            Back to {paper.exam} →
          </Link>
        </div>
      </section>
    );
  }

  if (!started) {
    return (
      <section className="box space-y-4">
        <span className="levelTag">{paper.scaleLabel}</span>
        <h2>{paper.title}</h2>
        <p>
          {paper.sections.length} section(s) · ~{paper.totalMinutes} minutes full timing. Includes
          instructions, strategy, worked examples, optional timer, and audio recording on speaking
          tasks.
        </p>
        <div className="en-row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <label className="authCheckRow" style={{ margin: 0 }}>
            <input
              type="checkbox"
              checked={timed}
              onChange={(e) => setTimed(e.target.checked)}
            />
            <span>Timed exam mode ({paper.totalMinutes} min)</span>
          </label>
          {micAllowed && (
            <button type="button" className="quiet" onClick={testMic}>
              Test microphone
            </button>
          )}
        </div>
        {micStatus && <small role="status">{micStatus}</small>}
        {error && <p role="alert">{error}</p>}
        <button type="button" className="btn" disabled={busy} onClick={startSession}>
          {busy ? 'Preparing paper…' : timed ? 'Start timed session →' : 'Start untimed practice →'}
        </button>
      </section>
    );
  }

  const section = paper.sections[sectionIdx];
  return (
    <div className="space-y-4">
      <div className="mockClock">
        <b>{section.title}</b>
        <span>
          Section {sectionIdx + 1} / {paper.sections.length}
        </span>
        {timed && (
          <b role="timer">
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
          </b>
        )}
      </div>

      <div className="actionStrip">
        {paper.sections.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className={idx === sectionIdx ? 'btn' : 'quiet'}
            onClick={() => {
              void saveDraft();
              setSectionIdx(idx);
            }}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {section.tasks.map((task) => {
          const val = responses[task.itemKey] || '';
          const recReady = !!audioByItem[task.itemKey];
          return (
            <section key={task.itemKey} className="box space-y-3">
              <div className="bar">
                <span className="levelTag">
                  {task.skill} · {task.taskName}
                </span>
                <small>{task.timedSeconds}s target</small>
              </div>
              <details>
                <summary>Instructions, strategy &amp; worked example</summary>
                <p>
                  <b>Instructions:</b> {task.instructions}
                </p>
                <p>
                  <b>Strategy:</b> {task.strategy}
                </p>
                <p>
                  <b>Worked example:</b> {task.workedExample}
                </p>
                <p>
                  <b>Criteria:</b> {task.criteria}
                </p>
              </details>
              {task.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={task.imageUrl}
                  alt={task.taskName + ' visual prompt'}
                  style={{ maxWidth: 420, width: '100%', height: 'auto', borderRadius: 12 }}
                />
              )}
              {task.passage && <p className="passage whitespace-pre-line">{task.passage}</p>}
              {task.audioScript && (
                <div className="en-row" style={{ gap: 10 }}>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => playPromptAudio(task.audioScript!)}
                  >
                    Play audio prompt
                  </button>
                </div>
              )}
              <p className="whitespace-pre-line font-bold">{task.prompt}</p>

              {(task.mode === 'choice' || task.mode === 'highlight') && task.options ? (
                <fieldset className="space-y-2">
                  {task.options.map((opt) => (
                    <label key={opt} className="line answerChoice">
                      <input
                        type="radio"
                        name={task.itemKey}
                        checked={val === opt}
                        onChange={() =>
                          setResponses((prev) => ({ ...prev, [task.itemKey]: opt }))
                        }
                      />{' '}
                      {opt}
                    </label>
                  ))}
                </fieldset>
              ) : task.mode === 'fill' ? (
                <input
                  value={val}
                  placeholder="Type your exact answer..."
                  onChange={(e) =>
                    setResponses((prev) => ({ ...prev, [task.itemKey]: e.target.value }))
                  }
                />
              ) : (
                <div className="space-y-2">
                  {task.mode === 'speaking' && micAllowed && (
                    <div className="en-row" style={{ gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={recordingKey === task.itemKey ? 'btn' : 'quiet'}
                        onClick={() => toggleRecord(task.itemKey)}
                      >
                        {recordingKey === task.itemKey
                          ? 'Stop recording'
                          : recReady
                            ? 'Record again (audio attached ✓)'
                            : 'Record spoken response'}
                      </button>
                      <Dictate
                        busy={busy}
                        insert={(txt) =>
                          setResponses((prev) => ({
                            ...prev,
                            [task.itemKey]: ((prev[task.itemKey] || '') + ' ' + txt).trim(),
                          }))
                        }
                      />
                    </div>
                  )}
                  <textarea
                    rows={task.mode === 'speaking' ? 4 : 7}
                    value={val}
                    maxLength={8000}
                    placeholder={
                      task.mode === 'speaking'
                        ? 'Record audio above (and optionally add notes/transcript)...'
                        : 'Write your structured response...'
                    }
                    onChange={(e) =>
                      setResponses((prev) => ({ ...prev, [task.itemKey]: e.target.value }))
                    }
                  />
                </div>
              )}
            </section>
          );
        })}
      </div>

      {error && <p role="alert">{error}</p>}

      <div className="en-row" style={{ gap: 12, flexWrap: 'wrap' }}>
        {sectionIdx < paper.sections.length - 1 ? (
          <button
            type="button"
            className="btn"
            onClick={() => {
              void saveDraft();
              setSectionIdx((i) => i + 1);
            }}
          >
            Next section →
          </button>
        ) : (
          <button type="button" className="btn" disabled={busy} onClick={submitExam}>
            {busy ? 'Scoring exam…' : 'Submit & view unofficial estimate'}
          </button>
        )}
        <button type="button" className="quiet" onClick={() => void saveDraft()}>
          Save progress
        </button>
      </div>
    </div>
  );
}

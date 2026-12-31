'use client';
import { useState, useRef, useEffect } from 'react';
import { BookOpen, Headphones, Mic, PenLine, Check, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { KineticText } from './KineticText';

const choiceDemos = [
  {
    title: 'Reading',
    icon: BookOpen,
    passage:
      'Mina usually cycles to college. Today, heavy rain has closed the cycle path, so she is taking the bus.',
    question: 'Why is Mina taking the bus today?',
    options: ['She sold her bicycle', 'The cycle path is closed', 'She missed her train'],
    correct: 1,
    why: 'The words “so she is taking the bus” connect her choice to the closed cycle path.',
  },
  {
    title: 'Listening',
    icon: Headphones,
    passage: 'Listen for the day of the week.',
    question: 'When do they walk to the park?',
    options: ['Sunday', 'Monday', 'Saturday'],
    correct: 0,
    why: 'The speaker says “every Sunday”. Listen for the time word after “every”.',
  },
];

const tabs = [
  { title: 'Reading', icon: BookOpen },
  { title: 'Writing', icon: PenLine },
  { title: 'Listening', icon: Headphones },
  { title: 'Speaking', icon: Mic },
] as const;

export default function Trial({ start = 0 }: { start?: number }) {
  const [index, select] = useState(start);
  const [answer, set] = useState<number | null>(null);

  // Real free Writing state
  const [draft, setDraft] = useState('');
  const [writingFeedback, setWritingFeedback] = useState<string>('');

  // Real free Speaking local recorder state
  const [recording, setRecording] = useState(false);
  const [clipUrl, setClipUrl] = useState('');
  const [speakNote, setSpeakNote] = useState('');
  const recRef = useRef<MediaRecorder | null>(null);

  useEffect(
    () => () => {
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
      if (clipUrl) URL.revokeObjectURL(clipUrl);
    },
    [clipUrl],
  );

  function move(i: number) {
    select(i);
    set(null);
  }

  function checkSampleWriting() {
    const cleaned = draft.trim();
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length < 12) {
      setWritingFeedback('Write at least 12 words (2–3 sentences) so we can check structure and clarity.');
      return;
    }
    const hasLinker = /\b(because|since|although|however|for example|so|therefore|while|moreover)\b/i.test(cleaned);
    const sentences = cleaned.split(/[.!?]+/).filter((s) => s.trim().length > 2).length;
    setWritingFeedback(
      `Saved in this preview (${words.length} words across ${Math.max(1, sentences)} sentence(s)). ` +
        (hasLinker
          ? 'Strong start: you linked your ideas clearly with a transition word. Compare against model: "I use English every morning to read lecture notes, and on Saturdays I practise speaking because I plan to study abroad."'
          : 'Suggestion: join two of your ideas with "because" or "however" to improve coherence. Model example: "I read English articles every morning because my degree uses international textbooks."'),
    );
  }

  async function toggleSampleSpeak() {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    setSpeakNote('');
    let stream: MediaStream | undefined;
    try {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setSpeakNote('Microphone recording is unavailable in this browser; listen to the model audio and read aloud cleanly.');
        return;
      }
      const candidates = [
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
      ];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported(m));
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
        if (blob.size > 0) {
          if (clipUrl) URL.revokeObjectURL(clipUrl);
          setClipUrl(URL.createObjectURL(blob));
          setSpeakNote('Recording ready below — replay your voice side-by-side with the model pronunciation (nothing leaves your device here).');
        }
      };
      recRef.current = r;
      r.start();
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setSpeakNote('Allow microphone access in your browser to hear yourself read the line.');
    }
  }

  const choiceDemo = index === 0 ? choiceDemos[0] : index === 2 ? choiceDemos[1] : null;

  return (
    <section className="tryout" id="sample">
      <div className="wrap sampleGrid">
        <div>
          <span className="stamp">Interactive lesson · No sign-in required</span>
          <KineticText as="h2" text="Try a little English." />
          <p>
            Pick any skill below—including real open writing and local microphone playback—with zero
            account required.
          </p>
          <div className="switches">
            {tabs.map(({ title, icon: Icon }, i) => (
              <button key={title} aria-pressed={i === index} onClick={() => move(i)}>
                <Icon size={19} />
                {title}
              </button>
            ))}
          </div>
        </div>
        <div className="question" key={index}>
          <div className="lessonMeta">
            <span>{tabs[index].title} sample</span>
            <span>0{index + 1} / 04</span>
          </div>

          {choiceDemo ? (
            <>
              <h3>{choiceDemo.passage}</h3>
              {index === 2 && (
                <audio
                  aria-label="Sample listening passage"
                  preload="none"
                  controls
                  src="/listening/76a6902a8e030b63.mp3"
                />
              )}
              <p>{choiceDemo.question}</p>
              {choiceDemo.options.map((o, i) => (
                <button
                  className="answer"
                  key={o}
                  aria-pressed={answer === i}
                  data-result={
                    answer !== null && i === choiceDemo.correct
                      ? 'right'
                      : answer === i
                        ? 'wrong'
                        : ''
                  }
                  onClick={() => set(i)}
                >
                  <span>{'ABC'[i]}</span>
                  {o}
                  {answer !== null && i === choiceDemo.correct && <Check size={18} />}
                </button>
              ))}
              {answer !== null && (
                <div className="feedback" role="status">
                  <p>{choiceDemo.why}</p>
                  <div className="sampleNext">
                    <button onClick={() => move((index + 1) % tabs.length)}>
                      <RotateCcw size={16} />
                      Next skill
                    </button>
                    <Link href="/placement">Take full placement check →</Link>
                  </div>
                </div>
              )}
            </>
          ) : index === 1 ? (
            <>
              <h3>Write 2–3 sentences describing how you use English in daily study or work.</h3>
              <p>Try a connector such as “because” or “although”.</p>
              <textarea
                rows={4}
                maxLength={1200}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a real sentence here—for example: I study technical manuals in English..."
              />
              <div className="sampleNext">
                <button type="button" onClick={checkSampleWriting}>
                  Check my writing sample
                </button>
                <button type="button" onClick={() => move(2)}>
                  Next skill →
                </button>
              </div>
              {writingFeedback && (
                <div className="feedback" role="status">
                  <p>{writingFeedback}</p>
                  <Link href="/register">Sign up for full AI &amp; teacher feedback →</Link>
                </div>
              )}
            </>
          ) : (
            <>
              <h3>Listen, then read aloud cleanly: “Despite the cold, the volunteers met at dawn.”</h3>
              <p>Focus on clear final stress in “vol-un-TEERZ” and the buzzing /z/ ending.</p>
              <audio
                aria-label="Example pronunciation"
                preload="none"
                controls
                src="/pronunciation/volunteers.mp3"
              />
              <div className="sampleNext">
                <button type="button" onClick={toggleSampleSpeak}>
                  {recording ? 'Stop recording' : clipUrl ? 'Record again' : 'Record my voice'}
                </button>
                <button type="button" onClick={() => move(0)}>
                  Back to Reading →
                </button>
              </div>
              {clipUrl && <audio controls aria-label="Your recorded sample" src={clipUrl} />}
              {speakNote && (
                <div className="feedback" role="status">
                  <p>{speakNote}</p>
                  <Link href="/placement">Check my speaking &amp; placement →</Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

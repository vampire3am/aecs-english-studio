'use client';
import { useState } from 'react';
function HearWord({ word }: { word: string }) {
  const [error, setError] = useState(false);
  return (
    <>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          if (!window.speechSynthesis) {
            setError(true);
            return;
          }
          const speech = new SpeechSynthesisUtterance(word);
          speech.lang = 'en-US';
          speech.rate = 0.75;
          speech.onerror = () => setError(true);
          speech.onstart = () => setError(false);
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(speech);
        }}
      >
        Hear {word}
      </button>
      {error && <p role="status">Speech playback is unavailable on this device.</p>}
    </>
  );
}
import type { Mark } from '@/data/journey';
const cues: Record<string, string> = {
  despite: 'dih-SPYTE · Stress the second syllable. Finish with a light t.',
  the: 'thuh · Let air pass over your tongue between your teeth. Use your voice.',
  cold: 'kohld · Round your lips, then move from l to d without adding a vowel.',
  volunteers:
    'vol-un-TEERZ · Touch your lower lip to your upper teeth for v. Stress TEER and keep the final z buzzing.',
  met: 'met · Use the short vowel in bed and close with t.',
  at: 'at · Use the vowel in cat. In quick speech a softer vowel is fine.',
  dawn: 'dawn · Hold one steady vowel as in saw, then close with n. Avoid gliding into an oo sound.',
  ready: 'RED-ee · Stress RED, then finish with a short ee.',
  to: 'too · In a phrase, a relaxed tuh is also natural.',
  begin: 'bih-GIN · Stress the second syllable. Use a hard g as in go and end with n.',
  survey:
    'SUR-vay · Stress SUR in this noun. Touch your lower lip to your upper teeth for v and finish with the vowel in day.',
};
export function AudioResult({ report: r }: { report: NonNullable<Mark['acoustic']> }) {
  return (
    <div>
      <h3>{r.provider} pronunciation practice · audio estimate</h3>
      <p>
        Accuracy {r.accuracy}/100 · Fluency {r.fluency}/100 · Completeness {r.completeness}/100
      </p>
      {r.details && (
        <>
          <p>
            Word check · {r.details.filter((d) => d.status === 'clear').length} of{' '}
            {r.details.length} matched
          </p>
          <div className="en-row">
            {r.details.map((d, i) => (
              <span
                key={i}
                style={{
                  fontWeight: d.status === 'clear' ? 400 : 700,
                  textDecoration: d.status === 'clear' ? 'none' : 'underline',
                  textUnderlineOffset: 4,
                }}
              >
                {d.word}
                {d.status === 'missing' ? ' (missed)' : ''}
              </span>
            ))}
          </div>
          {r.focused === false && (
            <p>Detailed sound check unavailable. These matches use speech recognition alone.</p>
          )}
          {r.details.some((d) => d.status !== 'clear') && (
            <p>
              Heard sounds are estimates. Compare your recording with the example before trying
              again.
            </p>
          )}
          {r.details.map((d, i) =>
            d.status === 'clear' ? null : (
              <section className="line" key={i}>
                <small>
                  Word {i + 1} ·{' '}
                  {d.status === 'missing'
                    ? 'Not detected'
                    : d.heard
                      ? 'Sounded like “' + d.heard + '”'
                      : 'Unclear sound'}
                </small>
                <h3>Try “{d.word}”</h3>
                {!Object.hasOwn(cues, d.word) ? (
                  <HearWord word={d.word} />
                ) : (
                  <>
                    <p>{cues[d.word]}</p>
                    <audio
                      preload="none"
                      style={{ width: '100%', maxWidth: 285 }}
                      controls
                      aria-label={'Hear ' + d.word}
                      src={'/pronunciation/' + d.word + '.mp3'}
                    />
                  </>
                )}
              </section>
            ),
          )}
        </>
      )}
      {!r.details && !!r.review.length && <p>Check these words · {r.review.join(', ')}</p>}
      {!r.details && !!r.missing?.length && <p>Skipped words · {r.missing.join(', ')}</p>}
      {!!r.extras && <p>Extra sounds or words detected · {r.extras}</p>}
      {!!r.pauseSeconds && (
        <p>Longest pause · {r.pauseSeconds}s. Try reading in shorter phrases.</p>
      )}
    </div>
  );
}

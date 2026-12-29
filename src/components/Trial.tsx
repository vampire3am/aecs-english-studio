'use client';
import { useState } from 'react';
import { BookOpen, Headphones, Mic, PenLine, Check, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { KineticText } from './KineticText';
const demos = [
  {
    title: 'Reading',
    icon: BookOpen,
    passage:
      'Mina usually cycles to college. Today, heavy rain has closed the cycle path, so she’s taking the bus.',
    question: 'Why is Mina taking the bus today?',
    options: ['She sold her bicycle', 'The cycle path is closed', 'She missed her train'],
    correct: 1,
    why: 'The words “so she’s taking the bus” connect her decision to the closed path.',
  },
  {
    title: 'Writing',
    icon: PenLine,
    passage: 'I’ve lived here ___ three years.',
    question: 'Choose the word that completes the sentence.',
    options: ['since', 'during', 'for'],
    correct: 2,
    why: 'Use “for” with a length of time, like three years. Use “since” with a starting point, like Monday.',
  },
  {
    title: 'Listening',
    icon: Headphones,
    passage: 'Listen for the day of the week.',
    question: 'When do they walk to the park?',
    options: ['Sunday', 'Monday', 'Saturday'],
    correct: 0,
    why: 'The speaker says “every Sunday”. Listen for the word after “every”.',
  },
  {
    title: 'Speaking',
    icon: Mic,
    passage: 'Despite the cold, the volunteers met at dawn.',
    question:
      'Listen to “volunteers”, then read the sentence aloud. Which syllable carries the strongest stress?',
    options: ['VOL', 'un', 'TEERZ'],
    correct: 2,
    why: 'Say vol-un-TEERZ. Stress the last syllable and keep the final z sound buzzing.',
  },
];
export default function Trial({ start = 0 }: { start?: number }) {
  const [index, select] = useState(start),
    [answer, set] = useState<number | null>(null);
  const d = demos[index];
  function move(i: number) {
    select(i);
    set(null);
  }
  return (
    <section className="tryout" id="sample">
      <div className="wrap sampleGrid">
        <div>
          <span className="stamp">Interactive lesson</span>
          <KineticText as="h2" text="Try a little English." />
          <p>Pick a skill and get feedback right here. This sample stays on this page.</p>
          <div className="switches">
            {demos.map(({ title, icon: Icon }, i) => (
              <button key={title} aria-pressed={i === index} onClick={() => move(i)}>
                <Icon size={19} />
                {title}
              </button>
            ))}
          </div>
        </div>
        <div className="question" key={index}>
          <div className="lessonMeta">
            <span>{d.title} practice</span>
            <span>0{index + 1} / 04</span>
          </div>
          <h3>{d.passage}</h3>
          {index >= 2 && (
            <audio
              aria-label={index === 2 ? 'Sample listening passage' : 'Example pronunciation'}
              preload="none"
              controls
              src={
                index === 2 ? '/listening/76a6902a8e030b63.mp3' : '/pronunciation/volunteers.mp3'
              }
            />
          )}
          <p>{d.question}</p>
          {d.options.map((o, i) => (
            <button
              className="answer"
              key={o}
              aria-pressed={answer === i}
              data-result={
                answer !== null && i === d.correct ? 'right' : answer === i ? 'wrong' : ''
              }
              onClick={() => set(i)}
            >
              <span>{'ABC'[i]}</span>
              {o}
              {answer !== null && i === d.correct && <Check size={18} />}
            </button>
          ))}
          <div role="status">
            {answer !== null && (
              <>
                <p>
                  <b>
                    {answer === d.correct
                      ? 'That’s right. '
                      : 'The answer is ' + d.options[d.correct] + '. '}
                  </b>
                  {d.why}
                </p>
                <div className="sampleEnd">
                  <button onClick={() => set(null)}>
                    <RotateCcw size={15} /> Try again
                  </button>
                  {index === 3 ? (
                    <Link href="/learn/practice?item=open4">Read aloud in the studio →</Link>
                  ) : (
                    <button onClick={() => move(index + 1)}>Next skill →</button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  MessagesSquare,
  CalendarDays,
  BadgeCheck,
  NotebookPen,
  Plus,
  Sparkles,
  Volume2,
} from 'lucide-react';
import Trial from '@/components/Trial';
import { PublicPage } from '@/components/PublicStudio';
import { WebGLHero } from '@/components/WebGLHero';
import { KineticText } from '@/components/KineticText';

const paths = [
  {
    icon: BookOpen,
    name: 'Everyday English',
    copy: 'Build fluency across A1–C2 levels with adaptive reading, listening and structured grammar.',
    link: '/pathways',
    cta: 'Explore A1–C2 courses',
  },
  {
    icon: GraduationCap,
    name: 'Exam preparation',
    copy: 'Practise authentic IELTS Academic, PTE, TOEFL iBT and DET tasks with timed mock feedback.',
    link: '/exam-preparation',
    cta: 'Compare exam pathways',
  },
  {
    icon: MessagesSquare,
    name: 'AI English tutor',
    copy: 'Ask why a phrasing feels unnatural and get a tailored correction with an immediate follow-up drill.',
    link: '/learn/tutor',
    cta: 'Ask the AI tutor',
  },
];

const glassStack = [
  {
    tag: 'CEFR C2 · Inference',
    title: 'Server-verified reading & logic',
    detail: 'Passages and answers remain server-side until submission.',
    stat: 'A1 → C2',
  },
  {
    tag: 'Neural Female Voice',
    title: 'Natural British, US & AU audio',
    detail: 'Listen in clear Studio neural speech or compare your pronunciation.',
    stat: '24 kHz WAV',
  },
  {
    tag: 'Timed Exam Mock',
    title: 'IELTS Academic · 4 modules',
    detail: 'Recoverable 9-part generation with criteria-based band estimates.',
    stat: 'Band 0–9',
  },
];

const questions = [
  [
    'Can I try a lesson before signing up?',
    'Yes. The interactive sample below covers all four skills and gives immediate explanations. Sign in when you want to save attempts, create a study plan or use the AI tutor.',
  ],
  [
    'Where should I start if I don’t know my level?',
    'Open the Skills Lab from your student resources and take the placement activity. Use that estimate to choose your starting level.',
  ],
  [
    'Can I change my goal or daily study time?',
    'Yes. Update your pathway, level, minutes per day or study days in My Study Plan and generate a new week without losing past work.',
  ],
  [
    'How does pronunciation feedback work?',
    'Adult learners can send a read-aloud recording to Gemini for word-level clarity, fluency and pause analysis without storing raw recordings.',
  ],
  [
    'Will I receive an official exam score?',
    'No. Timed rehearsals, placement estimates and AI reviews are practice tools. Each exam provider runs its own official assessment.',
  ],
];

export default function Home() {
  return (
    <PublicPage>
      <div className="landingRoot">
        {/* 12-Column Daylight WebGL Hero */}
        <section className="heroDay">
          <WebGLHero />
          <div className="wrap grid12 heroGrid">
            <div className="colSpan7 heroCopy">
              <span className="quietLabel">AECS English Studio</span>
              <KineticText text="Master English" accent="on your terms." />
              <p className="leadCopy">
                Unlimited server-graded practice, natural voice coaching, and A1–C2 exam readiness in
                one quiet studio.
              </p>
              <div className="heroAction">
                <Link className="btnAnswer" href="/learn/plan">
                  <span>Start practising</span>
                  <ArrowRight className="btnArrow" size={18} />
                </Link>
              </div>
            </div>

            {/* Staggered 3D Glass Cards */}
            <div className="colSpan5 glassStage" aria-label="Platform highlights">
              {glassStack.map((card, i) => (
                <article
                  key={card.title}
                  className="glassCard3D"
                  style={{ '--idx': i } as React.CSSProperties}
                >
                  <div className="glassHead">
                    <span className="glassTag">{card.tag}</span>
                    <span className="glassStat">{card.stat}</span>
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet 12-column Exam Rail */}
        <div className="quietRail">
          <div className="wrap grid12 railGrid">
            <span className="colSpan3 quietLabel">Exam pathways</span>
            <div className="colSpan9 railLinks">
              {['IELTS', 'PTE Academic', 'TOEFL iBT', 'Duolingo English Test'].map((name, i) => (
                <Link href={'/exam-preparation#' + ['ielts', 'pte', 'toefl', 'det'][i]} key={name}>
                  {name}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* 12-column Pathways */}
        <section className="wrap sectionBlock scrollReveal" id="paths">
          <div className="grid12 sectionHeader">
            <div className="colSpan6">
              <span className="quietLabel">Learning pathways</span>
              <h2>Where do you want to go?</h2>
            </div>
          </div>
          <div className="grid12 cardsGrid">
            {paths.map(({ icon: Icon, name, copy, link, cta }, i) => (
              <article key={name} id={['english', 'exams', 'tutor'][i]} className="colSpan4 quietCard">
                <Icon size={24} className="accentIcon" />
                <h3>{name}</h3>
                <p>{copy}</p>
                <Link className="quietLink" href={link}>
                  <span>{cta}</span>
                  <ArrowRight className="btnArrow" size={16} />
                </Link>
              </article>
            ))}
          </div>
        </section>

        {/* Interactive Sample */}
        <div className="scrollReveal">
          <Trial />
        </div>

        {/* 12-column Daily Habit */}
        <section className="wrap sectionBlock scrollReveal" id="how">
          <div className="grid12 alignStart">
            <div className="colSpan5">
              <span className="quietLabel">Inside the studio</span>
              <h2>Make practice a daily habit.</h2>
              <Link className="quietLink" href="/learn/plan">
                <span>Create a study plan</span>
                <ArrowRight className="btnArrow" size={16} />
              </Link>
            </div>
            <div className="colSpan7 stackList">
              {[
                {
                  icon: CalendarDays,
                  title: 'Set your pace',
                  text: 'Choose your current level, target and minutes per day. See your activities organised into a week.',
                },
                {
                  icon: BadgeCheck,
                  title: 'Practise and get feedback',
                  text: 'Answer an adaptive question, write a response or read aloud. Review feedback while the task is fresh.',
                },
                {
                  icon: NotebookPen,
                  title: 'Return to tricky words',
                  text: 'Your Mistake Notebook tracks missed items and schedules spaced repetition across all four skills.',
                },
              ].map(({ icon: Icon, title, text }) => (
                <article key={title} className="habitRow">
                  <Icon size={22} className="accentIcon" />
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 12-column Voice Showcase (Daylight quiet tone) */}
        <section className="voiceBand scrollReveal">
          <div className="wrap grid12 alignCenter">
            <div className="colSpan6">
              <span className="quietLabel">Pronunciation practice</span>
              <h2>Hear the difference.</h2>
              <p>
                Listen to a natural model word, compare syllables, and practise in the read-aloud
                studio with Gemini acoustic analysis.
              </p>
              <Link className="btnAnswer" href="/learn/practice?item=open4">
                <span>Practise speaking</span>
                <ArrowRight className="btnArrow" size={18} />
              </Link>
            </div>
            <div className="colSpan6">
              <div className="glassCard3D glassFlat">
                <div className="glassHead">
                  <span className="glassTag">
                    <Sparkles size={14} /> Word of the lesson
                  </span>
                  <Volume2 size={18} className="accentIcon" />
                </div>
                <p className="wordHero">volunteers</p>
                <p>
                  vol · un · <b>TEERZ</b>
                </p>
                <audio
                  aria-label="Hear volunteers"
                  controls
                  preload="none"
                  src="/pronunciation/volunteers.mp3"
                />
                <p>Stress the final syllable. Keep the last sound buzzing like the letter z.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 12-column FAQ */}
        <section className="wrap sectionBlock scrollReveal" id="faq">
          <div className="grid12 alignStart">
            <div className="colSpan4">
              <span className="quietLabel">Questions</span>
              <h2>Before you begin.</h2>
            </div>
            <div className="colSpan8 faqList">
              {questions.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    <span>{q}</span>
                    <Plus size={18} className="faqIcon" />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </div>
    </PublicPage>
  );
}

import Link from 'next/link';
import {
  ArrowUpRight,
  Play,
  BookOpen,
  GraduationCap,
  MessagesSquare,
  CalendarDays,
  BadgeCheck,
  NotebookPen,
  Plus,
} from 'lucide-react';
import Trial from '@/components/Trial';
import { PublicPage, More } from '@/components/PublicStudio';
const paths = [
  {
    icon: BookOpen,
    name: 'Everyday English',
    copy: 'Build confidence in everyday situations, from meeting a neighbour to explaining an idea at work.',
    link: '/pathways',
    cta: 'Explore A1–C2 courses',
  },
  {
    icon: GraduationCap,
    name: 'Exam preparation',
    copy: 'Choose an exam, learn its question types and practise with a timer when you’re ready.',
    link: '/exam-preparation',
    cta: 'Compare exam pathways',
  },
  {
    icon: MessagesSquare,
    name: 'AI English tutor',
    copy: 'Ask why a sentence sounds off. Get a clear explanation and a new exercise to try.',
    link: '/ai-tutor',
    cta: 'See how tutoring works',
  },
];
const questions = [
  [
    'Can I try a lesson before signing up?',
    'Yes. The sample above covers all four skills and gives immediate explanations. Sign in when you want to save attempts, create a plan or use the tutor.',
  ],
  [
    'Where should I start if I don’t know my level?',
    'Open the Skills Lab from your student resources and take the placement activity. Use that estimate to choose your starting level. You can adjust it in My Study Plan.',
  ],
  [
    'Can I change my goal or study time?',
    'Yes. Change your pathway, level, available minutes or study days in My Study Plan and generate a new week. Your earlier attempts stay in your history.',
  ],
  [
    'How does pronunciation feedback work?',
    'Adults can choose to send a read-aloud recording to Gemini. You get estimated scores, word corrections and audio examples. The studio keeps feedback without storing your recording.',
  ],
  [
    'Will I receive an official exam score?',
    'No. Timed rehearsals, placement estimates and AI reviews are practice tools. Each exam provider runs its own official assessment.',
  ],
];
export default function Home() {
  return (
    <PublicPage>
      <div className="arrival" aria-hidden="true">
        <div>
          <svg viewBox="0 0 34 32" width="54" height="50">
            <path fill="#225be7" d="M0 10L34 0 13 29 10 16Z" />
            <path fill="#112e74" d="M10 16L34 0 13 29Z" />
            <path fill="#538cff" d="M34 0L13 19 26 26Z" />
          </svg>
          AECS English
          <div className="flight-track" />
        </div>
      </div>
      <section className="horizon">
        <div className="wrap">
          <div className="skyCopy">
            <span className="stamp">AECS English Studio</span>
            <h1>
              English for a<br />
              <em>bigger world.</em>
            </h1>
            <p>
              Learn on your terms. Build everyday confidence, prepare for your exam and get feedback
              on the words you actually use.
            </p>
            <div className="launch">
              <Link className="primary" href="/learn/plan">
                Build my plan <ArrowUpRight size={19} />
              </Link>
              <a className="secondary" href="#sample">
                <Play size={16} fill="currentColor" /> Try a lesson
              </a>
            </div>
          </div>
          <div aria-hidden className="airplane" />
        </div>
      </section>
      <div className="examRail">
        <div className="wrap">
          <small>Prepare for</small>
          {['IELTS', 'PTE Academic', 'TOEFL iBT', 'Duolingo English Test'].map((name, i) => (
            <Link href={'/exam-preparation#' + ['ielts', 'pte', 'toefl', 'det'][i]} key={name}>
              {name}
            </Link>
          ))}
        </div>
      </div>
      <section className="wrap blockAir" id="paths">
        <span className="stamp">Learning pathways</span>
        <h2>Where do you want to go?</h2>
        <div className="routes">
          {paths.map(({ icon: Icon, name, copy, link, cta }, i) => (
            <article key={name} id={['english', 'exams', 'tutor'][i]}>
              <Icon size={32} />
              <h3>{name}</h3>
              <p>{copy}</p>
              <More href={link}>{cta}</More>
            </article>
          ))}
        </div>
      </section>
      <Trial />
      <section className="wrap blockAir flow" id="how">
        <div>
          <span className="stamp">Inside the studio</span>
          <h2>
            Make practice
            <br />a daily habit.
          </h2>
          <More href="/learn/plan">Create a study plan</More>
        </div>
        <div>
          {[
            {
              icon: CalendarDays,
              title: 'Set your pace',
              text: 'Choose your current level, target and time per day. See your activities organised into a week.',
            },
            {
              icon: BadgeCheck,
              title: 'Practise and get feedback',
              text: 'Answer a question, write a response or read aloud. Review an explanation while the task is still fresh.',
            },
            {
              icon: NotebookPen,
              title: 'Come back to tricky words',
              text: 'Your Mistake Notebook keeps the questions you missed. Retry them and follow your progress across all four skills.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <Icon />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="coach">
        <div className="wrap flow">
          <div>
            <span className="stamp">Pronunciation practice</span>
            <h2>Hear the difference.</h2>
            <p>
              Listen to a model word. Say it slowly, then put it back into the sentence. Get
              individual feedback in the read-aloud studio.
            </p>
            <More href="/learn/practice?item=open4">Practise speaking</More>
          </div>
          <div className="sound">
            <span>Word of the lesson</span>
            <h3>volunteers</h3>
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
      </section>
      <section className="wrap blockAir flow" id="faq">
        <div>
          <span className="stamp">Questions</span>
          <h2>Before you begin.</h2>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={21} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </PublicPage>
  );
}

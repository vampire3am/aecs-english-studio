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
import { HeroGlassStage } from '@/components/HeroGlassStage';
import { AnswerButton } from '@/components/AnswerButton';
import { SITE_BUSINESS_SETTINGS } from '@/data/siteSettings';

export const metadata = {
  title: 'AECS English Studio | Learn English & Exam Preparation',
  description:
    'Guided A1–C2 English lessons, natural listening and pronunciation practice, and DET, PTE Academic, IELTS & TOEFL mock preparation.',
};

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
    tag: 'CEFR A1–C2',
    title: 'Structured guided lessons & practice',
    detail: 'Follow step-by-step explanations, worked examples, and answers saved securely.',
    stat: 'A1 → C2',
  },
  {
    tag: 'Clear Voice Practice',
    title: 'Natural British, US & Australian audio',
    detail: 'Practise listening and record your voice for unofficial pronunciation clarity tips.',
    stat: 'Audio Studio',
  },
  {
    tag: 'Full Exam Mocks',
    title: 'DET, PTE Academic, IELTS & TOEFL',
    detail: 'Resumable timed mocks and strategy guides for every exam format.',
    stat: 'Practice Suite',
  },
];

const questions = [
  [
    'Can I try a lesson before signing up?',
    'Yes. The interactive sample below covers Reading, Writing, Listening, and Speaking—including open writing and local microphone playback—with no login needed.',
  ],
  [
    'Where should I start if I do not know my level?',
    'Create an account and take the 15-minute adaptive placement check at /placement to receive a provisional A1–C2 level and a starting unit.',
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
        {/* 12-Column Daylight WebGL Hero: One Big Line, 3D Staggered Glass, One Button */}
        <section className="heroDay">
          <WebGLHero />
          <div className="wrap grid12 heroGrid">
            <div className="colSpan12 heroHeadlineRow">
              <KineticText
                as="h1"
                text="Master English,"
                accent="on your terms."
                singleLine
              />
            </div>

            <div className="colSpan5 heroCopy">
              <p className="leadCopy">
                Structured English lessons, clear speaking practice, and DET, PTE, IELTS &amp;
                TOEFL exam preparation in one focused studio.
              </p>
              <div className="heroAction">
                <AnswerButton href="/learn/plan" label="Start practising" />
              </div>
              {SITE_BUSINESS_SETTINGS.officialDetPartner.confirmed &&
                SITE_BUSINESS_SETTINGS.officialDetPartner.badgeLabel && (
                  <small className="quietLabel">
                    {SITE_BUSINESS_SETTINGS.officialDetPartner.badgeLabel}
                  </small>
                )}
            </div>

            <div className="colSpan7">
              <HeroGlassStage cards={glassStack} />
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
            <div className="colSpan8">
              <span className="quietLabel">Learning pathways</span>
              <KineticText as="h2" text="Where do you want to go?" />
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
              <KineticText as="h2" text="Make practice a daily habit." />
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

        {/* 12-column Voice Showcase */}
        <section className="voiceBand scrollReveal">
          <div className="wrap grid12 alignCenter">
            <div className="colSpan6">
              <span className="quietLabel">Pronunciation practice</span>
              <KineticText as="h2" text="Hear the difference." />
              <p>
                Listen to a natural model word, compare syllables, and practise in the read-aloud
                studio with Gemini acoustic analysis.
              </p>
              <Link className="quietLink" href="/learn/practice?item=open4">
                <span>Practise speaking</span>
                <ArrowRight className="btnArrow" size={16} />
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

        {/* Verified Centre Details (shown only when confirmed by owner in siteSettings.ts) */}
        {(SITE_BUSINESS_SETTINGS.trainers.some((t) => t.confirmed) ||
          SITE_BUSINESS_SETTINGS.pricing.some((p) => p.confirmed) ||
          SITE_BUSINESS_SETTINGS.address.confirmed ||
          SITE_BUSINESS_SETTINGS.phone.confirmed) && (
          <section className="wrap sectionBlock" id="centre-details">
            <div className="grid12 cardsGrid">
              {SITE_BUSINESS_SETTINGS.trainers
                .filter((t) => t.confirmed)
                .map((t) => (
                  <article key={t.name} className="colSpan4 quietCard">
                    <h3>{t.name}</h3>
                    <p>{t.role}</p>
                    <small>{t.credentials}</small>
                  </article>
                ))}
              {SITE_BUSINESS_SETTINGS.pricing
                .filter((p) => p.confirmed)
                .map((p) => (
                  <article key={p.name} className="colSpan4 quietCard">
                    <h3>
                      {p.name} · {p.priceNpr}
                    </h3>
                    <p>{p.summary}</p>
                  </article>
                ))}
              {(SITE_BUSINESS_SETTINGS.address.confirmed ||
                SITE_BUSINESS_SETTINGS.phone.confirmed) && (
                <article className="colSpan4 quietCard">
                  <h3>{SITE_BUSINESS_SETTINGS.legalEntity}</h3>
                  {SITE_BUSINESS_SETTINGS.address.confirmed && (
                    <p>{SITE_BUSINESS_SETTINGS.address.value}</p>
                  )}
                  {SITE_BUSINESS_SETTINGS.phone.confirmed && (
                    <p>{SITE_BUSINESS_SETTINGS.phone.value}</p>
                  )}
                </article>
              )}
            </div>
          </section>
        )}

        {/* 12-column FAQ */}
        <section className="wrap sectionBlock scrollReveal" id="faq">
          <div className="grid12 alignStart">
            <div className="colSpan4">
              <span className="quietLabel">Questions</span>
              <KineticText as="h2" text="Before you begin." />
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

import { Header, Footer } from '@/components/Site';
import { ArrowRight, ArrowUpRight, BookOpen, Mic, PenLine, Headphones } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { getStudentSession } from '@/lib/auth';
const skills = [
  ['Reading', 'Explore stories and academic texts, one chapter at a time.', BookOpen, 'reading'],
  ['Writing', 'Draft a response and request feedback on your writing.', PenLine, 'writing'],
  ['Speaking', 'Rehearse real conversations and compare transcripts.', Mic, 'speaking'],
  [
    'Listening',
    'Play passages at your speed and follow along with the text.',
    Headphones,
    'listening',
  ],
] as const;
function Start({ signed = false }) {
  return (
    <Link className="primary" href={signed ? '/learn' : '/register'}>
      {signed ? 'Continue learning' : 'Start learning'} <ArrowRight />
    </Link>
  );
}
async function Resume() {
  return <Start signed={!!(await getStudentSession())} />;
}
export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="hero">
          <div className="flight" />
          <div className="wrap">
            <p className="kicker">
              <span /> English learning studio
            </p>
            <h1>
              English, on
              <br />
              <em>your terms.</em>
            </h1>
            <p className="lead">
              Build confidence in reading, writing, speaking and listening with guided practice at
              your level.
            </p>
            <div className="actions">
              <Suspense fallback={<Start />}>
                <Resume />
              </Suspense>
              <Link href="/courses" className="secondary">
                Explore skills <ArrowUpRight />
              </Link>
            </div>
          </div>
        </section>
        <section className="wrap band">
          <div className="between">
            <h2>Four skills, one studio.</h2>
            <Link href="/courses">
              All practice areas <ArrowRight />
            </Link>
          </div>
          <div className="skills">
            {skills.map(([name, desc, Icon, tab]) => (
              <Link key={tab} href={'/courses#' + tab}>
                <Icon />
                <h3>
                  {name} <ArrowUpRight />
                </h3>
                <p>{desc}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="tint">
          <div className="wrap split band">
            <div>
              <p className="kicker">Grammar in context</p>
              <h2>See how English works.</h2>
              <p>
                Compare examples, check sentence structures and try a question before you sign up.
              </p>
              <Link href="/grammar">
                Browse grammar <ArrowRight />
              </Link>
            </div>
            <div className="sheet">
              <p className="kicker">Present perfect</p>
              <h3>
                She <em>has lived</em> here since June.
              </h3>
              <p>The action began in the past and continues today.</p>
              <details>
                <summary>Show the formula</summary>Subject + have or has + past participle
              </details>
            </div>
          </div>
        </section>
        <section className="wrap split band">
          <div>
            <p className="kicker">Your first session</p>
            <h2>Start with a story.</h2>
            <p>Read a chapter, listen to the passage and test what you remember.</p>
            <Link href="/library">
              Visit the library <ArrowRight />
            </Link>
          </div>
          <div>
            {[
              [
                'Can I practice without an account?',
                'Yes. Explore the grammar reference and book previews, or try the sample test. Sign in to save your progress.',
              ],
              [
                'How do I earn XP?',
                'Complete chapters and practice questions. Open My Progress to review your saved work.',
              ],
              [
                'Is this an official English exam?',
                'No. Your practice score shows how many questions you answered correctly.',
              ],
              [
                'When does the studio use AI?',
                'When configured, Gemini can prepare exercises and offer feedback. Offline exercises are labelled and writing grades require AI.',
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

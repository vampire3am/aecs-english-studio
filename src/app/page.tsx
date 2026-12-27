import { Header, Footer } from '@/components/Site';
import Link from 'next/link';
import { ArrowUpRight, AudioLines, BookOpen, MessagesSquare, PenLine } from 'lucide-react';
export default function Home() {
  return (
    <>
      <Header />
      <main className="welcome">
        <section className="wrap intro">
          <div>
            <span className="eyeline">AECS English · AI learning & exam preparation</span>
            <h1>
              Make English
              <br />
              your own<span>.</span>
            </h1>
            <p>
              Learn on your terms. Build a daily routine, practise real conversations and prepare
              for your exam with targeted practice and AI feedback.
            </p>
            <div className="en-row">
              <Link className="go" href="/learn/plan">
                Build my plan <ArrowUpRight />
              </Link>
              <a href="#paths">Explore pathways ↓</a>
            </div>
          </div>
          <div className="demo">
            <div className="en-row">
              <PenLine /> Writing workshop · Try a correction
            </div>
            <blockquote>
              “I’ve lived here <del>since</del> three years.”
            </blockquote>
            <details>
              <summary>Which word fits better?</summary>
              <p>
                Use <b>for</b> with a duration. Use <b>since</b> with a starting point, like Monday.
              </p>
            </details>
          </div>
        </section>
        <section className="wrap" id="paths">
          <span className="eyeline">Choose a pathway</span>
          <h2>What are you working towards?</h2>
          <div className="duo">
            <article>
              <BookOpen />
              <h3>Everyday English</h3>
              <p>
                Follow A1–C2 lessons. Read for meaning, listen for details and put new vocabulary to
                work in speaking and writing.
              </p>
              <Link href="/learn/course">Explore lessons →</Link>
            </article>
            <article id="exams">
              <AudioLines />
              <h3>Exam preparation</h3>
              <p>
                Try targeted tasks for Duolingo English Test, PTE Academic, IELTS Academic or
                General Training, TOEFL iBT and CEFR.
              </p>
              <Link href="/learn/exams">Choose an exam →</Link>
            </article>
          </div>
        </section>
        <section id="tutor" className="wrap">
          <MessagesSquare />
          <h2>Turn a mistake into a lesson.</h2>
          <p>
            Ask your AI English tutor to explain a correction, compare two sentences or give you
            another exercise on the same topic.
          </p>
          <Link className="go" href="/learn/tutor">
            Open the tutor <ArrowUpRight />
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}

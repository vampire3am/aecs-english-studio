import { Header, Footer, Title } from '@/components/Site';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export const metadata = { title: 'English Skills & Curriculum | AECS English Studio' };

export default function Courses() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="Learning guide" title="Choose a skill.">
          Pick a starting point. Switch activities any time in your studio.
        </Title>
        {[
          [
            'reading',
            'Reading',
            'Read a chapter and complete a question about the passage.',
            '/library',
          ],
          ['writing', 'Writing', 'Respond to a prompt and review suggested revisions.'],
          ['speaking', 'Speaking', 'Practise a conversation or read a phrase aloud.'],
          ['listening', 'Listening', 'Compare accents with adjustable playback and a transcript.'],
          [
            'arena',
            'Grammar',
            'Explore structures and practise with word tiles and short answers.',
            '/grammar',
          ],
          ['vocab', 'Vocabulary', 'Study a word pack and test your spelling.'],
          ['exam', 'Practice test', 'Answer 20 questions and review your mistakes.', '/practice'],
        ].map(([tab, name, desc, link], i) => (
          <article key={tab} id={tab} className="row">
            <span>0{i + 1}</span>
            <h2>{name}</h2>
            <p>{desc}</p>
            <Link href={link || '/learn?tab=' + tab}>
              {link ? 'Explore' : 'Open studio'} <ArrowRight />
            </Link>
          </article>
        ))}
      </main>
      <Footer />
    </>
  );
}

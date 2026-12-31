import { Header, Footer, Title } from '@/components/Site';
import Link from 'next/link';

export const metadata = { title: 'Practice Guides & Formats | AECS English Studio' };

export default function Practice() {
  return (
    <>
      <Header />
      <main className="wrap content">
        <Title label="Practice test" title="Check your understanding.">
          Try these examples. The full test includes 20 questions and a review of each answer.
        </Title>
        {[
          [
            'She ___ here since 2022.',
            'lives · has lived · lived',
            'Has lived. Use the present perfect for an action continuing into the present.',
          ],
          [
            'Which word contains a silent letter?',
            'knee · cat · sun',
            'Knee. The initial k is silent.',
          ],
          [
            'Which word means to change something for a new situation?',
            'adopt · adapt · admire',
            'Adapt. For example, we adapted the lesson for beginners.',
          ],
        ].map(([q, o, a]) => (
          <section key={q} className="sheet">
            <h2>{q}</h2>
            <p>{o}</p>
            <details>
              <summary>Check answer</summary>
              {a}
            </details>
          </section>
        ))}
        <Link href="/learn?tab=exam" className="primary">
          Open full practice test
        </Link>
      </main>
      <Footer />
    </>
  );
}

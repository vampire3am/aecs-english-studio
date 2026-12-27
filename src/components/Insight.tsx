'use client';
import Link from 'next/link';
import { useState } from 'react';
import { post } from './request';
export default function Insight() {
  const [answer, set] = useState<{ item: string; name: string; evidence: string }>(),
    [status, tell] = useState(''),
    [busy, wait] = useState(false);
  async function ask() {
    wait(true);
    tell('Checking your results…');
    try {
      set(await post({ action: 'insight' }));
      tell('');
    } catch (e) {
      tell((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div aria-live="polite">
      {answer ? (
        <>
          <p>{answer.evidence}</p>
          <Link className="go" href={'/learn/practice?item=' + encodeURIComponent(answer.item)}>
            Gemini pick · {answer.name} →
          </Link>
        </>
      ) : (
        <>
          <button className="go" disabled={busy} onClick={ask}>
            Ask Gemini what to practise
          </button>
          {status && <p>{status}</p>}
        </>
      )}
    </div>
  );
}

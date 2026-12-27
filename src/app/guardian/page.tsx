'use client';
import { useState } from 'react';
import Link from 'next/link';
export default function Guardian() {
  const [message, set] = useState('');
  async function send(action: string, email?: FormDataEntryValue | null) {
    try {
      const r = await fetch('/api/auth/guardian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, email, code: location.hash.slice(1) }),
      });
      const result = await r.json();
      set(result.error || result.message);
    } catch {
      set('Request failed. Please retry.');
    }
  }
  return (
    <main className="auth-bg">
      <section className="auth">
        <h1>Guardian access</h1>
        <p>
          Review the <Link href="/privacy">privacy guide</Link>. Approval allows storage of a
          learner profile, exercises, scores and written responses. Only approve a request you
          recognise as the responsible adult. Withdrawal suspends access immediately.
        </p>
        <button className="primary" onClick={() => send('approve')}>
          Approve using email link
        </button>
        <button onClick={() => send('withdraw')}>Withdraw consent</button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send('request', new FormData(e.currentTarget).get('email'));
          }}
        >
          <label>
            Student email
            <input name="email" type="email" required />
          </label>
          <button className="primary">Request a new guardian link</button>
        </form>
        <p role="status">{message}</p>
        <Link href="/login">Sign in</Link>
      </section>
    </main>
  );
}

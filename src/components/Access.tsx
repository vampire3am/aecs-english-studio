'use client';
import { returnPath } from '@/lib/returnPath';
import Link from 'next/link';
import { useState } from 'react';
const titles = {
  login: 'Welcome back.',
  register: 'Join the studio.',
  recover: 'Reset your password.',
  reset: 'Set a new password.',
  verify: 'Confirm your email.',
  account: 'Your account.',
};
export default function Access({
  mode,
  profile,
}: {
  mode: keyof typeof titles;
  profile?: { fullName: string; level: string; email: string; verified: boolean; age: number };
}) {
  const [message, notice] = useState(''),
    [busy, wait] = useState(false),
    [age, setAge] = useState(16);
  const signup = mode === 'register',
    login = mode === 'login',
    account = mode === 'account';
  async function run(action: string, data: Record<string, unknown> = {}) {
    wait(true);
    notice('');
    try {
      const response = await fetch(
        '/api/auth/' +
          (action === 'login' || action === 'register' || action === 'logout' ? action : 'account'),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...data,
            guardian: data.guardian || undefined,
            action,
            token: location.hash.slice(1),
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        notice(result.error || 'Could not complete that request. Try again.');
        return;
      }
      if (result.pending) {
        notice(result.message);
        return;
      }
      if (action === 'register' || action === 'login') {
        const target = new URLSearchParams(location.search).get('tab');
        const next = new URLSearchParams(location.search).get('next');
        location.replace(
          returnPath(next) || '/learn' + (target ? '?tab=' + encodeURIComponent(target) : ''),
        );
        return;
      }
      if (action === 'logout') {
        location.replace('/login');
        return;
      }
      if (action === 'delete' || action === 'reset' || action === 'verify') {
        location.replace('/login');
        return;
      }
      notice(result.message || 'Changes saved.');
    } catch {
      notice('Connection interrupted. Please retry.');
    } finally {
      wait(false);
    }
  }
  return (
    <section className="auth">
      <h1>{titles[mode]}</h1>
      {profile && (
        <p>
          {profile.email} · {profile.verified ? 'Verified' : 'Unverified'}
        </p>
      )}
      {mode === 'recover' && <p>Enter your account email to request a one-time link.</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(mode, Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        {(signup || account) && (
          <label>
            Full name
            <input
              required
              name="fullName"
              autoComplete="name"
              defaultValue={profile?.fullName}
              minLength={2}
              maxLength={80}
            />
          </label>
        )}
        {(login || signup || mode === 'recover') && (
          <label>
            Email
            <input type="email" required name="email" autoComplete="email" />
          </label>
        )}
        {signup && (
          <label>
            Age
            <input
              name="age"
              type="number"
              min={6}
              max={99}
              required
              value={age || ''}
              onChange={(e) => setAge(Number(e.target.value))}
            />
          </label>
        )}
        {(signup || account) && (
          <label>
            Practice level
            <select name="level" defaultValue={profile?.level || 'beginner'}>
              <option value="beginner">Beginner</option>
              <option value="easy">Elementary</option>
              <option value="intermediate">Intermediate</option>
              {(profile?.age ?? age) >= 13 && <option value="hard">Advanced</option>}
            </select>
          </label>
        )}
        {(signup || login || mode === 'reset') && (
          <label>
            {login ? 'Password' : 'Password · 10 characters minimum'}
            <input
              name="password"
              type="password"
              required
              autoComplete={login ? 'current-password' : 'new-password'}
              minLength={login ? 1 : 10}
              maxLength={256}
            />
          </label>
        )}
        {signup && (
          <>
            <p>
              Read how the studio uses your work in our <Link href="/privacy">privacy guide</Link>.
            </p>
            {age < 18 && (
              <label>
                Guardian email (required below your regional consent age)
                <input name="guardian" type="email" required={age < 13} />
              </label>
            )}
            <Link href="/guardian">Manage guardian consent</Link>
          </>
        )}
        <button className="primary" disabled={busy} type="submit">
          {busy
            ? 'Please wait…'
            : {
                login: 'Sign in',
                register: 'Create account',
                recover: 'Send reset link',
                reset: 'Save password',
                verify: 'Verify email',
                account: 'Save changes',
              }[mode]}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      {account && (
        <>
          {!profile?.verified && (
            <p>
              <button disabled={busy} onClick={() => run('send')}>
                Send verification email
              </button>
            </p>
          )}
          <p>
            <button type="button" className="quiet" disabled={busy} onClick={() => run('logout')}>
              Sign out
            </button>
            <Link href="/learn">Return to studio</Link>
          </p>
          <details className="mt-6">
            <summary>Delete account</summary>
            <p>This permanently removes your account and saved work.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (confirm('Permanently delete this account and all saved work?'))
                  run('delete', Object.fromEntries(new FormData(e.currentTarget)));
              }}
            >
              <label>
                Current password
                <input name="password" type="password" required />
              </label>
              <button className="mt-4 text-red-700" disabled={busy}>
                Delete permanently
              </button>
            </form>
          </details>
        </>
      )}
      {login && (
        <>
          <p>
            <Link href="/recover">Forgot password?</Link>
          </p>
          <p>
            New here? <Link href="/register">Create an account</Link>
          </p>
        </>
      )}
      {!login && !account && (
        <p>
          <Link href="/login">Back to sign in</Link>
        </p>
      )}
    </section>
  );
}

'use client';
import { returnPath } from '@/lib/returnPath';
import Link from 'next/link';
import { useSyncExternalStore, useState } from 'react';
import { Eye, EyeOff, CheckCircle2 } from 'lucide-react';
const subscribe = () => () => {};
function useDestination() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  );
  const params = new URLSearchParams(search),
    next = returnPath(params.get('next'));
  return next
    ? '?next=' + encodeURIComponent(next)
    : params.get('tab')
      ? '?tab=' + encodeURIComponent(params.get('tab')!)
      : '';
}
function useGoogleError() {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  );
  const code = new URLSearchParams(search).get('googleError');
  const map: Record<string, string> = {
    setup:
      'Google sign-in is temporarily unavailable. Please sign in or register using your email below.',
    cancelled: 'Google sign-in was cancelled. Pick an account or continue with email below.',
    verified_email: 'Please select a Google account with a verified email address.',
    blocked: 'This account is restricted. Contact the studio.',
    guardian: 'This account requires guardian consent first.',
    failed: 'Could not complete Google sign-in. Please retry.',
  };
  return code ? map[code] || map.failed : '';
}
function useSearchFlag(param: string) {
  const search = useSyncExternalStore(
    subscribe,
    () => location.search,
    () => '',
  );
  return new URLSearchParams(search).get(param);
}
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3a7.17 7.17 0 0 1-10.7-3.77H1.36v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.37 14.32a7.2 7.2 0 0 1 0-4.64V6.59H1.36a12 12 0 0 0 0 10.82l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.36 6.59l4.01 3.09A7.17 7.17 0 0 1 12 4.75Z"
      />
    </svg>
  );
}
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
  googlePending,
}: {
  mode: keyof typeof titles;
  profile?: {
    fullName: string;
    level: string;
    email: string;
    verified: boolean;
    age: number;
    ageConfirmed?: boolean;
    deleteReauthReady?: boolean;
  };
  googlePending?: { email: string; fullName: string };
}) {
  const [message, notice] = useState(''),
    [busy, wait] = useState(false),
    [age, setAge] = useState(0),
    [confirmAgeVal, setConfirmAgeVal] = useState(profile?.age || 18),
    [visible, reveal] = useState(false),
    [setPasswordByEmail, togglePasswordByEmail] = useState(false),
    [pending, confirmSignup] = useState(false);
  const destination = useDestination();
  const googleError = useGoogleError();
  const deleteError = useSearchFlag('deleteError');
  const deleteTokenFlag = useSearchFlag('deleteToken');
  const confirmFlag = useSearchFlag('confirm');
  const signup = mode === 'register',
    login = mode === 'login',
    recover = mode === 'recover',
    account = mode === 'account';
  const isGoogleSignup = signup && Boolean(googlePending);
  async function run(action: string, data: Record<string, unknown> = {}) {
    wait(true);
    notice('');
    try {
      const endpoint =
        action === 'googleComplete'
          ? '/api/auth/google/complete'
          : '/api/auth/' +
            (action === 'login' || action === 'register' || action === 'logout'
              ? action
              : 'account');
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          guardian: data.guardian || undefined,
          setPasswordByEmail: signup && !isGoogleSignup ? setPasswordByEmail : undefined,
          action,
          token: location.hash.slice(1),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        notice(result.error || 'Could not complete that request. Try again.');
        return;
      }
      if (result.pending) {
        if (signup) confirmSignup(true);
        notice(result.message);
        if (action === 'confirmAge') {
          location.replace('/login');
        }
        return;
      }
      if (action === 'googleComplete' && result.destination) {
        location.replace(result.destination);
        return;
      }
      if (action === 'register' || action === 'login') {
        const target = new URLSearchParams(location.search).get('tab');
        const next = new URLSearchParams(location.search).get('next');
        location.replace(
          returnPath(next) ||
            (action === 'register'
              ? '/placement'
              : '/learn' + (target ? '?tab=' + encodeURIComponent(target) : '')),
        );
        return;
      }
      if (action === 'logout' || action === 'delete' || action === 'reset' || action === 'verify') {
        location.replace('/login');
        return;
      }
      if (action === 'confirmAge') {
        location.replace('/account');
        return;
      }
      notice(result.message || 'Changes saved.');
    } catch {
      notice('Connection interrupted. Please retry.');
    } finally {
      wait(false);
    }
  }
  if (signup && pending)
    return (
      <section className="auth confirmation" role="status">
        <CheckCircle2 size={40} />
        <h1>You have been registered.</h1>
        <p>{message}</p>
        <div className="en-row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <Link className="primary" href={'/login?next=' + encodeURIComponent('/placement')}>
            Start with placement test →
          </Link>
          <Link className="quiet" href={'/login' + destination}>
            I know my level — continue to sign in →
          </Link>
        </div>
        <button
          type="button"
          onClick={() => {
            confirmSignup(false);
            notice('');
          }}
        >
          Back to registration
        </button>
      </section>
    );
  const shownMessage = message || googleError;
  return (
    <section className="auth">
      {(login || signup) && <span className="stamp">Student access</span>}
      <h1>{titles[mode]}</h1>
      {profile && (
        <p className="identity">
          <b>{profile.fullName}</b>
          {profile.email} · {profile.verified ? 'Verified' : 'Unverified'}
        </p>
      )}
      {recover && <p>Enter your account email to request a one-time link, or sign in with Google.</p>}
      {(login || (signup && !isGoogleSignup) || recover) && (
        <div className="googleAuthBlock">
          <a className="googleAuthBtn" href={'/api/auth/google' + destination}>
            <GoogleMark />
            <span>Continue with Google</span>
          </a>
          <span className="authHint">Choose from any of your Google accounts</span>
          <div className="authDivider" aria-hidden="true">
            <span>or with email</span>
          </div>
        </div>
      )}
      {isGoogleSignup && googlePending && (
        <p className="identity" role="status">
          <b>Google verified</b>
          {googlePending.email} · Confirm your name, age and starting level to finish creating your account.
        </p>
      )}
      {account && profile && profile.ageConfirmed === false && (
        <section className="box mt-4 mb-6" aria-label="Confirm your profile and age">
          <h2>{confirmFlag ? 'Confirm your name and age to continue' : 'Confirm your age'}</h2>
          <p>
            Please confirm your full name and age before opening AI practice or speech recording.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run('confirmAge', Object.fromEntries(new FormData(e.currentTarget)));
            }}
          >
            <label>
              Full name
              <input
                required
                name="fullName"
                defaultValue={profile.fullName}
                minLength={2}
                maxLength={80}
              />
            </label>
            <label>
              Age
              <input
                required
                name="age"
                type="number"
                min={6}
                max={99}
                value={confirmAgeVal || ''}
                onChange={(e) => setConfirmAgeVal(Number(e.target.value))}
              />
            </label>
            {confirmAgeVal > 0 && confirmAgeVal < 18 && (
              <label>
                Guardian email (required below your regional consent age)
                <input name="guardian" type="email" required={confirmAgeVal < 13} />
              </label>
            )}
            <label>
              Practice level
              <select name="level" defaultValue={profile.level}>
                <option value="beginner">Beginner</option>
                <option value="easy">Elementary</option>
                <option value="intermediate">Intermediate</option>
                <option value="hard">Advanced</option>
              </select>
              {confirmAgeVal > 0 && confirmAgeVal < 13 && (
                <small>Under-13 learners require guardian consent before opening Advanced AI tasks.</small>
              )}
            </label>
            <button className="primary mt-2" disabled={busy} type="submit">
              {busy ? 'Please wait…' : 'Confirm profile & age'}
            </button>
          </form>
        </section>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(
            isGoogleSignup ? 'googleComplete' : mode,
            Object.fromEntries(new FormData(e.currentTarget)),
          );
        }}
      >
        {(signup || account) && (
          <label>
            Full name
            <input
              required
              name="fullName"
              autoComplete="name"
              defaultValue={googlePending?.fullName || profile?.fullName}
              minLength={2}
              maxLength={80}
            />
          </label>
        )}
        {(login || (signup && !isGoogleSignup) || recover) && (
          <label>
            Email
            <input type="email" required name="email" autoComplete="email" />
          </label>
        )}
        {signup && (
          <label className="entryAge">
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
          <label className="entryLevel">
            Practice level
            <select name="level" defaultValue={profile?.level || 'beginner'}>
              <option value="beginner">Beginner</option>
              <option value="easy">Elementary</option>
              <option value="intermediate">Intermediate</option>
              <option value="hard">Advanced</option>
            </select>
            {(profile?.age ?? age) > 0 && (profile?.age ?? age) < 13 && (
              <small>Under-13 accounts need guardian approval before Advanced AI tasks unlock.</small>
            )}
          </label>
        )}
        {signup && !isGoogleSignup && (
          <label className="authCheckRow">
            <input
              type="checkbox"
              checked={setPasswordByEmail}
              onChange={(e) => togglePasswordByEmail(e.target.checked)}
            />
            <span>Email me a link to set my password</span>
          </label>
        )}
        {((signup && !isGoogleSignup && !setPasswordByEmail) || login || mode === 'reset') && (
          <div className="entryPassword">
            <label htmlFor="entry-password">
              {login ? 'Password' : 'Password · 10 characters minimum'}
            </label>
            <div>
              <input
                id="entry-password"
                name="password"
                type={visible ? 'text' : 'password'}
                required
                autoComplete={login ? 'current-password' : 'new-password'}
                minLength={login ? 1 : 10}
                maxLength={256}
              />
              <button
                type="button"
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>
        )}
        {signup && (
          <>
            <p>
              Read how the studio uses your work in our <Link href="/privacy">privacy guide</Link>.
            </p>
            {age > 0 && age < 18 && (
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
      {shownMessage && <p role="status">{shownMessage}</p>}
      {account && (
        <>
          {!profile?.verified && (
            <p>
              <button
                type="button"
                className="quiet"
                disabled={busy}
                onClick={() => run('send')}
              >
                Send verification email
              </button>
            </p>
          )}
          <div className="en-row accountActions">
            <button type="button" className="quiet" disabled={busy} onClick={() => run('logout')}>
              Sign out
            </button>
            <Link href="/recover">Reset password</Link>
          </div>
          <div className="actionStrip">
            <Link href="/learn/plan">Learning goals →</Link>
            <Link href="/privacy">Privacy →</Link>
            <Link href="/guardian">Guardian consent →</Link>
          </div>
          <details
            className="mt-6 danger"
            open={Boolean(profile?.deleteReauthReady || deleteTokenFlag || deleteError)}
          >
            <summary>Delete account</summary>
            <p>This permanently removes your account and saved work.</p>
            {deleteError === 'mismatch' && (
              <p role="status">
                Please sign in with the Google account linked to this profile to confirm deletion.
              </p>
            )}
            {profile?.deleteReauthReady || deleteTokenFlag ? (
              <div className="mt-3">
                <p>
                  {profile?.deleteReauthReady
                    ? 'Google re-authentication confirmed.'
                    : 'Email deletion link loaded.'}
                </p>
                <button
                  type="button"
                  className="mt-2 text-red-700"
                  disabled={busy}
                  onClick={() => {
                    if (confirm('Permanently delete this account and all saved work?'))
                      run('delete');
                  }}
                >
                  Confirm permanent deletion
                </button>
              </div>
            ) : (
              <>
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
                <div className="en-row accountActions mt-4">
                  <a className="quiet" href="/api/auth/google?purpose=delete">
                    Re-authenticate with Google to delete
                  </a>
                  <button
                    type="button"
                    className="quiet"
                    disabled={busy}
                    onClick={() => run('sendDelete')}
                  >
                    Email me a deletion link
                  </button>
                </div>
              </>
            )}
          </details>
        </>
      )}
      {login && (
        <>
          <p>
            <Link href="/recover">Forgot password?</Link>
          </p>
          <p>
            New here? <Link href={'/register' + destination}>Create an account</Link>
          </p>
        </>
      )}
      {!login && !account && (
        <p>
          <Link href={'/login' + destination}>Back to sign in</Link>
        </p>
      )}
    </section>
  );
}

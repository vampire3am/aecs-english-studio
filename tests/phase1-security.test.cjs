const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
const fs = require('node:fs');

test('Phase 1 security & privacy controls (B01-B06, B32)', { timeout: 60000 }, async (t) => {
  const secret = randomUUID();
  const proc = spawn(
    process.execPath,
    [
      '-r',
      './tests/local.cjs',
      'node_modules/next/dist/bin/next',
      'start',
      '-H',
      '127.0.0.1',
      '-p',
      '3475',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        GEMINI_API_KEY: 'test-only',
        GOOGLE_CLIENT_ID: 'test-google-client-id',
        GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://127.0.0.1:3475',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        STAFF_EMAILS: 'staff-target@example.com',
        NODE_ENV: 'production',
      },
    },
  );
  const emails = [];
  proc.on('message', (m) => {
    if (m.emailSent) emails.push(m.emailSent);
  });
  t.after(() => proc.kill());

  const origin = 'http://127.0.0.1:3475';
  const apiBase = origin + '/api/';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(apiBase + 'health')).ok) break;
    } catch {}
    await pause(300);
  }
  assert.equal(proc.exitCode, null);

  async function req(path, { method, body, cookie = '' } = {}) {
    const res = await fetch(origin + path, {
      method: method || (body ? 'POST' : 'GET'),
      redirect: 'manual',
      headers: {
        ...(cookie ? { cookie } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    let mergedCookie = cookie;
    if (setCookies.length) {
      const jar = new Map(
        cookie
          .split(';')
          .map((c) => c.trim())
          .filter(Boolean)
          .map((c) => {
            const idx = c.indexOf('=');
            return [c.slice(0, idx), c.slice(idx + 1)];
          }),
      );
      for (const sc of setCookies) {
        const kv = sc.split(';')[0];
        const idx = kv.indexOf('=');
        const k = kv.slice(0, idx);
        const v = kv.slice(idx + 1);
        if (!v) jar.delete(k);
        else jar.set(k, v);
      }
      mergedCookie = [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
    }
    return { res, cookie: mergedCookie, text: await res.text() };
  }

  async function runGoogleSignIn(claims, initialCookie = '', purpose = '') {
    const startUrl = '/api/auth/google' + (purpose ? `?purpose=${purpose}` : '');
    const start = await req(startUrl, { cookie: initialCookie });
    assert.ok([302, 307].includes(start.res.status));
    const loc = new URL(start.res.headers.get('location'));
    const state = loc.searchParams.get('state');
    const nonce = loc.searchParams.get('nonce');
    const code = Buffer.from(JSON.stringify({ ...claims, nonce })).toString('base64url');
    return req(`/api/auth/google/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`, {
      cookie: start.cookie,
    });
  }

  // B06: Security headers on /login
  const loginPage = await fetch(origin + '/login');
  assert.ok(loginPage.headers.get('content-security-policy-report-only'), 'B06: missing CSP Report-Only');
  assert.equal(loginPage.headers.get('x-content-type-options'), 'nosniff', 'B06: missing X-Content-Type-Options');
  assert.ok(loginPage.headers.get('referrer-policy'), 'B06: missing Referrer-Policy');
  assert.match(loginPage.headers.get('permissions-policy') || '', /microphone=\(self\)/, 'B06: missing Permissions-Policy');
  assert.equal(loginPage.headers.get('x-frame-options'), 'DENY', 'B06: missing X-Frame-Options');

  // B32: No developer wording leaked to students
  const accessCode = fs.readFileSync('src/components/Access.tsx', 'utf8');
  assert.doesNotMatch(accessCode, /GOOGLE_CLIENT_ID|Vercel Environment Variables/i, 'B32: dev string in Access.tsx');

  // B01: Attacker registers unverified staff email with attacker password, owner signs in with Google
  const attackerPassword = randomUUID();
  const attackerEmail = 'staff-target@example.com';
  const reg = await req('/api/auth/register', {
    body: { email: attackerEmail, password: attackerPassword, age: 25, fullName: 'Fake Staff' },
  });
  assert.equal(reg.res.status, 202);
  const attackerLogin = await req('/api/auth/login', {
    body: { email: attackerEmail, password: attackerPassword },
  });
  assert.equal(attackerLogin.res.status, 200);
  const attackerCookie = attackerLogin.cookie;
  const attackerAdmin = await req('/admin', { cookie: attackerCookie });
  assert.match(attackerAdmin.text, /NEXT_HTTP_ERROR_FALLBACK|404/);

  const ownerCb = await runGoogleSignIn({
    sub: 'google-sub-staff-1',
    email: attackerEmail,
    name: 'Real Staff Owner',
    email_verified: true,
  });
  assert.ok([302, 307].includes(ownerCb.res.status));
  // Attacker's old cookie AND attacker's password MUST BOTH FAIL after owner claims via Google
  assert.equal((await req('/api/auth/me', { cookie: attackerCookie })).res.status, 401, 'B01: attacker cookie still valid');
  const attackerRetry = await req('/api/auth/login', {
    body: { email: attackerEmail, password: attackerPassword },
  });
  assert.equal(attackerRetry.res.status, 401, 'B01: attacker password still works after Google login');
  const attackerAdminAfter = await req('/admin', { cookie: attackerCookie });
  assert.match(attackerAdminAfter.text, /NEXT_HTTP_ERROR_FALLBACK|404/);

  // Confirm owner age on unverified-takeover flow before using AI/recording
  const ownerMeBefore = await req('/api/auth/me', { cookie: ownerCb.cookie });
  assert.equal(ownerMeBefore.res.status, 200);
  assert.equal(JSON.parse(ownerMeBefore.text).student.ageConfirmed, false, 'B01/B02: ageConfirmed should be false after unverified Google claim');
  assert.equal((await req('/api/tts', { cookie: ownerCb.cookie, body: { text: 'Hello' } })).res.status, 503);
  assert.equal((await req('/api/academic', { cookie: ownerCb.cookie, body: { action: 'create' } })).res.status, 403);
  assert.equal((await req('/api/pronunciation', { cookie: ownerCb.cookie, body: {} })).res.status, 403);
  const confirmOwner = await req('/api/auth/account', {
    cookie: ownerCb.cookie,
    body: { action: 'confirmAge', fullName: 'Real Staff Owner', age: 29, level: 'intermediate' },
  });
  assert.equal(confirmOwner.res.status, 200);
  const ownerAdmin = await req('/admin', { cookie: confirmOwner.cookie });
  assert.equal(ownerAdmin.res.status, 200);
  assert.doesNotMatch(ownerAdmin.text, /NEXT_HTTP_ERROR_FALLBACK/);

  // B02: New Google user does not auto-become age 18; child under 13 goes through guardian consent
  const childGoogle = await runGoogleSignIn({
    sub: 'google-sub-child-1',
    email: 'googlekid@example.com',
    name: 'Google Kid',
    email_verified: true,
  });
  assert.ok([302, 307].includes(childGoogle.res.status));
  assert.match(childGoogle.res.headers.get('location') || '', /\/register\?google=1/);
  assert.equal((await req('/api/auth/me', { cookie: childGoogle.cookie })).res.status, 401, 'B02: user must not exist yet before confirming age');

  const completeChild = await req('/api/auth/google/complete', {
    cookie: childGoogle.cookie,
    body: {
      fullName: 'Google Kid',
      age: 11,
      level: 'beginner',
      guardian: 'kidguardian@example.com',
    },
  });
  assert.equal(completeChild.res.status, 202, completeChild.text);
  assert.equal((await req('/api/auth/me', { cookie: completeChild.cookie })).res.status, 401, 'B02: child must await guardian consent');

  // New adult Google user completes age confirmation -> signed in & ageConfirmed: true -> can delete via Google reauth (B03)
  const adultGoogle = await runGoogleSignIn({
    sub: 'google-sub-adult-1',
    email: 'googleadult@example.com',
    name: 'Google Adult',
    email_verified: true,
  });
  const completeAdult = await req('/api/auth/google/complete', {
    cookie: adultGoogle.cookie,
    body: { fullName: 'Google Adult', age: 22, level: 'intermediate' },
  });
  assert.equal(completeAdult.res.status, 200, completeAdult.text);
  const adultCookie = completeAdult.cookie;
  const adultMe = JSON.parse((await req('/api/auth/me', { cookie: adultCookie })).text);
  assert.equal(adultMe.student.age, 22);
  assert.equal(adultMe.student.ageConfirmed, true);

  // B05: age never printed in LearnDashboard header
  const dashSrc = fs.readFileSync('src/components/learn/LearnDashboard.tsx', 'utf8');
  assert.doesNotMatch(dashSrc, /student\.age\s*\}\s*yrs|\(<13\)/, 'B05: student age exposed in header');

  // B03: Google user deletes account without knowing password via Google re-auth
  const reauth = await runGoogleSignIn(
    { sub: 'google-sub-adult-1', email: 'googleadult@example.com', name: 'Google Adult', email_verified: true },
    adultCookie,
    'delete',
  );
  assert.match(reauth.res.headers.get('location') || '', /\/account\?deleteReady=1/);
  const delRes = await req('/api/auth/account', {
    cookie: reauth.cookie,
    body: { action: 'delete' },
  });
  assert.equal(delRes.res.status, 200, delRes.text);
  assert.equal((await req('/api/auth/me', { cookie: adultCookie })).res.status, 401);

  // B04: Guardian emails enforce 10-min cooldown and 5/day limit while returning generic message
  const beforeCount = emails.filter((e) => e.to === 'kidguardian@example.com').length;
  assert.equal(beforeCount, 1);
  const spam1 = await req('/api/auth/guardian', { body: { action: 'request', email: 'googlekid@example.com' } });
  assert.equal(spam1.res.status, 200);
  const afterCount = emails.filter((e) => e.to === 'kidguardian@example.com').length;
  assert.equal(afterCount, 1, 'B04: second guardian email sent within 10 minutes');

  // Verify 5/day limit by ageing only the 10-min window between requests 2..5, then testing #6 is suppressed
  const ageWindow = async () => {
    const done = require('node:events').once(proc, 'message', { signal: AbortSignal.timeout(4000) });
    proc.send('expireGuardianCooldown');
    await done;
  };
  for (let i = 2; i <= 5; i++) {
    await ageWindow();
    const res = await req('/api/auth/guardian', { body: { action: 'request', email: 'googlekid@example.com' } });
    assert.equal(res.res.status, 200);
    await pause(80);
  }
  assert.equal(emails.filter((e) => e.to === 'kidguardian@example.com').length, 5);
  await ageWindow();
  await req('/api/auth/guardian', { body: { action: 'request', email: 'googlekid@example.com' } });
  await pause(80);
  assert.equal(
    emails.filter((e) => e.to === 'kidguardian@example.com').length,
    5,
    'B04: 6th guardian email within 24 hours should be suppressed',
  );

  // B03 (email token path): Google user with email access deletes account using emailed link without password
  const secondGoogle = await runGoogleSignIn({
    sub: 'google-sub-adult-2',
    email: 'googledeletebyemail@example.com',
    name: 'Delete By Email',
    email_verified: true,
  });
  const secondDone = await req('/api/auth/google/complete', {
    cookie: secondGoogle.cookie,
    body: { fullName: 'Delete By Email', age: 23, level: 'intermediate' },
  });
  assert.equal(secondDone.res.status, 200);
  const delEmailReq = await req('/api/auth/account', {
    cookie: secondDone.cookie,
    body: { action: 'sendDelete' },
  });
  assert.equal(delEmailReq.res.status, 200);
  await pause(120);
  const sentMail = emails.findLast((e) => e.to === 'googledeletebyemail@example.com');
  assert.ok(sentMail, 'B03: delete link email not captured');
  const deleteToken = sentMail.text.split('#')[1];
  const emailDelRes = await req('/api/auth/account', {
    cookie: secondDone.cookie,
    body: { action: 'delete', token: deleteToken },
  });
  assert.equal(emailDelRes.res.status, 200);
  assert.equal((await req('/api/auth/me', { cookie: secondDone.cookie })).res.status, 401);
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
const fs = require('node:fs');

test('Phase 8 CI, self-hosted fonts, CSS token unification & unused SVG cleanup (B34, B35)', () => {
  const layout = fs.readFileSync('src/app/layout.tsx', 'utf8');
  assert.doesNotMatch(layout, /next\/font\/google/, 'B34: layout must not fetch Google Fonts online during build');
  assert.match(layout, /next\/font\/local/, 'B34: expected localFont in layout.tsx');
  assert.match(layout, /\.\/tokens\.css/, 'B35: shared tokens.css not imported');
  for (const woff of ['space-grotesk.woff2', 'plus-jakarta-sans.woff2', 'jetbrains-mono.woff2']) {
    assert.ok(fs.existsSync('src/app/fonts/' + woff), 'Missing self-hosted font ' + woff);
  }

  for (const starter of ['file.svg', 'globe.svg', 'next.svg', 'vercel.svg', 'window.svg']) {
    assert.equal(fs.existsSync('public/' + starter), false, 'B35: unused starter SVG still present: ' + starter);
  }

  const ci = fs.readFileSync('.github/workflows/checks.yml', 'utf8');
  assert.match(ci, /typecheck/, 'B34: CI missing typecheck');
  assert.match(ci, /test:catalogue/, 'B34: CI missing catalogue suite');
  assert.match(ci, /test:browser/, 'B34: CI missing browser suite');
  assert.match(ci, /npm audit/, 'B34: CI missing production dependency audit');
});

test('Phase 8 E2E user workflow & strict cross-account isolation', { timeout: 90000 }, async (t) => {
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
      '3482',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '40',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://127.0.0.1:3482',
        MAIL_FROM: 'test@example.com',
        STAFF_EMAILS: 'staff8@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const origin = 'http://127.0.0.1:3482';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(origin + '/api/health')).ok) break;
    } catch {}
    await pause(300);
  }

  async function api(cookie, route, data, status = 200) {
    const res = await fetch(origin + '/api/' + route, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    });
    const text = await res.text();
    assert.equal(res.status, status, route + ' -> ' + text.slice(0, 200));
    const nextCookie = res.headers.has('set-cookie')
      ? res.headers.get('set-cookie').split(';')[0]
      : cookie;
    return { json: JSON.parse(text), cookie: nextCookie };
  }

  // Account A & Account B
  const aCreds = { email: 'stuA@example.com', password: randomUUID(), age: 21, fullName: 'Student A' };
  const bCreds = { email: 'stuB@example.com', password: randomUUID(), age: 22, fullName: 'Student B' };
  const staffCreds = { email: 'staff8@example.com', password: randomUUID(), age: 30, fullName: 'Staff Eight' };

  await api('', 'auth/register', aCreds, 202);
  await api('', 'auth/register', bCreds, 202);
  await api('', 'auth/register', staffCreds, 202);
  const aCookie = (await api('', 'auth/login', aCreds)).cookie;
  const bCookie = (await api('', 'auth/login', bCreds)).cookie;
  const staffCookie = (await api('', 'auth/login', staffCreds)).cookie;

  // Student A starts Placement, Session practice, Academic Mock, and DET Mock
  const aPlace = (await api(aCookie, 'placement', { action: 'start' })).json;
  const aSess = (await api(aCookie, 'session', { action: 'begin', id: 'unit0r', timed: false })).json;
  const aAcad = (await api(aCookie, 'academic', { action: 'create' })).json;
  const aDet = (await api(aCookie, 'exams/mock', { action: 'start', exam: 'Duolingo English Test', mode: 'mock', timed: true })).json;

  // Student A saves a draft answer in DET mock & reloads (resume check)
  await api(aCookie, 'exams/mock', {
    action: 'save',
    key: aDet.key,
    responses: { 'dwp-1': 'Two friends chatting outside a library.' },
  });
  const resumed = (await api(aCookie, 'exams/mock', { action: 'load', key: aDet.key })).json;
  assert.equal(resumed.draft['dwp-1'], 'Two friends chatting outside a library.');

  // Student B MUST NOT be able to inspect or mutate any of Student A's resources (404 / 403)
  await api(bCookie, 'placement', { action: 'answer', key: aPlace.key, answer: 'are' }, 404);
  await api(bCookie, 'session', { action: 'finish', key: aSess.key, response: 'My sister' }, 404);
  await api(bCookie, 'academic', { action: 'load', key: aAcad.key }, 404);
  await api(bCookie, 'exams/mock', { action: 'load', key: aDet.key }, 404);
  await api(bCookie, 'exams/mock', { action: 'save', key: aDet.key, responses: { 'dwp-1': 'Tampered' } }, 404);
  const bAdminRes = await fetch(origin + '/admin', { headers: { cookie: bCookie } });
  const bAdminHtml = await bAdminRes.text();
  assert.ok(
    bAdminRes.status === 404 || /NEXT_HTTP_ERROR_FALLBACK|notFound/i.test(bAdminHtml),
    'Student B accessed /admin without fallback block',
  );

  // Student A completes adaptive Placement + teacher publishes A1 unit -> A passes unit test
  const drafts = (await api(staffCookie, 'curriculum?scope=review')).json;
  const unit = drafts.units[0];
  const lesson = drafts.lessons.find((l) => l.unitId === unit.id);
  await api(staffCookie, 'curriculum', { action: 'approveUnit', unitId: unit.id });
  await api(staffCookie, 'curriculum', { action: 'approveLesson', lessonId: lesson.id });

  const tDetail = (await api(staffCookie, 'curriculum?lesson=' + encodeURIComponent(lesson.slug) + '&preview=draft')).json;
  const unitPass = (
    await api(aCookie, 'curriculum', {
      action: 'submitUnitTest',
      lessonSlug: lesson.slug,
      answers: tDetail.unitTest.map((q) => q.answer),
    })
  ).json;
  assert.equal(unitPass.passed, true);
});

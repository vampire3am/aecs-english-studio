const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('Phase 6 calibration harness unit checks', () => {
  assert.ok(fs.existsSync('scripts/eval-teacher-calibration.mjs'), 'Missing scripts/eval-teacher-calibration.mjs');

  // Default run with missing teacher samples must explicitly report BLOCKED without failing uncontrollably or fabricating samples
  let defaultOut = '';
  try {
    defaultOut = execFileSync(process.execPath, ['scripts/eval-teacher-calibration.mjs'], {
      encoding: 'utf8',
    });
  } catch (e) {
    defaultOut = (e.stdout || '') + (e.stderr || '');
  }
  assert.match(defaultOut, /BLOCKED/i);
  assert.match(defaultOut, /30 writing/i);
  assert.match(defaultOut, /30 speaking/i);

  // Calibrated 30+30 fixture should evaluate and exit 0
  const tmpFile = path.join(os.tmpdir(), 'aecs-calib-' + randomUUID() + '.json');
  const mk = (n, kind) =>
    Array.from({ length: n }, (_, i) => ({
      id: kind + '-' + i,
      teacherScore: 6.5,
      aiScore: i % 2 === 0 ? 6.5 : 7.0,
    }));
  fs.writeFileSync(tmpFile, JSON.stringify({ writing: mk(30, 'w'), speaking: mk(30, 's') }));
  try {
    const okOut = execFileSync(
      process.execPath,
      ['scripts/eval-teacher-calibration.mjs', '--samples', tmpFile],
      { encoding: 'utf8' },
    );
    assert.match(okOut, /PASS|CALIBRATED/i);
    assert.match(okOut, /Writing MAE/i);
    assert.match(okOut, /Speaking MAE/i);
  } finally {
    fs.unlinkSync(tmpFile);
  }
});

test('Phase 6 structured beta feedback & enrolled Ask-a-Teacher review flow', { timeout: 60000 }, async (t) => {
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
      '3480',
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
        APP_URL: 'http://127.0.0.1:3480',
        MAIL_FROM: 'test@example.com',
        STAFF_EMAILS: 'staff6@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const origin = 'http://127.0.0.1:3480';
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

  const stu = { email: 'stu6@example.com', password: randomUUID(), age: 23, fullName: 'Student Six' };
  await api('', 'auth/register', stu, 202);
  const stuCookie = (await api('', 'auth/login', stu)).cookie;

  // 1. Open-ended writing feedback returns beta + scoreRange + 2 strengths + priorityFixes quoting student + improvedVersion + exercise
  const wf = await api(stuCookie, 'ai/writing-feedback', {
    prompt: 'Write a mock-essay about public libraries in your city.',
    submission:
      'Public libraries give students a quiet place to study and read reliable textbooks without noise from traffic.',
  });
  assert.equal(wf.json.beta, true);
  assert.match(wf.json.estimateLabel, /unofficial practice estimate/i);
  assert.ok(wf.json.scoreRange && wf.json.improvedVersion && wf.json.exercise);
  assert.equal(wf.json.strengths.length, 2);
  assert.equal(wf.json.priorityFixes.length, 3);
  assert.ok(wf.json.priorityFixes.every((p) => p.quote && p.fix));

  // 2. Session writing feedback keeps same trustworthy structured beta output
  const openStart = await api(stuCookie, 'session', { action: 'begin', id: 'unit1w', timed: false });
  const openEnd = await api(stuCookie, 'session', {
    action: 'finish',
    key: openStart.json.key,
    response:
      'I missed the bus this morning because roadworks blocked the bridge. Could I submit my worksheet before five o clock?',
  });
  assert.equal(openEnd.json.review.beta, true);
  assert.equal(openEnd.json.review.strengths.length, 2);
  assert.equal(openEnd.json.review.priorityFixes.length, 3);
  assert.ok(openEnd.json.review.improvedVersion);

  // 3. Non-enrolled student cannot request teacher review (403)
  await api(
    stuCookie,
    'classes/review-request',
    {
      prompt: 'Public libraries',
      response: 'Public libraries give students a quiet place to study.',
      aiSummary: wf.json.estimateLabel,
    },
    403,
  );
});

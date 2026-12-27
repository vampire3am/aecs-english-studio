const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
test('student progress and grading on a disposable database', { timeout: 75000 }, async (t) => {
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
      '3469',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: randomUUID(),
        GEMINI_API_KEY: '',
        GOOGLE_GENERATIVE_AI_API_KEY: '',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://localhost:3469',
        MAIL_FROM: 'test@example.com',
        STAFF_EMAILS: 'demo@example.com',
        NODE_ENV: 'production',
      },
    },
  );
  let code;
  proc.on('message', (m) => {
    code = m.token;
  });
  t.after(() => proc.kill());
  const url = 'http://127.0.0.1:3469/api/';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(url + 'health')).ok) break;
    } catch {}
    await pause(300);
  }
  assert.equal(proc.exitCode, null);
  let cookie = '';
  async function api(path, data, status = 200) {
    const res = await fetch(url + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await res.text();
    assert.equal(res.status, status, path + ' ' + body.slice(0, 150));
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return JSON.parse(body);
  }
  await api('health');
  const { SignJWT } = await import('jose');
  const oldToken = await new SignJWT({ studentId: 1 })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(randomUUID()));
  cookie = 'acs_student_session=' + oldToken;
  await api('auth/me', undefined, 401);
  const home = await fetch(new URL('/', url), { headers: { cookie } });
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /your terms/);
  assert.doesNotMatch(html, /NEXT_HTTP_ERROR_FALLBACK|__next_error__|\$RX\(/);
  cookie = 'acs_student_session=expired';
  await api('auth/me', undefined, 401);
  cookie = '';
  for (const path of [
    'ai/conversation',
    'ai/vocab-pack',
    'ai/generate-question',
    'exam/generate',
    'progress/submit',
  ])
    await api(path, {}, 401);
  const account = {
    email: 'demo@example.com',
    password: randomUUID(),
    age: 15,
    fullName: 'Student Demo',
  };
  await api('auth/register', { ...account, age: 10 }, 400);
  await api('auth/register', account, 201);
  await api('auth/logout', {});
  await api('auth/me', undefined, 401);
  await api('auth/login', account);
  assert.equal((await api('auth/me')).student.xp, 50);
  const chapter = { bookSlug: 'across-the-himalayan-pass', chaptersCompleted: 1 };
  await api('books/progress', { ...chapter, bookSlug: 'ethics-in-age-of-ai' }, 400);
  await Promise.all([api('books/progress', chapter), api('books/progress', chapter)]);
  assert.equal((await api('auth/me')).student.xp, 65);
  const bookQuiz = await api('ai/generate-question', {
    bookSlug: chapter.bookSlug,
    chapter: 0,
    mode: 'listening',
  });
  assert.equal(bookQuiz.question.type, 'fill_blank');
  const { question } = await api('ai/generate-question', {});
  assert.ok(!question.correctAnswer);
  const a = { key: question.key, answer: 'wrong' };
  await api('progress/submit', { isCorrect: true }, 400);
  await api('progress/submit', a);
  await api('progress/submit', a);
  const profile = await api('auth/me');
  assert.equal(profile.student.xp, 70);
  assert.equal(profile.grammarProgress[0].masteryScore, 0);
  const exam = await api('exam/generate', {});
  assert.equal(exam.questions.length, 20);
  assert.ok(exam.questions.every((q) => !q.correctAnswer));
  const submission = { key: exam.key, answers: exam.questions.map((q) => q.options[0]) };
  const result = await api('exam/submit', submission);
  assert.equal(
    result.total,
    result.questions.filter((q, i) => q.correctAnswer === submission.answers[i]).length,
  );
  assert.ok(!result.ieltsEstimate);
  await api('exam/submit', submission);
  assert.equal((await api('auth/me')).student.xp, 70 + 5 * result.total);
  const drill = { kind: 'spell', text: 'adventure', index: 0 };
  await api('drill', drill);
  await api('drill', drill);
  assert.equal((await api('auth/me')).student.xp, 85 + 5 * result.total);
  const feedback = await api(
    'ai/writing-feedback',
    { prompt: 'Your day', submission: 'test '.repeat(35) },
    503,
  );
  assert.ok(!feedback.score);
  const conversation = await api('ai/conversation', { scenario: 'School', userMessage: 'Hello' });
  assert.equal(conversation.metrics, null);
  await api('ai/vocab-pack', {});
  await api('auth/account', { action: 'account', fullName: 'New Name', level: 'easy' });
  assert.equal((await api('auth/me')).student.fullName, 'New Name');
  await api('auth/account', { action: 'send' });
  await pause(100);
  assert.ok(code);
  await api('auth/account', { action: 'verify', token: code });
  await api('auth/login', account);
  const staff = await fetch('http://127.0.0.1:3469/admin', { headers: { cookie } });
  assert.match(await staff.text(), /Learning activity/);
  await api('auth/account', { action: 'recover', email: account.email });
  await pause(100);
  account.password = randomUUID();
  await api('auth/account', { action: 'reset', token: code, password: account.password });
  await api('auth/account', { action: 'reset', token: code, password: account.password }, 400);
  await api('auth/login', account);
  await api('auth/account', { action: 'delete', password: account.password });
  await api('auth/me', undefined, 401);
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
const fs = require('node:fs');
const ts = require('typescript');

function loadTs(relPath) {
  const source = fs.readFileSync('src/' + relPath + '.ts', 'utf8');
  const exports = {};
  new Function(
    'exports',
    'require',
    ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText,
  )(exports, require);
  return exports;
}

test('Phase 3 unit & source checks (B23, B24, B28, B29, F03, F05, F06)', () => {
  // B24: returnPath allowlist includes /lab, /placement, /study, /history, /classes, /library, /admin
  const { returnPath } = loadTs('lib/returnPath');
  for (const ok of [
    '/lab',
    '/placement',
    '/study',
    '/history',
    '/classes',
    '/library',
    '/admin',
    '/learn/resources?book=across-the-himalayan-pass',
  ]) {
    assert.equal(returnPath(ok), ok, 'B24: blocked legitimate internal route ' + ok);
  }
  assert.equal(returnPath('//evil.invalid'), '');
  assert.equal(returnPath('/learn/../etc/passwd'), '');

  // B23: /library links each book directly (not plain /learn)
  const libSrc = fs.readFileSync('src/app/library/page.tsx', 'utf8');
  assert.doesNotMatch(libSrc, /href="\/learn"/, 'B23: book links still hardcode /learn');

  // B29: Access.tsx always renders Advanced option
  const accessSrc = fs.readFileSync('src/components/Access.tsx', 'utf8');
  assert.doesNotMatch(accessSrc, /age\s*\)\s*>=\s*13\s*&&\s*<option value="hard">/, 'B29: Advanced hidden until age >= 13');

  // B28: Dictate, Lab, Centre accept accent preferences (en-GB/en-US/en-AU/en-IN)
  const accentSrc = fs.readFileSync('src/lib/accent.ts', 'utf8');
  assert.match(accentSrc, /en-GB/, 'B28: accent module missing en-GB');
  assert.match(accentSrc, /en-AU/, 'B28: accent module missing en-AU');
  assert.match(accentSrc, /en-IN/, 'B28: accent module missing en-IN');
  const dictateSrc = fs.readFileSync('src/components/Dictate.tsx', 'utf8');
  assert.match(dictateSrc, /ACCENT_OPTIONS/, 'B28: Dictate lacks accent selection');

  // F05: Tools.tsx has calibrated score picker per exam instead of open text input
  const toolsSrc = fs.readFileSync('src/components/Tools.tsx', 'utf8');
  assert.match(toolsSrc, /160|0\.5/, 'F05: Study plan lacks exam score picker');

  // F06: Mobile Pocket navigation includes Learn
  const shellSrc = fs.readFileSync('src/components/WorkspaceShell.tsx', 'utf8');
  assert.match(shellSrc, /More|Learn/, 'F06: Mobile bottom navigation missing Learn / More');
  assert.ok(shellSrc.includes("'/learn/course'"), 'F06: course link missing from shell');
});

test('Phase 3 API & route checks (B21, B22, F02, F04)', { timeout: 60000 }, async (t) => {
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
      '3477',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '10',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://127.0.0.1:3477',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const origin = 'http://127.0.0.1:3477';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(origin + '/api/health')).ok) break;
    } catch {}
    await pause(300);
  }
  let cookie = '';
  async function api(path, data, status = 200) {
    const res = await fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    });
    const text = await res.text();
    assert.equal(res.status, status, path + ' -> ' + text.slice(0, 160));
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return JSON.parse(text);
  }

  const u = { email: 'p3@example.com', password: randomUUID(), age: 23, fullName: 'Phase Three' };
  await api('auth/register', u, 202);
  await api('auth/login', u);

  // F02: legacy /learn?tab=reading redirects into unified studio
  const legacyRes = await fetch(origin + '/learn?tab=reading', {
    redirect: 'manual',
    headers: { cookie },
  });
  assert.ok([302, 307, 308].includes(legacyRes.status), 'F02: expected redirect from legacy ?tab=reading');

  // B23 & F03: book reader opens directly from /learn/resources?book=...
  const bookRes = await fetch(origin + '/learn/resources?book=ethics-in-age-of-ai', { headers: { cookie } });
  assert.equal(bookRes.status, 200);
  const bookHtml = await bookRes.text();
  assert.match(bookHtml, /Algorithmic Governance/, 'B23: book reader did not load target book');
  const resourcesRes = await fetch(origin + '/learn/resources', { headers: { cookie } });
  const resourcesHtml = await resourcesRes.text();
  assert.doesNotMatch(resourcesHtml, /\?tab=/, 'F03: resources still links to ?tab=');

  // F04: dedicated /placement route and adaptive API complete full test and update band
  const placeStart = await api('placement', { action: 'start' });
  assert.ok(placeStart.key && placeStart.question);
  let current = placeStart;
  for (let s = 0; s < 15; s++) {
    assert.ok(current.question, 'Expected placement question at step ' + s);
    current = await api('placement', {
      action: 'answer',
      key: placeStart.key,
      answer: current.question.options[0],
    });
  }
  assert.equal(current.phase, 'optional');
  const placeDone = await api('placement', {
    action: 'finish',
    key: placeStart.key,
    writingResponse: 'I practise academic reading every morning for my degree.',
  });
  assert.equal(placeDone.phase, 'done');
  assert.ok(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(placeDone.band));

  // B21 & B22: shared paper prep leaves student quota intact, and speaking accepts MP4 audio & rejects forged MIME
  const mockCreate = await api('academic', { action: 'create' });
  let rev = mockCreate.revision;
  for (let k = 0; k < 9; k++) {
    const prep = await api('academic', { action: 'prepare', key: mockCreate.key, revision: rev });
    rev = prep.revision;
  }
  const afterPrep = await api('journey', {
    action: 'ask',
    key: randomUUID(),
    question: 'Check student budget still intact after shared paper prep.',
  });
  assert.ok(afterPrep.lesson, 'B21: shared academic prepare drained student daily quota of 10');

  // Step Listening (40), Reading (40), Writing (2) -> Speaking (3 items)
  for (const [secIdx, count] of [
    [0, 40],
    [1, 40],
    [2, 2],
  ]) {
    const started = await api('academic', { action: 'start', key: mockCreate.key, revision: rev });
    rev = started.revision;
    const answers = Array(count).fill(secIdx < 2 ? '0' : 'A concise response covering every part clearly.');
    const submitted = await api('academic', {
      action: 'submit',
      key: mockCreate.key,
      revision: rev,
      answers,
    });
    rev = submitted.revision;
  }
  const spStart = await api('academic', { action: 'start', key: mockCreate.key, revision: rev });
  rev = spStart.revision;
  const spAnswers = ['Interview answer here.', 'Long turn answer here.', 'Discussion answer here.'];
  // Reject mismatched magic bytes (WebM bytes claimed as audio/mp4)
  await api(
    'academic',
    {
      action: 'submit',
      key: mockCreate.key,
      revision: rev,
      answers: spAnswers,
      audio: 'GkXfo0AgQoaBAUL3gQFC8oEEQvOBCEKChHdlYm1ChHdl',
      audioMime: 'audio/mp4',
      consent: true,
    },
    400,
  );
  // Accept valid MP4 ftyp header
  const mp4Base64 = Buffer.from('\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom').toString('base64');
  const spDone = await api('academic', {
    action: 'submit',
    key: mockCreate.key,
    revision: rev,
    answers: spAnswers,
    audio: mp4Base64,
    audioMime: 'audio/mp4',
    consent: true,
  });
  assert.equal(spDone.section, 4, 'B22: speaking MP4 submission failed');
});

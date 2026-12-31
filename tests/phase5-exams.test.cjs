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

test('Phase 5 unit & format checks (F08, F09, B13)', () => {
  assert.ok(fs.existsSync('docs/exam-formats.md'), 'Expected docs/exam-formats.md with verified sources');
  const doc = fs.readFileSync('docs/exam-formats.md', 'utf8');
  assert.match(doc, /testcenter\.zendesk\.com/, 'Missing DET official source');
  assert.match(doc, /pearsonpte\.com/, 'Missing PTE official source');

  const blueprints = loadTs('data/examBlueprints');
  assert.equal(blueprints.DET_TASK_TYPES.length, 13, 'Expected all 13 official DET task types');
  assert.equal(blueprints.PTE_TASK_TYPES.length, 22, 'Expected all 22 official PTE task types');
  assert.ok(blueprints.TOEFL_TASK_TYPES.length >= 10, 'Expected updated TOEFL iBT task types');

  for (const t of [
    ...blueprints.DET_TASK_TYPES,
    ...blueprints.PTE_TASK_TYPES,
    ...blueprints.IELTS_GT_TASK_TYPES,
    ...blueprints.TOEFL_TASK_TYPES,
  ]) {
    assert.ok(t.instructions && t.strategy && t.workedExample && t.criteria, t.id + ' missing guide metadata');
    assert.ok(Array.isArray(t.items) && t.items.length >= 1, t.id + ' missing sample items');
  }

  for (const exam of ['Duolingo English Test', 'PTE Academic', 'IELTS General Training', 'TOEFL iBT']) {
    const paper = blueprints.buildExamMockPaper(exam);
    assert.ok(paper.sections.length >= 3, exam + ' mock paper missing sections');
    assert.ok(paper.totalMinutes >= 40, exam + ' mock duration too short');
  }
});

test('Phase 5 DET/PTE/IELTS-GT mock API, MP4 speaking audio, and unofficial labels (F08, F09, B13, B22)', { timeout: 60000 }, async (t) => {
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
      '3479',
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
        APP_URL: 'http://127.0.0.1:3479',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const origin = 'http://127.0.0.1:3479';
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
    assert.equal(res.status, status, path + ' -> ' + text.slice(0, 200));
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return JSON.parse(text);
  }

  const u = { email: 'p5@example.com', password: randomUUID(), age: 24, fullName: 'Exam Tester' };
  await api('auth/register', u, 202);
  await api('auth/login', u);

  // DET Full mock starts, strips server answers, accepts draft save & submission including MP4 audio
  const detStart = await api('exams/mock', {
    action: 'start',
    exam: 'Duolingo English Test',
    mode: 'mock',
    timed: true,
  });
  assert.ok(detStart.key && detStart.paper.sections.length >= 3);
  assert.ok(!JSON.stringify(detStart.paper).includes('"correctAnswer"'), 'Answers leaked before submit');

  const mp4Header = Buffer.from('\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom').toString('base64');
  // Submit Speaking-containing section with MP4 recording + valid answers
  const allResponses = {};
  for (const sec of detStart.paper.sections) {
    for (const task of sec.tasks) {
      allResponses[task.itemKey] = task.mode === 'choice' && task.options?.[0]
        ? task.options[0]
        : 'I observed two people discussing travel plans politely inside a bright terminal.';
    }
  }
  const detDone = await api('exams/mock', {
    action: 'submit',
    key: detStart.key,
    responses: allResponses,
    audioByItem: { [detStart.paper.sections.at(-1).tasks[0].itemKey]: { data: mp4Header, mime: 'audio/mp4' } },
  });
  assert.equal(detDone.submitted, true);
  assert.match(detDone.estimateLabel, /unofficial practice estimate/i);

  // PTE Academic full mock and IELTS General Training mock also run cleanly
  const pteStart = await api('exams/mock', {
    action: 'start',
    exam: 'PTE Academic',
    mode: 'mock',
    timed: true,
  });
  assert.ok(pteStart.key && pteStart.paper.sections.length === 3);

  const gtStart = await api('exams/mock', {
    action: 'start',
    exam: 'IELTS General Training',
    mode: 'mock',
    timed: false,
  });
  assert.ok(gtStart.key && gtStart.paper.sections.length === 4);
});

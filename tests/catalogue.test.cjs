const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
test('every catalogue item opens, grades and saves', { timeout: 180000 }, async (t) => {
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
      '3472',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        AZURE_SPEECH_KEY: 'test-only',
        AZURE_SPEECH_REGION: 'testregion',
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '100',
        GOOGLE_GENERATIVE_AI_API_KEY: '',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://localhost:3472',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        STAFF_EMAILS: 'demo@example.com',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const url = 'http://127.0.0.1:3472/api/';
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
  const ts = require('typescript');
  function load(path, deps = {}) {
    const source = require('fs').readFileSync('src/' + path + '.ts', 'utf8');
    const exports = {};
    new Function(
      'exports',
      'require',
      ts.transpileModule(source, {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
      }).outputText,
    )(exports, (id) => deps[id]);
    return exports;
  }
  const journey = load('data/journey');
  const catalog = load('lib/catalog', {
    '@/data/journey': journey,
    './extended': load('lib/extended', { '@/data/journey': journey }),
  });

  for (const [i, q] of catalog.bank.entries()) {
    if (i % 55 === 0) {
      cookie = '';
      const student = {
        fullName: 'Catalogue Tester',
        email: 'trial' + i + '@example.com',
        password: randomUUID(),
        age: 22,
      };
      await api('auth/register', student, 202);
      await api('auth/login', student);
    }
    const opened = await api('session', { action: 'begin', id: q.id, timed: false });
    assert.ok(opened.prompt && !opened.answer && !opened.script, q.id);
    if (q.script) assert.ok(opened.audio, q.id);
    const result = await api('session', {
      action: 'finish',
      key: opened.key,
      response:
        q.answer || 'My family lives in a little town near the river. We enjoy walking together.',
    });
    assert.equal(result.id, q.id);
    if (q.answer) assert.ok(result.total > 0 && result.correct === result.total, q.id);
    else assert.ok(result.review, q.id);
  }
  console.log('Submitted and graded', catalog.bank.length, 'activities');
});

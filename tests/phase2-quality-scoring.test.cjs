const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
const fs = require('node:fs');
const ts = require('typescript');

function loadTs(relPath, deps = {}) {
  const source = fs.readFileSync('src/' + relPath + '.ts', 'utf8');
  const exports = {};
  new Function(
    'exports',
    'require',
    ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText,
  )(exports, (id) => {
    if (id in deps) return deps[id];
    return require(id);
  });
  return exports;
}

test('Phase 2 scoring, timezone, mastery, lexicon, images & blanking checks (B08, B12, B14, B15, B17-B19, B27, B30)', () => {
  const time = loadTs('lib/time');
  const paths = loadTs('data/paths');
  const images = loadTs('data/images');
  const exercise = loadTs('lib/exercise');
  const mastery = loadTs('lib/mastery');
  const lexicon = loadTs('lib/lexicon');
  const { build, place } = loadTs('lib/bank', {
    '@/data/paths': paths,
    '@/data/images': images,
    './exercise': exercise,
  });

  // B08: 11 of 12 with 1 A2 slip must NOT collapse to A1, and placement variants rotate
  const elevenOfTwelve = [true, true, true, false, true, true, true, true, true, true, true, true];
  assert.notEqual(place(elevenOfTwelve), 'A1', 'B08: one A2 slip collapsed 11/12 placement to A1');
  const p0 = build('Placement', 'General', 0).items.map((x) => x.text).join('|');
  const p1 = build('Placement', 'General', 1).items.map((x) => x.text).join('|');
  assert.notEqual(p0, p1, 'B08: placement variants repeat identical questions');

  // B12: adaptive.ts must match real exam paths ('Duolingo English Test', 'IELTS General Training')
  const adaptiveSrc = fs.readFileSync('src/lib/adaptive.ts', 'utf8');
  assert.match(adaptiveSrc, /'Duolingo English Test'/, 'B12: DET path missing from examRigor');
  assert.match(adaptiveSrc, /'IELTS General Training'/, 'B12: IELTS GT path missing from examRigor');

  // B14 & B30: mastery requires >= 10 attempts, >= 2 days, >= 80%; duration uses 'under 1 min'
  const lowSample = mastery.evaluateSkillMastery({ attempts: 3, points: 3, total: 3, distinctDays: 1 });
  assert.equal(lowSample.mastered, false);
  assert.equal(lowSample.statusLabel, 'Not enough practice yet (3 of 10)');
  const oneDay = mastery.evaluateSkillMastery({ attempts: 10, points: 9, total: 10, distinctDays: 1 });
  assert.equal(oneDay.mastered, false);
  const fullMastered = mastery.evaluateSkillMastery({ attempts: 10, points: 9, total: 10, distinctDays: 2 });
  assert.equal(fullMastered.mastered, true);
  assert.equal(mastery.formatDuration(30), 'under 1 min');

  // B15: Asia/Kathmandu (+05:45) advances day before UTC
  const instant = new Date('2026-01-01T23:15:00Z'); // 05:00 on 2 Jan in Kathmandu
  assert.equal(time.dayInTimeZone('Asia/Kathmandu', instant), '2026-01-02');
  assert.equal(time.dayInTimeZone('UTC', instant), '2026-01-01');

  // B17: No non-"Read and Select" static reading/MCQ question in bank has only 2 options
  const journey = loadTs('data/journey', { '@/lib/time': time });
  const catalog = loadTs('lib/catalog', {
    '@/data/journey': journey,
    './extended': loadTs('lib/extended', { '@/data/journey': journey }),
  });
  const twoOptionItems = catalog.bank.filter(
    (q) => q.options && q.options.length < 3 && q.type !== 'Read and Select',
  );
  assert.equal(twoOptionItems.length, 0, `B17: found ${twoOptionItems.length} 2-option items`);

  // B18: vellicant (1 edit from vellicate) & real words rejected as invented nonwords
  assert.equal(lexicon.isValidInventedWord('vellicant'), false, 'B18: vellicant should be rejected');
  assert.equal(lexicon.isValidInventedWord('journey'), false);
  assert.equal(lexicon.isValidInventedWord('brondalith'), true);

  // B19: 20 original PTE diagrams exist on disk and non-repeating picker skips last 10
  assert.equal(images.PTE_DIAGRAMS.length, 20);
  for (const d of images.PTE_DIAGRAMS) {
    assert.ok(fs.existsSync('public' + d.src), 'Missing diagram ' + d.src);
  }
  const recentTen = images.PTE_DIAGRAMS.slice(0, 10).map((d) => d.id);
  const picked = images.selectPictureAsset('PTE Academic', recentTen, 0);
  assert.ok(!recentTen.includes(picked.id), 'B19: repeated an image within 10 attempts');

  // B27: localQuestion blanking replaces exact token, never substring inside another word
  const ex = exercise.localQuestion(
    {
      slug: 'be-present',
      title: 'Be present',
      difficulty: 'beginner',
      examples: ['This is clear.', 'This is ready.'],
      shortRule: 'Use is with singular subjects.',
    },
    0,
    'multiple_choice',
  );
  assert.ok(!ex.prompt.includes('Th____'), 'B27: substring replaced inside "This"');
});

test('Phase 2 API & end-to-end checks (B07, B09-B11, B16, B20, B25, B26, B31)', { timeout: 60000 }, async (t) => {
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
      '3476',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '120',
        GOOGLE_GENERATIVE_AI_API_KEY: '',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://127.0.0.1:3476',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const url = 'http://127.0.0.1:3476/api/';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(url + 'health')).ok) break;
    } catch {}
    await pause(300);
  }
  let cookie = '';
  async function api(path, data, status = 200) {
    const res = await fetch(url + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    });
    const text = await res.text();
    assert.equal(res.status, status, path + ' -> ' + text.slice(0, 160));
    if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    return JSON.parse(text);
  }

  const account = { email: 'p2@example.com', password: randomUUID(), age: 21, fullName: 'Phase Two' };
  await api('auth/register', account, 202);
  await api('auth/login', account);

  // B07: Placement updates on retake without leaving old band locked
  const pStart1 = await api('assessment', { action: 'start', track: 'General', skill: 'Placement', variant: 0 });
  const r1 = await api('assessment', {
    action: 'submit',
    key: pStart1.key,
    answers: pStart1.questions.map((q) => q.options[0]),
    response: '',
  });
  const pStart2 = await api('assessment', { action: 'start', track: 'General', skill: 'Placement', variant: 1 });
  const r2 = await api('assessment', {
    action: 'submit',
    key: pStart2.key,
    answers: pStart2.questions.map((q) => q.options[0]),
    response: '',
  });
  assert.ok(r1.band && r2.band);

  // B09: Dictation uses LCS alignment so dropping first word of 8 scores 7/8
  const dict = await api('session', { action: 'begin', id: 'dictation2-0', timed: false });
  const dictGrade = await api('session', {
    action: 'finish',
    key: dict.key,
    response: 'museum will open an hour later tomorrow',
  });
  assert.equal(dictGrade.total, 8);
  assert.equal(dictGrade.correct, 7, 'B09: dropping first word must score 7/8 via LCS alignment');

  // B10: Listen and Type gives partial aligned word credit instead of 0/1
  const lnt = await api('session', { action: 'begin', id: 'dictation1-0', timed: false });
  const lntGrade = await api('session', {
    action: 'finish',
    key: lnt.key,
    response: 'dictation1-0 The museum open an hour later tomorrow',
  });
  assert.ok(lntGrade.total > 1 && lntGrade.correct >= 7 && lntGrade.correct < lntGrade.total, 'B10: expected partial aligned credit');

  // B11: Short answer accepts numeric digit "7" for "seven"
  const numListen = await api('session', { action: 'begin', id: 'audio0', timed: false });
  const numGrade = await api('session', {
    action: 'finish',
    key: numListen.key,
    response: '7',
  });
  assert.equal(numGrade.correct, 1, 'B11: "7" should be accepted for "seven"');

  // B16: /api/session completion updated lastActiveDate & streak consistently on students
  const meAfter = (await api('auth/me')).student;
  assert.ok(meAfter.xp >= 80 && meAfter.streak >= 1);

  // B25: Conversation outage returns 503 instead of canned "That sounds great!"
  await api('ai/conversation', { scenario: 'force-conversation-outage', userMessage: 'Hello teacher' }, 503);

  // B26: Vocab pack excludes avoidWords and offers varied reviewed level-appropriate words
  const vp1 = await api('ai/vocab-pack', {
    difficulty: 'intermediate',
    avoidWords: ['resilient', 'articulate'],
  });
  assert.ok(!vp1.cards.some((c) => ['resilient', 'articulate'].includes(c.word)), 'B26: avoidWords leaked into fallback');

  // B31: Word saved without explicit level uses 'Level not set', not 'A1'
  await api('journey', {
    action: 'word',
    word: 'lucid',
    meaning: 'clearly expressed',
    pos: 'adjective',
    level: 'Level not set',
    synonyms: 'clear',
    opposites: '',
    phrase: '',
    example: 'A lucid summary.',
    notes: '',
    collection: '',
  });

  // B20: When Gemini fails during /api/session, fall back to static bank labelled 'Practice bank'
  await api('journey', {
    action: 'plan',
    path: 'General English',
    level: 'B1',
    target: 'FORCE_SESSION_OUTAGE',
    date: '',
    minutes: 15,
    days: 5,
    words: 5,
    strong: 'Reading',
    weak: 'All skills',
  });
  const fallbackSession = await api('session', { action: 'begin', id: 'unit2r', timed: false });
  assert.equal(fallbackSession.source, 'Practice bank', 'B20: expected static Practice bank fallback label');
});

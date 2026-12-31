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

test('Phase 4 unit checks (F01, F11, F12 grammar mapping & drafts)', () => {
  const curriculumSrc = fs.readFileSync('src/data/curriculum.ts', 'utf8');
  const slugs = Array.from(curriculumSrc.matchAll(/slug:\s*'([^']+)'/g)).map((m) => m[1]);
  assert.equal(slugs.length, 34, 'Expected all 34 grammar topics in curriculum.ts');

  const lessons = loadTs('lib/lessons');
  for (const slug of slugs) {
    assert.ok(
      lessons.GRAMMAR_TO_LESSON[slug],
      'F01: grammar module missing lesson link: ' + slug,
    );
  }
  assert.ok(lessons.DAILY_ROUTINES_UNIT.lessons.length >= 3, 'Expected full A1 Daily routines unit');
  assert.equal(
    lessons.TEN_DAY_BOOSTER_UNIT.lessons.length,
    10,
    'F12: expected 10 lessons in 10-day booster unit',
  );
  for (const lesson of [
    ...lessons.DAILY_ROUTINES_UNIT.lessons,
    ...lessons.TEN_DAY_BOOSTER_UNIT.lessons,
  ]) {
    assert.ok(lesson.guidedPractice.length >= 5, lesson.slug + ' needs 5-8 guided items');
    assert.equal(lesson.unitTest.length, 10, lesson.slug + ' needs 10 unit test questions');
    assert.ok(lesson.explanationNepali.length > 5, lesson.slug + ' needs Nepali draft text');
  }
});

test('Phase 4 draft gating, teacher publish, 80% unit test, and Nepali tutor (F01, F11, F12)', { timeout: 60000 }, async (t) => {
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
      '3478',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '30',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://127.0.0.1:3478',
        MAIL_FROM: 'test@example.com',
        STAFF_EMAILS: 'teacher@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const origin = 'http://127.0.0.1:3478';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(origin + '/api/health')).ok) break;
    } catch {}
    await pause(300);
  }

  async function api(cookie, path, data, status = 200) {
    const res = await fetch(origin + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
    });
    const text = await res.text();
    assert.equal(res.status, status, path + ' -> ' + text.slice(0, 200));
    const nextCookie = res.headers.has('set-cookie')
      ? res.headers.get('set-cookie').split(';')[0]
      : cookie;
    return { json: JSON.parse(text), cookie: nextCookie };
  }

  // Register student and verify session
  const stu = { email: 'student4@example.com', password: randomUUID(), age: 21, fullName: 'Learner Four' };
  await api('', 'auth/register', stu, 202);
  let stuCookie = (await api('', 'auth/login', stu)).cookie;

  // Before teacher approval, student sees 0 published lessons (no unpublished Nepali drafts leaked)
  const beforePub = await api(stuCookie, 'curriculum', null, 200);
  assert.equal(beforePub.json.lessons.length, 0, 'Unpublished draft lessons exposed to student');

  // Student cannot publish/approve curriculum
  await api(stuCookie, 'curriculum', { action: 'approveLesson', lessonId: 1 }, 403);

  // Register teacher (STAFF_EMAILS), approve unit & lesson
  const teach = { email: 'teacher@example.com', password: randomUUID(), age: 30, fullName: 'AECS Teacher' };
  await api('', 'auth/register', teach, 202);
  const teachCookie = (await api('', 'auth/login', teach)).cookie;

  const drafts = await api(teachCookie, 'curriculum?scope=review', null, 200);
  assert.ok(drafts.json.units.length >= 2, 'Teacher missing draft units');
  const firstUnit = drafts.json.units[0];
  const firstLesson = drafts.json.lessons.find((l) => l.unitId === firstUnit.id);
  await api(teachCookie, 'curriculum', { action: 'approveUnit', unitId: firstUnit.id }, 200);
  await api(teachCookie, 'curriculum', { action: 'approveLesson', lessonId: firstLesson.id }, 200);

  // Now student sees ONLY that published lesson
  const afterPub = await api(stuCookie, 'curriculum', null, 200);
  assert.equal(afterPub.json.lessons.length, 1);

  // Student submits <80% on unit test -> fail (passed=false), then >=80% -> passed=true
  const detail = await api(stuCookie, 'curriculum?lesson=' + encodeURIComponent(firstLesson.slug), null, 200);
  assert.ok(!JSON.stringify(detail.json).includes('"answer"'), 'Unit test answers leaked to client');
  const lowSubmit = await api(stuCookie, 'curriculum', {
    action: 'submitUnitTest',
    lessonSlug: firstLesson.slug,
    answers: Array(10).fill('wrong-placeholder'),
  });
  assert.equal(lowSubmit.json.passed, false);

  // Use teacher preview to verify exact answers for >=80% pass assertion & edit/reject cycle
  const teachDetail = await api(
    teachCookie,
    'curriculum?lesson=' + encodeURIComponent(firstLesson.slug) + '&preview=draft',
    null,
    200,
  );
  const passingAnswers = teachDetail.json.unitTest.map((q) => q.answer);
  const highSubmit = await api(stuCookie, 'curriculum', {
    action: 'submitUnitTest',
    lessonSlug: firstLesson.slug,
    answers: passingAnswers,
  });
  assert.equal(highSubmit.json.passed, true);
  assert.equal(highSubmit.json.percent, 100);
  assert.ok(highSubmit.json.spacedReviewDue);

  // Teacher edits & rejects lesson -> student loses visibility to rejected lesson
  await api(teachCookie, 'curriculum', {
    action: 'editLesson',
    lessonId: firstLesson.id,
    title: firstLesson.title,
    goal: firstLesson.goal,
    explanation: firstLesson.explanation,
    explanationNepali: firstLesson.explanationNepali + ' (अनुमोदित)',
    workedExample: firstLesson.workedExample,
    speakingWritingPrompt: firstLesson.speakingWritingPrompt,
  });
  await api(teachCookie, 'curriculum', { action: 'rejectLesson', lessonId: firstLesson.id });
  const afterReject = await api(stuCookie, 'curriculum', null, 200);
  assert.equal(afterReject.json.lessons.length, 0, 'Rejected lesson still visible to student');

  // F11: Tutor supports explainInNepali + student context
  const tutorRes = await api(stuCookie, 'journey', {
    action: 'ask',
    key: randomUUID(),
    question: 'Please explain daily routine verbs.',
    explainInNepali: true,
  });
  assert.ok(tutorRes.json.lesson, 'F11: tutor reply missing');
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
test('student progress and grading on a disposable database', { timeout: 75000 }, async (t) => {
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
      '3469',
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
        APP_URL: 'http://localhost:3469',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        STAFF_EMAILS: 'demo@example.com',
        NODE_ENV: 'production',
      },
    },
  );
  let code;
  let writingCalls = 0;
  proc.on('message', (m) => {
    if (m.token) code = m.token;
    if (m.writing) writingCalls++;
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
  const fixture = async (command) => {
    const message = require('node:events').once(proc, 'message', {
      signal: AbortSignal.timeout(4000),
    });
    proc.send(command);
    return (await message)[0];
  };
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
    'tts',
  ])
    await api(path, {}, 401);
  const account = {
    email: 'demo@example.com',
    password: randomUUID(),
    age: 15,
    fullName: 'Student Demo',
  };
  await api('auth/register', { ...account, age: 10 }, 400);
  const child = { ...account, email: 'child@example.com', age: 10, guardian: 'parent@example.com' };
  await api('auth/register', child, 202);
  await pause(120);
  const consentCode = code;
  await api('auth/login', child, 401);
  await api('auth/guardian', { action: 'approve', code: consentCode });
  await api('auth/login', child);
  // Cooldown suppresses an immediate duplicate request within 10 minutes
  await api('auth/guardian', { action: 'request', email: child.email });
  await pause(80);
  assert.equal(code, consentCode);
  await fixture('expireGuardianCooldown');
  await api('auth/guardian', { action: 'request', email: child.email });
  await pause(120);
  assert.notEqual(code, consentCode);
  await api('auth/guardian', { action: 'withdraw', code });
  await api('auth/me', undefined, 401);
  await api('auth/login', child, 401);
  assert.equal(
    (
      await fetch(url + 'auth/login', {
        method: 'POST',
        headers: { Origin: 'https://elsewhere.invalid' },
        body: '{}',
      })
    ).status,
    403,
  );
  const signup = await api('auth/register', account, 202);
  assert.deepEqual(await api('auth/register', account, 202), signup);
  await api('auth/login', account);
  const signed = cookie;
  const identity = (await import('jose')).decodeJwt(cookie.split('=')[1]);
  cookie =
    'acs_student_session=' +
    (await new SignJWT({ studentId: identity.studentId, version: identity.version })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 120)
      .sign(new TextEncoder().encode(secret)));
  await api('auth/me', undefined, 401);
  cookie = signed;
  const original = cookie;
  await api('auth/logout', {});
  cookie = original;
  await api('auth/me', undefined, 401);
  cookie = '';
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
  assert.ok(!question.correctAnswer && !question.explanation);
  const a = { key: question.key, answer: 'wrong' };
  await api('progress/submit', { isCorrect: true }, 400);
  const wrongSubmit = await api('progress/submit', a);
  assert.equal(wrongSubmit.xpEarned, 5);
  assert.ok(wrongSubmit.explanation);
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
  const tts = await api('tts', { text: 'Hello, welcome to AECS English Studio.', accent: 'en-GB' });
  assert.ok(tts.audio.startsWith('data:audio/wav;base64,'));
  assert.equal(tts.voice, 'Aoede');
  const drill = { kind: 'spell', text: 'adventure', index: 0 };
  await api('drill', drill, 400);
  drill.ticket = (await api('drill', { action: 'start', kind: 'spell', index: 0 })).ticket;
  await api('drill', drill);
  await api('drill', drill);
  assert.equal((await api('auth/me')).student.xp, 85 + 5 * result.total);
  const feedback = await api(
    'ai/writing-feedback',
    { prompt: 'Your day', submission: 'test '.repeat(35) },
    503,
  );
  assert.ok(!feedback.score);
  const essay = { prompt: 'mock-essay', submission: 'My friends travels.' };
  const review = await api('ai/writing-feedback', essay);
  assert.equal(review.score, 75);
  assert.equal((await api('ai/writing-feedback', essay)).cached, true);
  assert.equal(writingCalls, 1);
  assert.equal(
    (await api('ai/conversation', { scenario: 'dialogue-coach', userMessage: 'I arrived.' }))
      .aiPowered,
    true,
  );

  for (const skill of ['Reading', 'Listening', 'Placement', 'Speaking', 'Writing']) {
    const task = await api('assessment', { action: 'start', track: 'IELTS', skill, variant: 0 });
    assert.ok(!task.script && !task.transcript && !task.questions.some((q) => q.answer));
    if (skill === 'Listening') assert.ok(task.audio.startsWith('data:audio/wav'));
    const payload = {
      action: 'submit',
      key: task.key,
      answers: task.questions.map((q) => q.options[0]),
      response: 'My practice response.',
    };
    const scored = await api('assessment', payload);
    assert.equal(scored.total, task.questions.length);
    assert.deepEqual(await api('assessment', payload), scored);
    if (skill === 'Listening') assert.match(scored.transcript, /Bristol/);
    if (!task.questions.length) assert.equal(scored.rubric.grammar, 3);
    if (skill === 'Placement') assert.ok(scored.band);
  }
  const outageConv = await api(
    'ai/conversation',
    { scenario: 'School', userMessage: 'Hello' },
    503,
  );
  assert.equal(outageConv.aiPowered, false);
  await api('ai/vocab-pack', {});
  const duePage = await (await fetch(new URL('/study', url), { headers: { cookie } })).text();
  assert.ok(duePage.includes('Able to recover quickly'));
  const { card } = await fixture('fixtures');
  const recall = { action: 'review', item: card.id, answer: card.solution };
  assert.match((await api('study', recall)).message, /Correct/);
  await api('study', recall, 409);
  assert.equal(
    (
      await api('study', {
        action: 'coach',
        mode: 'Grammar practice',
        minutes: 20,
        question: 'mock-tutor',
      })
    ).lesson,
    'Agreement',
  );
  await api('auth/account', { action: 'account', fullName: 'New Name', level: 'easy' });
  assert.equal((await api('auth/me')).student.fullName, 'New Name');
  await api('auth/account', { action: 'send' });
  await pause(100);
  assert.ok(code);
  await api('auth/account', { action: 'verify', token: code });
  await api('auth/login', account);
  const staff = await fetch('http://127.0.0.1:3469/admin', { headers: { cookie } });
  assert.match(await staff.text(), /Learning activity/);
  await api('study', { action: 'goal', track: 'IELTS', goal: 5 });
  await api('classes', { action: 'organisation', name: 'Studio School' });
  await api('classes', { action: 'member', org: 1, email: account.email, role: 'teacher' });
  await api('classes', { action: 'class', org: 1, name: 'First class' });
  await api('classes', { action: 'assign', group: 1, kind: 'Writing', body: 'Describe a journey' });
  const teacher = cookie;
  const plan = {
    action: 'plan',
    path: 'General English',
    level: 'A1',
    target: 'B1',
    date: '',
    minutes: 20,
    days: 5,
    strong: 'Speaking',
    weak: 'Reading',
    words: 4,
  };
  await api('journey', plan);
  const begin = (id) => api('session', { action: 'begin', id, timed: false });
  const finish = (q, response) => api('session', { action: 'finish', key: q.key, response });
  await api('journey', { ...plan, path: 'CEFR', minutes: 45 });
  const series = (await api('rehearsal', { path: 'CEFR', level: 'A1' })).key;
  const advance = (id, status = 200) =>
    api('session', { action: 'begin', id, timed: false, series }, status);
  await advance('cefrunit0s', 409);
  const first = await advance('cefrunit0r');
  assert.ok(first.limit);
  await finish(first, 'My sister');
  await finish(first, 'My sister');
  assert.ok((await finish(await advance('cefrunit0l'), 'Sunday')).correct);
  await finish(await advance('cefrunit0w'), 'My family lives in a small town.');
  await finish(await advance('cefrunit0s'), 'Please join me in the park.');
  await advance('cefrunit0s', 409);
  const missed = await begin('unit0r');
  assert.ok(!missed.answer && !missed.why);
  assert.equal((await finish(missed, 'My teacher')).correct, 0);
  assert.equal((await finish(missed, 'My sister')).correct, 0);
  const render = async (path) => {
    const res = await fetch(new URL('/learn/' + path, url), { headers: { cookie } });
    const body = await res.text();
    assert.ok(res.ok && !body.includes('$RX(') && !body.includes('NEXT_HTTP_ERROR_FALLBACK'), path);
    return body;
  };
  assert.ok((await render('notebook')).includes('My teacher'));
  assert.ok((await render('plan')).includes('Done'));
  await api('journey', plan);
  const insight = await api('journey', { action: 'insight' });
  assert.ok(insight.item && insight.evidence);
  assert.ok((await render('progress')).includes('AI text review'));
  const retry = await begin('unit0r');
  assert.notEqual(missed.prompt, retry.prompt);
  assert.equal(retry.focus, 'Guided review');
  assert.ok(retry.evidence > 0);
  assert.equal((await finish(retry, 'My sister')).correct, 1);
  assert.ok((await render('notebook')).includes('Reviewed'));
  const progress = await render('progress');
  assert.match(progress, /Plan progress · (?:<!-- -->)?2/);
  assert.ok((await render('rehearsal?key=' + series)).includes('Rehearsal complete'));
  for (const path of [
    'plan',
    'practice',
    'exams',
    'course',
    'resources',
    'words',
    'progress',
    'tutor',
  ])
    await render(path);
  let paper = await api('academic', { action: 'create' });
  const mock = async (action, payload = {}, status = 200) => {
    const res = await api(
      'academic',
      { action, key: paper.key, revision: paper.revision, ...payload },
      status,
    );
    if (status === 200) paper = res;
  };
  await mock('start', {}, 409);
  for (let k = 0; k < 9; k++) {
    await mock('prepare');
    assert.equal(paper.blocks.length, 0);
  }
  await mock('start', { revision: 0 }, 409);
  for (let k = 0; k < 4; k++) {
    await mock('start');
    assert.equal(paper.section, k);
    assert.ok(paper.remaining > 0);
    assert.equal(paper.reviews.length, 0);
    assert.equal(paper.blocks[0].items[0].correct, -1);
    if (!k) {
      assert.equal(paper.blocks[0].source, '');
      const fetchClip = () =>
        fetch(url + 'academic', {
          method: 'POST',
          headers: { cookie, 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'clip', key: paper.key, part: 0, piece: 0 }),
        });
      const firstClip = await fetchClip();
      assert.equal(firstClip.status, 200);
      assert.equal(firstClip.headers.get('content-type'), 'audio/mpeg');
      const bytes = Buffer.from(await firstClip.arrayBuffer());
      assert.ok(bytes.length > 10000);
      assert.deepEqual(Buffer.from(await (await fetchClip()).arrayBuffer()), bytes);
      await mock('audio', { part: 0 });
      assert.equal((await fetchClip()).status, 409);
      assert.equal(paper.script, undefined);
      await mock('audio', { part: 0 }, 409);
    }
    const answers = Array([40, 40, 2, 3][k]).fill(k < 2 ? '0' : 'I can explain this topic.');
    await mock('save', { answers });
    await mock('load');
    assert.deepEqual(paper.draft, answers);
    if (k === 2) {
      const attempt = ['scoring-outage', 'My second task'];
      await mock('submit', { answers: attempt }, 503);
      await mock('load');
      assert.deepEqual(paper.draft, attempt);
    }
    await mock('submit', { answers });
  }
  assert.deepEqual(
    paper.reviews.map((v) => v.band),
    [9, 9, 7, 7],
  );
  assert.equal(paper.blocks.length, 9);
  await mock('submit', { answers: [] }, 409);
  const quick = { action: 'begin', key: randomUUID() };
  await api('academic', quick, 409);
  for (let i = 0; i < 26; i++) {
    const stock = await api('academic', { action: 'stock', key: paper.key });
    if (!stock.more) break;
  }
  const started = await api('academic', quick);
  assert.equal(started.blocks.length, 4);
  assert.equal(started.draft.length, 40);
  assert.ok(started.remaining > 1790);
  assert.ok(
    started.blocks.every((b) => !b.source && b.items.every((q) => q.correct === -1 && !q.reason)),
  );
  assert.equal((await api('academic', quick)).key, started.key);
  await api('academic', { ...quick, key: randomUUID() }, 409);
  const wordCheck = await begin('det0');
  assert.match(wordCheck.prompt, /^Is this a real English word\?\n\n[a-z]+$/i);
  assert.deepEqual(wordCheck.options.sort(), ['No', 'Yes']);
  assert.equal((await finish(wordCheck, 'Yes')).correct, 1);
  assert.equal(
    (
      await finish(
        await begin('pte0'),
        'A new bakery opened in May.|Its owners offered free samples.|Those samples attracted local cafés.|Within weeks the cafés placed regular orders.',
      )
    ).correct,
    3,
  );
  assert.equal(
    (await finish(await begin('multi1'), 'More nesting species|Smaller peak flows')).correct,
    1,
  );
  assert.equal(
    (await finish(await begin('dictation2-0'), 'The museum will open an hour later tomorrow'))
      .correct,
    8,
  );
  assert.ok((await begin('unit1l')).audio.startsWith('data:audio/wav'));
  const ieltsNote = await begin('listen3');
  assert.ok(ieltsNote.audio.startsWith('data:audio/wav') && !ieltsNote.script);
  assert.equal((await finish(ieltsNote, 'gallery')).correct, 1);
  const listening = await begin('unit0l');
  assert.ok(listening.audio && !listening.script);
  assert.ok(listening.audio.startsWith('data:audio/wav'));
  assert.equal((await finish(listening, 'Sunday')).correct, 1);
  for (const task of ['unit0w', 'unit0s', 'ielts3a', 'ielts4a', 'toefl2']) {
    const simulateQuota = task === 'unit0s' || task === 'unit0w';
    const marked = await finish(
      await begin(task),
      simulateQuota ? 'test-grading-quota example text.' : 'I walk every day.',
    );
    assert.equal(marked.review.task, 4);
    if (simulateQuota) {
      assert.ok(marked.model);
      assert.notEqual(marked.model, process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
    }
  }
  const draft = await begin('unit0w');
  const retryGrade = {
    action: 'finish',
    key: draft.key,
    response: 'test-grading-outage example text.',
  };
  await api('session', retryGrade, 503);
  await api('session', { ...retryGrade, response: 'I changed my answer.' }, 409);
  assert.ok((await api('session', retryGrade)).review);
  const starter = { action: 'begin', id: 'unit0r', timed: false, starter: 'warm' };
  const prepared = await api('session', starter);
  assert.ok(prepared.claim && prepared.prompt && !prepared.answer);
  assert.equal((await api('session', starter)).key, prepared.key);
  assert.ok((await api('session', { ...starter, id: 'unit1r' })).deferred);
  await api('session', { action: 'finish', key: prepared.key, response: 'My sister' }, 409);
  await api('session', { action: 'activate', key: prepared.key });
  assert.equal((await finish(prepared, 'My sister')).correct, 1);
  const timedFirst = await api('session', { ...starter, timed: true });
  assert.ok(timedFirst.activate && !timedFirst.prompt);
  assert.ok((await api('session', { action: 'activate', key: timedFirst.key })).limit);
  const parent = await begin('unit0r');
  const warm = { action: 'begin', id: 'unit0r', after: parent.key, timed: true };
  const ticket = await api('session', warm);
  assert.ok(ticket.activate && !ticket.prompt && !ticket.answer);
  assert.deepEqual(await api('session', warm), ticket);
  const activation = { action: 'activate', key: ticket.key };
  await api('session', activation, 409);
  await api('session', { action: 'finish', key: ticket.key, response: 'My sister' }, 409);
  await finish(parent, 'My sister');
  const activeQuestion = await api('session', activation);
  assert.ok(activeQuestion.limit > 0 && !activeQuestion.answer);
  assert.equal((await api('session', activation)).prompt, activeQuestion.prompt);
  assert.equal((await finish(activeQuestion, 'My sister')).correct, 1);
  const ask = { action: 'ask', key: randomUUID(), question: 'Explain my mistakes.' };
  const turn = await api('journey', ask);
  assert.ok(turn.exercise);
  assert.notEqual(turn.model, process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite');
  assert.deepEqual(await api('journey', ask), turn);
  assert.ok((await render('tutor')).includes('Apply your feedback'));
  assert.match(await render('progress'), /Tutor replies · 7 days<\/small><b>1/);
  await api('journey', {
    action: 'word',
    word: 'journey',
    meaning: 'a trip',
    pos: 'noun',
    level: 'A2',
    synonyms: 'trip',
    opposites: '',
    example: 'A long journey',
    notes: '',
    collection: 'Travel',
    phrase: 'long journey',
  });
  const recallCard = { action: 'recall', item: 1, answer: 'journey' };
  assert.match((await api('journey', recallCard)).message, /Correct/);
  await api('journey', recallCard, 409);
  assert.ok((await render('words')).includes('a trip'));
  await api('pronunciation', {}, 403);
  const pupil = { ...account, age: 21, email: 'pupil@example.com' };
  cookie = '';
  await api('auth/register', pupil, 202);
  await api('auth/login', pupil);
  await api('auth/account', { action: 'send' });
  await pause(150);
  await api('auth/account', { action: 'verify', token: code });
  await api('auth/login', pupil);
  const learner = cookie;
  await advance('cefrunit0r', 409);
  const spoken = await begin('open4');
  assert.equal(spoken.speech, true);
  const voice = { key: spoken.key, pcm: Buffer.alloc(32000, 12).toString('base64'), consent: true };
  await api('pronunciation', { ...voice, consent: false }, 400);
  await api('pronunciation', { ...voice, pcm: Buffer.alloc(32000).toString('base64') }, 422);
  const report = await api('pronunciation', voice);
  assert.equal(report.provider, 'Gemini');
  assert.equal(report.model, process.env.GEMINI_ACADEMIC_MODEL || 'gemini-3.1-flash-lite');
  assert.equal(
    report.inspectionModel,
    process.env.GEMINI_PRONUNCIATION_MODEL || 'gemini-3.6-flash',
  );
  assert.deepEqual(report.review, ['volunteers']);
  assert.equal(report.details[4].heard, 'vol un tees');
  assert.equal(report.details.length, 13);
  assert.equal(report.accuracy, 81);
  assert.deepEqual(await api('pronunciation', voice), report);
  assert.equal(
    (await finish(spoken, 'Despite the cold the volunteers met at dawn.')).acoustic.fluency,
    78,
  );
  assert.ok((await render('plan')).includes('Pronunciation revision'));
  assert.ok((await render('progress')).includes('Latest recording'));
  assert.ok((await render('notebook')).includes('Pronunciation · Communication'));
  await api('session', { action: 'finish', key: missed.key, response: 'My sister' }, 404);
  assert.ok(!(await render('notebook')).includes('My teacher'));
  assert.ok(!(await render('words')).includes('a trip'));
  cookie = teacher;
  await api('classes', { action: 'organisation', name: 'Second School' });
  await api('classes', { action: 'member', org: 2, email: pupil.email, role: 'manager' });
  cookie = learner;
  await api('classes', { action: 'class', org: 2, name: 'Separate class' });
  await api('classes', { action: 'class', org: 1, name: 'Forbidden class' }, 403);
  await api('classes', { action: 'assign', group: 1, kind: 'Lesson', body: 'Forbidden task' }, 403);
  const isolated = await (await fetch(new URL('/classes', url), { headers: { cookie } })).text();
  assert.ok(isolated.includes('Separate class') && !isolated.includes('Describe a journey'));
  await api('progress/submit', a, 400);
  const privateHistory = await (
    await fetch(new URL('/history', url), { headers: { cookie } })
  ).text();
  assert.ok(!privateHistory.includes('Bristol'));
  await api('classes', { action: 'organisation', name: 'No access' }, 403);
  assert.ok(!(await render('centre')).includes('Describe a journey'));
  await api('classes', { action: 'share', group: 1 }, 403);
  await api('classes', { action: 'submit', task: 1, body: 'Premature' }, 403);
  cookie = teacher;
  await api('classes', { action: 'member', org: 1, email: pupil.email, role: 'student' });
  await api('classes', { action: 'enrol', group: 1, email: pupil.email });
  const meeting = {
    action: 'schedule',
    group: 1,
    body: 'Speaking workshop',
    date: new Date(Date.now() + 86400000).toISOString(),
  };
  await api('classes', meeting);
  await api('classes', { ...meeting, date: 'invalid' }, 400);
  cookie = learner;
  await api('classes', meeting, 403);
  await api('classes', { action: 'cancel', task: 2 }, 403);
  await api('classes', { action: 'submit', task: 2, body: 'Invalid submission' }, 403);
  assert.ok((await render('centre')).includes('Speaking workshop'));
  assert.ok((await render('updates')).includes('Describe a journey'));
  await api('classes', { action: 'share', group: 1 });
  const teacherRoster = async () =>
    (await fetch(new URL('/classes', url), { headers: { cookie: teacher } })).text();
  assert.ok((await teacherRoster()).includes('activities in 7 days'));
  await api('classes', { action: 'stopSharing', group: 1 });
  assert.ok(!(await teacherRoster()).includes('activities in 7 days'));
  cookie = learner;
  await api('classes', { action: 'submit', task: 1, body: 'A walk through the fields' });
  await api('classes', { action: 'feedback', work: 1, body: 'Forbidden' }, 403);
  cookie = teacher;
  await api('classes', { action: 'feedback', work: 1, body: 'Add sensory detail' });
  await api('classes', { action: 'cancel', task: 2 });
  cookie = learner;
  const classPage = await render('centre');
  assert.ok(classPage.includes('Add sensory detail') && !classPage.includes('Speaking workshop'));
  cookie = teacher;
  for (const [path, pattern] of [
    ['classes', /Add sensory detail/],
    ['history', /Bristol/],
    ['study', /IELTS/],
    ['lab', /Reading/],
    ['learn', /Study|study/],
  ]) {
    const page = await fetch(new URL('/' + path, url), { headers: { cookie } });
    const content = await page.text();
    assert.ok(page.ok && pattern.test(content) && !content.includes('$RX('), path);
  }
  await api('auth/account', { action: 'recover', email: account.email });
  await pause(100);
  account.password = randomUUID();
  await api('auth/account', { action: 'reset', token: code, password: account.password });
  await api('auth/account', { action: 'reset', token: code, password: account.password }, 400);
  await api('auth/login', account);
  for (let i = 0; i < 5; i++) {
    const { question: q } = await api('ai/generate-question', {});
    await api('progress/submit', { key: q.key, answer: 'wrong' });
  }
  const stats = (await api('auth/me')).student;
  assert.equal(stats.hearts, 0);
  assert.equal(stats.streak, 1);
  await fixture('yesterday');
  await Promise.all([api('auth/login', account), api('auth/login', account)]);
  const tomorrow = (await api('auth/me')).student;
  assert.equal(tomorrow.hearts, 5);
  assert.equal(tomorrow.streak, 2);
  await api('auth/account', { action: 'delete', password: account.password });
  await api('auth/me', undefined, 401);
  const invited = {
    email: 'invited@example.com',
    age: 22,
    fullName: 'Invited User',
    setPasswordByEmail: true,
  };
  await api('auth/register', invited, 202);
  await pause(100);
  const setupToken = code;
  assert.ok(setupToken);
  const chosenPassword = randomUUID();
  await api('auth/account', { action: 'reset', token: setupToken, password: chosenPassword });
  await api('auth/login', { email: invited.email, password: chosenPassword });
  assert.equal((await api('auth/me')).student.email, invited.email);
  const googleFallback = await fetch(new URL('/api/auth/google', url), { redirect: 'manual' });
  assert.ok([302, 307].includes(googleFallback.status));
  assert.match(googleFallback.headers.get('location') || '', /googleError=setup/);
  for (let i = 0; i < 11; i++)
    await api('auth/login', { ...account, email: 'unknown@example.com' }, i < 10 ? 401 : 429);
});

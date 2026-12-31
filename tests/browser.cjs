const { chromium } = require('playwright-core');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { setTimeout: pause } = require('node:timers/promises');
const assert = require('node:assert/strict');
const url = 'http://127.0.0.1:3470';
async function main() {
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
      '3470',
    ],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        TEST_SLOW_PRACTICE: '1',
        APP_URL: url,
        AUTH_SECRET: randomUUID(),
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '120',
        RESEND_API_KEY: 'test-only',
        NODE_ENV: 'production',
      },
    },
  );
  let browser;
  try {
    for (let n = 0; n < 80; n++) {
      assert.equal(proc.exitCode, null);
      try {
        if ((await fetch(url + '/api/health')).ok) break;
      } catch {}
      await pause(300);
    }
    browser = await chromium.launch({
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
      channel: process.env.BROWSER_CHANNEL || 'msedge',
    });
    const p = await browser.newPage();
    const prefetched = new Set();
    p.on('request', (req) => {
      const headers = req.headers();
      if (
        headers.rsc &&
        !headers['next-router-prefetch'] &&
        !headers['next-router-segment-prefetch']
      )
        prefetched.add(new URL(req.url()).pathname);
    });
    p.setDefaultTimeout(20000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const publicPages = ['/', '/pathways', '/exam-preparation', '/ai-tutor'];
    for (const width of [1440, 390, 320]) {
      await p.setViewportSize({ width, height: 860 });
      for (const path of publicPages) {
        await p.goto(url + path);
        await p.locator('main h1').waitFor();
        await p.evaluate(() => document.fonts.ready);
        if (path === '/') assert.equal(await p.locator('.arrival').count(), 0);
        if (process.env.AECS_SHOTS && width !== 320)
          await p.screenshot({
            path:
              process.env.AECS_SHOTS +
              '/public-' +
              (path.slice(1) || 'home') +
              '-' +
              width +
              '.png',
            fullPage: true,
          });
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + ' overflow ' + width,
        );
        if (path === '/pathways') assert.equal(await p.locator('main details').count(), 18);
        if (path === '/exam-preparation') assert.equal(await p.locator('.courseLine').count(), 6);
        assert.equal(await p.locator('a[href*="undefined"]').count(), 0);
      }
      console.log('Public layout', width);
    }
    await p.goto(url + '/');
    await p.locator('summary[aria-label=Menu]').click();
    await p.locator('.menu a[href="/#sample"]').click();
    await p.locator('#sample').waitFor();
    for (const [i, correct] of [1, 2, 0, 2].entries()) {
      await p.locator('.switches button').nth(i).click();
      if (i >= 2)
        assert.ok(
          await p.locator('.question audio').evaluate(
            (el) =>
              new Promise((resolve) => {
                el.onloadedmetadata = () => resolve(el.duration > 0);
                el.onerror = () => resolve(false);
                el.load();
                setTimeout(() => resolve(false), 6000);
              }),
          ),
        );
      await p
        .locator('.answer')
        .nth((correct + 1) % 3)
        .click();
      await p.locator('[data-result=wrong]').waitFor();
      await p.getByText('Try again', { exact: true }).click();
      await p.locator('.answer').nth(correct).click();
      await p.getByText('That’s right.', { exact: true }).waitFor();
    }
    await p.locator('#faq summary').first().click();
    await p.locator('#faq details[open]').waitFor();
    await p.getByRole('link', { name: 'Create a study plan', exact: true }).click();
    await p.waitForURL('**/login?next=*');
    assert.equal(new URL(p.url()).searchParams.get('next'), '/learn/plan');
    console.log('Samples, audio, FAQ, mobile menu and plan redirect passed');
    await p.setViewportSize({ width: 1280, height: 820 });
    await p.locator('.auth a[href^="/register?next="]').click();
    await p.waitForURL('**/register?next=*');
    assert.equal(new URL(p.url()).searchParams.get('next'), '/learn/plan');
    for (const path of ['/login', '/register']) {
      await p.goto(url + path);
      for (const width of [360, 1440]) {
        await p.setViewportSize({ width, height: 900 });
        await p.locator('input[name=password]').waitFor();
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + ' overflow',
        );
        if (process.env.AECS_SHOTS)
          await p.screenshot({
            path: process.env.AECS_SHOTS + '/student' + path.slice(1) + width + '.png',
            fullPage: true,
          });
      }
      await p.getByLabel('Show password').click();
      assert.equal(await p.locator('input[name=password]').getAttribute('type'), 'text');
      await p.getByLabel('Hide password').click();
    }
    console.log('Access layout, return links and password visibility passed');
    const password = randomUUID();
    const guest = await p.request.get(url + '/learn/practice?item=unit0r&preset=timed', {
      maxRedirects: 0,
    });
    assert.equal(guest.status(), 307);
    assert.equal(
      new URL(guest.headers().location, url).searchParams.get('next'),
      '/learn/practice?item=unit0r&preset=timed',
    );
    for (const path of ['/register', '/login']) {
      await p.goto(url + path);
      await p.fill('input[name=email]', 'browser@example.com');
      await p.fill('input[name=password]', password);
      if (path === '/register') {
        await p.fill('[name=fullName]', 'Test Reader');
        await p.fill('[name=age]', '22');
      }
      await p.click('button[type=submit]');
      if (path === '/register')
        await p
          .getByText(/You have been registered/)
          .first()
          .waitFor();
      else await p.waitForURL('**/learn');
    }
    await p.locator('.summitHero a').waitFor();
    const horizon = await p.request.get(url + '/student-horizon.svg');
    assert.ok(horizon.ok() && (await horizon.text()).startsWith('<svg'));
    assert.equal(await p.locator('aside a[href="/learn/centre"]').count(), 0);
    assert.equal(await p.locator('.focus .studyRow').count(), 4);
    assert.equal(await p.locator('.focus small').count(), 0);
    if (process.env.AECS_SHOTS)
      await p.screenshot({ path: process.env.AECS_SHOTS + '/fresh.png', fullPage: true });
    for (let n = 0; n < 50 && !prefetched.has('/learn/plan'); n++) await pause(100);
    assert.ok(
      prefetched.has('/learn/plan'),
      'Dashboard should request the study plan before click',
    );
    const links = await p
      .locator('a[href^="/"]')
      .evaluateAll((els) => Array.from(new Set(els.map((a) => a.href))));
    await p.setViewportSize({ width: 390, height: 820 });
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto(url + '/learn/practice', { waitUntil: 'commit' });
    await p.locator('.learning-wait:visible').waitFor();
    await p.locator('.learning-wait:visible').getByText('Opening your workspace').waitFor();
    assert.deepEqual(await p.locator('.learning-wait:visible').boundingBox(), {
      x: 0,
      y: 0,
      width: 390,
      height: 820,
    });
    assert.equal(await p.locator('.desk aside:visible, .wait-list, .wait-grid').count(), 0);
    assert.ok(await p.locator('.paper-wing:visible').isVisible());
    assert.ok((await p.locator('.paper-wing:visible').boundingBox()).width > 50);
    assert.equal(
      await p.locator('.paper-wing:visible').evaluate((el) => getComputedStyle(el).animationName),
      'none',
    );
    assert.equal(await p.getByText('Loading learning activities…').count(), 0);
    if (process.env.AECS_SHOTS)
      await p.screenshot({ path: process.env.AECS_SHOTS + '/loading-preview.png' });
    await p.getByRole('heading', { name: 'Practice Centre' }).waitFor();
    await p.locator('.learning-wait:visible').waitFor({ state: 'hidden' });
    console.log('Delayed loading and reduced motion passed');
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.evaluate(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector('.learning-wait')?.offsetWidth)
          document.body.dataset.repeatedLoader = 'yes';
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await p.locator('aside:visible a[href="/learn/course"]').click();
    await p.locator('.levelChoice:visible').first().waitFor();
    assert.equal(await p.locator('body').getAttribute('data-repeated-loader'), null);
    await p.locator('aside:visible a[href="/learn/progress"]').click();
    await p.getByRole('heading', { name: 'My progress', exact: true }).waitFor();
    assert.equal(await p.locator('body').getAttribute('data-repeated-loader'), null);
    console.log('Student navigation without blocking loader passed');
    for (const href of links) {
      const res = await p.request.get(href, { timeout: 60000 });
      assert.ok(
        res.ok() &&
          new URL(res.url()).pathname === new URL(href).pathname &&
          !(await res.text()).includes('$RX('),
        href,
      );
    }
    const recommended = links.filter((link) => new URL(link).searchParams.has('item'));
    assert.ok(recommended.length);
    for (const link of recommended) {
      await p.goto(link);
      const request = p.waitForRequest(
        (r) => r.url().endsWith('/api/session') && r.method() === 'POST',
      );
      await p.getByText('Start set', { exact: false }).click();
      assert.equal((await request).postDataJSON().id, new URL(link).searchParams.get('item'));
      await p.getByText('Submit answer').waitFor();
    }
    console.log('Dashboard links', links.length, 'recommendations started', recommended.length);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    for (const width of [360, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      for (const path of [
        '/',
        '/learn',
        '/learn/plan',
        '/learn/practice',
        '/learn/course',
        '/learn/exams',
        '/learn/tutor',
        '/learn/progress',
        '/learn/notebook',
        '/learn/words',
        '/learn/resources',
        '/learn/help',
        '/learn/updates',
        '/learn/centre',
        '/study',
        '/classes',
        '/history',
        '/lab',
      ]) {
        await p.goto(url + path, { waitUntil: 'load' });
        assert.equal(new URL(p.url()).pathname, path);
        if (path.startsWith('/learn')) await p.locator('main h1').first().waitFor();
        if (
          process.env.AECS_SHOTS &&
          (path === '/' || path.startsWith('/learn')) &&
          [360, 1440].includes(width)
        ) {
          await p.evaluate(() => document.fonts.ready);
          await p.screenshot({
            path:
              process.env.AECS_SHOTS +
              '/' +
              (path.slice(1).replace('/', '-') || 'home') +
              '-' +
              width +
              '.png',
          });
        }
        if (path === '/learn' && width === 1440) {
          await p.locator('.railControl').click();
          await p.locator('.desk[data-compact=true]').waitFor();
          await p.locator('.railControl').click();
          await p.locator('.modeSwitch').click();
          await p.locator('.desk[data-night=true]').waitFor();
          if (process.env.AECS_SHOTS)
            await p.screenshot({ path: process.env.AECS_SHOTS + '/night.png' });
          await p.reload();
          await p.locator('.desk[data-night=true]').waitFor();
          await p.locator('.modeSwitch').click();
          await p.locator('.desk[data-night=false]').waitFor();
        }
        if (path === '/learn' && width === 360)
          assert.equal(await p.locator('.pocket a:visible').count(), 5);
        if (path === '/learn/plan' && width === 360) {
          if (process.env.AECS_SHOTS) {
            await p.setViewportSize({ width: 1440, height: 900 });
            await p.screenshot({ path: process.env.AECS_SHOTS + '/plan-new.png', fullPage: true });
            await p.setViewportSize({ width, height: 850 });
          }
          await p.locator('[name=level]').selectOption('A2');
          await p.locator('[name=target]').fill('IELTS 7');
          await p.getByText('Continue →').click();
          await p.locator('[name=strong]').selectOption('Listening');
          await p.locator('[name=weak]').selectOption('All skills');
          await p.locator('[name=minutes]').fill('20');
          await p.locator('[name=days]').fill('5');
          await p.getByText('100 minutes per week').waitFor();
          await p.getByText('Generate week').click();
          await p.getByText('Weekly plan saved.').waitFor();
          await p.locator('.weekMeter a').first().waitFor();
          assert.equal(await p.locator('.weekMeter a').count(), 5);
          await p.locator('.jGoal').waitFor();
          assert.ok((await p.locator('.jRing svg').boundingBox()).width >= 130);
          await p.getByRole('button', { name: 'Course map', exact: true }).click();
          assert.equal(await p.locator('.jMap a').count(), 6);
          assert.equal(
            await p.locator('.jMap a').last().getAttribute('href'),
            '/learn/course?level=C2',
          );
          await p.getByRole('button', { name: 'Study plan', exact: true }).click();
          assert.equal(await p.locator('[name=target]').inputValue(), 'IELTS 7');
          await p.getByRole('button', { name: 'This week', exact: true }).click();
          await p.locator('.weekMeter a').last().click();
          assert.equal(await p.locator('.daySheet').count(), 1);
          await p.locator('.weekMeter a').first().click();
          await p.locator('.daySheet summary').first().click();
          await p.getByText('Skip', { exact: true }).first().click();
          await p.getByText('Calendar updated.').waitFor();
        }
        if (path === '/learn' && width < 900) {
          await p.getByRole('button', { name: 'Navigation' }).click();
          await p.getByRole('link', { name: 'Practice Centre', exact: true }).waitFor();
        }
        if (path === '/learn/tutor') {
          await p.locator('.quickSkills button').first().click();
          assert.match(await p.locator('[name=question]').inputValue(), /past simple/);
        }
        if (path === '/learn/course') {
          assert.equal(await p.locator('.levelChoice').count(), 6);
          await p.locator('.levelChoice').last().click();
          await p.locator('.skillMenu').waitFor();
          assert.equal(await p.locator('.skillMenu a').count(), 5);
          await p.locator('.skillMenu a').last().click();
          await p.locator('.examSetup').waitFor();
          assert.equal(await p.locator('.examSetup .segPills [data-active=true]').innerText(), '4');
        }
        if (path === '/learn/exams') {
          assert.equal(await p.locator('.examGrid section').count(), 6);
          await p.locator('.examGrid .examActions .btn').nth(2).click();
          await p.locator('.moduleChoices').waitFor();
          assert.equal(await p.locator('.moduleChoices section').count(), 4);
          assert.equal(new URL(p.url()).pathname, '/learn/exams');
        }
        if (path === '/learn/practice') {
          await p.locator('.quickSkills button').first().click();
          await p.locator('.resetSet').click();
          await p.locator('.tuning summary').click();
          assert.equal(await p.locator('select').nth(1).inputValue(), '');
          await p.locator('select').nth(1).selectOption('Reading');
          assert.equal(
            await p.locator('.practiceBuilder .segPills [data-active=true]').innerText(),
            '10',
          );
          await p.locator('.practiceBuilder input[type=search]').fill('Scanning');
          await p
            .getByRole('group', { name: 'Question count' })
            .getByRole('button', { name: '1', exact: true })
            .click();
          await p.getByText('Start set', { exact: false }).click();
          await p.locator('input[type=radio]').first().check();
          await p.getByText('Submit answer').click();
          await p.getByText('See progress').waitFor();
        }
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + ' overflow ' + width,
        );
      }
      await p.getByText('Begin task').click();
      await p.waitForSelector('fieldset input[type=radio]');
      for (const f of await p.locator('fieldset').all()) await f.locator('input').first().check();
      await p.getByText('Submit for review').click();
      await p.getByText('Another task').waitFor();
      console.log('Browser passed', width);
    }
    const openTask = async (item) => {
      await p.goto(url + '/learn/practice?item=' + item);
      await p.getByText('Start set', { exact: false }).click();
      await p.getByText('Submit answer').waitFor();
    };
    await p.goto(url + '/learn/practice?item=unit0r');
    await p.route(
      '**/api/session',
      (route) => route.fulfill({ status: 503, json: { error: 'Retry this task.' } }),
      { times: 1 },
    );
    await p.getByText('Start set', { exact: false }).click();
    await p.getByText('Retry this task.').waitFor();
    await p.getByText('Start set', { exact: false }).click();
    await p.locator('input[type=radio]').first().check();
    await p.getByText('Submit answer').click();
    await p.getByRole('button', { name: 'Next question' }).click();
    await p.getByText(/Question 2 of 5/).waitFor();
    assert.equal(await p.getByText('See progress').count(), 0);
    await p.goto(url + '/learn');
    await p
      .getByText(/Accuracy ·/)
      .first()
      .waitFor();
    await p.goto(url + '/learn/practice');
    await p.locator('.tuning summary').click();
    const openings = [];
    const record = (r) => {
      if (
        r.url().endsWith('/api/session') &&
        r.method() === 'POST' &&
        r.postDataJSON().action === 'begin'
      )
        openings.push(r.postDataJSON());
    };
    p.on('request', record);
    await pause(1100);
    assert.equal(openings.length, 0);
    await p.locator('.practiceBuilder input[type=search]').fill('Sentence order');
    await p.locator('.practiceBuilder input[type=search]').fill('Scanning');
    await p
      .getByRole('group', { name: 'Question count' })
      .getByRole('button', { name: '2', exact: true })
      .click();
    await p.waitForFunction(() => document.querySelector('.practiceBuilder') !== null);
    await pause(1350);
    assert.equal(openings.length, 1);
    assert.equal(openings[0].starter, 'warm');
    await p.locator('.practiceBuilder .btn').click();
    await pause(1300);
    assert.equal(openings.length, 2);
    assert.ok(openings[1].after);
    await p.locator('input[type=radio]').first().check();
    await p.getByText('Submit answer').click();
    await p.getByRole('button', { name: 'Next question', exact: true }).click();
    await p.getByText(/Question 2 of 2/).waitFor();
    await p.locator('input[type=radio]').first().check();
    await p.getByText('Submit answer').click();
    await p.getByText('See progress').waitFor();
    await pause(800);
    assert.equal(openings.length, 2);
    p.off('request', record);
    console.log('Two-question set, one background request, no duplicate or extra request');
    await p.goto(url + '/learn/practice?item=unit0r');
    await p
      .locator('main select')
      .filter({ has: p.locator('option[value="0"]') })
      .selectOption('0');
    await p.getByText('Start set', { exact: false }).click();
    for (let n = 1; n <= 5; n++) {
      await p
        .getByText('Question ' + n + ' · Continuous', { exact: false })
        .first()
        .waitFor();
      if (n === 5) break;
      await p.locator('input[type=radio]').first().check();
      await p.getByText('Submit answer').click();
      await p.getByRole('button', { name: 'Next question' }).click();
    }
    console.log('Continuous practice crossed the batch boundary');
    await openTask('unit0s');
    await p.getByText('Record for myself').click();
    await p.getByText('Stop recording').waitFor();
    await pause(500);
    await p.getByText('Stop recording').click();
    await p.getByLabel('Your recording').waitFor();
    await p.locator('textarea').fill('I walk every day.');
    await p.getByText('Submit answer').click();
    await p.getByText('Language feedback').waitFor();
    await openTask('toefl1');
    for (const part of ['Could', 'you tell me', 'when', 'the museum', 'opens'])
      await p.getByRole('button', { name: part, exact: true }).click();
    await p.getByText('Submit answer').click();
    await p.getByRole('heading', { name: 'Correct', exact: true }).waitFor();
    await p.goto(url + '/learn/tutor');
    await p.getByLabel('Your question').fill('Explain my previous mistakes.');
    await p.getByLabel('Your question').press('Shift+Enter');
    assert.match(await p.getByLabel('Your question').inputValue(), /\n/);
    await p.getByLabel('Your question').press('Enter');
    await p.getByText('Choose the subject').waitFor();
    await p.goto(url + '/learn/words');
    await p.fill('[name=word]', 'ferry');
    await p.fill('[name=meaning]', 'A boat carrying passengers');
    await p.getByText('Save word', { exact: true }).click();
    await p.getByLabel('Recall the word').fill('ferry');
    await p.getByRole('button', { name: 'Check', exact: true }).click();
    await p.getByText(/Correct. Your review interval/).waitFor();
    await openTask('open4');
    await p.getByText('Record for myself').click();
    await p.getByText('Stop recording').waitFor();
    await pause(950);
    await p.getByText('Stop recording').click();
    p.once('dialog', (d) => d.accept());
    await p.getByText('Send for pronunciation feedback').click();
    await p.getByText(/Gemini practice estimate/).waitFor();
    await p.locator('textarea').fill('Despite the cold the volunteers met at dawn.');
    await p.getByText('Submit answer').click();
    await p.getByText('Language feedback').waitFor();
    await p.goto(url + '/learn/rehearsal?path=CEFR&level=A1');
    await p.getByText('Start timed rehearsal').click();
    for (const response of [
      'My sister',
      'Sunday',
      'My family lives in the city.',
      'Come to the park with me.',
    ]) {
      await p.getByText('Begin timed question').click();
      if (response === 'My sister') await p.getByLabel('My sister').check();
      else await p.locator('textarea').fill(response);
      await p.getByText('Submit answer').click();
      await p.getByText('Continue rehearsal').click();
      if (response === 'Sunday') {
        await p.getByText('Begin timed question').waitFor();
        await p.reload();
      }
    }
    await p.getByText('Rehearsal complete').waitFor();
    console.log('Gemini audio mock and resumed CEFR rehearsal passed');
    await p.goto(url + '/learn/exams?path=IELTS%20Academic');
    await p
      .getByText(/Timed writing pair/)
      .first()
      .click();
    await p.getByRole('button', { name: 'Start practice · 2' }).click();
    await p.getByText(/Question 1 of 2/).waitFor();
    await p.getByRole('timer').waitFor();
    console.log('Mock microphone, ordering, tutor, word recall and timed writing passed');
    await p.goto(url + '/learn/exams?path=IELTS%20Academic&preset=full');
    let interrupted = false,
      lost = false;
    await p.route('**/api/academic', async (r) => {
      const b = r.request().postDataJSON();
      if (b.action === 'prepare' && b.revision === 1 && !lost) {
        lost = true;
        const delivered = await r.fetch();
        assert.equal(delivered.status(), 200);
        return r.abort('failed');
      }
      if (b.action === 'prepare' && b.revision === 2 && !interrupted) {
        interrupted = true;
        return r.fulfill({ status: 422, json: { error: 'Incomplete part' } });
      }
      return r.continue();
    });
    await p.getByText('Generate full mock').click();
    await p.getByText(/Part 3 of 9 · Retrying/).waitFor();
    for (const [i, name] of ['Listening', 'Reading', 'Writing', 'Speaking'].entries()) {
      await p.getByText('Start ' + name, { exact: true }).click();
      await p.getByRole('timer').waitFor();
      if (!i) {
        const claim = p.waitForResponse(
          (r) =>
            r.url().endsWith('/api/academic') && r.request().postDataJSON()?.action === 'audio',
        );
        await p.getByRole('button', { name: 'Play once' }).click();
        const claimed = await (await claim).json();
        assert.ok(claimed.played.includes(0) && !claimed.script);
        await p.locator('.listenStrip audio').evaluate((a) => {
          a.currentTime = a.duration - 0.25;
        });
        await p.getByRole('button', { name: 'Played', exact: true }).waitFor();
      }
      const parts = p.locator('.mock .actionStrip button');
      assert.equal(await parts.count(), [4, 3, 2, 3][i]);
      for (let j = 0; j < [4, 3, 2, 3][i]; j++) {
        await parts.nth(j).click();
        if (i < 2) await p.locator('.mock fieldset').first().locator('input').first().check();
        else await p.locator('.mock textarea').fill('An example answer.');
      }
      p.once('dialog', (d) => d.accept());
      await p.getByText('Submit module').click();
    }
    await p.getByText(/Estimated overall band/).waitFor();
    await p.locator('.mock summary').first().click();
    await p
      .getByText(/Your answer/)
      .first()
      .waitFor();
    assert.equal(lost, true);
    assert.equal(interrupted, true);
    console.log('Full mock timers, 9 parts and review passed');
    await p.goto(url + '/account');
    await p.getByRole('button', { name: 'Sign out', exact: true }).click();
    await p.waitForURL('**/login');
    await p.goto(url + '/learn');
    await p.waitForURL('**/login');
    assert.deepEqual(errors, []);
    console.log('Logout, error recovery and empty states passed');
  } finally {
    await browser?.close();
    proc.kill();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

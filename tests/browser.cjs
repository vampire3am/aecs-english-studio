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
        APP_URL: url,
        AUTH_SECRET: randomUUID(),
        GEMINI_API_KEY: 'test-only',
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
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
    const p = await browser.newPage();
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    const password = randomUUID();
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
          .getByText(/Sign in with your email and password/)
          .first()
          .waitFor();
      else await p.waitForURL('**/learn');
    }
    for (const width of [360, 1280]) {
      await p.setViewportSize({ width, height: 850 });
      for (const path of ['/learn', '/study', '/classes', '/history', '/lab']) {
        await p.goto(url + path, { waitUntil: 'networkidle' });
        assert.equal(new URL(p.url()).pathname, path);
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
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    proc.kill();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

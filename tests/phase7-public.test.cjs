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

test('Phase 7 unit & design-system checks (B33, F07, F10, F13, F14)', () => {
  // B33: robots.ts and sitemap.ts exist
  assert.ok(fs.existsSync('src/app/robots.ts'), 'B33: missing src/app/robots.ts');
  assert.ok(fs.existsSync('src/app/sitemap.ts'), 'B33: missing src/app/sitemap.ts');

  // F10: central siteSettings hides unconfirmed owner claims
  const settings = loadTs('data/siteSettings');
  assert.equal(settings.SITE_BUSINESS_SETTINGS.officialDetPartner.confirmed, false);
  assert.equal(settings.SITE_BUSINESS_SETTINGS.address.confirmed, false);
  assert.equal(settings.SITE_BUSINESS_SETTINGS.phone.confirmed, false);
  assert.equal(settings.SITE_BUSINESS_SETTINGS.trainers.length, 0);
  assert.equal(settings.SITE_BUSINESS_SETTINGS.pricing.length, 0);

  // F13: no conflicting purple theme overrides inside cabin.css student shell
  const cabinCss = fs.readFileSync('src/app/cabin.css', 'utf8');
  assert.doesNotMatch(cabinCss, /#655fe5|#504bd3|#544ac6|#4944bd/i, 'F13: legacy purple tokens still in cabin.css');
  assert.match(cabinCss, /--font-display/, 'F13: unified display font token missing in cabin.css');

  // F14: KineticText and atlas.css keep sections visible without JS animation hiding them at opacity:0
  const atlasCss = fs.readFileSync('src/app/atlas.css', 'utf8');
  assert.doesNotMatch(atlasCss, /is-pending\s*\.kineticChar[\s\S]{0,60}opacity:\s*0/, 'F14: headings can remain hidden at opacity 0');
  const kineticSrc = fs.readFileSync('src/components/KineticText.tsx', 'utf8');
  assert.doesNotMatch(kineticSrc, /useState\(as === 'h1'\)/, 'F14: non-h1 headings start unrevealed');

  // F07: Trial sample component provides real Writing & Speaking input/recording without login
  const trialSrc = fs.readFileSync('src/components/Trial.tsx', 'utf8');
  assert.match(trialSrc, /<textarea/, 'F07: sample Writing must accept real written text');
  assert.match(trialSrc, /MediaRecorder|Record/i, 'F07: sample Speaking must offer real recording/playback');
});

test('Phase 7 HTTP routes: robots.txt, sitemap.xml, unique titles, noindex on private routes', { timeout: 60000 }, async (t) => {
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
      '3481',
    ],
    {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      env: {
        ...process.env,
        DATABASE_URL: 'postgresql://local:local@db.audit.invalid/test',
        AUTH_SECRET: secret,
        GEMINI_API_KEY: 'test-only',
        AI_DAILY_CALLS: '20',
        RESEND_API_KEY: 'test-only',
        APP_URL: 'http://127.0.0.1:3481',
        MAIL_FROM: 'test@example.com',
        GUARDIAN_FLOW_APPROVED: 'true',
        NODE_ENV: 'production',
      },
    },
  );
  t.after(() => proc.kill());
  const origin = 'http://127.0.0.1:3481';
  for (let i = 0; i < 80; i++) {
    if (proc.exitCode !== null) throw Error('Test server exited');
    try {
      if ((await fetch(origin + '/api/health')).ok) break;
    } catch {}
    await pause(300);
  }

  const robots = await fetch(origin + '/robots.txt');
  assert.equal(robots.status, 200, 'B33: /robots.txt returned ' + robots.status);
  assert.match(await robots.text(), /Sitemap:/i);

  const sitemap = await fetch(origin + '/sitemap.xml');
  assert.equal(sitemap.status, 200, 'B33: /sitemap.xml returned ' + sitemap.status);
  assert.match(await sitemap.text(), /\/exam-preparation/);

  // Homepage hides unconfirmed business claims and technical developer jargon
  const homeHtml = await (await fetch(origin + '/')).text();
  assert.doesNotMatch(homeHtml, /9851350163|Bagbazar|Official DET Partner|Duolingo-certified trainer/i, 'F10: unconfirmed claim displayed');
  assert.doesNotMatch(homeHtml, /Server-verified|Recoverable 9-part|24 kHz WAV/i, 'F10: technical wording on public homepage');

  // Unique public page titles + noindex on private pages
  const libHtml = await (await fetch(origin + '/library')).text();
  const privHtml = await (await fetch(origin + '/privacy')).text();
  const gramHtml = await (await fetch(origin + '/grammar')).text();
  const libTitle = libHtml.match(/<title>([^<]+)<\/title>/)?.[1];
  const privTitle = privHtml.match(/<title>([^<]+)<\/title>/)?.[1];
  const gramTitle = gramHtml.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.equal(new Set([libTitle, privTitle, gramTitle]).size, 3, 'B33: public pages share duplicate <title>');

  const adminHtml = await (await fetch(origin + '/admin')).text();
  assert.match(adminHtml, /noindex/i, 'B33: private /admin missing noindex meta');
});

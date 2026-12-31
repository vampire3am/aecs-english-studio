const { test } = require('node:test');
const assert = require('node:assert/strict');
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
const paths = load('data/paths');
const time = load('lib/time');
const images = load('data/images');
const { build, place } = load('lib/bank', {
  '@/data/paths': paths,
  '@/data/images': images,
  './exercise': load('lib/exercise'),
});
test('placement handles slips without collapsing to A1', () => {
  assert.equal(place(Array(12).fill(true)), 'C2');
  assert.equal(place([true, true, true, false, true, true, true, true, true, true, true, true]), 'C2');
  assert.equal(place([true, true, false, false, false, false]), 'A1');
  assert.equal(place([]), 'A1');
});
test('all track variants have sound answer keys and time limits', () => {
  for (const track of Object.keys(paths.paths))
    for (const skill of ['Reading', 'Listening', 'Speaking', 'Writing', 'Placement'])
      for (let i = 0; i < 11; i++) {
        const t = build(skill, track, i);
        assert.ok(t.prompt && t.minutes > 0);
        if (skill === 'Listening') assert.ok(t.script);
        for (const q of t.items) {
          assert.equal(new Set(q.options).size, q.options.length);
          assert.ok(q.options.includes(q.answer) && q.reason);
        }
      }
});

test('new catalogue keys, plan and student projections', () => {
  const journey = load('data/journey', { '@/lib/time': time });
  const catalog = load('lib/catalog', {
    '@/data/journey': journey,
    './extended': load('lib/extended', { '@/data/journey': journey }),
  });
  const { bank, listings } = catalog;
  for (const q of bank.filter((t) => t.script)) {
    const hash = require('node:crypto')
      .createHash('sha256')
      .update(q.script)
      .digest('hex')
      .slice(0, 16);
    assert.ok(require('node:fs').statSync('public/listening/' + hash + '.mp3').size > 1000, q.id);
  }
  assert.equal(new Set(bank.map((q) => q.id)).size, bank.length);
  for (const q of listings) assert.ok(!q.answer && !q.script && !q.prompt && !q.why);
  for (const q of bank)
    if (q.options) for (const v of q.answer.split('|')) assert.ok(q.options.includes(v));
  const rehearsal = load('lib/rehearsal', { '@/data/journey': journey, './catalog': catalog });
  const { schedule } = load('lib/activity', {
    '@/data/journey': journey,
    './catalog': catalog,
    './rehearsal': rehearsal,
  });
  const balanced = schedule(
    {
      path: 'General English',
      level: 'A2',
      target: 'IELTS 7',
      date: '',
      strong: 'Listening',
      weak: 'All skills',
      minutes: 20,
      days: 5,
    },
    '',
    0,
    0,
  );
  assert.equal(new Set(balanced.map((t) => t.day)).size, 5);
  for (const skill of journey.skills)
    assert.ok(
      balanced.some((t) => t.skill.endsWith(skill)),
      skill,
    );
  for (const day of new Set(balanced.map((t) => t.day)))
    assert.ok(balanced.filter((t) => t.day === day).reduce((sum, t) => sum + t.minutes, 0) <= 20);
  for (const path of journey.exams)
    for (const level of journey.bands) {
      const plan = schedule(
        { path, level, minutes: 45, days: 5, weak: 'Listening', strong: 'Reading' },
        '',
        0,
        0,
      );
      assert.ok(plan.length >= 5);
      if (path === 'General English')
        for (const skill of journey.skills)
          assert.ok(
            plan.some((t) => t.skill.endsWith(skill)),
            skill,
          );
      for (const t of plan)
        if (t.ref.startsWith('rehearsal:')) assert.equal(t.ref, 'rehearsal:' + path + ':' + level);
        else assert.equal(bank.find((q) => q.id === t.ref).path, path);
    }
  const { blueprint } = load('lib/rehearsal', { '@/data/journey': journey, './catalog': catalog });
  for (const path of journey.exams.slice(1))
    for (const level of journey.bands) {
      const set = blueprint(path, level);
      assert.equal(new Set(set.map((t) => t.skill)).size, 4);
      assert.ok(set.every((q) => q.path === path));
    }
  console.log('Catalogue size', bank.length);
});

test('constrain login destinations', () => {
  const { returnPath } = load('lib/returnPath');
  for (const bad of [
    '//other.site',
    'https://other.site',
    '/learn/../admin',
    '/accounting',
    '/learn/practice/../../',
  ])
    assert.equal(returnPath(bad), '');
  assert.equal(returnPath('/learn/practice?item=unit0r&other=1'), '/learn/practice?item=unit0r');
});
test('reading audio distinguishes missing words, substitutions and internal silence', () => {
  const { compareReading, pauses } = load('lib/readingAudio');
  const ref = 'Despite the cold the volunteers met at dawn ready to begin the survey';
  assert.equal(compareReading(ref, ref, []).clarityCap, 100);
  const skip = compareReading(ref, 'Despite the cold the volunteers met ready to survey', []);
  assert.deepEqual(skip.missing, ['at', 'dawn', 'begin', 'the']);
  assert.equal(skip.completeness, 69);
  const wrong = compareReading(
    ref,
    ref.replace('volunteers', 'volley tears').replace('dawn', 'dough'),
    [],
  );
  assert.deepEqual(wrong.review, ['volunteers', 'dawn']);
  assert.ok(wrong.clarityCap < 90);
  assert.equal(compareReading(ref, 'unrelated words', []), null);
  const sound = Buffer.alloc(32000, 5),
    silence = Buffer.alloc(96000);
  assert.equal(pauses(Buffer.concat([silence, sound, silence])).pauseSeconds, 0);
  const interrupted = pauses(Buffer.concat([sound, silence, sound]));
  assert.equal(interrupted.pauseSeconds, 3);
  assert.equal(interrupted.fluencyCap, 40);
});
test('word checks bind evidence to exact positions without double penalties', () => {
  const { compareReading } = load('lib/readingAudio');
  const sentence = 'the cold the volunteers met at dawn';
  const issues = [
    { word: 'the', position: 3, sound: 'duh' },
    { word: 'dawn', position: 7, sound: 'dough' },
    { word: 'cold', position: 5, sound: 'coal' },
    { word: 'cold', position: 2, sound: 'cold' },
  ];
  const a = compareReading(sentence, 'the cold the volunteers met at dough', [], issues);
  assert.deepEqual(a.review, ['the', 'dawn']);
  assert.equal(a.details[0].status, 'clear');
  assert.equal(a.details[6].heard, 'dough');
  assert.equal(a.clarityCap, 71);
  const reduced = compareReading(
    'ready to begin the survey',
    'ready tuh begin thuh survey',
    [],
    [{ position: 2, word: 'to', sound: 'tuh' }],
  );
  assert.equal(reduced.clarityCap, 100);
  const partial = compareReading('ready to begin the survey', 'ready to serve', []);
  assert.deepEqual(partial.missing, ['begin', 'the']);
  assert.deepEqual(partial.review, ['survey']);
  assert.equal(compareReading(sentence, sentence, [], []).clarityCap, 100);
});

test('Academic mock clock and band boundaries', () => {
  const { rawBand, overall, left } = load('data/mock');
  assert.equal(rawBand(30, true), 7);
  assert.equal(rawBand(35, false), 8);
  assert.equal(rawBand(40, true), 9);
  assert.equal(overall([6, 6, 7, 6].map((band) => ({ band }))), 6.5);
  assert.equal(overall([6, 7, 7, 7].map((band) => ({ band }))), 7);
  assert.equal(left({ start: 10000, reviews: [] }, 1810000), 0);
  assert.equal(left({ start: 10000, reviews: [{}] }, 11000), 3599);
});

test('listening resolves legacy and inline turns without reading names', () => {
  const { listeningTurns, listeningSpeech, speechConfig } = load('lib/listening');
  const pair = load('lib/speech', { './listening': load('lib/listening') }).listeningPair;
  assert.deepEqual(listeningTurns('Speaker A: Two? Speaker B: No.\nSix. Sarah: OK.'), [
    { speaker: 'Sarah', text: 'Two?' },
    { speaker: 'James', text: 'No. Six.' },
    { speaker: 'Sarah', text: 'OK.' },
  ]);
  const voices = [
    'Google UK English Female',
    'Zira',
    'David',
    'Microsoft Ryan Online (Natural)',
  ].map((name) => ({ name, lang: 'en-GB', localService: true }));
  const chosen = pair(voices);
  assert.equal(chosen.Sarah, voices[0]);
  assert.equal(chosen.James, voices[3]);
  assert.match(listeningSpeech('Host: Hi Guest: Hello'), /Sarah: Hi\nJames: Hello/);
  const configs = speechConfig(true, 'Aoede').multiSpeakerVoiceConfig.speakerVoiceConfigs;
  assert.deepEqual(
    configs.map((c) => c.speaker),
    ['Sarah', 'James'],
  );
  assert.deepEqual(
    configs.map((c) => c.voiceConfig.prebuiltVoiceConfig.voiceName),
    ['Aoede', 'Charon'],
  );
  assert.ok(speechConfig(false, 'Aoede').voiceConfig);
});

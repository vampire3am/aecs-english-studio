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
const { build, place } = load('lib/bank', {
  '@/data/paths': paths,
  './exercise': load('lib/exercise'),
});
test('placement requires consecutive evidence', () => {
  assert.equal(place(Array(12).fill(true)), 'C2');
  assert.equal(place([true, true, true, false, true, true]), 'A1');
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

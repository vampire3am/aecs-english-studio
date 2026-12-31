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
const journey = load('data/journey', { '@/lib/time': load('lib/time') });
const catalog = load('lib/catalog', {
  '@/data/journey': journey,
  './extended': load('lib/extended', { '@/data/journey': journey }),
});
module.exports = catalog.bank;

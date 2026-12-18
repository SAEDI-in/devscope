const test = require('node:test'),
  assert = require('node:assert/strict');
const { buildGraph, trace } = require('../graph.js');
test('Python cycles terminate and duplicate edges collapse', () => {
  const graph = buildGraph(
    new Map([
      ['one.py', 'import two\nimport two'],
      ['two.py', 'from one import item'],
      ['other.py', ''],
    ]),
  );
  assert.deepEqual(graph.imports.get('one.py'), ['two.py']);
  assert.equal(trace(graph.affected, 'one.py').size, 2);
});
test('TS relative paths, extension substitution and shortest distance', () => {
  const graph = buildGraph(
    new Map([
      ['src/lib/a.ts', ''],
      ['src/b.ts', "import a from './lib/a.js'"],
      ['src/view/c.tsx', "import '../lib/a'\nimport '../b'"],
    ]),
  );
  assert.equal(trace(graph.affected, 'src/lib/a.ts').get('src/view/c.tsx'), 1);
  assert.equal(graph.imports.get('src/view/c.tsx').length, 2);
});
test('nested Python imports respect paths', () => {
  const graph = buildGraph(
    new Map([
      ['src/lib/a.py', ''],
      ['src/lib/b.py', 'from .a import item'],
      ['src/view/main.py', 'from ..lib import b'],
    ]),
  );
  assert.equal(trace(graph.affected, 'src/lib/a.py').get('src/view/main.py'), 2);
});
const { reviewPlan, markdownPlan } = require('../graph.js');
test('Review follows shortest paths, deduplicates changes and identifies possible tests', () => {
  const graph = buildGraph(
    new Map([
      ['a.ts', "import './b'"],
      ['b.ts', "import './a'"],
      ['c.ts', "import './b'"],
      ['tests/example.ts', "import '../c'"],
    ]),
  );
  const plan = reviewPlan(graph, ['./a.ts', 'a.ts', 'b.ts', 'missing.ts']);
  assert.deepEqual(plan.changed, ['a.ts', 'b.ts']);
  assert.deepEqual(plan.missing, ['missing.ts']);
  assert.deepEqual(plan.affected, [
    ['b.ts', 'c.ts'],
    ['b.ts', 'c.ts', 'tests/example.ts'],
  ]);
  assert.deepEqual(plan.tests, ['tests/example.ts']);
  assert.match(markdownPlan(plan), /Check unmatched path/);
});
test('Review handles Windows paths and avoids raw HTML from filenames', () => {
  const plan = reviewPlan(buildGraph(new Map([['src/<file>.test.ts', 'secret text']])), [
    'src\\<file>.test.ts',
  ]);
  assert.deepEqual(plan.tests, ['src/<file>.test.ts']);
  assert.doesNotMatch(markdownPlan(plan), /<file>|secret text/);
});

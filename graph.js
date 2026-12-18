'use strict';
const extensions = ['.js', '.jsx', '.mjs', '.ts', '.tsx', '.py'];
function normalize(path) {
  const parts = [];
  for (const value of path.split('/')) {
    if (value === '..') {
      if (!parts.length) return null;
      parts.pop();
    } else if (value && value !== '.') parts.push(value);
  }
  return parts.join('/');
}
function importsFor(path, text, paths) {
  const dependencies = new Set();
  const folder = path.split('/').slice(0, -1);
  function resolve(raw, python = false) {
    const base = normalize(raw);
    if (base === null) return false;
    const choices = python
      ? [base + '.py', base + '/__init__.py']
      : [
          base,
          ...extensions.flatMap((ext) => [base + ext, base + '/index' + ext]),
          ...(/\.js$/.test(base) ? [base.slice(0, -3) + '.ts', base.slice(0, -3) + '.tsx'] : []),
        ];
    const found = choices.find((c) => paths.has(c));
    if (found) dependencies.add(found);
    return Boolean(found);
  }
  if (path.endsWith('.py')) {
    const python = (module) => {
      const dots = module.match(/^\.+/)?.[0].length || 0;
      const name = module.slice(dots).replaceAll('.', '/');
      if (dots)
        return resolve([...folder.slice(0, Math.max(0, folder.length + 1 - dots)), name].join('/'), true);
      return resolve(name, true) || resolve([...folder, name].join('/'), true);
    };
    for (const line of text.split('\n')) {
      const parsed = line.match(/^\s*(?:from\s+([.\w]+)\s+)?import\s+([^#;]+)/);
      if (!parsed) continue;
      const from = parsed[1];
      if (from) python(from);
      for (const target of parsed[2].split(',')) {
        const name = target.trim().split(/\s+/)[0];
        if (name && name !== '*') python(from ? from + (from.endsWith('.') ? '' : '.') + name : name);
      }
    }
  } else {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const match of code.matchAll(
      /\b(?:from\s*|import\s*(?:\(\s*)?|require\s*\(\s*)['"](\.{1,2}\/[^'"\n]+)['"]/g,
    )) {
      resolve([...folder, match[1]].join('/'));
    }
  }
  return [...dependencies];
}
function buildGraph(files) {
  const names = [...files.keys()].sort();
  const imports = new Map(),
    affected = new Map(names.map((path) => [path, []]));
  for (const path of names) {
    const links = importsFor(path, files.get(path), files);
    imports.set(path, links);
    for (const target of links) affected.get(target).push(path);
  }
  return { names, imports, affected };
}
function trace(graph, root) {
  const depths = new Map([[root, 0]]),
    queue = [root];
  for (const node of queue) {
    for (const next of graph.get(node)) {
      if (depths.has(next)) continue;
      depths.set(next, depths.get(node) + 1);
      queue.push(next);
    }
  }
  return depths;
}

// A multi-source breadth-first walk gives one shortest explanation per impacted file.
function reviewPlan(graph, paths) {
  const requested = [
    ...new Set(paths.map((s) => s.trim().replaceAll('\\', '/').replace(/^\.\//, '')).filter(Boolean)),
  ];
  const changed = requested.filter((p) => graph.affected.has(p));
  const missing = requested.filter((p) => !graph.affected.has(p));
  const parent = new Map(changed.map((p) => [p, null]));
  const queue = [...changed],
    affected = [],
    tests = [];
  for (const file of queue) {
    if (/(^|\/)(__tests__|tests?|spec)\/|(^|\/)(test_|spec_)|[._](spec|test)\.[^.]+$/i.test(file))
      tests.push(file);
    for (const next of graph.affected.get(file)) {
      if (parent.has(next)) continue;
      parent.set(next, file);
      queue.push(next);
      const chain = [next];
      for (let node = file; node !== null; node = parent.get(node)) chain.unshift(node);
      affected.push(chain);
    }
  }
  return { changed, missing, affected, tests };
}
function markdownPlan(plan) {
  const label = (p) =>
    '<code>' +
    p
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replace(/[\r\n]/g, ' ') +
    '</code>';
  const tasks = (list, action) => list.map((p) => '- [ ] ' + action + ' ' + label(p));
  return [
    '## DevScope review checklist',
    '',
    'Based on local import paths. Check aliases and runtime dependencies separately.',
    '',
    ...tasks(plan.changed, 'Review changes in'),
    ...tasks(plan.missing, 'Check unmatched path'),
    '',
    '### Tests to consider',
    ...(plan.tests.length
      ? tasks(plan.tests, 'Run')
      : ['- [ ] Identify relevant tests manually. No linked test files detected.']),
    '',
    '### Potential impact',
    ...plan.affected.map((chain) => '- [ ] Verify ' + chain.map(label).join(' → ')),
    ...(plan.affected.length ? [] : ['No other local dependents found.']),
    '',
  ].join('\n');
}
if (typeof module !== 'undefined')
  module.exports = { buildGraph, trace, normalize, reviewPlan, markdownPlan };

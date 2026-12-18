'use strict';
const e = escapeHTML;
let graph,
  files,
  selected,
  mode = 'affected',
  zoom = 1,
  depths;
function load(entries, title) {
  files = new Map(entries);
  $('#paths').value = '';
  graph = buildGraph(files);
  selected = graph.names.reduce((a, b) =>
    graph.affected.get(b).length > graph.affected.get(a).length ? b : a,
  );
  $('#reviewSource').textContent = $('#project').textContent = title;
  $('#search').value = '';
  $('#stats').innerHTML =
    '<span>' +
    files.size +
    ' files</span><span>' +
    [...graph.imports.values()].reduce((n, a) => n + a.length, 0) +
    ' dependencies</span>';
  choose(selected);
}
function example() {
  load(
    [
      ['db.ts', 'export const store = new Map()'],
      ['events.ts', "import { store } from './db'\nexport const events = () => store.get('events') ?? []"],
      ['rooms.ts', "import { store } from './db'\nexport const rooms = () => store.get('rooms')"],
      ['sessions.ts', "import { store } from './db'\nexport const sessions = () => store.get('users')"],
      [
        'calendar.ts',
        "import { events } from './events'\nimport { rooms } from './rooms'\nexport const calendar = () => [events(), rooms()]",
      ],
      [
        'server.ts',
        "import { calendar } from './calendar'\nimport { sessions } from './sessions'\nexport const data = () => [calendar(), sessions()]",
      ],
      [
        'events.test.ts',
        "import { test } from 'node:test'\nimport assert from 'node:assert/strict'\nimport { events } from './events'\ntest('empty calendar', () => assert.deepEqual(events(), []))",
      ],
    ],
    'Example project / Campus API',
  );
}
async function openFiles(input, folder) {
  const chosen = [...input.files];
  input.value = '';
  const valid = chosen.filter(
    (f) =>
      extensions.some((x) => f.name.endsWith(x)) &&
      !/(^|\/)(node_modules|\.git|dist|\.venv|__pycache__|build)\//.test(f.webkitRelativePath),
  );
  if (!valid.length) return notice('Choose Python, JavaScript or TypeScript files.');
  if (valid.length > 500 || valid.reduce((sum, f) => sum + f.size, 0) > 12000000)
    return notice('Choose a smaller folder of up to 500 files and 12 MB.');
  const entries = [];
  try {
    for (const f of valid)
      entries.push([folder ? f.webkitRelativePath.split('/').slice(1).join('/') : f.name, await f.text()]);
  } catch {
    return notice('Could not read a file. Check permissions and try again.');
  }
  if (new Set(entries.map((v) => v[0])).size !== entries.length)
    return notice('Duplicate file names. Use Open folder to preserve paths.');
  load(entries, folder ? valid[0].webkitRelativePath.split('/')[0] : 'Local files');
}
function fileList() {
  const matches = graph.names.filter((n) => n.toLowerCase().includes($('#search').value.toLowerCase()));
  $('#files').innerHTML =
    matches
      .map(
        (name) =>
          '<button data-file="' +
          e(name) +
          '" class="' +
          (name === selected ? 'active' : 'ghost') +
          '">' +
          e(name) +
          '</button>',
      )
      .join('') || '<small>No files match</small>';
}
function choose(name) {
  selected = name;
  zoom = 1;
  depths = trace(graph[mode], name);
  fileList();
  const other = trace(graph[mode === 'affected' ? 'imports' : 'affected'], name);
  const cyclic = [...depths.keys()].filter((n) => n !== name && other.has(n));
  const items = [...depths].slice(1),
    noun = mode === 'affected' ? 'potentially affected' : 'imported';
  $('#detail').innerHTML =
    '<div class="eyebrow">Selected module</div><h2>' +
    e(name) +
    '</h2><strong>' +
    items.length +
    '</strong> ' +
    (items.length === 1 ? 'file' : 'files') +
    ' ' +
    noun +
    (cyclic.length ? '<p class="pill">Cycle with ' + cyclic.length + ' other module(s)</p>' : '') +
    '<p class="muted">' +
    (items.length
      ? 'Select a module to explore it.'
      : mode === 'affected'
        ? 'No local files import this module.'
        : 'No local imports found.') +
    '</p>' +
    items
      .map(
        ([path, n]) =>
          '<button class="ghost" data-file="' +
          e(path) +
          '">' +
          e(path) +
          ' <small>×' +
          n +
          '</small></button>',
      )
      .join('') +
    (items.length ? '<small>× shows shortest distance in hops.</small>' : '');
  $('#preview').textContent = files.get(name);
  for (const m of ['imports', 'affected']) $('#' + m).classList.toggle('active', m === mode);
  draw();
}
function draw() {
  const svg = $('#map'),
    viewport = $('#viewport');
  const points = new Map(),
    levels = [];
  for (const [file, n] of [...depths].slice(0, 80)) (levels[n] ??= []).push(file);
  const w = levels.length * 215 + 32,
    h = Math.max(270, ...levels.map((nodes) => nodes.length * 92 + 30));
  levels.forEach((nodes, n) =>
    nodes.forEach((file, k) => points.set(file, [n * 215 + 122, h / 2 + (k - (nodes.length - 1) / 2) * 92])),
  );
  let edges = '',
    nodes = '';
  const colors = ['#bba3ff', '#61e2c2', '#83adff'];
  for (const [file, [x, y]] of points) {
    const n = depths.get(file),
      color = colors[Math.min(2, n)];
    for (const target of graph[mode].get(file)) {
      if (!points.has(target) || depths.get(target) !== n + 1) continue;
      const [x2, y2] = points.get(target);
      edges +=
        '<path d="M' +
        (x + 85) +
        ' ' +
        y +
        ' C' +
        (x + 116) +
        ' ' +
        y +
        ' ' +
        (x2 - 123) +
        ' ' +
        y2 +
        ' ' +
        (x2 - 90) +
        ' ' +
        y2 +
        '" stroke="#7786ae" stroke-width="2" fill="none" marker-end="url(#arrow)"/>';
    }
    const label = file.length > 18 ? '…' + file.slice(-17) : file;
    nodes +=
      '<g role="button" tabindex="0" aria-label="' +
      e(file) +
      '" data-file="' +
      e(file) +
      '" transform="translate(' +
      x +
      ' ' +
      y +
      ')"><title>' +
      e(file) +
      '</title><rect x="-85" y="-30" width="170" height="60" rx="11" fill="' +
      (n ? '#202635' : '#352856') +
      '" stroke="' +
      color +
      '" stroke-width="1.5"/><text text-anchor="middle" y="5" fill="' +
      color +
      '" font-size="13" font-family="monospace">' +
      e(label) +
      '</text></g>';
  }
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  const scale =
    zoom * Math.max(0.74, Math.min(1.3, (viewport.clientWidth - 6) / w, (viewport.clientHeight - 6) / h));
  svg.setAttribute('width', Math.round(w * scale));
  svg.setAttribute('height', Math.round(h * scale));
  svg.innerHTML =
    '<defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#7786ae"/></marker></defs>' +
    edges +
    nodes;
  $('#hint').textContent = (depths.size > 80 ? 'First 80 modules · ' : '') + 'Shortest paths →';
}
function navigate(event) {
  const target = event.target.closest('[data-file]');
  if (target) {
    choose(target.dataset.file);
    $('#viewport').scrollTo(0, 0);
  }
}
$('.workspace').onclick = navigate;
$('#map').onkeydown = (ev) => {
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    navigate(ev);
  }
};
$('#search').oninput = fileList;
for (const name of ['imports', 'affected'])
  $('#' + name).onclick = () => {
    mode = name;
    choose(selected);
  };
$('#plus').onclick = () => {
  zoom = Math.min(2.5, zoom * 1.2);
  draw();
};
$('#minus').onclick = () => {
  zoom = Math.max(0.18, zoom / 1.2);
  draw();
};
$('#fit').onclick = () => {
  zoom = 1;
  draw();
  zoom = Math.min(
    1,
    $('#viewport').clientWidth / $('#map').width.baseVal.value,
    $('#viewport').clientHeight / $('#map').height.baseVal.value,
  );
  draw();
};
$('#export').onclick = () =>
  download(
    'devscope.json',
    JSON.stringify(
      {
        selected,
        mode,
        paths: [...depths].map(([file, hops]) => ({ file, hops })),
        imports: Object.fromEntries(graph.imports),
      },
      null,
      2,
    ),
    'application/json',
  );
$('#source').onchange = (ev) => openFiles(ev.target, false);
$('#directory').onchange = (ev) => openFiles(ev.target, true);
$('#browse').onclick = () => $('#source').click();
$('#folder').onclick = () => $('#directory').click();
$('#demo').onclick = example;
window.addEventListener('resize', draw);
example();

function currentPlan() {
  return reviewPlan(graph, $('#paths').value.split('\n'));
}
function renderPlan() {
  const plan = currentPlan();
  const chosen = new Set(plan.changed);
  const query = $('#lookup').value.toLowerCase();
  $('#picks').innerHTML =
    graph.names
      .filter((p) => p.toLowerCase().includes(query))
      .map(
        (p) =>
          '<label><input type="checkbox" value="' +
          e(p) +
          '" ' +
          (chosen.has(p) ? 'checked' : '') +
          '>' +
          e(p) +
          '</label>',
      )
      .join('') || '<small>No matching paths.</small>';
  $('#counts').textContent =
    plan.changed.length +
    ' changed · ' +
    plan.affected.length +
    ' affected · ' +
    plan.tests.length +
    (plan.tests.length === 1 ? ' potential test' : ' potential tests');
  $('#downloadPlan').disabled = !plan.changed.length;
  const group = (title, rows) =>
    '<h3>' + title + '</h3>' + rows.map((text) => '<p>' + e(text) + '</p>').join('');
  $('#report').innerHTML =
    (plan.missing.length ? group('Unmatched paths', plan.missing) : '') +
    (plan.changed.length
      ? group(
          'Tests to consider',
          plan.tests.length ? plan.tests : ['No linked test files found. Check manually.'],
        ) +
        group(
          'Why these files may be affected',
          plan.affected.length
            ? plan.affected.map((c) => c.join(' → '))
            : ['No other local dependents found.'],
        )
      : '<p>Select a project file to begin.</p>');
}
$('#review').onclick = () => {
  $('#lookup').value = '';
  if (!$('#paths').value.trim()) $('#paths').value = selected;
  renderPlan();
  $('#plan').showModal();
};
$('#picks').onchange = ({ target }) => {
  const plan = currentPlan();
  const paths = new Set([...plan.changed, ...plan.missing]);
  if (target.checked) paths.add(target.value);
  else paths.delete(target.value);
  $('#paths').value = [...paths].join('\n');
  renderPlan();
  [...$('#picks').querySelectorAll('input')]
    .find((input) => input.value === target.value)
    ?.focus({ preventScroll: true });
};
$('#paths').oninput = $('#lookup').oninput = renderPlan;
$('#dismiss').onclick = () => $('#plan').close();
$('#downloadPlan').onclick = () =>
  download('devscope-review.md', markdownPlan(currentPlan()), 'text/markdown');
if (location.hash === '#review') $('#review').click();

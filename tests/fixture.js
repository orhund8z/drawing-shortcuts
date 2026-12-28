// A minimal stand-in for Google's drawing dialog: same ids, class names and nesting.
const frameHtml = `<!doctype html><html lang="LANG"><style>
body{margin:0;font:12px Arial}.goog-toolbar{height:50px;display:flex;gap:4px}.goog-toolbar div{width:30px;height:30px}
.docs-horizontal-ruler{height:20px}#canvas{position:absolute;top:74px;left:0;right:0;bottom:0;background:#fafafa}
.goog-menu,.pal{position:absolute;top:40px;left:200px;background:#fff;z-index:5}.goog-menuitem{width:80px;height:20px}
.goog-palette-cell,.docs-material-colorpalette-cell{width:12px;height:6px}.shape{position:absolute;border:1px solid}
.docs-texteventtarget-iframe{position:absolute;width:1px;height:1px;border:0}[hidden]{display:none!important}</style>
<div class="goog-toolbar"><div id="selectButton">S</div><div id="shapeButton">Sh</div><div id="lineMenuButton">L</div>
<div id="textboxButton">T</div><div id="fillColorMenuButton" hidden>F</div><div id="lineColorMenuButton" hidden>C</div>
<div id="lineStartMenuButton" hidden></div><div id="lineEndMenuButton" hidden></div></div>
<div class="docs-horizontal-ruler"><div class="docs-ruler-face" style="height:9px">r</div><div class="docs-ruler-indent-start" style="width:5px;height:5px" hidden></div></div>
<div id="canvas"></div><iframe class="docs-texteventtarget-iframe" srcdoc="<body contenteditable=true></body>"></iframe>
<script>
const $ = (id) => document.getElementById(id);
const labels = LABELS;
let tool = 'select', selected = null, editing = false, from = null, menu = null;
const ends = { start: 'docs-icon-line-start-20', end: 'docs-icon-line-end-20' }; // remembered, like Google does
window.ends = ends;
const isLine = (k) => ['line', 'arrow', 'elbow-connector'].includes(k);
const sync = () => {
  for (const [id, k] of [['lineStartMenuButton', 'start'], ['lineEndMenuButton', 'end']]) {
    $(id).hidden = !selected || !isLine(selected.dataset.kind);
    $(id).innerHTML = '<div class="' + (selected?.dataset[k] || ends[k]) + '">e</div>';
  }
  $('selectButton').classList.toggle('goog-toolbar-button-checked', tool === 'select');
  $('fillColorMenuButton').hidden = $('lineColorMenuButton').hidden = !selected;
  document.querySelector('.docs-ruler-indent-start').hidden = !editing;
};
const select = (s) => { selected = s; editing = false; sync(); };
const close = () => { menu?.remove(); menu = null; };
const open = (cls, items) => { close(); menu = document.createElement('div'); menu.className = cls; menu.append(...items); document.body.append(menu); };
const div = (cls, fn) => { const d = document.createElement('div'); d.className = cls; d.onclick = fn; return d; };
document.addEventListener('mousedown', (e) => { if (menu && !menu.contains(e.target)) close(); });
$('selectButton').onclick = () => { tool = 'select'; sync(); };
$('textboxButton').onclick = () => { tool = 'Text box'; sync(); };
$('shapeButton').onclick = () => open('goog-menu', [0, 1, 2, 3].map((i) => div('goog-menuitem', () => i === 0 && open('pal',
  Array.from({ length: 80 }, (_, n) => { const c = div('goog-palette-cell', () => { close(); tool = labels[n] || 'shape' + n; sync(); });
    c.setAttribute('aria-label', labels[n] || 'shape' + n); return c; })))));
$('lineMenuButton').onclick = () => open('goog-menu', ['line', 'arrow', 'elbow-connector', 'scribble'].map((n) => {
  const i = div('goog-menuitem', () => { close(); tool = n; sync(); }); i.innerHTML = '<div class="sketchy-icon-' + n + '">' + n + '</div>'; return i; }));
for (const [id, k] of [['lineStartMenuButton', 'start'], ['lineEndMenuButton', 'end']]) {
  $(id).onclick = () => open('goog-menu', ['', 'arrow-notch-', 'arrow-filled-'].map((n) => {
    const icon = 'docs-icon-line-' + k + '-' + n + '20';
    const i = div('goog-menuitem', () => { close(); ends[k] = selected.dataset[k] = icon; sync(); });
    i.innerHTML = '<div class="' + icon + '">e</div>'; return i; }));
}
$('fillColorMenuButton').onclick = () => { if (menu) return close(); open('pal', ['rgb(207, 226, 243)', 'rgb(217, 210, 233)', 'rgb(243, 243, 243)'].map((c) => {
  const d = div('docs-material-colorpalette-cell', () => { selected.style.backgroundColor = c; close(); }); d.style.backgroundColor = c; return d; })); };
$('canvas').onmousedown = (e) => { if (e.button === 0) from = [e.clientX, e.clientY]; };
$('canvas').onmouseup = (e) => {
  if (e.button !== 0 || !from) return;
  const hit = e.target.closest('.shape');
  if (tool !== 'select' && !window.brokenDrag) {
    const s = div('shape'); s.dataset.kind = tool; if (isLine(tool)) Object.assign(s.dataset, ends);
    s.style.cssText = 'left:' + from[0] + 'px;top:' + (from[1] - 74) + 'px;width:' + (e.clientX - from[0]) + 'px;height:' + (e.clientY - from[1]) + 'px';
    $('canvas').append(s); select(s);
  } else select(hit);
  // Like Google: a line tool stays active after a drag, and a plain click draws a default-size line.
  const dragged = Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 3;
  if (!(isLine(tool) && dragged)) tool = 'select';
  from = null; sync();
};
document.querySelector('.docs-texteventtarget-iframe').onload = (ev) => {
  const d = ev.target.contentDocument;
  d.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (editing) { editing = false; sync(); } else select(null); }
    if (e.key === 'Enter' && selected) { editing = true; sync(); }
    if (e.key === 'Delete' && selected && !editing) { selected.remove(); select(null); }
  });
  d.addEventListener('keypress', (e) => { if (editing) selected.textContent += e.key; });
};
sync();
</script></html>`;

const pageHtml = `<!doctype html><html lang="LANG"><style>body{margin:0;font:14px Arial}
[role=dialog]{position:fixed;inset:20px}[role=dialog] button{display:none} /* Google does this too */h2{margin:0;position:absolute;left:30px;top:30px}
.right{position:absolute;right:30px;top:35px}.right span{margin-left:20px}
#drawing{position:absolute;left:10px;top:100px;width:calc(100% - 20px);height:calc(100% - 110px);border:0}</style>
<div role="dialog"><div><h2><span>Drawing</span></h2><div class="right"><span id="saved"></span><span>Save and close</span></div></div>
<iframe id="drawing" src="/document/frame"></iframe></div></html>`;

const LABELS = { 0: 'Rectangle', 1: 'Rounded Rectangle', 19: 'Hexagon', 56: 'Flowchart: Terminator' };

exports.openDrawing = async (page, { lang = 'en', labels = LABELS } = {}) => {
  const fill = (html) => html.replaceAll('LANG', lang).replace('LABELS', JSON.stringify(labels));
  await page.route('https://docs.google.com/**', (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: fill(route.request().url().endsWith('/frame') ? frameHtml : pageHtml),
  }));
  await page.goto('https://docs.google.com/document/test');
  const frame = page.frame({ url: /frame$/ });
  await frame.waitForSelector('#shapeButton');
  await page.addScriptTag({ path: require('path').join(__dirname, '..', 'content.js') });
  await page.waitForSelector('[aria-label="Drawing shortcuts"]');
  await page.waitForTimeout(350); // listeners reach nested frames on the next tick
  await frame.locator('#canvas').click({ position: { x: 5, y: 380 } });
  const box = await page.locator('#drawing').boundingBox();
  return {
    frame,
    shapes: () => frame.locator('.shape').evaluateAll((all) => all.map((s) => ({
      kind: s.dataset.kind, start: s.dataset.start, end: s.dataset.end, text: s.textContent, fill: s.style.backgroundColor,
    }))),
    at: (x, y) => [box.x + x, box.y + y],
    drag: async (x, y) => {
      await page.mouse.move(box.x + x, box.y + y);
      await page.mouse.down();
      await page.mouse.move(box.x + x + 80, box.y + y + 50);
      await page.mouse.up();
    },
  };
};

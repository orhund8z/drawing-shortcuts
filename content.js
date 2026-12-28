(() => {
  // Only one copy may run per page: a newly loaded copy tells older ones to stop.
  const TAKEOVER = 'drawing-shortcuts-takeover';
  document.dispatchEvent(new CustomEvent(TAKEOVER));
  const life = new AbortController();

  // EDIT HERE. One entry per tool, in toolbar order.
  //   button: id of a Google toolbar button
  //   line:   line | arrow | elbow-connector | curved-connector | curve | polygon | scribble
  //   end:    line end to apply after drawing: arrow | plain
  //   shape:  [label, position in the Shapes menu] (position is used if the UI is not English)
  //   icon:   SVG path on a 24x24 grid
  const TOOLS = [
    { key: 'v', name: 'Select', button: 'selectButton', icon: 'M5 4l6 15 2.5-6.5L20 10z' },
    { key: 'r', name: 'Rectangle', shape: ['Rectangle', 0], icon: 'M5 5h14v14H5z' },
    { key: 'd', name: 'Diamond', shape: ['Diamond', 17], icon: 'M12 3l9 9-9 9-9-9z' },
    { key: 'o', name: 'Oval', shape: ['Oval', 12], icon: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z' },
    { key: 'a', name: 'Arrow', line: 'arrow', end: 'arrow', icon: 'M4 12h16M15 7l5 5-5 5' },
    { key: 'c', name: 'Connector', line: 'elbow-connector', end: 'arrow', icon: 'M4 6h8v12h8M16 14l4 4-4 4' },
    { key: 'l', name: 'Line', line: 'line', end: 'plain', icon: 'M4 12h16' },
    { key: 'p', name: 'Scribble', line: 'scribble', icon: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4' },
    { key: 't', name: 'Text box', button: 'textboxButton', icon: 'M5 7V5h14v2M12 5v14M9 19h6' },
    { key: 'n', name: 'Note', shape: ['Folded Corner', 40], icon: 'M5 5h14v9l-5 5H5zM14 19v-5h5M8 9h8M8 12h5' },
    { key: 'e', name: 'Eraser', eraser: true, icon: 'M4 15L14 5l6 6-9 9H8zM9 10l6 6M11 20h9' },
  ];

  // Extended mode (toggle with X): press the number, click the canvas once.
  //   shape: same as above    fill: a colour from Google's palette    icon: SVG path
  const COMPONENTS = [
    { key: '1', name: 'User', shape: ['Flowchart: Terminator', 56], fill: 'rgb(243, 243, 243)', icon: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM4 20c0-4 4-6 8-6s8 2 8 6z' },
    { key: '2', name: 'DNS', shape: ['Hexagon', 19], fill: 'rgb(217, 210, 233)', icon: 'M7 5h10l4 7-4 7H7l-4-7z' },
    { key: '3', name: 'CDN', shape: ['Cloud', 46], fill: 'rgb(208, 224, 227)', icon: 'M7 18a4 4 0 0 1 0-8a5 5 0 0 1 9.5-1.5A4.5 4.5 0 0 1 17 18z' },
    { key: '4', name: 'Load Balancer', short: 'LB', shape: ['Trapezoid', 16], fill: 'rgb(252, 229, 205)', icon: 'M7 6h10l4 12H3z' },
    { key: '5', name: 'API Gateway', short: 'Gateway', shape: ['Flowchart: Predefined Process', 52], fill: 'rgb(252, 229, 205)', icon: 'M3 6h18v12H3zM7 6v12M17 6v12' },
    { key: '6', name: 'Service', shape: ['Rounded Rectangle', 1], fill: 'rgb(207, 226, 243)', icon: 'M6 6h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z' },
    { key: '7', name: 'Cache', shape: ['Can', 34], fill: 'rgb(244, 204, 204)', icon: 'M4 7c0-4 16-4 16 0v10c0 4-16 4-16 0zM4 7c0 4 16 4 16 0' },
    { key: '8', name: 'Database', shape: ['Can', 34], fill: 'rgb(207, 226, 243)', icon: 'M4 7c0-4 16-4 16 0v10c0 4-16 4-16 0zM4 7c0 4 16 4 16 0' },
    { key: '9', name: 'Queue', shape: ['Flowchart: Direct Access Storage', 74], fill: 'rgb(255, 242, 204)', icon: 'M6 6h12c4 0 4 12 0 12H6c-4 0-4-12 0-12zM18 6c-4 0-4 12 0 12' },
    { key: '0', name: 'Object Storage', short: 'Storage', shape: ['Cube', 35], fill: 'rgb(217, 234, 211)', icon: 'M3 8l4-4h14v12l-4 4H3zM3 8h14v12M17 8l4-4' },
  ].map((c) => ({ ...c, component: true }));
  const COMPONENT_SIZE = [176, 94]; // pixels at 100% zoom
  const MODE = { key: 'x', name: 'System design components', mode: true, icon: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 14v6M14 17h6' };

  const HELP = { key: '?', name: 'Help and settings', help: true, icon: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17.5v.1' };

  const visible = (el) => !!el && el.getBoundingClientRect().width > 0;
  const all = (doc, sel) => [...doc.querySelectorAll(sel)].filter(visible);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const childFrames = (doc) => [...doc.querySelectorAll('iframe')].filter((f) => {
    try { return !!f.contentDocument; } catch { return false; }
  });
  const findDrawing = () => {
    for (const frame of [null, ...childFrames(document)]) {
      const doc = frame ? frame.contentDocument : document;
      if (visible(doc.getElementById('shapeButton'))) return { doc, frame };
    }
    return null;
  };

  // ---- Panel state -------------------------------------------------------
  const hasSelection = (doc) => visible(doc.getElementById('lineColorMenuButton'));
  // The ruler shows indent markers only while the caret is inside text. If the
  // ruler is hidden we cannot tell, so any selection counts as editing (safe side).
  const isEditing = (doc) => all(doc, '.docs-ruler-indent-start').length > 0
    || (hasSelection(doc) && !all(doc, '[class*="docs-ruler-face"]').length);

  // ---- Actions -----------------------------------------------------------
  const click = (el) => {
    const r = el.getBoundingClientRect();
    const view = el.ownerDocument.defaultView;
    for (const type of ['mouseover', 'mousemove', 'mousedown', 'mouseup', 'click']) {
      el.dispatchEvent(new view.MouseEvent(type, {
        bubbles: true, cancelable: true, view, button: 0,
        clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
      }));
    }
  };
  const waitFor = async (fn, what) => {
    for (let i = 0; i < 75; i++) {
      const found = fn();
      if (found) return found;
      await sleep(20);
    }
    throw new Error(`${what} not found; Google may have changed the panel`);
  };
  const typingTarget = (doc) => {
    const inner = doc.querySelector('.docs-texteventtarget-iframe').contentDocument;
    return { target: inner.querySelector('[contenteditable="true"]') || inner.body, view: inner.defaultView };
  };
  const pressKey = (doc, key, keyCode) => {
    const { target, view } = typingTarget(doc);
    for (const type of ['keydown', 'keyup']) {
      target.dispatchEvent(new view.KeyboardEvent(type, {
        key, code: key, keyCode, which: keyCode, bubbles: true, cancelable: true,
      }));
    }
  };
  const deleteSelection = async (doc) => {
    if (isEditing(doc)) {
      pressKey(doc, 'Escape', 27);
      await waitFor(() => !isEditing(doc), 'shape selection');
    }
    if (hasSelection(doc)) pressKey(doc, 'Delete', 46);
  };

  const clearSelection = async (doc) => {
    if (isEditing(doc)) {
      pressKey(doc, 'Escape', 27);
      await waitFor(() => !isEditing(doc), 'shape selection');
    }
    if (hasSelection(doc)) {
      pressKey(doc, 'Escape', 27);
      await waitFor(() => !hasSelection(doc), 'empty selection');
    }
  };
  const closeMenus = (doc) => { // Google closes menus and palettes on a press outside them
    const view = doc.defaultView;
    doc.body.dispatchEvent(new view.MouseEvent('mousedown', { bubbles: true, cancelable: true, view, button: 0 }));
  };

  const pickShape = async (doc, [label, index]) => {
    const english = /^en\b/i.test(doc.documentElement.lang || document.documentElement.lang);
    const shapesItem = () => {
      const menu = all(doc, '.goog-menu').find((m) => all(m, '.goog-menuitem').length === 4);
      return menu && all(menu, '.goog-menuitem')[0]; // "Shapes" is the first entry
    };
    if (!shapesItem()) click(doc.getElementById('shapeButton'));
    click(await waitFor(shapesItem, 'Shapes menu'));
    click(await waitFor(() => {
      const cells = all(doc, '.goog-palette-cell');
      return cells.find((c) => c.getAttribute('aria-label') === label) || (!english && cells[index]);
    }, label));
  };

  // Google reuses the ends of the last line it styled, so set both explicitly.
  const LINE_ENDS = { arrow: 'docs-icon-line-end-arrow-filled-20', plain: 'docs-icon-line-end-20' };
  const setLineEnd = async (doc, buttonId, icon) => {
    const button = doc.getElementById(buttonId);
    if (button.querySelector(`.${icon}`)) return; // the button shows the current style
    click(button);
    const item = await waitFor(() => all(doc, `.goog-menuitem .${icon}`)[0], 'line end style');
    click(item.closest('.goog-menuitem'));
  };
  const styleNewLine = async (doc, end) => {
    const drawn = () => visible(doc.getElementById('lineEndMenuButton'));
    for (let i = 0; i < 25 && !drawn(); i++) await sleep(20);
    if (!drawn()) return;
    try {
      await setLineEnd(doc, 'lineStartMenuButton', 'docs-icon-line-start-20');
      await setLineEnd(doc, 'lineEndMenuButton', LINE_ENDS[end]);
    } finally {
      // Google keeps the line tool active after a drag, so the next click would draw another line.
      click(doc.getElementById('selectButton'));
    }
  };

  const componentSize = (doc) => {
    const canvas = all(doc, 'svg[viewBox]').find((v) => v.getBoundingClientRect().width > 300);
    // The page group inside the canvas is scaled by the zoom level.
    const page = canvas?.querySelector('g[transform*="scale"]');
    const zoom = page ? page.getScreenCTM().a / canvas.getScreenCTM().a : 1;
    return COMPONENT_SIZE.map((n) => n * (zoom > 0.1 && zoom < 10 ? zoom : 1));
  };
  const setFill = async (doc, colour) => {
    const button = doc.getElementById('fillColorMenuButton');
    if (!visible(button)) return;
    click(button);
    const swatch = await waitFor(() => {
      const cells = all(doc, '.docs-material-colorpalette-cell');
      return cells.length && { cell: cells.find((c) => [c, ...c.querySelectorAll('*')]
        .some((n) => n.style.backgroundColor === colour)) };
    }, 'colour palette');
    click(swatch.cell || button); // unknown colour: just close the palette
  };
  const typeText = (doc, text) => {
    const { target, view } = typingTarget(doc);
    for (const ch of text) {
      const code = ch.charCodeAt(0);
      target.dispatchEvent(new view.KeyboardEvent('keypress', {
        key: ch, keyCode: code, which: code, charCode: code, bubbles: true, cancelable: true,
      }));
    }
  };
  const dropComponent = async (doc, component, x, y) => {
    const view = doc.defaultView;
    const [w, h] = componentSize(doc);
    await clearSelection(doc); // otherwise an old selection could pass for the new shape
    await pickShape(doc, component.shape);
    await sleep(20);
    const canvas = doc.elementFromPoint(x, y);
    const mouse = (type, dx, dy, buttons) => canvas.dispatchEvent(new view.MouseEvent(type, {
      bubbles: true, cancelable: true, view, button: 0, buttons, detail: 1, clientX: x + dx, clientY: y + dy,
    }));
    mouse('mousemove', -w / 2, -h / 2, 0);
    mouse('mousedown', -w / 2, -h / 2, 1);
    mouse('mousemove', 0, 0, 1);
    mouse('mousemove', w / 2, h / 2, 1);
    mouse('mouseup', w / 2, h / 2, 0);
    await sleep(30);
    await waitFor(() => hasSelection(doc), 'new shape');
    await setFill(doc, component.fill);
    pressKey(doc, 'Enter', 13);
    await waitFor(() => isEditing(doc), 'text cursor');
    typeText(doc, component.label || component.name);
    await sleep(40);
    pressKey(doc, 'Escape', 27);
  };

  let erasing = false;
  let armed = null;
  let busy = false;
  let pending = null; // component waiting for a click on the canvas
  let queue = []; // { tool, at } entries added while a component was being drawn
  let sticky = false; // keep placing the same component until Escape
  let helpOpen = false;
  const load = (name) => { try { return localStorage.getItem(`drawing-shortcuts-${name}`); } catch { return null; } };
  const store = (name, on) => { try { localStorage.setItem(`drawing-shortcuts-${name}`, on ? '1' : '0'); } catch { /* not saved */ } };
  let extended = load('extended') === '1';
  let enabled = load('enabled') !== '0';

  const run = async (doc, tool) => {
    sticky = !!tool.component && pending === tool && !sticky; // same key twice: keep placing
    erasing = false;
    armed = null;
    pending = null;
    if (tool.component) { pending = tool; return; }
    if (tool.eraser) {
      if (hasSelection(doc)) return deleteSelection(doc);
      click(doc.getElementById('selectButton'));
      erasing = true;
      return;
    }
    if (tool.button) {
      click(doc.getElementById(tool.button));
    } else if (tool.line) {
      if (tool.end) await clearSelection(doc); // so that the next selected line is the new one
      const find = () => all(doc, `.goog-menuitem .sketchy-icon-${tool.line}`)[0];
      if (!find()) click(doc.getElementById('lineMenuButton'));
      click((await waitFor(find, tool.name)).closest('.goog-menuitem'));
    } else {
      await pickShape(doc, tool.shape);
    }
    armed = tool.key;
  };
  const work = (doc, job) => {
    busy = true;
    job()
      .catch((err) => {
        console.warn('[Drawing Shortcuts]', err.message);
        closeMenus(doc); // an open menu would block every shortcut
        notify(err.message);
      })
      .finally(() => {
        busy = false;
        const next = queue.shift();
        if (!next || !visible(doc.getElementById('shapeButton'))) { queue = []; refresh(); return; }
        if (next.at) work(doc, () => dropComponent(doc, next.tool, ...next.at));
        else start(doc, next.tool);
      });
  };
  // Clicks that arrive while busy belong to the last queued component.
  const enqueue = (tool) => {
    if (queue.length && !queue[queue.length - 1].at) queue.pop();
    queue.push({ tool, at: null });
  };
  const start = (doc, tool) => {
    if (tool.help) {
      helpOpen = !helpOpen;
      refresh();
    } else if (tool.mode) {
      extended = !extended;
      if (!extended) { pending = null; sticky = false; }
      store('extended', extended);
      refresh();
    } else if (busy) {
      enqueue(tool);
    } else {
      work(doc, () => run(doc, tool));
    }
  };

  // ---- Keyboard and mouse ------------------------------------------------
  let typingUntil = 0; // covers the moment before the ruler reflects text editing

  const toolFor = (e) => {
    // On layouts such as AZERTY the digit row needs Shift, so use the physical key.
    const digit = !e.shiftKey && /^Digit(\d)$/.exec(e.code || '');
    const key = digit ? digit[1] : e.key.toLowerCase();
    return [...TOOLS, MODE, ...(extended ? COMPONENTS : [])].find((t) => t.key === key);
  };

  const onKey = (e) => {
    if (!e.isTrusted) return;
    const panel = findDrawing();
    if (!panel) return;
    const { doc } = panel;
    if (!enabled && !busy) return;
    if (busy) { // never mix real keystrokes into a label being typed
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') { queue = []; pending = null; sticky = false; }
      else if (!e.repeat && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const next = toolFor(e);
        if (next) start(doc, next);
      }
      return;
    }
    if (e.key === 'Escape') { typingUntil = 0; erasing = false; pending = null; sticky = false; helpOpen = false; refresh(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) return;
    const tool = toolFor(e);
    if (all(doc, '.goog-menu').length) return;

    const now = Date.now();
    const selected = hasSelection(doc);
    if (isEditing(doc)) return;
    if (now < typingUntil) { typingUntil = now + 1000; return; }

    // With a shape selected, a capital letter starts typing into it ("Redis", "DNS").
    const capital = e.key.length === 1 && e.key !== e.key.toLowerCase();
    if (e.key === '?' && !selected) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) start(doc, HELP);
      return;
    }
    if (!tool || e.shiftKey || (selected && capital)) {
      if (selected && (e.key.length === 1 || e.key === 'Enter')) typingUntil = now + 1000;
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) start(doc, tool);
  };

  const canvasOf = (e) => { // the drawing document, if this is a real event on its canvas
    if (!e.isTrusted) return null;
    const doc = findDrawing()?.doc;
    if (!doc || e.target.ownerDocument !== doc) return null;
    return e.target.closest('[data-drawing-shortcuts], [class*="goog-toolbar"], .goog-menu, [class*="docs-ruler"]') ? null : doc;
  };
  const onMouseUp = async (e) => {
    if (e.button !== 0 || busy) return;
    const line = TOOLS.find((t) => t.key === armed && t.end);
    if (!erasing && !line) return;
    const doc = canvasOf(e);
    if (!doc) return;
    if (line) { // start after Google has handled this event
      setTimeout(() => { if (!busy) work(doc, () => styleNewLine(doc, line.end)); }, 0);
      return;
    }
    await sleep(120); // let Google select whatever was clicked
    if (erasing && hasSelection(doc)) deleteSelection(doc).catch(() => {});
  };
  // Picking one of Google's own tools replaces ours.
  const NATIVE_TOOLS = ['select', 'shape', 'line', 'lineMenu', 'arrow', 'bentConnector', 'curvedConnector', 'curve',
    'polygon', 'scribble', 'textbox', 'image'].map((id) => `#${id}Button`).join(',');
  const onNativeTool = (e) => {
    if (!e.isTrusted || busy || !e.target.closest?.(NATIVE_TOOLS)) return;
    erasing = false;
    armed = null;
    pending = null;
    sticky = false;
    refresh();
  };
  // While a component is pending or being drawn, the whole click belongs to us.
  let owned = false;
  const onPlace = (e) => {
    if (!e.isTrusted || e.button !== 0 || e.target.closest?.('[data-drawing-shortcuts]')) return;
    const doc = findDrawing()?.doc;
    if (!doc || e.target.ownerDocument !== doc) return;
    const onCanvas = !!canvasOf(e);
    if (e.type === 'pointerdown') owned = busy || (!!pending && onCanvas);
    if (!owned && !busy) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    owned = false;
    if (!onCanvas) return;
    const at = [e.clientX, e.clientY];
    if (busy) {
      const last = queue[queue.length - 1];
      if (last?.tool.component && !last.at) last.at = at;
      else if (sticky && pending) queue.push({ tool: pending, at });
      return;
    }
    if (!pending) return;
    const component = pending;
    if (!sticky) pending = null;
    ghost.remove();
    work(doc, () => dropComponent(doc, component, ...at));
  };
  const ghost = document.createElement('div');
  ghost.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;box-sizing:border-box;display:flex;'
    + 'align-items:center;justify-content:center;border:1.5px dashed #6965db;border-radius:6px;opacity:.75;'
    + 'font:12px Arial,sans-serif;color:#1f1f1f';
  const onMove = (e) => {
    const doc = pending && !busy && canvasOf(e);
    if (!doc) { ghost.remove(); return; }
    const [w, h] = componentSize(doc);
    ghost.textContent = pending.label || pending.name;
    ghost.style.background = pending.fill;
    ghost.style.width = `${w}px`;
    ghost.style.height = `${h}px`;
    ghost.style.left = `${e.clientX - w / 2}px`;
    ghost.style.top = `${e.clientY - h / 2}px`;
    if (ghost.ownerDocument !== doc || !ghost.isConnected) doc.body.append(ghost);
  };

  // ---- On-screen toolbar -------------------------------------------------
  const SVG = 'http://www.w3.org/2000/svg';
  const buttons = new Map();
  const makeBar = (label) => {
    const el = document.createElement('div');
    el.dataset.drawingShortcuts = '';
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', label);
    el.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;display:flex;gap:1px;padding:4px;'
      + 'background:#fff;border:1px solid #dadce0;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.15);'
      + 'font:10px/1 Arial,sans-serif;user-select:none';
    return el;
  };
  const bar = makeBar('Drawing shortcuts');
  const extendedBar = makeBar('System design components');
  const addButton = (parent, tool) => {
    const width = tool.component ? 58 : 30;
    const b = document.createElement('div');
    b.setAttribute('role', 'button');
    b.title = `${tool.name} (${tool.key.toUpperCase()})`;
    b.setAttribute('aria-label', b.title);
    b.style.cssText = `position:relative;width:${width}px;height:${tool.component ? 42 : 34}px;`
      + 'border-radius:8px;cursor:pointer;color:#1f1f1f';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.style.cssText = `position:absolute;left:${(width - 20) / 2 - (tool.component ? 0 : 2)}px;top:${tool.component ? 4 : 6}px;`
      + `width:20px;height:20px;fill:${tool.fill || 'none'};`
      + 'stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;pointer-events:none';
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', tool.icon);
    svg.append(path);
    const key = document.createElement('span');
    key.textContent = tool.help ? '' : tool.key.toUpperCase(); // the help icon already is a "?"
    key.style.cssText = `position:absolute;right:${tool.component ? 5 : 2}px;${tool.component ? 'top:4px' : 'bottom:3px'};`
      + 'color:#5f6368;pointer-events:none';
    b.append(svg, key);
    if (tool.component) {
      const text = document.createElement('span');
      text.textContent = tool.short || tool.name;
      text.style.cssText = 'position:absolute;left:0;right:0;bottom:4px;text-align:center;pointer-events:none';
      b.append(text);
    }
    // Keep keyboard focus in the drawing, and hide the click from Google's dialog.
    for (const type of ['pointerdown', 'mousedown', 'mouseup']) {
      b.addEventListener(type, (e) => { e.preventDefault(); e.stopPropagation(); });
    }
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const doc = findDrawing()?.doc;
      if (doc) start(doc, tool);
    });
    buttons.set(tool.key, b);
    parent.append(b);
  };
  [...TOOLS, MODE, HELP].forEach((t) => addButton(bar, t));
  COMPONENTS.forEach((t) => addButton(extendedBar, t));

  const help = document.createElement('div');
  help.dataset.drawingShortcuts = '';
  help.setAttribute('role', 'region');
  help.setAttribute('aria-label', 'Drawing Shortcuts help');
  help.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;width:440px;max-width:calc(100vw - 16px);'
    + 'padding:20px 24px;box-sizing:border-box;background:#fff;color:#1f1f1f;border:1px solid #dadce0;border-radius:14px;'
    + 'box-shadow:0 8px 28px rgba(0,0,0,.18);font:14px/1.45 "Google Sans",Roboto,Arial,sans-serif;user-select:none';
  const node = (tag, css, ...children) => {
    const el = document.createElement(tag);
    el.style.cssText = css;
    el.append(...children);
    return el;
  };
  const keycap = (key) => node('kbd', 'display:inline-block;box-sizing:border-box;min-width:26px;padding:3px 7px;text-align:center;'
    + 'background:#f1f0ff;color:#4b47b8;border:1px solid #d5d3f7;border-bottom-width:2px;border-radius:6px;'
    + 'font:600 12px/16px Roboto,Arial,sans-serif', key);
  const heading = (text) => node('div', 'margin:16px 0 8px;color:#5f6368;font-size:12px;font-weight:600', text);
  const row = (key, ...text) => node('div', 'display:grid;grid-template-columns:44px 1fr;align-items:center;min-height:30px',
    node('span', '', keycap(key)), node('span', '', ...text));
  const helpTools = node('div', 'display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;column-gap:20px;'
    + `grid-template-rows:repeat(${Math.ceil(TOOLS.length / 2)},auto)`, ...TOOLS.map((t) => row(t.key.toUpperCase(), t.name)));
  const helpBody = node('div', '',
    node('div', 'font-size:18px;font-weight:600', 'Drawing Shortcuts'),
    heading('Tools'), helpTools,
    heading('System design components'),
    row('X', 'Show or hide the components'),
    row('1-0', 'Pick one, then click the canvas'),
    row('Esc', 'Cancel the current tool'),
    node('div', 'margin:14px 0 16px;padding:10px 12px;background:#f8f9fa;border-radius:8px;color:#444746;font-size:13px',
      'Press a number twice to place several of the same component. '
      + 'To type into a selected shape, start with a capital letter.'));
  const power = document.createElement('button');
  power.type = 'button';
  // Google hides every <button> in its dialog, so display must be set here.
  power.style.cssText = 'display:inline-block;padding:8px 14px;border:1px solid #c4c7c5;border-radius:8px;background:#fff;color:#4b47b8;'
    + 'font:600 13px Roboto,Arial,sans-serif;cursor:pointer';
  for (const type of ['pointerdown', 'mousedown', 'mouseup']) {
    help.addEventListener(type, (e) => { e.preventDefault(); e.stopPropagation(); });
  }
  power.textContent = 'Turn shortcuts off';
  const setEnabled = (on) => {
    enabled = on;
    store('enabled', on);
    erasing = false;
    pending = null;
    sticky = false;
    helpOpen = false;
    toast.remove();
    refresh();
  };
  power.addEventListener('click', (e) => { e.stopPropagation(); setEnabled(false); });

  // Shown instead of the bar while the shortcuts are off.
  const offSwitch = node('div', 'position:fixed;left:0;top:0;z-index:2147483647;display:flex;align-items:center;gap:8px;'
    + 'padding:6px 10px;border-radius:8px;color:#5f6368;font:13px/20px "Google Sans",Roboto,Arial,sans-serif;'
    + 'white-space:nowrap;cursor:pointer;user-select:none',
  'Drawing Shortcuts',
  node('span', 'display:inline-block;box-sizing:border-box;width:30px;height:18px;padding:3px;border-radius:9px;background:#bdc1c6',
    node('span', 'display:block;width:12px;height:12px;border-radius:50%;background:#fff')));
  offSwitch.dataset.drawingShortcuts = '';
  offSwitch.title = 'Turn shortcuts on';
  offSwitch.setAttribute('role', 'switch');
  offSwitch.setAttribute('aria-checked', 'false');
  for (const type of ['pointerdown', 'mousedown', 'mouseup']) {
    offSwitch.addEventListener(type, (e) => { e.preventDefault(); e.stopPropagation(); });
  }
  offSwitch.addEventListener('mouseenter', () => { offSwitch.style.background = '#f1f3f4'; });
  offSwitch.addEventListener('mouseleave', () => { offSwitch.style.background = 'transparent'; });
  offSwitch.addEventListener('click', (e) => { e.stopPropagation(); setEnabled(true); });
  const version = globalThis.chrome?.runtime?.getManifest?.().version;
  const report = node('a', 'color:#4b47b8;text-decoration:none', 'Report a problem');
  report.href = 'https://github.com/orhund8z/drawing-shortcuts/issues';
  report.target = '_blank';
  report.rel = 'noopener noreferrer';
  const about = node('div', 'margin-top:14px;color:#5f6368;font-size:12px',
    `${version ? `v${version} · ` : ''}Made by Orhun Dalabasmaz · `, report);
  help.append(helpBody, power, about);

  const toast = document.createElement('div');
  toast.dataset.drawingShortcuts = '';
  toast.setAttribute('role', 'status');
  toast.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;max-width:420px;padding:8px 12px;'
    + 'background:#1f1f1f;color:#fff;border-radius:8px;font:12px/1.4 Arial,sans-serif;pointer-events:none';
  let toastTimer = 0;
  const notify = (message) => {
    toast.textContent = `Drawing Shortcuts: ${message}.`;
    if (bar.parentNode) bar.parentNode.append(toast);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), 5000);
    refresh();
  };

  // Relative correction, so transformed ancestors do not matter.
  const moveTo = (el, x, y) => {
    const r = el.getBoundingClientRect();
    if (Math.abs(x - r.left) > 1) el.style.left = `${parseFloat(el.style.left) + x - r.left}px`;
    if (Math.abs(y - r.top) > 1) el.style.top = `${parseFloat(el.style.top) + y - r.top}px`;
  };
  // Free horizontal space in the dialog header, measured on the text itself.
  const headerSpace = (host, bottom, left, right) => {
    const title = [...host.querySelectorAll('h2 span')].find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.width < 300 && r.bottom < bottom;
    });
    if (!title) return { start: left + 127, end: right };
    const start = title.getBoundingClientRect().right;
    let end = right;
    const walker = document.createTreeWalker(title.closest('h2').parentElement, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.trim() || node.parentElement.closest('[data-drawing-shortcuts]')) continue;
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width > 0 && r.bottom < bottom && r.left > start) end = Math.min(end, r.left);
    }
    return { start, end };
  };

  const AUTOSAVE_SPACE = 324; // room for "Auto-saved at ..." and "Save and close"
  const canvasTop = (doc) => { // below Google's toolbar and ruler
    const ruler = all(doc, '.docs-horizontal-ruler')[0];
    return ruler ? ruler.getBoundingClientRect().bottom : 74;
  };

  const place = ({ doc, frame }) => {
    const host = frame?.closest('dialog, [role="dialog"]') || document.body;
    const f = frame ? frame.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const left = Math.max(f.left, 0);
    const right = Math.min(f.right, innerWidth);
    const bottom = Math.min(f.bottom, innerHeight);
    if (!enabled) {
      [bar, extendedBar, help].forEach((el) => el.remove());
      if (offSwitch.parentNode !== host) host.append(offSwitch);
      const o = offSwitch.getBoundingClientRect();
      if (!frame) { moveTo(offSwitch, right - o.width - 24, bottom - o.height - 16); return; }
      // Next to "Auto-saved at ..." / "Save and close", or above the canvas if there is no room.
      const { start, end } = headerSpace(host, f.top, left, right);
      const x = end - o.width - 12;
      const barMiddle = f.top - 46; // same line as the bar and Google's header text
      if (x >= start + 8) moveTo(offSwitch, x, Math.max(barMiddle - o.height / 2, 4));
      else moveTo(offSwitch, right - o.width - 24, f.top + canvasTop(doc) + 8);
      return;
    }
    offSwitch.remove();
    if (bar.parentNode !== host) host.append(bar);
    if (!helpOpen) help.remove();
    else if (help.parentNode !== host) host.append(help);
    if (!extended) extendedBar.remove();
    else if (extendedBar.parentNode !== host) host.append(extendedBar);

    const size = bar.getBoundingClientRect();
    if (frame) { // always centred: in the dialog header, or above the canvas if the header is too narrow
      const { start, end } = headerSpace(host, f.top, left, right);
      const x = (left + right - size.width) / 2;
      // Reserve the autosave space up front, so the bar does not jump when the text appears.
      const fits = x >= start + 8 && x + size.width <= Math.min(end, right - AUTOSAVE_SPACE) - 8;
      moveTo(bar, x, fits ? Math.max(f.top - size.height - 24, 4) : f.top + canvasTop(doc) + 8);
    } else {
      moveTo(bar, (innerWidth - size.width) / 2, bottom - size.height - 16);
    }
    if (toast.isConnected) {
      const b = bar.getBoundingClientRect();
      const t = toast.getBoundingClientRect();
      moveTo(toast, (left + right - t.width) / 2, frame ? b.bottom + 8 : b.top - t.height - 8);
    }
    if (help.isConnected) {
      const b = bar.getBoundingClientRect();
      const h = help.getBoundingClientRect();
      const y = frame ? b.bottom + 8 : b.top - h.height - 8;
      moveTo(help, (left + right - h.width) / 2, Math.max(8, Math.min(y, innerHeight - h.height - 8)));
    }
    if (extended) {
      const e = extendedBar.getBoundingClientRect();
      const y = bottom - e.height - (frame ? 12 : size.height + 24);
      moveTo(extendedBar, Math.max(left + 4, (left + right - e.width) / 2), y);
    }
  };

  const refresh = () => {
    if (life.signal.aborted) return;
    const panel = findDrawing();
    if (!panel) {
      bar.remove();
      extendedBar.remove();
      ghost.remove();
      toast.remove();
      help.remove();
      offSwitch.remove();
      helpOpen = false;
      sticky = false;
      queue = [];
      erasing = false;
      armed = null;
      pending = null;
      return;
    }
    if (!pending) ghost.remove();
    place(panel);
    const checked = (id) => panel.doc.getElementById(id)?.classList.contains('goog-toolbar-button-checked');
    if (!busy && checked('selectButton')) armed = null;
    const active = pending ? pending.key : erasing ? 'e' : checked('selectButton') ? 'v' : checked('textboxButton') ? 't' : armed;
    for (const [key, b] of buttons) {
      const on = key === active || (key === MODE.key && extended) || (key === HELP.key && helpOpen);
      b.style.background = on ? '#e0dfff' : 'transparent';
      b.style.boxShadow = sticky && pending?.key === key ? 'inset 0 0 0 2px #6965db' : 'none';
      b.setAttribute('aria-pressed', String(on));
    }
  };

  // Keystrokes land in nested iframes that Google creates on demand.
  // Adding the same listener twice is a no-op, so re-attaching is safe.
  const listen = { capture: true, signal: life.signal };
  const attach = (doc) => {
    const view = doc.defaultView;
    if (view) {
      view.addEventListener('keydown', onKey, listen);
      view.addEventListener('mousedown', onNativeTool, listen);
      view.addEventListener('mouseup', onMouseUp, listen);
      view.addEventListener('mousemove', onMove, listen);
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
        view.addEventListener(type, onPlace, listen);
      }
    }
    childFrames(doc).forEach((f) => attach(f.contentDocument));
  };
  const tick = () => { attach(document); refresh(); };
  tick();
  const timer = setInterval(tick, 300);
  document.addEventListener(TAKEOVER, () => {
    clearInterval(timer);
    life.abort();
    clearTimeout(toastTimer);
    [bar, extendedBar, ghost, toast, help, offSwitch].forEach((el) => el.remove());
  }, { once: true });
})();

/* Game engine: screens, dialogue log, meters, and hooking story nodes to the maze. */

const $ = (id) => document.getElementById(id);
const S = { storyId: null, story: null, a: 0, b: 0, labels: ['risk', 'self discovery'], saved: null, mazeResult: null, maze: null, attempt: 0, busy: false };

/* ---------- screens ---------- */
function show(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
  if (name !== 'game') killMaze();
}

/* ---------- meters ---------- */
function setMeters(a, b, labels) {
  if (labels) { S.labels = labels; $('meterALabel').textContent = labels[0]; $('meterBLabel').textContent = labels[1]; }
  const clamp = (v) => Math.max(0, Math.min(100, v));
  const changedA = clamp(a) !== S.a, changedB = clamp(b) !== S.b;
  S.a = clamp(a); S.b = clamp(b);
  $('meterA').style.width = Math.max(4, S.a) + '%';
  $('meterB').style.width = Math.max(4, S.b) + '%';
  [['meterA', changedA], ['meterB', changedB]].forEach(([id, ch]) => {
    if (!ch) return;
    const bar = $(id).parentElement; bar.classList.remove('bump'); void bar.offsetWidth; bar.classList.add('bump');
  });
}
const delta = (d) => d && setMeters(S.a + (d.a || 0), S.b + (d.b || 0));

/* ---------- log ---------- */
const logEl = () => $('logInner');
function scrollLog() { const l = $('log'); requestAnimationFrame(() => (l.scrollTop = l.scrollHeight)); }
function addLine(line) {
  const L = typeof line === 'string' ? { t: line } : line;
  let el;
  if (L.kind === 'divider') {
    el = document.createElement('div'); el.className = 'divider'; el.textContent = `------- ${L.t} -------`;
  } else if (L.kind === 'sys') {
    el = document.createElement('div'); el.className = 'sys'; el.textContent = L.t;
  } else if (L.kind === 'facts') {
    el = document.createElement('ul'); el.className = 'facts'; el.innerHTML = L.t.map((x) => `<li>${x}</li>`).join('');
  } else {
    el = document.createElement('p'); el.className = 'narr' + (L.kind ? ' ' + L.kind : '');
    el.innerHTML = (L.spk ? `<span class="spk">${L.spk}</span>` : '') + (L.quote ? `<span class="q">${L.t}</span>` : L.t);
  }
  logEl().appendChild(el); scrollLog();
  return el;
}
function addLines(lines = [], i = 0, done) {
  if (i >= lines.length) return done && done();
  addLine(lines[i]);
  setTimeout(() => addLines(lines, i + 1, done), 420);
}
/* ---------- gothic pixel ornaments for the dialogue options ----------
   Bitmaps: X = line colour, o = panel colour (covers the border underneath), P = accent, . = clear.
   Halves are mirrored so everything stays perfectly symmetric. */
const ORN = (() => {
  const mirrorX = (rows, center) => rows.map((r, i) => r + (center ? center[i] : '') + [...r].reverse().join(''));
  const mirrorY = (rows) => rows.concat(rows.slice(0, -1).reverse());
  const crest = mirrorX([
    '......................', '.....................X', '......................', '....................XX',
    '...................Xoo', '..................XoXX', '..................XXoo', '....XXX...........XXoP',
    '...XoooX..........XXoo', '..XoXXXoX.........XoXX', '..XoX.XoX.........Xooo', '..XoXX.XoXXXXXXXXXXooo',
    '...XoooooooooooooooXXX', 'XXXXXXXXXXXXXXXXXXXXXX',
  ], 'XXXXoXoPoXooXX'.split(''));
  const side = mirrorY(['.......XXX', '.....XXooX', '...XXoooXX', '..XooXXXoX', '.XoXXoooXX', 'XooXoPPoXX']);
  const corner = ['XXXXX', 'X....', 'X.XX.', 'X.X..', 'X....'];
  const cls = { X: 'x', o: 'o', P: 'p' };
  function svg(rows, extra = '') {
    const h = rows.length, w = rows[0].length;
    let out = '';
    rows.forEach((r, y) => {
      for (let x = 0; x < w;) {
        const ch = r[x]; let n = 1;
        while (r[x + n] === ch) n++;
        if (cls[ch]) out += `<rect class="${cls[ch]}" x="${x}" y="${y}" width="${n}" height="1"/>`;
        x += n;
      }
    });
    return `<svg class="orn ${extra}" viewBox="0 0 ${w} ${h}" style="--w:${w};--h:${h}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
  }
  const flip = (rows) => rows.map((r) => [...r].reverse().join(''));
  const api = {
    crest: svg(crest, 'crest'),
    sideL: svg(side, 'side l'), sideR: svg(flip(side), 'side r'),
    corners: svg(corner, 'cn tl') + svg(flip(corner), 'cn tr') + svg([...corner].reverse(), 'cn bl') + svg(flip([...corner].reverse()), 'cn br'),
  };

  /* Hand-drawn replacements from assets/ui/ (drawn at 1 px per art pixel):
       dark pixels  → line colour (violet in light mode, lime in dark)
       white pixels → panel fill (in a PNG without transparency: only white inside the shape's outline, row by row)
       transparent  → see-through
       any other colour is kept as drawn
     The side finial is drawn as the LEFT one; the right one is mirrored. */
  function fromPNG(name, use) {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth, h = img.naturalHeight, cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const c = cv.getContext('2d'); c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, w, h).data;
      let hasAlpha = false;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { hasAlpha = true; break; }
      const extra = {}; let next = 0;
      const rows = [];
      for (let y = 0; y < h; y++) {
        let r = '';
        for (let x = 0; x < w; x++) {
          const o = (y * w + x) * 4, R = d[o], G = d[o + 1], B = d[o + 2], A = d[o + 3];
          const grey = Math.abs(R - G) < 24 && Math.abs(G - B) < 24, lum = (R + G + B) / 3;
          if (A < 128) r += '.';
          else if (grey && lum < 96) r += 'X';
          else if (grey && lum > 200) r += hasAlpha ? 'o' : '.';
          else { const hex = '#' + [R, G, B].map((v) => v.toString(16).padStart(2, '0')).join(''); r += (extra[hex] ??= String.fromCharCode(97 + next++)); }
        }
        // no transparency in the file: white between the first and last dark pixel of a row is the
        // inside of the shape (panel fill, hides the border underneath); white outside it is see-through
        if (!hasAlpha) { const a = r.indexOf('X'), b = r.lastIndexOf('X'); if (a >= 0) r = r.slice(0, a) + r.slice(a, b + 1).replace(/\./g, 'o') + r.slice(b + 1); }
        rows.push(r);
      }
      Object.entries(extra).forEach(([hex, ch]) => (cls[ch] = `k${ch}" style="fill:${hex}`));
      use(rows);
    };
    img.src = `assets/ui/${name}.png`;                          // a missing file just keeps the built-in pixel art
  }
  const swap = (sel, html) => document.querySelectorAll(sel).forEach((el) => el.insertAdjacentHTML('afterend', html) || el.remove());
  fromPNG('choice-side', (rows) => {
    api.sideL = svg(rows, 'side l'); api.sideR = svg(flip(rows), 'side r');
    swap('.choice .side.l', api.sideL); swap('.choice .side.r', api.sideR);
  });
  /* Widen the crest by repeating one column inside each wing (and its mirror), so the
     ornament gets longer without stretching or blurring any pixels. */
  const CREST_EXTRA = 20;                          // columns added to EACH side
  const stretch = (rows, col, n) => rows.map((r) => {
    const m = r.length - 1 - col;                  // mirrored column on the right wing
    return r.slice(0, col) + r[col].repeat(n + 1) + r.slice(col + 1, m) + r[m].repeat(n + 1) + r.slice(m + 1);
  });
  /* Inside pixels ("o") of the crest: enclosed holes, and anything over the choice box, take the box's
     fill like the side finials do; open areas sticking up above the box stay the page background ("U").
     The crest overlaps the box by 26px margin minus the 10px gap between .choices children = 16px. */
  const CREST_OVERLAP = 16;
  const crestFill = (rows) => {
    const h = rows.length, w = rows[0].length, g = rows.map((r) => [...r]);
    const open = g.map((r) => r.map(() => false)), st = [];
    const nb = (y, x) => [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (g[y][x] === 'o' && nb(y, x).some(([a, b]) => !g[a] || !g[a][b] || g[a][b] === '.')) { open[y][x] = true; st.push([y, x]); }
    while (st.length) { const [y, x] = st.pop(); nb(y, x).forEach(([a, b]) => { if (g[a] && g[a][b] === 'o' && !open[a][b]) { open[a][b] = true; st.push([a, b]); } }); }
    const boxTop = h * 3 - CREST_OVERLAP;            // screen px from the crest's top edge
    return g.map((r, y) => r.map((c, x) => (c === 'o' && open[y][x] && y * 3 + 1.5 < boxTop ? 'U' : c)).join(''));
  };
  cls.U = 'u';
  fromPNG('dialogue-crest', (rows) => { rows = crestFill(stretch(rows, 8, CREST_EXTRA)); api.crest = svg(rows, 'crest'); swap('.choices .crest', api.crest); });
  return api;
})();

function addChoices(choices) {
  const box = document.createElement('div'); box.className = 'choices';
  box.insertAdjacentHTML('beforeend', ORN.crest);
  choices.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'choice' + (c.ghost ? ' ghost' : '');
    b.innerHTML = ORN.corners + ORN.sideL + ORN.sideR + '<span class="t"></span>';
    b.querySelector('.t').textContent = c.t;
    b.onclick = () => {
      if (S.busy) return; S.busy = true;
      [...box.children].forEach((x) => { if (x !== b && !x.classList.contains('crest')) x.remove(); else { x.disabled = true; x.classList.add('chosen'); } });
      delta(c.d);
      if (c.divider) addLine({ kind: 'divider', t: c.divider });
      setTimeout(() => { S.busy = false; route(c.next); }, 550);
    };
    box.appendChild(b);
  });
  logEl().appendChild(box); scrollLog();
}

/* ---------- viewport ---------- */
let currentArt = null;
function setArt(id, flashback) {
  const art = $('art');
  art.classList.toggle('flashback', !!flashback);
  if (id && id !== currentArt) { currentArt = id; Scenes.mount(art, id); }
}
/* Pixel dissolve for a page element: reveals it in random squares (a mask), like scene changes in js/scenes.js. */
function pixelIn(el, { ms = 650, across = 40 } = {}) {
  return new Promise((resolve) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return resolve();
    const r = el.getBoundingClientRect(), B = 16;
    const cols = across, rows = Math.max(1, Math.round(across * (r.height || 1) / (r.width || 1)));
    const cv = document.createElement('canvas'); cv.width = cols * B; cv.height = rows * B;
    const x = cv.getContext('2d'); x.fillStyle = '#000';
    const order = [...Array(cols * rows).keys()];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const setMask = (v) => { el.style.maskImage = el.style.webkitMaskImage = v; el.style.maskSize = el.style.webkitMaskSize = '100% 100%'; };
    let shown = 0, finished = false; const t0 = performance.now();
    const end = () => { if (finished) return; finished = true; setMask(''); el.style.maskSize = el.style.webkitMaskSize = ''; resolve(); };
    const step = () => {
      if (finished) return;
      const p = Math.min(1, (performance.now() - t0) / ms), upto = Math.floor(order.length * p);
      for (; shown < upto; shown++) { const k = order[shown]; x.fillRect((k % cols) * B, Math.floor(k / cols) * B, B, B); }
      if (p >= 1) return end();
      setMask(`url(${cv.toDataURL()})`); requestAnimationFrame(step);
    };
    setMask(`url(${cv.toDataURL()})`); requestAnimationFrame(step);
    setTimeout(end, ms + 400);   // finish even if animation frames are throttled
  });
}
function setMode(mode, keepOverlay) {
  const v = $('viewport');
  v.classList.toggle('maze-on', mode === 'maze');
  v.classList.toggle('card-on', mode === 'card' || mode === 'feed');
  if (!keepOverlay) $('overlay').classList.remove('on');
  if (mode === 'maze') {                       // minigame: drop the old scene once it has faded out, so the next
    currentArt = null;                         // scene fades in over plain dark purple, not over the previous drawing
    clearTimeout(S.artClearT);
    S.artClearT = setTimeout(() => { if (v.classList.contains('maze-on')) Scenes.clear($('art')); }, 450);
  }
}

/* Cards and feeds pixel in, like scene changes: the new card appears square by square over whatever was
   showing (the scene, the minigame, or a copy of the previous card), which stays put underneath until covered. */
function showCard(fill, mode, fade) {
  const card = $('card'), v = $('viewport'), tok = S.goTok;
  if (v.classList.contains('card-on')) fade = true;   // card → card (you got caught → sentence → what really happened): fade out to the background colour and back in, like the minigames
  if (fade) {                                    // fade what's showing out to the background colour, then fade the card in
    v.classList.add('dip'); $('overlay').classList.remove('on');
    const empty = !$('art').children.length && !v.classList.contains('card-on');   // nothing on screen to fade out (e.g. right after a minigame)
    return setTimeout(() => {
      if (S.goTok !== tok) return v.classList.remove('dip');
      // drop the faded-out scene before lifting the fade, otherwise it fades back in underneath the card (a flash of the old scene)
      Scenes.clear($('art')); currentArt = null;
      v.classList.remove('dip');
      fill(); card.scrollTop = 0; setMode(mode);
      card.classList.remove('fade-in'); void card.offsetWidth; card.classList.add('fade-in');
    }, empty ? 0 : DIP_MS);
  }
  card.classList.remove('fade-in');
  const ghost = v.classList.contains('card-on') ? card.cloneNode(true) : null;
  if (ghost) { ghost.removeAttribute('id'); ghost.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); ghost.classList.add('card-ghost'); card.before(ghost); }
  fill(); card.scrollTop = 0;
  $('overlay').classList.remove('on'); v.classList.add('card-on');
  pixelIn(card).then(() => {
    if (ghost) ghost.remove();
    if (S.goTok !== tok) return;
    setMode(mode, true);
    // the card/feed now covers the whole picture: drop the scene underneath, so it can never show through later fades
    Scenes.clear($('art')); currentArt = null;
  });
}

/* ---------- routing ---------- */
function startStory(id) {
  const st = STORIES[id];
  S.storyId = id; S.story = st; S.saved = null; S.mazeResult = null; currentArt = null;
  Scenes.clear($('art')); logEl().innerHTML = '';
  $('who').textContent = st.who;
  S.a = -1; S.b = -1;
  setMeters(st.meters.a[1], st.meters.b[1], [st.meters.a[0], st.meters.b[0]]);
  show('game');
  clearTimeout(S.startT); S.startT = setTimeout(() => go(st.start), 500);
}
function route(next) {
  if (next === '@table') return show('table');
  if (next === '@restart') return startStory(S.storyId);
  go(next);
}
const DIP_MS = 380;   // minigame in/out: fade to the background colour (#211327), then the next thing comes in
function go(id, fromMaze) {
  const n = S.story.nodes[id];
  if (!n) return console.warn('missing node', id);
  const v = $('viewport');
  if (v.classList.contains('maze-on') && n.kind !== 'maze' && !v.classList.contains('maze-out')) {   // leaving a minigame
    killMaze(); v.classList.add('maze-out'); $('overlay').classList.remove('on');
    const tok = S.goTok;
    return setTimeout(() => { if (S.goTok !== tok) return v.classList.remove('maze-out'); v.classList.remove('maze-on', 'maze-out'); go(id, true); }, DIP_MS);
  }
  S.goTok = (S.goTok || 0) + 1;
  document.querySelectorAll('.card-ghost').forEach((g) => g.remove()); $('viewport').classList.remove('dip');
  killMaze();
  if (n.save) S.saved = { a: S.a, b: S.b, labels: S.labels, who: $('who').textContent };
  if (n.restore && S.saved) { setMeters(S.saved.a, S.saved.b, S.saved.labels); $('who').textContent = S.saved.who; S.saved = null; }
  if (n.who) $('who').textContent = n.who;
  if (n.meters) setMeters(n.meters.a[1], n.meters.b[1], [n.meters.a[0], n.meters.b[0]]);
  // minigames don't swap the scene (it would pixel in while fading out); the old scene just fades to the background colour.
  // Cards cover the whole scene, so they don't swap it either (it would pixel in underneath the card, showing through its gaps)
  if (n.art && n.kind !== 'maze' && n.kind !== 'card') setArt(n.art, n.flashback); else $('art').classList.toggle('flashback', !!n.flashback);
  delta(n.d);

  if (n.kind === 'maze') return runMaze(n);
  if (n.kind === 'card') {
    showCard(() => { const card = $('card'); card.innerHTML = caseFolder(n.card(S)); caseFolderNoOrphans(card); caseFolderBar(card); }, 'card', n.fade || fromMaze);   // out of a minigame: fade in from the background colour, like the minigames themselves
  } else if (n.kind === 'feed') {
    showCard(() => runFeed(n), 'feed', fromMaze);
  } else setMode('art');
  addLines(n.lines, 0, () => setTimeout(() => n.choices && addChoices(n.choices), n.kind === 'feed' ? n.posts.length * 900 : 250));
}

/* ---------- case-file folder (your mock-up): papers in an open purple folder ----------
   Every card except the ornate verdict card goes on the front sheet. The text scrolls on the paper and is cut off
   in a straight line just inside the paper's top edge (mask on .cf-scroll). */
function caseFolder(html) {
  if (html.includes('ornate-card')) return html;
  return `<div class="case-folder">
    <div class="cf-tab"></div><div class="cf-folder"></div><div class="cf-spine"></div>
    <div class="cf-right-back"></div><div class="cf-right"></div><div class="cf-back"></div>
    <div class="cf-paper"><div class="cf-scroll"><div class="cf-text">${html}</div></div>
      <div class="cf-bar" aria-hidden="true"><div class="cf-thumb"></div></div></div>
  </div>`;
}
// scroll bar on the paper: shows there's more to read, and how far down you are (drag it, or click the track)
function caseFolderBar(root) {
  const sc = root.querySelector('.cf-scroll'), bar = root.querySelector('.cf-bar'), th = root.querySelector('.cf-thumb');
  if (!sc || !bar) return;
  const update = () => {
    const H = sc.scrollHeight, h = sc.clientHeight, T = bar.clientHeight;
    bar.hidden = !H || H <= h + 2;
    if (bar.hidden || !T) return;
    const th_h = Math.max(T * h / H, 28);
    th.style.height = th_h + 'px';
    th.style.transform = `translateY(${(T - th_h) * sc.scrollTop / (H - h)}px)`;
  };
  sc.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(sc); new ResizeObserver(update).observe(sc.firstElementChild);
  bar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const r = bar.getBoundingClientRect(), tr = th.getBoundingClientRect();
    const range = () => bar.clientHeight - th.offsetHeight, max = () => sc.scrollHeight - sc.clientHeight;
    let grab = e.clientY - tr.top;
    if (e.target !== th) { grab = th.offsetHeight / 2; }
    const move = (ev) => { sc.scrollTop = Math.min(1, Math.max(0, (ev.clientY - r.top - grab) / range())) * max(); };
    move(e);
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = move;
    bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; };
  });
  update();
}
// no orphans on the paper: glue each paragraph's last two words together (works in every browser)
function caseFolderNoOrphans(root) {
  root.querySelectorAll('.case-folder p, .case-folder blockquote').forEach((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = null, nd; while ((nd = walker.nextNode())) if (nd.data.trim()) last = nd;
    if (!last) return;
    const t = last.data.replace(/\s+$/, ''), i = t.lastIndexOf(' ');
    if (i > 0 && t.length - i < 18) last.data = t.slice(0, i) + '\u00A0' + t.slice(i + 1) + last.data.slice(t.length);
  });
}
// scrolling anywhere over the folder scrolls the paper
$('card').addEventListener('wheel', (e) => {
  const sc = $('card').querySelector('.cf-scroll');
  if (!sc || sc.contains(e.target)) return;
  sc.scrollTop += e.deltaY; e.preventDefault();
}, { passive: false });

/* ---------- feed (viral outrage) ---------- */
function runFeed(n) {
  const card = $('card');
  card.innerHTML = '<div class="feed" id="feed"></div>';
  n.posts.forEach((p, i) => setTimeout(() => {
    const el = document.createElement('div');
    el.className = 'post' + (p.news ? ' news' : '');
    el.innerHTML = `<div class="h">${p.h}</div><div class="t">${p.t}</div>`;
    $('feed') && $('feed').appendChild(el);
    if (p.d) delta({ a: p.d });
  }, 400 + i * 900));
}

/* ---------- maze ---------- */
function killMaze() { if (S.maze) { S.maze.destroy(); S.maze = null; } $('dpad') && $('dpad').remove(); }
function runMaze(n, retry) {
  const v = $('viewport'), tok = S.goTok;
  if (v.classList.contains('maze-on')) setMode('maze');
  else {                                         // fade what was showing out to the background colour, then fade the minigame in
    v.classList.add('dip'); $('overlay').classList.remove('on');
    setTimeout(() => {
      if (S.goTok !== tok) return v.classList.remove('dip');
      Scenes.clear($('art')); currentArt = null;   // drop the faded-out scene first, or it fades back in behind the minigame
      v.classList.remove('dip'); setMode('maze', true);
    }, DIP_MS);
  }
  const lv = n.level;
  if (!retry) S.attempt = 0;
  const begin = () => {
    S.maze = Maze.create($('maze'), { player: S.story.player, icons: S.story.icons, ...lv, attempt: S.attempt }, {
      onPickup(it, got, total) {
        const p = n.pickup && n.pickup[it.id];
        delta(p);
        addLine({ kind: 'sys', t: p && p.t ? p.t : `collected: ${it.label} (${got}/${total})` });
        if (got === total) addLine({ kind: 'sys', t: 'the exit is open → find it (bottom right corner).' });
      },
      onLocked() {},
      onEnd(res) {
        S.mazeResult = res;
        if (res === 'escaped') { killMaze(); return go(n.next); }
        if (lv.finale) { addLine({ kind: 'sys', t: 'you got caught.' }); killMaze(); return go(n.next); }
        overlay(`<h3>Stopped.</h3><p>${lv.caughtLine}</p><button class="btn-lime" id="retry">TRY AGAIN</button>`);
        delta({ b: -6 });
        $('retry').onclick = () => { S.attempt++; killMaze(); runMaze(n, true); };
      },
    });
    // touch controls
    const pad = document.createElement('div'); pad.className = 'dpad on'; pad.id = 'dpad';
    pad.innerHTML = '<span></span><button data-d="0,-1">▲</button><span></span><button data-d="-1,0">◀</button><span></span><button data-d="1,0">▶</button><span></span><button data-d="0,1">▼</button><span></span>';
    pad.querySelectorAll('button').forEach((b) => (b.onclick = () => S.maze && S.maze.press(b.dataset.d.split(',').map(Number))));
    logEl().appendChild(pad); scrollLog();
    // swipe on the minigame to move one space (touch and pen only; the mouse keeps the keyboard / arrow buttons)
    let sx = null, sy = null;
    v.onpointerdown = (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } };
    v.onpointerup = (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18 || !S.maze) return;
      S.maze.press(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
    };
    v.onpointercancel = () => (sx = null);
    const own = (l) => (/^(your|a|an|the)\b/i.test(l) ? l : 'your ' + l);
    const labels = lv.items.map((i, k) => (k ? i.label : own(i.label)));   // "your" once, on the first item
    const list = labels.length > 1 ? labels.slice(0, -1).join(', ') + ' and ' + labels[labels.length - 1] : labels[0];
    const foes = lv.enemyName || (lv.enemy === 'cop' ? 'cops' : lv.enemy === 'gossip' ? 'gossips' : 'neighbors');
    overlay(`<h3>${lv.title}</h3><p>Collect ${list} and escape through the exit.</p>
      <button class="btn-lime" id="go">START</button>
      <p class="keys">[${matchMedia('(hover: none)').matches ? 'swipe or tap the arrows' : 'use arrow keys/WASD'} to move and avoid the ${foes}]</p>`);
    const startNow = () => { $('overlay').classList.remove('on'); removeEventListener('keydown', keyStart); S.maze && S.maze.start(); };
    const keyStart = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startNow(); } };
    addEventListener('keydown', keyStart);
    $('go').onclick = startNow;
  };
  if (retry) begin();
  else addLines(n.lines, 0, begin);
}
// pop-up card: the frame (borders, corner curls, bottom ornament) is a pixel-art trace of your mock-up,
// assets/ui/popup-frame.png, drawn behind the text by CSS
function overlay(html) {
  const o = $('overlay'); o.innerHTML = `<div class="panel">${html}</div>`; o.classList.add('on');
  // safety net: if a long item list would push the text into the bottom ornament, shrink the body text a little
  const panel = o.querySelector('.panel');
  const fit = () => { let k = 1; panel.style.removeProperty('--fit');
    while (panel.scrollHeight > panel.clientHeight + 1 && k > .76) { k -= .04; panel.style.setProperty('--fit', k); } };
  document.fonts.ready.then(() => requestAnimationFrame(fit));
}
addEventListener('resize', () => { const p = document.querySelector('#overlay.on .panel'); p && p.style.removeProperty('--fit'); });

/* ---------- boot ---------- */
const qs = new URLSearchParams(location.search);              // ?theme=dark  ?select=b
if (qs.has('noanim')) document.head.insertAdjacentHTML('beforeend', '<style>*,*::before,*::after{animation:none!important;transition:none!important}</style>');   // for screenshots
if (qs.has('sides')) document.body.classList.add('show-sides');
if (qs.get('theme')) document.body.dataset.theme = qs.get('theme');
if (qs.get('accent')) document.body.dataset.accent = qs.get('accent');   // blue by default; ?accent=pink brings back the old accent
if (qs.get('select')) document.body.dataset.select = qs.get('select');   // ?select=a|b (clicked-option style)
syncAccent();
// put the current accent (pink or blue) into the middle step of the scene duotone
function syncAccent() {
  const hex = getComputedStyle(document.body).getPropertyValue('--pink').trim();
  const rgb = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3));
  ['dtR', 'dtG', 'dtB'].forEach((id, k) => { const el = $(id), v = el.getAttribute('tableValues').split(' '); v[2] = rgb[k]; el.setAttribute('tableValues', v.join(' ')); });
}
function buildFrame() { Frame.build($('frame'), document.body.dataset.frame); }
// small eye ornament after "DEVIL IN" (from the frame A artwork)
$('titleOrn').setAttribute('viewBox', '1791 583 456 380');   // tight bounds of the ornament on the artboard
$('titleOrn').innerHTML = `<defs>${FRAME_ART.defs}</defs>${FRAME_ART.ornament}`;
Scenes.preload(Object.values(STORIES).flatMap((st) => Object.values(st.nodes).filter((n) => n.kind !== 'maze' && n.kind !== 'card').map((n) => n.art).filter(Boolean)));   // pixelate your scenes ahead of time
buildFrame();
const TITLE_LIGHT = .62;                                      // title-screen brightness (1 = same as the table)
const paintTitleBg = () => Table.paint($('titleCanvas'), false, TITLE_LIGHT);   // same dithered tabletop as the headline table
paintTitleBg();
addEventListener('resize', () => { buildFrame(); paintTitleBg(); });
$('begin').onclick = () => show('table');
Table.build(startStory);

// back arrow in the game header: leave the story and return to the tabletop
$('back').onclick = () => { clearTimeout(S.startT); S.busy = false; show('table'); };
// the arrow's shape comes from assets/ui/Arrowback.png, painted in the button's text colour on a canvas
// (not a CSS mask, which some browsers drop, e.g. when the page is opened as a file)
(() => {
  const b = $('back'), cv = b.querySelector('.back-icon'), img = new Image();
  const paint = () => {
    const w = cv.offsetWidth, h = cv.offsetHeight; if (!w || !h || !img.naturalWidth) return;
    const dpr = devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (W > 512 || H > 512) return;                                      // safety: the arrow is never this big
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.drawImage(img, 0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = getComputedStyle(b).color; c.fillRect(0, 0, cv.width, cv.height);
  };
  img.onload = paint; img.src = 'assets/ui/Arrowback.png';
  new ResizeObserver(paint).observe(cv);
  ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((e) => b.addEventListener(e, () => requestAnimationFrame(paint)));
  new MutationObserver(paint).observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
})();

// deep links for testing: #wm3, #montero, #table
if (location.hash === '#table') show('table');
else {
  const [sid, node] = location.hash.slice(1).split('/');      // e.g. #wm3 or #wm3/level1
  if (STORIES[sid]) { startStory(sid); if (node) { clearTimeout(S.startT); setTimeout(() => go(node), 500); } }
}

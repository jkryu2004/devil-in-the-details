/* Home screen: a top-down tabletop drawn as hand-inked pixel art.
   Everything (wood, props, clippings) is drawn smoothly first — wobbly ink lines, engraved hatching —
   then snapped to a small palette with ordered dithering, so it reads as pixel art with a hand-drawn hand.

   The table canvas fills the window; objects live in a centered 16:9 box of BW×BH canvas pixels.
   Clickable clippings are separate canvases inside <button>s, drawn at the same pixel density. */

const Table = (() => {
  const BW = 480, BH = 270;
  const BAYER = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const accent = () => getComputedStyle(document.body).getPropertyValue('--pink').trim() || '#4A58D3';
  const LIME = '#B5D85E', LIME2 = '#7fa13a', PALE = '#F7FAE4', VIOLET = '#4F2D96';

  // palettes everything gets snapped to
  const WOOD = ['#0b0816', '#120d24', '#1b1438', '#251b4a', '#33265e', '#45307a', '#5a3f98', '#6f52ad'];
  const PROPS = ['#EFEAE0', '#d6cbb4', '#a8977a', '#6e5f52', '#3b2414', '#5a3a22', '#8a6a50', '#c79a62', LIME, LIME2, PALE, '#F2DE9A'];
  const PAPER = ['#1E1236', '#4A3566', '#8C7C88', '#B8A88A', '#D6C7A2', '#E8DCBA', '#F4ECD3', PALE];

  /* ---------- tiny toolkit ---------- */
  function rand(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // snap a canvas to a palette (ordered dither); alpha becomes hard-edged
  function quantize(c, w, h, pal, spread = 26) {
    const P = pal.map(rgb), img = c.getImageData(0, 0, w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (d[o + 3] < 110) { d[o + 3] = 0; continue; }
      const t = (BAYER[y & 7][x & 7] / 64 - 0.5) * spread;
      const r = d[o] + t, g = d[o + 1] + t, b = d[o + 2] + t;
      let best = 0, bd = 1e9;
      for (let i = 0; i < P.length; i++) { const dr = r - P[i][0], dg = g - P[i][1], db = b - P[i][2], dd = dr * dr * .3 + dg * dg * .59 + db * db * .11; if (dd < bd) { bd = dd; best = i; } }
      d[o] = P[best][0]; d[o + 1] = P[best][1]; d[o + 2] = P[best][2]; d[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  // a hand-drawn line through points: small jitter
  function ink(c, pts, R, { col = '#0b0816', w = 1, j = .45, close = false } = {}) {
    c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round';
    c.beginPath();
    const all = close ? [...pts, pts[0]] : pts;
    all.forEach(([x, y], i) => {
      const nx = x + (R() - .5) * j * 2, ny = y + (R() - .5) * j * 2;
      i ? c.lineTo(nx, ny) : c.moveTo(nx, ny);
    });
    c.stroke();
  }
  const circlePts = (cx, cy, rx, ry = rx, n = 28, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  // engraved hatching clipped to a path: broken parallel strokes
  function hatch(c, clip, box, R, { ang = .8, gap = 3, col = '#0b0816', w = 1, broken = .25 } = {}) {
    c.save(); c.beginPath(); clip(c); c.clip();
    c.strokeStyle = col; c.lineWidth = w;
    const [x, y, bw, bh] = box, diag = Math.hypot(bw, bh), cx = x + bw / 2, cy = y + bh / 2;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let k = -diag / 2; k < diag / 2; k += gap) {
      c.beginPath();
      let drawing = false;
      for (let s = -diag / 2; s < diag / 2; s += 2) {
        const px = cx + dx * s - dy * k + (R() - .5) * .6, py = cy + dy * s + dx * k + (R() - .5) * .6;
        if (R() < broken * .12) { drawing = false; continue; }
        drawing ? c.lineTo(px, py) : c.moveTo(px, py); drawing = true;
      }
      c.stroke();
    }
    c.restore();
  }
  // torn / scissor-cut paper outline
  function paperPts(x, y, w, h, R, torn = [1, 0, 0, 0]) {
    const pts = [], step = 3;
    const edge = (x1, y1, x2, y2, rough, nx, ny) => {
      const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(len / step));
      for (let i = 0; i < n; i++) {
        const t = i / n, a = rough ? (R() - .5) * 3.2 + (R() < .15 ? R() * 2.5 : 0) : (R() - .5) * .5;
        pts.push([x1 + (x2 - x1) * t + nx * a, y1 + (y2 - y1) * t + ny * a]);
      }
    };
    edge(x, y, x + w, y, torn[0], 0, 1); edge(x + w, y, x + w, y + h, torn[1], -1, 0);
    edge(x + w, y + h, x, y + h, torn[2], 0, -1); edge(x, y + h, x, y, torn[3], 1, 0);
    return pts;
  }
  const pathOf = (pts) => (c) => { pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  function wrap(c, text, x, y, maxW, lh) {
    let line = '';
    for (const w of text.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); y += lh; line = w; } else line = t;
    }
    if (line) { c.fillText(line, x, y); y += lh; }
    return y;
  }
  // text drawn on its own layer and thresholded, so letters stay crisp (no dithered fringes)
  function crisp(c, w, h, fn) {
    const L = document.createElement('canvas'); L.width = c.canvas.width; L.height = c.canvas.height;
    const l = L.getContext('2d'); l.setTransform(c.getTransform()); l.textBaseline = 'top'; fn(l);
    const img = l.getImageData(0, 0, w, h), d = img.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 105 ? 255 : 0;
    l.putImageData(img, 0, 0); c.save(); c.resetTransform(); c.drawImage(L, 0, 0); c.restore();
  }
  /* Real type: text on the clippings is NOT pixelated. Draw functions lay it out with a canvas context
     (so wrapping is measured with the real fonts), but each fillText is recorded and later placed as live
     HTML text over the pixel paper — crisp and readable, in the brand typefaces. */
  let TEXT = [];
  function typeset(fn) {
    const L = document.createElement('canvas').getContext('2d');
    L.textBaseline = 'top';
    L.fillText = (t, x, y) => TEXT.push({ t, x, y, font: L.font, fill: L.fillStyle, align: L.textAlign, base: L.textBaseline });
    fn(L);
  }
  function textLayer(items, w, h, deg) {
    const el = document.createElement('div');
    el.className = 'clip-text';
    el.style.cssText = `width:${(w / dimsW * 100).toFixed(3)}%;aspect-ratio:${w}/${h};transform:translate(-50%,-50%) rotate(${deg}deg);`;
    items.forEach((it) => {
      if (it.tape) {
        const t = document.createElement('div');
        t.className = 'evidence-tape';
        t.textContent = 'SEALED · '.repeat(Math.ceil(it.len / 40));
        t.style.cssText = `left:${(it.cx / w * 100).toFixed(3)}%;top:${(it.cy / h * 100).toFixed(3)}%;width:calc(100cqw / ${w} * ${it.len});height:calc(100cqw / ${w} * 14);font-size:calc(100cqw / ${w} * 12);border-width:calc(100cqw / ${w} * 1.5) 0;transform:translate(-50%,-50%) rotate(${it.ang}rad);`;
        return el.appendChild(t);
      }
      const m = /([\d.]+)px\s+(.*)$/.exec(it.font), size = m ? +m[1] : 12, fam = m ? m[2] : 'inherit';
      const weight = /^(\d{3}|bold)\s/.exec(it.font);
      const sp = document.createElement('span');
      sp.textContent = it.t;
      const shift = (it.align === 'center' ? '-50%' : it.align === 'right' || it.align === 'end' ? '-100%' : '0') + ' ' + (it.base === 'alphabetic' ? '-.86em' : '0');
      sp.style.cssText = `left:${(it.x / w * 100).toFixed(3)}%;top:${(it.y / h * 100).toFixed(3)}%;font-family:${fam};font-size:calc(100cqw / ${w} * ${size});color:${it.fill};translate:${shift};${weight ? 'font-weight:' + weight[1] + ';' : ''}`;
      el.appendChild(sp);
    });
    el.append(...el.querySelectorAll('.evidence-tape'));
    return el;
  }
  let dimsW = 1;

  // fake "column of type": rows of little word-blocks
  function typeBlock(c, x, y, w, rows, R, col = '#4A3566') {
    c.fillStyle = col;
    for (let r = 0; r < rows; r++) {
      let cx = x; const end = r === rows - 1 ? x + w * (.3 + R() * .5) : x + w;
      while (cx < end - 2) { const ww = Math.min(2 + Math.floor(R() * 7), end - cx); c.fillRect(cx, y + r * 4, ww, 2); cx += ww + 2; }
    }
    return y + rows * 4;
  }

  /* ---------- the table ---------- */
  const LAMP = { x: 270, y: 30, r: 33 };    // overhead desk lamp head, in box coords (arm runs off the top-right edge)
  const LIGHT = { x: 240, y: 160 };        // centre of the lamp's pool of light on the table
  const LAMP_GLOW = .68;                   // strength of the lamp's light pool (was .95; lower = dimmer glow)
  const TABLE_LIGHT = .72;                 // brightness of the headline table (1 = original; the title screen sets its own)
  const PROP_PULL = 1, PROP_DROP = 0;      // optional: scale the props' layout toward the centre (PULL < 1) and shift it down (DROP px)
  function paint(cv, props = true, light = 1) {   // light < 1 dims the room (title screen)
    const aspect = innerWidth / innerHeight;
    const W = aspect >= 16 / 9 ? Math.round(BH * aspect) : BW;
    const H = aspect >= 16 / 9 ? BH : Math.round(BW / aspect);
    cv.width = W; cv.height = H;
    const ox = Math.floor((W - BW) / 2), oy = Math.floor((H - BH) / 2);
    const c = cv.getContext('2d');
    const R = rand(7);

    // tabletop: one continuous slab of wood (no plank seams) with long flowing grain that bends around two knots,
    // plus the desk lamp's pool of light and engraved cross-hatching in the shadows
    const img = c.createImageData(W, H), d = img.data, WD = WOOD.map(rgb);
    const lx = ox + LIGHT.x, ly = oy + LIGHT.y, cx = W / 2, cy = oy + BH * .55;
    const lineHash = (k, s) => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
    const KNOTS = [[ox + 70, oy + 222, 16], [ox + 405, oy + 205, 12]];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dl = Math.hypot((x - lx) / 1.35, y - ly) / 230, da = Math.hypot((x - cx) / (W * .62), (y - cy) / (H * .7));
        let L = (Math.max(0, 1 - dl) * LAMP_GLOW + Math.max(0, 1 - da) * .45) * light;
        let u = y + 10 * Math.sin(x * .0042 + 1.3) + 4 * Math.sin(x * .013 + y * .004) + 1.5 * Math.sin(x * .05);
        let ring = 0;
        for (const [kx, ky, kr] of KNOTS) {
          const dd = Math.hypot((x - kx) / 2.2, y - ky);
          u += kr * 1.6 * Math.exp(-(dd * dd) / (kr * kr * 3)) * Math.sign(y - ky || 1);   // grain bends around the knot
          if (dd < kr) ring = Math.max(ring, Math.sin(dd * 1.4) > .55 ? .12 : 0);           // knot rings
        }
        const band = u / 8 + .35 * Math.sin(u * .045), f = band - Math.floor(band);
        if (f < .14 && lineHash(Math.floor(band), x >> 5) > .15) L -= .11;                    // grain lines
        if (f > .5 && f < .56 && lineHash(Math.floor(band) + 7, x >> 4) > .55) L -= .06;     // fainter secondary grain
        L -= ring;
        if (L < .42 && (x + y) % 4 === 0 && lineHash((x + y) >> 2, x >> 4) > .18) L -= .22;          // hatch, one way
        if (L < .24 && (x - y + 4000) % 4 === 0 && lineHash((x - y) >> 2, y >> 4) > .25) L -= .18;   // and across
        const v = Math.max(0, Math.min(WD.length - 1.001, L * (WD.length - 1)));
        const i = Math.floor(v), fr = v - i, a = WD[i], b = WD[Math.min(i + 1, WD.length - 1)], o = (y * W + x) * 4;
        d[o] = a[0] + (b[0] - a[0]) * fr; d[o + 1] = a[1] + (b[1] - a[1]) * fr; d[o + 2] = a[2] + (b[2] - a[2]) * fr; d[o + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    if (props) {
      c.save(); c.translate(ox, oy);
      // props are pulled in toward the centre (PROP_PULL) and down (PROP_DROP px) to sit around the clustered clippings
      c.save(); c.translate(BW / 2, BH / 2 + PROP_DROP); c.scale(PROP_PULL, PROP_PULL); c.translate(-BW / 2, -BH / 2);
      drawProps(c, R); c.restore();
      // soft shadow the overhead lamp's shade casts on the table (the lamp itself is drawn on #lampCanvas)
      c.fillStyle = 'rgba(5,2,15,.4)'; c.beginPath(); c.ellipse(LAMP.x + 10, LAMP.y + 14, LAMP.r * 1.05, LAMP.r * .8, .3, 0, 7); c.fill();
      c.restore();
    }
    quantize(c, W, H, [...WOOD, ...PROPS, accent()], 22);
    // the lamp hangs ABOVE the clippings, so it goes on its own canvas layered over them
    const lc = document.getElementById('lampCanvas');
    if (lc && props) {
      lc.width = W; lc.height = H; const k = lc.getContext('2d');
      k.save(); k.translate(ox, oy); drawLamp(k); k.restore();
      quantize(k, W, H, [...WOOD, ...PROPS], 14);
    }
  }

  // overhead desk lamp seen from above: dark dome shade with a rim highlight, jointed arm off the top-right
  function drawLamp(c) {
    const { x: X, y: Y, r } = LAMP, OUT = '#0b0816';
    const rod = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    const J = [X + 68, Y + 12];                                                   // elbow joint (arm dips, then rises off the top-right)
    const END = [J[0] + 94 * 5, J[1] - 32 * 5];                                               // far off the top-right edge of the window
    rod([[X + r - 4, Y + 2], J, END], 4, OUT);                                       // two parallel arm rods
    rod([[X + r - 4, Y + 6], [J[0] + 2, J[1] + 5], [END[0] + 3, END[1] + 5]], 3, OUT);
    rod([[X + r - 2, Y + 1], J, END], 1, '#33265e');                                 // highlight along the top rod
    c.fillStyle = OUT; c.beginPath(); c.arc(J[0], J[1], 4, 0, 7); c.fill();
    c.fillStyle = '#33265e'; c.beginPath(); c.arc(J[0] - 1, J[1] - 1, 1.5, 0, 7); c.fill();
    c.fillStyle = OUT; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill();             // dome shade
    const g = c.createRadialGradient(X - r * .35, Y - r * .4, 1, X, Y, r);
    g.addColorStop(0, '#5a3f98'); g.addColorStop(.35, '#1b1438'); g.addColorStop(1, '#0b0816');
    c.fillStyle = g; c.beginPath(); c.arc(X, Y, r - 1, 0, 7); c.fill();
    c.strokeStyle = '#45307a'; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, r - 1, 2.1, 3.6); c.stroke();   // rim catching the light
    c.fillStyle = '#6f52ad'; c.beginPath(); c.ellipse(X - r * .38, Y - r * .42, 3.5, 2.2, -.6, 0, 7); c.fill();   // specular glint
    c.fillStyle = OUT; c.beginPath(); c.arc(X + r - 3, Y + 3, 4, 0, 7); c.fill();  // neck where the arm meets the shade
  }

  function shadow(c, fn, dx = 4, dy = 5) {           // cast shadow, offset down-right (away from the lamp)
    c.save(); c.translate(dx, dy); c.fillStyle = 'rgba(5,2,15,.55)'; c.beginPath(); fn(c); c.fill(); c.restore();
  }
  function drawProps(c, R) {   // (polaroid, d20, rosary and pen removed to match the layout mock-up)
    // coffee ring on the wood + mug on a saucer (top-down)
    const MX = 54, MY = 210;
    c.strokeStyle = 'rgba(59,36,20,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(MX + 48, MY - 26, 15, .4, 5.2); c.stroke();
    shadow(c, (k) => k.arc(MX, MY, 34, 0, 7), 5, 6);
    c.fillStyle = '#d6cbb4'; c.beginPath(); c.arc(MX, MY, 34, 0, 7); c.fill();
    c.fillStyle = '#EFEAE0'; c.beginPath(); c.arc(MX - 2, MY - 2, 30, 0, 7); c.fill();
    c.strokeStyle = '#a8977a'; c.lineWidth = 1; c.beginPath(); c.arc(MX, MY, 25, 0, 7); c.stroke();
    ink(c, circlePts(MX, MY, 34, 34, 40), R, { close: true });
    c.save(); c.translate(MX, MY); c.rotate(.6);                                                // handle
    c.fillStyle = '#EFEAE0'; c.fillRect(20, -5, 14, 10); ink(c, [[20, -5], [34, -5], [34, 5], [20, 5]], R, { j: .3 });
    c.restore();
    shadow(c, (k) => k.arc(MX, MY, 22, 0, 7), 2, 3);
    c.fillStyle = '#EFEAE0'; c.beginPath(); c.arc(MX, MY, 22, 0, 7); c.fill();
    c.fillStyle = '#a8977a'; c.beginPath(); c.arc(MX + 1, MY + 1, 18, 0, 7); c.fill();
    const cg = c.createRadialGradient(MX - 5, MY - 5, 2, MX, MY, 18);
    cg.addColorStop(0, '#8a6a50'); cg.addColorStop(.5, '#5a3a22'); cg.addColorStop(1, '#3b2414');
    c.fillStyle = cg; c.beginPath(); c.arc(MX, MY, 17, 0, 7); c.fill();
    c.fillStyle = 'rgba(199,154,98,.75)';                                                        // crema swirls
    [[-6, -4, 5, 3], [5, 3, 6, 3.5], [-2, 8, 4, 2]].forEach(([x, y, rx, ry]) => { c.beginPath(); c.ellipse(MX + x, MY + y, rx, ry, .5, 0, 7); c.fill(); });
    ink(c, circlePts(MX, MY, 22, 22, 30), R, { close: true });
    ink(c, circlePts(MX, MY, 17, 17, 24), R, { close: true, col: '#3b2414', j: .3 });
  }

  /* ---------- clippings ---------- */
  const PX = BW / 100;               // canvas px per % of the box width
  const M = 8;                       // margin around the paper (room for tape / evidence tape)
  const SIZE = { news: 1.12, clip: 1.3, print: .74, phone: 2 };   // height / width of the paper itself

  // the paper is drawn already rotated (vector), then pixelated — so tilted clippings stay crisp pixel art
  // instead of being rotated afterwards by CSS. dims() = the rotated bounding box.
  function dims(o) {
    if (o.kind === 'image' || o.kind === 'placeholder') { const w = o.w * PX, h = w * o.ar; return { w, h, W: w, H: h, a: 0 }; }   // artwork comes pre-rotated; placeholders tilt in CSS
    const w = Math.round(o.w * PX), pw = w - M * 2, ph = Math.round(pw * SIZE[o.kind]), h = ph + M * 2;
    const a = o.r * Math.PI / 180, W = Math.ceil(Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))), H = Math.ceil(Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)));
    return { w, h, pw, ph, W, H, a };
  }
  function makeCanvas(o) {
    const { w, h, pw, ph, W, H, a } = dims(o);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'clip-art';
    const c = cv.getContext('2d');
    c.translate(W / 2, H / 2); c.rotate(a); c.translate(-w / 2, -h / 2);
    return { cv, c, w, h, pw, ph, W, H };
  }
  const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });

  function paperBase(c, pts, x, y, pw, ph, R, { tint = 0, light = '#F4ECD3', dark = '#C8B894' } = {}) {
    c.save(); c.beginPath(); pathOf(pts)(c); c.clip();
    const g = c.createLinearGradient(x, y, x + pw, y + ph);
    g.addColorStop(0, light); g.addColorStop(.7, tint ? '#D6C7A2' : '#E8DCBA'); g.addColorStop(1, dark);
    c.fillStyle = g; c.fillRect(x - 4, y - 4, pw + 8, ph + 8);
    for (let i = 0; i < pw * ph / 40; i++) {                                     // fibres / foxing
      c.fillStyle = R() < .5 ? 'rgba(140,124,136,.18)' : 'rgba(244,236,211,.35)';
      c.fillRect(x + R() * pw, y + R() * ph, 1 + (R() < .3), 1);
    }
    c.restore();
  }
  const edge = (c, pts, R) => ink(c, pts, R, { close: true, col: '#8C7C88', j: .2 });
  function crease(c, x, y1, y2, R) {
    for (let y = y1; y < y2; y++) { c.fillStyle = 'rgba(244,236,211,.8)'; c.fillRect(x + Math.round((R() - .5) * .8), y, 1, 1); c.fillStyle = 'rgba(140,124,136,.45)'; c.fillRect(x + 1, y, 1, 1); }
  }
  function tape(c, x, y, w, h, ang) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = 'rgba(247,250,228,.62)'; c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = 'rgba(184,168,138,.5)'; for (let i = -w / 2; i < w / 2; i += 2) { c.fillRect(i, -h / 2 - 1, 1, 1); c.fillRect(i + 1, h / 2, 1, 1); }
    c.restore();
  }
  // lime evidence tape with SEALED printed on it
  // lime evidence tape with SEALED printed on it — a live-text strip laid over the paper and its text
  function evidence(c, w, h, cx, cy, ang, len) { TEXT.push({ tape: true, cx, cy, ang, len }); }

  async function drawNews(o, c, w, h, pw, ph) {
    const R = rand(11), x = M, y = M, pts = paperPts(x, y, pw, ph, R, [1, 0, 1, 0]);
    paperBase(c, pts, x, y, pw, ph, R);
    const photo = await loadImg(Scenes.render(o.photo));                            // halftone photo from the scene art
    const fx = x + pw * .5, fy = y + 52, fw = pw * .44, fh = fw * .78;
    c.save(); c.filter = 'grayscale(1) contrast(1.15) brightness(1.05)'; c.drawImage(photo, fx, fy, fw, fh); c.restore();
    c.fillStyle = 'rgba(232,220,186,.25)'; c.fillRect(fx, fy, fw, fh);
    ink(c, [[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]], R, { close: true, col: '#1E1236', j: .25 });
    c.fillStyle = '#1E1236'; c.fillRect(x + 6, y + 32, pw - 12, 1); c.fillRect(x + 6, y + 34, pw - 12, 1); c.fillRect(x + 6, y + 46, pw - 12, 1);
    typeBlock(c, fx, fy + fh + 5, fw, Math.floor((y + ph - fy - fh - 12) / 4), R);
    c.fillStyle = 'rgba(30,18,54,.35)'; c.fillRect(x + pw * .47, fy, 1, ph - (fy - y) - 8);
    let ty = 0;
    typeset((l) => {
      l.fillStyle = '#1E1236';
      let fs = 24; l.font = `${fs}px "Valeria Secret"`;
      const mast = o.paper.toLowerCase();                  // Valeria Secret: lowercase keys = the clean caps
      while (l.measureText(mast).width > pw - 16 && fs > 10) l.font = `${--fs}px "Valeria Secret"`;
      l.textAlign = 'center'; l.textBaseline = 'alphabetic'; l.fillText(mast, x + pw / 2, y + 27); l.textBaseline = 'top';
      l.textAlign = 'left'; l.font = '12px "PP NeueBit"';
      l.fillText(o.date, x + 7, y + 36); l.textAlign = 'right'; l.fillText('35¢', x + pw - 7, y + 36);
      l.textAlign = 'left'; l.font = '24px "PP NeueBit"';
      const hy = wrap(l, o.hl, x + 7, y + 51, pw * .42, 19);
      l.font = '8px "PP Cirka"'; l.fillStyle = '#4A3566';
      ty = wrap(l, o.sub, x + 7, hy + 4, pw * .41, 9.5);
    });
    typeBlock(c, x + 7, ty + 4, pw * .4, Math.floor((y + ph - ty - 12) / 4), R);
    crease(c, Math.round(x + pw * .62), y + 2, y + ph - 2, R);
    c.strokeStyle = 'rgba(122,92,70,.45)'; c.lineWidth = 2; c.beginPath(); c.arc(x + pw - 16, y + ph - 20, 14, 3.6, 8.6); c.stroke();   // coffee ring
    edge(c, pts, R);
    tape(c, x + pw * .5, y + 1, 30, 9, -.06);
  }

  async function drawClip(o, c, w, h, pw, ph) {
    const R = rand(23), x = M, y = M, pts = paperPts(x, y, pw, ph, R, [1, 1, 1, 1]);
    paperBase(c, pts, x, y, pw, ph, R, { tint: 1, light: '#E8DCBA', dark: '#B8A88A' });
    const photo = await loadImg(Scenes.render(o.photo));
    const fw = Math.round(pw * .36), fh = Math.round(fw * .85), fx = x + pw - fw - 6, fy = y + 20;
    c.save(); c.filter = 'grayscale(1) contrast(1.2)'; c.drawImage(photo, fx, fy, fw, fh); c.restore();
    c.fillStyle = 'rgba(214,199,162,.3)'; c.fillRect(fx, fy, fw, fh);
    ink(c, [[fx, fy], [fx + fw, fy], [fx + fw, fy + fh], [fx, fy + fh]], R, { close: true, col: '#1E1236', j: .25 });
    let ty = 0;
    typeset((l) => {
      l.fillStyle = '#4A3566'; l.font = '12px "PP NeueBit"'; l.fillText(o.year + ' · ' + o.paper, x + 6, y + 6);
      l.fillStyle = '#1E1236'; l.font = '18px "PP NeueBit"';
      const hy = wrap(l, o.hl, x + 6, y + 20, pw - fw - 16, 14);
      l.font = '7.5px "PP Cirka"'; l.fillStyle = '#4A3566';
      ty = wrap(l, o.sub, x + 6, Math.max(hy, fy + fh) + 4, pw - 12, 9);
    });
    typeBlock(c, x + 6, ty + 3, pw - 12, Math.max(2, Math.floor((y + ph - ty - 10) / 4)), R);
    edge(c, pts, R);
    evidence(c, w, h, w * .5, h * .88, -.16, (pw + 12) / Math.cos(.16));
  }

  async function drawPrint(o, c, w, h, pw, ph) {
    const R = rand(31), x = M, y = M, pts = paperPts(x, y, pw, ph, R, [0, 0, 0, 0]);
    paperBase(c, pts, x, y, pw, ph, R, { light: PALE, dark: '#E8DCBA' });
    c.fillStyle = accent(); c.beginPath(); c.arc(x + 15, y + 15, 7, 0, 7); c.fill();
    let mark = null;
    typeset((l) => {
      l.fillStyle = '#1E1236'; l.font = '13px "PP NeueBit"'; l.fillText(o.handle, x + 27, y + 7);
      l.fillStyle = '#8C7C88'; l.font = '12px "PP NeueBit"'; l.fillText(o.year + ' · 48.2K reposts', x + 27, y + 18);
      l.fillStyle = '#1E1236'; l.font = '18px "PP NeueBit"';
      const lines = []; let line = '';
      for (const wd of o.hl.split(' ')) { const t = line ? line + ' ' + wd : wd; if (l.measureText(t).width > pw - 16 && line) { lines.push(line); line = wd; } else line = t; }
      lines.push(line);
      lines.forEach((ln, i) => {
        const ly = y + 34 + i * 15; l.fillText(ln, x + 8, ly);
        const k = ln.indexOf(o.circle);
        if (k >= 0) mark = { x: x + 8 + l.measureText(ln.slice(0, k)).width, y: ly, w: l.measureText(o.circle).width };
      });
      l.fillStyle = '#8C7C88'; l.font = '12px "PP NeueBit"'; l.fillText('♡ 212K    ↻ 48K    31K replies', x + 8, y + ph - 15);
    });
    if (mark) {                                                                       // someone circled it in marker
      const cx = mark.x + mark.w / 2, cy = mark.y + 7;
      ink(c, circlePts(cx, cy, mark.w / 2 + 6, 11, 26, -2.6).concat([[cx - mark.w / 2 - 2, cy - 12]]), rand(4), { col: accent(), w: 2, j: .8 });
    }
    edge(c, pts, R);
    tape(c, x + 4, y + 3, 24, 9, -.7); tape(c, x + pw - 4, y + 3, 24, 9, .7);
  }

  async function drawPhone(o, c, w, h, pw, ph) {
    const x = M, y = M, r = pw * .16;
    const body = (k) => k.roundRect(x, y, pw, ph, r);
    c.fillStyle = '#0b0816'; c.beginPath(); body(c); c.fill();
    c.fillStyle = '#251b4a'; c.beginPath(); c.roundRect(x + 2, y + 2, pw - 4, ph - 4, r - 2); c.fill();
    const sx = x + 5, sy = y + 5, sw = pw - 10, sh = ph - 10;
    const g = c.createLinearGradient(sx, sy, sx + sw * .3, sy + sh);
    g.addColorStop(0, '#5a3f98'); g.addColorStop(.6, accent()); g.addColorStop(1, LIME);
    c.fillStyle = g; c.beginPath(); c.roundRect(sx, sy, sw, sh, r - 4); c.fill();
    c.fillStyle = 'rgba(247,250,228,.15)'; c.beginPath(); c.moveTo(sx + sw * .55, sy); c.lineTo(sx + sw, sy); c.lineTo(sx + sw, sy + sh * .35); c.fill();   // glare
    c.fillStyle = 'rgba(247,250,228,.92)'; c.beginPath(); c.roundRect(sx + 3, sy + sh * .23, sw - 6, sh * .5, 4); c.fill();
    typeset((l) => {
      l.fillStyle = PALE; l.textAlign = 'center'; l.font = '22px "PP NeueBit"'; l.fillText('9:41', x + pw / 2, sy + sh * .1);
      l.textAlign = 'left'; l.fillStyle = '#4A3566'; l.font = '8px "PP NeueBit"'; l.fillText(o.app, sx + 6, sy + sh * .23 + 4);
      l.fillStyle = '#1E1236'; l.font = '8.5px "PP NeueBit"'; const words = o.hl.split(' '), lines = [], maxLines = Math.floor((sh * .5 - 16) / 8);   // fit the card, then "…"
      let line = '';
      for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (l.measureText(t).width > sw - 11 && line) { lines.push(line); line = wd; } else line = t; }
      lines.push(line);
      if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += '…'; }
      lines.forEach((ln, i) => l.fillText(ln, sx + 6, sy + sh * .23 + 13 + i * 8));
    });
    c.strokeStyle = '#0b0816'; c.lineWidth = 1; c.beginPath(); body(c); c.stroke();
    evidence(c, w, h, w * .5, h * .8, .42, (pw + 12) / Math.cos(.42));
  }

  // kind 'image': finished artwork from assets/ (o.src), already rotated and shadowed in the file,
  // so it is shown as-is: no pixelating, palette snapping, tape or extra shadow.
  async function renderImage(o, holder) {
    const img = await loadImg(o.src);
    img.className = 'clip-art clip-image'; img.alt = ''; img.draggable = false;
    if (o.r) img.style.transform = `rotate(${o.r}deg)`;   // optional tilt for flat artwork (e.g. the phone)
    // dither texture, cut to the artwork's own shape (its transparent areas stay clear). Drawn on a canvas, not a CSS mask,
    // so it also shows when the page is opened as a file. Strength: --obj-dither-strength in css/style.css
    const dith = document.createElement('canvas'); dith.className = 'clip-dither'; dith.setAttribute('aria-hidden', 'true');
    if (o.r) dith.style.transform = img.style.transform;
    const paintDither = () => {
      const w = img.offsetWidth, h = img.offsetHeight; if (!w || !h) return;
      const dpr = devicePixelRatio || 1, W = Math.round(w * dpr), H = Math.round(h * dpr), cell = Math.max(1, Math.round(2 * dpr));
      if (dith.width === W && dith.height === H) return;
      dith.width = W; dith.height = H;
      const c = dith.getContext('2d');
      for (let y = 0; y < H; y += cell * 4) for (let x = 0; x < W; x += cell * 4) {   // 4x4 ordered-dither tile: light dots on one diagonal, dark on the other
        c.fillStyle = '#FFFFFF'; c.fillRect(x, y, cell, cell); c.fillRect(x + cell * 2, y + cell * 2, cell, cell);
        c.fillStyle = '#000000'; c.fillRect(x + cell * 2, y, cell, cell); c.fillRect(x, y + cell * 2, cell, cell);
      }
      c.globalCompositeOperation = 'destination-in'; c.drawImage(img, 0, 0, W, H);   // keep dots only where the artwork is
    };
    new ResizeObserver(paintDither).observe(img);
    holder.replaceChildren(img, dith);
  }

  const DRAW = { news: drawNews, clip: drawClip, print: drawPrint, phone: drawPhone };
  const PAL = () => [...PAPER, LIME, LIME2, VIOLET, accent(), '#0b0816', '#251b4a', '#5a3f98', '#7A5C46'];
  async function renderObj(o, holder) {
    if (o.kind === 'image') return renderImage(o, holder);
    if (o.kind === 'placeholder') {                    // plain card with the headline, until the real artwork exists
      const card = document.createElement('div'); card.className = 'ph-card'; card.style.setProperty('--tilt', (o.r || 0) + 'deg');
      card.innerHTML = '<span class="ph-title"></span>';
      card.querySelector('.ph-title').textContent = o.hl;
      return holder.replaceChildren(card);
    }
    const { cv, c, w, h, pw, ph, W, H } = makeCanvas(o);
    TEXT = [];
    await DRAW[o.kind](o, c, w, h, pw, ph);
    const items = TEXT;
    quantize(c, W, H, PAL(), 20);
    dimsW = W;
    holder.replaceChildren(cv, textLayer(items, w, h, o.r));
  }

  function build(onPick) {
    const cv = document.getElementById('tableCanvas');
    paint(cv, true, TABLE_LIGHT);
    if (!build.bound) { build.bound = true; addEventListener('resize', () => paint(cv, true, TABLE_LIGHT)); }
    const wrapEl = document.getElementById('tableObjects');
    wrapEl.innerHTML = '';
    let queue;
    const fontsReady = Promise.all([document.fonts.load('16px "PP NeueBit"'), document.fonts.load('20px "Valeria Secret"'), document.fonts.load('16px "PP Cirka"')]);
    queue = fontsReady;
    HEADLINES.forEach((o) => {
      const { W, H } = dims(o);
      // two layouts: --lx/--ly/--lw = the wide table, --px/--py/--pw = phones held upright (o.p, % of a 9:16 table)
      const lw = W / PX, P = o.p || { x: o.x, y: o.y, w: lw };
      const pos = `--lx:${o.x}%;--ly:${o.y}%;--lw:${lw.toFixed(2)}%;--px:${P.x}%;--py:${P.y}%;--pw:${P.w}%;aspect-ratio:${W}/${H};--r:0deg;z-index:${o.z || 1};`;
      if (o.decor) {                                     // set dressing: not clickable, no hover
        const d = document.createElement('div'); d.className = 'obj-decor'; d.style.cssText = pos;
        d.innerHTML = '<div class="art-holder"></div>'; wrapEl.appendChild(d);
        queue = queue.then(() => renderObj(o, d.querySelector('.art-holder')));
        return;
      }
      const b = document.createElement('button');
      b.className = `obj obj-${o.kind} case-${o.id}` + (o.locked ? ' locked' : '');
      b.style.cssText = pos;
      b.innerHTML = `<div class="art-holder"></div><span class="tag">${o.locked ? `case sealed · ${o.year} · coming soon` : 'open the case →'}</span>`;
      b.setAttribute('aria-label', `${o.hl}${o.locked ? ' (locked)' : ''}`);
      b.onclick = () => (o.locked ? shake(b) : onPick(o.story));
      wrapEl.appendChild(b);
      queue = queue.then(() => renderObj(o, b.querySelector('.art-holder')));   // one at a time (they share the text recorder)
    });
  }
  function shake(el) {
    el.animate([{ translate: '0 0' }, { translate: '-6px 0' }, { translate: '6px 0' }, { translate: '-3px 0' }, { translate: '0 0' }], { duration: 300 });
  }
  return { build, paint };
})();

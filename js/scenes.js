/* Cutscene art: "realistic pixel art".
   Each scene is painted in greyscale on a small canvas (384×288) with lighting — light cones, glows,
   cast shadows, haze — then grain + a vignette are added and it's quantized with ordered (Bayer)
   dithering. CSS then maps the grey levels to the brand duotone (filter: url(#duotone)).

   Your own art: drop  assets/scenes/<scene-id>.jpg / .png / .webp  (drawn at 2800×2000, 7:5) and it
   replaces the drawing. Your colours are kept (no duotone); it's pixelated into ART.cell px squares, each
   snapped to one of the drawing's main colours (ART.dither turns soft edges into Bayer checker patterns of two of your colours). PIXELATE_IMAGES = false shows it as-is. */

const Scenes = (() => {
  const W = 384, H = 288;
  const PIXELATE_IMAGES = false;   // false = your scene files are shown exactly as drawn (you pixelate + dither them yourself)
  const LEVELS = 6;                                    // matches the 6-step discrete duotone filter
  const ART = { w: 2800, h: 2000, cell: 8, dither: true, soften: 1.5, ditherStrength: 1 };   // your scenes: 7:5; 8 px squares -> 350×250, each one of your drawing's main colours; dither = soft edges/shading become checker patterns (soften = how wide, in squares)

  /* ---------- tiny paint kit (v = 0 black … 1 white) ---------- */
  const G = (v, a = 1) => { const n = Math.max(0, Math.min(255, Math.round(v * 255))); return `rgba(${n},${n},${n},${a})`; };
  const rect = (c, x, y, w, h, v, a = 1) => { c.fillStyle = G(v, a); c.fillRect(x, y, w, h); };
  const poly = (c, pts, v, a = 1) => { c.fillStyle = typeof v === 'number' ? G(v, a) : v; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
  const ell = (c, x, y, rx, ry, v, a = 1, rot = 0) => { c.fillStyle = G(v, a); c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, Math.PI * 2); c.fill(); };
  const line = (c, x1, y1, x2, y2, v, w = 1, a = 1) => { c.strokeStyle = G(v, a); c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const vgrad = (c, x, y, w, h, v0, v1) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, G(v0)); g.addColorStop(1, G(v1)); c.fillStyle = g; c.fillRect(x, y, w, h); };
  // additive light
  const glow = (c, x, y, r, s = .5) => {
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, G(s)); g.addColorStop(.45, G(s * .35)); g.addColorStop(1, G(0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  };
  // a beam of light: polygon filled with a gradient that fades from (fx,fy) to (tx,ty)
  const beam = (c, pts, s, fx, fy, tx, ty) => {
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createLinearGradient(fx, fy, tx, ty); g.addColorStop(0, G(s)); g.addColorStop(1, G(0));
    poly(c, pts, g); c.restore();
  };
  // darken everything outside a pool of light
  const pool = (c, x, y, r0, r1, s = .75) => {
    const g = c.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${s})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  };
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // standing silhouette, feet at (x, y), height h
  function person(c, x, y, h, v, { lean = 0, hat = false, arms = true } = {}) {
    const u = h / 7.5, l = lean * u;
    ell(c, x + l, y - h + u * .55, u * .45, u * .55, v);                                     // head
    if (hat) { rect(c, x + l - u * .75, y - h + u * .1, u * 1.5, u * .18, v); rect(c, x + l - u * .45, y - h - u * .25, u * .9, u * .45, v); }
    rect(c, x + l * .8 - u * .15, y - h + u * 1, u * .3, u * .4, v);                          // neck
    poly(c, [[x + l * .8 - u * .95, y - h + u * 1.45], [x + l * .8 + u * .95, y - h + u * 1.45], [x + u * .7, y - h + u * 4.1], [x - u * .7, y - h + u * 4.1]], v);
    ell(c, x + l * .8, y - h + u * 1.55, u * .95, u * .35, v);                                 // shoulders
    if (arms) { poly(c, [[x + l * .8 - u * .95, y - h + u * 1.5], [x + l * .8 - u * .65, y - h + u * 1.5], [x - u * .8, y - h + u * 4.1], [x - u * 1.05, y - h + u * 4]], v);
                poly(c, [[x + l * .8 + u * .95, y - h + u * 1.5], [x + l * .8 + u * .65, y - h + u * 1.5], [x + u * .8, y - h + u * 4.1], [x + u * 1.05, y - h + u * 4]], v); }
    poly(c, [[x - u * .72, y - h + u * 4], [x + u * .72, y - h + u * 4], [x + u * .6, y], [x + u * .12, y], [x, y - h + u * 5], [x - u * .12, y], [x - u * .6, y]], v);   // legs
  }
  // seated silhouette seen from the side/back; hips at (x, y), facing: 1 right, -1 left, 0 = from behind
  function sitter(c, x, y, h, v, { face = 0, bow = 0 } = {}) {
    const u = h / 7.5;
    ell(c, x + face * u * .2 + bow * u * .4, y - u * 3.6 + bow * u * .3, u * .45, u * .55, v);
    poly(c, [[x - u * .9, y - u * 3], [x + u * .9, y - u * 3], [x + u * .75, y], [x - u * .75, y]], v);
    ell(c, x, y - u * 2.95, u * .95, u * .35, v);
    if (face) { poly(c, [[x - u * .6, y - u * .5], [x + u * .6, y - u * .6], [x + face * u * 2, y - u * .4], [x + face * u * 2, y + u * .3], [x - u * .6, y + u * .3]], v);
                rect(c, x + face * u * 1.65 - u * .25, y, u * .5, u * 2, v); }
    else { rect(c, x - u * .7, y, u * .55, u * 2, v); rect(c, x + u * .15, y, u * .55, u * 2, v); }
  }
  // leafy silhouette made of many small blobs
  function foliage(c, x, y, rx, ry, v, seed, n = 60) {
    const R = rng(seed);
    for (let i = 0; i < n * 4; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()); ell(c, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 1.5 + R() * 4.5, 1 + R() * 3.5, v + (R() - .5) * .04, 1, R() * 3); }
    for (let i = 0; i < n / 3; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * .6; ell(c, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 5 + R() * 6, 4 + R() * 5, v); }   // dense core
  }
  function tree(c, x, y, s, v, seed) {
    poly(c, [[x - 3 * s, y], [x + 3 * s, y], [x + 2 * s, y - 40 * s], [x - 2 * s, y - 40 * s]], v);
    line(c, x, y - 30 * s, x - 18 * s, y - 52 * s, v, 2 * s); line(c, x, y - 34 * s, x + 16 * s, y - 56 * s, v, 2 * s);
    foliage(c, x, y - 62 * s, 34 * s, 26 * s, v, seed, 70);
  }

  /* ---------- post: grain, vignette, Bayer dither ---------- */
  const BAYER = (() => { let m = [[0]]; for (let n = 1; n < 8; n *= 2) m = [...m.map((r) => [...r.map((v) => 4 * v), ...r.map((v) => 4 * v + 2)]), ...m.map((r) => [...r.map((v) => 4 * v + 3), ...r.map((v) => 4 * v + 1)])]; return m.map((r) => r.map((v) => (v + .5) / 64)); })();
  function finish(cv, { vignette = .45, grain = .03, gamma = 1, levels = true } = {}) {
    const c = cv.getContext('2d'), img = c.getImageData(0, 0, W, H), d = img.data, R = rng(99);
    let lo = 0, hi = 1;
    if (levels === 'auto') {                                  // for user images: stretch contrast
      const hist = new Array(256).fill(0);
      for (let i = 0; i < d.length; i += 4) hist[Math.round(.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2])]++;
      let acc = 0; const N = W * H; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc < N * .02) lo = i / 255; if (acc < N * .98) hi = i / 255; }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4;
      let L = (.3 * d[o] + .59 * d[o + 1] + .11 * d[o + 2]) / 255;
      L = Math.max(0, (L - lo) / Math.max(.05, hi - lo));
      if (gamma !== 1) L = Math.pow(L, gamma);
      const dx = x / W - .5, dy = y / H - .5;
      L *= 1 - vignette * (dx * dx + dy * dy) * 2.2;
      L += (R() - .5) * grain;
      const q = Math.max(0, Math.min(LEVELS - 1, Math.floor(L * (LEVELS - 1) + BAYER[y & 7][x & 7])));
      d[o] = d[o + 1] = d[o + 2] = Math.round(((q + .5) / LEVELS) * 255); d[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    return cv;
  }

  /* ---------- the scenes ---------- */
  const draw = {
    // 1990, downtown West Memphis on a Saturday — storefronts in afternoon sun
    downtown(c) {
      const R = rng(3);
      vgrad(c, 0, 0, W, 120, .95, .8);
      [[0, 52, .62], [60, 40, .6], [150, 60, .64], [230, 34, .6], [300, 50, .62]].forEach(([x, y, v]) => rect(c, x, y, 90, 140, v));
      const B = [[0, 92, 60, .42], [92, 176, 86, .55], [176, 262, 48, .4], [262, 336, 78, .5], [336, 384, 62, .44]];
      B.forEach(([x0, x1, top, v]) => {
        rect(c, x0, top, x1 - x0, 215 - top, v);
        for (let y = top + 6; y < 165; y += 4) rect(c, x0, y, x1 - x0, 1, v - .05);              // brick courses
        rect(c, x0, top - 6, x1 - x0, 7, v - .14); rect(c, x0, top - 7, x1 - x0, 1, v + .2);     // cornice
        for (let wx = x0 + 9; wx < x1 - 16; wx += 22) for (let wy = top + 14; wy < 150; wy += 30) {
          rect(c, wx - 1, wy - 1, 14, 22, v + .18); vgrad(c, wx, wy, 12, 20, .2, .5); rect(c, wx, wy + 9, 12, 1, v + .1); rect(c, wx - 2, wy + 20, 16, 2, v + .25);
          poly(c, [[wx + 2, wy + 18], [wx + 6, wy], [wx + 9, wy], [wx + 5, wy + 18]], .9, .25);   // glass glint
        }
        poly(c, [[x0 + 2, 158], [x1 - 2, 158], [x1 + 4, 172], [x0 - 4, 172]], v - .2);           // awning
        for (let ax = x0; ax < x1; ax += 8) poly(c, [[ax, 158], [ax + 4, 158], [ax + 5, 172], [ax + 1, 172]], v - .1);
        vgrad(c, x0 + 4, 174, x1 - x0 - 8, 41, .18, .32);                                        // shop glass
        poly(c, [[x0 + 10, 214], [x0 + 22, 174], [x0 + 34, 174], [x0 + 22, 214]], .95, .18);
        rect(c, x0 + (x1 - x0) / 2 - 7, 182, 14, 33, .1);                                         // door
      });
      rect(c, 0, 215, W, 18, .74); rect(c, 0, 232, W, 2, .45); vgrad(c, 0, 234, W, 54, .5, .62);  // sidewalk, curb, street
      for (let x = 10; x < W; x += 48) rect(c, x, 262, 24, 2, .9);
      poly(c, [[0, 215], [W, 215], [W, 232], [0, 232]], 0, .18);                                 // building shadow on sidewalk
      [62, 206, 330].forEach((x) => { rect(c, x, 140, 2, 84, .14); ell(c, x + 1, 138, 5, 4, .9); rect(c, x - 3, 221, 8, 3, .14); });
      tree(c, 150, 222, .9, .26, 7);
      foliage(c, 150, 166, 26, 14, .38, 8, 25);                                                   // sunlit top of the tree
      person(c, 112, 228, 30, .1); person(c, 122, 229, 32, .12, { lean: .2 }); person(c, 280, 230, 31, .1);
      for (let i = 0; i < 40; i++) rect(c, R() * W, 234 + R() * 54, 1 + R() * 3, 1, .4);
      beam(c, [[0, 0], [170, 0], [384, 200], [384, 288], [250, 288]], .14, 0, 0, 300, 260);
      return { vignette: .3 };
    },

    // golden hour, three friends on a bench, the cassette changes hands
    park(c) {
      vgrad(c, 0, 0, W, 170, .7, .97);
      glow(c, 240, 150, 160, .55);
      foliage(c, 192, 165, 230, 14, .42, 2, 140);                                                // far treeline
      vgrad(c, 0, 168, W, 120, .5, .26);
      const R = rng(5); for (let i = 0; i < 500; i++) { const x = R() * W, y = 170 + R() * 118; line(c, x, y, x + (R() - .5) * 2, y - 2 - R() * 3, .2 + R() * .25, 1); }
      // long shadows toward the viewer
      poly(c, [[135, 226], [255, 226], [300, 288], [80, 288]], 0, .35);
      // bench + friends
      rect(c, 130, 206, 124, 6, .08); rect(c, 136, 212, 4, 16, .06); rect(c, 244, 212, 4, 16, .06);
      for (let i = 0; i < 3; i++) rect(c, 130, 182 + i * 7, 124, 4, .08);
      sitter(c, 160, 208, 60, .05, { face: 0 }); sitter(c, 192, 208, 64, .04, { face: 0, bow: .5 }); sitter(c, 224, 208, 58, .05, { face: 0 });
      rect(c, 180, 186, 10, 6, .85); rect(c, 182, 188, 2, 2, .2); rect(c, 186, 188, 2, 2, .2);    // the cassette
      // rim light around the silhouettes (sun is behind them)
      [[160, 168], [192, 162], [224, 170]].forEach(([x, y]) => ell(c, x, y - 4, 6, 2, .95, .5));
      // framing trees, dark against the sky
      tree(c, 30, 290, 2.4, .05, 11); tree(c, 360, 290, 2.6, .06, 13);
      foliage(c, 20, 30, 90, 60, .05, 17, 140); foliage(c, 370, 40, 90, 70, .06, 19, 140);
      return { vignette: .55 };
    },

    // night: escaping into books under a desk lamp; moonlight through the blinds
    bedroom(c) {
      vgrad(c, 0, 0, W, 205, .16, .11); vgrad(c, 0, 205, W, 83, .1, .06);
      for (let y = 210; y < H; y += 9) rect(c, 0, y, W, 1, .05);
      rect(c, 268, 40, 84, 104, .1); vgrad(c, 272, 44, 76, 96, .7, .45);                      // window
      for (let y = 46; y < 140; y += 6) rect(c, 272, y, 76, 3, .12);                           // blinds
      beam(c, [[272, 140], [348, 140], [260, 288], [120, 288]], .12, 300, 140, 200, 288);          // moonlight
      for (let i = 0; i < 8; i++) { const y0 = 230 + i * 7; poly(c, [[150 - i * 10, y0], [250 - i * 10, y0], [244 - i * 10, y0 + 3], [144 - i * 10, y0 + 3]], .6, .35); }   // blind stripes on the floor
      rect(c, 40, 46, 52, 72, .2); poly(c, [[70, 56], [56, 84], [68, 82], [60, 106], [80, 74], [68, 76], [76, 56]], .32);   // band poster
      rect(c, 104, 60, 40, 54, .17); ell(c, 124, 84, 12, 12, .24);                              // second poster
      // desk, books, notebook
      rect(c, 150, 190, 168, 7, .2); rect(c, 156, 197, 5, 70, .06); rect(c, 308, 197, 5, 70, .06);
      rect(c, 170, 172, 42, 7, .5); rect(c, 172, 165, 38, 7, .62); rect(c, 168, 158, 40, 7, .42); rect(c, 174, 151, 30, 7, .56);
      poly(c, [[218, 189], [262, 189], [258, 182], [222, 182]], .9); for (let i = 0; i < 4; i++) rect(c, 224, 184 + i, 30, .5, .5);
      // lamp + its light
      rect(c, 286, 186, 18, 4, .1); line(c, 295, 186, 280, 146, .1, 2); poly(c, [[262, 150], [292, 136], [298, 146], [272, 160]], .1);
      beam(c, [[266, 156], [294, 144], [312, 192], [190, 192]], .28, 284, 150, 240, 196);
      glow(c, 262, 176, 150, .34); glow(c, 250, 186, 60, .2);
      // the reader, back to us
      sitter(c, 238, 214, 72, .03, { face: 0, bow: .6 }); rect(c, 214, 214, 48, 6, .03); rect(c, 216, 220, 4, 50, .03); rect(c, 256, 220, 4, 50, .03);
      ell(c, 238, 168, 10, 2, .7, .4);                                                          // lamplight on hair
      // bed in the dark foreground
      poly(c, [[0, 236], [118, 236], [128, 288], [0, 288]], .04); rect(c, 0, 226, 60, 12, .08);
      return { vignette: .6 };
    },

    // the library: aisles of shelves, people turning to stare
    library(c) {
      const R = rng(21), vx = 192, vy = 128;
      vgrad(c, 0, 0, W, H, .3, .18);
      rect(c, 168, 56, 48, 104, .95); rect(c, 190, 56, 3, 104, .4); rect(c, 168, 100, 48, 3, .4);   // far window
      glow(c, 192, 108, 120, .4);
      beam(c, [[168, 160], [216, 160], [290, 288], [100, 288]], .25, 192, 160, 192, 288);
      const shelf = (side) => {
        const x0 = side < 0 ? 0 : W, xe = vx + side * 34;
        const top = (x) => 14 + (Math.abs(x - x0) / Math.abs(xe - x0)) * (vy - 64 - 14);
        const bot = (x) => 270 - (Math.abs(x - x0) / Math.abs(xe - x0)) * (270 - vy - 36);
        poly(c, [[x0, 10], [xe, vy - 64], [xe, vy + 36], [x0, 274]], .12);
        for (let k = 0; k < 6; k++) {
          for (let x = x0; side < 0 ? x < xe : x > xe;) {
            const t = Math.abs(x - x0) / Math.abs(xe - x0), w = (8 - 6 * t) * (.6 + R() * .6);
            const yT = top(x) + (bot(x) - top(x)) * (k / 6), yB = top(x) + (bot(x) - top(x)) * ((k + 1) / 6) - 2 * (1 - t);
            const hgt = (yB - yT) * (.65 + R() * .3);
            rect(c, side < 0 ? x : x - w, yB - hgt, w - (1 - t) * .8, hgt, .14 + R() * .3);
            x -= side * w;   // left shelf runs rightward, right shelf leftward
          }
          line(c, x0, top(x0) + (bot(x0) - top(x0)) * ((k + 1) / 6), xe, top(xe) + (bot(xe) - top(xe)) * ((k + 1) / 6), .05, 2 - k * .2);
        }
      };
      shelf(-1); shelf(1);
      [[192, 30], [192, 62], [192, 86]].forEach(([x, y], i) => { line(c, x, 0, x, y, .1, 1); ell(c, x, y + 2, 7 - i * 2, 3 - i * .7, .9); glow(c, x, y + 6, 46 - i * 10, .35); });
      // reading table and the people who've noticed you
      poly(c, [[120, 236], [264, 236], [300, 270], [84, 270]], .08); rect(c, 84, 270, 216, 6, .04);
      [[110, 236, 1], [150, 232, 1], [236, 232, -1], [276, 236, -1]].forEach(([x, y, f]) => sitter(c, x, y, 66, .03, { face: 0 }));
      [[110, 205], [150, 201], [236, 201], [276, 205]].forEach(([x, y]) => { rect(c, x - 3, y, 2, 1, 1); rect(c, x + 2, y, 2, 1, 1); });   // eyes
      person(c, 172, 170, 40, .03); person(c, 212, 168, 38, .03, { lean: -.3 });
      [[172, 136], [212, 134]].forEach(([x, y]) => { rect(c, x - 2, y, 1, 1, 1); rect(c, x + 1, y, 1, 1, 1); });
      return { vignette: .55 };
    },

    // May 1993: the TV is the only light in the house
    news(c) {
      const R = rng(31);
      vgrad(c, 0, 0, W, H, .07, .04);
      rect(c, 26, 40, 60, 80, .1); for (let y = 42; y < 118; y += 5) rect(c, 28, y, 56, 2, .14);   // window blinds, faint
      beam(c, [[214, 112], [314, 112], [384, 288], [130, 288]], .28, 264, 140, 264, 288);
      rect(c, 206, 98, 116, 84, .14); rect(c, 206, 98, 116, 2, .3); rect(c, 230, 182, 70, 30, .1);   // CRT on its stand
      rect(c, 216, 106, 84, 66, .82);
      rect(c, 216, 148, 84, 12, .15); for (let i = 0; i < 6; i++) rect(c, 220 + i * 13, 152, 8 + (i % 3) * 2, 3, .9);
      rect(c, 216, 106, 40, 9, .2); rect(c, 220, 109, 30, 3, .95);                                 // BREAKING tag
      rect(c, 262, 118, 30, 26, .45); ell(c, 277, 128, 6, 7, .2); rect(c, 270, 134, 14, 10, .2);    // photo on screen
      for (let y = 106; y < 172; y += 2) rect(c, 216, y, 84, 1, 0, .12);                            // scanlines
      for (let i = 0; i < 70; i++) rect(c, 216 + R() * 82, 106 + R() * 64, 1, 1, R() > .5 ? 1 : .3);
      rect(c, 304, 108, 12, 50, .2); ell(c, 310, 118, 3, 3, .35); ell(c, 310, 130, 3, 3, .35);
      glow(c, 258, 138, 190, .42);
      // family on the couch, from behind, rim-lit by the screen
      poly(c, [[24, 214], [300, 214], [312, 288], [12, 288]], .03); ell(c, 160, 216, 150, 14, .03);
      [[90, 176, 1.5], [158, 170, 1.6], [214, 190, 1.1]].forEach(([x, y, s]) => {
        ell(c, x, y, 13 * s, 16 * s, .02); poly(c, [[x - 26 * s, y + 18 * s], [x + 26 * s, y + 18 * s], [x + 30 * s, 216], [x - 30 * s, 216]], .02);
        ell(c, x + 4 * s, y - 12 * s, 8 * s, 3 * s, .6, .6); ell(c, x + 12 * s, y - 2 * s, 2 * s, 9 * s, .45, .45);   // rim light from the TV
      });
      return { vignette: .7, grain: .05 };
    },

    // the investigation board — strings, clippings, one lamp
    police(c) {
      const R = rng(41);
      vgrad(c, 0, 0, W, H, .3, .2);
      c.save(); c.translate(192, 124); c.scale(1.4, 1.4); c.translate(-192, -124);                    // zoomed in on the evidence board
      rect(c, 36, 22, 312, 196, .1); rect(c, 42, 28, 300, 184, .34);                                  // corkboard
      for (let i = 0; i < 260; i++) rect(c, 42 + R() * 300, 28 + R() * 184, 1, 1, .28);
      rect(c, 136, 32, 112, 22, .92); rect(c, 146, 38, 92, 3, .2); rect(c, 160, 45, 64, 3, .2);       // header clipping
      const pins = [];
      const card = (x, y, w, h, rot, v, kind) => {
        c.save(); c.translate(x, y); c.rotate(rot);
        rect(c, -w / 2 + 2, -h / 2 + 2, w, h, 0, .35); rect(c, -w / 2, -h / 2, w, h, v);
        if (kind === 'photo') { rect(c, -w / 2 + 3, -h / 2 + 3, w - 6, h - 9, .25); ell(c, 0, -h / 2 + h * .38, w * .14, h * .17, .5); poly(c, [[-w * .25, h / 2 - 6], [w * .25, h / 2 - 6], [w * .15, -h * .02], [-w * .15, -h * .02]], .45); }
        else for (let ly = -h / 2 + 5; ly < h / 2 - 3; ly += 4) rect(c, -w / 2 + 4, ly, (w - 8) * (.5 + R() * .5), 1.5, .4);
        c.restore(); ell(c, x, y - h / 2 + 3, 2, 2, .95); pins.push([x, y - h / 2 + 3]);
      };
      [[80, 76, 46, 34, -.08, .9, 'text'], [92, 140, 38, 46, .06, .85, 'photo'], [76, 190, 50, 30, -.04, .88, 'text'],
       [150, 100, 40, 50, .05, .85, 'photo'], [158, 168, 54, 40, -.06, .92, 'text'], [218, 120, 36, 44, -.04, .8, 'photo'],
       [226, 182, 46, 34, .08, .9, 'text'], [292, 76, 52, 40, .05, .9, 'text'], [300, 148, 40, 50, -.07, .85, 'photo'], [304, 198, 44, 26, .03, .9, 'text']]
        .forEach((a) => card(...a));
      [[0, 4], [4, 5], [5, 8], [3, 7], [1, 6], [2, 4], [6, 9], [3, 5], [0, 7], [8, 9], [1, 3]].forEach(([a, b]) => line(c, ...pins[a], ...pins[b], .06, 1));
      beam(c, [[0, 0], [90, 0], [260, 288], [120, 288]], .16, 0, 0, 200, 288);                        // window light
      pool(c, 190, 120, 60, 240, .72);                                                                 // lamp pool
      glow(c, 190, 120, 130, .18);
      rect(c, 0, 244, 250, 44, .05); ell(c, 120, 244, 16, 4, .4, .5);                                  // desk edge
      c.restore();
      return { vignette: .5 };
    },

    // the verdict: shafts of light through tall windows
    court(c) {
      vgrad(c, 0, 0, W, H, .42, .3);
      [56, 168, 280].forEach((x) => { c.fillStyle = G(.97); c.beginPath(); c.moveTo(x, 130); c.lineTo(x, 44); c.arc(x + 24, 44, 24, Math.PI, 0); c.lineTo(x + 48, 130); c.fill(); rect(c, x + 23, 22, 2, 108, .5); rect(c, x, 86, 48, 2, .5); });
      [56, 168, 280].forEach((x) => beam(c, [[x, 40], [x + 48, 40], [x + 140, 288], [x + 60, 288]], .22, x + 24, 60, x + 100, 288));
      rect(c, 0, 132, W, 70, .22); for (let x = 0; x < W; x += 24) rect(c, x, 132, 1, 70, .16);
      ell(c, 192, 108, 16, 16, .7); ell(c, 192, 108, 11, 11, .45);                                      // seal
      rect(c, 120, 140, 144, 64, .13); rect(c, 116, 136, 152, 6, .2); for (let x = 128; x < 260; x += 22) rect(c, x, 148, 14, 50, .1);
      person(c, 192, 176, 70, .04, { arms: false });
      rect(c, 6, 166, 100, 40, .12); for (let i = 0; i < 6; i++) { ell(c, 18 + i * 16, 156, 6, 7, .06); ell(c, 24 + i * 16, 168, 6, 7, .07); }   // jury
      vgrad(c, 0, 204, W, 84, .36, .26);
      rect(c, 140, 238, 110, 8, .07); rect(c, 146, 246, 4, 30, .05); rect(c, 240, 246, 4, 30, .05);
      sitter(c, 196, 246, 54, .02, { face: 0, bow: .4 });
      glow(c, 196, 214, 40, .2);
      return { vignette: .55 };
    },

    // level 3 backdrop: a suburban street at night
    road(c) {
      const R = rng(51);
      vgrad(c, 0, 0, W, 150, .02, .1);
      const house = (x, y, w, h, v) => {
        rect(c, x, y, w, h, v); poly(c, [[x - 6, y], [x + w / 2, y - h * .55], [x + w + 6, y]], v - .05);
        line(c, x - 6, y, x + w / 2, y - h * .55, .32, 1); line(c, x + w / 2, y - h * .55, x + w + 6, y, .32, 1);
        for (let i = 0; i < Math.floor(w / 22); i++) { const lit = R() > .45; rect(c, x + 6 + i * 22, y + h * .3, 10, 12, lit ? .8 : .12); if (lit) glow(c, x + 11 + i * 22, y + h * .3 + 6, 22, .16); }
      };
      house(6, 120, 92, 64, .17); house(110, 132, 54, 40, .14); house(290, 122, 88, 62, .16); house(244, 136, 40, 34, .12);
      foliage(c, 220, 128, 30, 16, .06, 52, 50);
      poly(c, [[176, 150], [208, 150], [384, 288], [0, 288]], .16);                                       // road
      for (let i = 0; i < 9; i++) { const t = i / 9, t2 = (i + .45) / 9; poly(c, [[192 - 1 - t * 4, 150 + t * t * 138], [192 + 1 + t * 4, 150 + t * t * 138], [192 + 1 + t2 * 4, 150 + t2 * t2 * 138], [192 - 1 - t2 * 4, 150 + t2 * t2 * 138]], .45); }
      poly(c, [[0, 186], [176, 150], [170, 150], [0, 176]], .24); poly(c, [[384, 186], [208, 150], [214, 150], [384, 176]], .24);
      [[60, 178, 1], [128, 160, .6], [330, 180, 1], [262, 160, .6]].forEach(([x, y, s]) => {
        rect(c, x, y - 70 * s, 2 * s, 70 * s, .08); ell(c, x + 1, y - 70 * s, 4 * s, 2 * s, .95);
        glow(c, x + 1, y - 66 * s, 44 * s, .4); beam(c, [[x - 2, y - 68 * s], [x + 4, y - 68 * s], [x + 30 * s, y + 10 * s], [x - 26 * s, y + 10 * s]], .18, x, y - 68 * s, x, y + 10 * s);
      });
      foliage(c, 30, 200, 60, 20, .04, 53, 90); foliage(c, 360, 205, 60, 22, .04, 54, 90);
      glow(c, 186, 150, 12, .7); glow(c, 198, 150, 12, .7);                                               // headlights in the distance
      ell(c, 186, 150, 2, 1, 1); ell(c, 198, 150, 2, 1, 1);
      return { vignette: .5 };
    },

    // the charts: a spotlight, a crowd, phones in the air
    stage(c) {
      const R = rng(61);
      rect(c, 0, 0, W, H, .03);
      for (let i = 0; i < 12; i++) { const h = 30 + i * 9 + R() * 10; rect(c, 20 + i * 30, 170 - h, 18, h, .13 + i * .01); }   // chart bars on the LED wall
      beam(c, [[176, 0], [208, 0], [282, 214], [102, 214]], .5, 192, 0, 192, 214);
      for (let i = 0; i < 30; i++) glow(c, 110 + R() * 170, 30 + R() * 170, 10 + R() * 14, .05);              // haze
      ell(c, 192, 214, 90, 14, .6);
      person(c, 192, 212, 96, .62); poly(c, [[192, 120], [200, 128], [196, 212], [188, 212]], .45);             // lit performer
      line(c, 210, 212, 206, 150, .3, 1.5); ell(c, 205, 148, 3, 3, .7);                                          // mic
      rect(c, 0, 212, W, 8, .1);
      for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) {
        const x = i * 26 + (row % 2) * 13 + R() * 6, y = 238 + row * 20;
        ell(c, x, y, 9, 11, .01); poly(c, [[x - 18, y + 12], [x + 18, y + 12], [x + 22, 300], [x - 22, 300]], .01);
        if (R() > .7) { line(c, x + 8, y + 10, x + 14, y - 22, .01, 4); rect(c, x + 11, y - 30, 6, 9, .95); glow(c, x + 14, y - 26, 10, .25); }
      }
      return { vignette: .45 };
    },

    // flashback: Sunday light through a church window
    church(c) {
      const R = rng(71);
      vgrad(c, 0, 0, W, H, .1, .06);
      c.fillStyle = G(.95); c.beginPath(); c.moveTo(146, 168); c.lineTo(146, 76); c.arc(192, 76, 46, Math.PI, 0); c.lineTo(238, 168); c.fill();
      rect(c, 190, 32, 4, 136, .1); rect(c, 146, 110, 92, 4, .1); ell(c, 192, 70, 14, 14, .1); ell(c, 192, 70, 10, 10, .95);
      for (let i = 0; i < 6; i++) rect(c, 152 + i * 15, 118, 2, 50, .3);
      beam(c, [[146, 60], [238, 60], [330, 288], [54, 288]], .3, 192, 100, 192, 288);
      for (let i = 0; i < 70; i++) { const y = 120 + R() * 160, s = (y - 60) / 228; rect(c, 192 + (R() - .5) * (92 + s * 180), y, 1, 1, .95); }   // dust
      for (let r = 0; r < 5; r++) { const y = 180 + r * 22, w = 120 + r * 14;
        rect(c, 0, y, w, 9, .05); rect(c, 0, y, w, 2, .3); rect(c, W - w, y, w, 9, .05); rect(c, W - w, y, w, 2, .3); }
      rect(c, 150, 236, 84, 8, .04); sitter(c, 186, 236, 44, .02, { face: 0, bow: .7 });          // a kid alone in the light
      return { vignette: .6 };
    },

    // the letter to a 14-year-old self
    letter(c) {
      const R = rng(81);
      vgrad(c, 0, 0, W, H, .52, .32);
      for (let i = 0; i < 26; i++) line(c, 0, i * 11 + R() * 4, W, i * 11 + 40 + R() * 6, .4, 1, .4);
      c.save(); c.translate(178, 150); c.rotate(-.32);
      rect(c, -78, -92, 156, 196, 0, .35); rect(c, -84, -100, 156, 196, .93);
      for (let ly = -82; ly < 80; ly += 12) { let x = -72; while (x < 56 - (ly > 60 ? 50 : 0)) { const w = 4 + R() * 16; rect(c, x, ly + R() * 2, w, 2, .35); x += w + 3 + R() * 4; } }
      c.restore();
      c.save(); c.translate(290, 168); c.rotate(.42); rect(c, -64, -3, 128, 6, .08); rect(c, -64, -3, 128, 1.5, .4); poly(c, [[-64, -3], [-78, 0], [-64, 3]], .6); c.restore();
      const crumple = (x, y, r, seed) => { const Q = rng(seed); ell(c, x + 6, y + 6, r, r * .8, 0, .3);
        for (let i = 0; i < 14; i++) { const a = Q() * 6.28, b = a + .8 + Q(); poly(c, [[x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r * .85], [x + Math.cos(b) * r, y + Math.sin(b) * r * .85]], .7 + Q() * .28); } };
      crumple(268, 56, 26, 3); crumple(334, 112, 22, 4);
      ell(c, 92, 50, 22, 14, .07); rect(c, 74, 26, 36, 26, .1); ell(c, 92, 26, 18, 6, .16); ell(c, 84, 34, 3, 10, .45, .5);   // ink bottle
      rect(c, 0, 0, 34, H, .1); for (let y = 10; y < H; y += 40) rect(c, 0, y, 34, 3, .3);                          // book spines
      glow(c, 120, 60, 260, .22);
      return { vignette: .5 };
    },

    // the video: down the pole, into the flames
    hell(c) {
      const R = rng(91);
      vgrad(c, 0, 0, W, H, .04, .2);
      glow(c, 192, 300, 260, .55);
      for (let layer = 0; layer < 4; layer++) {
        const v = .18 + layer * .14, base = 288, amp = 70 + layer * 30;
        const pts = [[0, base]]; for (let x = 0; x <= W; x += 12) pts.push([x, base - amp * (.3 + R() * .7) * (layer % 2 ? 1 : .8)]);
        pts.push([W, base]); poly(c, pts, v, .8);
      }
      rect(c, 189, 0, 7, 250, .78); rect(c, 189, 0, 2, 250, .95);                                    // the pole
      poly(c, [[184, 96], [204, 96], [210, 150], [196, 168], [180, 150]], .03); ell(c, 194, 86, 8, 10, .03);
      line(c, 186, 104, 191, 74, .03, 4); line(c, 202, 104, 194, 70, .03, 4);                         // arms up the pole
      line(c, 184, 150, 166, 184, .03, 5); line(c, 204, 150, 196, 190, .03, 5);
      ell(c, 194, 80, 9, 2, .8, .6);                                                                    // rim light
      // the throne below
      rect(c, 270, 176, 70, 80, .02); rect(c, 280, 150, 50, 30, .02); poly(c, [[284, 150], [278, 128], [292, 146]], .02); poly(c, [[326, 150], [332, 128], [318, 146]], .02);
      poly(c, [[296, 120], [302, 108], [306, 116], [310, 104], [314, 116], [318, 108], [324, 120]], .9); glow(c, 310, 114, 22, .35);   // the crown
      for (let i = 0; i < 40; i++) rect(c, R() * W, 120 + R() * 160, 1, 2, .95);                    // embers
      return { vignette: .45 };
    },

    // 1979 dorm room: a D&D game around a desk lamp, dice and a map
    dorm(c) {
      const R = rng(101);
      vgrad(c, 0, 0, W, H, .14, .07);
      rect(c, 0, 0, W, 150, .12); for (let x = 0; x < W; x += 24) rect(c, x, 0, 1, 150, .09);     // cinderblock wall
      for (let y = 0; y < 150; y += 12) rect(c, 0, y, W, 1, .09);
      rect(c, 40, 30, 46, 60, .22); rect(c, 44, 34, 38, 52, .3); poly(c, [[50, 80], [63, 40], [76, 80]], .18);   // fantasy poster
      rect(c, 300, 24, 56, 78, .1); vgrad(c, 304, 28, 48, 70, .4, .25);                              // night window
      // the table
      poly(c, [[70, 196], [314, 196], [350, 262], [34, 262]], .2);
      poly(c, [[130, 206], [250, 206], [262, 240], [118, 240]], .72);                                 // the map
      for (let i = 0; i < 9; i++) line(c, 134 + i * 14, 208, 128 + i * 15, 238, .45, 1, .6);
      for (let i = 0; i < 3; i++) line(c, 128, 214 + i * 9, 254, 214 + i * 9, .45, 1, .6);
      [[176, 224], [200, 218], [222, 230]].forEach(([x, y]) => { rect(c, x - 2, y - 8, 4, 8, .1); ell(c, x, y - 10, 2.5, 2.5, .1); });   // minis
      [[96, 232], [276, 226], [290, 238]].forEach(([x, y]) => poly(c, [[x, y - 6], [x + 6, y - 2], [x + 5, y + 5], [x - 5, y + 5], [x - 6, y - 2]], .9));   // dice
      rect(c, 172, 160, 4, 38, .1); poly(c, [[160, 150], [190, 150], [196, 164], [154, 164]], .12);   // lamp
      beam(c, [[156, 164], [194, 164], [270, 250], [80, 250]], .3, 175, 164, 175, 250);
      glow(c, 176, 200, 130, .3);
      // players around the table
      [[60, 236, .02], [324, 236, .02]].forEach(([x, y, v]) => sitter(c, x, y, 76, v, { face: 0 }));
      sitter(c, 120, 200, 56, .03, { face: 0, bow: .3 }); sitter(c, 250, 200, 56, .03, { face: 0 });
      sitter(c, 186, 290, 96, .01, { face: 0, bow: .4 });                                              // you, back to us
      for (let i = 0; i < 20; i++) rect(c, R() * W, R() * 150, 1, 1, .2);
      return { vignette: .6 };
    },

    // the steam tunnels under campus: pipes, one bulb, a flashlight beam coming round the corner
    tunnels(c) {
      const vx = 192, vy = 132;
      vgrad(c, 0, 0, W, H, .06, .03);
      poly(c, [[0, 0], [W, 0], [vx + 40, vy - 30], [vx - 40, vy - 30]], .1);                          // ceiling
      poly(c, [[0, H], [W, H], [vx + 40, vy + 30], [vx - 40, vy + 30]], .08);                         // floor
      poly(c, [[0, 0], [vx - 40, vy - 30], [vx - 40, vy + 30], [0, H]], .07);                         // walls
      poly(c, [[W, 0], [vx + 40, vy - 30], [vx + 40, vy + 30], [W, H]], .07);
      rect(c, vx - 40, vy - 30, 80, 60, .02);                                                          // far dark
      // pipes running toward the vanishing point
      [[-1, 40, 10], [-1, 70, 6], [1, 30, 12], [1, 64, 7], [1, 96, 5]].forEach(([s, y0, w]) => {
        const x0 = s < 0 ? 0 : W, x1 = vx + s * 40, y1 = vy - 30 + (y0 / H) * 60;
        poly(c, [[x0, y0], [x1, y1], [x1, y1 + w * .25], [x0, y0 + w]], .3);
        line(c, x0, y0 + 1, x1, y1, .55, 1, .7);
      });
      for (let i = 0; i < 6; i++) { const t = i / 6, x = 0 + (vx - 40) * t; rect(c, x, 40 * (1 - t) + (vy - 26) * t, 2, 14 * (1 - t) + 3, .4); }   // pipe brackets
      ell(c, vx, vy - 24, 3, 3, .9); glow(c, vx, vy - 20, 60, .35);                                  // lone bulb
      // flashlight from the right corridor
      beam(c, [[W, 150], [W, 200], [120, 288], [40, 288]], .32, W, 175, 80, 288);
      glow(c, W - 6, 176, 40, .5);
      // you, crouched against the wall
      sitter(c, 80, 250, 70, .01, { face: 0, bow: .8 });
      for (let i = 0; i < 8; i++) glow(c, 150 + i * 20, 230 - i * 6, 26, .04);                         // steam
      return { vignette: .7, grain: .05 };
    },

    // a bus station at night: benches, a newsstand, your photo on every front page
    station(c) {
      const R = rng(111);
      vgrad(c, 0, 0, W, H, .2, .1);
      for (let i = 0; i < 4; i++) { rect(c, 30 + i * 90, 0, 40, 8, .7); glow(c, 50 + i * 90, 10, 50, .25); }   // ceiling lights
      rect(c, 0, 60, W, 96, .16); for (let x = 0; x < W; x += 64) rect(c, x, 60, 3, 96, .1);           // glass wall
      vgrad(c, 0, 66, W, 84, .3, .18);
      rect(c, 220, 70, 120, 28, .05); for (let i = 0; i < 4; i++) rect(c, 228, 76 + i * 5, 50 + R() * 50, 2, .8);   // departures board
      rect(c, 0, 156, W, 132, .22); for (let y = 170; y < H; y += 16) rect(c, 0, y, W, 1, .15);        // floor
      // newsstand, same front page over and over
      rect(c, 26, 150, 120, 80, .08); rect(c, 26, 146, 120, 6, .3);
      for (let i = 0; i < 4; i++) { const x = 32 + i * 28; rect(c, x, 158, 24, 32, .85); rect(c, x + 2, 160, 20, 3, .2); rect(c, x + 6, 166, 12, 12, .35); ell(c, x + 12, 170, 3, 4, .15); }
      for (let i = 0; i < 4; i++) { const x = 32 + i * 28; rect(c, x, 194, 24, 30, .8); rect(c, x + 2, 196, 20, 3, .2); rect(c, x + 6, 202, 12, 12, .35); ell(c, x + 12, 206, 3, 4, .15); }
      // benches + travellers
      [[190, 236], [300, 236]].forEach(([x, y]) => { rect(c, x - 40, y - 4, 80, 5, .06); rect(c, x - 36, y + 1, 3, 14, .05); rect(c, x + 33, y + 1, 3, 14, .05); });
      sitter(c, 176, 234, 54, .05, { face: 0 }); sitter(c, 312, 234, 52, .05, { face: 0, bow: .5 });
      person(c, 258, 250, 62, .04); rect(c, 246, 210, 16, 12, .8);                                    // someone reading the paper
      person(c, 110, 280, 86, .01);                                                                    // you, cap down
      poly(c, [[96, 196], [124, 196], [130, 202], [92, 202]], .01);
      return { vignette: .55 };
    },

    // Louisiana oil field at dusk: derricks, a pay phone
    oilfield(c) {
      vgrad(c, 0, 0, W, 170, .55, .85); glow(c, 260, 168, 160, .4);
      vgrad(c, 0, 168, W, 120, .2, .1);
      const derrick = (x, s) => {
        poly(c, [[x - 14 * s, 168], [x - 2 * s, 168 - 90 * s], [x + 2 * s, 168 - 90 * s], [x + 14 * s, 168]], .08);
        for (let i = 1; i < 6; i++) { const y = 168 - i * 15 * s, w = 14 * s * (1 - i / 6.5); line(c, x - w, y, x + w, y - 15 * s, .2, 1); line(c, x + w, y, x - w, y - 15 * s, .2, 1); }
      };
      derrick(70, 1); derrick(150, .6); derrick(330, .8);
      // pumpjack
      rect(c, 220, 150, 4, 22, .05); line(c, 196, 148, 256, 138, .05, 5); poly(c, [[250, 132], [264, 128], [266, 150], [256, 152]], .05);
      // pay phone + you
      rect(c, 300, 176, 30, 60, .07); rect(c, 304, 182, 22, 22, .5); rect(c, 310, 206, 10, 14, .2); glow(c, 315, 190, 26, .25);
      person(c, 288, 246, 74, .02); line(c, 294, 196, 308, 206, .02, 2);
      for (let i = 0; i < 6; i++) line(c, 0, 230 + i * 10, W, 226 + i * 12, .15, 1, .4);              // tire ruts
      return { vignette: .45 };
    },

    // a vanity mirror ringed with bulbs, wig heads on the counter
    vanity(c) {
      vgrad(c, 0, 0, W, H, .14, .07);
      rect(c, 96, 30, 192, 150, .06); rect(c, 104, 38, 176, 134, .3); vgrad(c, 104, 38, 176, 134, .34, .22);   // mirror
      for (let i = 0; i < 7; i++) { const x = 104 + i * 29; ell(c, x, 34, 5, 5, .98); glow(c, x, 34, 24, .18); ell(c, x, 176, 5, 5, .98); glow(c, x, 176, 24, .18); }
      for (let i = 1; i < 5; i++) { ell(c, 100, 34 + i * 28, 5, 5, .98); ell(c, 284, 34 + i * 28, 5, 5, .98); }
      ell(c, 192, 106, 24, 30, .12); poly(c, [[160, 172], [224, 172], [214, 132], [170, 132]], .12);  // your reflection
      rect(c, 0, 186, W, 102, .18); rect(c, 0, 186, W, 3, .4);                                           // counter
      [[50, 186], [334, 186]].forEach(([x, y]) => { ell(c, x, y - 34, 18, 22, .7); rect(c, x - 6, y - 14, 12, 14, .6); ell(c, x, y - 46, 22, 16, .1); poly(c, [[x - 22, y - 46], [x - 26, y - 10], [x - 14, y - 26]], .1); poly(c, [[x + 22, y - 46], [x + 26, y - 10], [x + 14, y - 26]], .1); });   // wig heads
      rect(c, 150, 196, 30, 8, .8); rect(c, 154, 192, 6, 4, .5);                                         // clippers
      rect(c, 208, 194, 22, 34, .05); rect(c, 211, 197, 16, 28, .7); glow(c, 219, 210, 20, .25);         // phone
      return { vignette: .5 };
    },

    // Instagram Live: phone on a ring light, the room dark
    live(c) {
      const R = rng(121);
      rect(c, 0, 0, W, H, .05);
      c.strokeStyle = G(.95); c.lineWidth = 9; c.beginPath(); c.arc(192, 130, 96, 0, Math.PI * 2); c.stroke();   // ring light
      glow(c, 192, 130, 200, .38);
      rect(c, 160, 70, 64, 120, .02); rect(c, 164, 76, 56, 108, .5);                                     // phone in the middle
      ell(c, 192, 118, 14, 17, .15); poly(c, [[170, 184], [214, 184], [208, 148], [176, 148]], .15);       // you on screen, shaved
      rect(c, 168, 80, 16, 6, .95); rect(c, 186, 80, 14, 6, .8);                                          // LIVE + viewer count
      for (let i = 0; i < 5; i++) rect(c, 168, 154 + i * 6, 20 + R() * 28, 3, .85, .8);                  // comments scrolling
      rect(c, 190, 190, 4, 98, .03); poly(c, [[160, 288], [224, 288], [192, 262]], .03);                   // tripod
      for (let i = 0; i < 60; i++) rect(c, R() * W, R() * H, 1, 1, .15);
      return { vignette: .5 };
    },

    // Scarlet: covered in red, horns, spiders in the corners
    scarlet(c) {
      const R = rng(131);
      vgrad(c, 0, 0, W, H, .22, .1);
      glow(c, 192, 110, 180, .35);
      // the figure: horns, claws, paint dripping
      ell(c, 192, 102, 26, 32, .05); poly(c, [[136, 288], [248, 288], [236, 170], [148, 170]], .05); ell(c, 192, 166, 46, 16, .05);
      poly(c, [[172, 80], [150, 40], [180, 72]], .05); poly(c, [[212, 80], [234, 40], [204, 72]], .05);   // horns
      for (let i = 0; i < 18; i++) { const x = 150 + R() * 84, y = 110 + R() * 120; rect(c, x, y, 2, 6 + R() * 16, .6, .7); }   // drips
      // webs + spiders
      const web = (x, y, sx, sy) => { for (let i = 0; i < 6; i++) { const a = (i / 5) * Math.PI / 2; line(c, x, y, x + Math.cos(a) * 90 * sx, y + Math.sin(a) * 90 * sy, .6, 1, .5); }
        for (let r = 20; r < 90; r += 18) { c.strokeStyle = G(.6, .4); c.beginPath(); for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; const px = x + Math.cos(a) * r * sx, py = y + Math.sin(a) * r * sy; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); } };
      web(0, 0, 1, 1); web(W, 0, -1, 1);
      const spider = (x, y) => { ell(c, x, y, 5, 6, .02); ell(c, x, y - 7, 3, 3, .02); for (let i = 0; i < 4; i++) { line(c, x, y, x - 12, y - 8 + i * 6, .02, 1.5); line(c, x, y, x + 12, y - 8 + i * 6, .02, 1.5); } };
      spider(60, 50); spider(324, 50);
      for (let i = 0; i < 30; i++) rect(c, R() * W, 200 + R() * 88, 1, 2, .8);
      return { vignette: .5 };
    },
  };

  draw['news2'] = draw.news;                             // Egbert's TV scenes (assets/scenes/news2.png); drawn fallback only if that file is missing

  /* ---------- render + cache ---------- */
  const cache = {};
  const canvas = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return cv; };
  function render(id) {
    if (cache[id]) return cache[id];
    const cv = canvas(), c = cv.getContext('2d');
    const opts = (draw[id] || draw.downtown)(c) || {};
    return (cache[id] = finish(cv, opts).toDataURL());
  }
  // find the drawing's main colours (most-used, clearly different from each other) and put every square on one of them
  // Your drawing's main colours (up to 12), most common first.
  function paletteOf(d, N) {
    const buckets = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4);
      const b = buckets.get(k) || [0, 0, 0, 0]; b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++; buckets.set(k, b);
    }
    const pal = [];
    [...buckets.values()].sort((a, b) => b[3] - a[3]).forEach((b) => {
      if (pal.length >= 12 || b[3] < N * .002) return;
      const col = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
      if (pal.every((p) => dist(p, col) > 700)) pal.push(col);
    });
    return pal;
  }
  const dist = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;   // plain RGB, so dark violet ≠ near-black

  // Every pixel becomes one of your colours. With dither on, a pixel that sits between two of your colours
  // (soft edges, shading) becomes a Bayer checker pattern of those two instead of a blend: no new colours, nothing washed out.
  function mapToPalette(d, w, h, pal, dither) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, px = [d[i], d[i + 1], d[i + 2]];
      let a = pal[0], b = pal[0], da = Infinity, db = Infinity;
      for (const p of pal) { const e = dist(p, px); if (e < da) { b = a; db = da; a = p; da = e; } else if (e < db) { b = p; db = e; } }
      let out = a;
      if (dither && b !== a) {
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = dist(a, b);
        const t = ((px[0] - a[0]) * ab[0] + (px[1] - a[1]) * ab[1] + (px[2] - a[2]) * ab[2]) / L;   // 0 = all a, 1 = all b
        if (t * ART.ditherStrength > BAYER[y & 7][x & 7]) out = b;
      }
      d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = 255;
    }
  }

  function fromImage(img) {
    const w = ART.w / ART.cell, h = ART.h / ART.cell;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high';
    const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);                  // cover-crop to 7:5
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    const put = () => c.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
    put();
    const pal = paletteOf(c.getImageData(0, 0, w, h).data, w * h);                    // colours from the crisp drawing
    if (ART.dither && ART.soften) { c.filter = `blur(${ART.soften}px)`; put(); c.filter = 'none'; }  // soft edges -> dither bands
    const im = c.getImageData(0, 0, w, h);
    mapToPalette(im.data, w, h, pal, ART.dither);
    c.putImageData(im, 0, 0);
    return cv.toDataURL();
  }

  /* ---------- your art: load + pixelate ONCE, cached, ready before it's needed ----------
     art(id) -> Promise<{ src, own }>: your pixelated image if assets/scenes/<id>.png|jpg|webp exists, else the placeholder. */
  const ready = {};
  function art(id) {
    if (ready[id]) return ready[id];
    return (ready[id] = new Promise((resolve) => {
      const exts = ['png', 'jpg', 'webp'];                 // png first: that's what your scenes are
      const tryExt = (i) => {
        if (i >= exts.length) return resolve({ src: render(id), own: false });
        const img = new Image();
        img.onload = async () => {
          try { await img.decode(); } catch (e) {}
          const src = PIXELATE_IMAGES ? fromImage(img) : img.src;
          const out = new Image(); out.src = src;
          try { await out.decode(); } catch (e) {}           // decoded = no blank frame when it fades in
          resolve({ src, own: true });
        };
        img.onerror = () => tryExt(i + 1);
        img.src = `assets/scenes/${id}.${exts[i]}`;
      };
      tryExt(0);
    }));
  }
  // warm the cache in the background, one scene at a time, so switching scenes never stalls
  function preload(ids) {
    const queue = [...new Set(ids)];
    const next = () => { const id = queue.shift(); if (!id) return; art(id).then(() => setTimeout(next, 30)); };
    setTimeout(next, 300);
  }

  // crossfade: the new scene fades in ON TOP of the old one (no dip to the background), then the old one is removed
  let mountToken = 0;
  async function mount(el, id) {
    const token = ++mountToken;
    const a = await art(id);
    if (token !== mountToken) return;                    // a newer scene was asked for meanwhile
    const node = new Image();
    node.className = 'pixel-art' + (a.own ? ' own-art' : '');
    node.src = a.src;
    try { await node.decode(); } catch (e) {}
    if (token !== mountToken) return;
    const old = [...el.children];
    let canvas = null, finished = false;
    const done = () => {
      if (finished || token !== mountToken) return; finished = true;
      el.appendChild(node); if (canvas) canvas.remove(); old.forEach((ch) => ch.remove());
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return done();

    // Pixel dissolve: the new scene appears square by square, in random order, on top of the old one.
    const W = node.naturalWidth, H = node.naturalHeight, bs = Math.max(1, Math.round(W / PIXEL_IN.across));
    canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H; canvas.className = node.className;
    el.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const cols = Math.ceil(W / bs), rows = Math.ceil(H / bs), order = [];
    for (let i = 0; i < cols * rows; i++) order.push(i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let shown = 0;
    const t0 = performance.now();
    const step = () => {
      if (finished) return;
      if (token !== mountToken) return canvas.remove();
      const p = Math.min(1, (performance.now() - t0) / PIXEL_IN.ms);
      const upto = Math.floor(order.length * p);
      for (; shown < upto; shown++) {
        const k = order[shown], x = (k % cols) * bs, y = Math.floor(k / cols) * bs;
        ctx.drawImage(node, x, y, bs, bs, x, y, bs, bs);
      }
      if (p < 1) requestAnimationFrame(step); else done();
    };
    step();
    setTimeout(done, PIXEL_IN.ms + 400);   // finish even if the tab is throttling animation frames
  }
  const PIXEL_IN = { across: 56, ms: 700 };   // scene change: squares across the width, and how long the dissolve takes
  function clear(el) { mountToken++; el.replaceChildren(); }

  return { mount, render, preload, clear };
})();

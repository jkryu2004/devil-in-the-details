/* Title-screen ornament frame. Two variants, matching the two title options:
   "pixel"    – stepped, glitchy rails (option B)
   "flourish" – curvy art-nouveau swirls with the eye motif (option A)
   Swap in final artwork later by replacing this with an <img>. */

const Frame = (() => {
  const CORNER = {
    pixel: `
      <path d="M26 300 V26 H300" />
      <path d="M56 250 V96 H96 V56 H250" />
      <path d="M86 196 H126 V156 H96 V126 H156 V86 H196" />
      <path d="M126 236 V186 H166 V216 H206 V176" />
      <path d="M236 126 H186 V166 H216 V206 H176" />
      <path d="M156 156 H186 V186 H156 Z" />
      <path d="M26 340 H56 V380" /><path d="M340 26 V56 H380" />`,
    flourish: `
      <path d="M34 340 C34 240 70 200 52 150 C36 104 60 52 120 46 C180 40 200 74 250 52 C290 36 320 34 360 40" />
      <path d="M104 118 c34 -34 84 -2 50 34 c-24 24 -54 2 -36 -18" />
      <path d="M70 230 c42 -6 62 26 38 56 c-30 -12 -44 -34 -38 -56z" fill="currentColor"/>
      <path d="M230 70 c-6 42 26 62 56 38 c-12 -30 -34 -44 -56 -38z" fill="currentColor"/>
      <path d="M150 190 c20 -40 60 -40 70 -10" />
      <path d="M190 150 c-40 20 -40 60 -10 70" />`,
  };

  function rail(x1, x2, y, style, flip) {
    if (style === 'flourish') {
      const cx = (x1 + x2) / 2, s = flip ? -1 : 1;
      return `<path d="M${cx - 300} ${y} H${cx - 190} M${cx - 190} ${y - 14 * s} V${y + 14 * s} M${cx - 165} ${y} H${cx - 40} M${cx - 165} ${y - 14 * s} V${y + 14 * s}
                       M${cx + 300} ${y} H${cx + 190} M${cx + 190} ${y - 14 * s} V${y + 14 * s} M${cx + 165} ${y} H${cx + 40} M${cx + 165} ${y - 14 * s} V${y + 14 * s}" />
              <ellipse cx="${cx}" cy="${y}" rx="38" ry="22" /><circle cx="${cx}" cy="${y}" r="9" fill="currentColor"/>`;
    }
    // pixel: notched rail, symmetric
    const s = flip ? -1 : 1;
    let d = `M${x1} ${y}`, x = x1, up = false, i = 0;
    const steps = [70, 40, 90, 30, 60, 110, 50, 80];
    while (x < x2) {
      const w = Math.min(steps[i++ % steps.length], x2 - x);
      x += w; d += ` H${x}`;
      if (x < x2) { up = !up; d += ` V${y + (up ? 18 : 0) * s}`; }
    }
    let bits = '';
    for (let bx = x1 + 60; bx < x2 - 80; bx += 170) bits += `<path d="M${bx} ${y + 46 * s} H${bx + 50} V${y + 34 * s} H${bx + 80}" />`;
    return `<path d="${d}" />${bits}`;
  }
  function side(y1, y2, x, style, flip) {
    if (style === 'flourish') {
      const cy = (y1 + y2) / 2, s = flip ? -1 : 1;
      return `<path d="M${x} ${y1} C${x + 30 * s} ${cy - 120} ${x - 20 * s} ${cy - 60} ${x + 10 * s} ${cy} C${x + 40 * s} ${cy + 60} ${x - 10 * s} ${cy + 120} ${x} ${y2}" />
              <path d="M${x + 10 * s} ${cy} c${30 * s} -10 ${44 * s} 14 ${30 * s} 34" />`;
    }
    const s = flip ? -1 : 1;
    let d = `M${x} ${y1}`, y = y1, out = false, i = 0;
    const steps = [80, 30, 60, 100, 40, 70];
    while (y < y2) {
      const h = Math.min(steps[i++ % steps.length], y2 - y);
      y += h; d += ` V${y}`;
      if (y < y2) { out = !out; d += ` H${x + (out ? 18 : 0) * s}`; }
    }
    return `<path d="${d}" />`;
  }

  /* Frame A = your artwork (js/frame-art.js). The 3098×2003 artboard is scaled to the screen height;
     corners pin to the screen corners, the top/bottom rail stays centered, and its outer line is
     extended to meet the corners when the screen is wider than the artboard. */
  function buildArt(svg) {
    const A = FRAME_ART, AW = 3098, AH = 2003, aspect = innerWidth / innerHeight;
    const VW = aspect >= AW / AH ? AH * aspect : AW, VH = aspect >= AW / AH ? AH : AW / aspect;
    const dx = VW - AW, dy = VH - AH, shift = VW / 2 - 1517;      // 1517 = center of the rail (the eye)
    const line = (x1, x2, y) => (x2 - x1 > 1 ? `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="currentColor" stroke-width="12"/>` : '');
    const ext = (y) => line(1072, 1072 + shift, y) + line(1962 + shift, 2026 + dx, y);
    svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.innerHTML = `
      <g>${A.tl}</g><g transform="translate(${dx} 0)">${A.tr}</g>
      <g transform="translate(0 ${dy})">${A.bl}</g><g transform="translate(${dx} ${dy})">${A.br}</g>
      <g transform="translate(${shift} 0)">${A.railTop}</g><g transform="translate(${shift} ${dy})">${A.railBottom}</g>
      ${ext(124)}${ext(1851 + dy)}`;
  }

  /* Frame A from your hand-drawn PNG (assets/ui/title-border.png), if it exists.
     The drawing is cut into three full-height strips: left corner column, centre column (medallions),
     right corner column. They're scaled to the screen height; on wider screens the straight double rail
     between them is stretched (by repeating one pixel column of it). Tones are kept: the lightest ink
     (your grey) becomes the accent colour, darker inks become progressively darker shades of it. */
  const PNG = { img: null, tinted: null, key: '' };
  const CUT = { x0: 4, y0: 124, x1: 1020, y1: 645, l: 314, r: 710 };   // frame bounds + where the rails are plain
  const pngImg = new Image();
  pngImg.onload = () => { PNG.img = pngImg; if (PNG.pending) build(...PNG.pending); };
  pngImg.src = 'assets/ui/title-border.png';
  // the same border, already coloured for the blue accent: used whenever the browser won't let the page
  // recolour the drawing itself (e.g. index.html opened straight from Finder), so the frame never goes blank
  const preTinted = new Image(); preTinted.onload = () => { if (PNG.pending) build(...PNG.pending); }; preTinted.src = 'assets/ui/title-border-blue.png';

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  function tinted() {
    const acc = getComputedStyle(document.body).getPropertyValue('--pink').trim() || '#4A58D3';
    if (PNG.key === acc) return PNG.tinted;
    const { img } = PNG, w = img.naturalWidth, h = img.naturalHeight;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'); c.drawImage(img, 0, 0);
    let im;
    try { im = c.getImageData(0, 0, w, h); }
    catch (e) { return preTinted.complete && preTinted.naturalWidth ? preTinted : null; }   // blocked: use the pre-coloured copy
    const d = im.data;
    const A = rgbOf(acc), INK = [18, 13, 36];
    // colours from your reference: highlights (black ink) = lightest periwinkle #849CF4,
    // main linework (your grey) = #6474E4, shading strokes (near-black) = the secondary/accent blue #4A58D3 (darkest)
    const tones = [rgbOf('#849CF4'), A, rgbOf('#6474E4')];     // black, near-black, grey
    for (let i = 0; i < d.length; i += 4) {
      const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
      if (lum > 180 || d[i + 3] < 128) { d[i + 3] = 0; continue; }   // white / transparent = see-through
      const t = lum < 10 ? tones[0] : lum < 45 ? tones[1] : tones[2];
      d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    PNG.key = acc; PNG.tinted = cv;
    return cv;
  }
  function buildPNG(cv) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    // screens taller than wide (phones held upright): lay the frame out sideways and turn it 90°,
    // so its long side runs down the screen. W/H/PW/PH below are in the frame's own (unturned) direction.
    const turn = innerHeight > innerWidth;
    const W = turn ? innerHeight : innerWidth, H = turn ? innerWidth : innerHeight;
    const PW = turn ? cv.height : cv.width, PH = turn ? cv.width : cv.height;
    if (turn) { c.translate(cv.width, 0); c.rotate(Math.PI / 2); }
    const src = tinted(); if (!src) return false;
    const { x0, y0, x1, y1, l, r } = CUT, fh = y1 - y0;
    const lw = l - x0, cw = r - l, rw = x1 - r;
    const pad = Math.min(W, H) * .025;
    const s = Math.min((H - pad * 2) / fh, (W - pad * 2) / (lw + cw + rw)) * dpr;   // fit height, or width if narrow
    // the sides have no plain stretch of rail, so on screens squarer than the drawing (~1.95:1) the frame is
    // allowed to stretch up to 18% taller to close most of the gap above and below
    const sy = Math.min(s * 1.18, (H - pad * 2) / fh * dpr);
    const top = Math.round((PH - fh * sy) / 2), left = Math.round(pad * dpr), right = PW - left;
    const dh = Math.round(fh * sy), cx = Math.round(PW / 2 - cw * s / 2);
    const L = Math.round(lw * s), C = Math.round(cw * s), Rr = Math.round(rw * s);
    c.drawImage(src, x0, y0, lw, fh, left, top, L, dh);                          // left column
    c.drawImage(src, r, y0, rw, fh, right - Rr, top, Rr, dh);                     // right column
    c.drawImage(src, l, y0, cw, fh, cx, top, C, dh);                             // centre medallions
    if (cx > left + L) {                                                          // stretch the plain rail
      c.drawImage(src, l, y0, 1, fh, left + L, top, cx - left - L, dh);
      c.drawImage(src, r - 1, y0, 1, fh, cx + C, top, right - Rr - cx - C, dh);
    }
  }

  function build(svg, style) {
    const cv = document.getElementById('frameCanvas');
    PNG.pending = [svg, style];
    let ok = false;
    if (style === 'flourish' && PNG.img && cv) {
      try { ok = buildPNG(cv) !== false; } catch (e) { console.warn('title border:', e); }
    }
    if (cv) cv.classList.toggle('on', ok);
    if (ok) { svg.innerHTML = ''; return; }          // never leave the frame blank: if the drawing can't be used, keep the outline version
    if (style === 'flourish') return buildArt(svg);
    svg.removeAttribute('preserveAspectRatio');
    const W = innerWidth, H = innerHeight;
    const k = Math.min(1, Math.min(W, H) / 900);               // scale ornaments on small screens
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const sw = style === 'pixel' ? 10 : 13;
    const g = (tf) => `<g transform="${tf} scale(${k})">${CORNER[style]}</g>`;
    const inset = 400 * k;
    svg.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="${style === 'pixel' ? 'square' : 'round'}" stroke-linejoin="${style === 'pixel' ? 'miter' : 'round'}">
      ${g(`translate(0 0)`)}${g(`translate(${W} 0) scale(-1 1)`)}${g(`translate(0 ${H}) scale(1 -1)`)}${g(`translate(${W} ${H}) scale(-1 -1)`)}
      ${rail(inset, W - inset, 30 * k + 8, style, false)}${rail(inset, W - inset, H - 30 * k - 8, style, true)}
      ${side(inset, H - inset, 30 * k + 8, style, false)}${side(inset, H - inset, W - 30 * k - 8, style, true)}
    </g>`;
  }
  return { build };
})();

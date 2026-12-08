/* "Path game" levels: a pixel maze. Collect every item, then reach the exit before someone stops you. */

const Maze = (() => {
  const T = 16, PAD = 3;   // tile size, and a sliver of breathing room around the grid (for edge lines and item glows)
  const BOARD = { paper: '#E7E9D6', wall: '#A3B6D2', grid: '#A9B9DC' };   // ornate board colours
  let COLS = 27, ROWS = 21;   // set per level from cfg.cols / cfg.rows (must be odd)
  const PAL = {
    k: '#1a0f2e', c: '#EFEAE0', l: '#B5D85E', p: '#9B4AA6', v: '#4F2D96', w: '#FFFFFF', y: '#F2D16B', r: '#c2410c',
  };
  const SPR = {
    player: ['...kk...', '..kkkk..', '..kcck..', '...cc...', '.kkkkkk.', 'c.kkkk.c', '..k..k..', '..k..k..'],
    neighbor: ['..pppp..', '.pppppp.', '..pccp..', '...cc...', '.pccccp.', 'p.pppp.p', '..p..p..', '..c..c..'],
    gossip: ['..yyyy..', '.yyyyyy.', '.ycccy..', '...cc...', '.pppppp.', 'c.pppp.c', '..p..p..', '..p..p..'],
    cop: ['.vvvvvv.', 'vvvvvvvv', '..cccc..', '...cc...', '.vvlvvv.', 'c.vvvv.c', '..v..v..', '..k..k..'],
    tee: ['........', '.kk..kk.', 'kkkkkkkk', 'k.kpkk.k', '..kkkk..', '..kkkk..', '..kkkk..', '........'],
    tape: ['........', 'kkkkkkkk', 'kcccccck', 'kckkkkck', 'kclkklck', 'kckkkkck', 'kkkkkkkk', '........'],
    book: ['.rrrrrr.', '.rcccccr', '.rrrrrrr', '.rkkkkkr', '.rkrrrkr', '.rrrrrrr', '.rrrrrrc', '..cccccc'],
    notebook: ['.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkcc.', '.cccccc.', '........'],
    vinyl: ['..kkkk..', '.kkkkkk.', 'kkkppkkk', 'kkpwwpkk', 'kkpwwpkk', 'kkkppkkk', '.kkkkkk.', '..kkkk..'],
    // enemies added for the D&D / Doja Cat / Montero cases
    thought: ['.cccccc.', 'cccccccc', 'ckkcckkc', 'cccccccc', 'cckkkkcc', '.cccccc.', '..cc....', '.c......'],    // your parents' voice
    search: ['..kkkk..', '..kcck..', '...cc...', '.kkkkyyy', 'c.kkk.yy', '..kkkk..', '..k..k..', '..k..k..'],     // search party + flashlight
    stranger: ['..kkkk..', '..kcck..', '...cc...', 'cccccc..', 'ckkkkcc.', 'cccccc..', '..p..p..', '..p..p..'],   // someone holding the paper
    hater: ['pppppppp', 'pwwppwwp', 'pkwppwkp', 'pppppppp', 'pwwwwwwp', 'pppppppp', '.pp.....', 'p.......'],      // angry comment bubble
    streamer: ['..yyyy..', '..yccy..', '...cc..r', '.pppppkk', 'c.pppp.k', '..pppp..', '..p..p..', '..k..k..'],   // phone up, recording
    // items
    dice: ['...ll...', '..llll..', '.lkllkl.', 'llllllll', '.llkkll.', '..llll..', '...ll...', '........'],
    mini: ['...kk...', '..kkkk..', '...kk...', '..kkkk..', '.k.kk.k.', '...kk...', '..kkkk..', '.kkkkkk.'],
    note: ['........', '.cccccc.', '.ckkkkc.', '.cccccc.', '.ckkkcc.', '.cccccc.', '........', '........'],
    ticket: ['........', 'yyyyyyyy', 'ykyykyyy', 'yyyyyyyy', 'y.y.y.y.', 'yyyyyyyy', '........', '........'],
    cap: ['........', '..vvvv..', '.vvwvvv.', '.vvvvvv.', 'vvvvvvvv', '.....vvv', '........', '........'],
    shades: ['........', '........', 'kkkkkkkk', 'kwk..kwk', '.kk..kk.', '........', '........', '........'],
    phone: ['..kkkk..', '.kkkkkk.', '.kllllk.', '.kllllk.', '.kllllk.', '.kllllk.', '.kkwkkk.', '..kkkk..'],
    razor: ['..kkkk..', '..cccc..', '..cccc..', '..ckkc..', '..cccc..', '..cccc..', '..cccc..', '...cc...'],
    gown: ['...rr...', '..rrrr..', '..rwrr..', '..rrrr..', '.rrrrrr.', '.rrwrrr.', 'rrrrrrrr', 'rrrrrrrr'],
    sketch: ['cccccccc', 'ckckkckc', 'ckkkkkkc', 'ckkrkrkc', 'cckkkkcc', 'ckkcckkc', 'cccccccc', '........'],
    spider: ['k......k', '.k.kk.k.', '..kkkk..', 'kkkrrkkk', '..kkkk..', '.k.kk.k.', 'k......k', '........'],
    letter: ['........', 'cccccccc', 'ckcccckc', 'cckcckcc', 'ccckkccc', 'cccccccc', 'cccccccc', '........'],
    flag: ['k.......', 'krrrrrr.', 'kyyyyyy.', 'kllllll.', 'kvvvvvv.', 'kpppppp.', 'k.......', 'k.......'],
    snake: ['........', '.lll....', 'lkll....', '...ll...', '....ll..', '..lll...', '.ll.....', '..llllll'],
    gavel: ['.rrrr...', '.rrrr...', '.rrrr...', '...kk...', '....kk..', '.....kk.', '......kk', '........'],
    crown: ['........', 'y..y..y.', 'yy.yy.yy', 'yyyyyyyy', 'yrryyrry', 'yyyyyyyy', '........', '........'],
  };

  // Portrait characters: players (per story, player: 'damien') and enemies (by enemy name, e.g. 'cop').
  // List one or more versions of the art, most detailed first; the best fit for the tile size is used.
  // damien.png / damien-small.png are the detailed originals; damien-simple.png is the simplified drawing now in use (72×70).
  const loadImg = (src) => {
    const i = new Image(); let tries = 0;
    i.onerror = () => { if (tries++ < 4) setTimeout(() => { i.src = `${src}?r=${tries}`; }, 400 * tries); };   // the local server can drop a request
    // only count it as ready once its pixels are fully decoded: some browsers (Safari) report the size earlier,
    // and drawing it then gives a blank copy that gets cached (the icon went missing, leaving only its green glow)
    i.onload = () => { const done = () => (i.ready = true); i.decode ? i.decode().then(done, done) : done(); };
    i.src = src; return i;
  };
  const PORTRAITS = {
    damien: [loadImg('assets/ui/damien-simple.png')],
    cop: [loadImg('assets/ui/cop.png'), loadImg('assets/ui/cop-small.png')],
  };
  // Your hand-drawn minigame icons, per story folder (STORIES.<id>.icons in js/story.js). The game uses the
  // brand-coloured copies in assets/icons/_game/<folder>/ (made by tools/color-icon.swift from your grayscale drawings).
  // Add a name here once its coloured copy exists; anything not listed keeps the old built-in sprite.
  const ICONS_READY = {
    '1-damien-echols': ['player', 'neighbor', 'cop', 'tee', 'tape', 'book', 'notebook', 'vinyl'],
    '2-james-dallas-egbert': ['player', 'thought', 'search', 'stranger', 'dice', 'mini', 'note', 'ticket', 'cap', 'shades'],
    '3-doja-cat': ['player', 'streamer', 'phone', 'razor', 'gown', 'sketch', 'spider'],
    '4-lil-nas-x': ['player', 'letter', 'snake', 'gavel', 'crown'],   // flag.png not drawn yet
    shared: ['gossip', 'hater'],   // used by any story that doesn't have its own version
  };
  const iconCache = {};
  function iconArt(folder, name) {
    if (!folder) return null;
    if (!(ICONS_READY[folder] || []).includes(name)) folder = 'shared';   // fall back to the shared folder
    if (!ICONS_READY[folder].includes(name)) return null;
    const key = folder + '/' + name;
    return iconCache[key] || (iconCache[key] = [loadImg(`assets/icons/_game/${key}.png`)]);
  }

  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function generate(seed, braid) {
    const R = rng(seed);
    const g = Array.from({ length: ROWS }, () => Array(COLS).fill(1));
    const stack = [[1, 1]];
    g[1][1] = 0;
    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const opts = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        return nx > 0 && ny > 0 && nx < COLS - 1 && ny < ROWS - 1 && g[ny][nx] === 1;
      });
      if (!opts.length) { stack.pop(); continue; }
      const [dx, dy] = opts[Math.floor(R() * opts.length)];
      g[y + dy / 2][x + dx / 2] = 0; g[y + dy][x + dx] = 0;
      stack.push([x + dx, y + dy]);
    }
    // braid: knock out extra walls so there are loops to escape through
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) {
      if (g[y][x] !== 1) continue;
      const h = g[y][x - 1] === 0 && g[y][x + 1] === 0, v = g[y - 1][x] === 0 && g[y + 1][x] === 0;
      if ((h || v) && R() < braid) g[y][x] = 0;
    }
    return { g, R };
  }

  function bfs(g, sx, sy) {
    const d = Array.from({ length: ROWS }, () => Array(COLS).fill(Infinity));
    d[sy][sx] = 0; const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (ny < 0 || ny >= ROWS || nx < 0 || nx >= COLS || g[ny][nx] === 1 || d[ny][nx] !== Infinity) continue;
        d[ny][nx] = d[y][x] + 1; q.push([nx, ny]);
      }
    }
    return d;
  }

  function create(canvas, cfg, cb) {
    COLS = cfg.cols || 27; ROWS = cfg.rows || 21;
    const css = getComputedStyle(document.body);             // follow the current accent (pink / blue toggle)
    const ACC = css.getPropertyValue('--pink').trim() || '#9B4AA6', ACC_RGB = css.getPropertyValue('--pink-rgb').trim() || '155,74,166';
    PAL.p = ACC;
    const ctx = canvas.getContext('2d');
    // only the visible grid is drawn (the outer ring of walls is left off), so it can fill the board.
    // The board is about 1.94:1. Visible grids that fit it: 17×9, 21×11, 25×13, 29×15, 33×17 (cols/rows = those + 2).
    const GW = (COLS - 2) * T + PAD * 2, GH = (ROWS - 2) * T + PAD * 2;
    canvas.width = GW; canvas.height = GH;
    canvas.style.aspectRatio = `${GW} / ${GH}`;
    ctx.imageSmoothingEnabled = false;
    const { g, R } = generate(cfg.seed + (cfg.attempt || 0) * 101, cfg.braid ?? 0.14);
    const exit = { x: COLS - 2, y: ROWS - 2 };   // bottom-right square of the grid
    // the exit is locked until every item is found, so it must never be the only way between two paths:
    // if both squares beside it are open, open the corner between them as a way around
    if (g[exit.y][exit.x - 1] === 0 && g[exit.y - 1][exit.x] === 0) g[exit.y - 1][exit.x - 1] = 0;
    const start = bfs(g, 1, 1);
    const floors = [];
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++) if (g[y][x] === 0 && !(x === exit.x && y === exit.y)) floors.push([x, y]);
    const maxD = Math.max(...floors.map(([x, y]) => start[y][x]));

    // items: far-ish from start and from each other
    const items = [];
    for (const it of cfg.items) {
      let best = null, tries = 0;
      while (!best && tries++ < 500) {
        const [x, y] = floors[Math.floor(R() * floors.length)];
        const dd = start[y][x];
        if (dd < maxD * 0.3) continue;
        if (items.some((o) => Math.abs(o.x - x) + Math.abs(o.y - y) < Math.floor(COLS / 3))) continue;
        if (Math.abs(x - exit.x) + Math.abs(y - exit.y) < 5) continue;
        best = { ...it, x, y, got: false };
      }
      items.push(best || { ...it, x: floors[floors.length - 1][0], y: floors[floors.length - 1][1], got: false });
    }
    const enemies = [];
    for (let i = 0; i < cfg.enemies; i++) {
      let e = null, tries = 0;
      while (!e && tries++ < 500) {
        const [x, y] = floors[Math.floor(R() * floors.length)];
        if (start[y][x] < (tries < 300 ? Math.max(12, maxD * 0.4) : 10) ||   // spawn far from you so the opening is safe
           enemies.some((o) => o.x === x && o.y === y)) continue;
        e = { x, y, dir: [1, 0], alert: false };
      }
      if (e) enemies.push(e);
    }

    const P = { x: 1, y: 1, face: 1 };
    const held = new Set();
    let lastMove = 0, owed = 0, raf = 0, running = false, done = false, t0 = 0, flash = 0;
    const KEYS = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] };

    function tryMove([dx, dy]) {
      const nx = P.x + dx, ny = P.y + dy;
      if (dx) P.face = dx;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || g[ny][nx] === 1) return;
      if (nx === exit.x && ny === exit.y && items.some((i) => !i.got)) { flash = 18; cb.onLocked && cb.onLocked(); return; }
      P.x = nx; P.y = ny;
      for (const it of items) if (!it.got && it.x === P.x && it.y === P.y) { it.got = true; cb.onPickup(it, items.filter((i) => i.got).length, items.length); }
      if (P.x === exit.x && P.y === exit.y) return finish('escaped');
      checkCaught();
      // turn-based: every opponent moves exactly one space after each step you take (never two)
      if (!done) stepEnemies(false);
    }
    function checkCaught() {
      if (enemies.some((e) => e.x === P.x && e.y === P.y)) finish('caught');
    }
    function finish(res) {
      if (done) return; done = true; running = false;
      setTimeout(() => cb.onEnd(res), res === 'caught' ? 500 : 250);
    }

    // extra = a bonus step (difficulty > 1 step per move): patrol only, or grab you if you're adjacent,
    // so a chaser never gains on a player who keeps moving — faster enemies just cover more ground.
    // an opponent notices you only while you're inside the shaded square drawn around them (sight = tiles out from them)
    const SIGHT = Math.max(1, cfg.sight ?? 1);
    const MEMORY = cfg.memory ?? 0;
    const sees = (e) => Math.abs(e.x - P.x) <= SIGHT && Math.abs(e.y - P.y) <= SIGHT;
    function stepEnemies(extra = false) {
      const d = bfs(g, P.x, P.y);
      for (const e of enemies) {
        const dist = d[e.y][e.x];
        const nbrs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => g[e.y + dy] && g[e.y + dy][e.x + dx] === 0 && !(e.x + dx === exit.x && e.y + dy === exit.y));
        let mv;
        if (extra ? dist <= 1 : sees(e) && R() < (cfg.focus ?? 0.88)) {   // focus = chance a chaser keeps after you each step
          mv = nbrs.find(([dx, dy]) => d[e.y + dy][e.x + dx] < dist);
        }
        if (!mv && !extra && e.mem > 0) {                                 // memory = steps an opponent keeps heading to where it last saw you
          const dl = bfs(g, e.lx, e.ly);
          mv = nbrs.find(([dx, dy]) => dl[e.y + dy][e.x + dx] < dl[e.y][e.x]);
        }
        if (!mv) {
          const fwd = nbrs.filter(([dx, dy]) => !(dx === -e.dir[0] && dy === -e.dir[1]));
          const pool = fwd.length ? fwd : nbrs;
          mv = pool.find(([dx, dy]) => dx === e.dir[0] && dy === e.dir[1] && R() < 0.7) || pool[Math.floor(R() * pool.length)];
        }
        if (mv) { e.x += mv[0]; e.y += mv[1]; e.dir = mv; }
      }
      for (const e of enemies) {                      // the "!" always matches where everyone stands right now
        e.alert = sees(e);
        if (e.alert) { e.lx = P.x; e.ly = P.y; e.mem = MEMORY; }
        else if (!extra && e.mem > 0) e.mem = e.x === e.lx && e.y === e.ly ? 0 : e.mem - 1;
      }
      checkCaught();
    }

    const ENEMY_BLUE = '#757AAC';   // every opponent is this muted blue-grey, so they read apart from the player
    function sprite(name, x, y, flip = false, bob = 0, tint = null) {
      const s = SPR[name];
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const ch = s[j][flip ? 7 - i : i];
        if (ch === '.') continue;
        ctx.fillStyle = tint && ch !== 'c' && ch !== 'w' ? tint : PAL[ch];   // tint keeps skin/highlights, recolours the rest
        ctx.fillRect(x * T + i * 2, y * T + j * 2 + bob, 2, 2);
      }
    }

    // Portraits are drawn on their own layer at the screen's real pixel resolution, and only ever at whole-number
    // scales, so every art pixel stays square. The full art is used when it's about a tile wide, else the small one.
    const playerArt = iconArt(cfg.icons, 'player') || PORTRAITS[cfg.player], enemyArt = iconArt(cfg.icons, cfg.enemy) || PORTRAITS[cfg.enemy];
    const itemArt = Object.fromEntries(items.map((it) => [it.id, iconArt(cfg.icons, it.id)]));
    let layer = null, L = null;                                         // L = this frame's layer geometry
    if (playerArt || enemyArt || Object.values(itemArt).some(Boolean)) {
      layer = document.createElement('canvas');
      layer.className = 'maze maze-portraits';
      canvas.after(layer);
    }
    function clearLayer() {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (layer.width !== w || layer.height !== h) { layer.width = w; layer.height = h; }
      const c = layer.getContext('2d');
      c.clearRect(0, 0, w, h);
      const u = Math.min(w / GW, h / GH);                               // the maze canvas is object-fit: contain
      L = { c, tile: T * u, ox: (w - GW * u) / 2 + (PAD - T) * u, oy: (h - GH * u) / 2 + (PAD - T) * u };
    }
    // which version to draw and how big; null until the art has loaded (the old 8×8 sprite is used meanwhile)
    function fitPortrait(art, fill = 0.96) {             // fill = share of the grid square the drawing may take up
      if (!art || !L.tile || art.some((i) => !i.ready || !i.naturalWidth)) return null;
      const room = L.tile * fill;                  // always stays inside its grid square
      const scale = (img) => Math.min(room / img.naturalWidth, room / img.naturalHeight);
      const size = (img, k) => ({ img, w: Math.round(img.naturalWidth * k), h: Math.round(img.naturalHeight * k), smooth: k % 1 !== 0 });
      // best: a whole-number scale (perfectly square pixels) that still fills most of the square, full art first
      for (const img of art) {
        const k = Math.floor(scale(img));
        if (k >= 1 && k / scale(img) >= 0.9) return size(img, k);
      }
      // otherwise fit it exactly: enlarge to the next whole size with hard edges, then shrink that smoothly,
      // so chunky pixels stay crisp and even and no pixel rows get dropped
      const img = art.find((a) => scale(a) >= 0.6) || art[art.length - 1], k = scale(img), up = Math.ceil(k);
      return size(up > 1 ? enlarge(img, up) : img, up > 1 ? k / up : k);
    }
    const enlarged = new Map();
    function enlarge(img, n) {
      const key = img.src + '@' + n;
      if (!enlarged.has(key)) {
        const cv = document.createElement('canvas');
        cv.width = cv.naturalWidth = img.naturalWidth * n; cv.height = cv.naturalHeight = img.naturalHeight * n;
        const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(img, 0, 0, cv.width, cv.height);
        enlarged.set(key, cv);
      }
      return enlarged.get(key);
    }
    function drawPortrait({ img, w, h, smooth }, x, y, bob = 0, middle = false) {   // feet on the tile (items: middle of it), centred, never above its top edge
      const top = L.oy + y * L.tile, rest = top + (middle ? (L.tile - h) / 2 : L.tile - h);
      L.c.imageSmoothingEnabled = smooth; L.c.imageSmoothingQuality = 'high';
      L.c.drawImage(img, Math.round(L.ox + (x + 0.5) * L.tile - w / 2), Math.round(Math.max(top, rest + bob * L.tile / T)), w, h);
    }

    function draw(now) {
      const t = (now - t0) / 1000;
      if (layer) clearLayer();
      // board (matches the ornate mock-up): flat cream paper, dashed blue grid, soft blue-grey wall blocks.
      // The outer ring of walls is left off so the board's own border frames the maze.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = BOARD.paper; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(1, 0, 0, 1, PAD - T, PAD - T);                  // skip the hidden outer ring
      const inner = (x, y) => x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1;
      ctx.fillStyle = BOARD.wall;
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (g[y][x] === 1 && inner(x, y)) ctx.fillRect(x * T, y * T, T, T);
      ctx.fillStyle = BOARD.grid;                                         // dashed grid lines (2px dash, 2px gap)
      for (let x = 1; x < COLS; x++) for (let y = T; y < (ROWS - 1) * T; y += 4) ctx.fillRect(x * T, y, 1, 2);
      for (let y = 1; y < ROWS; y++) for (let x = T; x < (COLS - 1) * T; x += 4) ctx.fillRect(x, y * T, 2, 1);
      // exit
      const open = items.every((i) => i.got);
      ctx.fillStyle = open ? (Math.floor(t * 4) % 2 ? '#B5D85E' : '#d3ef8a') : (flash-- > 0 && flash % 4 < 2 ? '#fff' : ACC);
      ctx.fillRect(exit.x * T, exit.y * T, T, T);
      if (!open) { ctx.fillStyle = '#2C1A55'; for (let i = 2; i < T; i += 4) ctx.fillRect(exit.x * T + i, exit.y * T, 2, T); }
      else { ctx.fillStyle = '#2C1A55'; ctx.fillRect(exit.x * T + 4, exit.y * T + 6, 6, 4); ctx.fillRect(exit.x * T + 8, exit.y * T + 4, 2, 8); }
      // items
      for (const it of items) if (!it.got) {
        const glow = 3 + Math.sin(t * 5 + it.x) * 2;
        ctx.fillStyle = 'rgba(181,216,94,.55)'; ctx.fillRect(it.x * T - glow / 2, it.y * T - glow / 2, T + glow, T + glow);
        const ib = Math.round(Math.sin(t * 4 + it.y) * 1.5), ia = layer && fitPortrait(itemArt[it.id], 0.8);   // items a little smaller, so their glow square shows around them
        if (ia) drawPortrait(ia, it.x, it.y, ib, true); else sprite(it.id, it.x, it.y, false, ib);
      }
      // enemies (+ sight cue)
      const ef = layer && fitPortrait(enemyArt);
      for (const e of enemies) {
        if (e.alert) {
          ctx.fillStyle = `rgba(${ACC_RGB},.18)`;
          ctx.fillRect((e.x - SIGHT) * T, (e.y - SIGHT) * T, T * (2 * SIGHT + 1), T * (2 * SIGHT + 1));
        }
        if (ef) drawPortrait(ef, e.x, e.y); else sprite(cfg.enemy, e.x, e.y, e.dir[0] < 0, 0, ENEMY_BLUE);
        if (e.alert) {                                                  // "!" above them (below, on the top row)
          const by = e.y === 1 ? (e.y + 1) * T + 2 : e.y * T - 9;
          ctx.fillStyle = ACC; ctx.fillRect(e.x * T + 7, by, 2, 5); ctx.fillRect(e.x * T + 7, by + 6, 2, 2);
        } else if (e.mem > 0) {                                         // "?" while they search the spot they last saw you
          const by = e.y === 1 ? (e.y + 1) * T + 2 : e.y * T - 10, x = e.x * T + 5;
          ctx.fillStyle = ACC;
          ctx.fillRect(x, by, 6, 2); ctx.fillRect(x + 4, by + 2, 2, 2); ctx.fillRect(x + 2, by + 4, 2, 2); ctx.fillRect(x + 2, by + 7, 2, 2);
        }
      }
      // player
      ctx.fillStyle = 'rgba(181,216,94,.9)'; ctx.fillRect(P.x * T + 2, P.y * T + T - 2, T - 4, 2);
      const bob = Math.floor(t * 3) % 2 ? 0 : -1;
      const pf = layer && fitPortrait(playerArt);
      if (pf) drawPortrait(pf, P.x, P.y, bob); else sprite('player', P.x, P.y, P.face < 0, bob);
    }

    function loop(now) {
      if (running) {
        if (held.size && now - lastMove > 115) { tryMove(KEYS[[...held].pop()]); lastMove = now; }
      }
      draw(now);
      if (!stopped) raf = requestAnimationFrame(loop);
    }
    let stopped = false;
    const kd = (e) => {
      if (!KEYS[e.key]) return;
      e.preventDefault();
      if (!running) return;
      if (!held.has(e.key)) { held.add(e.key); tryMove(KEYS[e.key]); lastMove = performance.now(); }
    };
    const ku = (e) => held.delete(e.key);
    addEventListener('keydown', kd); addEventListener('keyup', ku);

    t0 = performance.now(); raf = requestAnimationFrame(loop);
    return {
      start() { running = true; },
      press(dir) { if (running) tryMove(dir); },
      _state: () => ({ g, items, P, exit, enemies, running, done }),   // used by automated playtests
      destroy() { stopped = true; if (layer) layer.remove(); cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); },
    };
  }
  return { create };
})();

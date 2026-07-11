(function () {
  const TILES = { GRASS: 0, PATH: 1, BLOCK: 2, START: 3, END: 4 };
  // Random-seed pools skip look-alike characters (I/O/0/1); typed seeds may still use any A-Z 0-9.
  const CHARSETS = { letters: 'ABCDEFGHJKLMNPQRSTUVWXYZ', numbers: '23456789', both: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' };
  const NORMAL_STAGES = 25;

  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function rngFor(seed) { return mulberry32(xmur3(String(seed).toUpperCase())()); }
  function cleanSeed(value) { return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); }
  function randomSeed(charset = 'both', length = 8) {
    const pool = CHARSETS[charset] || CHARSETS.both;
    let out = '';
    for (let i = 0; i < length; i++) out += pool[Math.floor(Math.random() * pool.length)];
    return out;
  }
  function normalSeed(stage) { return `NIMTD-NORMAL-${String(stage).padStart(2, '0')}`; }

  // Self-avoiding walk from the left edge to the right edge. A new cell may only touch
  // (orthogonally or diagonally) the current head and the cell before it, so the finished
  // path never runs alongside or kisses itself.
  function buildPath(rng, width, height) {
    const used = new Set(), path = [];
    const key = (c, r) => c + ',' + r;
    const push = (c, r) => { path.push([c, r]); used.add(key(c, r)); };
    push(0, 2 + Math.floor(rng() * (height - 4)));
    function canStep(c, r) {
      if (c < 0 || r < 0 || c >= width || r >= height) return false;
      if (used.has(key(c, r))) return false;
      const head = path[path.length - 1], prev = path[path.length - 2];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nc = c + dc, nr = r + dr;
        if (!used.has(key(nc, nr))) continue;
        if (head && nc === head[0] && nr === head[1]) continue;
        if (prev && nc === prev[0] && nr === prev[1]) continue;
        return false;
      }
      return true;
    }
    let guard = width * height * 4;
    while (guard-- > 0) {
      const [hc, hr] = path[path.length - 1];
      if (hc === width - 1) return path;
      const moves = [];
      if (canStep(hc + 1, hr)) moves.push([1, 0, 42]);
      if (canStep(hc, hr - 1)) moves.push([0, -1, 26]);
      if (canStep(hc, hr + 1)) moves.push([0, 1, 26]);
      if (canStep(hc - 1, hr)) moves.push([-1, 0, 7]);
      if (!moves.length) return null;
      let total = 0;
      for (const m of moves) total += m[2];
      let roll = rng() * total, move = moves[0];
      for (const m of moves) { roll -= m[2]; if (roll <= 0) { move = m; break; } }
      const run = 2 + Math.floor(rng() * (move[1] ? 5 : 4));
      for (let i = 0; i < run; i++) {
        const c2 = path[path.length - 1][0] + move[0], r2 = path[path.length - 1][1] + move[1];
        if (!canStep(c2, r2)) break;
        push(c2, r2);
        if (c2 === width - 1) return path;
      }
    }
    return null;
  }

  function generateMap(seed, options = {}) {
    seed = String(seed);
    let best = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      const rng = rngFor(seed + '/' + attempt);
      const width = options.width || 34 + Math.floor(rng() * 9);
      const height = options.height || 24 + Math.floor(rng() * 7);
      const path = buildPath(rng, width, height);
      if (!path) continue;
      if (!best || path.length > best.path.length) best = { rng, width, height, path };
      if (path.length >= Math.floor((width + height) * 1.6)) { best = { rng, width, height, path }; break; }
    }
    if (!best) {
      const width = options.width || 38, height = options.height || 27, row = Math.floor(height / 2), path = [];
      for (let c = 0; c < width; c++) path.push([c, row]);
      best = { rng: rngFor(seed + '/fallback'), width, height, path };
    }
    const { rng, width, height, path } = best;
    const tiles = Array.from({ length: height }, () => Array(width).fill(TILES.GRASS));
    for (const [c, r] of path) tiles[r][c] = TILES.PATH;
    for (let r = 0; r < height; r++) for (let c = 0; c < width; c++) {
      if (tiles[r][c] !== TILES.GRASS) continue;
      let nearPath = false;
      for (let dr = -1; dr <= 1 && !nearPath; dr++) for (let dc = -1; dc <= 1; dc++) if (tiles[r + dr]?.[c + dc] === TILES.PATH) { nearPath = true; break; }
      if (!nearPath && rng() < 0.12) tiles[r][c] = TILES.BLOCK;
    }
    const [sc, sr] = path[0], [ec, er] = path[path.length - 1];
    tiles[sr][sc] = TILES.START; tiles[er][ec] = TILES.END;
    return { name: options.name || `Seed ${cleanSeed(seed) || seed}`, seed, width, height, tiles, path, cameraStart: { col: sc, row: sr } };
  }

  // True when every pair of path cells that touch (including diagonals) are consecutive
  // steps (or the two cells around a corner), i.e. the route never touches itself.
  function pathIsCoherent(map) {
    const idx = new Map(map.path.map((p, i) => [p.join(','), i]));
    if (idx.size !== map.path.length) return false;
    for (let i = 1; i < map.path.length; i++) {
      const [c, r] = map.path[i], [pc, pr] = map.path[i - 1];
      if (Math.abs(c - pc) + Math.abs(r - pr) !== 1) return false;
    }
    for (let i = 0; i < map.path.length; i++) {
      const [c, r] = map.path[i];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const j = idx.get((c + dc) + ',' + (r + dr));
        if (j !== undefined && Math.abs(j - i) > (dr && dc ? 2 : 1)) return false;
      }
    }
    return true;
  }

  window.NimTD = { ...(window.NimTD || {}), mapGen: { TILES, CHARSETS, NORMAL_STAGES, generateMap, buildPath, randomSeed, cleanSeed, normalSeed, rngFor, pathIsCoherent } };
})();

// Sprite atlases: packed PNG + JSON produced by tools/slice_sheet.py (see docs/SPRITES.md).
// An atlas is { ready, img, unit, frames: { name: { x, y, w, h, ax, ay, hand?, tip?, head? } }, anims }.
// Every frame is drawn with its anchor (the point on the ground under the character) at the canvas origin,
// so a frame drops into the same coordinate space the vector characters use (feet at 0,0, facing right).
const atlases = {};

export function atlas(name) { return atlases[name]; }

export function loadAtlas(name) {
  const a = (atlases[name] ||= { name, ready: false, img: null, unit: 1, frames: {}, anims: {}, tints: new Map() });
  if (a.loading) return a.loading;
  a.loading = fetch(`img/sprites/${name}.json`)
    .then((r) => r.json())
    .then((d) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { Object.assign(a, { img, unit: d.unit, frames: d.frames, anims: d.anims || {}, tint: d.tint, height: d.height, ready: true }); resolve(a); };
      img.onerror = () => resolve(a);    // missing art is not fatal: callers fall back to vector drawing
      img.src = `img/sprites/${d.image}`;
    }))
    .catch(() => a);
  return a.loading;
}

// Several atlases as one (same unit), so a single drawing call can reach any of their frames.
export async function mergeAtlases(name, sources) {
  const list = (await Promise.all(sources.map(loadAtlas))).filter((a) => a?.ready);
  if (!list.length) return;
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), frames = {};
  cv.width = Math.max(...list.map((a) => a.img.width));
  cv.height = list.reduce((t, a) => t + a.img.height, 0);
  let y = 0;
  for (const a of list) {
    x.drawImage(a.img, 0, y);
    for (const [k, f] of Object.entries(a.frames)) frames[k] = { ...f, y: f.y + y };
    y += a.img.height;
  }
  atlases[name] = { name, ready: true, img: cv, unit: list[0].unit, frames, anims: {}, tints: new Map() };
}

// The parts mask of a player atlas (see tools/cut_parts.py): red / 40 = which body part a pixel belongs to.
export function loadParts(name) {
  return loadAtlas(name).then((a) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { a.parts = img; resolve(a); };
    img.onerror = () => resolve(a);
    img.src = `img/sprites/${name}_parts_mask.png`;
  }));
}

// A frame with some body parts left out, or with `only` set, nothing but those parts.
// `base` is a recoloured frame to start from, or null.
export function stripped(a, name, base, parts, only = false) {
  if (base) { base.stripped ||= new Map(); }
  const cache = base ? base.stripped : a.tints, key = `${name}|${only ? 'only' : 'strip'}|${parts.join('')}`;
  if (cache.has(key)) return cache.get(key);
  const f = a.frames[name], cv = document.createElement('canvas'), m = document.createElement('canvas');
  cv.width = m.width = f.w; cv.height = m.height = f.h;
  const x = cv.getContext('2d', { willReadFrequently: true }), mx = m.getContext('2d', { willReadFrequently: true });
  x.drawImage(base || a.img, ...(base ? [0, 0, f.w, f.h] : [f.x, f.y, f.w, f.h]), 0, 0, f.w, f.h);
  mx.drawImage(a.parts, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  const img = x.getImageData(0, 0, f.w, f.h), mask = mx.getImageData(0, 0, f.w, f.h).data;
  for (let i = 0; i < mask.length; i += 4) if ((mask[i + 3] > 128 && parts.includes(Math.round(mask[i] / 40))) !== only) img.data[i + 3] = 0;
  x.putImageData(img, 0, 0);
  cache.set(key, cv);
  return cv;
}

// Draw one frame with its anchor at (0,0). `src` is an optional recoloured canvas from tinted().
// The run drawings have longer legs than the rest of the hero, so below the hip they are pressed down to match
// (and everything above comes down with them). Set `c.squash` while drawing the hero; only run frames react.
export const RUN_SQUASH = { hip: -30, k: 0.77 };      // game units
export const squashY = (y, s = RUN_SQUASH) => (y >= s.hip ? y * s.k : y - s.hip * (1 - s.k));

export function drawFrame(c, a, name, src) {
  const f = a.frames[name];
  if (!f) return null;
  const u = a.unit;
  if (c.squash && name.startsWith('sprint_')) {
    const s = c.squash, cut = Math.max(0, Math.min(f.h, Math.round(f.ay + s.hip / u)));
    const img = src || a.img, sx = src ? 0 : f.x, sy = src ? 0 : f.y, y0 = -f.ay * u, mid = y0 + cut * u;
    if (cut > 0) c.drawImage(img, sx, sy, f.w, cut, -f.ax * u, squashY(y0, s), f.w * u, cut * u + 0.3);
    if (cut < f.h) c.drawImage(img, sx, sy + cut, f.w, f.h - cut, -f.ax * u, squashY(mid, s), f.w * u, (f.h - cut) * u * s.k);
    return f;
  }
  if (src) c.drawImage(src, 0, 0, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  else c.drawImage(a.img, f.x, f.y, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  return f;
}

// Only the pixels of `src` (a frame-sized canvas, anchored like frame `f`) that lie inside a hood's outline:
// the hair stays under the hood. `paint(ctx)` draws the hood in game units with (0,0) at the frame's anchor.
const HOOD_DARK = '#140d1b';

// Inside the hood is black, so no face shows: every clear pixel of the hood frame `f` that has hood above it and on
// both sides, down to the chin. `paint(ctx)` draws the hood in game units with (0,0) at the frame's anchor.
export function hoodShadow(f, unit, paint) {
  const m = document.createElement('canvas'); m.width = f.w; m.height = f.h;
  const x = m.getContext('2d', { willReadFrequently: true });
  x.translate(f.ax, f.ay); x.scale(1 / unit, 1 / unit); paint(x);
  const d = x.getImageData(0, 0, f.w, f.h).data;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, f.w, f.h);
  x.fillStyle = HOOD_DARK;
  const solid = (i, y) => d[(y * f.w + i) * 4 + 3] > 60;
  const chin = f.head ? Math.min(f.h, Math.round(f.ay + f.head[1] + f.head[3] * 1.0)) : f.h;
  const under = new Uint8Array(f.w);
  for (let y = 0; y < chin; y++) {
    let first = -1, last = -1;
    for (let i = 0; i < f.w; i++) if (solid(i, y)) { if (first < 0) first = i; last = i; under[i] = 1; }
    for (let i = first + 1; i < last; i++) if (under[i] && !solid(i, y)) x.fillRect(i, y, 1, 1);
  }
  return m;
}

// Pick the frame of an animation { frames, ms } for time t.
export function animFrame(anim, t) { return anim.frames[Math.floor(t / anim.ms) % anim.frames.length]; }

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Palette swap: recolour the shirt, trousers and boots of a frame (used until dedicated armour sheets exist).
// map = { shirt?, pants?, boots? } as '#rrggbb'. Shading is kept by scaling the target colour by the pixel's brightness.
export function tinted(a, name, map, anyY = false) {
  const key = name + '|' + (anyY ? 'A' : '') + (map.shirt || '') + (map.pants || '') + (map.boots || '');
  if (a.tints.has(key)) return a.tints.get(key);
  const f = a.frames[name], cv = document.createElement('canvas');
  cv.width = f.w; cv.height = f.h;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(a.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  const img = x.getImageData(0, 0, f.w, f.h), d = img.data;
  const T = { shirt: map.shirt && hex(map.shirt), pants: map.pants && hex(map.pants), boots: map.boots && hex(map.boots) };
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 30) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], lum = 0.3 * r + 0.59 * g + 0.11 * b, y = (i / 4 / f.w) | 0;
    let to = null, ref = 1;
    if (T.shirt && g > r + 35 && b > r + 35 && r < 90) { to = T.shirt; ref = 80; }
    else if (T.pants && Math.max(r, g, b) - Math.min(r, g, b) < 26 && lum > 32 && lum < 110 && y > f.h * 0.3) { to = T.pants; ref = 58; }
    else if (T.boots && (anyY || y > f.h * 0.62) && r > g && g > b && r - b > 25 && lum > 40 && lum < 150) { to = T.boots; ref = 80; }
    if (!to) continue;
    const k = lum / ref;
    d[i] = Math.min(255, to[0] * k); d[i + 1] = Math.min(255, to[1] * k); d[i + 2] = Math.min(255, to[2] * k);
  }
  x.putImageData(img, 0, 0);
  a.tints.set(key, cv);
  return cv;
}

// Paint armour textures onto the hero's legs and boots. The hero's own trouser / boot pixels are located (same colour tests as tinted),
// each boot is its own blob, and the armour piece is stretched over that blob and kept only where the original pixels were,
// so the silhouette (and the run pose) is unchanged while the plates, cuffs and trim of the painted piece show.
// spec = { legs?: frameKey, boots?: frameKey } in the armour atlas A2. `base` is the canvas to paint on (tinted frame or null).
export function armoured(a, name, base, spec, A2, sig) {
  const key = `${name}|${spec.legs || ''}|${spec.boots || ''}|${sig}`;
  if (a.tints.has(key)) return a.tints.get(key);
  const f = a.frames[name], cv = document.createElement('canvas');
  cv.width = f.w; cv.height = f.h;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(base || a.img, ...(base ? [0, 0, f.w, f.h] : [f.x, f.y, f.w, f.h]), 0, 0, f.w, f.h);
  // original pixels decide where each part is
  const o = document.createElement('canvas'); o.width = f.w; o.height = f.h;
  const ox = o.getContext('2d', { willReadFrequently: true });
  ox.drawImage(a.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  const od = ox.getImageData(0, 0, f.w, f.h).data, W = f.w, H = f.h;
  const pants = new Uint8Array(W * H), boots = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const r = od[i * 4], g = od[i * 4 + 1], b = od[i * 4 + 2], al = od[i * 4 + 3], y = (i / W) | 0;
    if (al < 30) continue;
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    if (Math.max(r, g, b) - Math.min(r, g, b) < 26 && lum > 32 && lum < 110 && y > H * 0.3) pants[i] = 1;
    else if (y > H * 0.62 && r > g && g > b && r - b > 25 && lum > 40 && lum < 150) boots[i] = 1;
  }
  const blobsOf = (mask, keep) => {   // connected parts of a mask, biggest `keep` of them, left to right
    const lab = new Int32Array(W * H), out = [];
    for (let s = 0; s < W * H; s++) {
      if (!mask[s] || lab[s]) continue;
      const id = out.length + 1, stack = [s]; lab[s] = id;
      const bl = { id, x0: W, y0: H, x1: 0, y1: 0, n: 0 };
      while (stack.length) {
        const p = stack.pop(), px = p % W, py = (p / W) | 0;
        bl.n++; if (px < bl.x0) bl.x0 = px; if (px > bl.x1) bl.x1 = px; if (py < bl.y0) bl.y0 = py; if (py > bl.y1) bl.y1 = py;
        for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < W * H && mask[q] && !lab[q] && Math.abs((q % W) - px) <= 1) { lab[q] = id; stack.push(q); }
      }
      out.push(bl);
    }
    const best = out.sort((m, n) => n.n - m.n).slice(0, keep), ids = new Set(best.map((b) => b.id));
    // grow each kept part by 2px over the hero's remaining outline / shading pixels (not skin, not the teal shirt) so no model peeks out beside the armour
    const grown = Int32Array.from(lab);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
      const p = y * W + xx, q = p * 4;
      if (lab[p] || od[q + 3] < 30) continue;
      const r = od[q], g = od[q + 1], b = od[q + 2];
      if (r > 190 || g > r + 18 || b > r + 18) continue;
      let hit = 0;
      for (let dy = -3; dy <= 3 && !hit; dy++) for (let dx = -3; dx <= 3; dx++) {
        const yy = y + dy, x2 = xx + dx;
        if (yy < 0 || yy >= H || x2 < 0 || x2 >= W) continue;
        const l = lab[yy * W + x2]; if (l && ids.has(l)) { hit = l; break; }
      }
      if (hit) grown[p] = hit;
    }
    for (const b of best) { b.x0 -= 4; b.y0 -= 4; b.x1 += 4; b.y1 += 4; }
    return { lab: grown, blobs: best.sort((m, n) => m.x0 - n.x0) };
  };
  const paint = (mask, part) => {   // part(blob, index, count) -> [A2 frame key, left 0..1, right 0..1] ; draws the texture onto a layer, then keeps only mask pixels
    const { lab, blobs } = blobsOf(mask, part.keep);
    if (!blobs.length) return;
    const layer = document.createElement('canvas'); layer.width = W; layer.height = H;
    const lx = layer.getContext('2d', { willReadFrequently: true });
    blobs.forEach((bl, i) => {
      const [fk, l, r] = part.pick(blobs, i), g = A2.frames[fk];
      if (!g) return;
      const sx = g.x + g.w * l, sw = g.w * (r - l);
      lx.drawImage(A2.img, sx, g.y, sw, g.h, bl.x0, bl.y0, bl.x1 - bl.x0 + 1, bl.y1 - bl.y0 + 1);
    });
    const ld = lx.getImageData(0, 0, W, H).data, cur = x.getImageData(0, 0, W, H), cd = cur.data, ids = new Set(blobs.map((b) => b.id));
    for (let i = 0; i < W * H; i++) if (ids.has(lab[i]) && ld[i * 4 + 3] > 40) { cd[i * 4] = ld[i * 4]; cd[i * 4 + 1] = ld[i * 4 + 1]; cd[i * 4 + 2] = ld[i * 4 + 2]; cd[i * 4 + 3] = 255; }
    x.putImageData(cur, 0, 0);
  };
  if (spec.legs) paint(pants, { keep: 8, pick: () => [spec.legs, 0, 1] });
  if (spec.boots) paint(boots, { keep: 2, pick: (bl, i) => (bl.length > 1 ? [spec.boots, i ? 0.5 : 0, i ? 1 : 0.5] : [spec.boots, 0, 0.5]) });
  a.tints.set(key, cv);
  return cv;
}

// Hide the hero's hair (and the outline around it) when a painted helm is worn, so no strands poke out around the helmet.
// Skin is kept: only the hair box region above the face is cleared. `base` is the canvas to start from (tinted/armoured frame or null).
export function bareHead(a, name, base, sig) {
  const key = `${name}|bare|${sig}`;
  if (a.tints.has(key)) return a.tints.get(key);
  const f = a.frames[name], cv = document.createElement('canvas');
  cv.width = f.w; cv.height = f.h;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(base || a.img, ...(base ? [0, 0, f.w, f.h] : [f.x, f.y, f.w, f.h]), 0, 0, f.w, f.h);
  if (f.head) {
    const [hcx, hcy, hw, hh] = f.head, cx = f.ax + hcx, cy = f.ay + hcy;
    const x0 = Math.max(0, Math.floor(cx - hw / 2 - 14)), x1 = Math.min(f.w, Math.ceil(cx + hw / 2 + 6)), y1 = Math.min(f.h, Math.ceil(cy + hh / 2 + 16));
    const img = x.getImageData(0, 0, f.w, f.h), d = img.data;
    for (let yy = 0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const q = (yy * f.w + xx) * 4;
      if (d[q + 3] < 30) continue;
      const r = d[q], g = d[q + 1], b = d[q + 2];
      if (r > 205 && g > 140 && b > 100 && g > b + 15) continue;   // skin stays
      d[q + 3] = 0;
    }
    x.putImageData(img, 0, 0);
  }
  a.tints.set(key, cv);
  return cv;
}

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
      img.onload = () => { Object.assign(a, { img, unit: d.unit, frames: d.frames, anims: d.anims || {}, ready: true }); resolve(a); };
      img.onerror = () => resolve(a);    // missing art is not fatal: callers fall back to vector drawing
      img.src = `img/sprites/${d.image}`;
    }))
    .catch(() => a);
  return a.loading;
}

// Draw one frame with its anchor at (0,0). `src` is an optional recoloured canvas from tinted().
export function drawFrame(c, a, name, src) {
  const f = a.frames[name];
  if (!f) return null;
  const u = a.unit;
  if (src) c.drawImage(src, 0, 0, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  else c.drawImage(a.img, f.x, f.y, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  return f;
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

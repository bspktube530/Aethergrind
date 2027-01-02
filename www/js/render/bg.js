// Painted backgrounds (tools/slice_bg.py): sky, far, middle and ground per theme. World y = 0 is the walking line.
// Any layer without a picture yet falls back to the drawn version in scenery.js.

// s = world units per picture pixel, base = world y of the picture's bottom edge, speed = scroll against the camera.
const PLACE = {
  town:   { far: { s: 0.45, base: -12 }, mid: { s: 0.36, base: 20 }, ground: { line: 36 } },
  forest: { far: { s: 0.62, base: -15 }, mid: { s: 0.36, base: 16 }, ground: { line: 36 } },
  nest:   { far: { s: 0.62, base: -15 }, mid: { s: 0.36, base: 16 }, ground: { line: 50 } },
  arena:  { far: { s: 0.55, base: -40 }, mid: { s: 0.42, base: 24 }, ground: { line: 40 } },
  frontier: { far: { s: 0.62, base: -15 }, mid: { s: 0.36, base: 20 }, ground: { line: 55 } },
  pit:    { far: { s: 0.55, base: -40 }, mid: { s: 0.36, base: 22 }, ground: { line: 22 } },
  bog:    { far: { s: 0.62, base: -15 }, mid: { s: 0.4, base: 22 }, ground: { line: 50 } },
  warcamp: { far: { s: 0.62, base: -15 }, mid: { s: 0.4, base: 22 }, ground: { line: 42 } },
};
const SPEED = { sky: 0.03, far: 0.14, mid: 0.38 };
const GROUND = 0.5;       // units per pixel of the ground picture
const HAVE = { town: ['sky', 'far', 'mid', 'ground'], forest: ['sky', 'far', 'mid', 'ground'], nest: ['sky', 'far', 'mid', 'ground'],
  arena: ['sky', 'far', 'mid', 'ground'], frontier: ['sky', 'far', 'mid', 'ground'], warcamp: ['sky', 'far', 'mid', 'ground'],
  pit: ['sky', 'far', 'mid', 'ground'], bog: ['sky', 'far', 'mid', 'ground'] };

const images = {};
function load(theme, layer) {
  if (!HAVE[theme]?.includes(layer)) return null;
  const key = `${theme}_${layer}`;
  if (!images[key]) images[key] = Object.assign(new Image(), { src: `img/bg/${key}.webp` });
  return images[key].complete && images[key].naturalWidth ? images[key] : null;
}

// Repeat a picture sideways. Every other copy is mirrored so the joins never show.
function tile(c, img, off, y, w, h, viewW, mirror = true) {
  for (let i = Math.floor(off / w); i * w - off < viewW; i++) {
    const x = i * w - off;
    if (mirror && i & 1) { c.save(); c.translate(x + w, y); c.scale(-1, 1); c.drawImage(img, 0, 0, w + 0.6, h); c.restore(); }
    else c.drawImage(img, x, y, w + 0.6, h);
  }
}

export function paintedBackdrop(c, theme, camX, viewW, top) {
  const sky = load(theme, 'sky');
  if (!sky) return false;
  const h = Math.max(-top + 20, 360), w = h * sky.naturalWidth / sky.naturalHeight;
  tile(c, sky, camX * SPEED.sky, top, w, h, viewW);
  for (const layer of ['far', 'mid']) {
    const img = load(theme, layer), at = PLACE[theme][layer];
    if (!img) continue;
    const lw = img.naturalWidth * at.s, lh = img.naturalHeight * at.s;
    tile(c, img, camX * SPEED[layer], at.base - lh, lw, lh, viewW);
  }
  return true;
}

export function paintedGround(c, theme, camX, viewW, bottom, dirt) {
  const img = load(theme, 'ground');
  if (!img) return false;
  const w = img.naturalWidth * GROUND, h = img.naturalHeight * GROUND, y = -9 - PLACE[theme].ground.line * GROUND;
  if (y + h < bottom) { c.fillStyle = dirt; c.fillRect(0, y + h - 2, viewW, bottom - y - h + 2); }
  tile(c, img, camX, y, w, h, viewW, false);
  return true;
}

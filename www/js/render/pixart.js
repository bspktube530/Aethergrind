// Small pixel-art props (SpriteCook set): spiders, tree, copper rock, fishing spot, pickaxe.
// Images are drawn with nearest-neighbour scaling, bottom-centre anchored, and recoloured on demand (cached).
const FILES = { spider_small: 'spider_small', spider_large: 'spider_large', pickaxe: 'pickaxe', tree: 'tree', copper_ore: 'copper_ore', fishing_spot: 'fishing_spot' };
const IMGS = {};
const cache = new Map();

export function loadPix() {
  return Promise.all(Object.entries(FILES).map(([k, f]) => new Promise((resolve) => {
    const im = new Image();
    im.onload = () => { IMGS[k] = im; resolve(); };
    im.onerror = () => resolve();      // missing art is not fatal: callers fall back to vector drawing
    im.src = `img/pix/${f}.png`;
  })));
}
export const pix = (k) => IMGS[k] || null;

const rgb = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

// A recoloured copy: pixels passing `test` keep their shading but take `colour`'s hue (mean lightness maps to the colour itself).
export function swapped(key, tag, test, colour, darken = 1) {
  const id = `${key}|${tag}`; let cv = cache.get(id);
  if (cv) return cv;
  const im = IMGS[key]; if (!im) return null;
  cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
  const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data, tc = rgb(colour);
  let sum = 0, n = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 0 && test(p[i], p[i + 1], p[i + 2])) { sum += lum(p[i], p[i + 1], p[i + 2]); n++; }
  const mean = n ? sum / n : 1;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 0 && test(p[i], p[i + 1], p[i + 2])) {
    const k = (lum(p[i], p[i + 1], p[i + 2]) / mean) * darken;
    p[i] = Math.min(255, tc[0] * k); p[i + 1] = Math.min(255, tc[1] * k); p[i + 2] = Math.min(255, tc[2] * k);
  }
  x.putImageData(d, 0, 0); cache.set(id, cv); return cv;
}
// A copy washed with a colour (keeps the outline and shading).
export function washed(key, colour, amount) {
  const id = `${key}|w${colour}${amount}`; let cv = cache.get(id);
  if (cv) return cv;
  const im = IMGS[key]; if (!im) return null;
  cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
  const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = amount; x.fillStyle = colour; x.fillRect(0, 0, cv.width, cv.height);
  cache.set(id, cv); return cv;
}
export const isGreen = (r, g, b) => g > r + 8 && g > b + 8;
export const isOrange = (r, g, b) => r > g + 40 && r > b + 60;

// Draw `src` (image or canvas) k times larger, bottom-centre at the origin.
export function drawPix(c, src, k, dy = 0) {
  c.save(); c.imageSmoothingEnabled = false;
  c.drawImage(src, -src.width * k / 2, -src.height * k + dy, src.width * k, src.height * k);
  c.restore();
}

// Spiders: same contract as sprites.drawSpider (feet at 0,0, facing right, look.scale, anim {t, attack, hit, rear, dead}).
export function drawPixSpider(c, look, anim) {
  const key = look.scale < 1 ? 'spider_small' : 'spider_large';
  const base = pix(key); if (!base) return false;
  const src = washed(key, look.body, 0.35);
  const k = look.scale * 58 / base.width;
  const { t } = anim;
  c.save();
  if (anim.dead) { c.globalAlpha = 1 - anim.dead; c.scale(1, 1 - anim.dead * 0.8); }
  if (anim.rear) { c.translate(0, -anim.rear * 9); c.rotate(-anim.rear * 0.3); }
  if (anim.attack != null) c.translate(Math.sin(anim.attack * Math.PI) * 12, 0);
  c.translate(0, Math.sin(t / 110) * 0.8 * look.scale);          // scuttling bob
  drawPix(c, src, k, 1);
  if (anim.hit > 0) { c.globalAlpha = 0.5; c.globalCompositeOperation = 'lighter'; drawPix(c, washed(key, '#ff8080', 1), k, 1); }
  c.restore();
  return true;
}

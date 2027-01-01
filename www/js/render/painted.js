// Monsters, people, summons and held items drawn from the painted sheets (tools/slice_batches.py).
// Every function returns false when its atlas is missing, so the caller can draw the old vector art instead.
import { atlas, loadAtlas, drawFrame } from './atlas.js';
import { line } from './draw.js';

const MON = ['forest_spider', 'webland_spider', 'broodkeeper', 'broodmother', 'arena_champion', 'goblin', 'goblin_elite', 'hobgoblin', 'goblin_king', 'arena_warchief'];
export const loadPainted = () => Promise.all([...MON.map((n) => `mon_${n}`), 'npcs', 'summons', 'weapons', 'capes', 'world', 'fx', 'portal', 'ambient'].map(loadAtlas));

const tintCache = new Map();
// A recoloured copy of an atlas image (the smaller spiders share one set of drawings).
function tintedSheet(a, colour) {
  const key = a.name + colour;
  if (!tintCache.has(key)) {
    const cv = document.createElement('canvas'); cv.width = a.img.width; cv.height = a.img.height;
    const x = cv.getContext('2d');
    x.drawImage(a.img, 0, 0);
    x.globalCompositeOperation = 'color'; x.globalAlpha = 0.7; x.fillStyle = colour; x.fillRect(0, 0, cv.width, cv.height);
    x.globalCompositeOperation = 'destination-in'; x.globalAlpha = 1; x.drawImage(a.img, 0, 0);
    tintCache.set(key, cv);
  }
  return tintCache.get(key);
}

function monsterFrame(a, anim) {
  const n = (v) => Math.max(0, Math.min(3, Math.floor(v)));
  if (anim.dead) return `death_${n(anim.dead * 6)}`;
  const sp = { web: 'sp1', slam: 'sp2' }[anim.special];
  if (sp && a.frames[`${sp}_0`]) {
    if (anim.rear) return `${sp}_0`;                                  // the warning pose, held while it winds up
    if (anim.attack != null) return `${sp}_${1 + Math.min(2, n(anim.attack * 3))}`;
  }
  if (anim.rear) return 'attack_0';
  if (anim.attack != null) return `attack_${n(anim.attack * 4)}`;
  if (anim.moving) return `walk_${Math.floor(anim.t / 140) % 4}`;
  return `idle_${Math.floor(anim.t / 260) % 4}`;
}

// These drawings stand at an angle, one foot higher than the other: set them down a little into their shadow.
const SINK = 3.5;

// Feet at (0,0), facing right, in game units (the look's own height, no further scaling).
export function paintedMonster(c, look, anim) {
  const a = atlas(`mon_${look.sprite}`);
  if (!a?.ready) return false;
  const f = a.frames[monsterFrame(a, anim)];
  const u = a.unit * (look.h / a.height);
  const img = look.tint ? tintedSheet(a, look.tint) : a.img;
  const blit = () => c.drawImage(img, f.x, f.y, f.w, f.h, -f.ax * u, -f.ay * u + SINK, f.w * u, f.h * u);
  c.save();
  if (anim.dead > 0.6) c.globalAlpha = Math.max(0, (1 - anim.dead) / 0.4);
  blit();
  if (anim.hit > 0) { c.globalAlpha = 0.45; c.globalCompositeOperation = 'lighter'; blit(); }
  c.restore();
  return true;
}

// Width and height of the standing monster in game units, for portraits.
export function monsterSize(look) {
  const a = atlas(`mon_${look.sprite}`);
  if (!a?.ready) return null;
  const f = a.frames.idle_0, u = a.unit * (look.h / a.height);
  return { w: f.w * u, h: f.h * u, cx: (f.w / 2 - f.ax) * u };
}

export function paintedNpc(c, id, t, seed) {
  const a = atlas('npcs');
  if (!a?.ready) return false;
  c.save(); c.translate(0, SINK);
  const done = drawFrame(c, a, `${id}_${Math.floor(t / 320 + seed) % 4}`);
  c.restore();
  return !!done;
}

export function paintedSummon(c, s, t) {
  const a = atlas('summons');
  if (!a?.ready) return false;
  const name = s.swing ? `${s.kind}_attack_${Math.min(3, Math.floor((1 - s.swing / 300) * 4))}` : `${s.kind}_walk_${s.moving ? Math.floor(t / 120) % 4 : 0}`;
  c.save(); c.translate(0, SINK);
  const done = drawFrame(c, a, name);
  c.restore();
  return !!done;
}

// A held item with its grip at (0,0), pointing up. Bows get their string here, pulled back while drawing.
export function paintedItem(c, look, pull = 0) {
  const a = atlas('weapons'), f = a?.ready && a.frames[look?.sprite];
  if (!f) return false;
  if (f.ends) {
    const [[x1, y1], [x2, y2]] = f.ends.map((p) => p.map((v) => v * a.unit));
    line(c, look.string || '#eee', 1, [[x1, y1], [Math.min(x1, x2) - pull * 9, 0], [x2, y2]]);
  }
  drawFrame(c, a, look.sprite);
  return true;
}

export function paintedCape(c, look, t, moving) {
  const a = atlas('capes');
  return !!(a?.ready && drawFrame(c, a, moving ? `${look.sprite}_${Math.floor(t / 90) % 4}` : `${look.sprite}_idle_${Math.floor(t / 450) % 2}`));
}

// Draw any one frame fitted into a box centred on (cx, cy): bag icons.
export function paintedIcon(c, name, frame, cx, cy, size) {
  const a = atlas(name), f = a?.ready && a.frames[frame];
  if (!f) return false;
  const k = size / Math.max(f.w, f.h);
  c.drawImage(a.img, f.x, f.y, f.w, f.h, cx - f.w * k / 2, cy - f.h * k / 2, f.w * k, f.h * k);
  return true;
}

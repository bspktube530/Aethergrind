// Painted effects from the `fx` atlas (tools/slice_fx.py).
// Each element has 8 frames: 0-2 in flight (facing right), 3-7 the impact. The rest are whole moves.
import { atlas } from './atlas.js';

export const hasFx = () => !!atlas('fx')?.ready;

export function fxFrame(c, name, i, x, y, { k = 1, dir = 1, alpha = 1, rot = 0 } = {}) {
  const a = atlas('fx'), f = a?.ready && a.frames[`${name}_${i}`];
  if (!f) return false;
  const u = a.unit * k;
  c.save(); c.translate(x, y); c.rotate(rot); if (dir < 0) c.scale(-1, 1);
  c.globalAlpha *= alpha;
  c.drawImage(a.img, f.x, f.y, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  c.restore();
  return true;
}

// A white frame coloured for one ability (cached).
const tints = new Map();
function tinted(a, key, f, colour) {
  const id = key + colour;
  if (!tints.has(id)) {
    const cv = document.createElement('canvas'); cv.width = f.w; cv.height = f.h;
    const x = cv.getContext('2d'), own = () => x.drawImage(a.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
    own();
    x.globalCompositeOperation = 'multiply'; x.fillStyle = colour; x.fillRect(0, 0, f.w, f.h);
    x.globalCompositeOperation = 'destination-in'; own();
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.25; own();      // keeps a hot centre
    tints.set(id, cv);
  }
  return tints.get(id);
}

// One of the 8-frame moves at progress q = 0..1. `sky` carries the top of a light pillar on upwards.
export function fxMove(c, name, q, x, y, { k = 1, dir = 1, colour = '#ffffff', sky = false } = {}) {
  const a = atlas('fx');
  if (q < 0 || q >= 1 || !a?.ready) return;
  const key = `${name}_${Math.floor(q * 8)}`, f = a.frames[key], u = a.unit * k;
  const img = colour === '#ffffff' ? null : tinted(a, key, f, colour);
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1);
  if (q > 0.85) c.globalAlpha *= (1 - q) / 0.15;
  const blit = (sy, sh, dy, dh) => c.drawImage(img || a.img, img ? 0 : f.x, (img ? 0 : f.y) + sy, f.w, sh, -f.ax * u, dy, f.w * u, dh);
  blit(0, f.h, -f.ay * u, f.h * u);
  if (sky) blit(1, 2, -f.ay * u - 420, 421);
  c.restore();
}

// A short effect of any length played once over q = 0..1; the last part fades away.
export function fxPlay(c, name, frames, q, x, y, o = {}) {
  if (q < 0 || q >= 1) return;
  fxFrame(c, name, (o.base || 0) + Math.floor(q * frames), x, y, { ...o, alpha: (o.alpha ?? 1) * (q > 0.75 ? (1 - q) / 0.25 : 1) });
}

// The pillar of light over good loot, standing on the ground in the colour of its rarity.
export function lootBeam(c, colour, age, t, seed, k = 1) {
  const a = atlas('fx');
  if (!a?.ready) return false;
  const i = age < 130 ? 0 : age < 260 ? 1 : Math.floor((t + seed * 1000) / 170) % 2 + 1, f = a.frames[`beam_${i}`], u = a.unit * k;
  c.drawImage(tinted(a, `beam_${i}`, f, colour), -f.ax * u, -6 - f.ay * u, f.w * u, f.h * u);
  return true;
}

// The impact frames played over q = 0..1; the last one fades away.
function burst(c, name, x, y, q, k = 1, dir = 1) {
  if (q < 0 || q >= 1) return;
  fxFrame(c, name, 3 + Math.floor(q * 5), x, y, { k, dir, alpha: q > 0.8 ? (1 - q) / 0.2 : 1 });
}

// A basic attack landing.
export function paintedImpact(c, e, camX) {
  if (e.frames) fxPlay(c, e.name, e.frames, e.age / e.life, e.x - camX, e.y, e);
  else if (e.name === 'slash' || e.name === 'crack') fxMove(c, e.name, e.age / e.life, e.x - camX, e.y, e);
  else burst(c, e.name, e.x - camX, e.y, e.age / e.life, e.k, e.dir);
}

// Abilities that are a projectile followed by a blast: ability id -> [element, size].
const SHOTS = {
  magic_bolt: ['arcane', 1], fireball: ['fire', 1.1], immolate: ['fire', 1.35], frost_arrow: ['ice', 0.9],
  poison_arrow: ['venom', 0.9], power_shot: ['holy', 0.9], snipe: ['holy', 1.4], deadeye: ['arrow', 1.4],
};
export function paintedLife(ability) {
  if (SHOTS[ability.id]) return 720;
  return { slash: 560, spin: 750, crack: 850, aura: 950, smite: 750, lightning: 560, meteor: 1100, wave: 900, blizzard: 1400, drain: 800, summon: 950, burst: 600 }[ability.fx] || 0;
}

const FLY = 0.3;      // share of a shot's life spent in the air

// Draw a whole ability from the sheets. Returns false to leave it to the vector effect.
export function paintedCast(c, e, p, from, to, sx, me) {
  if (!hasFx()) return false;
  const dir = e.x1 >= e.x0 ? 1 : -1;
  const shot = SHOTS[e.id];
  if (shot) {
    const [name, k] = shot;
    if (p < FLY) { const q = p / FLY; fxFrame(c, name, q < 0.35 ? 1 : 2, from + 18 * dir + (to - from - 18 * dir) * q, -34 + q * 8, { k, dir }); }
    else for (const x of e.xs) burst(c, name, sx(x), -26, (p - FLY) / (1 - FLY), k, dir);
    return true;
  }
  if (e.id === 'plague_arrow') { for (const x of e.xs) burst(c, 'venom', sx(x), -24, p, 1.3, dir); return true; }
  if (e.kind === 'burst') { for (const x of e.xs) fxMove(c, 'burst', p, sx(x), -26, { colour: e.color, k: e.xs.length > 1 ? 0.8 : 1 }); return true; }
  if (e.kind === 'lightning') {
    let px = from + 16 * dir, py = -40;
    const a = atlas('fx'), bolt = a.frames.lightning_2;
    for (const x of [...e.xs].sort((m, n) => Math.abs(m - e.x0) - Math.abs(n - e.x0))) {
      const tx = sx(x), ty = -26;
      if (p < 0.55) {          // the bolt, stretched from the last point to this one, flickering
        c.save(); c.translate(px, py); c.rotate(Math.atan2(ty - py, tx - px));
        c.scale(Math.hypot(tx - px, ty - py) / (bolt.w * a.unit), Math.floor(e.age / 60) % 2 ? -0.55 : 0.55);
        fxFrame(c, 'lightning', 2, 0, 0);
        c.restore();
      }
      burst(c, 'lightning', tx, ty, p, 0.9);
      px = tx; py = ty;
    }
    return true;
  }
  if (e.kind === 'arrows') {
    e.xs.forEach((x, j) => { for (let k = 0; k < e.hits; k++) {
      const q = p * 1.8 - k * 0.22, d = x >= e.x0 ? 1 : -1;
      if (q < 0 || q > 1) continue;
      const lift = 6 + k * 9, ax = from + (sx(x) - from) * q, ay = -34 - Math.sin(q * Math.PI) * lift + (j % 2) * 5;
      fxFrame(c, 'arrow', 1, ax, ay, { dir: d, rot: Math.atan2(-Math.cos(q * Math.PI) * Math.PI * lift, Math.abs(sx(x) - from) || 1) * d });
    } });
    return true;
  }
  if (e.kind === 'slash') {
    for (const x of e.xs) for (let k = 0; k < e.hits; k++) fxMove(c, 'slash', p * 1.3 - k * 0.3, sx(x), -28, { dir: k % 2 ? -dir : dir, colour: e.color });
    return true;
  }
  if (e.kind === 'spin') {
    for (let k = 0; k < e.hits; k++) fxMove(c, 'spin', p * (1 + (e.hits - 1) * 0.3) - k * 0.3, me, -28, { k: Math.max(1, e.spread / 80), dir: k % 2 ? -1 : 1, colour: e.color });
    return true;
  }
  if (e.kind === 'crack') { fxMove(c, 'crack', p, to, 4, { k: Math.max(1, e.spread / 90) }); return true; }
  if (e.kind === 'aura') { fxMove(c, 'aura', p, me, 3, { k: 1.35, colour: e.color }); return true; }
  if (e.kind === 'smite') { for (const x of e.xs) fxMove(c, 'pillar', p, sx(x), 2, { colour: e.color, sky: true }); return true; }
  if (e.kind === 'meteor') {          // four frames falling onto the target, four of the blast
    if (p < 0.45) {
      const q = p / 0.45, d = dir;
      fxFrame(c, 'meteor', Math.floor(q * 4), to - (1 - q) * 150 * d, -20 - (1 - q) * 210, { dir: d, k: Math.max(1, e.spread / 150) });
    } else fxPlay(c, 'meteor', 4, (p - 0.45) / 0.55, to, 6, { k: Math.max(1.2, e.spread / 120), base: 4 });
    return true;
  }
  if (e.kind === 'wave') {            // the wall of fire rolls out to the far side of the pack
    const head = from + 30 * dir + (to + dir * e.spread * 0.6 - from - 30 * dir) * p;
    fxMove(c, 'wave', p, head, 5, { dir, k: 1.15 });
    return true;
  }
  if (e.kind === 'blizzard') { fxMove(c, 'blizzard', p, to, 5, { k: Math.max(1, e.spread / 140) }); return false; }      // the snowfall stays
  if (e.kind === 'summon') {
    fxMove(c, 'circle', p, me - 50 * dir, 0, { k: 1.7, colour: e.color });       // where the summons step out
    return true;
  }
  if (e.kind === 'drain') {           // blood goes out, then streams back to the caster
    if (p < 0.3) return false;
    const q = (p - 0.3) / 0.7;
    for (const x of e.xs) {
      const tx = sx(x), back = me < tx ? 1 : -1;
      for (let k = 0; k < 2; k++) {
        const r = q * 1.3 - k * 0.3;
        if (r < 0 || r > 1) continue;
        fxFrame(c, 'blood', (Math.floor(e.age / 70) + k * 3) % 6, tx + (me - tx) * r, -30 - Math.sin(r * Math.PI) * (10 + k * 10), { dir: back, k: 1.3 });
      }
    }
    return false;
  }
  return false;
}

// Painted hits added on top of a vector effect.
export function paintedOver(c, e, p, sx) {
  if (!hasFx()) return;
  if (e.kind === 'drain') for (const x of e.xs) burst(c, 'shadow', sx(x), -28, p * 1.3, 1);
  if (e.kind === 'blizzard') e.xs.forEach((x, j) => burst(c, 'ice', sx(x), -22, (p * 2 + j * 0.23) % 1, 1));
  if (e.id === 'toxic_rain') e.xs.forEach((x, j) => burst(c, 'venom', sx(x), -18, (p * 2 + j * 0.31) % 1, 0.8));
}

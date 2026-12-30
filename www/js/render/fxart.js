// Painted spell and arrow effects from the `fx` atlas (tools/slice_fx.py).
// Each element has 8 frames: 0-2 in flight (facing right), 3-7 the impact.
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

// The impact frames played over q = 0..1; the last one fades away.
function burst(c, name, x, y, q, k = 1, dir = 1) {
  if (q < 0 || q >= 1) return;
  fxFrame(c, name, 3 + Math.floor(q * 5), x, y, { k, dir, alpha: q > 0.8 ? (1 - q) / 0.2 : 1 });
}

// A basic attack landing.
export function paintedImpact(c, e, camX) { burst(c, e.name, e.x - camX, e.y, e.age / e.life, e.k, e.dir); }

// Abilities that are a projectile followed by a blast: ability id -> [element, size].
const SHOTS = {
  magic_bolt: ['arcane', 1], fireball: ['fire', 1.1], immolate: ['fire', 1.35], frost_arrow: ['ice', 0.9],
  poison_arrow: ['venom', 0.9], power_shot: ['holy', 0.9], snipe: ['holy', 1.4], deadeye: ['arrow', 1.4],
};
export function paintedLife(ability) {
  if (SHOTS[ability.id]) return 720;
  return { lightning: 560, meteor: 950, burst: ability.id === 'plague_arrow' ? 600 : 0 }[ability.fx] || 0;
}

const FLY = 0.3;      // share of a shot's life spent in the air

// Draw a whole ability from the sheets. Returns false to leave it to the vector effect.
export function paintedCast(c, e, p, from, to, sx) {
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
  if (e.kind === 'meteor') {
    if (p < 0.5) {
      const q = p / 0.5, mx = to - (1 - q) * 130, my = -260 + q * 240;
      fxFrame(c, 'fire', 2, mx, my, { k: 1.8, rot: Math.atan2(240, 130) });
    } else burst(c, 'fire', to, -24, (p - 0.5) / 0.5, Math.max(2, e.spread / 70));
    return true;
  }
  return false;
}

// Painted hits added on top of a vector effect.
export function paintedOver(c, e, p, sx) {
  if (!hasFx()) return;
  if (e.kind === 'smite') for (const x of e.xs) burst(c, 'holy', sx(x), -24, p, 1.2);
  if (e.kind === 'drain') for (const x of e.xs) burst(c, 'shadow', sx(x), -28, p * 1.3, 1);
  if (e.kind === 'blizzard') e.xs.forEach((x, j) => burst(c, 'ice', sx(x), -22, (p * 2 + j * 0.23) % 1, 1));
  if (e.id === 'toxic_rain') e.xs.forEach((x, j) => burst(c, 'venom', sx(x), -18, (p * 2 + j * 0.31) % 1, 0.8));
}

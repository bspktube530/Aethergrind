// What each ability looks like. An effect lives in world space: x positions are world x, y is up from the ground.
import { oval, line, shape, glow } from './draw.js';
import { hasFx, paintedCast, paintedOver, paintedImpact, paintedLife } from './fxart.js';

const LIFE = { slash: 420, spin: 600, crack: 800, aura: 900, smite: 650, burst: 550, arrows: 420, beam: 380, rain: 900, summon: 800, bolt: 340, fireball: 700, wave: 800, meteor: 850, lightning: 450, blizzard: 1200, drain: 700 };

export function castEffect({ ability, target, foes }, x0) {
  const xs = foes.length ? foes : [x0];
  return { id: ability.id, kind: ability.fx, color: ability.color, x0, x1: target ? target.x : x0, xs, hits: ability.hits || 1, spread: ability.aoe || 60, age: 0, life: (hasFx() && paintedLife(ability)) || LIFE[ability.fx] };
}

const lerp = (a, b, p) => a + (b - a) * p;
const ring = (c, color, x, r, a) => { c.globalAlpha = a; oval(c, '#0000', x, 0, r, r * 0.24, color); c.globalAlpha = 1; };

export function drawEffect(c, e, camX, playerX, t) {
  if (e.age < 0) return;       // a hit that has not landed yet
  if (e.kind === 'impact') { paintedImpact(c, e, camX); return; }
  const p = e.age / e.life, fade = Math.min(1, (1 - p) * 2.5);
  const sx = (x) => x - camX, from = sx(e.x0), to = sx(e.x1), me = sx(playerX);
  c.save();
  if (paintedCast(c, e, p, from, to, sx, me)) { c.restore(); return; }     // drawn entirely from the sheets
  switch (e.kind) {
    case 'slash':
      for (const x of e.xs) for (let k = 0; k < e.hits + 1; k++) {
        const q = p * 2 - k * 0.3;
        if (q < 0 || q > 1) continue;
        c.globalAlpha = 1 - q; const d = k % 2 ? -1 : 1;
        line(c, e.color, 5, [[sx(x) - 22 * d, -46 + q * 14], [sx(x), -26], [sx(x) + 22 * d * q, -6 - q * 6]]);
        line(c, '#fff', 2, [[sx(x) - 22 * d, -46 + q * 14], [sx(x), -26], [sx(x) + 22 * d * q, -6 - q * 6]]);
      }
      break;
    case 'spin':
      c.strokeStyle = e.color;
      for (let k = 0; k < 3; k++) { c.globalAlpha = fade * (1 - k * 0.25); c.lineWidth = 6 - k * 1.5; c.beginPath(); c.ellipse(me, -28 + k * 9, 30 + p * (e.spread - 30), 9 + p * 14, 0, p * 14 + k * 2, p * 14 + k * 2 + 4); c.stroke(); }
      break;
    case 'crack':
      for (let k = -4; k <= 4; k++) {
        const reach = Math.min(1, p * 2.5) * e.spread * (k / 4);
        c.globalAlpha = fade; line(c, '#2a1a10', 4, [[to, 4], [to + reach * 0.5, 8 + (k % 2) * 5], [to + reach, 2]]);
        if (p < 0.6) shape(c, e.color, [[to + reach - 5, 0], [to + reach, -26 * Math.sin(p / 0.6 * Math.PI)], [to + reach + 5, 0]], null);
      }
      break;
    case 'aura':
      c.globalAlpha = fade; glow(c, e.color, me, -32, 50);
      for (let k = 0; k < 3; k++) ring(c, e.color, me, 14 + ((p + k / 3) % 1) * 34, 1 - ((p + k / 3) % 1));
      for (let i = 0; i < 8; i++) { const q = (p * 1.5 + i / 8) % 1; c.globalAlpha = (1 - q) * fade; oval(c, e.color, me + Math.sin(i * 2.4) * 18, -q * 70, 2.5, 4, null); }
      break;
    case 'smite':
      for (const x of e.xs) {
        const w = 18 * Math.sin(Math.min(1, p * 1.4) * Math.PI);
        c.globalAlpha = fade * 0.75; c.fillStyle = e.color; c.fillRect(sx(x) - w / 2, -400, w, 400);
        c.globalAlpha = fade; c.fillStyle = '#fff'; c.fillRect(sx(x) - w / 6, -400, w / 3, 400);
        glow(c, e.color, sx(x), -20, 45); ring(c, e.color, sx(x), 10 + p * 46, fade);
      }
      break;
    case 'burst':
      for (const x of e.xs) { c.globalAlpha = fade; glow(c, e.color, sx(x), -24, 20 + p * 34); for (let k = 0; k < 9; k++) { const a = k * 0.7; line(c, e.color, 3, [[sx(x) + Math.cos(a) * p * 22, -24 + Math.sin(a) * p * 22], [sx(x) + Math.cos(a) * (p * 36 + 5), -24 + Math.sin(a) * (p * 36 + 5)]]); } }
      break;
    case 'arrows':
      e.xs.forEach((x, j) => { for (let k = 0; k < e.hits; k++) {
        const q = p * 1.8 - k * 0.22;
        if (q < 0 || q > 1) continue;
        const ax = lerp(from, sx(x), q), ay = -34 - Math.sin(q * Math.PI) * (6 + k * 9) + (j % 2) * 5, d = x >= e.x0 ? 1 : -1;
        line(c, e.color, 2.2, [[ax - 16 * d, ay], [ax + 4 * d, ay]]); shape(c, '#fff', [[ax + 11 * d, ay], [ax + 3 * d, ay - 4], [ax + 3 * d, ay + 4]], null);
      } });
      break;
    case 'beam': {
      const hx = lerp(from, to, Math.min(1, p * 1.7)), d = e.x1 >= e.x0 ? 1 : -1;
      c.globalAlpha = fade; glow(c, e.color, hx, -30, 18);
      line(c, e.color, 6, [[hx - 46 * d, -30], [hx, -30]]); line(c, '#fff', 2.5, [[hx - 30 * d, -30], [hx + 4 * d, -30]]);
      shape(c, '#fff', [[hx + 13 * d, -30], [hx + 2 * d, -36], [hx + 2 * d, -24]], null);
      if (p > 0.6) ring(c, e.color, to, (p - 0.6) * 90, fade);
      break;
    }
    case 'rain':
      for (let i = 0; i < 26; i++) {
        const q = (p * 2.2 + i * 0.137) % 1, x = to + ((i * 47) % (e.spread * 2)) - e.spread;
        c.globalAlpha = fade; line(c, e.color, 2, [[x - 10 + q * 10, -150 + q * 146], [x - 6 + q * 10, -134 + q * 146]]);
        if (q > 0.93) ring(c, e.color, x + 3, 9, fade);
      }
      break;
    case 'summon':
      for (let i = 0; i < 4; i++) { const x = me - 24 - i * 18; c.globalAlpha = fade; glow(c, e.color, x, -14, 26); ring(c, e.color, x, 16 * Math.min(1, p * 3), fade); for (let k = 0; k < 4; k++) { const q = (p * 2 + k / 4) % 1; oval(c, e.color, x + Math.sin(k * 3 + t / 200) * 9, -q * 44, 2, 3, null); } }
      break;
    case 'bolt':
      for (const x of e.xs) { const bx = lerp(from + 18, sx(x), p); glow(c, e.color, bx, -34, 22); line(c, e.color, 5, [[bx - 30 * Math.sign(e.x1 - e.x0 || 1), -34 + Math.sin(t / 25) * 4], [bx, -34]]); oval(c, e.color, bx, -34, 8, 8, null); oval(c, '#fff', bx, -34, 3.5, 3.5, null); }
      break;
    case 'fireball':
      if (p < 0.4) { const q = p / 0.4, bx = lerp(from + 18, to, q), by = -36 - Math.sin(q * Math.PI) * 22; glow(c, e.color, bx, by, 26); oval(c, e.color, bx, by, 9, 9, null); oval(c, '#ffe27a', bx, by, 4.5, 4.5, null); for (let k = 1; k < 5; k++) oval(c, '#ff5a1a', bx - k * 8 * Math.sign(e.x1 - e.x0 || 1), by + k * 2, 6 - k, 6 - k, null); }
      else { const q = (p - 0.4) / 0.6; c.globalAlpha = 1 - q; glow(c, '#ff8a2a', to, -22, 30 + q * 60); for (let k = 0; k < 14; k++) { const a = k * 0.45; oval(c, k % 2 ? '#ffe27a' : e.color, to + Math.cos(a) * q * 60, -22 + Math.sin(a) * q * 34, 6 * (1 - q) + 1, 6 * (1 - q) + 1, null); } ring(c, e.color, to, q * 90, 1 - q); }
      break;
    case 'wave': {
      const d = e.x1 >= e.x0 ? 1 : -1, head = lerp(from, to + d * e.spread, p);
      for (let k = 0; k < 8; k++) { const x = head - d * k * 17, h = (46 - k * 4) * (0.8 + Math.sin(t / 60 + k) * 0.2) * fade; if ((x - from) * d < 0) continue; shape(c, '#ff5a1a', [[x - 12, 4], [x - 2, -h], [x + 3, -h * 0.55], [x + 12, 4]], null); shape(c, '#ffd23f', [[x - 5, 4], [x, -h * 0.55], [x + 6, 4]], null); }
      glow(c, e.color, head, -20, 40);
      break;
    }
    case 'meteor':
      if (p < 0.5) { const q = p / 0.5, mx = to - (1 - q) * 130, my = -260 + q * 240; glow(c, e.color, mx, my, 45); for (let k = 1; k < 7; k++) oval(c, k % 2 ? '#ff8a2a' : '#ffd23f', mx - k * 10, my - k * 18, 15 - k * 2, 15 - k * 2, null); oval(c, '#6a3020', mx, my, 17, 17); oval(c, '#ff8a2a', mx - 4, my - 3, 6, 6, null); ring(c, e.color, to, 40 * q, q); }
      else { const q = (p - 0.5) / 0.5; c.globalAlpha = 1 - q; glow(c, '#ffb040', to, -20, 60 + q * 110); ring(c, '#ffd23f', to, q * e.spread, 1 - q); ring(c, e.color, to, q * e.spread * 0.6, 1 - q); for (let k = 0; k < 16; k++) { const a = -k * 0.2 - 0.1; shape(c, '#5a3020', [[to + Math.cos(a) * q * 110, -6 + Math.sin(a) * q * 90 + q * q * 70], [to + Math.cos(a) * q * 110 + 7, -2 + Math.sin(a) * q * 90 + q * q * 70], [to + Math.cos(a) * q * 110 + 2, 3 + Math.sin(a) * q * 90 + q * q * 70]], null); } }
      break;
    case 'lightning': {
      let px = from + 16, py = -40;
      for (const x of [...e.xs].sort((a, b) => Math.abs(a - e.x0) - Math.abs(b - e.x0))) {
        const pts = [[px, py]];
        for (let k = 1; k < 6; k++) pts.push([lerp(px, sx(x), k / 6), lerp(py, -26, k / 6) + Math.sin(k * 7 + Math.floor(t / 45)) * 13]);
        pts.push([sx(x), -26]);
        c.globalAlpha = fade; line(c, '#7ab8ff', 6, pts); line(c, '#fff', 2.2, pts); glow(c, e.color, sx(x), -26, 24);
        px = sx(x); py = -26;
      }
      break;
    }
    case 'blizzard':
      c.globalAlpha = fade * 0.35; c.fillStyle = '#bfeaff'; c.fillRect(to - e.spread, -160, e.spread * 2, 166);
      for (let i = 0; i < 44; i++) { const q = (p * 2 + i * 0.173) % 1; c.globalAlpha = fade; oval(c, '#fff', to - e.spread + ((i * 53 + q * 90) % (e.spread * 2)), -160 + q * 164, 1.5 + (i % 3), 1.5 + (i % 3), null); }
      if (!hasFx()) for (const x of e.xs) { c.globalAlpha = fade * 0.8; for (const d of [-14, 0, 14]) shape(c, e.color, [[sx(x) + d - 7, 4], [sx(x) + d, -30 + Math.abs(d)], [sx(x) + d + 7, 4]], '#fff', 1); }
      break;
    case 'drain':
      for (const x of e.xs) for (let k = 0; k < 9; k++) {
        const out = Math.min(1, p * 2.6), back = Math.max(0, p - 0.4) / 0.6, q = back ? (back + k / 9) % 1 : 0;
        c.globalAlpha = fade;
        if (back && hasFx()) continue;
        if (!back) { if (k / 9 <= out) oval(c, e.color, lerp(from + 14, sx(x), k / 9), -34 + Math.sin(k + t / 50) * 4, 4.5, 4.5, null); }
        else oval(c, e.color, lerp(sx(x), me, q), -30 + Math.sin(q * 9 + k) * 10, 3.5, 3.5, null);
        if (k === 0) glow(c, e.color, sx(x), -28, 30);
      }
      break;
  }
  paintedOver(c, e, p, sx);
  c.restore();
}

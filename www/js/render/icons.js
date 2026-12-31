import { drawSketch } from './sketch.js';
import { ACTIVE_GLYPHS, drawPassive } from './abilityicons.js';
import { ITEMS } from '../data/items.js';
import { shape, oval, line, limb, glow } from './draw.js';
import { ABILITIES } from '../data/abilities.js';
import { drawWeapon } from './weapons.js';
import { paintedIcon } from './painted.js';
import { drawIconPiece, PIECE_SLOTS } from './sprites.js';
import { armorSprite, drawFit } from './armorsprites.js';
import { pix } from './pixart.js';
import { ICON_ART } from './iconart.js';

const paint = {
  axe: (c, i) => { c.save(); c.translate(-5, 1); c.scale(0.78, 0.78); c.rotate(0.55); limb(c, '#8a5a2b', 3.4, [[0, 17], [0, -15]]); shape(c, '#6c7683', [[-5, -15], [1, -16], [1, -3], [-5, -5]]); shape(c, i.head, [[1, -17], [11, -21], [18, -11], [18, 0], [11, 8], [1, -1]]); line(c, '#fff8', 1.4, [[15, -13], [16, -1]]); line(c, '#0003', 1.2, [[2, -12], [10, -14]]); c.restore(); },
  pick: (c, i) => { if (pix('pickaxe') && i.head === '#c9d2dd') { c.save(); c.imageSmoothingEnabled = false; c.drawImage(pix('pickaxe'), -19, -19, 38, 37); c.restore(); return; } limb(c, '#8a5a2b', 3, [[-10, 13], [5, -7]]); limb(c, i.head, 3.5, [[-8, -11], [4, -10], [13, 2]]); },
  rod: (c) => { limb(c, '#a9743f', 2, [[-13, 13], [9, -13]]); line(c, '#dff', 1, [[9, -13], [11, 4]]); oval(c, '#e5604d', 11, 6, 2.5, 2.5); },
  arrow: (c, i) => { for (const x of [-6, 2, 9]) { limb(c, '#c9a26a', 1.5, [[x - 5, 11], [x + 3, -8]]); shape(c, i.tip || '#cfd6dd', [[x + 5, -14], [x + 6, -6], [x, -9]]); line(c, '#e5604d', 2, [[x - 7, 9], [x - 3, 12]]); } },
  shard: (c, i) => { shape(c, i.color, [[-2, -14], [7, -2], [1, 13], [-7, 2]]); shape(c, '#dffaff', [[8, 1], [13, 7], [8, 13], [5, 7]]); line(c, '#fff', 1, [[-2, -10], [-3, 4]]); },
  bread: (c) => { oval(c, '#d99a4e', 0, 2, 13, 9); for (const x of [-6, 0, 6]) line(c, '#f4cd8a', 2, [[x - 2, -3], [x + 2, 2]]); },
  fish: (c, i) => { shape(c, i.color, [[5, 0], [14, -8], [14, 8]]); oval(c, i.color, -2, 0, 11, 6.5); oval(c, '#fff', -8, -1, 2, 2); oval(c, '#000', -8, -1, 1, 1, null); },
  log: (c, i) => { c.rotate(-0.5); shape(c, i.color, [[-12, -6], [9, -6], [9, 6], [-12, 6]]); oval(c, '#e8cc98', 9, 0, 4, 6); oval(c, i.color, 9, 0, 1.5, 2.5); line(c, '#0004', 1, [[-9, -2], [3, -2]]); c.rotate(0.5); },
  ore: (c, i) => { shape(c, '#6c6a72', [[-13, 8], [-9, -6], [1, -11], [12, -3], [11, 10], [-4, 12]]); for (const [x, y] of [[-4, -3], [5, 2], [-3, 6]]) shape(c, i.color, [[x, y - 4], [x + 4, y], [x, y + 3], [x - 4, y]], null); },
  herb: (c, i) => { line(c, '#3f7a3a', 2, [[0, 13], [0, -4]]); oval(c, i.color, -6, 3, 7, 3.5, '#1c1420', 0.6); oval(c, i.color, 6, -1, 7, 3.5, '#1c1420', -0.6); oval(c, i.color, 0, -9, 4, 7); },
  silk: (c) => { oval(c, '#f2f0ff', 0, 0, 11, 11); for (let a = 0; a < 3; a++) oval(c, '#0000', 0, 0, 11, 4, '#8b87b0', a * 1.05); },
  tooth: (c) => shape(c, '#f3ead0', [[-8, -10], [4, -12], [9, -2], [3, 13], [1, 2], [-6, -2]]),
  sac: (c) => { oval(c, '#7ad64a', 0, 3, 9, 11); oval(c, '#d8ffb0', -3, 0, 2.5, 4, null); line(c, '#3f6a2a', 3, [[0, -8], [3, -13]]); },
  sigil: (c) => { oval(c, '#c9a24b', 0, 0, 13, 13); for (let a = 0; a < 8; a++) line(c, '#2a1736', 1.5, [[0, 0], [Math.cos(a * 0.785) * 10, Math.sin(a * 0.785) * 10]]); oval(c, '#ff2f6d', 0, 0, 4, 4); },
  ring: (c, i) => { c.beginPath(); c.ellipse(0, 4, 10, 9, 0, 0, Math.PI * 2); c.strokeStyle = '#1c1420'; c.lineWidth = 7; c.stroke(); c.strokeStyle = i.color; c.lineWidth = 4; c.stroke(); shape(c, i.trim, [[0, -13], [6, -7], [0, -2], [-6, -7]]); },
  amulet: (c, i) => { line(c, i.color, 2, [[-11, -13], [-7, -1], [0, 3], [7, -1], [11, -13]]); oval(c, i.color, 0, 8, 7, 7); oval(c, i.trim, 0, 8, 3.5, 3.5, null); },
  bracelet: (c, i) => { c.beginPath(); c.ellipse(0, 0, 13, 8, -0.35, 0, Math.PI * 2); c.strokeStyle = '#1c1420'; c.lineWidth = 8; c.stroke(); c.strokeStyle = i.color; c.lineWidth = 5; c.stroke(); for (const [x, y] of [[-8, 7], [1, 8], [9, 3]]) oval(c, i.trim, x, y, 2.2, 2.2); },
  hide: (c, i) => { shape(c, i.color, [[-12, -11], [-4, -7], [4, -12], [12, -9], [9, -1], [13, 10], [4, 8], [-2, 13], [-12, 9], [-8, 0]]); line(c, '#0006', 1.5, [[-5, -3], [5, 3]]); line(c, '#0006', 1.5, [[-6, 4], [2, 7]]); },
  gem: (c, i) => { shape(c, i.color, [[-8, -10], [8, -10], [13, -2], [0, 13], [-13, -2]]); line(c, '#ffffffaa', 1.5, [[-8, -9], [-3, -2], [0, 11]]); line(c, '#ffffffaa', 1.5, [[-12, -2], [12, -2]]); },
  leg: (c) => { limb(c, '#3a2050', 4.5, [[-12, 12], [-4, -6], [6, -11], [13, 8]]); for (const [x, y] of [[-4, -6], [6, -11]]) oval(c, '#c14bff', x, y, 2.5, 2.5); },
  broodfang: (c) => { shape(c, '#f3ead0', [[-10, -12], [3, -13], [10, -2], [5, 14], [2, 3], [-7, -3]]); line(c, '#9dff6a', 2, [[-4, -9], [3, -2], [4, 8]]); oval(c, '#9dff6a', 5, 14, 2, 3, null); },
  eye: (c) => { oval(c, '#ffd9fb', 0, 0, 12, 12); oval(c, '#ff3df2', 1, 0, 7, 7); oval(c, '#1c1420', 1, 0, 2.5, 6); oval(c, '#fff', -3, -4, 2, 2, null); },
  broodweb: (c) => { for (let a = 0; a < 8; a++) line(c, '#e8d9ff', 1.3, [[0, 0], [Math.cos(a * 0.785) * 14, Math.sin(a * 0.785) * 14]]); for (const k of [5, 10]) line(c, '#c14bff', 1.3, Array.from({ length: 9 }, (_, a) => [Math.cos(a * 0.785) * k, Math.sin(a * 0.785) * k])); },
};

const cache = new Map();
// A painted icon from img/icons wins over the drawn one.
export const artURL = (name) => `img/icons/${name}.webp`;
export function iconURL(id) {
  if (ICON_ART.has(id)) return artURL(id);
  if (cache.has(id)) return cache.get(id);
  const item = ITEMS[id], canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d');
  const painted = armorSprite(id, 'icon');
  if (painted && drawFit(c, 'armor', painted, 48, 49, 82, 82)) { const u = canvas.toDataURL(); cache.set(id, u); return u; }   // painted sheet art when it is loaded
  const sprite = item.icon.sprite;
  const bow = item.icon.kind === 'bow' || item.icon.kind === 'widowbow';
  if (sprite && (item.type === 'weapon' || item.slot === 'shield')) {
    c.translate(48, 48);
    if (item.type === 'weapon') c.rotate(bow ? -0.6 : 0.75);
    if (paintedIcon(c, 'weapons', sprite, 0, 0, item.type === 'weapon' ? 100 : 78)) { const u = canvas.toDataURL(); cache.set(id, u); return u; }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
  if (sprite && item.slot === 'cape' && paintedIcon(c, 'capes', `${sprite}_idle_0`, 48, 48, 82)) { const u = canvas.toDataURL(); cache.set(id, u); return u; }
  c.scale(2.6, 2.6); c.translate(18.5, 18.5);
  const look = item.icon;
  if (item.type === 'weapon') {
    c.rotate(bow ? -0.6 : 0.75);
    if (bow) c.scale(0.48, 0.48); else { c.scale(0.6, 0.6); c.translate(0, look.kind === 'sword' || look.kind === 'fang' ? 17 : 15); }
    drawWeapon(c, look, 500);
  } else if (PIECE_SLOTS.includes(look.kind) || look.kind === 'orb' || look.kind === 'book') {
    drawIconPiece(c, look.kind === 'orb' || look.kind === 'book' ? 'shield' : look.kind, item.look);   // same drawing the hero wears
  }
  else paint[look.kind](c, look);
  const url = canvas.toDataURL();
  cache.set(id, url);
  return url;
}

const skillArt = {
  attack: (c) => { c.rotate(0.75); shape(c, '#d5dde6', [[-3, 4], [-3, -13], [0, -18], [3, -13], [3, 4]]); shape(c, '#c9a24b', [[-8, 3], [8, 3], [8, 7], [-8, 7]]); limb(c, '#8a5a2b', 3, [[0, 8], [0, 14]]); },
  strength: (c) => { shape(c, '#f0bd94', [[-10, -6], [-6, -11], [8, -11], [12, -6], [11, 5], [5, 9], [-7, 9], [-11, 3]]); for (const x of [-4, 1, 6]) line(c, '#1c1420', 1.2, [[x, -11], [x, -3]]); line(c, '#1c1420', 1.2, [[-10, 0], [2, -2], [6, 3]]); shape(c, '#e08a3c', [[-7, 9], [5, 9], [5, 15], [-7, 15]]); },
  defence: (c) => { shape(c, '#8d97a6', [[-12, -13], [12, -13], [11, 3], [0, 15], [-11, 3]]); line(c, '#e6c46a', 3, [[0, -9], [0, 10]]); line(c, '#e6c46a', 3, [[-7, -4], [7, -4]]); },
  ranged: (c) => { c.rotate(-0.6); c.scale(0.52, 0.52); drawWeapon(c, { kind: 'bow', limb: '#6fbf4a', string: '#eee' }, 0); },
  magic: (c) => { shape(c, '#4a7fe0', [[-13, 10], [13, 10], [6, 6], [2, -15], [-6, 6]]); line(c, '#ffd23f', 2.5, [[-6, 6], [6, 6]]); oval(c, '#ffd23f', 0, -2, 2.5, 2.5); oval(c, '#bdf6ff', 9, -9, 2, 2, null); },
  hitpoints: (c) => { c.beginPath(); c.moveTo(0, 13); c.bezierCurveTo(-24, -4, -8, -20, 0, -6); c.bezierCurveTo(8, -20, 24, -4, 0, 13); c.fillStyle = '#e5484d'; c.fill(); c.strokeStyle = '#1c1420'; c.lineWidth = 1.5; c.stroke(); oval(c, '#ffb0b8', -6, -5, 2.5, 3.5, null); },
  woodcutting: (c) => paint.axe(c, { head: '#c9d2dd' }),
  mining: (c) => paint.pick(c, { head: '#c9d2dd' }),
  fishing: (c) => paint.fish(c, { color: '#4fd0d0' }),
  herbalism: (c) => paint.herb(c, { color: '#8ee06a' }),
  smithing: (c) => { shape(c, '#9aa4b2', [[-14, -2], [14, -2], [8, 3], [5, 3], [8, 11], [-8, 11], [-5, 3], [-9, 2]]); limb(c, '#8a5a2b', 3, [[4, -5], [13, -14]]); shape(c, '#c9d2dd', [[-4, -12], [3, -5], [0, -2], [-7, -9]]); },
  crafting: (c) => { shape(c, '#c9a0ff', [[-9, -2], [5, -2], [9, 4], [-2, 14], [-13, 4]]); line(c, '#fff', 1.2, [[-9, 4], [5, 4]]); limb(c, '#dfe6ee', 2, [[2, -4], [13, -14]]); line(c, '#e5604d', 1.3, [[13, -14], [6, -15], [0, -8]]); },
  fletching: (c) => { limb(c, '#c9a26a', 2.5, [[-11, 11], [8, -8]]); shape(c, '#dfe6ee', [[13, -13], [11, -3], [3, -11]]); for (const d of [0, 4]) line(c, '#a8e06a', 3, [[-13 + d, 7 - d], [-7 + d, 13 - d]]); line(c, '#a8e06a', 3, [[-13, 8], [-9, 12]]); },
  cooking: (c) => { shape(c, '#6c6a72', [[-12, -2], [12, -2], [9, 11], [-9, 11]]); shape(c, '#9a96a0', [[-14, -5], [14, -5], [14, -1], [-14, -1]]); for (const x of [-5, 2, 8]) line(c, '#ffb347', 2, [[x, -9], [x - 2, -12], [x, -15]]); },
};
export function skillIcon(id) {
  if (ICON_ART.has(`skill_${id}`)) return artURL(`skill_${id}`);
  const key = `skill:${id}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 72;
  const c = canvas.getContext('2d');
  c.scale(2, 2); c.translate(18, 18);
  skillArt[id](c);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

// Ability buttons: a tinted disc with a picture drawn for that one ability (see abilityicons.js).
export function abilityIcon(id) {
  const art = ABILITIES[id].passive ? `passive_${ABILITIES[id].stat}` : `ability_${id}`;
  if (ICON_ART.has(art)) return artURL(art);
  const key = `ability:${id}`;
  if (cache.has(key)) return cache.get(key);
  const a = ABILITIES[id], canvas = document.createElement('canvas');
  canvas.width = canvas.height = 80;
  const c = canvas.getContext('2d');
  c.scale(2, 2); c.translate(20, 20);
  oval(c, a.color, 0, 0, 19, 19, null);
  oval(c, a.passive ? '#000000c8' : '#000000a8', 0, 0, a.passive ? 17.5 : 18, a.passive ? 17.5 : 18, null);
  glow(c, a.color, 0, 0, 22);
  if (a.passive) drawPassive(c, a); else ACTIVE_GLYPHS[id](c, a.color);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

// The drawing pinned to each quest paper.
export function paperArt(art, target) {
  const key = `paper:${art}:${target}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 300;
  const c = canvas.getContext('2d');
  c.scale(3, 3);
  drawSketch(c, art, target);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

// A pile of gold coins that grows with how much you carry (0 = a single coin ... 4 = a hoard).
export function coinPile(tier) {
  const key = `coins:${tier}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d');
  const coin = (x, y, r = 15) => {
    c.fillStyle = '#9a6a12'; c.beginPath(); c.ellipse(x, y + 5, r, r * 0.46, 0, 0, Math.PI * 2); c.fill();
    c.fillRect(x - r, y, r * 2, 5);
    c.fillStyle = '#e7a81c'; c.beginPath(); c.ellipse(x, y, r, r * 0.46, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#6b470a'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#ffd95a'; c.beginPath(); c.ellipse(x, y - 0.5, r * 0.68, r * 0.28, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e7a81c'; c.fillRect(x - 1.5, y - 3, 3, 5);
  };
  const rows = [[[48, 70]], [[36, 74], [60, 74], [48, 64]], [[26, 76], [48, 78], [70, 76], [37, 66], [59, 66], [48, 56]],
    [[22, 78], [40, 80], [58, 80], [74, 78], [31, 68], [50, 70], [67, 68], [40, 58], [58, 58], [49, 48]],
    [[16, 80], [32, 82], [48, 83], [64, 82], [80, 80], [24, 71], [40, 73], [56, 73], [72, 71], [32, 62], [48, 63], [64, 62], [40, 53], [56, 53], [48, 43], [48, 33]]][tier] || [];
  for (const [x, y] of rows) coin(x, y, tier === 0 ? 20 : 15);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

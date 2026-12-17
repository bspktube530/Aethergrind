import { ITEMS } from '../data/items.js';
import { shape, oval, line, limb, glow } from './draw.js';
import { ABILITIES } from '../data/abilities.js';
import { drawWeapon } from './weapons.js';

const paint = {
  axe: (c, i) => { limb(c, '#8a5a2b', 3, [[-10, 13], [7, -9]]); shape(c, i.head, [[2, -14], [14, -8], [12, 3], [5, -6]]); },
  pick: (c, i) => { limb(c, '#8a5a2b', 3, [[-10, 13], [5, -7]]); limb(c, i.head, 3.5, [[-8, -11], [4, -10], [13, 2]]); },
  rod: (c) => { limb(c, '#a9743f', 2, [[-13, 13], [9, -13]]); line(c, '#dff', 1, [[9, -13], [11, 4]]); oval(c, '#e5604d', 11, 6, 2.5, 2.5); },
  arrow: (c) => { for (const x of [-6, 2, 9]) { limb(c, '#c9a26a', 1.5, [[x - 5, 11], [x + 3, -8]]); shape(c, '#cfd6dd', [[x + 5, -14], [x + 6, -6], [x, -9]]); line(c, '#e5604d', 2, [[x - 7, 9], [x - 3, 12]]); } },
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
  head: (c, i) => { shape(c, i.color, [[-11, 9], [-11, -3], [-5, -11], [5, -11], [11, -3], [11, 9], [5, 9], [4, 0], [-4, 0], [-5, 9]]); line(c, i.trim, 2.5, [[0, -10], [0, -1]]); },
  body: (c, i) => { shape(c, i.color, [[-13, -10], [-5, -13], [0, -8], [5, -13], [13, -10], [10, -2], [9, 13], [-9, 13], [-10, -2]]); line(c, i.trim, 2.5, [[0, -7], [0, 12]]); line(c, i.trim, 2, [[-9, 7], [9, 7]]); },
  legs: (c, i) => { shape(c, i.color, [[-10, -12], [10, -12], [11, 13], [3, 13], [0, -2], [-3, 13], [-11, 13]]); line(c, i.trim, 3, [[-10, -9], [10, -9]]); },
  feet: (c, i) => { for (const x of [-9, 4]) shape(c, i.color, [[x - 4, -10], [x + 3, -10], [x + 3, 3], [x + 9, 6], [x + 9, 11], [x - 4, 11]]); line(c, i.trim, 2, [[-13, -6], [-6, -6]]); line(c, i.trim, 2, [[0, -6], [7, -6]]); },
  hands: (c, i) => { shape(c, i.color, [[-8, 12], [-9, -2], [-12, -7], [-9, -9], [-6, -4], [-5, -13], [-1, -13], [0, -5], [2, -13], [6, -12], [5, -4], [9, -9], [11, -6], [7, 3], [7, 12]]); line(c, i.trim, 3, [[-8, 8], [7, 8]]); },
  ring: (c, i) => { c.beginPath(); c.ellipse(0, 4, 10, 9, 0, 0, Math.PI * 2); c.strokeStyle = '#1c1420'; c.lineWidth = 7; c.stroke(); c.strokeStyle = i.color; c.lineWidth = 4; c.stroke(); shape(c, i.trim, [[0, -13], [6, -7], [0, -2], [-6, -7]]); },
  amulet: (c, i) => { line(c, i.color, 2, [[-11, -13], [-7, -1], [0, 3], [7, -1], [11, -13]]); oval(c, i.color, 0, 8, 7, 7); oval(c, i.trim, 0, 8, 3.5, 3.5, null); },
  bracelet: (c, i) => { c.beginPath(); c.ellipse(0, 0, 13, 8, -0.35, 0, Math.PI * 2); c.strokeStyle = '#1c1420'; c.lineWidth = 8; c.stroke(); c.strokeStyle = i.color; c.lineWidth = 5; c.stroke(); for (const [x, y] of [[-8, 7], [1, 8], [9, 3]]) oval(c, i.trim, x, y, 2.2, 2.2); },
  hide: (c, i) => { shape(c, i.color, [[-12, -11], [-4, -7], [4, -12], [12, -9], [9, -1], [13, 10], [4, 8], [-2, 13], [-12, 9], [-8, 0]]); line(c, '#0006', 1.5, [[-5, -3], [5, 3]]); line(c, '#0006', 1.5, [[-6, 4], [2, 7]]); },
  gem: (c, i) => { shape(c, i.color, [[-8, -10], [8, -10], [13, -2], [0, 13], [-13, -2]]); line(c, '#ffffffaa', 1.5, [[-8, -9], [-3, -2], [0, 11]]); line(c, '#ffffffaa', 1.5, [[-12, -2], [12, -2]]); },
  leg: (c) => { limb(c, '#3a2050', 4.5, [[-12, 12], [-4, -6], [6, -11], [13, 8]]); for (const [x, y] of [[-4, -6], [6, -11]]) oval(c, '#c14bff', x, y, 2.5, 2.5); },
  broodfang: (c) => { shape(c, '#f3ead0', [[-10, -12], [3, -13], [10, -2], [5, 14], [2, 3], [-7, -3]]); line(c, '#9dff6a', 2, [[-4, -9], [3, -2], [4, 8]]); oval(c, '#9dff6a', 5, 14, 2, 3, null); },
  eye: (c) => { oval(c, '#ffd9fb', 0, 0, 12, 12); oval(c, '#ff3df2', 1, 0, 7, 7); oval(c, '#1c1420', 1, 0, 2.5, 6); oval(c, '#fff', -3, -4, 2, 2, null); },
  broodweb: (c) => { for (let a = 0; a < 8; a++) line(c, '#e8d9ff', 1.3, [[0, 0], [Math.cos(a * 0.785) * 14, Math.sin(a * 0.785) * 14]]); for (const k of [5, 10]) line(c, '#c14bff', 1.3, Array.from({ length: 9 }, (_, a) => [Math.cos(a * 0.785) * k, Math.sin(a * 0.785) * k])); },
  orb: (c, i) => { glow(c, i.color, 0, -2, 18); oval(c, i.color, 0, -2, 10, 10); oval(c, i.trim, -3, -6, 3, 3, null); shape(c, '#c9a24b', [[-8, 8], [8, 8], [5, 13], [-5, 13]]); },
  book: (c, i) => { shape(c, i.color, [[-11, -13], [10, -13], [10, 13], [-11, 13]]); shape(c, '#f4ecd0', [[10, -11], [13, -9], [13, 14], [-8, 14], [-8, 13], [10, 13]]); line(c, '#0005', 2, [[-7, -12], [-7, 12]]); oval(c, i.trim, 2, 0, 4.5, 4.5); },
  shield: (c, i) => { shape(c, i.color, [[-11, -12], [11, -12], [10, 3], [0, 14], [-10, 3]]); line(c, i.trim, 3, [[0, -9], [0, 10]]); line(c, i.trim, 3, [[-7, -4], [7, -4]]); },
};

const cache = new Map();
export function iconURL(id) {
  if (cache.has(id)) return cache.get(id);
  const item = ITEMS[id], canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d');
  c.scale(2.6, 2.6); c.translate(18.5, 18.5);
  const look = item.icon;
  if (item.type === 'weapon') {
    const bow = look.kind === 'bow' || look.kind === 'widowbow';
    c.rotate(bow ? -0.6 : 0.75);
    if (bow) c.scale(0.48, 0.48); else { c.scale(0.6, 0.6); c.translate(0, look.kind === 'sword' || look.kind === 'fang' ? 17 : 15); }
    drawWeapon(c, look, 500);
  } else if (look.shape === 'robe' && look.kind === 'head') { shape(c, look.color, [[-12, 11], [-10, -4], [0, -13], [10, -4], [12, 11], [5, 9], [5, -1], [-5, -1], [-5, 9]]); line(c, look.trim, 2, [[-10, 8], [-8, -3], [0, -10], [8, -3], [10, 8]]); }
  else if (look.shape === 'robe' && look.kind === 'body') { shape(c, look.color, [[-7, -13], [7, -13], [14, -3], [8, 0], [11, 14], [-11, 14], [-8, 0], [-14, -3]]); line(c, look.trim, 2.5, [[0, -10], [0, 13]]); line(c, look.trim, 2, [[-8, 3], [8, 3]]); }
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

// Ability buttons: a tinted disc with a simple mark for the kind of effect.
const marks = {
  slash: (c) => { for (const d of [0, 9]) line(c, '#fff', 3, [[-11 + d, 9], [3 + d, -11]]); },
  spin: (c) => { c.strokeStyle = '#fff'; c.lineWidth = 3; for (const s of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, 10, s, s + 2.3); c.stroke(); } },
  crack: (c) => line(c, '#fff', 3, [[-13, 10], [-5, 4], [-8, -2], [2, -3], [0, -13], [9, -6], [13, -12]]),
  aura: (c) => { oval(c, '#0000', 0, 0, 12, 12, '#fff'); shape(c, '#fff', [[0, -9], [6, 2], [2, 2], [2, 9], [-2, 9], [-2, 2], [-6, 2]], null); },
  smite: (c) => { shape(c, '#fff', [[-4, -14], [4, -14], [2, 4], [-2, 4]], null); for (const d of [-1, 1]) line(c, '#fff', 2.5, [[d * 3, 7], [d * 12, 12]]); line(c, '#fff', 2.5, [[0, 8], [0, 13]]); },
  burst: (c) => { for (let k = 0; k < 8; k++) line(c, '#fff', 2.5, [[Math.cos(k * 0.785) * 5, Math.sin(k * 0.785) * 5], [Math.cos(k * 0.785) * 13, Math.sin(k * 0.785) * 13]]); },
  arrows: (c) => { for (const y of [-7, 0, 7]) { line(c, '#fff', 2, [[-12, y], [7, y]]); shape(c, '#fff', [[13, y], [6, y - 4], [6, y + 4]], null); } },
  beam: (c) => { c.rotate(-0.6); line(c, '#fff', 3.5, [[-13, 0], [7, 0]]); shape(c, '#fff', [[15, 0], [6, -6], [6, 6]], null); c.rotate(0.6); },
  rain: (c) => { for (const [x, y] of [[-8, -4], [0, 4], [8, -6], [6, 8], [-7, 9]]) { line(c, '#fff', 2, [[x - 3, y - 8], [x, y]]); oval(c, '#fff', x, y, 1.8, 1.8, null); } },
  summon: (c) => { oval(c, '#fff', 0, -2, 10, 10, null); for (const x of [-4, 4]) oval(c, '#1c1420', x, -3, 2.6, 3, null); shape(c, '#fff', [[-5, 7], [5, 7], [4, 13], [-4, 13]], null); },
  bolt: (c) => { oval(c, '#fff', 4, -4, 7, 7, null); line(c, '#fff', 3, [[-12, 12], [-1, 1]]); line(c, '#fff', 2, [[-12, 3], [-5, -2]]); },
  fireball: (c) => shape(c, '#fff', [[0, -14], [8, -3], [10, 6], [4, 13], [-5, 13], [-10, 6], [-6, -3], [-3, 2]], null),
  wave: (c) => { for (const y of [-7, 1, 9]) { c.beginPath(); c.moveTo(-13, y); c.quadraticCurveTo(-6, y - 8, 0, y); c.quadraticCurveTo(6, y + 8, 13, y); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); } },
  meteor: (c) => { oval(c, '#fff', 4, 5, 8, 8, null); for (const d of [0, 7, -7]) line(c, '#fff', 2.5, [[-13 + d / 2, -12 - d / 2], [-2 + d, -1 - d / 2]]); },
  lightning: (c) => shape(c, '#fff', [[3, -15], [-8, 2], [-1, 2], [-4, 15], [9, -4], [1, -4]], null),
  blizzard: (c) => { for (let k = 0; k < 3; k++) { const a = k * 1.047; line(c, '#fff', 2.5, [[-Math.cos(a) * 13, -Math.sin(a) * 13], [Math.cos(a) * 13, Math.sin(a) * 13]]); } },
  drain: (c) => shape(c, '#fff', [[0, -14], [9, 2], [7, 10], [0, 13], [-7, 10], [-9, 2]], null),
};
export function abilityIcon(id) {
  const key = `ability:${id}`;
  if (cache.has(key)) return cache.get(key);
  const a = ABILITIES[id], canvas = document.createElement('canvas');
  canvas.width = canvas.height = 80;
  const c = canvas.getContext('2d');
  c.scale(2, 2); c.translate(20, 20);
  oval(c, a.color, 0, 0, 19, 19, null);
  oval(c, '#000000a8', 0, 0, 19, 19, null);
  glow(c, a.color, 0, 0, 22);
  marks[a.fx](c);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

// The drawing pinned to each quest paper.
export function paperArt(art, target) {
  const key = `paper:${art}:${target}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d');
  c.scale(2.6, 2.6); c.translate(18.5, 18.5);
  if (art === 'spider' || art === 'broodmother') {
    const big = art === 'broodmother';
    c.scale(big ? 1.2 : 0.75, big ? 1.2 : 0.75);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) line(c, '#2a1d2e', big ? 1.8 : 1.5, [[s * 4, -4 + k * 3], [s * (11 + (k % 2) * 3), -11 + k * 6], [s * 14, -7 + k * 7]]);
    oval(c, big ? '#4a2560' : '#2a1d2e', 0, 3, 7, 8); oval(c, '#2a1d2e', 0, -7, 5, 4.5);
    for (const x of [-2, 2]) oval(c, big ? '#ff2f6d' : '#e8e0c8', x, -8, 1.3, 1.3, null);
    if (big) { shape(c, '#c14bff', [[-3, 0], [0, 3], [3, 0], [0, 9]], null); for (const x of [-5, 0, 5]) shape(c, '#c9a24b', [[x - 2, -11], [x, -16], [x + 2, -11]], null); }
  } else paint[ITEMS[target].icon.kind](c, ITEMS[target].icon);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

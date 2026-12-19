// One hand-built picture for every active ability, and a family of pictures for passives.
// Drawn on a 40 x 40 space centred on (0,0); the disc behind is radius 19.
import { shape, oval, line, limb, glow } from './draw.js';

const W = '#ffffff', INK = '#1c1420';
const curve = (c, color, w, x0, y0, cx, cy, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
const arc = (c, color, w, x, y, r, a0, a1) => { c.beginPath(); c.arc(x, y, r, a0, a1); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
const arrow = (c, x0, y0, x1, y1, color = W, w = 2, head = 5) => {
  const a = Math.atan2(y1 - y0, x1 - x0), ux = Math.cos(a), uy = Math.sin(a);
  line(c, color, w, [[x0, y0], [x1 - ux * head * 0.6, y1 - uy * head * 0.6]]);
  shape(c, color, [[x1, y1], [x1 - ux * head - uy * head * 0.6, y1 - uy * head + ux * head * 0.6], [x1 - ux * head + uy * head * 0.6, y1 - uy * head - ux * head * 0.6]], null);
  for (const d of [-1, 1]) line(c, color, w * 0.6, [[x0, y0], [x0 - ux * 3 + -uy * d * 3, y0 - uy * 3 + ux * d * 3]]);
};
const wolf = (c, s = 1, fill = '#d8dce4') => {     // front-facing wolf head
  c.save(); c.scale(s, s);
  shape(c, fill, [[-9, -4], [-11, -14], [-4, -8], [4, -8], [11, -14], [9, -4], [8, 5], [3, 11], [0, 12], [-3, 11], [-8, 5]], INK, 1.2);
  shape(c, '#aab0bc', [[-4, 2], [4, 2], [2, 9], [-2, 9]], null);
  for (const x of [-4.5, 4.5]) shape(c, '#ffd23f', [[x - 2.2, -2], [x + 2.2, -2], [x + 1.4, 0.6], [x - 1.4, 0.6]], null);
  oval(c, INK, 0, 8.5, 1.6, 1.2, null);
  c.restore();
};
const skull = (c, s = 1, fill = '#e8e4d0', eye = INK) => {
  c.save(); c.scale(s, s);
  shape(c, fill, [[-9, -2], [-9, -9], [-4, -13], [4, -13], [9, -9], [9, -2], [5, 1], [5, 7], [-5, 7], [-5, 1]], INK, 1.2);
  for (const x of [-4, 4]) oval(c, eye, x, -4, 2.6, 3, null);
  shape(c, INK, [[0, 0], [-1.5, 3], [1.5, 3]], null);
  for (const x of [-2.5, 0, 2.5]) line(c, INK, 1, [[x, 4], [x, 7]]);
  c.restore();
};
const flame = (c, x, y, s, color = '#ff8a2a', inner = '#ffe25a') => {
  c.save(); c.translate(x, y); c.scale(s, s);
  shape(c, color, [[0, -14], [5, -6], [8, 2], [5, 9], [0, 11], [-5, 9], [-8, 2], [-4, -4], [-2, -8]], null);
  shape(c, inner, [[0, -3], [3.5, 3], [2, 8], [0, 9], [-2, 8], [-3.5, 3]], null);
  c.restore();
};
const drop = (c, x, y, s, color = '#e5484d') => { c.save(); c.translate(x, y); c.scale(s, s); shape(c, color, [[0, -9], [5, 0], [5, 4], [0, 8], [-5, 4], [-5, 0]], null); oval(c, '#ffffff88', -1.8, 1, 1.2, 2.2, null); c.restore(); };
const bolt = (c, color = '#fff', s = 1, x = 0, y = 0) => { c.save(); c.translate(x, y); c.scale(s, s); shape(c, color, [[3, -15], [-8, 2], [-1, 2], [-4, 15], [9, -4], [1, -4]], null); c.restore(); };
const star = (c, x, y, r, color = '#ffe25a', n = 4) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.4 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } shape(c, color, pts, null); };
const snow = (c, x, y, r, color = '#e8fbff', w = 1.8) => { for (let k = 0; k < 3; k++) { const a = k * 1.047; line(c, color, w, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]]); } for (let k = 0; k < 6; k++) { const a = k * 1.047, bx = x + Math.cos(a) * r * 0.62, by = y + Math.sin(a) * r * 0.62; line(c, color, w * 0.7, [[bx, by], [bx + Math.cos(a + 0.9) * r * 0.28, by + Math.sin(a + 0.9) * r * 0.28]]); } };
const sword = (c, x, y, ang, len = 22, blade = '#e6ecf2') => { c.save(); c.translate(x, y); c.rotate(ang); shape(c, blade, [[-1.8, 4], [-1.8, -len], [0, -len - 4], [1.8, -len], [1.8, 4]], INK, 1); line(c, '#c9a24b', 2.4, [[-5, 4], [5, 4]]); line(c, '#6a4a2a', 2.4, [[0, 4], [0, 9]]); c.restore(); };
const shield = (c, x, y, s, fill = '#8d97a6', trim = '#e6c46a') => { c.save(); c.translate(x, y); c.scale(s, s); shape(c, fill, [[-11, -12], [11, -12], [10, 3], [0, 14], [-10, 3]], INK, 1.3); shape(c, trim, [[-8, -9], [8, -9], [7, 2], [0, 10], [-7, 2]], null); shape(c, fill, [[-6, -7], [6, -7], [5, 1], [0, 8], [-5, 1]], null); c.restore(); };
const bone = (c, x, y, ang, len = 12) => { c.save(); c.translate(x, y); c.rotate(ang); line(c, '#e8e4d0', 3, [[-len / 2, 0], [len / 2, 0]]); for (const sx of [-1, 1]) for (const sy of [-1, 1]) oval(c, '#e8e4d0', sx * len / 2, sy * 1.8, 2, 2, null); c.restore(); };
const crosshair = (c, r, color = W) => { arc(c, color, 2, 0, 0, r, 0, Math.PI * 2); for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) line(c, color, 2, [[x * (r - 4), y * (r - 4)], [x * (r + 5), y * (r + 5)]]); };

export const ACTIVE_GLYPHS = {
  // ---- Melee: Basics, Berserker, Guardian
  double_slash: (c) => { for (const d of [-5, 5]) { shape(c, W, [[-10 + d, -13], [8 + d, 11], [5 + d, 12], [-12 + d, -9]], null); } line(c, '#ffffff66', 1.5, [[-14, -4], [-5, 6]]); },
  rend: (c, col) => { for (const d of [-7, 0, 7]) { shape(c, '#ffd0d0', [[-5 + d, -13], [4 + d, 9], [1 + d, 10], [-7 + d, -10]], null); } for (const [x, y] of [[-8, 12], [1, 14], [9, 12]]) drop(c, x, y, 0.55, '#ff3030'); },
  whirlwind: (c) => { arc(c, W, 3, 0, 0, 11, 0.3, 2.6); arc(c, W, 3, 0, 0, 11, 3.45, 5.75); arc(c, '#ffffffaa', 2, 0, 0, 5.5, 1, 4); shape(c, W, [[8, -9], [14, -4], [6, -3]], null); shape(c, W, [[-8, 9], [-14, 4], [-6, 3]], null); sword(c, 0, 4, 0.6, 9); },
  bloodrage: (c) => { shape(c, '#f0bd94', [[-8, -2], [-8, -9], [-4, -11], [-1, -10], [2, -11], [5, -10], [8, -7], [8, 3], [4, 9], [-5, 9], [-8, 4]], INK, 1.3); for (const x of [-4, -0.5, 3]) line(c, INK, 1, [[x, -10], [x, -3]]); line(c, INK, 1, [[-8, 0], [-2, 1]]); flame(c, -11, -10, 0.55, '#ff3030', '#ff9a3a'); flame(c, 12, -9, 0.5, '#ff3030', '#ff9a3a'); flame(c, 0, -14, 0.5, '#ff3030', '#ffcf5a'); },
  earthsplitter: (c) => { shape(c, '#6a4a2a', [[-16, 6], [16, 6], [16, 16], [-16, 16]], null); line(c, W, 3, [[-14, 6], [-6, 6], [-2, 12], [2, 3], [7, 8], [14, 6]]); line(c, '#ffd9b0', 2, [[-2, 12], [-2, 3], [-6, -4]]); for (const [x, y, r] of [[-9, -6, 3.2], [0, -12, 3.6], [9, -5, 3], [13, -12, 2.2]]) shape(c, '#b08a60', [[x - r, y], [x, y - r], [x + r, y + 1], [x, y + r]], INK, 1); },
  executioner: (c) => { limb(c, '#8a5a2b', 3.2, [[-9, 14], [7, -12]]); shape(c, '#cfd6df', [[5, -15], [16, -9], [14, 2], [8, -3], [3, -4]], INK, 1.3); line(c, W, 1.4, [[8, -11], [14, -5]]); drop(c, -2, 6, 0.7, '#c22'); },
  skullcrusher: (c) => { skull(c, 0.85, '#e8e4d0'); line(c, '#e5484d', 1.5, [[2, -12], [-1, -8], [2, -5], [0, -2]]); limb(c, '#8a5a2b', 3, [[11, -14], [-1, -3]]); shape(c, '#aab4c2', [[4, -16], [17, -11], [14, -6], [1, -11]], INK, 1.2); for (const [x, y] of [[-12, 4], [13, 6], [-9, 12]]) line(c, W, 1.8, [[x, y], [x + (x < 0 ? -4 : 4), y - 3]]); },
  bladestorm: (c) => { for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2 + 0.4); sword(c, 0, -3, 0, 12); c.restore(); } arc(c, '#ffffffaa', 1.6, 0, 0, 14, 0.2, 2.2); arc(c, '#ffffffaa', 1.6, 0, 0, 14, 3.4, 5.3); oval(c, '#ffd0d0', 0, 0, 3, 3, null); },
  shield_bash: (c) => { shield(c, -2, 0, 1.15); star(c, 11, -9, 6, '#ffe25a', 5); star(c, 13, 6, 4, '#ffffff', 4); line(c, W, 2, [[14, -2], [18, -2]]); },
  iron_skin: (c) => { shape(c, '#8d97a6', [[-12, -8], [-5, -12], [-3, -9], [3, -9], [5, -12], [12, -8], [10, 6], [5, 13], [-5, 13], [-10, 6]], INK, 1.4); shape(c, '#aab4c2', [[-6, -6], [6, -6], [5, 8], [-5, 8]], null); line(c, INK, 1, [[0, -6], [0, 10]]); for (const [x, y] of [[-8, -4], [8, -4], [-6, 4], [6, 4]]) oval(c, '#e6c46a', x, y, 1.3, 1.3, null); },
  war_cry: (c) => { shape(c, '#e8dcc0', [[-14, 3], [-4, -4], [4, -9], [9, -9], [9, 8], [4, 7], [-4, 2]], INK, 1.3); line(c, '#8a5a2b', 3, [[-14, 3], [-10, 8]]); line(c, '#c9a24b', 2, [[4, -9], [4, 7]]); for (const [r, a] of [[6, 1], [11, 0.8], [16, 0.7]]) arc(c, W, 2, 9, -1, r, -a, a); },
  holy_smite: (c) => { shape(c, '#fff3a0', [[-3, -17], [3, -17], [7, 4], [-7, 4]], null); shape(c, '#ffffff', [[-1.5, -17], [1.5, -17], [3, 4], [-3, 4]], null); shape(c, '#ffe25a', [[-2, 4], [2, 4], [2, 9], [6, 9], [6, 13], [2, 13], [2, 17], [-2, 17], [-2, 13], [-6, 13], [-6, 9], [-2, 9]], INK, 1); },
  judgement: (c) => { line(c, '#ffe25a', 2.5, [[0, -13], [0, 12]]); line(c, '#ffe25a', 2.5, [[-12, -8], [12, -8]]); line(c, '#ffe25a', 3, [[-6, 13], [6, 13]]); for (const s of [-1, 1]) { line(c, '#fff3a0', 1, [[s * 12, -8], [s * 16, 1]]); line(c, '#fff3a0', 1, [[s * 12, -8], [s * 8, 1]]); shape(c, '#ffe25a', [[s * 16 - 4.5, 1], [s * 16 + 4.5, 1], [s * 16 + 3, 5], [s * 16 - 3, 5]], INK, 1); } },
  aegis: (c) => { glow(c, '#9fe8ff', 0, 0, 19); oval(c, '#2a4a66', 0, 0, 13, 13, '#9fe8ff'); oval(c, '#9fe8ff', 0, 0, 8.5, 8.5, null); shape(c, '#e8fbff', [[0, -11], [3, -3], [11, -3], [5, 3], [7, 11], [0, 6], [-7, 11], [-5, 3], [-11, -3], [-3, -3]], null); oval(c, '#2a4a66', 0, 0, 3, 3, null); },
  hammer_dawn: (c) => { for (let k = 0; k < 9; k++) { const a = Math.PI + (k / 8) * Math.PI; line(c, '#ffe25a', 2, [[Math.cos(a) * 12, 8 + Math.sin(a) * 12], [Math.cos(a) * 18, 8 + Math.sin(a) * 18]]); } arc(c, '#ffe25a', 3, 0, 8, 8, Math.PI, Math.PI * 2); line(c, '#6a4a2a', 3.2, [[-8, 15], [5, -4]]); shape(c, '#aab4c2', [[-1, -12], [13, -4], [10, 1], [-4, -7]], INK, 1.3); },
  // ---- Ranged: Basics, Sharpshooter, Beastmaster
  rapid_fire: (c) => { for (const y of [-8, 0, 8]) arrow(c, -14, y, 12 - (y === 0 ? 0 : 3), y, W, 1.8, 5); },
  power_shot: (c) => { arc(c, '#ffffff66', 2, 6, 0, 8, -1.2, 1.2); arc(c, '#ffffff33', 2, 6, 0, 13, -0.9, 0.9); arrow(c, -15, 0, 12, 0, '#ffd23f', 3.4, 9); shape(c, '#aab4c2', [[17, 0], [8, -5.5], [10, 0], [8, 5.5]], INK, 1); },
  poison_arrow: (c) => { arrow(c, -15, 4, 10, -7, '#d8e0c8', 2.2, 6); shape(c, '#64d24a', [[10, -7], [14, -8], [12, -3]], null); for (const [x, y] of [[8, 1], [12, 5], [3, 5]]) drop(c, x, y, 0.62, '#5fe040'); },
  multishot: (c) => { for (let k = -2; k <= 2; k++) { const a = k * 0.28; arrow(c, -14, 8, -14 + Math.cos(a - 0.45) * 27, 8 + Math.sin(a - 0.45) * 27, W, 1.7, 4.5); } },
  frost_arrow: (c) => { arrow(c, -15, 8, 5, -4, '#cfe8ff', 2.2, 5); snow(c, 9, -8, 8, '#bfeaff', 2); oval(c, '#8fe0ff', 9, -8, 2, 2, null); },
  arrow_storm: (c) => { oval(c, '#8d97a6', -6, -10, 9, 5, null); oval(c, '#aab4c2', 5, -12, 10, 6, null); oval(c, '#aab4c2', 0, -8, 12, 5, null); for (const x of [-10, -4, 2, 8, 13]) arrow(c, x - 4, -4, x, 11 + (x % 3), W, 1.5, 4); },
  deadeye: (c) => { shape(c, '#fff', [[-17, 0], [-8, -9], [8, -9], [17, 0], [8, 9], [-8, 9]], INK, 1.3); oval(c, '#ff5a3a', 0, 0, 7, 7, INK); oval(c, INK, 0, 0, 3, 3, null); line(c, W, 1.6, [[0, -17], [0, 17]]); line(c, W, 1.6, [[-17, 0], [-9, 0]]); line(c, W, 1.6, [[9, 0], [17, 0]]); },
  ricochet: (c) => { shape(c, '#6a5a4a', [[8, -16], [14, -16], [14, 16], [8, 16]], INK, 1.2); line(c, W, 2, [[-15, -12], [8, 2]]); line(c, W, 2, [[8, 2], [-8, 11]]); arrow(c, -8, 11, -15, 14, W, 2, 4); for (const [x, y] of [[8, 2], [3, 8]]) star(c, x + 1, y - 4, 3.5, '#ffe25a', 4); arrow(c, -16, -13, -9, -8.5, '#ffd23f', 2, 4); },
  snipe: (c) => { arc(c, W, 1.8, 0, 0, 12, 0, Math.PI * 2); for (const [x, y] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) line(c, W, 1.8, [[x * 7, y * 7], [x * 17, y * 17]]); for (const d of [-8, 8]) { line(c, '#ffffff99', 1, [[d, -2], [d, 2]]); line(c, '#ffffff99', 1, [[-2, d], [2, d]]); } oval(c, '#ff3030', 0, 0, 3.4, 3.4, null); oval(c, '#fff', 0, 0, 1, 1, null); },
  wolf_companion: (c) => wolf(c, 1.1),
  plague_arrow: (c) => { oval(c, '#5fb040', -4, -1, 11, 9, null); oval(c, '#7fd060', 4, -6, 8, 7, null); oval(c, '#7fd060', 5, 5, 7, 6, null); skull(c, 0.55, '#e8f0d0'); arrow(c, -16, 12, 14, -12, '#d8e0c8', 2.2, 5); },
  alpha_pack: (c) => { oval(c, '#ffe9a8', 5, -7, 7.5, 7.5, null); oval(c, '#3a2f55', 8.5, -9, 6.5, 6.5, null); shape(c, '#d8dce4', [[-14, 14], [-12, 3], [-8, -3], [-9, -9], [-4, -4], [0, -4], [4, 2], [2, 8], [6, 14]], INK, 1.2); oval(c, '#ffd23f', -6.4, -2, 1.3, 1.3, null); shape(c, INK, [[-10, -5], [-14, -3], [-10, -2]], null); for (const x of [-8, 0, 8]) oval(c, '#aab0bc', x, 15, 1.7, 1.7, null); },
  toxic_rain: (c) => { oval(c, '#4a5a4a', -6, -9, 10, 6, null); oval(c, '#5a6e55', 5, -10, 11, 6.5, null); oval(c, '#5a6e55', 0, -6, 13, 5, null); for (const [x, y] of [[-9, 2], [-2, 8], [5, 3], [11, 9], [-6, 12]]) drop(c, x, y, 0.62, '#6fe84a'); },
  snare_shot: (c) => { for (let k = 0; k < 8; k++) line(c, W, 1.2, [[0, 0], [Math.cos(k * 0.785) * 15, Math.sin(k * 0.785) * 15]]); for (const r of [5, 10, 15]) arc(c, W, 1.2, 0, 0, r, 0, 6.3); arrow(c, -17, 15, -3, 2, '#ffd23f', 2.2, 5); },
  dire_wolves: (c) => { c.save(); c.translate(-7, 2); wolf(c, 0.78, '#a9aebb'); c.restore(); c.save(); c.translate(8, -2); wolf(c, 0.9, '#e6e9f0'); c.restore(); oval(c, '#ff3030', 8 - 3.6, -3.5, 1.3, 1.3, null); oval(c, '#ff3030', 8 + 3.6, -3.5, 1.3, 1.3, null); },
  // ---- Magic: Basics, Elementalist, Necromancer
  magic_bolt: (c) => { for (const [x, y, r, a] of [[-12, 11, 1.4, 0.5], [-8, 8, 1.8, 0.7], [-4, 4, 2.4, 0.85]]) { c.globalAlpha = a; oval(c, '#bfe0ff', x, y, r, r, null); } c.globalAlpha = 1; glow(c, '#9ac8ff', 5, -4, 14); oval(c, '#e8f4ff', 5, -4, 7.5, 7.5, null); oval(c, '#7ab8ff', 5, -4, 4.5, 4.5, null); star(c, 12, -11, 3.5, '#fff', 4); },
  fireball: (c) => { shape(c, '#ff5a1a', [[-15, 14], [-6, 2], [-3, 8], [-9, 15]], null); shape(c, '#ffb03a', [[-13, 15], [-5, 5], [-2, 10]], null); oval(c, '#ff7a1a', 4, -3, 10, 10, null); oval(c, '#ffd23f', 4, -3, 6.5, 6.5, null); oval(c, '#fff3b0', 4, -3, 3, 3, null); flame(c, 5, -13, 0.5); },
  blood_lance: (c) => { line(c, '#5a3a2a', 3, [[-15, 14], [8, -9]]); shape(c, '#e8e4d0', [[7, -6], [10, -10], [14, -16], [16, -8], [12, -5]], INK, 1.2); shape(c, '#d02626', [[9, -8], [14, -14], [15, -9], [11, -6]], null); drop(c, 11, 8, 0.9); drop(c, 1, 11, 0.6, '#b01a1a'); drop(c, -9, 2, 0.5, '#b01a1a'); },
  flame_wave: (c) => { for (const [i, x] of [-11, -3, 5, 13].entries()) flame(c, x, 4 - (i % 2) * 3, 0.78 - i * 0.04, i % 2 ? '#ff6a1a' : '#ff8a2a'); line(c, '#ff5a1a', 2.5, [[-16, 14], [-8, 11], [0, 14], [8, 11], [16, 14]]); },
  chain_lightning: (c) => { oval(c, '#bfe8ff', -11, -9, 5, 5, null); oval(c, '#e8fbff', -11, -9, 2.4, 2.4, null); oval(c, '#bfe8ff', 11, 9, 5, 5, null); oval(c, '#e8fbff', 11, 9, 2.4, 2.4, null); line(c, '#fff', 2.4, [[-8, -7], [-2, -5], [-4, 0], [4, -1], [1, 4], [8, 6]]); line(c, '#9ad8ff', 1.2, [[-8, -7], [-2, -5], [-4, 0], [4, -1], [1, 4], [8, 6]]); oval(c, '#bfe8ff', 11, -9, 3, 3, null); line(c, '#fff', 1.6, [[-3, -1], [3, -7], [8, -8]]); },
  meteor: (c) => { shape(c, '#ff5a1a', [[-16, -16], [-5, -12], [-12, -5]], null); shape(c, '#ffb03a', [[-17, -9], [-4, -6], [-9, 1]], null); line(c, '#ff8a2a', 3, [[-15, -15], [-1, -1]]); shape(c, '#6a5a52', [[-2, -4], [7, -8], [14, -2], [12, 8], [4, 13], [-4, 7]], INK, 1.3); for (const [x, y] of [[4, -1], [9, 5], [1, 7]]) oval(c, '#4a3d38', x, y, 1.8, 1.4, null); },
  blizzard: (c) => { snow(c, 0, 0, 14, '#e8fbff', 2.4); arc(c, '#8fe0ff', 2, 0, 0, 17, 0.4, 1.6); arc(c, '#8fe0ff', 2, 0, 0, 17, 3.5, 4.7); for (const [x, y] of [[-13, -9], [12, -12], [-9, 13], [14, 9]]) oval(c, '#fff', x, y, 1.6, 1.6, null); },
  raise_skeleton: (c) => { shape(c, '#5a4a3a', [[-17, 8], [17, 8], [17, 17], [-17, 17]], null); for (const [x, y] of [[-10, 8], [-5, 10], [9, 9], [13, 8]]) oval(c, '#3a2e24', x, y, 2.6, 1.5, null); for (const [x, a] of [[-4, 0.15], [-0.5, 0], [3, -0.1], [6.5, -0.28]]) { line(c, '#e8e4d0', 2.2, [[x, 9], [x + a * 12, -4]]); oval(c, '#e8e4d0', x + a * 14, -6, 1.6, 2.2, null); } line(c, '#e8e4d0', 2.6, [[0, 9], [0, 0]]); oval(c, '#e8e4d0', 0, 0, 5, 3.5, null); },
  hemorrhage: (c) => { c.beginPath(); c.moveTo(0, 13); c.bezierCurveTo(-26, -3, -9, -20, 0, -7); c.bezierCurveTo(9, -20, 26, -3, 0, 13); c.fillStyle = '#c22030'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke(); line(c, '#ffd0d0', 1.6, [[-1, -5], [3, 0], [-2, 3], [2, 8]]); drop(c, -9, 11, 0.7); drop(c, 11, 9, 0.55); drop(c, 3, 16, 0.45); },
  lich_form: (c) => { shape(c, '#ffd23f', [[-10, -9], [-10, -17], [-5, -12], [0, -18], [5, -12], [10, -17], [10, -9]], INK, 1.1); oval(c, '#ff4aa0', 0, -13, 1.6, 1.6, null); c.save(); c.translate(0, 2); skull(c, 0.95, '#d8e4d8', '#4aff9a'); c.restore(); glow(c, '#4aff9a', 0, -2, 14); for (const x of [-4, 4]) oval(c, '#9affc8', x, -2, 1.8, 2.2, null); },
  army_dead: (c) => { c.save(); c.translate(0, -7); skull(c, 0.62); c.restore(); for (const x of [-9, 9]) { c.save(); c.translate(x, 6); skull(c, 0.55, '#c9c5b2'); c.restore(); } line(c, '#8a5a2b', 1.8, [[-15, 16], [-13, -4]]); line(c, '#8a5a2b', 1.8, [[15, 16], [13, -4]]); shape(c, '#c9d2dd', [[-13, -9], [-15, -3], [-11, -3]], null); shape(c, '#c9d2dd', [[13, -9], [15, -3], [11, -3]], null); },
  immolate: (c) => { oval(c, '#f0bd94', 0, 6, 8, 7, INK); for (const [x, y, w] of [[-7, -2, 2.4], [-3, -6, 2.4], [2, -6, 2.4], [6, -2, 2.2]]) { line(c, '#f0bd94', w, [[x, 4], [x * 1.1, y]]); } flame(c, 0, -6, 1.15); flame(c, -8, -7, 0.55, '#ff5a1a'); flame(c, 8, -7, 0.55, '#ff5a1a'); },
  storm_surge: (c) => { oval(c, '#5a6475', -7, -9, 9, 6, null); oval(c, '#6f7a8e', 5, -10, 11, 7, null); oval(c, '#6f7a8e', 0, -6, 13, 5.5, null); bolt(c, '#ffe25a', 0.62, -6, 7); bolt(c, '#fff', 0.78, 4, 6); bolt(c, '#ffe25a', 0.5, 12, 8); },
  soul_siphon: (c) => { shape(c, '#cfe4ee', [[-5, -3], [5, -3], [9, 6], [9, 13], [-9, 13], [-9, 6]], INK, 1.3); shape(c, '#6a4a2a', [[-3, -9], [3, -9], [3, -3], [-3, -3]], INK, 1); shape(c, '#4aff9a', [[-7, 7], [7, 7], [8, 12], [-8, 12]], null); curve(c, '#9affc8', 2.2, -14, -14, -2, -16, -1, -7); curve(c, '#9affc8', 1.6, 14, -12, 6, -16, 1, -6); oval(c, '#ffffffcc', -8, -13, 2, 2, null); oval(c, '#9affc8', 0, -12, 1.4, 1.4, null); },
  bone_storm: (c) => { for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3, r = 11; bone(c, Math.cos(a) * r, Math.sin(a) * r, a + Math.PI / 2 + 0.5, 11); } arc(c, '#ffffff55', 1.6, 0, 0, 15, 0.3, 2.6); arc(c, '#ffffff55', 1.6, 0, 0, 15, 3.5, 5.8); skull(c, 0.4, '#e8e4d0'); },
};

// ---- Passives: one pictogram per kind of bonus, a pip row for position along the route,
// a corner mark for the branch, and small chevrons for which of the two routes.
const STAT = {
  dmg:    (c) => { shape(c, '#fff', [[0, -14], [4, -2], [2, 7], [-2, 7], [-4, -2]], INK, 1.2); line(c, '#c9a24b', 2.6, [[-6, 7], [6, 7]]); line(c, '#6a4a2a', 2.6, [[0, 7], [0, 12]]); for (const s of [-1, 1]) line(c, '#ffe25a', 1.6, [[s * 9, -6], [s * 12, -10]]); },
  cdr:    (c) => { shape(c, '#e8dcc0', [[-8, -12], [8, -12], [2, 0], [8, 12], [-8, 12], [-2, 0]], INK, 1.2); shape(c, '#ffd23f', [[-5, 10], [5, 10], [2, 5], [-2, 5]], null); shape(c, '#ffd23f', [[-5, -10], [5, -10], [1, -4], [-1, -4]], null); line(c, '#8a5a2b', 2.2, [[-10, -12], [10, -12]]); line(c, '#8a5a2b', 2.2, [[-10, 12], [10, 12]]); },
  cost:   (c) => { shape(c, '#6fb0ff', [[0, -13], [7, -2], [7, 4], [0, 10], [-7, 4], [-7, -2]], INK, 1.2); line(c, '#fff', 2.6, [[-4, 0], [4, 0]]); arrow(c, 12, -9, 12, 1, '#ffe25a', 2, 4); },
  mana:   (c) => { shape(c, '#7ab8ff', [[0, -14], [8, -4], [5, 10], [-5, 10], [-8, -4]], INK, 1.2); shape(c, '#cfe8ff', [[0, -14], [3, -4], [0, 10], [-3, -4]], null); line(c, '#fff', 1.2, [[-5, -3], [5, -3]]); star(c, 10, -12, 3.2, '#fff', 4); },
  regen:  (c) => { arc(c, '#7ab8ff', 3, 0, 0, 10, 0.3, 4.2); arrow(c, 9, -4, 4, -9.5, '#7ab8ff', 2.5, 5); arc(c, '#7ab8ff', 3, 0, 0, 10, 3.5, 7.35); shape(c, '#7ab8ff', [[-9, 4], [-12, -3], [-3, 0]], null); drop(c, 0, 0, 0.95, '#cfe8ff'); },
  dr:     (c) => { shield(c, 0, 0, 1.15, '#8d97a6', '#6fb0ff'); line(c, W, 2, [[-3, -2], [0, 3], [5, -5]]); },
  dot:    (c) => { drop(c, 0, -4, 1.7, '#d02626'); drop(c, -10, 9, 0.8, '#7a1a8a'); drop(c, 10, 9, 0.8, '#ff6a1a'); for (const s of [-1, 1]) line(c, '#ffffff77', 1.4, [[s * 8, 2], [s * 10, 6]]); },
  summon: (c) => { arc(c, '#c9a0ff', 2, 0, 0, 12, 0, 6.3); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; oval(c, '#c9a0ff', Math.cos(a) * 12, Math.sin(a) * 12, 1.8, 1.8, null); line(c, '#c9a0ff', 1, [[Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a + 2.5133) * 12, Math.sin(a + 2.5133) * 12]]); } skull(c, 0.45, '#e8e4d0'); },
  stun:   (c) => { for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; star(c, Math.cos(a) * 9, Math.sin(a) * 6 - 4, 4.6, '#ffe25a', 5); } arc(c, '#fff', 1.6, 0, -4, 11, 0.2, 2.9); line(c, '#fff', 2.2, [[-8, 11], [8, 11]]); line(c, '#ffffff99', 1.6, [[-5, 14], [5, 14]]); },
};
export function drawPassive(c, a) {
  c.save(); c.scale(0.86, 0.86); c.translate(0, -1); STAT[a.stat](c); c.restore();
  for (let k = 0; k < a.rank; k++) oval(c, '#ffe25a', (k - (a.rank - 1) / 2) * 5, 15.5, 1.7, 1.7, null);       // rank pips
  if (a.branch === 1) oval(c, '#ff8a70', -13, -12, 3, 3, null);
  else if (a.branch === 2) shape(c, '#7ac8ff', [[13, -16], [16.5, -12], [13, -8], [9.5, -12]], null);
  if (a.side) for (const k of (a.side === 1 ? [-1] : [1])) line(c, '#ffffff', 1.6, [[k * 14 - 1.2, 8], [k * 14 + 1.2, 11], [k * 14 - 1.2, 14]]);
}

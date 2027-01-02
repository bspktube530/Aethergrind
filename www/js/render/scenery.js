// Layered backgrounds, buildings and resource nodes. World y = 0 is the walking line.
import { shape, oval, line, limb, glow, web, OUTLINE } from './draw.js';
import { pix, drawPix, swapped, isGreen, isOrange } from './pixart.js';
import { place, hasWorld, worldProps, signpost } from './world.js';
import { paintedBackdrop, paintedGround } from './bg.js';

const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const THEMES = {
  town:   { sky: ['#7ec8f0', '#ffe4bd'], far: '#9db3c8', mid: '#6f9e6a', grass: '#69b04a', dirt: '#9a7350', path: '#c9a878' },
  forest: { sky: ['#5fb6c9', '#d6f0b8'], far: '#5f9486', mid: '#35704a', grass: '#4f9a3c', dirt: '#6f5238', path: '#a88a5c' },
  nest:   { sky: ['#140f26', '#4a2c52'], far: '#2b2140', mid: '#1c1830', grass: '#33424a', dirt: '#231a28', path: '#4c3f52' },
  arena:  { sky: ['#2a1f3a', '#e0924e'], far: '#5a4a52', mid: '#3a2f3a', grass: '#d2ae74', dirt: '#a8834f', path: '#e0c488' },
  pit:    { sky: ['#1a1020', '#c24a2a'], far: '#4a3038', mid: '#2e2028', grass: '#a2804c', dirt: '#7a5a38', path: '#bc9c62' },
  frontier: { sky: ['#86aaa6', '#f2dca8'], far: '#7a8f88', mid: '#5a7a52', grass: '#7a9a42', dirt: '#6a5238', path: '#b49a6c' },
  bog:    { sky: ['#6a8a7a', '#cadcaa'], far: '#587a6a', mid: '#3a5a48', grass: '#4a6a3a', dirt: '#3a3a28', path: '#8a8458' },
  warcamp: { sky: ['#3a1818', '#e0743a'], far: '#4a2a28', mid: '#2e1a1a', grass: '#6a4a32', dirt: '#4a3226', path: '#8c6c4a' },
};

export function drawBackdrop(c, theme, camX, w, top, t) {
  const th = THEMES[theme];
  if (paintedBackdrop(c, theme, camX, w, top)) return;
  const g = c.createLinearGradient(0, top, 0, 0);
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  c.fillStyle = g; c.fillRect(0, top, w, -top);
  if (theme === 'arena' || theme === 'pit') { stands(c, theme, camX, w, top, t); return; }
  if (theme === 'nest') {
    glow(c, '#ffd6f0', w * 0.75, top * 0.7, 60); oval(c, '#f3e2f5', w * 0.75, top * 0.7, 18, 18, null);
    for (let i = 0; i < 30; i++) { c.fillStyle = '#ffffff66'; c.fillRect(noise(i) * w, top + noise(i + 50) * -top * 0.5, 1.5, 1.5); }
  } else {
    for (let i = 0; i < 5; i++) {
      const x = ((noise(i) * 900 + t * 0.004 - camX * 0.05) % (w + 160) + w + 160) % (w + 160) - 80;
      for (let k = -1; k <= 1; k++) oval(c, '#ffffffbb', x + k * 20, top * (0.55 + noise(i + 9) * 0.3) + Math.abs(k) * 4, 24, 12 - Math.abs(k) * 3, null);
    }
  }
  const layer = (factor, spacing, draw) => {
    const off = camX * factor;
    for (let i = Math.floor(off / spacing) - 2; i * spacing - off < w + 200; i++) draw(i * spacing - off, i);
  };
  layer(0.15, 230, (x, i) => shape(c, th.far, [[x - 180, 0], [x, -120 - noise(i) * 90], [x + 180, 0]], null));
  layer(0.4, 62, (x, i) => {
    const h = 60 + noise(i + 3) * 70;
    if (theme === 'town') { if (i % 3 === 0) oval(c, th.mid, x, -h * 0.35, 44, 36, null); return; }
    if (theme === 'frontier') {      // far palisade and watchtowers
      c.globalAlpha = 0.6;
      if (i % 4 === 0) { line(c, '#4a3a2a', 5, [[x - 6, -20], [x - 6, -92]]); line(c, '#4a3a2a', 5, [[x + 6, -20], [x + 6, -92]]); shape(c, '#3a2e22', [[x - 14, -92], [x + 14, -92], [x + 10, -108], [x - 10, -108]], null); }
      else for (let k = -1; k <= 1; k++) shape(c, '#4a3a2a', [[x + k * 9 - 4, -14], [x + k * 9 - 4, -58 - noise(i * 3 + k) * 14], [x + k * 9, -66 - noise(i * 3 + k) * 14], [x + k * 9 + 4, -58 - noise(i * 3 + k) * 14], [x + k * 9 + 4, -14]], null);
      c.globalAlpha = 1; return;
    }
    if (theme === 'bog') {           // dead trunks in the mist
      c.globalAlpha = 0.5; line(c, '#2e4a3a', 7 + noise(i) * 5, [[x, 0], [x + noise(i + 1) * 14 - 7, -h - 50]]);
      line(c, '#2e4a3a', 3, [[x, -h], [x + 22, -h - 24]]); line(c, '#2e4a3a', 3, [[x, -h * 0.6], [x - 20, -h * 0.9]]); c.globalAlpha = 1; return;
    }
    if (theme === 'warcamp') {       // spiked stakes, banners and smoke
      c.globalAlpha = 0.65; line(c, '#2a1a18', 4, [[x, 0], [x, -h - 30]]);
      if (i % 3 === 0) shape(c, '#8a1f2a', [[x, -h - 30], [x + 26, -h - 22 + Math.sin(t / 400 + i) * 3], [x, -h - 8]], null);
      else shape(c, '#2a1a18', [[x - 4, -h - 30], [x, -h - 44], [x + 4, -h - 30]], null);
      c.globalAlpha = 1; return;
    }
    if (theme === 'forest') {     // small, pale and far away: clearly not something to chop
      c.globalAlpha = 0.42; const s = 0.4 + noise(i + 8) * 0.25;
      shape(c, '#3f7d78', [[x - 26 * s, -30], [x, -30 - 120 * s], [x + 26 * s, -30]], null);
      c.globalAlpha = 1; return;
    }
    c.globalAlpha = 0.5;
    line(c, th.mid, 9 + noise(i) * 8, [[x, 0], [x + noise(i + 1) * 20 - 10, -h - 90]]);
    line(c, th.mid, 4, [[x, -h], [x + 30, -h - 30]]); line(c, th.mid, 4, [[x, -h * 0.7], [x - 28, -h]]);
    c.globalAlpha = 1;
  });
  if (theme === 'bog' || theme === 'warcamp') {   // low mist / smoky haze
    const col = theme === 'bog' ? '200,225,190' : '120,60,40';
    const haze = c.createLinearGradient(0, -150, 0, 0);
    haze.addColorStop(0, `rgba(${col},0)`); haze.addColorStop(1, `rgba(${col},${theme === 'bog' ? 0.6 : 0.4})`);
    c.fillStyle = haze; c.fillRect(0, -150, w, 150);
  }
  if (theme === 'forest') {       // haze and a low hedge line separate the backdrop from the playfield
    const haze = c.createLinearGradient(0, -130, 0, 0);
    haze.addColorStop(0, 'rgba(214,240,200,0)'); haze.addColorStop(1, 'rgba(214,240,200,0.55)');
    c.fillStyle = haze; c.fillRect(0, -130, w, 130);
    layer(0.6, 46, (x, i) => oval(c, '#5d9a62', x, -4, 34, 12 + noise(i + 31) * 10, null));
  }
}

// Arena walls: tiered stone stands full of onlookers, hanging banners and torches.
function stands(c, theme, camX, w, top, t) {
  const stone = theme === 'pit' ? '#3a2a30' : '#5e5058', dark = theme === 'pit' ? '#2a1c22' : '#3f343c';
  c.fillStyle = dark; c.fillRect(0, -190, w, 190);
  for (let tier = 0; tier < 3; tier++) {
    const y = -170 + tier * 44, off = camX * (0.12 + tier * 0.05);
    c.fillStyle = tier % 2 ? stone : dark; c.fillRect(0, y, w, 44);
    c.fillStyle = '#00000030'; c.fillRect(0, y + 38, w, 6);
    for (let i = Math.floor(off / 22) - 1; i * 22 - off < w + 30; i++) {
      const x = i * 22 - off + noise(i + tier * 31) * 8, k = noise(i * 3 + tier);
      if (k < 0.16) continue;               // empty seats
      const bob = Math.sin(t / (260 + k * 200) + i) * (theme === 'pit' ? 2.4 : 1.6);
      const col = ['#c45a4a', '#4a7ac4', '#d9b04a', '#6ab04a', '#9a5ac4', '#d9d0c0'][Math.floor(k * 6) % 6];
      oval(c, col, x, y + 32 + bob, 6, 8, null); oval(c, '#e8c8a0', x, y + 21 + bob, 4, 4.2, null);
      if (k > 0.9) line(c, '#e8c8a0', 2, [[x + 5, y + 28 + bob], [x + 9, y + 14 + bob + Math.sin(t / 180 + i) * 3]]);
    }
  }
  const off = camX * 0.3;
  for (let i = Math.floor(off / 190) - 1; i * 190 - off < w + 100; i++) {   // pillars with torches and banners
    const x = i * 190 - off;
    block(c, '#6a5c64', x - 9, -190, 18, 190); block(c, '#7d6e76', x - 13, -196, 26, 8);
    shape(c, noise(i + 5) > 0.5 ? '#8a1f2a' : '#1f3a8a', [[x - 22, -180], [x - 9, -180], [x - 9, -120], [x - 15, -112], [x - 22, -120]], '#1c1420', 1.2);
    glow(c, '#ffb03c', x + 14, -96, 22 + Math.sin(t / 130 + i) * 3); line(c, '#3a2a1a', 3, [[x + 9, -80], [x + 14, -92]]);
    oval(c, '#ffd36a', x + 14, -97 + Math.sin(t / 110 + i) * 1.2, 3.2, 5, null);
  }
  c.fillStyle = '#00000040'; c.fillRect(0, -6, w, 6);
}

// One big pond behind a run of neighbouring fishing spots: shore, deep water, glints, lily pads and reeds.
export function drawLake(c, x0, x1, t) {
  const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2 + 92, ry = 20;
  oval(c, '#6f5a3c', cx, 8, rx + 9, ry + 6, null);              // muddy bank
  oval(c, '#2f7fae', cx, 8, rx, ry, null);                       // water
  oval(c, '#3f9fc9', cx, 6, rx - 14, ry - 6, null);              // shallows catch more light
  oval(c, '#5dbbe0', cx - rx * 0.25, 3, rx * 0.4, ry * 0.4, null);
  c.globalAlpha = 0.5;
  for (let k = 0; k < Math.round(rx / 18); k++) {
    const gx = cx - rx + 20 + ((k * 61 + t / 40) % (rx * 2 - 40)), gy = 6 + Math.sin(k * 7) * 8;
    line(c, '#d8f4ff', 1.2, [[gx, gy], [gx + 7, gy]]);
  }
  c.globalAlpha = 1;
  for (const f of [-0.62, -0.1, 0.45, 0.8]) { const lx = cx + f * rx, ly = 12 + Math.sin(f * 9) * 5; oval(c, '#3f8f4a', lx, ly, 9, 3.2, null); oval(c, '#52ad5c', lx - 1, ly - 0.5, 5, 1.6, null); }
  for (const [x, s] of [[-rx + 6, 1], [-rx + 18, 0.8], [rx - 8, 1], [rx - 22, 0.75]]) for (const d of [-3, 0, 3]) line(c, '#5c8a3a', 2.2 * s, [[cx + x + d, 8], [cx + x + d * 1.8 + Math.sin(t / 700 + x) * 1.5, -20 * s - Math.abs(d) * 2]]);  drawDock(c, x0 - 66, x1 + 66, t);
}

// A weathered wooden pier along the back of the pond: this is the strip the hero walks and fishes from.
function drawDock(c, xa, xb, t) {
  const top = -2, face = 6, wood = ['#a77b4a', '#9a6f40', '#b2854f', '#936a3d'];
  for (let x = xa + 14; x < xb - 10; x += 56) {                         // pilings leaning into the water, with a ripple at each
    shape(c, '#4f3722', [[x - 3, face], [x + 3, face], [x + 2.5, 20], [x - 2.5, 20]], null);
    c.globalAlpha = 0.55; oval(c, '#0000', x, 20, 7 + Math.sin(t / 500 + x) * 1, 1.8, '#dff6ff'); c.globalAlpha = 1;
  }
  shape(c, '#5b4128', [[xa, face - 1], [xb, face - 1], [xb, face + 5], [xa, face + 5]], null);   // dark underside
  shape(c, '#00000022', [[xa + 6, face + 5], [xb - 6, face + 5], [xb - 14, face + 9], [xa + 14, face + 9]], null);
  shape(c, '#8a6238', [[xa, top], [xb, top], [xb, face], [xa, face]], null);                      // front board
  shape(c, '#b58a55', [[xa, top - 4], [xb, top - 4], [xb, top], [xa, top]], null);                // deck seen from above
  let k = 0;
  for (let x = xa; x < xb; x += 9, k++) {                                                          // deck planks
    shape(c, wood[k % 4], [[x, top - 4], [Math.min(x + 8.4, xb), top - 4], [Math.min(x + 8.4, xb), face], [x, face]], null);
    line(c, '#5b4128', 0.7, [[x, top - 4], [x, face]]);
    if (k % 3 === 0) { oval(c, '#3b2a1a', x + 2, top - 1, 0.6, 0.6, null); oval(c, '#3b2a1a', x + 6, face - 2, 0.6, 0.6, null); }
  }
  line(c, '#6b4a2a', 1.2, [[xa, top], [xb, top]]);                                                 // edge beam
  line(c, '#e0b97c55', 0.8, [[xa, top - 3.4], [xb, top - 3.4]]);
  for (const x of [xa + 5, xb - 5]) {                                                              // end posts with a rope hanging between them
    shape(c, '#6b4a2a', [[x - 2.2, top - 4], [x + 2.2, top - 4], [x + 2.2, -22], [x - 2.2, -22]], null);
    oval(c, '#8a6238', x, -22, 3, 1.6, null);
  }
  c.beginPath(); c.moveTo(xa + 5, -19); c.quadraticCurveTo((xa + xb) / 2, -2, xb - 5, -19); c.strokeStyle = '#d6c29a'; c.lineWidth = 1.2; c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1;
  for (const x of [xa + 30, xb - 34]) {                                                            // a bollard and a coiled bucket
    shape(c, '#5b4128', [[x - 2.5, top - 4], [x + 2.5, top - 4], [x + 2, -12], [x - 2, -12]], null);
    oval(c, '#7a5a38', x, -12, 3, 1.5, null);
  }
  shape(c, '#6f5230', [[xb - 62, top - 4], [xb - 48, top - 4], [xb - 50, -14], [xb - 60, -14]], null);   // crate
  line(c, '#4a3520', 1, [[xb - 61, -9], [xb - 49, -9]]);
}

export function drawGround(c, area, camX, w, bottom, t) {
  const th = THEMES[area.theme];
  const DEEP = { town: '#4a2f1f', forest: '#4a2f1f', nest: '#2a232b', arena: '#725e4b', frontier: '#663e28', warcamp: '#2e2622', pit: '#4a2f1c', bog: '#33251a' };      // carries the painted soil on downwards
  if (paintedGround(c, area.theme, camX, w, bottom, DEEP[area.theme])) return;
  c.fillStyle = th.dirt; c.fillRect(0, 0, w, bottom);
  c.fillStyle = th.grass; c.fillRect(0, -6, w, 14);
  c.fillStyle = th.path; c.fillRect(0, 6, w, 22);
  for (let i = Math.floor(camX / 37) - 1; i * 37 < camX + w + 40; i++) {
    const x = i * 37 - camX + noise(i) * 30;
    line(c, th.grass, 2, [[x - 4, -10], [x, -5], [x + 3, -13]]);
    oval(c, '#00000033', x + 12, 13 + noise(i + 2) * 12, 4, 2, null);
    if (noise(i + 5) > 0.55) oval(c, '#0002', x, 45 + noise(i + 7) * 60, 8, 4, null);
    if (area.theme !== 'nest' && noise(i + 11) > 0.75) oval(c, ['#ffd23f', '#ff7aa8', '#ffffff'][(i & 0xffff) % 3], x + 8, -9, 2.5, 2.5, null);
  }
}

// Town buildings: stone footing, timber frame, shingled roof and a hanging sign showing the trade.
const HOUSES_GREYHAVEN = [
  { x: 150, w: 150, wall: '#c9bda2', roof: '#6e3b34' },
  { x: 560, w: 190, wall: '#c4b394', roof: '#3d5266', sign: 'bag' },
  { x: 800, w: 170, wall: '#9d968c', roof: '#4a3a34', sign: 'anvil', forge: true },
];
const block = (c, fill, x, y, w, h, edge = '#2a2028') => { c.fillStyle = fill; c.fillRect(x, y, w, h); c.strokeStyle = edge; c.lineWidth = 1; c.strokeRect(x, y, w, h); };

function emblem(c, kind) {   // drawn about (0,0), roughly 24 px square
  if (kind === 'bag') { shape(c, '#c99a52', [[-4, -6], [4, -6], [10, 4], [7, 10], [-7, 10], [-10, 4]]); shape(c, '#c99a52', [[-3, -6], [-6, -11], [6, -11], [3, -6]]); line(c, '#5a3a20', 2, [[-4, -6], [4, -6]]); oval(c, '#ffd86a', 0, 3, 3.5, 3.5); }
  if (kind === 'melee') {
    shape(c, '#8d97a6', [[-8, -8], [8, -8], [7, 3], [0, 10], [-7, 3]]);
    for (const s of [-1, 1]) { line(c, '#2a2028', 4, [[s * 11, 11], [s * -11, -11]]); line(c, '#e6ecf2', 2.2, [[s * 11, 11], [s * -11, -11]]); line(c, '#c9a24b', 2.5, [[s * 10, 5], [s * 5, 10]]); }
  }
  if (kind === 'bow') { c.beginPath(); c.moveTo(-6, -12); c.quadraticCurveTo(14, 0, -6, 12); c.strokeStyle = '#c99a52'; c.lineWidth = 3; c.stroke(); line(c, '#eee', 1, [[-6, -12], [-6, 12]]); line(c, '#e6ecf2', 2, [[-11, 0], [9, 0]]); shape(c, '#e6ecf2', [[13, 0], [7, -4], [7, 4]]); line(c, '#e5604d', 2, [[-11, -3], [-8, 0], [-11, 3]]); }
  if (kind === 'magic') { line(c, '#c99a52', 2.5, [[-9, -9], [9, -9]]); oval(c, '#7fdcff', 10, -10, 3, 3); shape(c, '#6b4fbb', [[-12, 10], [12, 10], [5, 6], [1, -7], [-5, 6]]); line(c, '#ffd86a', 2, [[-5, 6], [5, 6]]); }
  if (kind === 'anvil') { shape(c, '#aeb7c4', [[-12, -5], [12, -5], [7, 1], [4, 1], [7, 9], [-7, 9], [-4, 1], [-8, 0]]); line(c, '#e6ecf2', 1.5, [[-9, -3], [10, -3]]); }
}

function house(c, x, h, t) {
  const half = h.w / 2, wallTop = -108;
  // chimney and smoke behind the roof
  block(c, '#7d746c', x + half * 0.42, -184, 18, 52);
  block(c, '#5d554e', x + half * 0.42 - 3, -188, 24, 7);
  for (let i = 0; i < 3; i++) { const p = (t / 3200 + i / 3 + h.x * 0.001) % 1; c.globalAlpha = 0.35 * (1 - p); oval(c, '#e8e4ea', x + half * 0.42 + 9 + p * 18, -192 - p * 46, 5 + p * 9, 4 + p * 7, null); c.globalAlpha = 1; }
  // walls, footing and timber frame
  block(c, h.wall, x - half, wallTop, h.w, 102);
  c.fillStyle = '#00000018'; c.fillRect(x - half, wallTop, h.w, 16);
  block(c, '#777069', x - half - 3, -24, h.w + 6, 18);
  for (let k = 0; k < h.w / 22; k++) line(c, '#4a443f', 1, [[x - half + k * 22 + 6, -24], [x - half + k * 22 + 6, -15]]);
  line(c, '#4a443f', 1, [[x - half, -15], [x + half, -15]]);
  for (const bx of [-half + 3, -24, 24, half - 3]) line(c, '#4f3826', 5, [[x + bx, -26], [x + bx, wallTop]]);
  line(c, '#4f3826', 5, [[x - half, -88], [x + half, -88]]);
  for (const s of [-1, 1]) line(c, '#4f3826', 3, [[x + s * (half - 4), -87], [x + s * (half - 24), -26]]);
  // door
  shape(c, '#4a3222', [[x - 16, -6], [x - 16, -50], [x - 9, -61], [x + 9, -61], [x + 16, -50], [x + 16, -6]], '#8a8078', 3);
  for (const k of [-8, 0, 8]) line(c, '#2e1f14', 1, [[x + k, -58], [x + k, -8]]);
  for (const y of [-44, -20]) line(c, '#3a3a40', 2.5, [[x - 14, y], [x - 3, y]]);
  oval(c, '#c9a24b', x + 9, -32, 2, 2, null);
  // windows
  for (const wx of [-half * 0.62, half * 0.62]) {
    block(c, '#3a2a1e', x + wx - 12, -78, 24, 30);
    block(c, h.forge ? '#ff9a3c' : '#f2cf7a', x + wx - 9, -75, 18, 24);
    line(c, '#3a2a1e', 2, [[x + wx, -75], [x + wx, -51]]); line(c, '#3a2a1e', 2, [[x + wx - 9, -63], [x + wx + 9, -63]]);
    block(c, '#6a5848', x + wx - 15, -48, 30, 5);
  }
  // roof with shingle courses
  const eave = half + 18, ridge = half * 0.4;
  shape(c, h.roof, [[x - eave, -104], [x - ridge, -170], [x + ridge, -170], [x + eave, -104]], '#1f1820', 2);
  for (let row = 1; row < 6; row++) {
    const y = -104 - row * 11, span = eave - (eave - ridge) * (row * 11) / 66;
    line(c, '#00000055', 1.5, [[x - span, y], [x + span, y]]);
    for (let k = -span + 8 + (row % 2) * 7; k < span - 4; k += 15) line(c, '#00000040', 1, [[x + k, y], [x + k, y + 10]]);
  }
  line(c, '#2e2430', 6, [[x - ridge - 3, -170], [x + ridge + 3, -170]]);
  line(c, '#5a4030', 5, [[x - eave, -103], [x + eave, -103]]);
  if (h.sign) {            // wooden board hanging on chains from a bracket at the roof's edge
    const sx = x + half + 14, sway = Math.sin(t / 900 + h.x) * 0.05;
    line(c, '#2a2028', 4, [[x + half - 4, -103], [sx + 16, -103]]);
    line(c, '#2a2028', 2, [[x + half, -84], [x + half + 14, -102]]);
    c.save(); c.translate(sx, -102); c.rotate(sway);
    line(c, '#55505a', 1.5, [[-12, 0], [-12, 10]]); line(c, '#55505a', 1.5, [[12, 0], [12, 10]]);
    shape(c, '#7a5232', [[-18, 10], [18, 10], [18, 40], [0, 46], [-18, 40]], '#2e1f14', 2.5);
    line(c, '#00000033', 1, [[-16, 20], [16, 20]]); line(c, '#00000033', 1, [[-16, 31], [16, 31]]);
    c.translate(0, 27); emblem(c, h.sign); c.restore();
  }
  if (h.forge) {           // anvil and quench barrel out front
    const ax = x - half + 22;
    block(c, '#5a4030', ax - 9, -16, 18, 16);
    shape(c, '#8d97a6', [[ax - 16, -27], [ax + 14, -27], [ax + 8, -21], [ax + 5, -21], [ax + 7, -16], [ax - 7, -16], [ax - 5, -21], [ax - 9, -22]]);
    block(c, '#6b4a2e', x + half - 30, -26, 20, 26); line(c, '#3a3a40', 2, [[x + half - 30, -18], [x + half - 10, -18]]); line(c, '#3a3a40', 2, [[x + half - 30, -6], [x + half - 10, -6]]);
  }
}

// Brindlewick is a stilted frontier camp rather than a stone town: every building is different from Greyhaven's.
const HUTS = [
  { x: 520, kind: 'forge', sign: 'anvil' },
  { x: 860, kind: 'tower' },
  { x: 1130, kind: 'tent', sign: 'bag' },
];
function sign(c, x, y, kind, t, seed) {
  const sway = Math.sin(t / 900 + seed) * 0.05;
  c.save(); c.translate(x, y); c.rotate(sway);
  line(c, '#55505a', 1.5, [[-12, -14], [-12, 0]]); line(c, '#55505a', 1.5, [[12, -14], [12, 0]]);
  shape(c, '#7a5232', [[-18, 0], [18, 0], [18, 30], [0, 36], [-18, 30]], '#2e1f14', 2.5);
  c.translate(0, 17); emblem(c, kind); c.restore();
}
function hut(c, x, h, t) {
  if (h.kind === 'forge') {            // low stone forge with a glowing mouth and a huge chimney
    block(c, '#6a645e', x - 90, -86, 180, 86); c.fillStyle = '#00000022'; c.fillRect(x - 90, -86, 180, 12);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) line(c, '#3d3833', 1, [[x - 90 + k * 20 + (r % 2) * 10, -86 + r * 21], [x - 90 + k * 20 + (r % 2) * 10, -65 + r * 21]]);
    block(c, '#5a544e', x + 40, -190, 34, 120); block(c, '#46403b', x + 36, -196, 42, 9);
    for (let i = 0; i < 4; i++) { const p = (t / 2600 + i / 4) % 1; c.globalAlpha = 0.4 * (1 - p); oval(c, '#cfc8c4', x + 57 + p * 24, -204 - p * 60, 7 + p * 10, 6 + p * 8, null); c.globalAlpha = 1; }
    shape(c, '#3a2e26', [[x - 100, -84], [x - 70, -118], [x + 70, -118], [x + 100, -84]], '#1f1820', 2);
    shape(c, '#1c1410', [[x - 56, 0], [x - 56, -46], [x - 38, -56], [x + 10, -56], [x + 28, -46], [x + 28, 0]], '#8a8078', 3);
    glow(c, '#ff7a1c', x - 14, -26, 54 + Math.sin(t / 120) * 5); oval(c, '#ffb03c', x - 14, -12, 20, 11, null); oval(c, '#fff1a8', x - 14, -10, 9, 5, null);
    for (let i = 0; i < 4; i++) { const p = (t / 700 + i / 4) % 1; c.globalAlpha = 1 - p; oval(c, '#ffd36a', x - 14 + Math.sin(i * 3 + t / 200) * 14, -14 - p * 36, 1.6, 1.6, null); c.globalAlpha = 1; }
    const ax = x + 62; shape(c, '#8d97a6', [[ax - 14, -22], [ax + 13, -22], [ax + 7, -17], [ax + 4, -17], [ax + 6, -11], [ax - 6, -11], [ax - 4, -17], [ax - 8, -18]]); block(c, '#5a4030', ax - 8, -11, 16, 11);
    sign(c, x - 100, -112, h.sign, t, x);
  } else if (h.kind === 'tower') {      // tall timber watchtower: platform, railing, ladder, lantern and a pennant
    for (const sx of [-1, 1]) limb(c, '#5a4030', 8, [[x + sx * 34, 0], [x + sx * 26, -150]]);
    for (const y of [-40, -90]) line(c, '#4a3424', 4, [[x - 32, y], [x + 32, y]]);
    line(c, '#4a3424', 3, [[x - 32, -40], [x + 26, -90]]); line(c, '#4a3424', 3, [[x + 32, -40], [x - 26, -90]]);
    block(c, '#7a5a38', x - 50, -158, 100, 14); block(c, '#8a6a44', x - 44, -212, 88, 54);
    for (let k = -3; k <= 3; k++) line(c, '#5a4028', 1.5, [[x + k * 12, -212], [x + k * 12, -158]]);
    shape(c, '#2f3f55', [[x - 58, -210], [x, -256], [x + 58, -210]], '#1f1820', 2);
    block(c, '#2a2018', x - 12, -196, 24, 38); glow(c, '#ffd36a', x, -176, 30 + Math.sin(t / 200) * 3); block(c, '#ffd36a', x - 9, -193, 18, 32);
    line(c, '#4a3424', 2, [[x, -256], [x, -290]]); shape(c, '#c9a24b', [[x, -288], [x + 30, -280 + Math.sin(t / 300) * 4], [x, -270]], '#1c1420', 1);
    for (let k = 0; k < 8; k++) line(c, '#6a4a2c', 3, [[x - 8, -4 - k * 18], [x + 8, -4 - k * 18]]); line(c, '#6a4a2c', 3, [[x - 8, 0], [x - 8, -150]]); line(c, '#6a4a2c', 3, [[x + 8, 0], [x + 8, -150]]);
    shape(c, '#2a2018', [[x - 36, 0], [x - 36, -34], [x - 28, -44], [x - 14, -44], [x - 14, 0]], '#8a8078', 2);
  } else {                               // market tent: striped canvas, open front, crates and barrels
    for (let k = 0; k < 6; k++) shape(c, k % 2 ? '#c9b890' : '#a8362e', [[x - 92 + k * 30.6, -86], [x - 61.4 + k * 30.6, -86], [x - 61.4 + k * 30.6 - (k - 2.5) * 2, -128 - Math.abs(k - 2.5) * -3], [x - 92 + k * 30.6, -128]], '#1f1820', 1.5);
    shape(c, '#8a2a24', [[x - 100, -86], [x, -156], [x + 100, -86]], '#1f1820', 2); for (let k = -3; k <= 3; k++) line(c, '#c9b890', 6, [[x + k * 26, -88 + Math.abs(k) * 0], [x + k * 14, -146 + Math.abs(k) * 4]]);
    for (let k = -4; k <= 4; k++) shape(c, '#a8362e', [[x + k * 22 - 11, -86], [x + k * 22 + 11, -86], [x + k * 22, -76]], '#1f1820', 1);
    block(c, '#3a2a1e', x - 86, -84, 14, 84); block(c, '#3a2a1e', x + 72, -84, 14, 84);
    block(c, '#6a4a2c', x - 66, -28, 132, 28); block(c, '#8a6038', x - 70, -34, 140, 8);
    for (const [px, col] of [[-48, '#c9a26a'], [-14, '#d9863a'], [20, '#9ac04a'], [52, '#c46a4a']]) { oval(c, col, x + px, -42, 14, 8); oval(c, '#ffffff30', x + px - 4, -45, 5, 3, null); }
    block(c, '#7a5232', x - 120, -46, 28, 46); line(c, '#3a2a1e', 2, [[x - 120, -34], [x - 92, -34]]); oval(c, '#7a5232', x + 110, -22, 14, 22); line(c, '#3a2a1e', 2, [[x + 96, -30], [x + 124, -30]]);
    sign(c, x + 96, -134, h.sign, t, x);
  }
}

// Things standing in the arenas: nothing but sand, stone and weapons on racks.
function arenaProps(c, area, camX, w, t) {
  const mid = area.width / 2 - camX;
  oval(c, '#00000022', mid, 10, 280, 20, null);
  c.globalAlpha = 0.5; oval(c, '#0000', mid, 10, 250, 15, '#8a6a3a'); c.globalAlpha = 1;
  for (const gx of [40 - camX, area.width - 40 - camX]) if (gx > -80 && gx < w + 80) {   // iron gates the monsters pour out of
    block(c, '#2a2228', gx - 34, -120, 68, 120); for (let k = -3; k <= 3; k++) line(c, '#4a4048', 3, [[gx + k * 9, -118], [gx + k * 9, -2]]);
    line(c, '#4a4048', 3, [[gx - 32, -60], [gx + 32, -60]]); shape(c, '#3a3038', [[gx - 40, -120], [gx, -146], [gx + 40, -120]], '#1c1420', 2);
  }
  for (let i = 0; i < 6; i++) {          // weapon racks and broken shields along the wall
    const x = 190 + i * 150 - camX; if (x < -40 || x > w + 40) continue;
    if (i % 2) { block(c, '#5a4030', x - 24, -34, 48, 6); for (const k of [-14, 0, 14]) line(c, '#aab4c2', 2.4, [[x + k, -34], [x + k + 3, -70]]); }
    else { oval(c, '#7a5232', x, -16, 14, 14); line(c, '#c9a24b', 2, [[x - 10, -16], [x + 10, -16]]); line(c, '#0008', 2, [[x - 4, -26], [x + 3, -6]]); }
  }
  if (area.theme === 'pit') for (let i = 0; i < 9; i++) { const x = 80 + i * 118 - camX; if (x < -20 || x > w + 20) continue; shape(c, '#6a5a52', [[x - 4, 6], [x, -22 - (i % 3) * 6], [x + 4, 6]], '#1c1420', 1); }
}
function boggyProps(c, area, camX, w, t, i, x, pick) {
  if (pick < 0.3) { oval(c, '#2a4a3a', x, 5, 36, 6, null); oval(c, '#ffffff22', x - 8, 4, 12, 2, null); }
  else if (pick < 0.55) for (let k = -3; k <= 3; k++) { line(c, '#7a9a4a', 2, [[x + k * 5, -1], [x + k * 5 + k, -22 - Math.abs(k) * -3]]); if (k % 2) oval(c, '#6a4a2a', x + k * 5 + k, -24, 2, 5, null); }
  else if (pick < 0.8) for (const [dx, s] of [[0, 1], [12, 0.7], [-10, 0.6]]) { line(c, '#d8d0b0', 3 * s, [[x + dx, 0], [x + dx, -9 * s]]); oval(c, '#5ac0a0', x + dx, -10 * s, 8 * s, 4.5 * s); oval(c, '#cfffe8', x + dx - 2, -11 * s, 2 * s, 1.2 * s, null); }
  else { shape(c, '#4a5a4a', [[x - 14, 0], [x - 8, -12], [x + 8, -13], [x + 15, 0]], '#2a342a', 1); }
}
function warProps(c, area, camX, w, t, i, x, pick) {
  if (pick < 0.25) { shape(c, '#6a5240', [[x - 34, 0], [x - 18, -50], [x + 18, -50], [x + 34, 0]], '#1c1420', 2); shape(c, '#2a1a14', [[x - 8, 0], [x - 4, -26], [x + 4, -26], [x + 8, 0]], null); shape(c, '#8a1f2a', [[x - 18, -50], [x, -64], [x + 18, -50]], '#1c1420', 1.5); }
  else if (pick < 0.5) { oval(c, '#2a1a14', x, 2, 18, 5, null); glow(c, '#ff7a1c', x, -10, 30 + Math.sin(t / 110 + i) * 4); for (const k of [-6, 0, 6]) shape(c, '#ffb03c', [[x + k - 3, -2], [x + k, -14 - Math.sin(t / 90 + k + i) * 4], [x + k + 3, -2]], null); }
  else if (pick < 0.75) { for (const k of [-10, 0, 10]) { line(c, '#4a3224', 3, [[x + k, 0], [x + k, -36]]); shape(c, '#4a3224', [[x + k - 3, -36], [x + k, -46], [x + k + 3, -36]], null); } oval(c, '#e8dcc0', x + 10, -40, 4.5, 4.5); oval(c, '#1c1420', x + 8.5, -40, 1, 1.4, null); oval(c, '#1c1420', x + 11.5, -40, 1, 1.4, null); }
  else { block(c, '#5a4030', x - 14, -18, 28, 18); block(c, '#6a5038', x - 6, -34, 24, 16); }
}

function palisade(c, camX, w) {
  for (let x = -camX % 120; x < w + 120; x += 120) { const k = Math.round((x + camX) / 120); line(c, '#5a4630', 6, [[x, 0], [x, -44 - noise(k) * 10]]); }
}
function kingsHall(c, camX, t) {      // the Goblin King's hall (no painted version yet)
  const x = 3090 - camX;
  shape(c, '#3a2a22', [[x - 190, 0], [x - 150, -150], [x - 30, -210], [x + 100, -150], [x + 140, 0]], '#8a1f2a', 4);
  shape(c, '#1c1210', [[x - 60, 0], [x - 50, -90], [x + 30, -90], [x + 40, 0]], null);
  for (const sx of [-130, 100]) { line(c, '#4a3224', 4, [[x + sx, 0], [x + sx, -150]]); shape(c, '#8a1f2a', [[x + sx, -148], [x + sx + 30, -138 + Math.sin(t / 300) * 4], [x + sx, -120]], '#1c1420', 1); }
}

export function drawProps(c, area, camX, w, t) {
  if (hasWorld()) {      // painted buildings and clutter; the vector versions below are the fallback
    worldProps(c, area, camX, w, t);
    return;
  }
  if (area.theme === 'town') {
    for (const h of HOUSES_GREYHAVEN) { const x = h.x - camX; if (x > -220 && x < w + 220) house(c, x, h, t); }
    return;
  }
  if (area.theme === 'frontier') {
    palisade(c, camX, w);
    for (const h of HUTS) { const x = h.x - camX; if (x > -240 && x < w + 240) hut(c, x, h, t); }
    for (const lx of [300, 700, 1000, 1280, 1560]) { const x = lx - camX; if (x < -20 || x > w + 20) continue; line(c, '#4a3a2a', 3, [[x, 0], [x, -66]]); glow(c, '#ffd36a', x + 8, -64, 26); line(c, '#4a3a2a', 2, [[x, -66], [x + 8, -66]]); oval(c, '#ffd36a', x + 8, -60, 3.5, 5.5, '#2a1c14'); }
    return;
  }
  if (area.arena) { arenaProps(c, area, camX, w, t); return; }
  if (area.theme === 'bog' || area.theme === 'warcamp') {
    for (let i = Math.floor(camX / 190) - 1; i * 190 < camX + w + 200; i++) {
      const x = i * 190 - camX + noise(i + 21) * 110, pick = noise(i + 40);
      (area.theme === 'bog' ? boggyProps : warProps)(c, area, camX, w, t, i, x, pick);
    }
    if (area.id === 'warcamp') kingsHall(c, camX, t);
    return;
  }
  for (let i = Math.floor(camX / 190) - 1; i * 190 < camX + w + 200; i++) {
    const x = i * 190 - camX + noise(i + 21) * 110, pick = noise(i + 40);
    if (area.theme === 'forest') {      // ground clutter only: every standing tree here can be chopped
      if (pick < 0.3) { for (const [dx, r] of [[-10, 11], [8, 14], [22, 9]]) oval(c, '#3f7f45', x + dx, -6, r, r * 0.75, null); oval(c, '#d94f5c', x + 6, -10, 2, 2, null); oval(c, '#d94f5c', x + 15, -5, 2, 2, null); }
      else if (pick < 0.55) for (let k = -3; k <= 3; k++) line(c, '#4f9148', 2, [[x, -2], [x + k * 6, -20 + Math.abs(k) * 3]]);
      else if (pick < 0.75) { shape(c, '#8d8a86', [[x - 14, 0], [x - 8, -10], [x + 6, -12], [x + 14, 0]], '#55524e', 1); }
      else if (pick < 0.9) for (const [dx, s] of [[0, 1], [11, 0.7]]) { line(c, '#e8dcc0', 3 * s, [[x + dx, 0], [x + dx, -9 * s]]); oval(c, '#c4553c', x + dx, -10 * s, 7 * s, 4 * s); }
    } else {
      web(c, x + 30, -112, 30);
      if (noise(i + 4) > 0.5) { oval(c, '#cfc8e0', x + 70, -8, 14, 18); oval(c, '#cfc8e0', x + 88, -4, 10, 12); line(c, '#8b84a0', 1, [[x + 60, -14], [x + 82, -4]]); }
    }
  }
  if (area.id === 'nest') {       // the lair
    const x = 3060 - camX;
    shape(c, '#130d1c', [[x - 190, 0], [x - 130, -170], [x - 20, -215], [x + 110, -150], [x + 150, 0]], '#4c3f52', 4);
    web(c, x - 60, -150, 80); web(c, x + 40, -90, 60);
  }
}

export function drawExit(c, x, label, t, left = x < 100, warn = false) {
  if (signpost(c, x, label, left, warn)) return;
  limb(c, '#7a5230', 5, [[x, 0], [x, -54]]);
  c.font = 'bold 11px Georgia, serif'; c.textAlign = 'center';
  const half = c.measureText(label).width / 2 + 10;
  const cx = x + (left ? half - 30 : -half + 30);
  shape(c, warn ? '#8a3a2e' : '#a9743f', [[cx - half, -74], [cx + half, -74], [cx + half, -52], [cx - half, -52]]);
  c.fillStyle = '#fff4cf'; c.fillText(label, cx, -59);
}

// Light drifting up from a lit waystone or portal.
function motes(c, t, n, spread, rise, colour = '#bdf6ff') {
  for (let i = 0; i < n; i++) { const p = (t / 1600 + i / n) % 1; c.globalAlpha = 1 - p; oval(c, colour, Math.sin(i * 2.4 + t / 700) * spread, -8 - p * rise, 2, 2, null); }
  c.globalAlpha = 1;
}

export function drawWaypoint(c, lit, t) {
  oval(c, lit ? '#3b5f86' : '#4a4854', 0, 2, 34, 8);
  if (lit) { glow(c, '#6fe8ff', 0, -38, 52 + Math.sin(t / 300) * 6); oval(c, '#0000', 0, 2, 25, 5, '#8ff0ff'); }
  if (place(c, lit ? 'waystone' : 'waystone_dark', 0, { y: 4 })) { if (lit) motes(c, t, 4, 20, 74); return; }
  shape(c, '#8d8a99', [[-15, 0], [-12, -52], [0, -70], [12, -52], [15, 0]]);
  const rune = lit ? '#8ff0ff' : '#4a4854';
  shape(c, rune, [[0, -50], [7, -39], [0, -28], [-7, -39]], null);
  line(c, rune, 2, [[0, -58], [0, -16]]); line(c, rune, 2, [[-6, -20], [6, -20]]);
  if (lit) for (let i = 0; i < 4; i++) { const p = (t / 1600 + i / 4) % 1; c.globalAlpha = 1 - p; oval(c, '#bdf6ff', Math.sin(i * 2.4 + t / 700) * 20, -8 - p * 74, 2, 2, null); c.globalAlpha = 1; }
}

const ROCK = { copper_rock: 'copper_rock', tin_rock: 'silver_rock', iron_rock: 'iron_rock', bog_rock: 'bog_rock', black_rock: 'black_rock' };
const HERB = { meadow_herb: 'meadow_flowers', night_herb: 'night_flowers', gloom_herb: 'gloomcap', hex_herb: 'hex_flowers' };
const STUMP = { ash_tree: 'stump_ash', dusk_tree: 'stump_dusk', mire_tree: 'stump_mire', iron_bark: 'stump_iron' };
const PICKED = { meadow_herb: 'picked_meadow', night_herb: 'picked_night', gloom_herb: 'picked_gloomcap', hex_herb: 'picked_hex' };
// Painted resource nodes. Returns false (vector art) when the atlas is missing.
function paintedNode(c, node, t, empty, active) {
  const kind = node.def.look.kind, id = node.def.id;
  if (!hasWorld()) return false;
  if (kind === 'water') {      // fish rising round the bobber; each spot runs out of step with its neighbours
    if (!empty) place(c, `fishing_${Math.floor(t / 240 + node.x / 37) % 4}`, 0, { y: 15 });
    return true;
  }
  if (kind === 'tree') {
    if (empty) return place(c, STUMP[id], 0, { y: 4 });
    c.transform(1, 0, Math.sin(t / 1100 + node.x) * 0.018 + (active ? Math.sin(t / 40) * 0.012 : 0), 1, 0, 0);     // wind
    return place(c, id, 0, { y: 5 });
  }
  if (kind === 'rock') return place(c, empty ? 'rock_pile' : ROCK[id], 0, { y: 4 });
  if (kind === 'herb') {
    if (empty) return place(c, PICKED[id], 0, { y: 4 });
    glow(c, node.def.look.bloom, 0, -18, 24);
    c.transform(1, 0, Math.sin(t / 900 + node.x) * 0.04, 1, 0, 0);
    return place(c, HERB[id], 0, { y: 4 });
  }
  glow(c, '#ffb347', 0, -18, 46 + Math.sin(t / 110) * 4);
  place(c, `cookfire_${Math.floor(t / 140) % 4}`, 0, { y: 6 });
  motes(c, t * 2.2, 3, 9, 50, '#ffd36a');
  return true;
}

export function drawNode(c, node, t, active) {
  const look = node.def.look, empty = node.depleted > 0;
  const shake = active ? Math.sin(t / 40) * 1.5 : 0;
  c.save(); c.translate(shake, 0);
  if (paintedNode(c, node, t, empty, active)) { c.restore(); return; }
  if (look.kind === 'tree' && pix('tree') && !empty) {
    const sway = Math.sin(t / 1100 + node.x) * 0.035 + (active ? Math.sin(t / 40) * 0.02 : 0);
    c.transform(1, 0, sway, 1, 0, 0);                       // wind: the crown leans more than the trunk
    drawPix(c, swapped('tree', look.leaf, isGreen, look.leaf), 4, 2);
  } else if (look.kind === 'rock' && pix('copper_ore')) {
    const ore = empty ? swapped('copper_ore', 'empty', isOrange, '#6a6870') : swapped('copper_ore', look.ore, isOrange, look.ore);
    if (empty) c.globalAlpha = 0.85;
    drawPix(c, ore, 2, 2);
  } else if (look.kind === 'water' && pix('fishing_spot')) {
    if (!empty) { c.globalAlpha = 0.85 + Math.sin(t / 500) * 0.1; drawPix(c, pix('fishing_spot'), 2.4, 26 + Math.sin(t / 700) * 0.8); c.globalAlpha = 1; }
    oval(c, '#e5484d', 0, 15, 3.5, 3.5, null); oval(c, '#fff', 0, 13.5, 3.5, 1.7, null);
  } else if (look.kind === 'tree') {
    limb(c, look.trunk, 15, [[0, 0], [0, empty ? -18 : -70]]);
    if (empty) oval(c, '#e8cc98', 0, -19, 9, 4);
    else {
      for (const [x, y, r] of [[-22, -76, 24], [22, -78, 24], [0, -103, 30], [0, -78, 26]]) oval(c, look.leaf, x, y, r, r * 0.82);
      for (const [x, y] of [[-20, -84], [6, -112], [18, -72]]) oval(c, '#ffffff30', x, y, 9, 6, null);
      shape(c, '#e8cc98', [[-7, -26], [3, -22], [-7, -18]]);   // axe notch: this one can be chopped
    }
  } else if (look.kind === 'rock') {
    shape(c, empty ? '#5a5860' : '#85828c', [[-28, 2], [-22, -22], [-4, -34], [18, -26], [30, 2]]);
    if (!empty) for (const [x, y] of [[-10, -16], [8, -22], [14, -7], [-2, -5]]) shape(c, look.ore, [[x, y - 6], [x + 6, y], [x, y + 5], [x - 6, y]]);
  } else if (look.kind === 'water') {
    // the water itself is the area's one big lake (drawLake); a spot is just rising fish and a bobber
    if (!empty) for (let k = 0; k < 3; k++) {
      const p = (t / 1400 + k / 3) % 1;
      c.globalAlpha = 1 - p; oval(c, '#0000', Math.sin(k * 2) * 14, 16, 6 + p * 18, 2 + p * 4, '#e8fbff'); c.globalAlpha = 1;
    }
    oval(c, '#ffffffaa', -18 + Math.sin(t / 500) * 2, 14, 2.5, 1.2, null); oval(c, '#ffffff88', 20 + Math.sin(t / 650) * 2, 19, 3, 1.3, null);
    oval(c, '#e5484d', 0, 15, 3.5, 3.5, null); oval(c, '#fff', 0, 13.5, 3.5, 1.7, null);
  } else if (look.kind === 'herb') {
    for (const x of [-18, -6, 6, 18]) {
      line(c, '#2f6a30', 2.5, [[x, 2], [x + Math.sin(t / 600 + x) * 2, empty ? -5 : -18]]);
      oval(c, '#4f9a44', x - 4, -6, 6, 3, null);
      if (!empty) { glow(c, look.bloom, x, -20, 9); oval(c, look.bloom, x + Math.sin(t / 600 + x) * 2, -20, 4, 4); }
    }
  } else {
    for (const [a, b] of [[-18, 14], [14, -18]]) limb(c, '#6b4426', 5, [[a, 2], [b, -5]]);
    glow(c, '#ffb347', 0, -16, 34);
    for (const [x, h, col] of [[-6, 22, '#ff7a2f'], [6, 26, '#ff9a2f'], [0, 18, '#ffe25a']]) shape(c, col, [[x - 7, -3], [x + Math.sin(t / 90 + x) * 3, -h - 6], [x + 7, -3]], null);
    line(c, '#555', 3, [[-22, 2], [-12, -30], [12, -30], [22, 2]]);
  }
  c.restore();
}

// The quest board: a timber frame with a little roof and one paper per open quest.
export function drawBoard(c, slots, t) {
  if (place(c, 'quest_board', 0, { y: 3 })) return;
  for (const x of [-34, 34]) limb(c, '#5a4030', 6, [[x, 0], [x, -84]]);
  shape(c, '#8a5f38', [[-40, -76], [40, -76], [40, -24], [-40, -24]], '#3a2616', 3);
  for (const y of [-59, -42]) line(c, '#00000033', 1, [[-38, y], [38, y]]);
  shape(c, '#6e3b34', [[-48, -74], [0, -96], [48, -74]]);
  slots.forEach((q, i) => {
    const x = -34 + (i % 3) * 24, y = -71 + Math.floor(i / 3) * 23;
    if (q) {
      shape(c, '#f1e5c4', [[x, y], [x + 19, y + 1], [x + 18, y + 19], [x + 1, y + 18]], '#6b5636', 1);
      for (const k of [8, 12, 15]) line(c, '#00000055', 1, [[x + 4, y + k], [x + 15, y + k]]);
      if (q.taken) { line(c, '#d63a3a', 2.5, [[x + 3, y + 3], [x + 16, y + 16]]); line(c, '#d63a3a', 2.5, [[x + 16, y + 3], [x + 3, y + 16]]); }
    }
    oval(c, '#c9d2dd', x + 9.5, y + 2, 1.6, 1.6);
  });
}

export function drawStash(c, t) {
  oval(c, '#0004', 0, 1, 30, 5, null);
  if (place(c, 'chest_pile', 0, { y: 3, k: 0.85 })) return;
  shape(c, '#8a5a30', [[-27, 0], [-27, -24], [27, -24], [27, 0]], '#2e1c0e', 2);
  shape(c, '#a66c38', [[-29, -23], [-27, -36], [-18, -42], [18, -42], [27, -36], [29, -23]], '#2e1c0e', 2);
  for (const x of [-18, 18]) line(c, '#c9a24b', 4, [[x, -40], [x, -2]]);
  line(c, '#c9a24b', 3, [[-28, -23], [28, -23]]);
  shape(c, '#e6c46a', [[-6, -28], [6, -28], [6, -16], [-6, -16]]);
  oval(c, '#3a2616', 0, -22, 2, 2.5, null);
}

// The way out after an arena win: a swirling blue gate.
export function drawArenaPortal(c, t) {
  oval(c, '#0004', 0, 1, 34, 6, null);
  glow(c, '#6fe8ff', 0, -52, 70 + Math.sin(t / 260) * 6);
  if (place(c, 'portal', 0, { y: 5 })) { motes(c, t * 1.2, 6, 18, 90); return; }
  oval(c, '#10243a', 0, -52, 26, 46, '#8ff0ff');
  for (let k = 0; k < 4; k++) oval(c, '#0000', 0, -52, 6 + k * 5 + Math.sin(t / 300 + k) * 1.5, 12 + k * 9, k % 2 ? '#bdf6ff' : '#6fa8ff', t / 900 + k);
  for (let i = 0; i < 6; i++) { const p = (t / 1400 + i / 6) % 1; c.globalAlpha = 1 - p; oval(c, '#bdf6ff', Math.sin(i * 2.2 + t / 500) * 18, -8 - p * 90, 2, 2, null); c.globalAlpha = 1; }
  for (const sx of [-1, 1]) block(c, '#6a5c64', sx * 32 - 5, -102, 10, 102);
  block(c, '#7d6e76', -37, -108, 74, 9);
}
// The reward chest: gold-bound, glowing, bobbing a little.
export function drawArenaChest(c, t, open = false) {
  const lift = Math.sin(t / 380) * 2;
  if (open && place(c, 'chest_open', 0, { y: 3 })) return;
  glow(c, '#ffd23f', 0, -26 + lift, 44 + Math.sin(t / 200) * 5);
  oval(c, '#0005', 0, 1, 30, 5, null);
  if (place(c, 'chest_closed', 0, { y: 3 })) { motes(c, t * 1.8, 5, 22, 70, '#fff3b0'); return; }
  c.save(); c.translate(0, lift);
  shape(c, '#7a4a22', [[-26, 0], [-26, -26], [26, -26], [26, 0]], '#2e1c0e', 2);
  shape(c, '#9a5e2c', [[-28, -25], [-26, -40], [-16, -48], [16, -48], [26, -40], [28, -25]], '#2e1c0e', 2);
  for (const x of [-17, 17]) line(c, '#ffd23f', 4.5, [[x, -46], [x, -2]]);
  line(c, '#ffd23f', 3.5, [[-27, -25], [27, -25]]);
  shape(c, '#fff1a8', [[-7, -31], [7, -31], [7, -17], [-7, -17]]); oval(c, '#3a2616', 0, -24, 2.4, 3, null);
  for (let i = 0; i < 5; i++) { const p = (t / 900 + i / 5) % 1; c.globalAlpha = 1 - p; oval(c, '#fff3b0', Math.sin(i * 2.7) * 22, -42 - p * 40, 1.8, 1.8, null); c.globalAlpha = 1; }
  c.restore();
}

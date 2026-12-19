// Layered backgrounds, buildings and resource nodes. World y = 0 is the walking line.
import { shape, oval, line, limb, glow, OUTLINE } from './draw.js';

const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const THEMES = {
  town:   { sky: ['#7ec8f0', '#ffe4bd'], far: '#9db3c8', mid: '#6f9e6a', grass: '#69b04a', dirt: '#9a7350', path: '#c9a878' },
  forest: { sky: ['#5fb6c9', '#d6f0b8'], far: '#5f9486', mid: '#35704a', grass: '#4f9a3c', dirt: '#6f5238', path: '#a88a5c' },
  nest:   { sky: ['#140f26', '#4a2c52'], far: '#2b2140', mid: '#1c1830', grass: '#33424a', dirt: '#231a28', path: '#4c3f52' },
};

export function drawBackdrop(c, theme, camX, w, top, t) {
  const th = THEMES[theme];
  const g = c.createLinearGradient(0, top, 0, 0);
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  c.fillStyle = g; c.fillRect(0, top, w, -top);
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
  if (theme === 'forest') {       // haze and a low hedge line separate the backdrop from the playfield
    const haze = c.createLinearGradient(0, -130, 0, 0);
    haze.addColorStop(0, 'rgba(214,240,200,0)'); haze.addColorStop(1, 'rgba(214,240,200,0.55)');
    c.fillStyle = haze; c.fillRect(0, -130, w, 130);
    layer(0.6, 46, (x, i) => oval(c, '#5d9a62', x, -4, 34, 12 + noise(i + 31) * 10, null));
  }
}

function web(c, x, y, r) {
  c.globalAlpha = 0.55;
  for (let a = 0; a < 8; a++) line(c, '#e8e4f8', 0.8, [[x, y], [x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r]]);
  for (let k = 1; k <= 3; k++) line(c, '#e8e4f8', 0.7, Array.from({ length: 9 }, (_, a) => [x + Math.cos(a * 0.785) * r * k / 3.3, y + Math.sin(a * 0.785) * r * k / 3.3]));
  c.globalAlpha = 1;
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
  for (const [x, s] of [[-rx + 6, 1], [-rx + 18, 0.8], [rx - 8, 1], [rx - 22, 0.75]]) for (const d of [-3, 0, 3]) line(c, '#5c8a3a', 2.2 * s, [[cx + x + d, 8], [cx + x + d * 1.8 + Math.sin(t / 700 + x) * 1.5, -20 * s - Math.abs(d) * 2]]);
}

export function drawGround(c, area, camX, w, bottom, t) {
  const th = THEMES[area.theme];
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
const HOUSES = [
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

export function drawProps(c, area, camX, w, t) {
  if (area.theme === 'town') {
    for (const h of HOUSES) { const x = h.x - camX; if (x > -220 && x < w + 220) house(c, x, h, t); }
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

export function drawExit(c, x, label, t) {
  limb(c, '#7a5230', 5, [[x, 0], [x, -54]]);
  c.font = 'bold 11px Georgia, serif'; c.textAlign = 'center';
  const half = c.measureText(label).width / 2 + 10;
  const cx = x + (x < 100 ? half - 30 : -half + 30);
  shape(c, '#a9743f', [[cx - half, -74], [cx + half, -74], [cx + half, -52], [cx - half, -52]]);
  c.fillStyle = '#fff4cf'; c.fillText(label, cx, -59);
}

export function drawWaypoint(c, lit, t) {
  oval(c, lit ? '#3b5f86' : '#4a4854', 0, 2, 34, 8);
  if (lit) { glow(c, '#6fe8ff', 0, -38, 52 + Math.sin(t / 300) * 6); oval(c, '#0000', 0, 2, 25, 5, '#8ff0ff'); }
  shape(c, '#8d8a99', [[-15, 0], [-12, -52], [0, -70], [12, -52], [15, 0]]);
  const rune = lit ? '#8ff0ff' : '#4a4854';
  shape(c, rune, [[0, -50], [7, -39], [0, -28], [-7, -39]], null);
  line(c, rune, 2, [[0, -58], [0, -16]]); line(c, rune, 2, [[-6, -20], [6, -20]]);
  if (lit) for (let i = 0; i < 4; i++) { const p = (t / 1600 + i / 4) % 1; c.globalAlpha = 1 - p; oval(c, '#bdf6ff', Math.sin(i * 2.4 + t / 700) * 20, -8 - p * 74, 2, 2, null); c.globalAlpha = 1; }
}

export function drawNode(c, node, t, active) {
  const look = node.def.look, empty = node.depleted > 0;
  const shake = active ? Math.sin(t / 40) * 1.5 : 0;
  c.save(); c.translate(shake, 0);
  if (look.kind === 'tree') {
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
      c.globalAlpha = 1 - p; oval(c, '#0000', Math.sin(k * 2) * 14, 8, 6 + p * 18, 2 + p * 4, '#e8fbff'); c.globalAlpha = 1;
    }
    oval(c, '#ffffffaa', -18 + Math.sin(t / 500) * 2, 6, 2.5, 1.2, null); oval(c, '#ffffff88', 20 + Math.sin(t / 650) * 2, 11, 3, 1.3, null);
    line(c, '#6a4a2a', 1.5, [[0, 8], [0, -6]]); oval(c, '#e5484d', 0, -8, 3.5, 3.5, null); oval(c, '#fff', 0, -9.5, 3.5, 1.7, null);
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
  shape(c, '#8a5a30', [[-27, 0], [-27, -24], [27, -24], [27, 0]], '#2e1c0e', 2);
  shape(c, '#a66c38', [[-29, -23], [-27, -36], [-18, -42], [18, -42], [27, -36], [29, -23]], '#2e1c0e', 2);
  for (const x of [-18, 18]) line(c, '#c9a24b', 4, [[x, -40], [x, -2]]);
  line(c, '#c9a24b', 3, [[-28, -23], [28, -23]]);
  shape(c, '#e6c46a', [[-6, -28], [6, -28], [6, -16], [-6, -16]]);
  oval(c, '#3a2616', 0, -22, 2, 2.5, null);
}

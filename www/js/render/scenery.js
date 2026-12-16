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
    if (theme === 'forest') { shape(c, th.mid, [[x - 34, -8], [x, -h - 40], [x + 34, -8]], null); oval(c, th.mid, x, -20, 40, 24, null); return; }
    line(c, th.mid, 9 + noise(i) * 8, [[x, 0], [x + noise(i + 1) * 20 - 10, -h - 90]]);
    line(c, th.mid, 4, [[x, -h], [x + 30, -h - 30]]); line(c, th.mid, 4, [[x, -h * 0.7], [x - 28, -h]]);
  });
}

function web(c, x, y, r) {
  c.globalAlpha = 0.55;
  for (let a = 0; a < 8; a++) line(c, '#e8e4f8', 0.8, [[x, y], [x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r]]);
  for (let k = 1; k <= 3; k++) line(c, '#e8e4f8', 0.7, Array.from({ length: 9 }, (_, a) => [x + Math.cos(a * 0.785) * r * k / 3.3, y + Math.sin(a * 0.785) * r * k / 3.3]));
  c.globalAlpha = 1;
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

const HOUSES = [
  { x: 150, w: 150, wall: '#e8d3a8', roof: '#b34a3c' }, { x: 490, w: 170, wall: '#dfc49a', roof: '#4a6e9a', sign: 'GOODS' },
  { x: 700, w: 160, wall: '#a9a3a0', roof: '#4b4450', sign: 'SMITHY' }, { x: 910, w: 160, wall: '#cdb385', roof: '#4f7a3a', sign: 'BOWYER' },
  { x: 1120, w: 140, wall: '#b9aadb', roof: '#4a3a86', sign: 'ARCANA' }, { x: 1450, w: 190, wall: '#e8d3a8', roof: '#8a5a2b' },
];

export function drawProps(c, area, camX, w, t) {
  if (area.theme === 'town') {
    for (const h of HOUSES) {
      const x = h.x - camX;
      if (x < -200 || x > w + 200) continue;
      const half = h.w / 2;
      shape(c, h.wall, [[x - half, -6], [x - half, -112], [x + half, -112], [x + half, -6]]);
      shape(c, h.roof, [[x - half - 16, -108], [x - half * 0.45, -168], [x + half * 0.45, -168], [x + half + 16, -108]]);
      for (const bx of [-half + 8, half - 8]) line(c, '#7a5230', 5, [[x + bx, -8], [x + bx, -108]]);
      shape(c, '#6b4426', [[x - 16, -6], [x - 16, -52], [x, -64], [x + 16, -52], [x + 16, -6]]);
      for (const wx of [-half * 0.6, half * 0.6]) { shape(c, '#ffe9a0', [[x + wx - 11, -82], [x + wx + 11, -82], [x + wx + 11, -58], [x + wx - 11, -58]]); line(c, OUTLINE, 1.2, [[x + wx, -82], [x + wx, -58]]); }
      if (h.sign) {
        shape(c, '#8a5a2b', [[x - 34, -104], [x + 34, -104], [x + 34, -88], [x - 34, -88]]);
        c.fillStyle = '#ffe9b0'; c.font = 'bold 11px Georgia, serif'; c.textAlign = 'center'; c.fillText(h.sign, x, -92);
      }
    }
    const fx = 1700 - camX;      // central well and banner
    limb(c, '#7a5230', 5, [[fx - 22, 0], [fx - 22, -62]]); limb(c, '#7a5230', 5, [[fx + 22, 0], [fx + 22, -62]]);
    shape(c, '#b34a3c', [[fx - 36, -58], [fx, -84], [fx + 36, -58]]);
    shape(c, '#9a96a0', [[fx - 28, 0], [fx - 28, -26], [fx + 28, -26], [fx + 28, 0]]);
    return;
  }
  for (let i = Math.floor(camX / 210) - 1; i * 210 < camX + w + 200; i++) {
    const x = i * 210 - camX + noise(i + 21) * 120;
    if (area.theme === 'forest') {
      limb(c, '#5f4028', 12, [[x, -4], [x, -90]]);
      for (const [dx, dy, r] of [[-24, -100, 30], [22, -105, 32], [0, -132, 36]]) oval(c, noise(i) > 0.5 ? '#3f8a45' : '#4c9a3f', x + dx, dy, r, r * 0.8);
      oval(c, '#3f8a45', x + 90, -10, 24, 14);
    } else {
      limb(c, '#2c2036', 14, [[x, -2], [x + 8, -90], [x - 6, -170]]);
      limb(c, '#2c2036', 6, [[x + 6, -80], [x + 48, -130]]);
      web(c, x + 30, -112, 36);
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
    else for (const [x, y, r] of [[-22, -76, 24], [22, -78, 24], [0, -103, 30], [0, -78, 26]]) oval(c, look.leaf, x, y, r, r * 0.82);
  } else if (look.kind === 'rock') {
    shape(c, empty ? '#5a5860' : '#85828c', [[-28, 2], [-22, -22], [-4, -34], [18, -26], [30, 2]]);
    if (!empty) for (const [x, y] of [[-10, -16], [8, -22], [14, -7], [-2, -5]]) shape(c, look.ore, [[x, y - 6], [x + 6, y], [x, y + 5], [x - 6, y]]);
  } else if (look.kind === 'water') {
    oval(c, '#3f9fc9', 0, 8, 58, 13);
    if (!empty) for (let k = 0; k < 3; k++) {
      const p = (t / 1400 + k / 3) % 1;
      c.globalAlpha = 1 - p; oval(c, '#0000', Math.sin(k * 2) * 25, 8, 6 + p * 18, 2 + p * 4, look.fish); c.globalAlpha = 1;
    }
    for (const x of [-52, -46, 50]) line(c, '#5c8a3a', 2.5, [[x, 8], [x + 2, -16]]);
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

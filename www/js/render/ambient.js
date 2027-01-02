// Background life from the `ambient` atlas (tools/slice_ambient.py). Nothing here touches the game: every
// position and frame comes from the clock, so it needs no state and looks the same after a reload.
import { atlas } from './atlas.js';

// Draw frame `i` of an animation with its anchor at (x, y).
function put(c, name, i, x, y, { k = 1, flip = false, alpha = 1 } = {}) {
  const a = atlas('ambient'), f = a?.ready && a.frames[`${name}${i}`];
  if (!f || alpha <= 0) return false;
  const u = a.unit * k;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  c.globalAlpha *= Math.min(1, alpha);
  c.drawImage(a.img, f.x, f.y, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  c.restore();
  return true;
}

// Which frame of a sequence is showing when each step lasts `ms`.
const step = (seq, t, ms, seed = 0) => seq[Math.floor(t / ms + seed) % seq.length];
const noise = (n) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

// ---------- things that stand in the scenery, behind trees, rocks and people ----------

// [animation, world x, world y, extra]
const BACK = {
  greyhaven: [['banner', 760, -108], ['banner', 1270, -104], ['laundry', 690, -6], ['cat', 478, 5], ['dog', 905, 5], ['mouse', 722, 7]],
  brindlewick: [['laundry', 440, 0], ['chicken', 590, 7], ['chicken', 622, 5, { flip: true, seed: 5 }], ['chicken', 790, 6, { seed: 9 }], ['dog', 1030, 6, { flip: true }], ['cat', 1215, 5],
    ['goat', 262, 5], ['mouse', 905, 7, { flip: true }]],
  woods: [['deer', 850, 1], ['deer', 2350, 1, { flip: true, seed: 11 }], ['badger', 640, 5], ['hedgehog', 1250, 6], ['beaver', 2365, 7],
    ['raccoon', 3000, 5, { flip: true }]],
  nest: [['raven', 960, 3], ['eggsac', 690, 4], ['eggsac', 1930, 4], ['eggsac', 2720, 4, { k: 1.25 }]],
  mire: [['beaver', 2365, 7], ['raccoon', 1310, 5], ['raven', 2060, 3]],
  warcamp: [['warflag', 545, 2], ['torch', 760, 3], ['warflag', 1090, 2, { flip: true, seed: 6 }], ['vulture', 1240, 3], ['torch', 1760, 3],
    ['warflag', 2200, 2], ['vulture', 2560, 3, { flip: true, seed: 8 }], ['torch', 2780, 3], ['warflag', 3180, 2, { seed: 3 }]],
};
const PLAY = {
  banner: (t, s) => step([0, 1, 2, 3], t, 240, s),
  laundry: (t, s) => step([0, 1, 2, 3], t, 420, s),
  cat: (t, s) => step([0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 1, 3, 0, 0, 0], t, 260, s),
  dog: (t, s) => step([0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 1, 2, 3, 0], t, 190, s),
  chicken: (t, s) => step([0, 0, 0, 0, 1, 2, 1, 2, 1, 3, 3, 0, 1, 2, 1, 0], t, 210, s),
  deer: (t, s) => step([0, 0, 0, 0, 0, 3, 0, 0, 1, 1, 2, 2, 2, 1, 1, 3], t, 520, s),
  eggsac: (t, s) => step([0, 0, 1, 2, 1, 0, 3, 0], t, 300, s),
  torch: (t, s) => step([0, 1, 2, 3], t, 120, s),
  warflag: (t, s) => step([0, 1, 2, 3], t, 230, s),
  vulture: (t, s) => step([0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 1, 3, 3], t, 300, s),
  owl: (t, s) => step([0, 0, 0, 0, 1, 1, 0, 0, 2, 3, 3, 0], t, 300, s),
  woodpecker: (t, s) => step([0, 0, 0, 1, 2, 1, 2, 1, 2, 3, 3, 0, 0], t, 120, s),
  badger: (t, s) => step([0, 0, 0, 1, 2, 1, 2, 1, 3, 3, 3, 0], t, 260, s),
  beaver: (t, s) => step([0, 0, 1, 2, 1, 2, 1, 3, 3, 3], t, 240, s),
  raccoon: (t, s) => step([0, 0, 0, 1, 2, 1, 2, 1, 3, 3], t, 260, s),
  hedgehog: (t, s) => step([0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 1, 3, 3, 0, 0], t, 320, s),
  raven: (t, s) => step([0, 0, 0, 0, 1, 2, 2, 0, 3, 0, 3, 0, 0], t, 300, s),
  goat: (t, s) => step([0, 0, 0, 0, 3, 3, 1, 2, 2, 1, 2, 2, 0], t, 420, s),
  mouse: (t, s) => step([0, 0, 0, 3, 3, 0, 1, 2, 1, 2, 1, 0], t, 230, s),
};

export function ambientBack(c, area, camX, w, t) {
  for (const [name, wx, y, more = {}] of BACK[area.id] || []) {
    const x = wx - camX;
    if (x > -160 && x < w + 160) put(c, name, PLAY[name](t, more.seed ?? wx % 13), x, y, more);
  }
}
// The painted street lamp takes the place of the plain lantern posts.
ambientBack.lamp = (c, x, t, seed) => put(c, 'lamp', step([0, 1, 2, 1, 3, 2], t, 150, seed % 7), x, 4);

// Spectators behind a plank stand along the back of an arena.
export function crowd(c, area, camX, w, t) {
  const who = area.theme === 'pit' ? 'jeerers' : 'folk';
  if (!atlas('ambient')?.ready) return;
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 172 - camX;
    if (x < -120 || x > w + 120) continue;
    put(c, who, step([0, 1, 2, 1, 2, 3, 0, 0], t, 230, i * 3), x, -52, { flip: i % 2 === 1 });
  }
  const left = Math.max(-10, 20 - camX), right = Math.min(w + 10, area.width - 20 - camX);
  c.fillStyle = '#4a2f1c'; c.fillRect(left, -55, right - left, 13);
  c.fillStyle = '#7a5230'; c.fillRect(left, -53, right - left, 4);
  c.fillStyle = '#2e1c0e'; c.fillRect(left, -56, right - left, 2); c.fillRect(left, -43, right - left, 2);
  for (let px = 40; px < area.width - 20; px += 86) if (px - camX > -10 && px - camX < w + 10) c.fillRect(px - camX, -55, 6, 55);
}

// ---------- things that fly, crawl and hop, in front of the scenery ----------

// A flock crossing the whole area now and then. height is world y, speed in units per second.
function flyers(c, area, camX, w, t, { name, seq, ms, count, height, speed, bob = 8 }) {
  const span = area.width + 700;
  for (let i = 0; i < count; i++) {
    const dir = noise(i + count) > 0.5 ? 1 : -1, run = (t / 1000 * speed * (0.85 + noise(i) * 0.3) + noise(i + 3) * span) % span;
    const x = (dir > 0 ? run - 350 : area.width + 350 - run) - camX;
    if (x < -40 || x > w + 40) continue;
    const y = height - noise(i + 7) * 60 + Math.sin(t / 420 + i * 2) * bob;
    put(c, name, step(seq, t, ms, i), x, y, { flip: dir < 0 });
  }
}

// Butterflies wander round one spot.
function butterflies(c, camX, w, t, spots) {
  spots.forEach((wx, i) => {
    const q = t / 1000 + i * 4.1, x = wx + Math.sin(q * 0.55) * 60 + Math.sin(q * 1.7) * 12 - camX;
    if (x < -30 || x > w + 30) return;
    const first = i % 2 ? 2 : 0;
    put(c, 'butterfly', first + (Math.floor(t / 130 + i) % 2), x, -46 + Math.sin(q * 1.3) * 18 + Math.sin(q * 4) * 3, { k: 0.7, flip: Math.cos(q * 0.55) < 0 });
  });
}

// Sits, takes a few hops, sits again, then comes back. Used by the rabbit and the frog.
function hopper(c, camX, w, t, name, wx, reach, y, seed) {
  const CYCLE = 5600, HOP = 380, n = 3, u = (t + seed * 1000) % (CYCLE * 2), back = u >= CYCLE, v = u % CYCLE;
  const going = v > CYCLE - n * HOP, j = going ? v - (CYCLE - n * HOP) : 0, hop = Math.floor(j / HOP), p = going ? (j % HOP) / HOP : 0;
  const done = going ? (hop + p) / n : 0, from = back ? wx + reach : wx, x = from + (back ? -reach : reach) * done - camX;
  if (x < -40 || x > w + 40) return;
  const frame = !going ? 0 : p < 0.2 ? 2 : p < 0.75 ? 1 : 3;
  const f = name === 'frog' ? (frame === 2 ? 1 : frame === 1 ? 2 : frame) : frame;      // the frog sheet crouches before it leaps
  put(c, name, f, x, y - (going ? Math.sin(p * Math.PI) * 10 : 0), { flip: back ? reach > 0 : reach < 0 });
}

// Strolls across its patch, stops, and strolls back.
function walker(c, camX, w, t, name, wx, reach, y, seed = 0) {
  const SPEED_UNITS = 16, walk = reach / SPEED_UNITS * 1000, REST = 2600, u = (t + seed * 1000) % ((walk + REST) * 2);
  const back = u >= walk + REST, v = back ? u - walk - REST : u, going = v < walk, done = going ? v / walk : 1;
  const x = wx + reach * (back ? 1 - done : done) - camX;
  if (x > -50 && x < w + 50) put(c, name, going ? Math.floor(t / 170) % 4 : 0, x, y, { flip: back });
}

// A spider climbing a trunk, fading in at the foot and out in the leaves.
function crawlers(c, camX, w, t, spots) {
  spots.forEach((wx, i) => {
    const p = ((t / 7000 + noise(i + 2)) % 1.4), x = wx - camX + Math.sin(p * 20) * 2;
    if (p > 1 || x < -30 || x > w + 30) return;
    const pause = p > 0.45 && p < 0.6, climb = p < 0.45 ? p : p < 0.6 ? 0.45 : p - 0.15;
    put(c, 'crawler', pause ? 0 : Math.floor(t / 90) % 4, x, -6 - (climb / 0.85) * 96, { alpha: Math.min(1, p * 10, (1 - p) * 6) });
  });
}

// A spider letting itself down on a thread from above the screen.
function danglers(c, camX, w, top, t, spots) {
  spots.forEach(([wx, low], i) => {
    const x = wx - camX;
    if (x < -30 || x > w + 30) return;
    const y = low - 28 + Math.sin(t / 2300 + i * 2.4) * 28;
    c.strokeStyle = '#e8e4f0aa'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, top); c.lineTo(x, y + 1); c.stroke();
    put(c, 'dangler', step([0, 0, 0, 1, 2, 3], t, 200, i * 2), x, y);
  });
}

// Eyes that open in the dark, blink, and are gone. They reopen somewhere near, not in the same spot.
function eyes(c, camX, w, t, kind, spots) {
  spots.forEach((wx, i) => {
    const CYCLE = 7000 + noise(i) * 5000, n = t / CYCLE + noise(i + 9), turn = Math.floor(n), v = (n - turn) * CYCLE;
    if (v > 2800) return;
    const x = wx + (noise(turn + i * 17) - 0.5) * 150 - camX, y = -70 - noise(turn + i * 31) * 80;
    if (x < -30 || x > w + 30) return;
    const frame = v < 160 ? 1 : v > 2640 ? 1 : v > 1500 && v < 1700 ? 2 : 0;
    put(c, kind, frame, x, y, { alpha: Math.min(1, v / 250, (2800 - v) / 250) * 0.95 });
  });
}

function leaves(c, camX, w, top, t, every) {
  for (let i = Math.floor(camX / every) - 1; i * every < camX + w + every; i++) {
    const p = (t / 9000 + noise(i + 11)) % 1, x = i * every + noise(i + 4) * every - camX + Math.sin(p * 11 + i) * 26 - p * 40;
    const from = Math.max(top, -230);
    put(c, 'leaf', Math.floor(t / 260 + i * 3) & 3, x, from + p * (4 - from), { alpha: Math.min(1, p * 6, (1 - p) * 6) });
  }
}

function swarm(c, camX, w, t, spots, y = -40) {
  spots.forEach((wx, i) => {
    const x = wx - camX + Math.sin(t / 2600 + i * 2) * 24;
    if (x > -60 && x < w + 60) put(c, 'fireflies', Math.floor(t / 300 + i) & 3, x, y + Math.sin(t / 1900 + i) * 8, { k: 0.85 });
  });
}

// Fog and rising embers fade from one drawing into the next.
function blend(c, name, x, y, t, ms, opts = {}) {
  const u = t / ms, i = Math.floor(u) & 3, p = u - Math.floor(u), a = opts.alpha ?? 1;
  put(c, name, i, x, y, { ...opts, alpha: a * (1 - p * p) });
  put(c, name, (i + 1) & 3, x, y, { ...opts, alpha: a * (1 - (1 - p) * (1 - p)) });
}
function fog(c, camX, w, t, every, alpha) {
  const drift = t / 90;
  for (let i = Math.floor((camX - drift) / every) - 1; i * every + drift < camX + w + every; i++) {
    blend(c, 'fog', i * every + drift - camX + noise(i) * 120, -14 - noise(i + 8) * 22, t + i * 700, 900, { alpha });
  }
}
function embers(c, camX, w, t, spots) {
  spots.forEach(([wx, y], i) => { const x = wx - camX; if (x > -60 && x < w + 60) blend(c, 'embers', x, y, t + i * 310, 240, { alpha: 0.9 }); });
}

// A bat that hangs from its perch, stretching now and then.
function roosts(c, camX, w, t, spots) {
  spots.forEach(([wx, y], i) => {
    const x = wx - camX;
    if (x > -30 && x < w + 30) put(c, 'roost', step([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 1, 3], t, 380, i * 5), x, y);
  });
}

function perched(c, camX, w, t, spots) {
  spots.forEach(([wx, y], i) => { const x = wx - camX; if (x > -30 && x < w + 30) put(c, 'squirrel', step([0, 0, 0, 1, 2, 1, 0, 3], t, 240, i * 3), x, y, { flip: i % 2 === 1 }); });
}

function ponds(c, camX, w, t, name, spots, y) {
  spots.forEach((wx, i) => {
    const x = wx - camX;
    if (x < -40 || x > w + 40) return;
    if (name === 'dragonfly') {
      const q = t / 1000 + i * 2.7;
      put(c, name, step([0, 1, 2, 1], t, 60, i), x + Math.sin(q * 0.8) * 55 + Math.sin(q * 2.9) * 8, y + Math.sin(q * 1.9) * 9, { flip: Math.cos(q * 0.8) < 0 });
    } else {
      const v = (t + noise(i) * 4000) % 3200;      // swell, burst, then quiet for a while
      if (v < 1900) put(c, name, 0, x, y, { k: 0.4 + (v / 1900) * 0.6 });
      else if (v < 2300) put(c, name, 1, x, y);
      else if (v < 2460) put(c, name, 2, x, y);
      else if (v < 2700) put(c, name, 3, x, y);
    }
  });
}

// A perched animal drawn in front of the trees.
function ambientStill(c, camX, w, t, name, wx, y) {
  const x = wx - camX;
  if (x > -50 && x < w + 50) put(c, name, PLAY[name](t, wx % 13), x, y);
}

const FRONT = {
  greyhaven(c, a, camX, w, top, t) {
    flyers(c, a, camX, w, t, { name: 'sparrow', seq: [0, 1, 2, 3], ms: 90, count: 5, height: -150, speed: 55 });
    butterflies(c, camX, w, t, [620, 1180]);
  },
  brindlewick(c, a, camX, w, top, t) {
    flyers(c, a, camX, w, t, { name: 'sparrow', seq: [0, 1, 2, 3], ms: 90, count: 4, height: -160, speed: 55 });
    butterflies(c, camX, w, t, [250, 790, 1390]);
  },
  woods(c, a, camX, w, top, t) {
    flyers(c, a, camX, w, t, { name: 'sparrow', seq: [0, 1, 2, 3], ms: 90, count: 7, height: -165, speed: 60 });
    perched(c, camX, w, t, [[318, -86], [2852, -90]]);
    for (const [name, wx, y] of [['owl', 225, -82], ['woodpecker', 466, -26], ['owl', 2935, -84], ['woodpecker', 2736, -26]]) ambientStill(c, camX, w, t, name, wx, y);
    walker(c, camX, w, t, 'fox', 1010, 150, 6);
    walker(c, camX, w, t, 'boar', 1420, 190, 5, 7);
    walker(c, camX, w, t, 'weasel', 2080, 130, 7, 3);
    crawlers(c, camX, w, t, [470, 2740]);
    butterflies(c, camX, w, t, [730, 820, 1480, 3040]);
    hopper(c, camX, w, t, 'rabbit', 590, 90, 5, 0);
    hopper(c, camX, w, t, 'rabbit', 2160, -110, 5, 4);
    swarm(c, camX, w, t, [1130, 2640]);
    leaves(c, camX, w, top, t, 260);
    eyes(c, camX, w, t, 'eyes_red', [1880]);
  },
  nest(c, a, camX, w, top, t) {
    eyes(c, camX, w, t, 'eyes_spider', [500, 1150, 1760, 2380, 3180]);
    eyes(c, camX, w, t, 'eyes_red', [900, 2080, 2850]);
    crawlers(c, camX, w, t, [205, 296, 380]);
    danglers(c, camX, w, top, t, [[760, -48], [1420, -62], [2140, -55], [2620, -66], [3330, -58]]);
    roosts(c, camX, w, t, [[455, -128], [1080, -106]]);
    flyers(c, a, camX, w, t, { name: 'bat', seq: [0, 1, 2, 1], ms: 80, count: 7, height: -125, speed: 80, bob: 18 });
    fog(c, camX, w, t, 520, 0.16);
  },
  mire(c, a, camX, w, top, t) {
    flyers(c, a, camX, w, t, { name: 'crow', seq: [0, 1, 2, 1], ms: 110, count: 4, height: -165, speed: 48 });
    ponds(c, camX, w, t, 'bubble', [880, 1190, 2390, 2550, 2640], 8);
    ponds(c, camX, w, t, 'dragonfly', [660, 1540, 2470, 2960], -48);
    hopper(c, camX, w, t, 'frog', 1580, 80, 6, 1);
    hopper(c, camX, w, t, 'frog', 2370, -70, 6, 3);
    swarm(c, camX, w, t, [330, 1480, 2860], -55);
    leaves(c, camX, w, top, t, 520);
    eyes(c, camX, w, t, 'eyes_goblin', [1150, 2150, 3200]);
    fog(c, camX, w, t, 360, 0.3);
  },
  warcamp(c, a, camX, w, top, t) {
    flyers(c, a, camX, w, t, { name: 'crow', seq: [0, 1, 2, 1], ms: 110, count: 6, height: -165, speed: 48 });
    embers(c, camX, w, t, [[2850, -70], [3300, -70], [1470, -60], [700, 4], [2560, 4]]);
    eyes(c, camX, w, t, 'eyes_goblin', [420, 1720, 2300]);
    fog(c, camX, w, t, 700, 0.1);
  },
  arena(c, a, camX, w, top, t) { embers(c, camX, w, t, [[480, -50], [915, -50]]); },
  pit(c, a, camX, w, top, t) {
    flyers(c, a, camX, w, t, { name: 'bat', seq: [0, 1, 2, 1], ms: 80, count: 3, height: -170, speed: 70, bob: 14 });
    embers(c, camX, w, t, [[260, 0], [840, 0]]);
  },
};

export function ambientFront(c, area, camX, w, top, t) {
  if (atlas('ambient')?.ready) FRONT[area.id]?.(c, area, camX, w, top, t);
}

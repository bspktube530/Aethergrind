// Painted buildings, clutter and landmarks from the `world` atlas (tools/slice_scenery.py).
import { atlas } from './atlas.js';
import { glow, oval } from './draw.js';

export const hasWorld = () => !!atlas('world')?.ready;

// Draw a sprite with the middle of its foot at (x, y). k scales it; returns false if the art is not there.
export function place(c, name, x, { y = 0, k = 1, flip = false } = {}) {
  const a = atlas('world'), f = a?.ready && a.frames[name];
  if (!f) return false;
  const u = a.unit * k;
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  c.drawImage(a.img, f.x, f.y, f.w, f.h, -f.ax * u, -f.ay * u, f.w * u, f.h * u);
  c.restore();
  return true;
}

// A way out: the painted signpost with the place's name split over its two boards.
export function signpost(c, x, label, left, warn) {
  if (!atlas('world')?.ready) return false;
  const sealed = label.startsWith('🔒'), words = label.replace(/[←→🔒]/gu, '').trim().split(' ');
  // Boards in the drawing: the upper one points right, the lower one left.
  const top = [words[0], -76], low = [words.slice(1).join(' '), -46];
  const rows = words.length > 1 ? [top, low] : [left ? [words[0], -46] : top];
  place(c, 'signpost', x, { y: 4 });
  c.textAlign = 'center'; c.fillStyle = warn ? '#ffd0c0' : '#fff4cf'; c.strokeStyle = '#2e1c0e'; c.lineWidth = 2.5; c.lineJoin = 'round';
  for (const [text, y] of rows) {
    let size = 11;
    do { c.font = `bold ${size}px Georgia, serif`; } while (c.measureText(text).width > 56 && --size > 6);
    c.strokeText(text, x, y); c.fillText(text, x, y);
  }
  if (sealed) { c.font = '14px system-ui, sans-serif'; c.fillText('🔒', x, -98); }
  return true;
}

// Fixed set pieces per area, back to front: [sprite, world x, scale].
const SET = {
  greyhaven: [['windmill', 300, 0.9], ['tavern', 150], ['apothecary', 400], ['lantern_post', 485], ['market_stall', 565], ['barracks', 815],
    ['lantern_post', 935], ['gryphon_fountain', 1065, 0.8], ['chapel', 1220, 0.95], ['gatehouse', 1385, 0.85], ['barrels', 690], ['crates', 915, 0.8], ['potion_shelf', 475, 0.7]],
  brindlewick: [['barn', 175], ['storage_hut', 370], ['forge_shed', 525], ['watchtower', 870], ['alchemy_tent', 1135], ['wagon', 1010, 0.9], ['gatehouse', 1660, 0.8],
    ['lantern_post', 300], ['lantern_post', 700], ['crates', 610, 0.8], ['barrels', 940, 0.8], ['sacks', 1215], ['lantern_post', 1280], ['barricade', 1560]],
  woods: [['stone_circle', 615], ['mine_entrance', 1065], ['rune_arch', 1660, 0.9], ['ruined_altar', 2230]],
  nest: [['obelisk', 455], ['dragon_skeleton', 1120], ['urns', 1800], ['egg_mound', 2150, 1.3], ['web_eggs', 2400, 1.3], ['bone_pile', 2800, 1.2], ['web_eggs', 3250, 1.5]],
  mire: [['crypt', 1430], ['ruined_altar', 2150], ['wreck', 1100], ['reeds', 1540, 1.2], ['obelisk', 2600, 0.9]],
  warcamp: [['hanging_cage', 640], ['cook_shelter', 1470], ['weapon_rack', 1575], ['skeleton_cage', 1980], ['scarecrow', 2130], ['skull_totem', 2720], ['brazier', 2850], ['king_hall', 3090], ['brazier', 3300], ['goblin_tent', 430], ['goblin_tent', 930], ['goblin_tent', 2420, 0.9]],
};
// Small things scattered between them, by theme.
const CLUTTER = {
  forest: ['grass_tuft', 'grass_tuft', 'berry_bush', 'mossy_log', 'brown_mushrooms', 'brambles', 'roots', 'fallen_log', 'hollow_log'],
  nest: ['egg_mound', 'web_eggs', 'urns', 'bone_pile', 'brambles'],
  bog: ['reeds', 'grass_tuft', 'toxic_mushrooms', 'hollow_log', 'brambles', 'mossy_log', 'roots'],
  warcamp: ['barricade', 'bone_pile', 'burnt_campfire', 'skull_totem', 'crates', 'broken_cart', 'sacks'],
};
const noise = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function worldProps(c, area, camX, w, t) {
  const seen = (x) => x > -260 && x < w + 260;
  if (area.arena) { arena(c, area, camX, w, t, seen); return; }
  const clutter = CLUTTER[area.theme];
  if (area.theme === 'bog') for (let i = Math.floor(camX / 260) - 1; i * 260 < camX + w + 260; i++) {
    const x = i * 260 - camX + noise(i + 5) * 140;
    place(c, 'puddle', x, { y: 9 });
  }
  if (area.id === 'nest') {       // the lair mouth
    const x = 3060 - camX;
    if (seen(x)) { oval(c, '#130d1c', x, -84, 62, 108, null); place(c, 'spider_arch', x, { y: 8, k: 1.35 }); place(c, 'corner_web', x - 90, { y: -130, flip: true }); }
  }
  for (const [name, wx, k = 1] of SET[area.id] || []) {
    const x = wx - camX;
    if (!seen(x)) continue;
    if (name === 'brazier') glow(c, '#ff8a2c', x, -76, 46 + Math.sin(t / 120 + wx) * 5);
    if (name === 'lantern_post') glow(c, '#ffd36a', x + 14, -62, 26 + Math.sin(t / 400 + wx) * 2);
    place(c, name, x, { y: 4, k });
  }
  if (!clutter) return;
  for (let i = Math.floor(camX / 190) - 1; i * 190 < camX + w + 200; i++) {
    const x = i * 190 - camX + noise(i + 21) * 110;
    if (area.theme === 'nest') place(c, i % 3 ? 'small_web' : 'corner_web', x + 30, { y: -90 - noise(i + 7) * 40, k: 0.9 });
    place(c, clutter[Math.floor(noise(i + 40) * clutter.length)], x, { y: 4, k: 0.8, flip: noise(i + 63) > 0.5 });
  }
}

// Iron gates the monsters pour out of, with racks and barrels along the wall.
function arena(c, area, camX, w, t, seen) {
  const mid = area.width / 2 - camX;
  oval(c, '#00000022', mid, 10, 280, 20, null);
  c.globalAlpha = 0.5; oval(c, '#0000', mid, 10, 250, 15, '#8a6a3a'); c.globalAlpha = 1;
  for (const gx of [50, area.width - 50]) if (seen(gx - camX)) place(c, 'iron_gate', gx - camX, { y: 4 });
  const wall = area.theme === 'pit' ? ['barricade', 'skull_totem', 'weapon_rack', 'spiked_pillar', 'bone_pile', 'barricade']
    : ['weapon_rack', 'barrels', 'brazier', 'weapon_rack', 'crates', 'brazier'];
  wall.forEach((name, i) => {
    const x = 190 + i * 145 - camX;
    if (!seen(x)) return;
    if (name === 'brazier') glow(c, '#ff8a2c', x, -62, 36 + Math.sin(t / 120 + i) * 4);
    place(c, name, x, { y: 2, k: 0.8 });
  });
}

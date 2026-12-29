// Characters and monsters. All are drawn with feet at (0,0), facing right.
import { shape, oval, line, limb, glow, OUTLINE } from './draw.js';
import { drawWeapon } from './weapons.js';
import { paintedMonster, paintedNpc, paintedSummon, paintedItem } from './painted.js';
import { ITEMS } from '../data/items.js';
import { heroReady, drawHeroRaster } from './herosprite.js';
import { drawPixSpider } from './pixart.js';

const isRobe = (l) => l.shape === 'robe' || /_robe$/.test(l.shape || '');
// Particles drifting off glowing boss weapons (drawn in the weapon's own space, grip at 0,0).
export function weaponFx(c, color, t) {
  glow(c, color, 0, -24, 26 + Math.sin(t / 260) * 3);
  for (let i = 0; i < 7; i++) {
    const p = (t / 1100 + i / 7) % 1;
    c.globalAlpha = (1 - p) * 0.9; oval(c, color, Math.sin(i * 2.9 + t / 400) * 7, -6 - p * 44, 1.7 * (1 - p) + 0.5, 1.7 * (1 - p) + 0.5, null); c.globalAlpha = 1;
  }
}
export function head(c, skin, hair, helm, hat, icon) {
  if (!icon) oval(c, skin, 1, -52, 10, 10.5);
  if (helm) {
    if (icon && !/^(brood|war)_/.test(helm.shape || '')) {   // plain helmet picture: dome, brow band, cheek guards, nasal bar
      if (icon === true) oval(c, '#14111c', 0, -48, 6.5, 6);   // item picture: hollow face opening; worn: the real face shows through
      shape(c, helm.color, [[-12, -42], [-13, -57], [-7, -66], [0, -69], [7, -66], [13, -57], [12, -42], [7, -42], [6, -52], [-6, -52], [-7, -42]]);
      line(c, helm.trim, 2.6, [[-12.5, -57], [12.5, -57]]); line(c, helm.trim, 2, [[0, -57], [0, -47]]);
      oval(c, helm.trim, 0, -67, 1.8, 1.8, null);
    } else {
    shape(c, helm.color, [[-11, -46], [-12, -58], [-5, -65], [6, -64], [12, -56], [3, -55], [1, -47]]);
    line(c, helm.trim, 2.5, [[-8, -59], [9, -59]]);
    }
    if (helm.shape === 'brood_plate') { for (const x of [-7, 0, 7]) shape(c, helm.trim, [[x - 2, -62], [x, -72], [x + 2, -62]]); line(c, helm.trim, 1.5, [[-10, -50], [-4, -46]]); }
    else if (helm.shape === 'brood_leather') { shape(c, helm.color, [[-13, -58], [2, -70], [13, -57], [3, -62]]); line(c, helm.trim, 1.2, [[-6, -64], [4, -60], [-3, -56], [6, -54]]); }
    else if (helm.shape === 'war_plate') { shape(c, '#2a2a30', [[-12, -47], [-12, -58], [-4, -64], [8, -63], [13, -55], [13, -47]]); shape(c, helm.trim, [[-9, -60], [-17, -72], [-4, -63]]); shape(c, helm.trim, [[9, -60], [18, -71], [4, -62]]); line(c, '#0a0a10', 3, [[-2, -52], [12, -52]]); line(c, helm.trim, 1.4, [[1, -64], [3, -48]]); }
    else if (helm.shape === 'war_leather') { shape(c, '#6b5236', [[-14, -45], [-13, -62], [-5, -68], [8, -66], [14, -56], [13, -45], [5, -50]]); for (const x of [-12, -6, 0, 6]) shape(c, '#8a6b45', [[x - 2, -62], [x, -69], [x + 2, -62]], null); shape(c, '#f3ead0', [[-10, -64], [-14, -74], [-6, -66]]); shape(c, '#f3ead0', [[8, -66], [14, -75], [13, -64]]); }
    else if (helm.shape === 'war_robe') { shape(c, helm.color, [[-14, -46], [-12, -62], [-2, -70], [10, -64], [14, -46], [8, -42], [-8, -42]]); shape(c, helm.trim, [[-8, -66], [-3, -78], [2, -67]]); shape(c, helm.trim, [[2, -67], [8, -77], [11, -64]]); oval(c, '#fff', 2, -58, 2.2, 2.2, null); oval(c, helm.trim, 2, -58, 1, 1, null); for (const x of [-10, 12]) shape(c, '#f3ead0', [[x - 1.5, -46], [x + 1.5, -46], [x, -38]], null); }
    else if (helm.shape === 'brood_robe') { shape(c, helm.color, [[-14, -48], [-12, -64], [0, -74], [12, -63], [14, -47], [8, -44], [-8, -44]]); oval(c, helm.trim, 1, -60, 2, 2, null); for (const x of [-9, 11]) line(c, helm.trim, 1, [[x, -46], [x + (x < 0 ? -2 : 2), -37]]); }
  } else {
    shape(c, hair, [[-11, -47], [-12, -59], [-4, -65], [7, -63], [12, -55], [4, -58], [-3, -56], [-5, -49]]);
    if (hat) shape(c, hat, [[-15, -57], [16, -57], [6, -61], [1, -76], [-7, -61]]);
  }
  if (!icon) oval(c, OUTLINE, 6, -52, 1.3, 2, null);
}

// Legs as [hip, knee, foot] for one side. A full stride takes about 470 ms.
export function legPose(pose, s) {
  const { t, moving, gather } = pose;
  if (moving) {
    const p = t / 75 + (s > 0 ? Math.PI : 0), swing = Math.sin(p), lift = Math.max(0, Math.cos(p));
    return [[s * 2, -22], [swing * 8 + 3, -13 - lift * 5], [swing * 13, -3 - lift * 9]];
  }
  if (gather?.kind === 'forage') return [[s * 2, -17], [s * 4 + 8, -9], [s * 6, -3]];
  if (gather) return [[s * 3, -22], [s * 6, -12], [s * 8, -3]];
  return [[s * 3, -22], [s * 4, -12], [s * 4, -3]];
}

export function offhand(c, look, t) {
  if (look.sprite) { c.save(); c.translate(-13, -30); const done = paintedItem(c, look); c.restore(); if (done) return; }
  if (look.shape === 'orb') {
    const y = -40 + Math.sin(t / 350) * 3;
    glow(c, look.color, -19, y, 16);
    oval(c, look.color, -19, y, 6.5, 6.5); oval(c, look.trim, -21, y - 2, 2, 2, null);
    oval(c, '#0000', -19, y, 10, 3.5, look.trim, Math.sin(t / 700) * 0.5);
  } else if (look.shape === 'book') {
    const y = -34 + Math.sin(t / 420) * 2;
    shape(c, look.color, [[-27, y - 9], [-18, y - 6], [-9, y - 9], [-9, y + 6], [-18, y + 9], [-27, y + 6]]);
    shape(c, '#f4ecd0', [[-25, y - 7], [-18, y - 4], [-11, y - 7], [-11, y + 3], [-18, y + 6], [-25, y + 3]], null);
    line(c, look.color, 1.5, [[-18, y - 4], [-18, y + 6]]);
    glow(c, look.trim, -18, y - 10, 10);
  } else {
    shape(c, look.color, [[-20, -40], [-6, -38], [-7, -26], [-13, -19], [-21, -27]]);
    line(c, look.trim, 2.5, [[-13, -36], [-13, -23]]); line(c, look.trim, 2.5, [[-19, -33], [-8, -32]]);
  }
}

// Where the hand is and what it holds while working. Every job moves differently.
export function workPose(c, gather, t) {
  const cycle = (ms) => (t % ms) / ms;
  const ease = (x) => x * x;
  if (gather.kind === 'chop') {          // wind back, then a flat swing into the trunk
    const p = cycle(720), back = p < 0.62 ? p / 0.62 : 1 - ease((p - 0.62) / 0.38) * 1;
    const angle = 1.55 - back * 2.1, hand = [15 - back * 14, -29 - back * 6];
    return { hand, angle, twist: -back * 0.1, after: () => {
      if (p > 0.95 || p < 0.14) for (let i = 0; i < 5; i++) { const q = (p + 0.05) % 1 * 5; shape(c, '#d9b77a', [[34 + q * (i - 2) * 9, -30 + i * 3 - q * 14 + q * q * 18], [38 + q * (i - 2) * 9, -28 + i * 3 - q * 14 + q * q * 18], [34 + q * (i - 2) * 9, -26 + i * 3 - q * 14 + q * q * 18]], null); }
    } };
  }
  if (gather.kind === 'mine') {          // high overhead lift, heavy drop
    const p = cycle(900), up = p < 0.7 ? Math.sin((p / 0.7) * Math.PI / 2) : 1 - ease((p - 0.7) / 0.3);
    const angle = 2.0 - up * 2.5, hand = [16 - up * 11, -22 - up * 30];
    return { hand, angle, twist: (1 - up) * 0.16, after: () => {
      if (p > 0.97 || p < 0.16) { const q = ((p + 0.03) % 1) * 5; for (let i = 0; i < 6; i++) { const a = -0.4 - i * 0.45; line(c, i % 2 ? '#ffe27a' : '#ffffff', 2, [[36 + Math.cos(a) * q * 14, -10 + Math.sin(a) * q * 14], [36 + Math.cos(a) * (q * 14 + 5), -10 + Math.sin(a) * (q * 14 + 5)]]); } }
    } };
  }
  if (gather.kind === 'fish') {          // rod held out, float bobbing, a sharp tug now and then
    const p = cycle(2600), tug = p > 0.82 ? Math.sin((p - 0.82) / 0.18 * Math.PI) : 0;
    const hand = [13, -31 - tug * 8], angle = 0.95 - tug * 0.55;
    return { hand, angle, twist: -tug * 0.08, rod: true, after: () => {
      const tip = [hand[0] + Math.sin(angle) * 30, hand[1] - Math.cos(angle) * 30], bx = 56, by = 15 + Math.sin(t / 240) * 1.5 + tug * 5;
      line(c, '#e8f6ff', 0.9, [tip, [(tip[0] + bx) / 2, (tip[1] + by) / 2 + 8 - tug * 10], [bx, by]]);
      oval(c, '#e5604d', bx, by, 3, 3); oval(c, '#fff', bx, by - 1.5, 1.5, 1.2, null);
      for (const k of [0, 0.5]) { const q = (t / 1100 + k) % 1; c.globalAlpha = (1 - q) * 0.8; oval(c, '#0000', bx, 16, 3 + q * 13, 1 + q * 3, '#dff6ff'); c.globalAlpha = 1; }
      if (tug > 0.5) for (const d of [-1, 1]) oval(c, '#cfefff', bx + d * 6, -6 - tug * 6, 1.6, 2.4, null);
    } };
  }
  if (gather.kind === 'forage') {        // crouch, reach down, pluck, drop into the basket
    const p = cycle(1100), reach = Math.sin(p * Math.PI);
    const hand = [8 + reach * 9, -26 + reach * 9];
    return { hand, angle: null, twist: 0.22, crouch: 6, after: () => {
      shape(c, '#b98a4a', [[-24, -11], [-8, -11], [-10, 0], [-22, 0]]); line(c, '#6b4a2a', 1.5, [[-23, -6], [-9, -6]]);
      c.beginPath(); c.moveTo(-23, -11); c.quadraticCurveTo(-16, -21, -9, -11); c.strokeStyle = '#6b4a2a'; c.lineWidth = 2; c.stroke();
      for (const [x, y] of [[-20, -12], [-15, -13], [-11, -12]]) oval(c, '#8ee06a', x, y, 2.6, 2);
      if (p > 0.35 && p < 0.8) oval(c, '#8ee06a', hand[0] + 2, hand[1] - 2, 3.5, 2.5);
      if (p > 0.4 && p < 0.7) for (let i = 0; i < 3; i++) oval(c, '#c8f59a', 26 + i * 6, -8 - (p - 0.4) * 50 - i * 3, 1.8, 1.2, null);
    } };
  }
  // cooking: slow stir with a pan
  const a = t / 260, hand = [18 + Math.cos(a) * 3, -27 + Math.sin(a) * 2];
  return { hand, angle: null, twist: 0.05, after: () => {
    oval(c, '#55525c', hand[0] + 14, hand[1] + 4, 11, 4); line(c, '#3a3840', 3, [hand, [hand[0] + 5, hand[1] + 3]]);
    for (let i = 0; i < 3; i++) { const q = (t / 900 + i / 3) % 1; c.globalAlpha = 0.6 * (1 - q); oval(c, '#eee', hand[0] + 12 + i * 3 + Math.sin(q * 6) * 3, hand[1] - q * 22, 2 + q * 3, 2 + q * 3, null); c.globalAlpha = 1; }
  } };
}

// ---- Armour pieces. The hero and the item icons both call these, so an icon is the worn piece, shrunk.
const SETS = ['brood_plate', 'brood_leather', 'brood_robe', 'war_plate', 'war_leather', 'war_robe'];
const kindOf = (l) => (l?.shape || '').replace(/^(brood|war)_/, '');   // plate | leather | robe
const isWar = (l) => (l?.shape || '').startsWith('war_');

function drawBody(c, body, t, moving) {
  if (isRobe(body)) shape(c, body.color, [[-10, -40], [9, -40], [13, -9], [-12 - (moving ? 4 : 0), -9]]);
  shape(c, body.color, [[-10, -42], [9, -42], [10, -21], [-10, -21]]);
  line(c, body.trim, 2.5, [[-10, -23], [10, -23]]);
  line(c, body.trim, 2, [[1, -41], [1, isRobe(body) ? -10 : -25]]);
  if (body.shape === 'plate') for (const x of [-10, 9]) oval(c, body.color, x, -40, 5, 4);
  if (body.shape === 'brood_plate') {            // chitin plates, spiked shoulders, fang-trimmed waist
    for (const x of [-11, 10]) { oval(c, body.color, x, -40, 6, 5); shape(c, body.trim, [[x - 2, -43], [x, -52], [x + 2, -43]]); }
    for (const y of [-36, -30]) line(c, body.trim, 1.5, [[-8, y], [8, y]]);
    for (const x of [-8, -3, 3, 8]) shape(c, '#f3ead0', [[x - 1.5, -23], [x, -17], [x + 1.5, -23]], null);
  } else if (body.shape === 'brood_leather') {   // hide straps and a web-stitched cross
    line(c, body.trim, 1.6, [[-9, -41], [9, -22]]); line(c, body.trim, 1.6, [[9, -41], [-9, -22]]);
    for (const y of [-34, -28]) oval(c, body.trim, 0, y, 1.4, 1.4, null);
    shape(c, body.color, [[-11, -42], [-6, -45], [-3, -41]]);
  } else if (body.shape === 'brood_robe') {      // web-patterned robe with hanging tendrils
    line(c, body.trim, 1, [[-5, -40], [-7, -12]]); line(c, body.trim, 1, [[6, -40], [8, -12]]);
    for (const y of [-34, -26, -18]) line(c, body.trim, 0.8, [[-8, y], [8, y + 2]]);
    for (const x of [-10, -5, 0, 5, 10]) line(c, body.trim, 1.2, [[x, -11], [x + Math.sin(t / 300 + x) * 1.5, -5]]);
  } else if (body.shape === 'war_plate') {       // warplate: iron slabs, horned pauldrons, tusk-studded belt
    for (const x of [-11, 10]) { const d = x < 0 ? -1 : 1; shape(c, '#3a3a42', [[x - 6, -39], [x - 4, -46], [x + 4, -46], [x + 6, -39], [x, -36]]); shape(c, body.trim, [[x + d * 5, -45], [x + d * 9, -56], [x + d * 1, -46]]); }
    shape(c, '#2a2a30', [[-8, -40], [8, -40], [7, -27], [-7, -27]]); line(c, body.trim, 1.4, [[-8, -34], [8, -34]]);
    shape(c, body.trim, [[-3, -39], [3, -39], [3, -30], [0, -27], [-3, -30]]);
    for (const x of [-8, -4, 0, 4, 8]) shape(c, '#f3ead0', [[x - 1.2, -23], [x, -18], [x + 1.2, -23]], null);
  } else if (body.shape === 'war_leather') {     // fur mantle, crossed bandoliers, banner scrap
    shape(c, '#6b5236', [[-13, -42], [-6, -47], [4, -46], [12, -42], [9, -37], [-10, -37]]);
    for (const x of [-11, -6, -1, 4, 9]) shape(c, '#8a6b45', [[x - 2, -38], [x, -33], [x + 2, -38]], null);
    line(c, body.trim, 2, [[-9, -37], [8, -22]]); line(c, '#3a2a1a', 2, [[9, -37], [-8, -22]]);
    for (const k of [0.3, 0.6]) oval(c, '#d8d0b8', -9 + 17 * k, -37 + 15 * k, 1.6, 1.6, null);
    shape(c, body.trim, [[-4, -23], [4, -23], [2, -12], [-2, -15]]);
  } else if (body.shape === 'war_robe') {        // warbanner robes: tattered cloth, hexed sigil, bone charms
    line(c, body.trim, 1.4, [[-6, -40], [-8, -10]]); line(c, body.trim, 1.4, [[7, -40], [9, -10]]);
    oval(c, body.trim, 0, -29, 3, 3.4, null); line(c, '#170a20', 1, [[0, -32], [0, -26]]);
    for (const x of [-9, -4, 1, 6, 11]) shape(c, body.color, [[x - 2, -10], [x + 2, -10], [x + Math.sin(t / 260 + x) * 1.2, -3]]);
    for (const x of [-7, 7]) shape(c, '#f3ead0', [[x - 1.5, -24], [x + 1.5, -24], [x, -18]], null);
  }
}
export function drawLegPair(c, legs, boots, hasBoots, pose, work, skipLegs = false) {
  for (const s of [-1, 1]) {
    const [hip, knee, foot] = legPose({ ...pose, gather: work }, s);
    const k = kindOf(legs), war = isWar(legs);
    if (!skipLegs) limb(c, legs.color, war && k === 'plate' ? 7.6 : 6.5, [hip, knee, foot]);
    if (!skipLegs && SETS.includes(legs.shape)) {
      const sh = [(knee[0] + foot[0]) / 2, (knee[1] + foot[1]) / 2];
      if (k === 'plate') { oval(c, war ? '#3a3a42' : legs.color, knee[0] + 1, knee[1], 4.4, 4); shape(c, legs.trim, [[knee[0] + 3, knee[1] - 3], [knee[0] + 9, knee[1]], [knee[0] + 3, knee[1] + 3]]); line(c, legs.trim, 1.3, [[hip[0] - 3, hip[1] + 1], [hip[0] + 3, hip[1] + 1]]); }
      else if (k === 'leather') { for (const q of [0.25, 0.6]) line(c, legs.trim, 1.5, [[sh[0] - 3.6, sh[1] + q * 8 - 4], [sh[0] + 3.6, sh[1] + q * 8 - 3]]); if (war) for (const dx of [-3, 0, 3]) shape(c, '#8a6b45', [[hip[0] + dx - 1.5, hip[1] + 1], [hip[0] + dx, hip[1] + 5], [hip[0] + dx + 1.5, hip[1] + 1]], null); }
      else { shape(c, legs.color, [[hip[0] - 6, hip[1] - 1], [hip[0] + 6, hip[1] - 1], [knee[0] + 7, knee[1] + 2], [knee[0] - 7, knee[1] + 2]]); line(c, legs.trim, 1, [[knee[0] - 4, knee[1] - 4], [knee[0] + 4, knee[1] - 2]]); }
    }
    const bk = kindOf(boots);
    limb(c, boots.color, hasBoots ? 6.5 : 5, [foot, [foot[0] + 5, foot[1] + 1]]);
    if (hasBoots && SETS.includes(boots.shape)) {
      if (bk === 'plate') { shape(c, boots.trim, [[foot[0] + 5, foot[1] - 1], [foot[0] + 12, foot[1] + 1], [foot[0] + 5, foot[1] + 3]]); line(c, boots.trim, 1.2, [[foot[0] - 3, foot[1] - 4], [foot[0] + 3, foot[1] - 4]]); }
      else if (bk === 'leather') { for (const q of [0, 1, 2]) line(c, boots.trim, 1, [[foot[0] - 2, foot[1] - 6 + q * 2.3], [foot[0] + 2, foot[1] - 5 + q * 2.3]]); if (isWar(boots)) for (const dx of [0, 3]) shape(c, '#f3ead0', [[foot[0] + dx + 4, foot[1] + 1], [foot[0] + dx + 6, foot[1] - 2], [foot[0] + dx + 7, foot[1] + 2]], null); }
      else { shape(c, boots.color, [[foot[0] + 4, foot[1] - 1], [foot[0] + 11, foot[1] - 6], [foot[0] + 12, foot[1]]]); oval(c, boots.trim, foot[0] + 11, foot[1] - 6, 1.4, 1.4, null); }
    }
  }
}
function drawGlove(c, gloves, x, y, big = 1) {
  const solid = gloves && !['ring', 'bracelet'].includes(gloves.shape);
  oval(c, solid ? gloves.color : '#f0bd94', x, y, 3.4 * big, 3.4 * big);
  if (gloves?.shape === 'ring') oval(c, gloves.trim, x + 2, y, 1.3, 1.3, null);
  if (gloves?.shape === 'bracelet') line(c, gloves.color, 2.5, [[x - 4, y - 2], [x - 2, y + 3]]);
  if (!solid || !SETS.includes(gloves.shape)) return;
  const k = kindOf(gloves), r = 3.4 * big;
  if (k === 'plate') { for (const d of [-0.9, 0, 0.9]) shape(c, gloves.trim, [[x + r * 0.6, y + d * r * 0.7 - 1], [x + r + 4.5 * big, y + d * r * 1.1], [x + r * 0.6, y + d * r * 0.7 + 1]], null); line(c, gloves.trim, 1.2, [[x - r, y + r * 0.7], [x + r * 0.3, y + r * 0.9]]); }
  else if (k === 'leather') { line(c, gloves.trim, 1.2, [[x - r, y - 1], [x + r * 0.2, y - 2.4 * big]]); line(c, gloves.trim, 1.2, [[x - r, y + 1.4], [x + r * 0.2, y + 0.2]]); }
  else { oval(c, '#0000', x, y, r + 1.5, r * 0.5, gloves.trim); oval(c, gloves.trim, x + 1, y - r * 0.9, 1.5 * big, 1.5 * big, null); }
}
// Icon pictures: the same drawing the hero wears, framed to fill the tile. [centre x, centre y, scale]
const ICON_FRAME = { head: [1, -60, 2.7], body: [0, -26, 2.2], legs: [0, 0, 1.45], feet: [5, 0, 1.5], hands: [-3, 0, 1.45], cape: [-13, -25, 2.6], shield: [-14, -31, 2.9] };
export const PIECE_SLOTS = Object.keys(ICON_FRAME);

// Standalone item pictures for legs, boots and gloves (just the item, nothing of the hero).
const darken = (hex, f = 0.7) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
const unique = (look) => /^(brood|war)_/.test(look.shape || '');
function iconLegs(c, look) {
  const col = look.color, tr = look.trim || '#333';
  shape(c, col, [[-15, -26], [15, -26], [16, 26], [3, 26], [0, -4], [-3, 26], [-16, 26]]);
  shape(c, tr, [[-15, -26], [15, -26], [15.4, -19], [-15.4, -19]]);
  line(c, darken(col, 0.75), 1.2, [[0, -19], [0, -4]]);
  line(c, darken(col, 0.8), 1.4, [[-9, -12], [-10, 18]]); line(c, darken(col, 0.8), 1.4, [[9, -12], [10, 18]]);
  for (const [x0, x1] of [[-16, -3], [3, 16]]) shape(c, tr, [[x0, 19], [x1, 19], [x1 + (x1 > 0 ? 0 : 0), 26], [x0, 26]], null);
  for (const [x0, x1] of [[-16, -3], [3, 16]]) line(c, OUTLINE, 1.5, [[x0, 26], [x1, 26]]);
  if (unique(look)) for (const x of [-10, 10]) shape(c, tr, [[x - 4, -2], [x, -12], [x + 4, -2]]);
  oval(c, tr, 0, -22.5, 2.2, 2.2, null);
}
function iconBoot(c, look, dx, dy, col) {
  const tr = look.trim || darken(col, 0.6), sole = darken(col, 0.4);
  c.save(); c.translate(dx, dy);
  shape(c, col, [[-8, -22], [6, -22], [7, 2], [20, 6], [23, 15], [-9, 15]]);
  shape(c, tr, [[-9, -22], [7, -22], [7, -15], [-9, -15]]);
  shape(c, sole, [[-9, 15], [23, 15], [24, 21], [-9, 21]]);
  shape(c, sole, [[-9, 15], [-3, 15], [-3, 21], [-9, 21]], null);
  line(c, darken(col, 0.65), 1.3, [[7, 3], [11, 8]]); line(c, darken(col, 0.65), 1.3, [[3, -3], [8, 2]]);
  if (unique(look)) shape(c, tr, [[20, 6], [30, 10], [23, 15]]);
  c.restore();
}
function iconBoots(c, look) { iconBoot(c, look, -8, -3, darken(look.color, 0.8)); iconBoot(c, look, 4, 4, look.color); }
function iconGlove(c, look) {
  const col = look.color, tr = look.trim || darken(col, 0.6);
  for (const [x, top] of [[-9, -17], [-3, -21], [3, -20], [9, -15]]) { line(c, OUTLINE, 6.8, [[x, 0], [x, top]]); }
  line(c, OUTLINE, 7.5, [[-11, 6], [-19, -3]]);
  for (const [x, top] of [[-9, -17], [-3, -21], [3, -20], [9, -15]]) { line(c, col, 4.4, [[x, 0], [x, top]]); }
  line(c, col, 5, [[-11, 6], [-19, -3]]);
  shape(c, col, [[-12, -2], [12, -2], [13, 14], [-12, 14]], null);
  line(c, OUTLINE, 1.5, [[-12, -1], [-12, 14]]); line(c, OUTLINE, 1.5, [[12.5, -1], [12.5, 14]]);
  for (const x of [-6, 0, 6]) line(c, darken(col, 0.75), 1, [[x, -4], [x, -1]]);
  shape(c, tr, [[-14, 13], [14, 13], [15, 25], [-14, 25]]);
  line(c, darken(tr, 0.7), 1.3, [[-14, 19], [15, 19]]);
  if (unique(look)) for (const x of [-9, -3, 3, 9]) shape(c, tr, [[x - 2, -1], [x, -8], [x + 2, -1]], null);
}
export function drawIconPiece(c, slot, look) {
  const [cx, cy, k] = ICON_FRAME[slot];
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(48, 48); c.scale(k, k); c.translate(-cx, -cy);
  const stand = { t: 0, moving: false };
  if (slot === 'head') head(c, '#f0bd94', '#8a4b25', look, null, true);
  else if (slot === 'body') drawBody(c, look, 0, false);
  else if (slot === 'legs') iconLegs(c, look);
  else if (slot === 'feet') iconBoots(c, look);
  else if (slot === 'hands') iconGlove(c, look);
  else if (slot === 'cape') { shape(c, look.color, [[-8, -41], [3, -41], [-2, -12], [-12, -6], [-24, -10]]); line(c, look.trim, 2, [[-9, -40], [-21, -10]]); }
  else offhand(c, look, 0);
  c.restore();
}

// pose: { t, moving, attack (0..1 progress or null), casting, gather: { kind, look } | null, lich }
export function drawHero(c, equipment, pose) {
  if (heroReady()) return drawHeroRaster(c, equipment, pose);   // painted sprite sheet; the vector hero below is the fallback
  const { t, moving, gather } = pose;
  const w = equipment.weapon && ITEMS[equipment.weapon];
  const eq = (slot) => equipment[slot] && ITEMS[equipment[slot]].look;
  const lich = pose.lich;
  const body = lich ? { color: '#1f3a2e', trim: '#7dffb0', shape: 'robe' } : eq('body') || { color: '#2f7f86', trim: '#e6c46a' };
  const legs = eq('legs') || { color: '#4d4258', trim: '#2f2836' };
  const boots = eq('feet') || { color: '#4a2f22' };
  const gloves = eq('hands');
  const bob = moving ? -Math.abs(Math.cos(t / 75)) * 3.5 : Math.sin(t / 500) * 0.8;
  const work = gather && !moving ? gather : null;

  if (moving) for (let i = 0; i < 3; i++) { const q = (t / 330 + i / 3) % 1; c.globalAlpha = 0.45 * (1 - q); oval(c, '#e8dcc0', -10 - q * 20, -2 - q * 6, 2 + q * 5, 1.5 + q * 3, null); c.globalAlpha = 1; }
  drawLegPair(c, legs, boots, !!eq('feet'), { t, moving }, work);
  c.save();
  c.translate(0, bob);
  const kindOfWork = work ? work.kind : null;
  const lean = moving ? 0.2 : pose.attack != null && w?.style === 'melee' ? Math.sin(pose.attack * Math.PI) * 0.18 : 0;
  const crouch = kindOfWork === 'forage' ? 7 : 0;
  c.translate(0, crouch); c.translate(0, -22); c.rotate(lean + (kindOfWork === 'forage' ? 0.22 : kindOfWork === 'mine' ? Math.max(0, Math.sin(t / 143)) * 0.1 : 0)); c.translate(0, 22);

  const shield = eq('shield');
  const cape = eq('cape');
  if (cape) {          // hangs from the shoulders, streams out behind when running
    const flow = moving ? 9 + Math.sin(t / 75) * 3 : 2 + Math.sin(t / 500) * 1;
    shape(c, cape.color, [[-8, -41], [3, -41], [-9 - flow, -14], [-15 - flow, -8], [-20 - flow * 0.5, -12]]);
    line(c, cape.trim, 2, [[-9, -40], [-17 - flow, -10]]);
  }
  const armSwing = moving ? Math.sin(t / 75) * 10 : 0;
  if (moving) limb(c, body.color, 4.5, [[-4, -39], [-7 - armSwing * 0.4, -31], [-6 - armSwing, -27]]);   // far arm pumps while running
  drawBody(c, body, t, moving);
  // Only a full matching boss set wraps the hero in a soft glow; the weapon keeps its own sparks.
  const set = ['head', 'body', 'legs', 'feet', 'hands'].map(eq);
  if (set.every((l) => l?.glow && l.shape === set[0].shape)) glow(c, set[0].glow, 0, -30, 46 + Math.sin(t / 500) * 4);
  const amulet = eq('neck');
  if (amulet) { line(c, amulet.color, 1.2, [[-4, -42], [1, -35], [6, -42]]); oval(c, amulet.trim, 1, -34, 2.5, 2.5); }
  head(c, lich ? '#dfe8d8' : '#f0bd94', lich ? '#9dffc8' : '#8a4b25', lich ? null : eq('head'), null);
  if (lich) { for (const x of [-9, -2, 5]) shape(c, '#c9a24b', [[x, -61], [x + 2.5, -73], [x + 5, -61]]); oval(c, '#7dffb0', 6, -52, 2, 2.5, null); glow(c, '#7dffb0', 0, -35, 40); }
  if (shield) offhand(c, shield, t);

  // weapon arm: the equipped weapon is always drawn, held out from the body
  const kind = w?.style || 'melee';
  const a = pose.attack;
  let hand = [15, -27], angle = kind === 'melee' ? 0.75 : kind === 'magic' ? 0.25 : 0.1, pull = 0;
  if (moving) { hand = [12 + armSwing * 0.7, -29]; angle = kind === 'melee' ? 1.5 : 0.7; }
  if (a != null && kind === 'melee') { angle = -1.1 + Math.min(1, a * 1.6) * 3; hand = [12 + Math.sin(a * Math.PI) * 10, -36 + a * 10]; }
  else if (a != null && kind === 'ranged') { hand = [19, -35]; angle = 0; pull = a < 0.5 ? a * 2 : 0; }
  else if (a != null) { hand = [17, -38]; angle = Math.sin(a * Math.PI) * 0.7; }
  if (pose.casting) { hand = [16, -44]; angle = 0.1; glow(c, pose.casting, 18, -52, 18); }

  let job = null;
  if (work) {          // tool in the main hand, weapon hidden until the work is done
    job = workPose(c, work, t);
    hand = job.hand; angle = job.angle;
  }
  const elbow = [hand[0] * 0.55, (hand[1] - 39) / 2 + 3];
  limb(c, body.color, 5.5, [[3, -39], elbow, hand]);
  c.save(); c.translate(hand[0], hand[1]);
  if (work) {
    if (work.look && angle != null) {
      c.rotate(angle);
      if (job.rod) limb(c, '#a9743f', 2, [[0, 6], [0, -30]]);
      else {
        limb(c, '#8a5a2b', 3, [[0, 7], [0, -24]]);
        if (work.kind === 'chop') shape(c, work.look.head, [[0, -26], [13, -30], [15, -16], [0, -18]]);
        else limb(c, work.look.head, 3.5, [[-13, -18], [0, -25], [13, -18]]);
      }
    }
  } else if (w) { c.rotate(angle); c.scale(1.08, 1.08); drawWeapon(c, w.look, t, pull); if (w.look.glow) weaponFx(c, w.look.glow, t); }
  c.restore();
  drawGlove(c, gloves, hand[0], hand[1]);
  c.restore();
  job?.after();
}

export function drawSummon(c, s, t) {
  oval(c, '#0004', 0, 1, 14, 3, null);
  if (paintedSummon(c, s, t)) return;
  const lunge = s.swing ? Math.sin((1 - s.swing / 300) * Math.PI) * 9 : 0;
  c.translate(lunge, 0);
  if (s.kind === 'wolf') {
    const run = s.moving ? Math.sin(t / 60) * 6 : 0;
    for (const [x, d] of [[-10, 1], [-5, -1], [8, -1], [13, 1]]) limb(c, '#6e665c', 3.5, [[x, -13], [x + d * run, 0]]);
    oval(c, '#8a8276', 0, -16, 16, 8);
    limb(c, '#8a8276', 4, [[-14, -18], [-24, -26 + Math.sin(t / 200) * 3]]);
    oval(c, '#9a9286', 17, -22, 8, 7); shape(c, '#9a9286', [[13, -28], [15, -36], [20, -28]]); shape(c, '#8a8276', [[22, -23], [31, -20], [22, -17]]);
    oval(c, '#ffd23f', 20, -23, 1.6, 1.6, null);
  } else {
    const run = s.moving ? Math.sin(t / 90) * 6 : 0;
    for (const d of [-1, 1]) limb(c, '#e8e4d0', 3, [[d * 2, -17], [d * 4 + d * run, -1]]);
    limb(c, '#e8e4d0', 3.5, [[0, -17], [0, -36]]);
    for (const y of [-33, -28, -23]) line(c, '#e8e4d0', 2, [[-7, y], [7, y]]);
    oval(c, '#f2eedb', 1, -43, 8, 8); for (const x of [1, 6]) oval(c, '#7dffb0', x, -44, 1.8, 2.2, null);
    limb(c, '#e8e4d0', 3, [[2, -32], [12, -26 - lunge]]);
    line(c, '#aab4c2', 2.5, [[12, -26 - lunge], [22, -40 - lunge * 0.5]]);
  }
}

export function drawNpc(c, look, t, seed) {
  if (paintedNpc(c, look.sprite, t, seed)) return;
  const bob = Math.sin(t / 600 + seed) * 1.2;
  for (const s of [-1, 1]) limb(c, '#3a2a22', 6, [[s * 4, -16], [s * 5, -2]]);
  c.translate(0, bob);
  shape(c, look.robe, [[-10, -42], [10, -42], [14, -8], [-14, -8]]);
  line(c, look.trim, 3, [[-11, -24], [11, -24]]);
  line(c, look.trim, 2, [[0, -42], [0, -9]]);
  head(c, look.skin, look.hair, null, look.hat);
  limb(c, look.robe, 5, [[-7, -38], [-13, -28], [-10, -21]]);
  limb(c, look.robe, 5, [[7, -38], [13, -29], [12, -21]]);
}

// anim: { t, attack (0..1 or null), hit (ms left), rear (0..1 telegraph), dead (0..1) }
export function drawSpider(c, look, anim) {
  if (look.scale < 2 && drawPixSpider(c, look, anim)) return;   // pixel-art spider; bosses keep the vector one
  const { t } = anim;
  const boss = look.scale > 2;
  c.save();
  c.scale(look.scale, look.scale);
  if (anim.dead) { c.globalAlpha = 1 - anim.dead; c.translate(0, -14); c.scale(1, 1 - anim.dead * 1.6); c.translate(0, 14); }
  if (anim.rear) c.translate(0, -anim.rear * 9);
  if (anim.attack != null) c.translate(Math.sin(anim.attack * Math.PI) * 12, 0);
  const breathe = Math.sin(t / 420) * 0.8;
  const leg = (i, back) => {
    const s = i < 2 ? 1 : -1, k = i % 2;
    const lift = Math.sin(t / 260 + i * 1.7 + (back ? 2 : 0)) * 1.5 - (anim.rear && s > 0 ? anim.rear * 16 : 0);
    const rootX = s * (3 + k * 3), kneeX = s * (17 + k * 9) + (back ? 3 : 0), footX = s * (20 + k * 14) + (back ? 5 : 0);
    limb(c, back ? '#1f1826' : look.body, boss ? 2.6 : 3, [[rootX, -14], [kneeX, -28 + k * 5 + lift], [footX, lift < -6 ? lift : 0]]);
    if (boss && !back) oval(c, look.accent, kneeX, -28 + k * 5 + lift, 1.4, 1.4, null);
  };
  for (let i = 0; i < 4; i++) leg(i, true);
  oval(c, look.body, -16, -19 - breathe, boss ? 20 : 15, boss ? 16 : 12);           // abdomen
  if (boss) {
    shape(c, look.accent, [[-24, -28], [-16, -20], [-8, -30], [-13, -16], [-8, -7], [-16, -13], [-24, -6], [-19, -17]], null);
    for (const [x, y] of [[-30, -28], [-19, -34], [-7, -33]]) shape(c, '#e8dcff', [[x - 2, y + 3], [x - 4, y - 7], [x + 3, y + 1]]);
  } else {
    shape(c, look.accent, [[-16, -28], [-11, -19], [-16, -11], [-21, -19]], null);
    if (look.spikes) for (const x of [-24, -16, -8]) shape(c, look.accent, [[x - 3, -28], [x, -37], [x + 3, -29]]);
  }
  oval(c, look.body, 4, -15 - breathe * 0.5, 10, 8.5);
  oval(c, look.body, 14, -15, 8, 7.5);
  const bite = anim.attack != null ? Math.sin(anim.attack * Math.PI) * 4 : 0;
  for (const x of [15, 20]) shape(c, '#f3ead0', [[x - 2, -10], [x + 3, -9], [x + (boss ? 1 : 0) + bite * 0.4, boss ? 1 + bite : -3 + bite]]);
  for (let i = 0; i < 4; i++) leg(i, false);
  if (boss) {
    glow(c, look.eye, 14, -20, 17 + Math.sin(t / 200) * 3);
    oval(c, '#ffe3ec', 14, -20, 6, 6.5); oval(c, look.eye, 16, -20, 3.5, 4, null); oval(c, OUTLINE, 16.5, -20, 1, 3, null);
    for (const [x, y] of [[20, -16], [8, -22], [21, -21]]) oval(c, look.eye, x, y, 1.6, 1.6);
  } else {
    for (const [x, y, r] of [[16, -18, 2.3], [20, -15, 1.7], [12, -20, 1.4]]) oval(c, look.eye, x, y, r, r);
  }
  if (anim.hit > 0) { c.globalAlpha = 0.5; c.globalCompositeOperation = 'lighter'; oval(c, '#ff8080', -5, -17, 24, 15, null); }
  c.restore();
}

// ---- Goblins. Same conventions as drawSpider: feet at (0,0), facing right.
export function drawGoblin(c, look, anim) {
  const { t } = anim;
  c.save();
  c.scale(look.scale, look.scale);
  if (anim.dead) { c.globalAlpha = 1 - anim.dead; c.rotate(-anim.dead * 1.4); }
  const lunge = anim.attack != null ? Math.sin(anim.attack * Math.PI) : 0, bob = Math.sin(t / 330) * 1.1;
  c.translate(lunge * 9 - (anim.rear || 0) * 6, -(anim.rear || 0) * 4);
  const dark = '#2a2020', skin = look.skin;
  if (look.crown || look.cape) {   // warlord's banner cape
    shape(c, look.cloth, [[-8, -34], [2, -34], [-14, -9], [-19, -4], [-22, -10]]);
  }
  for (const side of [-1, 1]) {    // legs and feet
    const sway = Math.sin(t / 280 + side) * 1.5;
    limb(c, '#3a2c22', 4, [[side * 3, -14 + bob], [side * 4 + sway, -7], [side * 5, 0]]);
    oval(c, dark, side * 5 + 3, 0, 4, 2, null);
  }
  limb(c, skin, 3.4, [[-5, -27 + bob], [-9, -20], [-8 - lunge * 2, -15]]);          // far arm, resting
  if (look.shield) { shape(c, look.shield, [[-14, -30], [-4, -30], [-4, -18], [-9, -12], [-14, -18]]); line(c, '#c9a24b', 1.6, [[-9, -29], [-9, -14]]); }
  shape(c, look.cloth, [[-10, -29 + bob], [8, -31 + bob], [10, -15], [-9, -13]]);     // hunched torso
  oval(c, skin, 0, -22 + bob, 4, 3, null);                                          // belly peeking out
  line(c, dark, 2.4, [[-9, -17], [10, -17]]);
  if (look.plate) { oval(c, look.plate, 7, -31 + bob, 6, 4.5); oval(c, look.plate, -8, -30 + bob, 5, 4); shape(c, look.plate, [[-8, -29 + bob], [8, -30 + bob], [7, -19], [-7, -18]], OUTLINE, 1.2); }
  // head: big pointed ears, yellow eyes, tusks
  shape(c, skin, [[-1, -41 + bob], [-17, -50 + bob], [-3, -35 + bob]]);
  oval(c, skin, 6, -39 + bob, 9.5, 8.5);
  shape(c, skin, [[12, -42 + bob], [26, -49 + bob], [13, -36 + bob]]);
  oval(c, '#ffe14a', 9.5, -41 + bob, 2.8, 2.4); oval(c, OUTLINE, 10.4, -41 + bob, 0.9, 1.9, null);
  shape(c, skin, [[14, -39 + bob], [19, -35 + bob], [14, -34 + bob]]);
  line(c, dark, 1.4, [[6, -33 + bob], [14, -33 + bob]]);
  for (const x of [7.5, 12]) shape(c, '#f3ead0', [[x, -33 + bob], [x + 1.6, -33 + bob], [x + 0.8, -37 + bob - lunge * 1.5]], null);
  if (look.helm) { shape(c, look.helm, [[-3, -42 + bob], [-1, -51 + bob], [9, -53 + bob], [15, -45 + bob], [12, -43 + bob], [5, -44 + bob]]); line(c, '#0005', 1.2, [[7, -52 + bob], [7, -44 + bob]]); }
  if (look.crown) for (const x of [0, 5, 10]) shape(c, '#ffd23f', [[x - 2, -50 + bob], [x, -58 + bob], [x + 2, -50 + bob]]);
  // weapon arm and weapon: raised at rest, a heavy swing when it attacks
  const hand = [10 + lunge * 11, -25 - lunge * 6 + bob], angle = -0.55 + lunge * 2.5 + Math.sin(t / 400) * 0.05;
  limb(c, skin, 3.4, [[6, -28 + bob], [(6 + hand[0]) / 2 + 1, -24], hand]);
  c.save(); c.translate(hand[0], hand[1]); c.rotate(angle);
  const w = look.weapon;
  if (w === 'club') { limb(c, '#6b4a2a', 3.6, [[0, 4], [0, -22]]); oval(c, '#7a5530', 0, -22, 5, 7); for (const [x, y] of [[-3, -24], [3, -21], [0, -28]]) shape(c, '#c9c9d2', [[x - 1, y], [x, y - 3], [x + 1, y]], null); }
  else if (w === 'sword') { limb(c, '#4a3a2a', 3, [[0, 5], [0, 0]]); line(c, '#c9a24b', 3, [[-4, 0], [4, 0]]); shape(c, '#d5dde6', [[-2.4, -1], [-1.5, -27], [0, -31], [1.5, -27], [2.4, -1]]); }
  else if (w === 'axe') { limb(c, '#5a3a22', 3.4, [[0, 6], [0, -24]]); shape(c, '#aab4c2', [[0, -26], [11, -30], [12, -16], [0, -17]]); }
  else { limb(c, '#4a3a2a', 4, [[0, 6], [0, -2]]); shape(c, '#8d97a6', [[-3, -2], [-4, -26], [2, -32], [8, -26], [6, -2]]); line(c, '#e8ecf2', 1.4, [[1, -4], [1, -28]]); line(c, '#c9a24b', 4, [[-6, -3], [8, -3]]); }
  c.restore();
  oval(c, skin, hand[0], hand[1], 3.4, 3.4);
  if (anim.hit > 0) { c.globalAlpha = 0.5; c.globalCompositeOperation = 'lighter'; oval(c, '#ff8080', 2, -24, 14, 24, null); }
  c.restore();
}

// Spiders and goblins share one entry point: the monster table says which body to draw.
export const drawMonster = (c, look, anim) => paintedMonster(c, look, anim) || (look.kind === 'goblin' ? drawGoblin(c, look, anim) : drawSpider(c, look, anim));

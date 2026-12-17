// Characters and monsters. All are drawn with feet at (0,0), facing right.
import { shape, oval, line, limb, glow, OUTLINE } from './draw.js';
import { drawWeapon } from './weapons.js';
import { ITEMS } from '../data/items.js';

function head(c, skin, hair, helm, hat) {
  oval(c, skin, 1, -52, 10, 10.5);
  if (helm) {
    shape(c, helm.color, [[-11, -46], [-12, -58], [-5, -65], [6, -64], [12, -56], [3, -55], [1, -47]]);
    line(c, helm.trim, 2.5, [[-8, -59], [9, -59]]);
  } else {
    shape(c, hair, [[-11, -47], [-12, -59], [-4, -65], [7, -63], [12, -55], [4, -58], [-3, -56], [-5, -49]]);
    if (hat) shape(c, hat, [[-15, -57], [16, -57], [6, -61], [1, -76], [-7, -61]]);
  }
  oval(c, OUTLINE, 6, -52, 1.3, 2, null);
}

// pose: { t, moving, attack (0..1 progress or null), hit, gather, style, dead }
export function drawHero(c, equipment, pose) {
  const { t, moving } = pose;
  const w = equipment.weapon && ITEMS[equipment.weapon];
  const eq = (slot) => equipment[slot] && ITEMS[equipment[slot]].look;
  const body = eq('body') || { color: '#2f7f86', trim: '#e6c46a' };
  const legs = eq('legs') || { color: '#4d4258', trim: '#2f2836' };
  const boots = eq('feet') || { color: '#4a2f22' };
  const gloves = eq('hands');
  const step = moving ? Math.sin(t / 90) * 8 : 0;
  const bob = moving ? Math.abs(Math.cos(t / 90)) * -2 : Math.sin(t / 500) * 0.8;

  for (const s of [-1, 1]) {           // legs and boots
    limb(c, legs.color, 6.5, [[s * 3, -22], [s * 4 + s * step * 0.5, -12], [s * 4 + s * step, -3]]);
    limb(c, boots.color, eq('feet') ? 6.5 : 5, [[s * 4 + s * step, -3], [s * 4 + s * step + 5, -2]]);
  }
  c.translate(0, bob);
  if (body.shape === 'robe') shape(c, body.color, [[-10, -40], [9, -40], [13, -9], [-12, -9]]);
  else shape(c, body.color, [[-10, -42], [9, -42], [11, -20], [-10, -20]]);
  shape(c, body.color, [[-10, -42], [9, -42], [10, -24], [-10, -24]]);
  line(c, body.trim, 2.5, [[-10, -23], [10, -23]]);
  line(c, body.trim, 2, [[1, -41], [1, body.shape === 'robe' ? -10 : -25]]);
  if (body.shape === 'plate') for (const x of [-10, 9]) oval(c, body.color, x, -40, 5, 4);
  const amulet = eq('neck');
  if (amulet) { line(c, amulet.color, 1.2, [[-4, -42], [1, -35], [6, -42]]); oval(c, amulet.trim, 1, -34, 2.5, 2.5); }
  head(c, '#f0bd94', '#8a4b25', eq('head'), null);

  const shield = eq('shield');
  if (shield) {          // carried on the far arm so it never hides the weapon
    shape(c, shield.color, [[-20, -40], [-6, -38], [-7, -26], [-13, -19], [-21, -27]]);
    line(c, shield.trim, 2.5, [[-13, -36], [-13, -23]]); line(c, shield.trim, 2.5, [[-19, -33], [-8, -32]]);
  }

  // weapon arm: the equipped weapon is always drawn, held out from the body
  const kind = w?.style || 'melee';
  const a = pose.attack;
  let hand = [15, -27], angle = kind === 'melee' ? 0.75 : kind === 'magic' ? 0.25 : 0.1, pull = 0;
  if (a != null && kind === 'melee') { angle = -1.1 + Math.min(1, a * 1.6) * 3; hand = [12 + Math.sin(a * Math.PI) * 10, -36 + a * 10]; }
  else if (a != null && kind === 'ranged') { hand = [19, -35]; angle = 0; pull = a < 0.5 ? a * 2 : 0; }
  else if (a != null) { hand = [17, -38]; angle = Math.sin(a * Math.PI) * 0.7; }

  if (pose.gather) {     // tool in the main hand, weapon stays out in the other
    if (w) { c.save(); c.translate(-14, -28); c.rotate(-0.8); drawWeapon(c, w.look, t); c.restore(); limb(c, body.color, 5, [[-4, -39], [-14, -28]]); }
    const s = Math.sin(t / 130); hand = [15, -30 + s * 6]; angle = 1.2 + s * 0.8;
  }
  limb(c, body.color, 5.5, [[3, -39], [hand[0] * 0.6, hand[1] - 4], hand]);
  c.save(); c.translate(hand[0], hand[1]);
  if (pose.gather) {
    limb(c, '#8a5a2b', 3, [[0, 4], [Math.sin(angle) * 20, -Math.cos(angle) * 20]]);
    oval(c, '#c9d2dd', Math.sin(angle) * 20, -Math.cos(angle) * 20, 5, 4);
  } else if (w) { c.rotate(angle); c.scale(1.08, 1.08); drawWeapon(c, w.look, t, pull); }
  c.restore();
  oval(c, gloves && !['ring', 'bracelet'].includes(gloves.shape) ? gloves.color : '#f0bd94', hand[0], hand[1], 3.4, 3.4);
  if (gloves?.shape === 'ring') oval(c, gloves.trim, hand[0] + 2, hand[1], 1.3, 1.3, null);
  if (gloves?.shape === 'bracelet') line(c, gloves.color, 2.5, [[hand[0] - 4, hand[1] - 2], [hand[0] - 2, hand[1] + 3]]);
}

export function drawNpc(c, look, t, seed) {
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

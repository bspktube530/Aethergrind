// The player, drawn from the painted sprite sheet (img/sprites/hero.png, cut by tools/slice_sheet.py).
// The sheet holds the bare hero. Everything the game owns is added on top, so it can change without new art:
//   - the equipped weapon (the sheet has none) is drawn at each frame's `hand` point,
//   - armour is a palette swap of the shirt/trousers/boots plus a helmet, cape, shield and amulet overlay,
//   - fishing line, chips and sparks come from the game.
// New sheets: add frames/anims to a sheet config, run the slicer, and map them in `pickFrame` below.
import { ITEMS } from '../data/items.js';
import { shape, oval, line, glow } from './draw.js';
import { atlas, drawFrame, animFrame, tinted, armoured, bareHead, stripped, hoodShadow, squashY, RUN_SQUASH } from './atlas.js';
import { armorSprite, isHood, drawFit, ARMOR_IDS } from './armorsprites.js';
import { drawWeapon } from './weapons.js';
import { head, offhand, workPose, weaponFx } from './sprites.js';
import { paintedCape, paintedItem } from './painted.js';

// Shields, orbs and closed books are carried in the off (left) hand, centred on the fist.
function heldOffhand(c, look, t) {
  if (look.sprite) {
    c.save(); c.translate(0, look.shape === 'orb' ? -10 + Math.sin(t / 350) * 1.5 : -2);
    const done = paintedItem(c, look);
    c.restore();
    if (done) return;
  }
  if (look.shape === 'orb') {
    const y = -12 + Math.sin(t / 350) * 1.5;
    glow(c, look.color, 0, y, 18);
    oval(c, look.color, 0, y, 7, 7); oval(c, look.trim, -2, y - 2.5, 2.2, 2.2, null);
    oval(c, '#0000', 0, y, 11, 3.6, look.trim, Math.sin(t / 700) * 0.5);
  } else if (look.shape === 'book') {
    c.save(); c.rotate(-0.12);
    shape(c, look.color, [[-8, -10], [7, -10], [7, 9], [-8, 9]]);                  // cover
    shape(c, '#f4ecd0', [[7, -9], [9.5, -9], [9.5, 8], [7, 8]], null);             // page edge
    line(c, look.trim, 1.4, [[-5, -10], [-5, 9]]);                                   // spine band
    shape(c, look.trim, [[-1, -3], [4, -3], [4, 2], [-1, 2]], null);                // clasp / emblem
    glow(c, look.trim, 0, -3, 9);
    c.restore();
  } else {
    c.save(); c.scale(1.15, 1.15);
    shape(c, look.color, [[-12, -17], [12, -15], [11, 3], [0, 17], [-12, 3]]);       // kite shield, big enough to cover the forearm
    line(c, look.trim, 2.6, [[0, -14], [0, 12]]); line(c, look.trim, 2.6, [[-9, -6], [9, -5]]);
    line(c, '#0003', 1.2, [[-10, -15], [-10, 3]]);
    c.restore();
  }
}

// Body variants: every player frame has a parts mask (tools/cut_parts.py), so any mix of head, chest, legs,
// boots and hands can be left out. A part is left out when the gear in that slot has its own painted frames
// (listed here) for the frame being shown, so nothing of the body can poke through it. The Settings switch
// "cut-outs" leaves out every worn part and hides the stand-in gear art, for checking the variants.
export const PARTS = { head: 1, body: 2, legs: 3, feet: 4, hands: 5 };   // equipment slot -> mask value
// item id -> atlas with its own frames (tools/place_gear.py): every painted set
export const CUSTOM_GEAR = Object.fromEntries(ARMOR_IDS.map((id) => [id, `gear_${id}`]));

export function bodyVariant(equipment, pick, cutouts) {
  const art = {}, hidden = [];
  if (!pick.lich && atlas(pick.atlas || 'hero')?.parts) for (const [slot, part] of Object.entries(PARTS)) {
    const id = equipment[slot];
    if (!id) continue;
    const own = atlas(CUSTOM_GEAR[id]);
    if (own?.ready && own.frames[pick.name]) art[slot] = own;
    // without cut-outs a hood keeps its slot's body part here: drawHero blacks out the face itself
    if ((art[slot] || cutouts) && !(slot === 'head' && isHood(id) && !cutouts)) hidden.push(part);
  }
  return { art, hidden, bare: !!cutouts && !pick.lich };
}

export const heroReady = () => !!atlas('hero')?.ready;

let wasLich = false, morphAt = -1e9;
const cyc = (t, ms) => (t % ms) / ms;

// Which frame to show. Returns { name, weapon: { angle, pull } | null, lich?, tip? }
function pickFrame(A, pose, style, hasWeapon) {
  const { t, moving, gather, attack: a } = pose;
  const anims = A.anims;
  if (pose.lich) {
    if (t - morphAt < 520) return { name: animFrame(anims.morph, t - morphAt), lich: true };
    if (a != null || pose.casting) return { name: 'lich_3', lich: true };
    return { name: animFrame(moving ? anims.lichRun : anims.lich, t), lich: true };
  }
  const work = gather && !moving ? gather : null;
  if (work) {
    const k = work.kind;
    if (k === 'chop') { const p = cyc(t, 720); return { name: p < 0.14 || p >= 0.88 ? 'chop_2' : p < 0.5 ? 'chop_0' : 'chop_1', work: k }; }
    if (k === 'mine') { const p = cyc(t, 900); return { name: p < 0.14 || p >= 0.95 ? 'mine_1' : p < 0.4 || p >= 0.85 ? 'mine_0' : 'mine_2', work: k }; }
    if (k === 'fish') { const p = cyc(t, 2600); return { name: p > 0.82 ? 'fish_1' : 'fish_0', work: k, tug: p > 0.82 ? Math.sin((p - 0.82) / 0.18 * Math.PI) : 0 }; }
    if (k === 'forage') return { name: cyc(t, 1100) < 0.5 ? 'forage_0' : 'forage_1', work: k };
    return { name: 'cook_0', work: k };
  }
  if (pose.casting && style === 'magic') return { name: 'cast_palm', weapon: null, cast: true };
  if (a != null) {
    if (style === 'melee') return a < 0.45 ? { name: 'melee_ready', weapon: { angle: 0.35 } } : { name: 'melee_slash', weapon: { angle: 1.9 } };
    if (style === 'ranged') return { name: a > 0.15 && a < 0.55 ? 'bow_aim' : 'bow_draw', weapon: { angle: 0.04, pull: a < 0.55 ? Math.min(1, a * 2.2) : 0 } };
    return { name: 'staff_raise', weapon: { angle: -0.03 + Math.sin(a * Math.PI) * 0.35 } };
  }
  if (pose.casting) return { name: 'melee_ready', weapon: { angle: 0.35 } };
  const carry = moving ? { melee: 1.5, ranged: 0, magic: 0.7 }[style] : { melee: 0.75, ranged: 0, magic: 0.25 }[style];
  const R = moving && atlas('hero_run');   // the finished run cycle (both feet land) lives in its own sheet
  if (R?.ready) return { name: animFrame(R.anims.run, t), atlas: 'hero_run', run: true, weapon: { angle: carry, near: { melee: 1.45, ranged: 0, magic: 1.5708 }[style] }, carry: true };
  return { name: animFrame(moving ? anims.run : anims.idle, t), run: moving, weapon: { angle: carry, near: { melee: 1.45, ranged: 0, magic: 1.5708 }[style] }, carry: true };   // carried blade / staff points the way the hero faces
}

const faces = new Map();      // the blacked-out hood opening, worked out once per frame and hood

export function drawHeroRaster(c, equipment, pose) {
  c.squash = null;
  drawBody(c, equipment, pose);
  c.squash = null;
}

function drawBody(c, equipment, pose) {
  const A0 = atlas('hero'), u = A0.unit, { t, moving } = pose;
  const w = equipment.weapon && ITEMS[equipment.weapon];
  const eq = (slot) => equipment[slot] && ITEMS[equipment[slot]].look;
  const style = w?.style || 'melee';
  if (pose.lich && !wasLich) morphAt = t;
  wasLich = !!pose.lich;
  const pick = pickFrame(A0, pose, style, !!w);
  const A = pick.atlas ? atlas(pick.atlas) : A0;
  const raw = A.frames[pick.name];
  if (!raw) return;
  // on the run frames the legs are shortened while drawing, so the points things hang on move with them
  const squash = pick.atlas === 'hero_run';
  const down = (p) => p && [p[0], squashY(p[1] * u) / u, ...p.slice(2)];
  const f = squash ? { ...raw, head: down(raw.head), hand: down(raw.hand), hand2: down(raw.hand2) } : raw;
  c.squash = squash ? RUN_SQUASH : null;
  const { art, hidden, bare } = bodyVariant(equipment, pick, pose.cutouts);

  if (moving) for (let i = 0; i < 3; i++) { const q = (t / 330 + i / 3) % 1; c.globalAlpha = 0.45 * (1 - q); oval(c, '#e8dcc0', -10 - q * 20, -2 - q * 6, 2 + q * 5, 1.5 + q * 3, null); c.globalAlpha = 1; }

  // head position (hair box centre) in game units; old vector coordinates are placed relative to it
  const hd = f.head, hx = hd ? hd[0] * u : 0, hy = hd ? hd[1] * u : -55;
  const dress = (fn, k = 1.25) => { c.save(); c.translate(hx - 1, hy + 52 * k); c.scale(k, k); fn(); c.restore(); };

  const cape = !pick.lich && eq('cape');
  const painted = () => { c.save(); c.translate(hx + 2, hy + 18); const done = paintedCape(c, cape, t, moving); c.restore(); return done; };
  if (cape && !painted()) dress(() => {
    const flow = moving ? 9 + Math.sin(t / 75) * 3 : 2 + Math.sin(t / 500) * 1;
    shape(c, cape.color, [[-8, -41], [3, -41], [-9 - flow, -14], [-15 - flow, -8], [-20 - flow * 0.5, -12]]);
    line(c, cape.trim, 2, [[-9, -40], [-17 - flow, -10]]);
  });

  // The main weapon is always in the right hand. Facing right that is the near fist; facing left the sprite is mirrored,
  // so it is the far fist and the weapon goes behind the body (frames with only one weapon hand keep it in front).
  const bowCarry = !!(pick.carry && style === 'ranged' && f.hand2 && w);   // the bow is held by its middle handle in the extended front arm
  const behind = !!(pick.carry && pose.facing < 0 && f.hand2 && w);   // facing left the right hand is the far one: the weapon (bow too) goes behind the body
  const hand = behind ? f.hand2 : f.hand;
  const bowTilt = bowCarry && !moving ? 1.5708 : bowCarry ? Math.max(-0.12, Math.min(0.2, -(hand[1] * u + 26) * 0.02)) : 0;
  const drawWield = () => {
    const hxp = hand[0] * u, hyp = hand[1] * u;
    c.save(); c.translate(hxp, hyp); c.rotate(bowCarry ? bowTilt : pick.carry ? pick.weapon.near : pick.weapon.angle); const ws = style === 'ranged' ? (bowCarry ? 0.72 : 0.9) : style === 'magic' ? 1.15 : 1.3; c.scale(ws, ws);
    if (bowCarry) c.translate(-6, 0);   // the handle sits 6 units in front of the bow's origin
    drawWeapon(c, w.look, t, pick.weapon.pull || 0);
    if (w.look.glow) weaponFx(c, w.look.glow, t);
    c.restore();
  };
  if (behind && pick.weapon) drawWield();
  // the off-hand item sits in the other hand: behind the body facing right, in front facing left
  const offLook = !pick.lich && !pick.work && eq('shield');
  const offHand = offLook && f.hand2 ? (pose.facing < 0 ? f.hand : f.hand2) : null;
  const offBehind = !!offHand && pose.facing >= 0;
  const drawOff = () => { c.save(); c.translate(offHand[0] * u, offHand[1] * u); heldOffhand(c, offLook, t); c.restore(); };
  const held = offLook && (offLook.shape === 'book' || offLook.shape === 'orb');   // book / orb layer between body and arm
  if (offBehind && !held) drawOff();

  // the hero itself, recoloured when armour is worn
  let src = null;
  if (!pick.lich && !bare) {
    const body = eq('body'), legs = eq('legs'), boots = eq('feet');
    // the sleeve takes the chest art's own colour; parts with their own frames are left out, so need no recolouring
    const map = { shirt: art.body?.tint || body?.color, pants: art.legs ? null : legs?.color, boots: art.feet ? null : boots?.color };
    if (map.shirt || map.pants || map.boots) src = tinted(A, pick.name, map);
  }
  const set = ['head', 'body', 'legs', 'feet', 'hands'].map(eq);   // a full matching set gives a soft aura, drawn behind the hero
  if (!pick.lich && set.every((l) => l?.glow && l.shape === set[0].shape)) glow(c, set[0].glow, 0, -32, 46 + Math.sin(t / 500) * 4);
  if (!pick.lich && !bare) {   // painted greaves and boots over the hero's own legs
    const lk = !art.legs && armorSprite(equipment.legs, 'icon'), bk = !art.feet && armorSprite(equipment.feet, 'icon'), A2 = atlas('armor');
    if ((lk || bk) && A2?.ready) src = armoured(A, pick.name, src, { legs: lk, boots: bk }, A2, `${equipment.body || ''}${equipment.legs || ''}${equipment.feet || ''}`);
  }
  if (!pick.lich && !bare && !art.head && !isHood(equipment.head) && armorSprite(equipment.head, 'worn') && atlas('armor')?.ready) src = bareHead(A, pick.name, src, `${equipment.body || ''}${equipment.legs || ''}${equipment.feet || ''}${src ? 'x' : ''}`);
  if (hidden.length) src = stripped(A, pick.name, src, hidden);
  if (art.legs) drawFrame(c, art.legs, pick.name);   // leg art sits behind the body
  // painted gauntlets over both fists, turned along the forearm
  const gloveKey = !pick.lich && armorSprite(equipment.hands, 'fist');
  const gloves = (which) => {   // which: 'near' | 'far' | undefined (both)
    if (art.hands?.frames[`${pick.name}_far`]) {   // run frames hold the two gloves separately
      if (which !== 'near') drawFrame(c, art.hands, `${pick.name}_far`);
      if (which !== 'far') drawFrame(c, art.hands, pick.name);
      return;
    }
    if (art.hands) {   // one painted frame holds both gloves: split it between the two fists so each can have its own layer
      const hh = [f.hand, f.hand2];
      const mid = hh[0] && hh[1] ? (hh[0][0] + hh[1][0]) / 2 * u : 0;
      c.save(); c.beginPath();
      if (which === 'far') c.rect(mid, -400, 400, 800); else if (which === 'near') c.rect(mid - 400, -400, 400, 800); else c.rect(-400, -400, 800, 800);
      c.clip(); drawFrame(c, art.hands, pick.name); c.restore();
      return;
    }
    if (!gloveKey || bare) return;
    for (const [h, sx, side] of [[f.hand, f.hand2 ? -9 : 4, 'near'], [f.hand2, 7, 'far']]) {
      if (!h || (which && which !== side)) continue;
      const fx = h[0] * u, fy = h[1] * u, dx = fx - (hx + sx), dy = fy - (hy + 24);
      c.save(); c.translate(fx, fy); c.rotate(Math.atan2(-dx, dy)); c.translate(-fx, -fy);   // fingers point away from the shoulder
      drawFit(c, 'armor', gloveKey, fx, fy + 1, 16, 19);
      c.restore();
    }
  };
  // under a hood the head is left out and the opening is black
  const hood = !bare && !pick.lich && isHood(equipment.head) && atlas('armor')?.ready;
  const paintHood = (x, y = hy) => {
    if (art.head) drawFrame(x, art.head, pick.name);
    else if (hd) drawFit(x, 'armor', armorSprite(equipment.head, 'worn'), hx, y + hd[3] * u * 0.1 + 3, hd[2] * u * 1.27, hd[2] * u * 1.27);
  };
  let face = null;
  if (hood) {
    const key = `${pick.name} ${equipment.head} ${art.head ? 'a' : 'b'}`;
    // worked out on the unshortened frame, then drawn (and shortened) like any other layer
    if (!faces.has(key)) faces.set(key, hoodShadow(raw, u, (x) => paintHood(x, raw.head ? raw.head[1] * u : -55)));
    face = faces.get(key);
  }
  if (hood) src = stripped(A, pick.name, src, [PARTS.head]);
  drawFrame(c, A, pick.name, src);
  if (face) drawFrame(c, A, pick.name, face);      // behind the chest plate and collar
  if (art.hands) gloves('far');   // the far glove sits behind the torso and chest plate: only the corner that sticks out shows
  if (art.body) {
    drawFrame(c, art.body, pick.name);   // the plate body covers the arms
    const over = [!art.head && !hood && PARTS.head, !art.hands && PARTS.hands].filter(Boolean);   // but not the chin or bare hands
    if (over.length) drawFrame(c, A, pick.name, stripped(A, pick.name, src, over, true));
  }
  if (art.feet) drawFrame(c, art.feet, pick.name);
  gloves(art.hands ? 'near' : undefined);
  if (held && offHand) {
    drawOff();
    const redraw = (path) => { c.save(); c.beginPath(); path(); c.clip(); drawFrame(c, A, pick.name, src); c.restore(); };
    if (offBehind) redraw(() => c.rect(hx - 14, hy + 18, 28, -(hy + 18) + 3));      // facing right: the book is over the arm but under the body
    else {                                                                         // facing left: the book is over the body but under the arm and hand
      const sx = hx - 11, sy = hy + 25, ex = offHand[0] * u, ey = offHand[1] * u, dx = ex - sx, dy = ey - sy, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 8, ny = dx / d * 8;
      redraw(() => { c.moveTo(sx + nx, sy + ny); c.lineTo(ex + nx, ey + ny); c.lineTo(ex - nx, ey - ny); c.lineTo(sx - nx, sy - ny); c.closePath(); });
      redraw(() => c.arc(ex, ey, 9, 0, Math.PI * 2));
    }
  }


  if (!pick.lich) {
    const helmId = equipment.head, paintedHelm = armorSprite(helmId, 'worn');
    const bodyId = equipment.body, paintedBody = armorSprite(bodyId, 'worn');
    const lean = moving ? -3 : 0;   // the chest sits a little behind the head while running
    if (paintedBody && hd && !art.body && !bare) drawFit(c, 'armor', paintedBody, hx + lean, hy + 27, 33, 28);   // painted cuirass over the chest
    const amulet = eq('neck');
    if (amulet && hd && !bare) {   // pendant on top of the cuirass
      c.save(); c.translate(hx + lean + 1, hy + 16);
      line(c, amulet.color, 1.1, [[-6, 0], [-1.5, 8], [0, 9]]); line(c, amulet.color, 1.1, [[6, 0], [1.5, 8], [0, 9]]);
      oval(c, amulet.trim, 0, 10.5, 2.1, 2.1);
      c.restore();
    }
    const helm = eq('head');
    if (hood) paintHood(c);
    else if (art.head) drawFrame(c, art.head, pick.name);
    else if (bare) { /* variant check: no stand-in art */ }
    else if (paintedHelm && hd) {   // painted helm sized to the head
      const W = hd[2] * u, H = hd[3] * u; drawFit(c, 'armor', paintedHelm, hx, hy + H * 0.1 + 3, W * 1.27, W * 1.27);
    } else if (helm && hd) {
      const k = hd[2] * u / 26 * 0.82; c.save(); c.translate(hx, hy - 3 + 56 * k); c.scale(k, k);
      head(c, null, null, helm, null, 'worn');
      c.restore();
    }
    const shield = eq('shield');
    if (shield && !offHand) dress(() => offhand(c, shield, t), 1.1);
  }

  // weapon in the main hand, with the fist redrawn over the grip
  if (pick.weapon && w && hand && !behind) {
    drawWield();
    const hxp = hand[0] * u, hyp = hand[1] * u;
    c.save(); c.beginPath(); c.arc(hxp, hyp, 6.5, 0, Math.PI * 2); c.clip();
    drawFrame(c, A, pick.name, src);
    c.restore();
    gloves(art.hands ? 'near' : undefined);
  }
  if (offHand && !offBehind && !held) drawOff();
  if (pick.cast && f.hand) glow(c, pose.casting, f.hand[0] * u + 6, f.hand[1] * u - 10, 18);
  else if (pose.casting && f.hand) glow(c, pose.casting, f.hand[0] * u + 4, f.hand[1] * u - 8, 16);

  // tools work like before: chips and sparks come from the game, the fishing line runs from the painted rod tip
  if (pick.work) {
    const job = workPose(c, pose.gather, t);
    if (pick.work === 'chop' || pick.work === 'mine') job.after();
    else if (pick.work === 'fish' && f.tip) {
      const tip = [f.tip[0] * u, f.tip[1] * u], bx = 56, by = 15 + Math.sin(t / 240) * 1.5 + pick.tug * 5;
      line(c, '#e8f6ff', 0.9, [tip, [(tip[0] + bx) / 2, (tip[1] + by) / 2 + 8 - pick.tug * 10], [bx, by]]);
      oval(c, '#e5604d', bx, by, 3, 3); oval(c, '#fff', bx, by - 1.5, 1.5, 1.2, null);
      for (const k of [0, 0.5]) { const q = (t / 1100 + k) % 1; c.globalAlpha = (1 - q) * 0.8; oval(c, '#0000', bx, 16, 3 + q * 13, 1 + q * 3, '#dff6ff'); c.globalAlpha = 1; }
      if (pick.tug > 0.5) for (const d of [-1, 1]) oval(c, '#cfefff', bx + d * 6, -6 - pick.tug * 6, 1.6, 2.4, null);
    }
  }
}

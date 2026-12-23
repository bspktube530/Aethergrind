// The player, drawn from the painted sprite sheet (img/sprites/hero.png, cut by tools/slice_sheet.py).
// The sheet holds the bare hero. Everything the game owns is added on top, so it can change without new art:
//   - the equipped weapon (the sheet has none) is drawn at each frame's `hand` point,
//   - armour is a palette swap of the shirt/trousers/boots plus a helmet, cape, shield and amulet overlay,
//   - fishing line, chips and sparks come from the game.
// New sheets: add frames/anims to a sheet config, run the slicer, and map them in `pickFrame` below.
import { ITEMS } from '../data/items.js';
import { shape, oval, line, glow } from './draw.js';
import { atlas, drawFrame, animFrame, tinted } from './atlas.js';
import { drawWeapon } from './weapons.js';
import { head, offhand, workPose, weaponFx, legPose } from './sprites.js';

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
  const carry = moving ? { melee: 1.5, ranged: -1.5708, magic: 0.7 }[style] : { melee: 0.75, ranged: -1.5708, magic: 0.25 }[style];
  return { name: animFrame(moving ? anims.run : anims.idle, t), run: moving, weapon: { angle: carry, near: moving ? { melee: -1.3, ranged: -1.5708, magic: -0.5 }[style] : { melee: -0.45, ranged: -1.5708, magic: -0.15 }[style] }, carry: true };
}

export function drawHeroRaster(c, equipment, pose) {
  const A = atlas('hero'), u = A.unit, { t, moving } = pose;
  const w = equipment.weapon && ITEMS[equipment.weapon];
  const eq = (slot) => equipment[slot] && ITEMS[equipment[slot]].look;
  const style = w?.style || 'melee';
  if (pose.lich && !wasLich) morphAt = t;
  wasLich = !!pose.lich;
  const pick = pickFrame(A, pose, style, !!w);
  const f = A.frames[pick.name];
  if (!f) return;

  if (moving) for (let i = 0; i < 3; i++) { const q = (t / 330 + i / 3) % 1; c.globalAlpha = 0.45 * (1 - q); oval(c, '#e8dcc0', -10 - q * 20, -2 - q * 6, 2 + q * 5, 1.5 + q * 3, null); c.globalAlpha = 1; }

  // head position (hair box centre) in game units; old vector coordinates are placed relative to it
  const hd = f.head, hx = hd ? hd[0] * u : 0, hy = hd ? hd[1] * u : -55;
  const dress = (fn, k = 1.25) => { c.save(); c.translate(hx - 1, hy + 52 * k); c.scale(k, k); fn(); c.restore(); };

  const cape = !pick.lich && eq('cape');
  if (cape) dress(() => {
    const flow = moving ? 9 + Math.sin(t / 75) * 3 : 2 + Math.sin(t / 500) * 1;
    shape(c, cape.color, [[-8, -41], [3, -41], [-9 - flow, -14], [-15 - flow, -8], [-20 - flow * 0.5, -12]]);
    line(c, cape.trim, 2, [[-9, -40], [-17 - flow, -10]]);
  });

  // The main weapon is always in the right hand. Facing right that is the near fist; facing left the sprite is mirrored,
  // so it is the far fist and the weapon goes behind the body (frames with only one weapon hand keep it in front).
  const behind = !!(pick.carry && pose.facing < 0 && f.hand2 && w);
  const hand = behind ? f.hand2 : f.hand;
  const drawWield = () => {
    const hxp = hand[0] * u, hyp = hand[1] * u;
    c.save(); c.translate(hxp, hyp); c.rotate(pick.carry && !behind ? pick.weapon.near : pick.weapon.angle); const ws = style === 'ranged' ? 0.9 : style === 'magic' ? 1.15 : 1.3; c.scale(ws, ws);
    if (style === 'ranged' && pick.carry) c.translate(-5, 0);   // the bow arcs to one side; centre it on the hand
    drawWeapon(c, w.look, t, pick.weapon.pull || 0);
    if (w.look.glow) weaponFx(c, w.look.glow, t);
    c.restore();
  };
  if (behind && pick.weapon) drawWield();

  // the hero itself, recoloured when armour is worn
  let src = null;
  if (!pick.lich) {
    const body = eq('body'), legs = eq('legs'), boots = eq('feet');
    if (body || legs || boots) src = tinted(A, pick.name, { shirt: body?.color, pants: legs?.color, boots: boots?.color });
  }
  // Running: the sheet only has one leg phase (one foot never lands), so the painted torso is cut at the hips and
  // the legs are the animated pair from the vector hero, which alternate feet properly and show worn leg armour.
  const hybrid = pick.run && !pick.lich;
  if (hybrid) {
    const legs = eq('legs') || { color: '#3d3b47', trim: '#26252e' }, boots = eq('feet');
    const P = atlas('hero_parts'), ox = hx * 0.35;
    const map = (p) => [ox + p[0] * 1.25, p[1] * 1.12];
    for (const sd of [-1, 1]) {          // far leg first, then the near one: trousers, then the painted boot from the parts sheet
      const [hip, knee, foot] = legPose({ t, moving: true }, sd).map(map);
      line(c, '#1c1420', 10, [hip, knee, foot]); line(c, legs.color, 7, [hip, knee, foot]);
      if (P?.ready) {
        const name = sd < 0 ? 'boot_a' : 'boot_b', fr = P.frames[name];
        c.save(); c.translate(foot[0] + 2, foot[1] + 0.5); c.rotate(Math.max(-0.6, Math.min(0.6, 0.45 * Math.atan2(knee[0] - foot[0], foot[1] - knee[1]))));
        drawFrame(c, P, name, boots ? tinted(P, name, { boots: boots.color }, true) : null);
        c.restore();
      } else line(c, boots?.color || '#6b4a2b', 6, [foot, [foot[0] + 5, foot[1] + 1]]);
    }
    c.save(); c.beginPath(); c.rect(-120, -200, 240, 200 - 25); c.clip();
    drawFrame(c, A, pick.name, src);
    c.restore();
    shape(c, legs.color, [[ox - 11, -27], [ox + 13, -27], [ox + 12, -21], [ox - 12, -21]]);   // waistband hides the cut
  } else drawFrame(c, A, pick.name, src);

  const set = ['head', 'body', 'legs', 'feet', 'hands'].map(eq);
  if (!pick.lich && set.every((l) => l?.glow && l.shape === set[0].shape)) glow(c, set[0].glow, 0, -32, 46 + Math.sin(t / 500) * 4);

  if (!pick.lich) {
    const amulet = eq('neck');
    if (amulet) dress(() => { line(c, amulet.color, 1.2, [[-4, -42], [1, -35], [6, -42]]); oval(c, amulet.trim, 1, -34, 2.5, 2.5); }, 1.1);
    const helm = eq('head');
    if (helm && hd) {
      const k = hd[2] * u / 26 * 0.82; c.save(); c.translate(hx, hy - 3 + 56 * k); c.scale(k, k);
      head(c, null, null, helm, null, 'worn');
      c.restore();
    }
    const shield = eq('shield');
    if (shield) dress(() => offhand(c, shield, t), 1.1);
  }

  // weapon in the main hand, with the fist redrawn over the grip
  if (pick.weapon && w && hand && !behind) {
    drawWield();
    const hxp = hand[0] * u, hyp = hand[1] * u;
    c.save(); c.beginPath(); c.arc(hxp, hyp, 6.5, 0, Math.PI * 2); c.clip();
    drawFrame(c, A, pick.name, src);
    c.restore();
  }
  if (pick.cast && f.hand) glow(c, pose.casting, f.hand[0] * u + 6, f.hand[1] * u - 10, 18);
  else if (pose.casting && f.hand) glow(c, pose.casting, f.hand[0] * u + 4, f.hand[1] * u - 8, 16);

  // tools work like before: chips and sparks come from the game, the fishing line runs from the painted rod tip
  if (pick.work) {
    const job = workPose(c, pose.gather, t);
    if (pick.work === 'chop' || pick.work === 'mine') job.after();
    else if (pick.work === 'fish' && f.tip) {
      const tip = [f.tip[0] * u, f.tip[1] * u], bx = 56, by = -2 + Math.sin(t / 240) * 1.5 + pick.tug * 5;
      line(c, '#e8f6ff', 0.9, [tip, [(tip[0] + bx) / 2, (tip[1] + by) / 2 + 8 - pick.tug * 10], [bx, by]]);
      oval(c, '#e5604d', bx, by, 3, 3); oval(c, '#fff', bx, by - 1.5, 1.5, 1.2, null);
      for (const k of [0, 0.5]) { const q = (t / 1100 + k) % 1; c.globalAlpha = (1 - q) * 0.8; oval(c, '#0000', bx, 1, 3 + q * 13, 1 + q * 3, '#dff6ff'); c.globalAlpha = 1; }
      if (pick.tug > 0.5) for (const d of [-1, 1]) oval(c, '#cfefff', bx + d * 6, -6 - pick.tug * 6, 1.6, 2.4, null);
    }
  }
}

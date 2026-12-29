// Every weapon is drawn once, grip at (0,0) pointing up. The inventory icon and the hero's hand
// both use these functions, so what drops is what you see equipped.
import { shape, oval, line, limb, glow, OUTLINE } from './draw.js';
import { paintedItem } from './painted.js';

const painters = {
  sword(ctx, w) {
    shape(ctx, w.blade, [[-3, -7], [-3, -34], [0, -41], [3, -34], [3, -7]]);
    line(ctx, '#ffffff88', 1, [[-1, -10], [-1, -32]]);
    shape(ctx, w.hilt, [[-9, -8], [9, -8], [9, -4], [-9, -4]]);
    limb(ctx, w.hilt, 3, [[0, -4], [0, 7]]);
    oval(ctx, w.hilt, 0, 9, 3, 3);
  },
  fang(ctx, w, t) {
    glow(ctx, w.accent, 2, -24, 20);
    ctx.beginPath();                               // one long curved ivory fang
    ctx.moveTo(-5, -8); ctx.quadraticCurveTo(-9, -34, 13, -45);
    ctx.quadraticCurveTo(3, -30, 6, -8); ctx.closePath();
    ctx.fillStyle = w.blade; ctx.fill(); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.5; ctx.stroke();
    line(ctx, w.accent, 1.4, [[-1, -13], [-2, -27], [5, -38]]);
    shape(ctx, w.hilt, [[-7, -6], [-6, -15], [-1, -10], [2, -16], [6, -9], [8, -6]]);   // chitin wrap
    for (const s of [-1, 1]) limb(ctx, w.hilt, 2.5, [[0, -6], [s * 9, -9], [s * 12, -2]]);  // leg-like guard
    limb(ctx, w.hilt, 3.5, [[0, -5], [0, 8]]);
    line(ctx, '#8f5ad0', 1.5, [[-2, 0], [2, 3]]);
    oval(ctx, w.accent, 0, 10, 3, 3);
    oval(ctx, w.accent, 7 + Math.sin(t / 250), -40 + ((t / 90) % 12), 1.3, 2, null);      // venom bead
  },
  bow(ctx, w, t, pull = 0) {
    ctx.beginPath(); ctx.moveTo(-4, -28); ctx.quadraticCurveTo(16, 0, -4, 28);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = w.limb; ctx.lineWidth = 3.5; ctx.stroke();
    line(ctx, w.string, 1, [[-4, -28], [-4 - pull * 9, 0], [-4, 28]]);
    line(ctx, '#3b2a1a', 4, [[6, -4], [6, 4]]);
  },
  widowbow(ctx, w, t, pull = 0) {
    glow(ctx, w.string, -2, 0, 26);
    line(ctx, w.string, 1.6, [[-8, -30], [-6 - pull * 10, 0], [-8, 30]]);
    for (const s of [-1, 1]) {
      limb(ctx, w.limb, 4.5, [[7, s * 3], [15, s * 13], [4, s * 19], [8, s * 26], [-8, s * 30]]);  // jointed chitin limb
      shape(ctx, '#f3ead0', [[-8, s * 28], [-15, s * 37], [-4, s * 31]]);                             // fang tip
      shape(ctx, w.limb, [[13, s * 11], [21, s * 14], [13, s * 16]]);
      oval(ctx, w.string, 9, s * 19, 1.6, 1.6, null);
    }
    oval(ctx, '#b14bff', 7, 0, 3.5, 5);
  },
  staff(ctx, w, t) {
    limb(ctx, w.shaft, 3.5, [[0, 18], [0, -30]]);
    line(ctx, w.shaft, 2, [[0, -28], [-6, -36]]); line(ctx, w.shaft, 2, [[0, -28], [6, -36]]);
    glow(ctx, w.gem, 0, -36, 13 + Math.sin(t / 300) * 2);
    shape(ctx, w.gem, [[0, -43], [5, -36], [0, -30], [-5, -36]]);
  },
  eyestaff(ctx, w, t) {
    limb(ctx, w.shaft, 4, [[2, 20], [-2, 6], [2, -10], [-1, -30]]);
    line(ctx, '#e9e4f5aa', 1, [[-3, 2], [4, -6], [-3, -13], [3, -22]]);       // webbing
    for (const s of [-1, 1]) limb(ctx, w.shaft, 3, [[-1, -28], [s * 12, -34], [s * 9, -48], [s * 4, -50]]);  // chitin claws
    glow(ctx, w.gem, 0, -40, 22 + Math.sin(t / 220) * 4);
    const blink = t % 3800 < 140 ? 0.15 : 1;
    oval(ctx, '#ffd9fb', 0, -40, 8.5, 8.5 * blink);
    oval(ctx, w.gem, Math.sin(t / 700) * 2, -40, 4.5, 5 * blink, null);
    oval(ctx, OUTLINE, Math.sin(t / 700) * 2, -40, 1.6, 3.6 * blink, null);
  },
};
export function drawWeapon(ctx, look, t = 0, pull = 0) { if (!paintedItem(ctx, look, pull)) painters[look.kind]?.(ctx, look, t, pull); }

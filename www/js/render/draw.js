// Small canvas helpers shared by sprites, icons and scenery.
export const OUTLINE = '#1c1420';
export function shape(ctx, fill, points, stroke = OUTLINE, width = 1.5) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.stroke(); }
}
export function oval(ctx, fill, x, y, rx, ry, stroke = OUTLINE, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}
export function line(ctx, color, width, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
export const limb = (ctx, color, width, points) => { line(ctx, OUTLINE, width + 2.5, points); line(ctx, color, width, points); };
export function glow(ctx, color, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = a;
}
export function web(c, x, y, r) {
  c.globalAlpha = 0.55;
  for (let a = 0; a < 8; a++) line(c, '#e8e4f8', 0.8, [[x, y], [x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r]]);
  for (let k = 1; k <= 3; k++) line(c, '#e8e4f8', 0.7, Array.from({ length: 9 }, (_, a) => [x + Math.cos(a * 0.785) * r * k / 3.3, y + Math.sin(a * 0.785) * r * k / 3.3]));
  c.globalAlpha = 1;
}

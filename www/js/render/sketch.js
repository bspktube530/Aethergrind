// Hand-drawn ink sketches for the quest papers: wobbly double strokes and
// pencil hatching on a 100 x 100 sheet. Seeded, so a drawing never jitters.
const INK = '#3b2a1a';

function pen(c, seed) {
  let s = seed || 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;

  // One pass of an unsteady hand through the points.
  const pass = (pts, width, wobble, alpha) => {
    c.strokeStyle = INK; c.globalAlpha = alpha; c.lineWidth = width;
    c.beginPath(); c.moveTo(pts[0][0] + rnd() * wobble, pts[0][1] + rnd() * wobble);
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      c.quadraticCurveTo((ax + bx) / 2 + rnd() * wobble * 2, (ay + by) / 2 + rnd() * wobble * 2, bx + rnd() * wobble, by + rnd() * wobble);
    }
    c.stroke(); c.globalAlpha = 1;
  };
  const line = (pts, width = 1.5) => { pass(pts, width, 1.3, 0.92); pass(pts, width * 0.55, 2.4, 0.5); };
  const ring = (x, y, rx, ry = rx, rot = 0, n = 14) => Array.from({ length: n + 2 }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - 1.9, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
    return [x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)];
  });
  const oval = (x, y, rx, ry, rot, width) => line(ring(x, y, rx, ry, rot), width);

  // Diagonal pencil shading kept inside a closed outline.
  const hatch = (pts, gap = 3.4, angle = -0.8, width = 0.65) => {
    c.save();
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
    const dx = Math.cos(angle) * 90, dy = Math.sin(angle) * 90, nx = -Math.sin(angle), ny = Math.cos(angle);
    for (let d = -80; d <= 80; d += gap) {
      const x = 50 + nx * d, y = 50 + ny * d;
      pass([[x - dx, y - dy], [x + dx, y + dy]], width, 1.6, 0.6);
    }
    c.restore();
  };
  const blot = (x, y, rx, ry = rx) => { c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };
  return { line, ring, oval, hatch, blot };
}

// A leaf from its stalk (a) to its tip (b), with a midrib and side veins.
function leaf(p, ax, ay, bx, by, fat) {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const at = (t, side) => [ax + dx * t + nx * side, ay + dy * t + ny * side];
  const edge = [at(0, 0), at(0.25, fat * 0.85), at(0.55, fat), at(1, 0), at(0.55, -fat), at(0.25, -fat * 0.85), at(0, 0)];
  p.hatch([at(0, 0), at(0.55, -fat), at(1, 0)], 2.8);
  p.line(edge, 1.4);
  p.line([at(0, 0), at(0.5, 0.6), at(0.92, 0)], 0.9);
  for (const t of [0.25, 0.45, 0.65]) for (const s of [-1, 1]) p.line([at(t, 0), at(t + 0.16, s * fat * 0.65)], 0.6);
}

const spiderLegs = (p, cx, cy, spread, width) => {
  for (const s of [-1, 1]) {
    [[-20, -26, -8], [-30, -12, 4], [-30, 6, 24], [-21, 15, 38]].forEach(([mx, my, fy], k) => {
      const hip = [cx + s * 7, cy - 6 + k * 3.5];
      const knee = [cx - s * mx * spread, cy + my * spread];
      const foot = [cx + s * (33 + (k % 2) * 8) * spread, cy + fy * spread];
      p.line([hip, knee], width); p.line([knee, foot], width * 0.75);
      p.line([foot, [foot[0] + s * 3, foot[1] + 3]], width * 0.5);
    });
  }
};

const sketches = {
  goblin(p, target) {          // a leering goblin face: pointed ears, tusks, and a crown for the king
    const face = [[30, 38], [36, 28], [50, 24], [64, 28], [70, 38], [72, 56], [64, 72], [50, 78], [36, 72], [28, 56], [30, 38]];
    p.hatch([[64, 28], [70, 38], [72, 56], [64, 72], [58, 60]], 3.2);
    p.line(face, 2);
    p.line([[30, 40], [12, 30], [8, 22], [28, 32]], 1.8); p.line([[70, 40], [88, 30], [92, 22], [72, 32]], 1.8);
    p.hatch([[30, 40], [12, 30], [8, 22], [28, 32]], 3, 0.5);
    p.line([[36, 44], [44, 48], [46, 44]], 1.3); p.line([[64, 44], [56, 48], [54, 44]], 1.3); p.blot(41, 46, 2); p.blot(59, 46, 2);
    p.line([[48, 54], [46, 60], [52, 60], [50, 54]], 1); p.line([[38, 64], [50, 68], [62, 64]], 1.6);
    p.line([[41, 66], [39, 74], [44, 68]], 1.1); p.line([[59, 66], [61, 74], [56, 68]], 1.1);
    if (target === 'goblin_king') {
      p.line([[32, 30], [32, 12], [41, 22], [50, 8], [59, 22], [68, 12], [68, 30]], 1.9); p.hatch([[32, 30], [32, 12], [41, 22], [50, 8], [59, 22], [68, 12], [68, 30]], 3.2, 0.8);
      for (const x of [32, 50, 68]) p.oval(x, x === 50 ? 8 : 12, 2.2, 2.2, 0, 0.9);
    }
    if (target === 'hobgoblin') { p.line([[28, 40], [34, 20], [50, 16], [66, 20], [72, 40]], 1.9); p.line([[50, 16], [50, 30]], 1.4); p.hatch([[28, 40], [34, 20], [50, 16], [66, 20], [72, 40], [50, 36]], 3.2, 0.6); }
    p.line([[22, 90], [50, 84], [78, 90]], 1);
  },
  herb(p, target) {
    p.line([[52, 92], [49, 74], [52, 55], [48, 36], [50, 24]], 1.8);
    leaf(p, 51, 72, 17, 57, 10); leaf(p, 51, 62, 86, 44, 10); leaf(p, 51, 48, 22, 26, 9);
    if (target === 'nightbloom') {
      for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; leaf(p, 50, 22, 50 + Math.cos(a) * 20, 22 + Math.sin(a) * 18, 6); }
      p.oval(50, 22, 4, 4); p.blot(50, 22, 1.8);
      p.line([[82, 8], [76, 12], [76, 20], [83, 24], [80, 18], [80, 13], [82, 8]], 1.1);
    } else { leaf(p, 50, 34, 78, 14, 8); leaf(p, 50, 26, 40, 6, 7); }
    for (const x of [-9, 0, 9]) p.line([[52 + x, 92], [50 + x * 1.7, 97]], 0.9);
  },
  log(p) {
    const end = p.ring(27, 59, 13, 19);
    p.hatch([[27, 40], [80, 29], [91, 45], [81, 66], [27, 78], [39, 66], [38, 48]], 4.6, 1.25);
    p.line([[27, 40], [52, 35], [80, 29]], 1.8); p.line([[27, 78], [55, 72], [81, 66]], 1.8);
    p.line([[80, 29], [89, 36], [91, 48], [87, 60], [81, 66]], 1.8);
    p.line(end, 1.8); p.oval(27, 59, 8, 12, 0, 0.9); p.oval(27, 59, 3.5, 5.5, 0, 0.9); p.blot(27, 59, 1.1);
    p.line([[27, 59], [30, 46]], 0.8); p.line([[27, 59], [20, 70]], 0.7);
    for (const [x, y, l] of [[45, 44, 18], [58, 55, 22], [44, 66, 15], [66, 40, 14]]) p.line([[x, y], [x + l / 2, y - 2], [x + l, y - 5]], 1);
    p.line([[61, 33], [58, 21], [66, 17], [70, 31]], 1.4); p.oval(62, 19, 4.5, 2.6, -0.4, 0.9);
    p.line([[10, 84], [45, 87], [92, 76]], 0.8);
  },
  ore(p) {
    const rock = [[12, 78], [18, 52], [34, 36], [52, 42], [66, 24], [84, 44], [90, 78], [12, 78]];
    p.hatch([[52, 42], [66, 24], [84, 44], [90, 78], [60, 78]], 3.2);
    p.hatch([[12, 78], [18, 52], [34, 36], [30, 58]], 4.6, 0.7);
    p.line(rock, 2); p.line([[34, 36], [30, 58], [42, 78]], 1.1); p.line([[52, 42], [58, 60], [54, 78]], 1.1);
    p.line([[30, 58], [48, 54], [58, 60], [74, 52], [84, 44]], 0.9);
    for (const [x, y, r] of [[40, 48, 5], [70, 40, 4.5], [68, 66, 6]]) { p.line([[x - r, y], [x, y - r * 0.8], [x + r, y], [x, y + r * 0.8], [x - r, y]], 1.2); p.blot(x, y, 1.3); }
    for (const [x, y] of [[24, 20], [86, 18]]) { p.line([[x - 6, y], [x + 6, y]], 0.8); p.line([[x, y - 7], [x, y + 7]], 0.8); }
    p.oval(12, 86, 5, 3); p.oval(80, 87, 7, 3.5); p.line([[4, 92], [96, 90]], 0.8);
  },
  fish(p) {
    const body = [[13, 52], [28, 34], [48, 31], [66, 40], [74, 49], [66, 60], [48, 70], [28, 66], [13, 52]];
    p.hatch([[13, 52], [28, 34], [48, 31], [66, 40], [74, 49], [45, 46]], 2.8);
    p.line(body, 1.9);
    p.line([[74, 49], [91, 30], [86, 50], [92, 70], [74, 51]], 1.6);
    for (const [x, y] of [[80, 42], [81, 57]]) p.line([[x, y], [x + 7, y + (y > 50 ? 5 : -5)]], 0.7);
    p.line([[36, 33], [48, 20], [62, 37]], 1.3); p.line([[38, 68], [46, 80], [55, 68]], 1.3);
    p.line([[32, 37], [38, 45], [39, 56], [32, 66]], 1.2);
    p.oval(24, 47, 4.5, 4.5); p.blot(24.5, 47.5, 2);
    p.line([[13, 53], [22, 57]], 1.1);
    for (const [x, y] of [[46, 44], [57, 47], [46, 57], [57, 59], [66, 52]]) p.line([[x - 1, y - 5], [x + 4, y], [x - 1, y + 5]], 0.8);
    p.line([[18, 87], [28, 83], [38, 87], [48, 83], [58, 87]], 0.9); p.line([[50, 93], [60, 89], [70, 93], [80, 89]], 0.9);
  },
  silk(p) {
    p.line([[24, 22], [38, 17], [64, 17], [78, 23], [64, 28], [38, 28], [24, 22]], 1.7);
    p.line([[24, 80], [38, 75], [64, 75], [78, 80], [64, 87], [38, 87], [24, 80]], 1.7);
    p.line([[33, 27], [30, 50], [33, 76]], 1.7); p.line([[69, 27], [72, 50], [69, 76]], 1.7);
    p.hatch([[55, 28], [70, 28], [71, 75], [55, 75]], 3.6, 0.9);
    for (let y = 33; y < 74; y += 6) p.line([[31, y], [50, y + 3], [71, y - 1]], 0.9);
    p.line([[70, 60], [86, 62], [84, 76], [92, 84], [82, 94], [94, 95]], 1);
    p.oval(51, 22, 6, 2.4, 0, 1);
  },
  // A stretched pelt: four leg flaps, a ragged edge, hair hatching and lacing holes.
  hide(p) {
    const edge = [[34, 16], [44, 22], [56, 22], [66, 16], [72, 26], [66, 38], [78, 48], [88, 62], [78, 66], [70, 62], [66, 76], [74, 90], [62, 88], [52, 80], [42, 88], [30, 90], [34, 76], [32, 62], [22, 66], [12, 62], [22, 48], [34, 38], [28, 26], [34, 16]];
    p.hatch(edge.slice(0, -1), 3.8, -0.9);
    p.line(edge, 1.8);
    p.line([[50, 28], [49, 46], [51, 64], [50, 78]], 0.9);
    for (const [x, y] of [[24, 56], [34, 70], [70, 56], [66, 70], [38, 32], [62, 32]]) p.oval(x, y, 1.8, 1.8, 0, 0.8);
    for (const [x, y] of [[26, 52], [74, 52], [44, 84], [58, 84]]) p.line([[x, y], [x + 3, y + 5]], 0.8);
  },
  spider(p, target) {
    p.line([[50, 2], [51, 20]], 0.6);
    spiderLegs(p, 50, 47, 1, 1.7);
    const back = p.ring(50, 64, 17, 20), small = target === 'young_spider';
    p.hatch(back, small ? 4.6 : 2.6); p.line(back, 1.8);
    p.oval(50, 38, 11, 9, 0, 1.6);
    for (const x of [46, 54]) { p.oval(x, 35, 3, 3, 0, 1); p.blot(x, 35.5, small ? 2 : 1.4); }
    for (const s of [-1, 1]) p.line([[50 + s * 4, 30], [50 + s * 8, 24], [50 + s * 3, 22]], 1.2);
    p.line([[44, 58], [50, 66], [56, 58]], 1.2); p.line([[44, 68], [50, 75], [56, 68]], 1.2);
    if (target === 'webland_spider' || target === 'broodkeeper') for (let k = 0; k < 5; k++) p.line([[36 + k * 7, 82 - Math.abs(k - 2) * 3], [34 + k * 8, 90 - Math.abs(k - 2) * 3]], 1);
  },
  broodmother(p) {
    for (const a of [0.15, 0.55, 0.95]) p.line([[0, 0], [Math.cos(a) * 46, Math.sin(a) * 46]], 0.6);
    for (const r of [15, 27, 39]) p.line([0.1, 0.45, 0.8, 1.15, 1.45].map((a) => [Math.cos(a) * r, Math.sin(a) * r]), 0.6);
    spiderLegs(p, 50, 45, 1.12, 2.5);
    const back = p.ring(50, 66, 25, 24);
    p.hatch(back, 2.4); p.hatch(back, 4, 0.8); p.line(back, 2.4);
    p.line([[43, 62], [57, 62], [44, 79], [56, 79], [43, 62]], 2.2); // hourglass mark
    p.oval(50, 34, 13, 11, 0, 2);
    for (const [x, y, r] of [[45, 32, 3], [55, 32, 3], [39, 30, 1.8], [61, 30, 1.8]]) { p.oval(x, y, r, r, 0, 1); p.blot(x, y + 0.4, r * 0.55); }
    p.line([[37, 24], [34, 9], [43, 17], [50, 5], [57, 17], [66, 9], [63, 24], [37, 24]], 1.4);
    for (const s of [-1, 1]) { p.line([[50 + s * 4, 42], [50 + s * 11, 49], [50 + s * 4, 56]], 2); p.blot(50 + s * 4, 61, 1.3, 2.2); }
  },
};
sketches.hobgoblin = sketches.goblin; sketches.goblin_king = sketches.goblin;
export function drawSketch(c, art, target) {
  let seed = 7;
  for (const ch of `${art}:${target}`) seed = (seed * 31 + ch.charCodeAt(0)) % 100003;
  c.lineCap = c.lineJoin = 'round';
  (sketches[art] || sketches.herb)(pen(c, seed), target);
}

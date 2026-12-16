import { NPCS } from '../data/npcs.js';
import { AREAS } from '../data/areas.js';
import { ITEMS } from '../data/items.js';
import { drawHero, drawNpc, drawSpider } from './sprites.js';
import { drawBackdrop, drawGround, drawProps, drawNode, drawExit, drawWaypoint } from './scenery.js';
import { shape, oval, line, glow } from './draw.js';

export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.game = game;
    this.t = 0; this.camX = 0; this.floats = []; this.shots = []; this.playerAnim = { attack: 0, hit: 0 };
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas); // also fires when the bottom panel opens or closes
    this.listen();
  }
  resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h; this.ratio = ratio;
    this.canvas.width = w * ratio; this.canvas.height = h * ratio;
    this.scale = Math.max(0.68, Math.min(1.6, w / 420, h / 250));
    this.groundY = h - Math.max(36, Math.min(h * 0.2, 150)); // room for the floor under the character
  }
  float(x, y, text, color, big) { this.floats.push({ x, y, text, color, big, age: 0 }); if (this.floats.length > 40) this.floats.shift(); }

  listen() {
    const g = this.game, e = g.events;
    e.on('area', () => { this.floats = []; this.shots = []; this.snap = true; this.unlockFx = null; });
    e.on('waypoint', ({ waypoint }) => { this.unlockFx = { ...waypoint, age: 0 }; });
    e.on('arrive', () => { this.arriveFx = 700; });
    e.on('playerAttack', ({ monster, style, damage }) => {
      const delay = style === 'melee' ? 150 : 260;
      this.playerAnim.attack = 360;
      const y = -30 * monster.def.look.scale - 14;
      if (style !== 'melee') {
        const weapon = ITEMS[g.state.equipment.weapon];
        this.shots.push({ x0: g.state.x + g.facing * 18, x1: monster.x, y0: -36, y1: -18 * monster.def.look.scale, age: 0, life: delay, style, color: weapon?.look.gem || '#fff' });
      }
      this.floats.push({ x: monster.x + (Math.random() * 20 - 10), y, text: damage ? String(damage) : 'miss', color: damage ? '#fff' : '#9bb0c8', big: !!damage, age: -delay });
      if (damage) monster.anim.hit = 200;
    });
    e.on('monsterAttack', ({ monster }) => { monster.anim.attack = 360; });
    e.on('playerHit', ({ damage }) => { if (damage) this.playerAnim.hit = 250; this.float(g.state.x, -80, damage ? `-${damage}` : 'blocked', damage ? '#ff5a5a' : '#9bb0c8', !!damage); });
    e.on('kill', ({ monster, gold }) => { monster.anim.dead = 700; this.float(monster.x, -70, `+${gold}g`, '#ffd23f', true); });
    e.on('gathered', ({ node, id }) => this.float(node.x, -90, `+1 ${ITEMS[id].name}`, '#d8ffb0'));
    e.on('depleted', ({ node }) => this.float(node.x, -60, 'depleted', '#bbb'));
    e.on('eat', ({ id }) => this.float(g.state.x, -90, `+${ITEMS[id].heal} hp`, '#7dff9a', true));
    e.on('dodge', () => this.float(g.state.x, -92, 'DODGE!', '#7fdcff', true));
    e.on('levelup', () => { this.levelFx = 1600; });
    e.on('rare', () => { this.rareFx = 2500; });
    e.on('special', ({ monster, kind, dodged }) => {
      monster.anim.attack = 420;
      if (kind === 'web') this.shots.push({ x0: monster.x - 40, x1: dodged ? g.state.x - 90 : g.state.x, y0: -50, y1: -30, age: 0, life: 260, style: 'web' });
      if (kind === 'slam') this.quake = 350;
    });
  }

  update(dt) {
    this.t += dt;
    const a = this.playerAnim;
    a.attack = Math.max(0, a.attack - dt); a.hit = Math.max(0, a.hit - dt);
    for (const m of this.game.monsters) for (const k of ['attack', 'hit', 'dead']) if (m.anim[k] > 0) m.anim[k] = Math.max(0, m.anim[k] - dt);
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < 1100);
    for (const s of this.shots) s.age += dt;
    this.shots = this.shots.filter((s) => s.age < s.life);
    if (this.unlockFx && (this.unlockFx.age += dt) > 2600) this.unlockFx = null;
    for (const k of ['levelFx', 'rareFx', 'quake', 'arriveFx']) this[k] = Math.max(0, (this[k] || 0) - dt);
    const viewW = this.w / this.scale, area = this.game.area;
    const want = area.width <= viewW ? (area.width - viewW) / 2 : Math.max(0, Math.min(area.width - viewW, this.game.state.x - viewW / 2));
    this.camX = this.snap || this.camX == null ? want : this.camX + (want - this.camX) * Math.min(1, dt / 120);
    this.snap = false;
  }

  draw() {
    const { ctx: c, game: g, t } = this;
    const { state, area } = g;
    const viewW = this.w / this.scale, top = -this.groundY / this.scale, bottom = (this.h - this.groundY) / this.scale;
    c.setTransform(this.ratio * this.scale, 0, 0, this.ratio * this.scale, 0, this.groundY * this.ratio);
    if (this.quake) c.translate(Math.sin(t / 20) * 4, Math.cos(t / 17) * 3);
    const cam = this.camX;
    drawBackdrop(c, area.theme, cam, viewW, top, t);
    drawProps(c, area, cam, viewW, t);
    drawGround(c, area, cam, viewW, bottom, t);
    const at = (x, fn) => { if (x - cam < -200 || x - cam > viewW + 200) return; c.save(); c.translate(x - cam, 0); fn(); c.restore(); };
    const label = (text, y, color = '#fff', size = 11) => {
      c.font = `bold ${size}px system-ui, sans-serif`; c.textAlign = 'center';
      c.lineWidth = 3; c.strokeStyle = '#1c1420cc'; c.strokeText(text, 0, y); c.fillStyle = color; c.fillText(text, 0, y);
    };
    for (const exit of area.exits) at(exit.x, () => drawExit(c, 0, exit.x < 100 ? `← ${exit.label}` : `${exit.label} →`, t));
    for (const w of area.waypoints) at(w.x, () => {
      const lit = state.waypoints.includes(w.id), fx = this.unlockFx?.id === w.id ? this.unlockFx : null;
      drawWaypoint(c, lit, t);
      if (fx) {            // beam of light and expanding rings as the stone wakes
        const p = fx.age / 2600;
        c.globalAlpha = Math.max(0, 1 - p); c.fillStyle = '#8ff0ff55'; c.fillRect(-18 * (1 - p), top, 36 * (1 - p), -top);
        for (let k = 0; k < 3; k++) { const r = (p * 3 + k / 3) % 1; c.globalAlpha = (1 - r) * (1 - p); oval(c, '#0000', 0, 0, 20 + r * 110, 5 + r * 24, '#bdf6ff'); }
        c.globalAlpha = 1;
      }
      label(w.name, -92, lit ? '#8ff0ff' : '#b8b4c4', 10);
    });
    for (const node of g.nodes) at(node.x, () => {
      const busy = g.gather?.node === node;
      drawNode(c, node, t, busy);
      const tall = node.def.look.kind === 'tree' ? -140 : -54;
      label(node.def.name, tall, node.depleted ? '#aaa' : '#eaffd0', 10);
      if (busy) {
        c.fillStyle = '#1c1420'; c.fillRect(-26, tall + 6, 52, 7);
        c.fillStyle = '#9dff6a'; c.fillRect(-25, tall + 7, 50 * Math.min(1, g.gather.elapsed / g.gather.total), 5);
      }
    });
    for (const spot of area.npcs) at(spot.x, () => {
      const npc = NPCS[spot.id];
      oval(c, '#0004', 0, 1, 14, 4, null);
      drawNpc(c, npc.look, t, spot.x);
      label(npc.name, -84, '#ffe9a8'); label(npc.title, -74, '#d8d0e8', 9);
      const mark = this.questMark?.(spot.id);
      if (mark) label(mark, -94 + Math.sin(t / 200) * 2, mark === '?' ? '#7dff9a' : '#ffd23f', 20);
    });
    for (const m of g.monsters) if (m.alive || m.anim.dead > 0) at(m.x, () => {
      const s = m.def.look.scale;
      oval(c, '#0005', 0, 1, 24 * s, 4 * s, null);
      if (g.target === m) { c.lineWidth = 2; c.strokeStyle = '#ffd23f'; c.beginPath(); c.ellipse(0, 1, 28 * s, 6 * s, 0, 0, Math.PI * 2); c.stroke(); }
      const tg = m.telegraph, rear = tg ? 1 - tg.left / tg.total : 0;
      c.save();
      c.scale(state.x < m.x ? -1 : 1, 1);
      drawSpider(c, m.def.look, { t: t + m.home * 7, attack: m.anim.attack ? 1 - m.anim.attack / 420 : null, hit: m.anim.hit, rear, dead: m.alive ? 0 : 1 - m.anim.dead / 700 });
      c.restore();
      if (!m.alive) return;
      const y = -40 * s - 8;
      if (tg) { label(tg.dodged ? 'Dodging!' : `⚠ ${m.def.specials[tg.kind].name}`, y - 26, tg.dodged ? '#7fdcff' : '#ff5a5a', 15); }
      if (!m.def.boss) {
        label(`${m.def.name} (${m.def.level})`, y - 8, '#fff', 10);
        c.fillStyle = '#1c1420'; c.fillRect(-21, y - 4, 42, 6);
        c.fillStyle = '#e5484d'; c.fillRect(-20, y - 3, 40 * (m.hp / m.def.hp), 4);
      }
    });
    at(state.x, () => {
      oval(c, '#0005', 0, 1, 15, 4, null);
      c.scale(g.facing, 1);
      if (g.dead) { c.rotate(-Math.PI / 2); c.translate(0, -8); }
      if (this.playerAnim.hit) c.translate(-4, 0);
      if (this.game.monsters.some((m) => m.telegraph?.dodged)) c.translate(-14, -18);
      if (g.casting) {       // swirling town portal
        const p = 1 - g.casting.left / g.casting.total;
        glow(c, '#b06cff', 0, -34, 40 + p * 30);
        for (let k = 0; k < 3; k++) oval(c, '#0000', 0, -34, (14 + k * 9) * p + 4, (26 + k * 12) * p + 6, k % 2 ? '#8ff0ff' : '#d9a8ff', Math.sin(t / 180 + k) * 0.25);
      }
      if (this.arriveFx) { c.globalAlpha = this.arriveFx / 700; glow(c, '#bdf6ff', 0, -34, 90 - this.arriveFx / 14); c.globalAlpha = 1; }
      drawHero(c, state.equipment, { t, moving: g.moving, attack: this.playerAnim.attack ? 1 - this.playerAnim.attack / 360 : null, gather: !!g.gather });
    });
    at(state.x, () => {
      if (g.stunned > 0) { for (let i = 0; i < 6; i++) line(c, '#f4f0ff', 1.5, [[-16, -60 + i * 10], [16, -52 + i * 10]]); label('Webbed!', -86, '#e8dcff'); }
      if (g.poison) label('Poisoned', -74, '#b6ff6a', 10);
      if (this.levelFx) { c.globalAlpha = this.levelFx / 1600; glow(c, '#ffe25a', 0, -35, 70); label('LEVEL UP!', -90 - (1600 - this.levelFx) / 60, '#ffe25a', 16); c.globalAlpha = 1; }
      if (this.rareFx) for (let i = 0; i < 14; i++) { const a = i * 0.449 + t / 500, r = 30 + ((t / 9 + i * 23) % 50); oval(c, '#ff9af5', Math.cos(a) * r, -40 + Math.sin(a) * r, 2.5, 2.5, null); }
    });
    for (const s of this.shots) at(s.x0 + (s.x1 - s.x0) * (s.age / s.life), () => {
      const p = s.age / s.life, y = s.y0 + (s.y1 - s.y0) * p, dir = Math.sign(s.x1 - s.x0);
      if (s.style === 'ranged') { line(c, '#e8d6a8', 2, [[-14 * dir, y], [6 * dir, y]]); shape(c, '#dfe6ee', [[12 * dir, y], [4 * dir, y - 4], [4 * dir, y + 4]]); }
      else if (s.style === 'magic') { glow(c, s.color, 0, y, 18); oval(c, s.color, 0, y, 6, 6, null); oval(c, '#fff', 0, y, 2.5, 2.5, null); line(c, s.color, 3, [[-22 * dir, y + Math.sin(t / 30) * 4], [-8 * dir, y]]); }
      else { for (let a = 0; a < 6; a++) line(c, '#f4f0ff', 1.5, [[0, y], [Math.cos(a) * 16, y + Math.sin(a) * 16]]); }
    });
    for (const f of this.floats) if (f.age >= 0) at(f.x, () => { c.globalAlpha = Math.min(1, (1100 - f.age) / 300); label(f.text, f.y - f.age / 28, f.color, f.big ? 15 : 11); c.globalAlpha = 1; });
    this.drawUnlock();
  }

  // Big "Waypoint unlocked" banner that floats up the screen. Drawn in screen pixels.
  drawUnlock() {
    const fx = this.unlockFx;
    if (!fx) return;
    const c = this.ctx, p = fx.age / 2600, size = Math.min(30, this.w / 14);
    const y = this.h * (0.66 - 0.44 * (1 - (1 - p) ** 2));
    const pop = fx.age < 260 ? 0.5 + (fx.age / 260) * 0.65 : Math.max(1, 1.15 - (fx.age - 260) / 900);
    c.save();
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.translate(this.w / 2, y); c.scale(pop, pop);
    c.globalAlpha = Math.min(1, (2600 - fx.age) / 600);
    c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#10202eee';
    c.shadowColor = '#6fe8ff'; c.shadowBlur = 18;
    c.font = `900 ${size}px Georgia, serif`; c.lineWidth = 6;
    c.strokeText('WAYPOINT UNLOCKED', 0, 0); c.fillStyle = '#bdf6ff'; c.fillText('WAYPOINT UNLOCKED', 0, 0);
    c.font = `bold ${size * 0.55}px Georgia, serif`; c.lineWidth = 4;
    c.strokeText(fx.name, 0, size); c.fillStyle = '#ffffff'; c.fillText(fx.name, 0, size);
    c.restore();
  }

  // Screen tap -> what the player meant.
  pick(sx, sy) {
    const g = this.game, x = sx / this.scale + this.camX, y = (sy - this.groundY) / this.scale;
    const hits = [];
    const test = (cx, halfW, height, goal) => { if (Math.abs(x - cx) <= halfW && y >= -height && y <= 34) hits.push({ goal, d: Math.abs(x - cx) }); };
    for (const m of g.monsters) if (m.alive) { const s = m.def.look.scale; test(m.x, Math.max(30, 34 * s), Math.max(62, 55 * s), { type: 'monster', ref: m, x: m.x }); }
    for (const s of g.area.npcs) test(s.x, 30, 100, { type: 'npc', ref: s.id, x: s.x });
    for (const n of g.nodes) test(n.x, 38, n.def.look.kind === 'tree' ? 145 : 70, { type: 'node', ref: n, x: n.x });
    for (const e of g.area.exits) test(e.x + (e.x < 100 ? 30 : -30), 80, 90, { type: 'exit', ref: e, x: AREAS[g.area.id].width < e.x ? g.area.width : e.x });
    hits.sort((a, b) => a.d - b.d);
    return hits[0]?.goal || { type: 'move', x: Math.max(30, Math.min(g.area.width - 30, x)) };
  }
}

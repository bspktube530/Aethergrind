import { ITEMS } from '../data/items.js';
import { atlas, drawFrame } from './atlas.js';
import { drawHero, drawNpc, drawMonster, drawSummon } from './sprites.js';
import { castEffect, drawEffect } from './effects.js';
import { ambientFront } from './ambient.js';
import { hasFx, fxFrame, fxPlay, lootBeam } from './fxart.js';
import { bestTool } from '../systems/gathering.js';
import { skillIcon, iconURL, artURL } from './icons.js';
import { NPCS } from '../data/npcs.js';
import { RARITY } from '../data/rarity.js';
import { powerLevel, threat } from '../systems/gear.js';
import { questNeeds, questRoutes } from '../systems/quests.js';
import { boardOf } from '../systems/board.js';
import { isLocked } from '../data/areas.js';
import { drawBackdrop, drawGround, drawProps, drawLake, drawNode, drawExit, drawWaypoint, drawBoard, drawStash, drawArenaPortal, drawArenaChest } from './scenery.js';
import { shape, oval, line, glow } from './draw.js';

const PORTAL_SHUT = 970;      // ms the portal takes to close after the hero steps out
const MARK_KIND = { '!': 'new', '?': 'turnin' };
const MARK_SKILL = { woodcutting: 'chop', mining: 'mine', fishing: 'fish', herbalism: 'herb', cooking: 'cook', smithing: 'craft', crafting: 'craft', fletching: 'craft' };
export class Renderer {
  constructor(canvas, game) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.game = game;
    this.t = 0; this.camX = 0; this.loot = []; this.banner = null; this.floats = []; this.shots = []; this.effects = []; this.playerAnim = { attack: 0, hit: 0 };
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
    this.baseScale = Math.max(0.68, Math.min(1.6, w / 420, h / 250));
    this.portrait = h > w;
    this.scale = this.baseScale * (this.portrait ? (this.zoom ?? 0.84) : 1);
    this.groundY = h - Math.max(36, Math.min(h * 0.2, 150)); // room for the floor under the character
  }
  float(x, y, text, color, big, icon) { this.floats.push({ x, y, text, color, big, icon, age: 0 }); if (this.floats.length > 40) this.floats.shift(); }

  // The town portal stands behind the hero: it tears open while they cast, and folds away where they arrive.
  drawPortal(c) {
    const casting = this.game.casting, a = atlas('portal');
    if (!a?.ready || (!casting && !this.arriveFx)) return;
    let name;
    if (casting) {
      const e = casting.total - casting.left;
      name = e < 880 ? `open_${Math.floor(e / 110)}` : `open_${5 + Math.floor((e - 880) / 110) % 3}`;
    } else {
      const e = PORTAL_SHUT - this.arriveFx;
      name = e < 250 ? `open_${5 + Math.floor(e / 90) % 3}` : `close_${Math.min(7, Math.floor((e - 250) / 90))}`;
    }
    c.save(); c.translate(0, -48); drawFrame(c, a, name); c.restore();
  }

  // A painted icon (img/icons) drawn into the world, centred on (x, y).
  stamp(c, name, x, y, size) {
    this.stamps ||= {};
    const img = (this.stamps[name] ||= Object.assign(new Image(), { src: artURL(name) }));
    if (img.complete && img.naturalWidth) c.drawImage(img, x - size / 2, y - size / 2, size, size);
  }

  // Wrapped up in web: the cocoon stands in for the hero until the stun wears off.
  cocooned() { return this.game.stunned > 0 && this.webbed === 2 && this.t >= this.webAt && hasFx(); }

  // A small painted effect in the world: name, how many frames, where, how long.
  pop(name, frames, x, y, life = 320, more = {}) {
    if (hasFx()) this.effects.push({ kind: 'impact', name, frames, x, y, age: 0, life, ...more });
  }

  listen() {
    const g = this.game, e = g.events;
    e.on('area', () => { this.floats = []; this.shots = []; this.effects = []; this.loot = []; this.snap = true; this.unlockFx = null; });
    e.on('cast', (info) => { this.effects.push(castEffect(info, g.state.x)); this.playerAnim.cast = 320; this.playerAnim.castColor = info.ability.color; });
    e.on('damage', ({ monster, damage, color, delay, big }) => {
      const y = -30 * monster.def.look.scale - 14;
      // Numbers landing together fan out sideways and up so every one stays readable.
      const crowd = this.floats.filter((f) => f.dmg && Math.abs(f.x - monster.x) < 70 && f.age < 700).length;
      const slot = [0, -1, 1, -2, 2][crowd % 5], tier = Math.floor(crowd / 5);
      this.floats.push({ dmg: true, x: monster.x + slot * 26 + (Math.random() * 6 - 3), y: y - tier * 24 - (crowd % 3) * 8, text: damage ? String(damage) : 'miss', color: damage ? color || '#fff' : '#9bb0c8', big: !!damage, huge: !!big, miss: !damage, age: -(delay || 0) });
      if (this.floats.length > 60) this.floats.shift();
      if (damage) monster.anim.hit = 200;
    });
    e.on('healed', ({ amount }) => this.float(g.state.x, -90, `+${amount} hp`, '#7dff9a', true, 'fx_heal'));
    e.on('rep', ({ amount, big }) => { this.float(g.state.x + (big ? 0 : 16), big ? -108 : -96, `★ +${amount}${big ? ' reputation' : ''}`, '#ffd86a', big); if (big) this.repFx = 1400; });
    e.on('waypoint', ({ waypoint }) => { this.unlockFx = { ...waypoint, age: 0 }; this.banner = { title: 'WAYPOINT UNLOCKED', sub: waypoint.name, color: '#bdf6ff', glow: '#6fe8ff', age: 0, life: 2600 }; });
    e.on('arrive', () => { this.arriveFx = PORTAL_SHUT; });
    e.on('playerAttack', ({ monster, style }) => {
      const delay = style === 'melee' ? 150 : 260;
      this.playerAnim.attack = 360;
      if (style === 'melee' && hasFx()) this.effects.push({ kind: 'impact', name: 'slash', x: monster.x, y: -26, k: 0.75, dir: Math.sign(monster.x - g.state.x) || 1, age: -delay, life: 300 });
      if (style !== 'melee') {
        const weapon = ITEMS[g.state.equipment.weapon];
        this.shots.push({ x0: g.state.x + g.facing * 18, x1: monster.x, y0: -36, y1: -18 * monster.def.look.scale, age: 0, life: delay, style, color: weapon?.look.gem || '#fff' });
        if (hasFx()) this.effects.push({ kind: 'impact', ...(style === 'ranged' ? { name: 'arrow', k: 1 } : { name: 'arcane', k: 0.6 }), x: monster.x, y: -18 * monster.def.look.scale, dir: Math.sign(monster.x - g.state.x) || 1, age: -delay, life: 300 });
      }
    });
    e.on('monsterAttack', ({ monster }) => { monster.anim.attack = 360; monster.anim.special = null; });
    e.on('playerHit', ({ damage }) => { if (damage) { this.playerAnim.hit = 250; this.pop('spark', 4, g.state.x + g.facing * 6, -38, 260, { k: 0.8 }); } this.float(g.state.x, -80, damage ? `-${damage}` : 'blocked', damage ? '#ff5a5a' : '#9bb0c8', !!damage, damage ? 'fx_hit' : 'fx_block'); });
    e.on('kill', ({ monster, gold, drops }) => { monster.anim.dead = 700; this.pop('dust', 4, monster.x, 3, 520, { k: monster.def.look.scale, age: -250 }); this.float(monster.x, -70, `+${gold}g`, '#ffd23f', true, 'coin'); this.spawnLoot(monster.x, drops, { height: -34 * monster.def.look.scale }); });
    e.on('loot', ({ x, items, chest }) => this.spawnLoot(x, items, { chest, height: -40 }));
    e.on('regionUnlocked', ({ title, sub }) => { this.banner = { title, sub, color: '#ffe27a', glow: '#ffb03c', age: 0, life: 4800 }; });
    e.on('arenaWave', ({ wave, total, boss }) => { this.banner = { title: boss ? 'FINAL WAVE' : `WAVE ${wave} / ${total}`, sub: boss ? 'The champion enters the arena' : 'Hold the line', color: boss ? '#ff9a8a' : '#ffe9a8', glow: boss ? '#ff3d2f' : '#ffb03c', age: 0, life: 2300 }; });
    e.on('arenaWon', () => { this.banner = { title: 'ARENA CLEARED', sub: 'Open the chest, then take the portal', color: '#ffe27a', glow: '#ffb03c', age: 0, life: 4200 }; });
    e.on('gathered', ({ node, id }) => { this.float(node.x, -90, `+1 ${ITEMS[id].name}`, '#d8ffb0'); this.spawnLoot(node.x, [{ id, qty: 1 }], { height: node.def.look.kind === 'tree' ? -70 : -36 }); });
    e.on('depleted', ({ node }) => this.float(node.x, -60, 'depleted', '#bbb'));
    e.on('eat', ({ id }) => { this.float(g.state.x, -90, `+${ITEMS[id].heal} hp`, '#7dff9a', true, 'fx_heart'); if (ITEMS[id].mana) this.float(g.state.x + 6, -74, `+${ITEMS[id].mana} mp`, '#6fc4ff', false, 'fx_mana'); });
    e.on('dodge', () => this.float(g.state.x, -92, 'DODGE!', '#7fdcff', true));
    e.on('levelup', () => { this.levelFx = 1600; });
    e.on('workhit', ({ kind }) => {
      const node = g.gather?.node;
      if (!node) return;
      const side = Math.sign(g.state.x - node.x) || -1;
      const [name, dx, y] = { chop: ['chips', 12, -34], mine: ['sparks', 14, -14], fish: ['splash', 0, 2], forage: ['leaves', 4, -6] }[kind] || [];
      if (name) this.pop(name, 2, node.x + dx * side, y, 300);
    });
    e.on('rare', () => { this.rareFx = 2500; });
    e.on('special', ({ monster, kind, dodged }) => {
      monster.anim.attack = 420;
      monster.anim.special = kind;
      const webbed = kind === 'web' && monster.def.look.kind !== 'goblin';
      if (webbed && !dodged) { this.webbed = monster.def.specials.web.name === 'Net Throw' ? 1 : 2; this.webAt = this.t + 260; }      // net, or cocoon, once it lands
      if (kind === 'web' && !webbed && !dodged) this.webbed = 0;
      if (kind === 'slam') this.pop('dust', 4, monster.x - 30, 4, 600, { k: 1.6 });
      if (kind === 'web' && monster.def.look.kind === 'goblin') this.quake = 250;
      else if (kind === 'web') this.shots.push({ net: monster.def.specials.web.name === 'Net Throw', x0: monster.x - 40, x1: dodged ? g.state.x - 90 : g.state.x, y0: -50, y1: -30, age: 0, life: 260, style: 'web' });
      if (kind === 'slam') this.quake = 350;
      if (kind === 'slam' && hasFx()) this.effects.push({ kind: 'impact', name: 'crack', x: (monster.x + g.state.x) / 2, y: 4, k: 1.2, age: 0, life: 700 });
    });
  }

  update(dt) {
    this.t += dt;
    const a = this.playerAnim;
    a.attack = Math.max(0, a.attack - dt); a.cast = Math.max(0, (a.cast || 0) - dt); a.hit = Math.max(0, a.hit - dt);
    for (const m of this.game.monsters) for (const k of ['attack', 'hit', 'dead']) if (m.anim[k] > 0) m.anim[k] = Math.max(0, m.anim[k] - dt);
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < (f.huge ? 1500 : 1100));
    for (const fx of this.effects) fx.age += dt;
    this.effects = this.effects.filter((fx) => fx.age < fx.life);
    for (const s of this.shots) s.age += dt;
    this.shots = this.shots.filter((s) => s.age < s.life);
    if (this.unlockFx && (this.unlockFx.age += dt) > 2600) this.unlockFx = null;
    if (this.banner && (this.banner.age += dt) > this.banner.life) this.banner = null;
    this.updateLoot(dt);
    for (const k of ['levelFx', 'rareFx', 'quake', 'arriveFx', 'repFx']) this[k] = Math.max(0, (this[k] || 0) - dt);
    // Portrait: pulled back while moving, fighting or skilling, easing in after a few idle seconds.
    const g0 = this.game, busy = g0.moving || g0.target || g0.gather || g0.casting || g0.goal || g0.hunting || g0.monsters.some((m) => m.alive && m.engaged);
    this.idle = busy ? 0 : (this.idle || 0) + dt;
    if (this.baseScale && this.portrait) {
      const goal = this.idle > 3000 ? 0.97 : 0.8;
      this.zoom = (this.zoom ?? 0.84) + (goal - (this.zoom ?? 0.84)) * Math.min(1, dt / (goal > (this.zoom ?? 0.84) ? 700 : 250));
      this.scale = this.baseScale * this.zoom;
    }
    const viewW = this.w / this.scale, area = this.game.area;
    const want = area.width <= viewW ? (area.width - viewW) / 2 : Math.max(0, Math.min(area.width - viewW, this.game.state.x - viewW / 2));
    // Locked to the hero (no lag, no drifting after a stop), and rounded to whole device pixels so scenery never shimmers.
    this.camX = Math.round(want * this.ratio * this.scale) / (this.ratio * this.scale);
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
    for (const exit of area.exits) at(exit.x, () => {
      const left = (exit.dir || (exit.x < 100 ? 'left' : 'right')) === 'left', sealed = exit.requires && !state.quests[exit.requires]?.done;
      drawExit(c, 0, `${sealed ? '🔒 ' : ''}${left ? '← ' : ''}${exit.label}${left ? '' : ' →'}`, t, left, exit.confirm || sealed);
    });
    const ponds = [];      // neighbouring fishing spots share one lake
    for (const n of g.nodes) if (n.def.look.kind === 'water') { const p = ponds.find((q) => n.x - q.x1 < 160); if (p) p.x1 = n.x; else ponds.push({ x0: n.x, x1: n.x }); }
    for (const p of ponds) if (p.x1 - cam > -400 && p.x0 - cam < viewW + 400) { c.save(); c.translate(0 - cam, 0); drawLake(c, p.x0, p.x1, t); c.restore(); }
    for (const node of g.nodes) at(node.x, () => {
      const busy = g.gather?.node === node;
      drawNode(c, node, t, busy);
      const tall = node.def.look.kind === 'tree' ? -150 : node.def.look.kind === 'water' ? -30 : -50;
      label(node.def.name, tall, node.depleted ? '#aaa' : '#eaffd0', 10);
      if (busy) {
        c.fillStyle = '#1c1420'; c.fillRect(-26, tall + 6, 52, 7);
        c.fillStyle = '#9dff6a'; c.fillRect(-25, tall + 7, 50 * Math.min(1, g.gather.elapsed / g.gather.total), 5);
      }
    });
    for (const o of g.objects) at(o.x, () => {
      if (o.id === 'board') { drawBoard(c, boardOf(state, area.region).slots, t); label('Quest Board', -101, '#ffe9a8'); }
      else if (o.id === 'arenaportal') { drawArenaPortal(c, t); label('Portal out', -128, '#bdf6ff'); }
      else if (o.id === 'arenachest') { drawArenaChest(c, t); label('Arena Chest', -66, '#ffe27a'); }
      else { drawStash(c, t); label('Your Stash', -52, '#ffe9a8'); }
    });
    if (g.run?.step === 'won' && state.arena?.opened) at(area.width / 2 - (state.arena.dir || 1) * 20, () => drawArenaChest(c, t, true));      // looted, left standing open
    // Waystones and their names sit in front of trees, rocks and objects; only people are drawn over them.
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
    ambientFront(c, area, cam, viewW, top, t);      // birds, bats and other small life: over the scenery, behind people
    for (const spot of area.npcs) at(spot.x, () => {
      const npc = NPCS[spot.id];
      oval(c, '#0004', 0, 1, 14, 4, null);
      drawNpc(c, npc.look, t, spot.x);
      label(npc.name, -81, '#ffe9a8'); label(npc.title, -71, '#d8d0e8', 9);
    });
    for (const m of g.monsters) if (m.alive || m.anim.dead > 0) at(m.x, () => {
      const s = m.def.look.scale;
      oval(c, '#0005', 0, 1, 24 * s, 4 * s, null);
      if (g.target === m) { c.lineWidth = 2; c.strokeStyle = '#ffd23f'; c.beginPath(); c.ellipse(0, 1, 28 * s, 6 * s, 0, 0, Math.PI * 2); c.stroke(); }
      const tg = m.telegraph, rear = tg ? 1 - tg.left / tg.total : 0;
      c.save();
      c.scale(state.x < m.x ? -1 : 1, 1);
      const moving = m.alive && Math.abs(m.x - (m.anim.x ?? m.x)) > 0.01;
      m.anim.x = m.x;
      drawMonster(c, m.def.look, { moving, special: tg?.kind || (m.anim.attack ? m.anim.special : null), t: t + m.home * 7, attack: m.anim.attack ? 1 - m.anim.attack / 420 : null, hit: m.anim.hit, rear, dead: m.alive ? 0 : 1 - m.anim.dead / 700 });
      c.restore();
      if (!m.alive) return;
      if (m.stun > 0) this.stamp(c, 'fx_stun', Math.sin(t / 160) * 3, -40 * s - 2, 24 * Math.max(1, s));
      if (m.dots.length) for (let i = 0; i < 4; i++) { const q = (t / 700 + i / 4) % 1; c.globalAlpha = 1 - q; oval(c, m.dots[0].color, Math.sin(i * 2.6) * 14 * s, -10 - q * 30 * s, 2.5, 3.5, null); c.globalAlpha = 1; }
      if (m.dots.length) {   // one small badge per kind of damage over time
        const kinds = [...new Set(m.dots.map((d) => (d.color === '#9dff6a' ? 'fx_poison' : d.color === '#ff8a2a' ? 'fx_burn' : 'fx_bleed')))];
        kinds.forEach((k, i) => this.stamp(c, k, 16 * s + 4, -26 * s - i * 13, 13));
      }
      const y = Math.min(-40 * s - 8, -(m.def.look.h || 0) - (m.def.look.kind === 'goblin' ? 14 : 8));
      if (tg) { label(tg.dodged ? 'Dodging!' : `⚠ ${m.def.specials[tg.kind].name}`, y - 26, tg.dodged ? '#7fdcff' : '#ff5a5a', 15); }
      if (!m.def.boss) {
        const th = threat(powerLevel(state).total, m.def.gs);
        label(m.def.name, y - 18, '#fff', 10);
        label(`${th.skull ? '☠ ' : ''}lvl ${m.def.level}`, y - 8.5, th.color, 10);
        c.fillStyle = '#1c1420'; c.fillRect(-25, y - 5, 50, 10);
        c.fillStyle = '#e5484d'; c.fillRect(-24, y - 4, 48 * (m.hp / m.def.hp), 8);
        label(`${Math.ceil(m.hp)}/${m.def.hp}`, y + 3, '#fff', 8);
      }
    });
    for (const m of g.monsters) if (m.def.boss && !m.alive && Number.isFinite(m.def.respawn)) at(m.x, () => {      // where the boss will return
      const sec = Math.ceil(m.respawnIn / 1000), p = 1 - m.respawnIn / m.def.respawn;
      c.globalAlpha = 0.5 + Math.sin(t / 300) * 0.15; oval(c, '#0000', 0, 0, 60, 10, '#b14bff'); c.globalAlpha = 1;
      oval(c, '#1c1420e0', 0, -52, 19, 19); c.strokeStyle = '#b14bff'; c.lineWidth = 3; c.beginPath(); c.arc(0, -52, 15, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); c.stroke();
      line(c, '#fff', 2, [[0, -52], [0, -61]]); line(c, '#fff', 2, [[0, -52], [6, -48]]); shape(c, '#ffffff', [[-3, -75], [3, -75], [2, -72], [-2, -72]]);
      label(`${m.def.name} returns in ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, -82, '#e2c4ff', 11);
    });
    for (const sm of g.summons) at(sm.x, () => { c.globalAlpha = Math.min(1, sm.left / 1500); c.scale(sm.facing, 1); drawSummon(c, sm, t + sm.x); c.globalAlpha = 1; });
    at(state.x, () => {
      oval(c, '#0005', 0, 1, 15, 4, null);
      c.scale(g.facing, 1);
      if (g.dead) { c.rotate(-Math.PI / 2); c.translate(0, -8); }
      if (this.playerAnim.hit) c.translate(-4, 0);
      if (this.game.monsters.some((m) => m.telegraph?.dodged)) c.translate(-14, -18);
      this.drawPortal(c);
      const pa = this.playerAnim, work = g.moving ? null : this.workKind();
      this.workBeat(work, t);
      if (!this.cocooned()) drawHero(c, state.equipment, { t, facing: g.facing, moving: g.moving, attack: pa.attack ? 1 - pa.attack / 360 : null, casting: pa.cast ? pa.castColor : null,
        gather: g.moving ? null : work, cutouts: state.settings.cutouts, lich: g.buffs.some((b) => b.lich) });
      if (g.ward) { c.globalAlpha = 0.45 + Math.sin(t / 200) * 0.1; oval(c, '#0000', 0, -30, 24, 36, g.ward.color); glow(c, g.ward.color, 0, -30, 34); c.globalAlpha = 1; }
      g.buffs.forEach((b, i) => { if (!b.lich) { c.globalAlpha = 0.6; oval(c, '#0000', 0, 1, 18 + i * 6 + Math.sin(t / 200) * 2, 4 + i, b.color); c.globalAlpha = 1; } });
      if (this.repFx) { const p = 1 - this.repFx / 1400; c.globalAlpha = 1 - p; glow(c, '#ffd86a', 0, -35, 46 + p * 30);
        for (let i = 0; i < 8; i++) { const a = i * 0.785 + p * 2; this.star(c, Math.cos(a) * (14 + p * 46), -35 + Math.sin(a) * (14 + p * 40), 5 * (1 - p) + 1.5); } c.globalAlpha = 1; }
    });
    at(state.x, () => {
      if (g.stunned > 0 && this.webbed && hasFx()) {
        if (this.t >= this.webAt) fxFrame(c, 'web', this.webbed, 0, this.webbed === 2 ? 3 : -34, { alpha: this.webbed === 2 ? 1 : 0.92 });
        label('Webbed!', -86, '#e8dcff');
      } else if (g.stunned > 0) { for (let i = 0; i < 6; i++) line(c, '#f4f0ff', 1.5, [[-16, -60 + i * 10], [16, -52 + i * 10]]); label('Webbed!', -86, '#e8dcff'); }
      if (g.poison) { label('Poisoned', -74, '#b6ff6a', 10); this.stamp(c, 'fx_poison', -32, -77, 14); }
      if (g.stunned > 0) this.stamp(c, this.webbed ? 'fx_webbed' : 'fx_stun', -32, -90, 16);
      if (this.levelFx && hasFx()) fxPlay(c, 'levelup', 4, (1600 - this.levelFx) / 900, 0, -38);
      if (this.levelFx) { c.globalAlpha = this.levelFx / 1600; glow(c, '#ffe25a', 0, -35, 70); c.globalAlpha = 1; }
      if (this.rareFx) for (let i = 0; i < 14; i++) { const a = i * 0.449 + t / 500, r = 30 + ((t / 9 + i * 23) % 50); oval(c, '#ff9af5', Math.cos(a) * r, -40 + Math.sin(a) * r, 2.5, 2.5, null); }
    });
    this.drawLoot(c, cam, viewW);
    for (const s of this.shots) at(s.x0 + (s.x1 - s.x0) * (s.age / s.life), () => {
      const p = s.age / s.life, y = s.y0 + (s.y1 - s.y0) * p, dir = Math.sign(s.x1 - s.x0);
      if (s.style === 'ranged' && fxFrame(c, 'arrow', 1, 0, y, { dir })) return;
      if (s.style === 'magic' && fxFrame(c, 'arcane', 2, 0, y, { dir, k: 0.6 })) return;
      if (s.style === 'ranged') { line(c, '#e8d6a8', 2, [[-14 * dir, y], [6 * dir, y]]); shape(c, '#dfe6ee', [[12 * dir, y], [4 * dir, y - 4], [4 * dir, y + 4]]); }
      else if (s.style === 'magic') { glow(c, s.color, 0, y, 18); oval(c, s.color, 0, y, 6, 6, null); oval(c, '#fff', 0, y, 2.5, 2.5, null); line(c, s.color, 3, [[-22 * dir, y + Math.sin(t / 30) * 4], [-8 * dir, y]]); }
      else if (fxFrame(c, 'web', s.net ? 1 : 0, 0, y, { k: s.net ? 0.3 + p * 0.5 : 1, rot: p * 4 * dir })) return;
      else { for (let a = 0; a < 6; a++) line(c, '#f4f0ff', 1.5, [[0, y], [Math.cos(a) * 16, y + Math.sin(a) * 16]]); }
    });
    for (const fx of this.effects) drawEffect(c, fx, cam, state.x, t);
    const dmgScale = state.settings.dmgSize || 1.35;
    for (const f of this.floats) if (f.age >= 0) at(f.x, () => {
      const life = f.huge ? 1500 : 1100, p = f.age / life;
      if (!f.dmg) {
        const size = f.big ? 15 : 11, y = f.y - f.age / 28;
        c.globalAlpha = Math.min(1, (life - f.age) / 300); label(f.text, y, f.color, size);
        if (f.icon) {   // sits just left of the words; the coin spins
          const name = f.icon === 'coin' ? `coin_spin${Math.floor(f.age / 90) % 6}` : f.icon;
          c.font = `800 ${size}px system-ui, sans-serif`;
          this.stamp(c, name, -c.measureText(f.text).width / 2 - size * 0.75 - 2, y - size * 0.35, size * 1.4);
        }
        c.globalAlpha = 1; return;
      }
      // Pop: tiny, overshoot to full size, settle, then drift up and fade.
      const grow = f.age < 90 ? 0.35 + (f.age / 90) * 0.9 : f.age < 220 ? 1.25 - ((f.age - 90) / 130) * 0.25 : 1;
      const size = (f.miss ? 11 : f.huge ? 21 : 14) * dmgScale * grow;
      c.globalAlpha = Math.min(1, (1 - p) * 3.2);
      c.save(); c.translate(0, f.y - Math.min(f.age, 600) / (f.huge ? 20 : 26) - (f.huge ? Math.sin(Math.min(1, f.age / 200) * Math.PI) * 6 : 0));
      if (f.huge) { glow(c, f.color, 0, -size * 0.35, size * 1.6); this.stamp(c, 'fx_crit', 0, -size * 0.35, size * 2.6); c.rotate(Math.sin(f.age / 40) * Math.max(0, 1 - f.age / 260) * 0.12); }
      if (f.miss) this.stamp(c, 'fx_block', -size * 1.9, -size * 0.35, size * 1.5);
      c.font = `900 ${size}px system-ui, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round';
      c.lineWidth = Math.max(3, size * 0.28); c.strokeStyle = '#120b18'; c.strokeText(f.text, 0, 0);
      c.fillStyle = f.huge ? '#fff2a8' : f.color; c.fillText(f.text, 0, 0);
      if (f.huge) { c.lineWidth = 1.2; c.strokeStyle = f.color; c.strokeText(f.text, 0, 0); }
      c.restore(); c.globalAlpha = 1;
    });
    for (const s of this.symbols()) if (s.x - cam > -40 && s.x - cam < viewW + 40) this.drawSymbol(c, s, t);
    this.drawUnlock();
  }

  // ---- Loot that drops where something died or was gathered: bounces to either side, rests, then flies into the bag one by one.
  spawnLoot(x, items, { chest = false, height = -34 } = {}) {
    let k = 0;
    for (const { id, qty } of items || []) {
      const dir = k % 2 ? 1 : -1, reach = chest ? 28 + Math.random() * 120 : 22 + Math.random() * 42;
      this.loot.push({ id, qty, x0: x, tx: x + dir * reach * (1 + Math.floor(k / 2) * 0.12), h0: height, hop: chest ? 95 + Math.random() * 40 : 44 + Math.random() * 16,
        age: -k * (chest ? 110 : 70), flyAt: (chest ? 1500 : 950) + k * (chest ? 190 : 200), rank: RARITY[ITEMS[id].rarity].rank, color: RARITY[ITEMS[id].rarity].color, seed: Math.random() * 6 });
      k++;
    }
    if (this.loot.length > 90) this.loot.splice(0, this.loot.length - 90);
  }
  updateLoot(dt) {
    for (const l of this.loot) l.age += dt;
    this.loot = this.loot.filter((l) => l.age < l.flyAt + 480);
  }
  lootPos(l) {
    const FALL = 680;
    if (l.age < FALL) {
      const p = Math.max(0, l.age) / FALL, e = 1 - (1 - p) ** 2;
      const arc = p < 0.62 ? Math.sin((p / 0.62) * Math.PI) * l.hop : Math.sin(((p - 0.62) / 0.38) * Math.PI) * l.hop * 0.3;
      const y0 = l.h0 * (1 - Math.min(1, p * 2.2));            // starts at the body, drops to the ground
      return { x: l.x0 + (l.tx - l.x0) * e, y: -10 + y0 - arc, rest: false };
    }
    return { x: l.tx, y: -10 - Math.abs(Math.sin(this.t / 420 + l.seed)) * 2.5, rest: true };
  }
  drawLoot(c, cam, viewW) {
    const g = this.game;
    this.images ||= {};
    for (const l of this.loot) {
      if (l.age < 0) continue;
      let { x, y } = this.lootPos(l), a = 1, size = 22;
      const flying = l.age >= l.flyAt;
      if (flying) {                       // fly to the player's chest, quickest at the end
        const p = Math.min(1, (l.age - l.flyAt) / 450), e = p * p * (3 - 2 * p), tx = g.state.x, ty = -38;
        x += (tx - x) * e; y += (ty - y) * e - Math.sin(p * Math.PI) * 26;
        size = 22 * (1 - 0.55 * e); a = p > 0.85 ? (1 - p) / 0.15 : 1;
      }
      const sx = x - cam;
      if (sx < -60 || sx > viewW + 60) continue;
      c.save(); c.translate(sx, 0);
      if (l.rank >= 2 && !flying) {        // loot beam for rare and better
        const f = Math.min(1, l.age / 400), h = 150 * f, w = 5 + l.rank * 1.2;
        c.save(); c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.75;
        if (hasFx()) { c.globalCompositeOperation = 'source-over'; lootBeam(c, l.color, l.age, this.t, l.seed, 0.42 + l.rank * 0.05); }
        else {
          const grad = c.createLinearGradient(0, -8, 0, -8 - h);
          grad.addColorStop(0, `${l.color}cc`); grad.addColorStop(0.5, `${l.color}55`); grad.addColorStop(1, `${l.color}00`);
          c.fillStyle = grad; c.fillRect(-w / 2, -8 - h, w, h);
          c.fillStyle = `${l.color}33`; c.fillRect(-w * 1.5, -8 - h * 0.7, w * 3, h * 0.7);
        }
        c.restore();
        c.save(); c.globalCompositeOperation = 'lighter'; glow(c, l.color, 0, -6, 17 + Math.sin(this.t / 160 + l.seed) * 3); c.restore();
        for (let i = 0; i < 3 + l.rank; i++) { const q = ((this.t / 900) + i / (3 + l.rank) + l.seed) % 1; c.globalAlpha = (1 - q) * 0.9; oval(c, '#fff', Math.sin(l.seed * 9 + i * 2.1) * w * 1.1, -10 - q * 70 * f, 1.4, 1.4, null); c.globalAlpha = 1; }
      } else if (l.rank >= 2 && flying) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, l.color, 0, y + 4, 16); c.restore(); }
      c.globalAlpha = a;
      oval(c, '#0004', 0, -2, 8, 2.5, null);
      const img = (this.images[l.id] ||= Object.assign(new Image(), { src: iconURL(l.id) }));
      if (img.complete && img.naturalWidth) { c.shadowColor = l.rank >= 2 ? l.color : '#000a'; c.shadowBlur = l.rank >= 2 ? 10 : 3; c.drawImage(img, -size / 2, y - size / 2 - 2, size, size); c.shadowBlur = 0; }
      if (l.qty > 1 && !flying) { c.font = 'bold 9px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 2.5; c.strokeStyle = '#1c1420'; c.strokeText(`×${l.qty}`, 0, y + 15); c.fillStyle = '#fff'; c.fillText(`×${l.qty}`, 0, y + 15); }
      c.restore();
    }
  }

  star(c, x, y, r) {
    shape(c, '#ffe27a', Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * 0.45 : r; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }), '#6b4a10', 1);
  }
  // Which work animation to play, and the tool in hand.
  // One 'workhit' per visible strike, reach or tug of the work animation, so sounds follow what you see.
  // [cycle ms, moment of impact within the cycle] must match workPose in sprites.js.
  workBeat(work, t) {
    if (!work) { this.beatKind = null; return; }
    const [period, at] = { chop: [720, 0], mine: [900, 0], forage: [1100, 0.5], fish: [2600, 0.86], cook: [1800, 0] }[work.kind];
    const n = Math.floor((t - at * period) / period);
    if (this.beatKind === work.kind && n !== this.beatN) this.game.events.emit('workhit', { kind: work.kind });
    this.beatKind = work.kind; this.beatN = n;
  }
  workKind() {
    const g = this.game, node = g.gather?.node;
    if (!node) return null;
    const d = node.def;
    const kind = d.cook ? 'cook' : { woodcutting: 'chop', mining: 'mine', fishing: 'fish', herbalism: 'forage' }[d.skill];
    return { kind, look: d.tool ? bestTool(g.state, d.tool)?.icon : null };
  }

  // Big "Waypoint unlocked" banner that floats up the screen. Drawn in screen pixels.
  drawUnlock() {
    const fx = this.banner;
    if (!fx) return;
    const c = this.ctx, p = fx.age / fx.life, size = Math.min(30, this.w / (fx.title.length > 16 ? 17 : 14));
    const y = this.h * (0.66 - 0.44 * (1 - (1 - p) ** 2));
    const pop = fx.age < 260 ? 0.5 + (fx.age / 260) * 0.65 : Math.max(1, 1.15 - (fx.age - 260) / 900);
    c.save();
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.translate(this.w / 2, y); c.scale(pop, pop);
    c.globalAlpha = Math.min(1, (fx.life - fx.age) / 600);
    c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#10202eee';
    c.shadowColor = fx.glow; c.shadowBlur = 18;
    c.font = `900 ${size}px Georgia, serif`; c.lineWidth = 6;
    c.strokeText(fx.title, 0, 0); c.fillStyle = fx.color; c.fillText(fx.title, 0, 0);
    c.font = `bold ${size * 0.55}px Georgia, serif`; c.lineWidth = 4;
    c.strokeText(fx.sub, 0, size); c.fillStyle = '#ffffff'; c.fillText(fx.sub, 0, size);
    c.restore();
  }

  // The only places a tap does something other than walk. Drawing and tapping share this list.
  symbols() {
    const g = this.game, out = [];
    const add = (x, y, kind, goal, extra) => out.push({ x, y, kind, goal, ...extra });
    for (const e of g.area.exits) { const left = (e.dir || (e.x < 100 ? 'left' : 'right')) === 'left'; add(e.x + (left ? 26 : -26), -122, left ? 'left' : 'right', { type: 'exit', ref: e, x: e.x }); }
    // Quest arrows live on the area signs once those are on screen (the side arrow handles them until then).
    const shown = {}, viewW = this.w / this.scale;
    if (!g.area.arena && !g.dead) for (const r of questRoutes(g.state, g.area.id)) {
      if (r.exit.x < this.camX - 40 || r.exit.x > this.camX + viewW + 40) continue;
      shown[r.dir] = true;
      add(r.exit.x + (r.dir === 'left' ? 26 : -26), -158, '!', { type: 'exit', ref: r.exit, x: r.exit.x });
    }
    this.signShown = shown;
    const need = g.area.arena ? { items: new Set(), kills: new Set() } : questNeeds(g.state);   // no quest marks inside an arena
    for (const n of g.nodes) {
      if (n.depleted > 0 || g.gather?.node === n) continue;
      const k = n.def.look.kind, y = k === 'tree' ? -160 : k === 'water' ? -52 : -76;
      add(n.x, y, 'skill', { type: 'node', ref: n, x: n.x }, { skill: n.def.skill });
      if (need.items.has(n.def.item)) add(n.x, y - 30, '!', { type: 'node', ref: n, x: n.x });
    }
    for (const s of g.area.npcs) add(s.x, -110, this.questMark?.(s.id) || 'chat', { type: 'npc', ref: s.id, x: s.x });
    for (const o of g.objects) add(o.x, o.id === 'board' ? -128 : o.id === 'arenaportal' ? -150 : -76, o.id === 'board' ? (boardOf(g.state, g.area.region).slots.some((q) => q && !q.taken) ? '!' : 'board') : o.id === 'arenaportal' ? 'right' : 'chest', { type: 'object', ref: o.id, x: o.x });
    // While auto hunting, the fight buttons over the kind you are already fighting get out of the way.
    const hunted = g.state.settings.autoHunt ? (g.target?.type || g.hunting || null) : null;
    for (const m of g.monsters) {
      if (!m.alive || g.target === m) continue;
      const y = m.def.boss ? -150 : -40 * m.def.look.scale - 40, wanted = need.kills.has(m.type) || need.kills.has(m.def.counts) || (need.items.size && m.def.drops.some((d) => need.items.has(d.item)));
      if (hunted !== m.type) add(m.x, y, 'fight', { type: 'monster', ref: m, x: m.x });
      if (wanted) add(m.x, (hunted === m.type ? y : y - 30), '!', { type: 'monster', ref: m, x: m.x });
    }
    return out;
  }
  // The painted badge for a marker; false until its picture has loaded.
  drawMarker(c, s) {
    const npc = s.kind === 'chat' ? NPCS[s.goal?.ref] : null;
    const name = s.kind === 'skill' ? MARK_SKILL[s.skill] : npc?.shop ? 'shop' : npc?.craft ? 'craft' : MARK_KIND[s.kind] || s.kind;
    this.marks ||= {};
    const img = (this.marks[name] ||= Object.assign(new Image(), { src: artURL(`mark_${name}`) }));
    if (!img.complete || !img.naturalWidth) return false;
    if (s.kind === '!' || s.kind === '?') glow(c, '#ffd23f', 0, 0, 27);
    c.drawImage(img, -18, -18, 36, 36 * img.naturalHeight / img.naturalWidth);
    return true;
  }
  drawSymbol(c, s, t) {
    const y = s.y + Math.sin(t / 260 + s.x) * 2.5;
    c.save(); c.translate(s.x - this.camX, y);
    if (this.drawMarker(c, s)) { c.restore(); return; }
    const quest = s.kind === '!' || s.kind === '?';
    const ring = quest || s.kind === 'chest' || s.kind === 'board' ? '#ffd23f' : s.kind === 'fight' ? '#ff6b6b' : s.kind === 'skill' ? '#9dff8a' : '#dfe8ff';
    if (quest) glow(c, '#ffd23f', 0, 0, 26);
    shape(c, null, [[-5, 11], [0, 19], [5, 11]], null); shape(c, '#17121fdd', [[-5, 11], [0, 19], [5, 11]], ring, 1.5);
    oval(c, '#17121fdd', 0, 0, 14, 14, ring);
    if (quest) { c.font = '900 21px Georgia, serif'; c.textAlign = 'center'; c.fillStyle = s.kind === '?' ? '#7dff9a' : '#ffd23f'; c.fillText(s.kind, 0, 7.5); }
    else if (s.kind === 'chat') { shape(c, '#eef2ff', [[-8, -6], [8, -6], [8, 3], [0, 3], [-5, 8], [-4, 3], [-8, 3]], null); for (const x of [-4, 0, 4]) oval(c, '#3a3450', x, -1.5, 1.2, 1.2, null); }
    else if (s.kind === 'chest') { shape(c, '#c98a4b', [[-9, -2], [9, -2], [9, 7], [-9, 7]]); shape(c, '#e6a95c', [[-9, -2], [-7, -8], [7, -8], [9, -2]]); oval(c, '#ffe9a8', 0, 0, 2, 2.5); }
    else if (s.kind === 'board') { shape(c, '#c98a4b', [[-9, -8], [9, -8], [9, 7], [-9, 7]]); shape(c, '#f4ecd0', [[-5, -5], [5, -5], [5, 4], [-5, 4]]); }
    else if (s.kind === 'fight') for (const d of [-1, 1]) { line(c, '#e6ecf2', 2.6, [[d * 7, 7], [d * -7, -7]]); line(c, '#c9a24b', 2.6, [[d * 7, 2], [d * 2, 7]]); }
    else if (s.kind === 'skill') { this.images ||= {}; const img = (this.images[s.skill] ||= Object.assign(new Image(), { src: skillIcon(s.skill) })); if (img.complete) c.drawImage(img, -11, -11, 22, 22); }
    else { const d = s.kind === 'left' ? -1 : 1; line(c, '#ffe9a8', 3.5, [[-7 * d, 0], [6 * d, 0]]); line(c, '#ffe9a8', 3.5, [[1 * d, -6], [7 * d, 0], [1 * d, 6]]); }
    c.restore();
  }

  // Screen tap -> what the player meant. Anything that is not a symbol is just walking.
  pick(sx, sy) {
    const g = this.game, x = sx / this.scale + this.camX, y = (sy - this.groundY) / this.scale;
    const reach = Math.max(19, 24 / this.scale);
    const hit = this.symbols().map((s) => ({ s, d: Math.hypot(x - s.x, y - (s.y + 3)) })).filter((h) => h.d <= reach).sort((a, b) => a.d - b.d)[0];
    return hit ? hit.s.goal : { type: 'move', x: Math.max(30, Math.min(g.area.width - 30, x)) };
  }
}

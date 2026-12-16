// The running world: current area, movement and what the player is doing. Renderer and UI read this.
import { CONFIG } from '../data/config.js';
import { AREAS, WAYPOINTS } from '../data/areas.js';
import { NODES } from '../data/nodes.js';
import { ITEMS } from '../data/items.js';
import { Events } from './events.js';
import { spawnMonster, engage, updateCombat, reachOf, dodge } from '../systems/combat.js';
import { spawnNode, startGather, updateNodes } from '../systems/gathering.js';
import { maxHp } from '../systems/progression.js';
import { remove } from '../systems/inventory.js';
import { notify } from '../systems/quests.js';

export class Game {
  constructor(state, rng = Math.random) {
    this.state = state;
    this.rng = rng;
    this.facing = 1;
    this.events = new Events();
    this.events.on('action', ({ type }) => notify(this, 'event', type));
    this.events.on('death', () => { this.respawnTimer = 2500; });
    this.enter(state.area, state.x);
    state.hp = Math.max(1, Math.min(state.hp, maxHp(state)));
  }

  enter(areaId, x) {
    this.area = AREAS[areaId] || AREAS.greyhaven;
    this.state.area = this.area.id;
    if (!this.state.unlocked.includes(this.area.id)) this.state.unlocked.push(this.area.id);
    this.state.x = Math.max(30, Math.min(x, this.area.width - 30));
    this.monsters = this.area.monsters.map((m) => spawnMonster(m.id, m.x));
    this.nodes = this.area.nodes.map((n) => spawnNode(NODES[n.id], n.x));
    this.target = this.gather = this.goal = this.poison = this.hunting = null;
    this.casting = null;
    this.stunned = 0;
    this.events.emit('area', { area: this.area });
  }

  // goal: { type: 'move' | 'monster' | 'node' | 'npc' | 'exit', x, ref }
  command(goal) {
    if (this.dead) return;
    this.casting = null;
    this.gather = this.target = this.goal = this.hunting = null;
    if (goal.type === 'monster') engage(this, goal.ref);
    else this.goal = goal;
  }

  dodge() { return dodge(this); }

  // Town portal: a short cast that moving cancels.
  portal() {
    if (this.dead || this.area.safe || this.casting) return false;
    this.gather = this.target = this.goal = this.hunting = null;
    this.casting = { left: 1400, total: 1400 };
    this.events.emit('portal', {});
    return true;
  }

  // Waypoint travel works from town, and only to stones you have unlocked.
  teleport(id) {
    const w = WAYPOINTS.find((p) => p.id === id);
    if (this.dead || !w || !this.area.safe || !this.state.waypoints.includes(id)) return false;
    this.enter(w.area, w.x);
    this.events.emit('arrive', {});
    return true;
  }

  discover() {
    for (const w of this.area.waypoints) {
      if (this.state.waypoints.includes(w.id) || Math.abs(w.x - this.state.x) > 90) continue;
      this.state.waypoints.push(w.id);
      this.events.emit('waypoint', { waypoint: w });
    }
  }

  eat(id) {
    const { state } = this;
    id ||= state.inventory.filter((s) => s && ITEMS[s.id].heal).map((s) => s.id).sort((a, b) => ITEMS[a].heal - ITEMS[b].heal)[0];
    const say = (text) => { this.events.emit('message', { text }); return false; };
    if (this.dead) return false;
    if (!id || !ITEMS[id].heal) return say('You have no food.');
    if (state.hp >= maxHp(state)) return say('You are already at full health.');
    if (this.eatCooldown > 0 || !remove(state, id, 1)) return false;
    this.eatCooldown = 1200;
    state.hp = Math.min(maxHp(state), state.hp + ITEMS[id].heal);
    this.events.emit('eat', { id });
    return true;
  }

  walk(toX, stopAt, dt) {
    const gap = toX - this.state.x;
    if (Math.abs(gap) <= stopAt) return true;
    this.facing = Math.sign(gap);
    if (this.stunned > 0) return false;
    this.state.x += this.facing * Math.min(Math.abs(gap) - stopAt, (CONFIG.playerSpeed * dt) / 1000);
    this.moving = true;
    return Math.abs(toX - this.state.x) <= stopAt + 0.5;
  }

  update(dt) {
    this.moving = false;
    this.eatCooldown = Math.max(0, (this.eatCooldown || 0) - dt);
    if (this.dead) {
      this.casting = null;
      if ((this.respawnTimer -= dt) <= 0) {
        this.dead = false;
        this.state.hp = maxHp(this.state);
        this.enter('greyhaven', 200);
      }
      return;
    }
    if (this.casting) {
      this.target = this.hunting = null;
      if ((this.casting.left -= dt) <= 0) {
        this.enter('greyhaven', AREAS.greyhaven.waypoints[0].x);
        this.events.emit('arrive', {});
        return;
      }
    }
    this.discover();
    const g = this.goal;
    if (g) {
      const stop = g.type === 'move' || g.type === 'exit' ? 2 : 44;
      if (this.walk(g.x, stop, dt)) {
        this.goal = null;
        if (g.type === 'move' || g.type === 'exit') this.events.emit('action', { type: 'move' });
        if (g.type === 'exit') this.enter(g.ref.to, g.ref.spawnX);
        else if (g.type === 'npc') this.events.emit('talk', { npc: g.ref });
        else if (g.type === 'node') { this.facing = Math.sign(g.x - this.state.x) || 1; startGather(this, g.ref); }
      }
    } else if (this.target) {
      this.walk(this.target.x, reachOf(this.state, this.target), dt);
      this.facing = Math.sign(this.target.x - this.state.x) || this.facing;
    }

    updateNodes(this, dt);
    const fought = this.target;
    updateCombat(this, dt);

    // Idle progression: keep hunting the same kind of monster, but never restart the boss.
    if (fought && !fought.alive && !fought.def.boss && this.state.settings.autoHunt) this.hunting = fought.type;
    if (this.hunting && !this.target && !this.goal && !this.gather && !this.dead) {
      const near = (m) => Math.abs(m.x - this.state.x);
      const next = this.monsters.filter((m) => m.alive && m.type === this.hunting && near(m) < 700).sort((a, b) => near(a) - near(b))[0];
      if (next) { this.hunting = null; engage(this, next); }
    }
  }
}

// The running world: current area, movement and what the player is doing. Renderer and UI read this.
import { CONFIG } from '../data/config.js';
import { AREAS, WAYPOINTS, homeTown } from '../data/areas.js';
import { NODES } from '../data/nodes.js';
import { ITEMS } from '../data/items.js';
import { Events } from './events.js';
import { spawnMonster, engage, updateCombat, reachOf, dodge } from '../systems/combat.js';
import { spawnNode, startGather, updateNodes } from '../systems/gathering.js';
import { maxHp } from '../systems/progression.js';
import { remove } from '../systems/inventory.js';
import { notify } from '../systems/quests.js';
import { updateAbilities, cast, maxMana } from '../systems/abilities.js';
import { refreshAllBoards } from '../systems/board.js';
import { beginArena, updateArena, arenaObjects, useArenaObject } from '../systems/arena.js';
import { count } from '../systems/inventory.js';

const STAND = { tree: 40, rock: 40, water: 54 };   // how far from the resource the hero stands while working
export class Game {
  constructor(state, rng = Math.random) {
    this.state = state;
    this.rng = rng;
    this.facing = 1;
    this.cooldowns = {}; this.gcd = 0; this.buffs = []; this.summons = []; this.ward = null; this.queued = null;
    this.events = new Events();
    this.events.on('action', ({ type }) => notify(this, 'event', type));
    this.events.on('death', () => { this.respawnTimer = 2500; });
    this.enter(state.area, state.x);
    state.hp = Math.max(1, Math.min(state.hp, maxHp(state)));
    state.mana = Math.min(state.mana, maxMana(state));
    refreshAllBoards(state, rng);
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
    this.summons = []; this.queued = null;
    this.run = null;
    if (this.area.arena) beginArena(this);
    this.events.emit('area', { area: this.area });
  }

  // Everything you can tap in this area: its fixed objects plus whatever the arena has produced.
  get objects() { return this.run ? [...this.area.objects, ...arenaObjects(this)] : this.area.objects; }

  // goal: { type: 'move' | 'monster' | 'node' | 'npc' | 'object' | 'exit', x, ref }
  command(goal) {
    if (this.dead) return;
    this.casting = null;
    this.gather = this.target = this.goal = this.hunting = this.queued = null;
    if (goal.type === 'monster') engage(this, goal.ref);
    else this.goal = goal;
  }

  dodge() { return dodge(this); }
  cast(id) { return cast(this, id); }

  // Town portal: a short cast that moving cancels.
  portal() {
    if (this.area.noEscape && !this.dead) { this.events.emit('message', { text: 'There is no portal out of the arena. Win, or fall.' }); return false; }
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
    id ||= this.chosenFood();
    const say = (text) => { this.events.emit('message', { text }); return false; };
    if (this.dead) return false;
    if (!id || !ITEMS[id].heal) return say('You have no food.');
    if (state.hp >= maxHp(state) && state.mana >= maxMana(state) - 1) return say('You are already full.');
    if (this.eatCooldown > 0 || !remove(state, id, 1)) return false;
    this.eatCooldown = 1200;
    state.hp = Math.min(maxHp(state), state.hp + ITEMS[id].heal);
    state.mana = Math.min(maxMana(state), state.mana + (ITEMS[id].mana || 0));
    this.events.emit('eat', { id });
    return true;
  }

  // The food picked on the eat button, or the weakest one carried if that has run out.
  // Foods the eat button can use: the ones in your food slots, or whatever food the bag holds if those have run out.
  foodChoices() {
    const { state } = this;
    const slotted = state.foods.filter(Boolean).map((f) => f.id);
    return slotted.length ? slotted : [...new Set(state.inventory.filter((s) => s && ITEMS[s.id].heal).map((s) => s.id))];
  }
  chosenFood() {
    const have = this.foodChoices();
    const pick = this.state.settings.food;
    return have.includes(pick) ? pick : have.sort((a, b) => ITEMS[a].heal - ITEMS[b].heal)[0];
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
    if ((this.state.board.nextAt || this.state.boardB.nextAt) && refreshAllBoards(this.state, this.rng)) this.events.emit('boardRefill', {});
    this.eatCooldown = Math.max(0, (this.eatCooldown || 0) - dt);
    if (this.dead) {
      this.casting = null;
      if ((this.respawnTimer -= dt) <= 0) {
        this.dead = false;
        this.state.hp = maxHp(this.state);
        this.state.arena = null; // a fallen arena run is over
        const home = homeTown(this.area);
        this.enter(home.area, home.area === 'greyhaven' ? 200 : home.x);
      }
      return;
    }
    if (this.casting) {
      this.target = this.hunting = null;
      if ((this.casting.left -= dt) <= 0) {
        const home = homeTown(this.area);
        this.enter(home.area, home.x);
        this.events.emit('arrive', {});
        return;
      }
    }
    this.discover();
    const g = this.goal;
    if (g) {
      // trees, rocks and fishing spots: walk to the working distance on whichever side we are already on and face them
      if (g.type === 'node' && g.stand === undefined) {
        const off = STAND[g.ref.def.look.kind];
        g.stand = off ? g.x + (this.state.x > g.x ? off : -off) : null;
      }
      const stop = g.type === 'move' || g.type === 'exit' || g.stand != null ? 2 : 44;
      if (this.walk(g.stand ?? g.x, stop, dt)) {
        this.goal = null;
        if (g.type === 'move' || g.type === 'exit') this.events.emit('action', { type: 'move' });
        if (g.type === 'exit') {
          const ex = g.ref;
          if (ex.requires && !this.state.quests[ex.requires]?.done) this.events.emit('message', { text: 'The way is sealed. Finish The Grey Trial to open the road to Brindlewick.' });
          else if (ex.confirm && !g.confirmed) this.events.emit('confirmExit', { exit: ex });
          else this.enter(ex.to, ex.spawnX);
        } else if (g.type === 'npc') this.events.emit('talk', { npc: g.ref });
        else if (g.type === 'object') {
          this.facing = Math.sign(g.x - this.state.x) || this.facing;
          if (g.ref === 'arenaportal' || g.ref === 'arenachest') useArenaObject(this, g.ref); else this.events.emit('use', { object: g.ref });
        }
        else if (g.type === 'node') { this.facing = Math.sign(g.x - this.state.x) || (g.stand != null && g.stand > g.x ? -1 : 1); startGather(this, g.ref); }
      }
    } else if (this.target) {
      this.walk(this.target.x, reachOf(this.state, this.target), dt);
      this.facing = Math.sign(this.target.x - this.state.x) || this.facing;
    }

    updateNodes(this, dt);
    updateAbilities(this, dt);
    updateCombat(this, dt);
    updateArena(this, dt);
    if (this.hunting && !this.target && !this.goal && !this.gather && !this.dead) {
      const near = (m) => Math.abs(m.x - this.state.x);
      const next = this.monsters.filter((m) => m.alive && m.type === this.hunting && near(m) < 700).sort((a, b) => near(a) - near(b))[0];
      if (next) { this.hunting = null; engage(this, next); }
    }
  }
}

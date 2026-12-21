// Wave arenas. A run is private to one Game: its monsters, timers and chest live on that Game and in that
// player's save, and nothing is looked up globally, so a future multiplayer server can give every player their own
// instance by running one of these per player (run.instance identifies it).
import { ARENAS } from '../data/arenas.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';
import { spawnMonster, engage } from './combat.js';
import { rollDrops } from './loot.js';
import { give } from './inventory.js';
import { addRep } from './reputation.js';
import { notify } from './quests.js';

const INTRO_MS = 2600, REST_MS = 3200, SPAWN_GAP_MS = 650;
let counter = 0;

export const arenaDef = (game) => (game.area.arena ? ARENAS[game.area.arena] : null);
export const monstersLeft = (game) => game.monsters.filter((m) => m.alive).length + (game.run?.queue.length || 0);

// Called by Game.enter for an arena area. Resumes a saved run (from the start of its wave) or begins a new one.
export function beginArena(game) {
  const def = arenaDef(game), { state } = game;
  if (!state.arena || state.arena.id !== def.id) state.arena = { id: def.id, phase: 'fight', wave: 0, kills: {}, chest: null, opened: false };
  game.run = { instance: `arena-${Date.now().toString(36)}-${++counter}`, def, queue: [], timer: INTRO_MS, step: 'intro' };
  game.monsters = [];
  if (state.arena.phase === 'won') game.run.step = 'won';
  else announce(game);
}

const announce = (game) => {
  const { def } = game.run, wave = game.state.arena.wave, last = wave === def.waves.length - 1;
  game.events.emit('arenaWave', { wave: wave + 1, total: def.waves.length, boss: last, name: def.name });
};

function spawnWave(game) {
  const { run, state } = game, wave = run.def.waves[state.arena.wave];
  const queue = [];
  for (const { id, n } of wave) for (let i = 0; i < n; i++) queue.push(id);
  // Alternate sides so the fight comes from both ends, with the boss first on the right.
  queue.sort((a, b) => (MONSTERS[b].boss ? 1 : 0) - (MONSTERS[a].boss ? 1 : 0));
  run.queue = queue.map((id, i) => ({ id, side: i % 2 }));
  game.monsters = [];
  run.step = 'spawning'; run.timer = 0;
}

export function updateArena(game, dt) {
  const { run, state } = game;
  if (!run || game.dead) return;
  const width = game.area.width;
  if (run.step === 'won') return;
  if (run.step === 'intro' || run.step === 'rest') {
    if ((run.timer -= dt) <= 0) spawnWave(game);
    return;
  }
  if (run.step === 'spawning') {
    if ((run.timer -= dt) <= 0 && run.queue.length) {
      const { id, side } = run.queue.shift();
      const x = side ? width - 90 : 90, m = spawnMonster(id, x + (Math.random() * 40 - 20));
      m.respawnIn = Infinity;
      game.monsters.push(m);
      game.events.emit('arenaSpawn', { monster: m });
      run.timer = SPAWN_GAP_MS;
    }
    if (!run.queue.length) run.step = 'fighting';
  }
  if (run.step === 'fighting' || run.step === 'spawning') {
    // Idle play: always fight the nearest monster that is left.
    if (!game.target && !game.goal && !game.casting && !game.gather) {
      const next = game.monsters.filter((m) => m.alive).sort((a, b) => Math.abs(a.x - state.x) - Math.abs(b.x - state.x))[0];
      if (next) engage(game, next);
    }
    if (run.step === 'fighting' && !game.monsters.some((m) => m.alive)) {
      if (state.arena.wave >= run.def.waves.length - 1) return win(game);
      state.arena.wave++;
      run.step = 'rest'; run.timer = REST_MS;
      game.events.emit('arenaClear', { wave: state.arena.wave, total: run.def.waves.length });
      announce(game);
    }
  }
}

// Kills in the arena are only counted: the chest at the end pays out.
export function arenaKill(game, m) {
  const k = game.state.arena?.kills;
  if (k) k[m.type] = (k[m.type] || 0) + 1;
}

export function rollChest(game, def, kills) {
  const totals = {};
  for (const [type, n] of Object.entries(kills)) {
    for (let i = 0; i < n * def.chestRolls; i++) for (const d of rollDrops(MONSTERS[type].drops, game.rng)) totals[d.id] = (totals[d.id] || 0) + d.qty;
  }
  return Object.entries(totals).map(([id, qty]) => ({ id, qty }));
}

function win(game) {
  const { run, state } = game, def = run.def;
  run.step = 'won';
  state.arena.phase = 'won';
  state.arena.chest = rollChest(game, def, state.arena.kills);
  state.arena.opened = false;
  state.arena.dir = state.x < game.area.width / 2 ? 1 : -1;
  const first = !state.arenaWins[def.id];
  state.arenaWins[def.id] = (state.arenaWins[def.id] || 0) + 1;
  state.gold += def.rewardGold;
  if (first) addRep(game, def.renown, { big: true, region: def.region });
  game.target = null; game.hunting = null;
  game.events.emit('arenaWon', { def, first, gold: def.rewardGold, kills: Object.values(state.arena.kills).reduce((a, b) => a + b, 0) });
  game.events.emit('action', { type: `arena:${def.id}` });
  game.events.emit('changed', {});
}

// Things standing in the arena after the win: the way out, and the chest until it is opened.
export function arenaObjects(game) {
  if (game.run?.step !== 'won') return [];
  // The chest stands in front (nearest the side the player was on) and the portal sits behind it.
  const mid = game.area.width / 2, dir = game.state.arena.dir || 1, out = [{ id: 'arenaportal', x: mid + dir * 150 }];
  if (!game.state.arena.opened) out.push({ id: 'arenachest', x: mid - dir * 20 });
  return out;
}

export function openChest(game) {
  const { state } = game;
  if (game.run?.step !== 'won' || state.arena.opened) return false;
  const items = state.arena.chest || [];
  state.arena.opened = true;
  for (const { id, qty } of items) give(game, id, qty, 'drop');
  game.events.emit('loot', { x: game.area.width / 2 - (game.state.arena.dir || 1) * 20, items, chest: true });
  game.events.emit('arenaChest', { items });
  game.events.emit('changed', {});
  return true;
}

export function useArenaObject(game, id, confirmed = false) {
  if (id === 'arenachest') return openChest(game);
  if (id !== 'arenaportal') return false;
  if (!game.state.arena.opened && !confirmed) { game.events.emit('confirmLeave', {}); return false; }
  leaveArena(game);
  return true;
}

export function leaveArena(game) {
  const def = game.run?.def || ARENAS[game.state.arena?.id];
  game.state.arena = null; game.run = null;
  const to = def.returnTo;
  game.enter(to.area, to.x);
  game.events.emit('arrive', {});
}

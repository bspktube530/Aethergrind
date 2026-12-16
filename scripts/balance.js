// Simulates Broodmother fights so balance changes can be checked: node scripts/balance.js
import { newState } from '../www/js/core/state.js';
import { Game } from '../www/js/core/game.js';
import { xpForLevel, maxHp } from '../www/js/systems/progression.js';

export function fight({ level = 1, gear = {}, food = null, foodQty = 0, dodge = false, seed = 1 }) {
  let s = seed;
  const rng = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const state = newState();
  for (const k of ['attack', 'strength', 'defence', 'ranged', 'magic', 'hitpoints']) state.xp[k] = xpForLevel(level);
  state.hp = maxHp(state);
  state.equipment = { ...state.equipment, ...gear };
  state.inventory.fill(null);
  if (food) state.inventory[0] = { id: food, qty: foodQty };
  state.inventory[1] = { id: 'arrow', qty: 500 };
  state.inventory[2] = { id: 'spark_shard', qty: 500 };
  const game = new Game(state, rng);
  game.enter('nest', 2760);
  const boss = game.monsters.find((m) => m.def.boss);
  let result = null;
  game.events.on('kill', () => { result = true; });
  game.events.on('death', () => { result = false; });
  game.command({ type: 'monster', ref: boss });
  let t = 0;
  for (; t < 600000 && result === null; t += 50) {
    if (dodge) game.dodge();
    if (food && game.state.hp < maxHp(game.state) - 16) game.eat();
    game.update(50);
  }
  return { won: result === true, seconds: t / 1000 };
}

export const LOADOUTS = {
  'fresh character, rusty sword': { level: 1, gear: { weapon: 'rusty_sword' }, food: 'bread', foodQty: 5 },
  'level 10, iron melee, 10 silverfin': { level: 10, gear: { weapon: 'iron_sword', head: 'iron_helm', body: 'iron_body', legs: 'iron_legs', shield: 'iron_shield' }, food: 'cooked_silverfin', foodQty: 10 },
  'level 14, iron melee, 10 silverfin, dodging': { level: 14, gear: { weapon: 'iron_sword', head: 'iron_helm', body: 'iron_body', legs: 'iron_legs', shield: 'iron_shield' }, food: 'cooked_silverfin', foodQty: 10, dodge: true },
  'level 14, hunter bow + iron armour, dodging': { level: 14, gear: { weapon: 'hunter_bow', head: 'iron_helm', body: 'iron_body', legs: 'iron_legs' }, food: 'cooked_silverfin', foodQty: 10, dodge: true },
  'level 14, ember staff + iron armour, dodging': { level: 14, gear: { weapon: 'ember_staff', head: 'iron_helm', body: 'iron_body', legs: 'iron_legs' }, food: 'cooked_silverfin', foodQty: 10, dodge: true },
};

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [name, setup] of Object.entries(LOADOUTS)) {
    const runs = Array.from({ length: 200 }, (_, i) => fight({ ...setup, seed: i + 1 }));
    const wins = runs.filter((r) => r.won);
    console.log(`${name.padEnd(46)} wins ${(wins.length / 2).toFixed(0).padStart(3)}%  avg win ${(wins.reduce((n, r) => n + r.seconds, 0) / (wins.length || 1)).toFixed(0)}s`);
  }
}

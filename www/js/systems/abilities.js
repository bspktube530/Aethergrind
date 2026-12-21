// Ability points, the ability bar, mana and casting. No DOM access.
import { ABILITIES, BAR_SIZE } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { level, maxHp } from './progression.js';
import { playerStats, playerWeapon, reachOf, strike, engage, ammoFor, XP_STYLE } from './combat.js';
import { count, remove } from './inventory.js';

export const GLOBAL_CD = 700;
const gearSum = (state, key) => Object.values(state.equipment).reduce((n, id) => n + (id ? ITEMS[id][key] || 0 : 0), 0);
// Sum of one passive bonus over every passive you have learned.
export const passive = (state, key) => state.abilities.learned.reduce((n, id) => n + (ABILITIES[id]?.passive?.[key] || 0), 0);
export const maxMana = (state) => 30 + 2 * level(state, 'magic') + gearSum(state, 'mana') + passive(state, 'mana');
export const manaRegen = (state) => Math.round((1 + level(state, 'magic') * 0.06 + gearSum(state, 'regen') + passive(state, 'regen')) * 100) / 100; // per second
// Abilities cost this many times their listed mana, so keeping a fight going takes food.
const MANA_USE = 2.2;
export const costOf = (state, a) => Math.max(1, Math.ceil(a.mana * MANA_USE * (1 - Math.min(0.4, passive(state, 'cost')))));
export const cooldownOf = (state, a) => Math.round(a.cd * (1 - Math.min(0.4, passive(state, 'cdr'))));

export const earned = (state, tree) => Math.floor(tree === 'melee' ? (level(state, 'attack') + level(state, 'strength')) / 10 : level(state, tree) / 5);
export const learned = (state, id) => state.abilities.learned.includes(id);
export const spent = (state, tree) => state.abilities.learned.filter((id) => ABILITIES[id]?.tree === tree).length;
export const points = (state, tree) => Math.max(0, earned(state, tree) - spent(state, tree));
export const canLearn = (state, id) => {
  const a = ABILITIES[id];
  return !!a && !learned(state, id) && (!a.parent || learned(state, a.parent)) && points(state, a.tree) > 0;
};
export function learn(game, id) {
  const { state } = game;
  if (!canLearn(state, id)) return false;
  state.abilities.learned.push(id);
  const bar = state.abilities.bar[ABILITIES[id].tree];
  if (!ABILITIES[id].passive && bar.length < BAR_SIZE) bar.push(id);
  game.events.emit('changed', {});
  return true;
}
export function toggleBar(game, id) {
  const { state } = game;
  if (!learned(state, id) || ABILITIES[id].passive) return false;
  const bar = state.abilities.bar[ABILITIES[id].tree], at = bar.indexOf(id);
  if (at >= 0) bar.splice(at, 1);
  else if (bar.length < BAR_SIZE) bar.push(id);
  else { game.events.emit('message', { text: `Only ${BAR_SIZE} abilities fit on the bar. Remove one first.` }); return false; }
  game.events.emit('changed', {});
  return true;
}
// Free, any time.
export function respec(game, tree) {
  const { state } = game;
  state.abilities.learned = state.abilities.learned.filter((id) => ABILITIES[id].tree !== tree);
  state.abilities.bar[tree] = [];
  game.buffs = []; game.summons = []; game.ward = null;
  game.events.emit('changed', {});
}

const nearest = (game, range) => game.monsters.filter((m) => m.alive && Math.abs(m.x - game.state.x) <= range)
  .sort((a, b) => Math.abs(a.x - game.state.x) - Math.abs(b.x - game.state.x))[0];

export function cast(game, id) {
  const { state } = game, a = ABILITIES[id];
  const say = (text) => { game.events.emit('message', { text }); return false; };
  if (!a || a.passive || !learned(state, id) || game.dead || game.stunned > 0) return false;
  if (playerWeapon(state).style !== a.tree) return say(`Equip a ${a.tree === 'melee' ? 'melee weapon' : a.tree === 'ranged' ? 'bow' : 'staff'} to use ${a.name}.`);
  if (game.gcd > 0 || game.cooldowns[id] > 0) return false;
  const cost = costOf(state, a);
  if (state.mana < cost) return say('Not enough mana.');
  const offensive = !!a.hits;
  let target = null;
  if (offensive) {
    target = game.target?.alive ? game.target : nearest(game, 420);
    if (!target) return say('Nothing to attack.');
    if (ammoFor(state, a.tree) && count(state, ammoFor(state, a.tree)) < a.hits) return say('Not enough arrows.');
    if (Math.abs(target.x - state.x) > reachOf(state, target) + 2) { // walk into range, then cast
      if (game.target !== target) { game.gather = game.goal = null; engage(game, target); }
      game.queued = id;
      return true;
    }
    if (game.target !== target) engage(game, target);
    game.facing = Math.sign(target.x - state.x) || game.facing;
  }
  game.queued = null;
  state.mana -= cost;
  game.cooldowns[id] = cooldownOf(state, a);
  game.gcd = GLOBAL_CD;
  if (a.hpCost) state.hp = Math.max(1, state.hp - Math.ceil(maxHp(state) * a.hpCost));
  const foes = !offensive ? [] : a.aoe ? game.monsters.filter((m) => m.alive && Math.abs(m.x - target.x) <= a.aoe) : [target];
  game.events.emit('cast', { ability: a, target, foes: foes.map((m) => m.x) });
  if (offensive) {
    if (ammoFor(state, a.tree)) remove(state, ammoFor(state, a.tree), a.hits);
    const max = playerStats(state, game).maxHit * a.mult * (1 + passive(state, 'dmg'));
    for (const m of foes) {
      for (let h = 0; h < a.hits && m.alive; h++) {
        const big = a.execute && m.hp / m.def.hp < a.execute ? 2 : 1;
        const damage = Math.max(1, Math.round(max * big * (0.7 + game.rng() * 0.3)));
        strike(game, m, damage, XP_STYLE[a.tree], { color: a.color, delay: 150 + h * 90, leech: a.leech });
      }
      if (!m.alive) continue;
      if (a.stun) { const ms = a.stun * (1 + passive(state, 'stun')); m.stun = Math.max(m.stun || 0, m.def.boss ? ms / 2 : ms); }
      if (a.dot) m.dots.push({ damage: Math.max(1, Math.round(playerStats(state, game).maxHit * a.dot.mult * (1 + passive(state, 'dot') + passive(state, 'dmg')))), left: a.dot.ticks, timer: 800, color: a.color, style: XP_STYLE[a.tree], leech: a.leech });
    }
  }
  if (a.heal) { const n = Math.ceil(maxHp(state) * a.heal); state.hp = Math.min(maxHp(state), state.hp + n); game.events.emit('healed', { amount: n }); }
  if (a.ward) game.ward = { amount: Math.ceil(maxHp(state) * a.ward), left: a.wardMs, color: a.color };
  if (a.buff) game.buffs = [...game.buffs.filter((b) => b.id !== id), { id, name: a.name, color: a.color, left: a.buff.ms, ...a.buff }];
  if (a.summon) {
    game.summons = game.summons.filter((s) => s.id !== id);
    for (let i = 0; i < a.summon.count; i++) game.summons.push({ id, kind: a.summon.kind, mult: a.summon.mult * (1 + passive(state, 'summon')), left: a.summon.ms * (1 + passive(state, 'summon')), x: state.x - game.facing * (26 + i * 18), cooldown: 500 + i * 250, facing: game.facing, style: XP_STYLE[a.tree], swing: 0, moving: false });
  }
  game.events.emit('changed', {});
  return true;
}

export function updateAbilities(game, dt) {
  const { state } = game;
  game.gcd = Math.max(0, game.gcd - dt);
  for (const k of Object.keys(game.cooldowns)) if ((game.cooldowns[k] -= dt) <= 0) delete game.cooldowns[k];
  if (game.dead) return;
  state.mana = Math.min(maxMana(state), state.mana + (manaRegen(state) * dt) / 1000 * (game.area.safe ? 4 : 1));
  game.buffs = game.buffs.filter((b) => (b.left -= dt) > 0);
  if (game.ward && ((game.ward.left -= dt) <= 0 || game.ward.amount <= 0)) game.ward = null;
  if (game.queued) {
    const t = game.target;
    if (!t?.alive) game.queued = null;
    else if (Math.abs(t.x - state.x) <= reachOf(state, t) + 2 && !game.gcd) { const id = game.queued; game.queued = null; cast(game, id); }
  }
  // Summons chase whatever you fight, or anything that has noticed you.
  game.summons = game.summons.filter((s) => (s.left -= dt) > 0);
  game.summons.forEach((s, i) => {
    const foe = game.target?.alive ? game.target : game.monsters.filter((m) => m.alive && m.engaged)[0];
    const goal = foe ? foe.x - Math.sign(foe.x - s.x || 1) * (26 + (foe.def.boss ? 60 : 0) + i * 8) : state.x - game.facing * (30 + i * 20);
    const gap = goal - s.x;
    s.moving = Math.abs(gap) > 3;
    if (s.moving) { s.x += Math.sign(gap) * Math.min(Math.abs(gap), 0.22 * dt); s.facing = Math.sign(gap); }
    else if (foe) s.facing = Math.sign(foe.x - s.x) || s.facing;
    s.swing = Math.max(0, s.swing - dt);
    s.cooldown -= dt;
    if (foe && !s.moving && s.cooldown <= 0) {
      s.cooldown = 1400; s.swing = 300;
      strike(game, foe, Math.max(1, Math.round(playerStats(state, game).maxHit * s.mult * (0.6 + game.rng() * 0.4))), s.style, { color: '#cfe8c0', delay: 120 });
    }
  });
}

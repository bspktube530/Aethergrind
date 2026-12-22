// One combat system for melee, ranged and magic. No DOM access, so it runs in tests.
// Formulas are documented in docs/BALANCE.md.
import { CONFIG } from '../data/config.js';
import { MONSTERS } from '../data/monsters.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { weapon, defenceBonus } from './equipment.js';
import { level, addXp, maxHp } from './progression.js';
import { count, remove, give } from './inventory.js';
import { rollDrops, randInt } from './loot.js';
import { dropMultiplier, addRep } from './reputation.js';
import { boardProgress } from './board.js';
import { notify } from './quests.js';
import { arenaKill } from './arena.js';

export const RANGE = { melee: 58, ranged: 240, magic: 220 };
// Ranged weapons shoot whatever arrows are in the ammo slot, else the best stack in the bag. Magic is powered by the staff itself.
export function ammoFor(state, style) {
  if (style !== 'ranged') return null;
  if (state.ammo?.qty) return state.ammo.id;
  const best = state.inventory.filter((s) => s && ITEMS[s.id].arrowPower !== undefined).sort((a, b) => ITEMS[b.id].arrowPower - ITEMS[a.id].arrowPower)[0];
  return best ? best.id : 'arrow';
}
export const XP_STYLE = { melee: 'melee', ranged: 'ranged', magic: 'magic' };
const FISTS = { style: 'melee', accuracy: 0, power: 0, speed: 2000 };

export const playerWeapon = (state) => weapon(state) || FISTS;
export const reachOf = (state, m) => RANGE[playerWeapon(state).style] + (m.def.boss ? 60 : 0);

export function hitChance(attack, defence) {
  return attack > defence ? 1 - (defence + 2) / (2 * (attack + 1)) : attack / (2 * (defence + 1));
}
// game is optional: pass it to include temporary ability buffs.
export function playerStats(state, game) {
  const buff = (key) => (game?.buffs || []).reduce((n, b) => n + (b[key] || 0), 0);
  const w = playerWeapon(state);
  const accuracySkill = w.style === 'melee' ? 'attack' : w.style;
  const damageSkill = w.style === 'melee' ? 'strength' : w.style;
  // Gloves, amulets and armour only add accuracy/power for their own combat style.
  const bonus = (key) => Object.entries(state.equipment).reduce((n, [slot, id]) => n + (id && slot !== 'weapon' && (ITEMS[id].style === w.style || (!ITEMS[id].style && ITEMS[id].slot === 'cape')) ? ITEMS[id][key] || 0 : 0), 0);
  return {
    style: w.style, speed: w.speed * (1 - buff('haste')),
    attack: (level(state, accuracySkill) * 1.6 + 8) * (w.accuracy + bonus('accuracy') + 40),
    maxHit: Math.floor((3 + level(state, damageSkill) * 0.4 * (1 + level(state, damageSkill) / 25) + (w.power + bonus('power') + (w.style === 'ranged' ? ITEMS[ammoFor(state, 'ranged')]?.arrowPower || 0 : 0)) * 0.4) * (1 + buff('dmg'))),
    defence: (level(state, 'defence') + 8) * (defenceBonus(state) + 40),
  };
}
export const monsterDefenceRoll = (def) => (def.defence + 8) * 48;
export const monsterAttackRoll = (def) => (def.accuracy + 8) * 64;

export function spawnMonster(type, x) {
  const def = MONSTERS[type];
  return { type, def, home: x, x, hp: def.hp, alive: true, engaged: false, cooldown: 1000,
           respawnIn: 0, attacks: 0, telegraph: null, anim: {}, stun: 0, dots: [] };
}
export function resetMonster(m) {
  Object.assign(m, { hp: m.def.hp, x: m.home, engaged: false, cooldown: 1000, telegraph: null, attacks: 0, stun: 0, dots: [] });
}

export function engage(game, m) {
  if (!m.alive) return false;
  const ammo = ammoFor(game.state, playerWeapon(game.state).style);
  if (ammo && !count(game.state, ammo)) {
    game.events.emit('message', { text: 'You are out of arrows.' });
    return false;
  }
  game.target = m;
  return true;
}

function awardXp(game, table, amount) {
  for (const [skill, per] of Object.entries(table)) addXp(game, skill, amount * per);
}

// Every source of player damage goes through here, so xp and kills behave the same.
export function strike(game, m, amount, style, { color, delay = 0, leech = 0 } = {}) {
  if (!m.alive) return 0;
  const damage = Math.min(m.hp, Math.max(0, amount));
  m.hp -= damage;
  m.engaged = true;
  // A hit at (or near) the most you can deal is shown as a big one.
  const big = damage > 0 && damage >= Math.max(3, Math.floor(playerStats(game.state, game).maxHit * 0.9));
  game.events.emit('damage', { monster: m, damage, color, delay, big });
  awardXp(game, CONFIG.xpPerDamage[style], damage);
  awardXp(game, CONFIG.xpPerDamage.always, damage);
  const steal = leech + (game.buffs || []).reduce((n, b) => n + (b.leech || 0), 0);
  if (steal && damage) game.state.hp = Math.min(maxHp(game.state), game.state.hp + Math.ceil(damage * steal));
  if (m.hp <= 0) kill(game, m, style);
  return damage;
}

function playerAttack(game, m) {
  const { state, rng } = game;
  const stats = playerStats(state, game);
  const shot = ammoFor(state, stats.style);
  if (shot && !remove(state, shot, 1)) {
    game.events.emit('message', { text: 'Out of arrows!' });
    game.target = null;
    return;
  }
  // Being above a creature's level sharpens your aim, and a hit lands between 40% and 100% of your max.
  const skill = level(state, stats.style === 'melee' ? 'attack' : stats.style), edge = 1 + Math.min(0.5, Math.max(0, skill - m.def.level) * 0.02);
  const hit = rng() < hitChance(stats.attack * edge, monsterDefenceRoll(m.def));
  const damage = hit ? randInt(rng, Math.max(1, Math.round(stats.maxHit * 0.4)), stats.maxHit) : 0;
  game.events.emit('playerAttack', { monster: m, style: stats.style });
  strike(game, m, damage, stats.style, { delay: stats.style === 'melee' ? 150 : 260 });
}

export function kill(game, m, style = 'melee') {
  if (!m.alive) return; // rewards are paid exactly once
  Object.assign(m, { alive: false, engaged: false, telegraph: null, respawnIn: m.def.respawn, stun: 0, dots: [] });
  const { state, rng } = game;
  if (game.target === m) {
    game.target = null;
    // Idle play: move on to the next of the same kind, but never restart the boss.
    if (state.settings.autoHunt && !m.def.boss) game.hunting = m.type;
  }
  state.kills[m.type] = (state.kills[m.type] || 0) + 1;
  const split = Object.keys(CONFIG.xpPerDamage[style]);
  for (const skill of split) addXp(game, skill, m.def.xp / split.length);
  const gold = randInt(rng, m.def.gold[0], m.def.gold[1]);
  state.gold += gold;
  // In an arena nothing drops on the spot: kills are counted and the chest at the end pays out.
  const arena = !!game.area.arena;
  const drops = arena ? [] : rollDrops(m.def.drops, rng, dropMultiplier(state));
  for (const d of drops) give(game, d.id, d.qty, 'drop');
  if (m.def.boss) game.poison = null;
  if (arena) arenaKill(game, m);
  game.events.emit('kill', { monster: m, gold, drops });
  // Arena kills still count toward quests and board papers (as the matching wild creature), so repeat runs are never wasted.
  if (arena) { if (m.def.counts) { notify(game, 'kill', m.def.counts); boardProgress(game, 'kill', m.def.counts); } return; }
  notify(game, 'kill', m.type);
  boardProgress(game, 'kill', m.type);
  addRep(game, m.def.boss ? 40 : 1 + Math.floor(m.def.level / 4));
}

export function damagePlayer(game, amount, cause) {
  if (game.dead) return;
  const tough = game.state.abilities.learned.reduce((n, id) => n + (ABILITIES[id]?.passive?.dr || 0), 0);
  const guard = Math.min(0.75, tough + (game.buffs || []).reduce((n, b) => n + (b.guard || 0), 0));
  if (guard && amount) amount = Math.max(1, Math.round(amount * (1 - guard)));
  if (game.ward && amount) { const soak = Math.min(game.ward.amount, amount); game.ward.amount -= soak; amount -= soak; }
  game.state.hp = Math.max(0, game.state.hp - amount);
  game.events.emit('playerHit', { damage: amount, cause });
  if (game.state.hp > 0) return;
  game.dead = true;
  game.target = null; game.gather = null; game.goal = null; game.stunned = 0; game.poison = null;
  game.buffs = []; game.summons = []; game.ward = null; game.queued = null;
  for (const m of game.monsters) if (m.alive) resetMonster(m);
  game.events.emit('death', { cause });
}

function monsterAttack(game, m) {
  const sp = m.def.specials;
  m.attacks++;
  if (sp) {
    const low = m.hp / m.def.hp < sp.slam.belowHp;
    const special = low && m.attacks % sp.slam.every === 0 ? 'slam' : m.attacks % sp.web.every === 0 ? 'web' : null;
    if (special) {
      m.telegraph = { kind: special, left: sp[special].telegraph, total: sp[special].telegraph, dodged: false };
      game.events.emit('telegraph', { monster: m, name: sp[special].name });
      return;
    }
  }
  const hit = game.rng() < hitChance(monsterAttackRoll(m.def), playerStats(game.state, game).defence);
  const damage = hit ? randInt(game.rng, 1, m.def.maxHit) : 0;
  const venom = hit && !!sp && m.attacks % sp.venom.every === 0;
  if (venom) game.poison = { ...sp.venom, left: sp.venom.ticks, timer: sp.venom.tickMs };
  game.events.emit('monsterAttack', { monster: m, venom });
  damagePlayer(game, damage, venom ? sp.venom.name : m.def.name);
}

export function dodge(game) {
  const m = game.monsters.find((e) => e.telegraph && !e.telegraph.dodged);
  if (!m || game.stunned > 0 || game.dead) return false;
  m.telegraph.dodged = true;
  game.events.emit('dodge', {});
  return true;
}

export function updateCombat(game, dt) {
  const { state } = game;
  if (game.dead) return;
  game.stunned = Math.max(0, (game.stunned || 0) - dt);
  game.attackCooldown = Math.max(0, (game.attackCooldown || 0) - dt);

  if (game.poison) {
    const p = game.poison;
    if ((p.timer -= dt) <= 0) {
      p.timer += p.tickMs;
      if (--p.left <= 0) game.poison = null;
      damagePlayer(game, p.damage, p.name);
      if (game.dead) return;
    }
  }

  // The player strikes first: a monster that dies this frame cannot hit back.
  const t = game.target;
  if (t?.alive && !game.stunned && !game.attackCooldown && Math.abs(t.x - state.x) <= reachOf(state, t) + 2) {
    game.attackCooldown = playerStats(state, game).speed;
    playerAttack(game, t);
  }

  for (const m of game.monsters) {
    if (game.dead) return;
    if (!m.alive) {
      if ((m.respawnIn -= dt) <= 0) { m.alive = true; resetMonster(m); game.events.emit('respawn', { monster: m }); }
      continue;
    }
    for (const d of m.dots) {
      if ((d.timer -= dt) > 0 || !m.alive) continue;
      d.timer += 800; d.left--;
      strike(game, m, d.damage, d.style, { color: d.color, leech: d.leech });
    }
    m.dots = m.dots.filter((d) => d.left > 0);
    if (!m.alive) continue;
    if (m.stun > 0) { m.stun -= dt; continue; }
    if (m.def.aggroRange && !m.engaged && Math.abs(m.x - state.x) < m.def.aggroRange) {
      m.engaged = true;
      if (!game.target && !game.goal) engage(game, m);
    }
    if (!m.engaged) continue;
    const gap = state.x - m.x;
    if (Math.abs(gap) > m.def.leash) { resetMonster(m); if (game.target === m) game.target = null; continue; }
    if (m.telegraph) {
      if ((m.telegraph.left -= dt) <= 0) {
        const { kind, dodged } = m.telegraph, sp = m.def.specials[kind];
        m.telegraph = null;
        game.events.emit('special', { monster: m, kind, dodged });
        if (!dodged) {
          if (sp.stun) game.stunned = sp.stun;
          damagePlayer(game, sp.damage, sp.name);
        }
      }
      continue;
    }
    const reach = m.def.boss ? 112 : 30 + 22 * m.def.look.scale;
    if (Math.abs(gap) > reach) m.x += Math.sign(gap) * Math.min(Math.abs(gap) - reach, (m.def.boss ? 0.05 : 0.09) * dt);
    else if ((m.cooldown -= dt) <= 0) { m.cooldown = m.def.speed; monsterAttack(game, m); }
  }

  if (!game.monsters.some((m) => m.engaged) && state.hp < maxHp(state)) {
    game.regen = (game.regen || 0) + dt;
    if (game.regen >= CONFIG.regenEveryMs) { game.regen = 0; state.hp = Math.min(maxHp(state), state.hp + (game.area.safe ? 8 : 2)); }
  }
}

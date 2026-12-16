import { CONFIG } from '../data/config.js';

// Old-school style curve: level 2 = 83 xp, level 10 = 1154 xp.
const TABLE = [0, 0];
for (let level = 1, points = 0; level < CONFIG.maxLevel; level++) {
  points += Math.floor(level + 300 * 2 ** (level / 7));
  TABLE.push(Math.floor(points / 4));
}
export const xpForLevel = (level) => TABLE[Math.min(level, CONFIG.maxLevel)];
export function levelFor(xp) {
  let level = 1;
  while (level < CONFIG.maxLevel && xp >= TABLE[level + 1]) level++;
  return level;
}
export const level = (state, skill) => levelFor(state.xp[skill] || 0);
export const maxHp = (state) => 27 + 3 * level(state, 'hitpoints');
export function combatLevel(state) {
  const style = Math.max((level(state, 'attack') + level(state, 'strength')) / 2, level(state, 'ranged'), level(state, 'magic'));
  return Math.floor((style * 2 + level(state, 'defence') + level(state, 'hitpoints')) / 4) + 1;
}
export function addXp(game, skill, amount) {
  amount = Math.round(amount);
  if (amount <= 0) return;
  const before = level(game.state, skill);
  game.state.xp[skill] += amount;
  game.events.emit('xp', { skill, amount });
  const after = level(game.state, skill);
  if (after > before) {
    if (skill === 'hitpoints') game.state.hp += 3 * (after - before);
    game.events.emit('levelup', { skill, level: after });
  }
}

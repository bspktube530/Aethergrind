import { SKILLS } from '../data/skills.js';
import { level, addXp } from './progression.js';
import { count, remove, give } from './inventory.js';
import { notify } from './quests.js';

export function craftBlocker(state, recipe) {
  if (level(state, recipe.skill) < recipe.level) return `Needs ${SKILLS[recipe.skill].name} ${recipe.level}`;
  if (Object.entries(recipe.mats).some(([id, n]) => count(state, id) < n)) return 'Missing materials';
  if (state.gold < recipe.gold) return 'Not enough gold';
  return null;
}

export function craft(game, recipe) {
  const why = craftBlocker(game.state, recipe);
  if (why) { game.events.emit('message', { text: why }); return false; }
  for (const [id, n] of Object.entries(recipe.mats)) remove(game.state, id, n);
  game.state.gold -= recipe.gold;
  give(game, recipe.out, recipe.qty);
  addXp(game, recipe.skill, recipe.xp);
  game.events.emit('crafted', { recipe });
  notify(game, 'event', 'craft');
  return true;
}

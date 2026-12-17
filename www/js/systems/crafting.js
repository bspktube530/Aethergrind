import { SKILLS } from '../data/skills.js';
import { level, addXp } from './progression.js';
import { give, record, spaceFor } from './inventory.js';
import { owned, spend, toStash } from './stash.js';
import { addRep } from './reputation.js';
import { notify } from './quests.js';

export function craftBlocker(state, recipe) {
  if (level(state, recipe.skill) < recipe.level) return `Needs ${SKILLS[recipe.skill].name} ${recipe.level}`;
  if (Object.entries(recipe.mats).some(([id, n]) => owned(state, id) < n)) return 'Missing materials';
  if (state.gold < recipe.gold) return 'Not enough gold';
  return null;
}

export function craft(game, recipe) {
  const why = craftBlocker(game.state, recipe);
  if (why) { game.events.emit('message', { text: why }); return false; }
  for (const [id, n] of Object.entries(recipe.mats)) spend(game.state, id, n);
  game.state.gold -= recipe.gold;
  const stashed = !!game.state.settings.craftToStash || spaceFor(game.state, recipe.out) < recipe.qty;
  if (stashed) { toStash(game.state, recipe.out, recipe.qty); record(game, recipe.out, recipe.qty); }
  else give(game, recipe.out, recipe.qty);
  addXp(game, recipe.skill, recipe.xp);
  addRep(game, 1 + Math.floor(recipe.level / 3), { region: 'greyhaven' });
  game.events.emit('crafted', { recipe, stashed });
  notify(game, 'event', 'craft');
  return true;
}

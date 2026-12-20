import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { level } from './progression.js';
import { add, count } from './inventory.js';

export const weapon = (state) => (state.equipment.weapon ? ITEMS[state.equipment.weapon] : null);
export const defenceBonus = (state) => Object.values(state.equipment).reduce((n, id) => n + (id ? ITEMS[id].def || 0 : 0), 0);

// Bows need both hands, staves take only an orb or a book, swords take anything.
// Rings go to the first free ring slot (the first one is swapped when both are full).
export const slotFor = (state, item) => (item.slot === 'ring' ? (!state.equipment.ring1 ? 'ring1' : !state.equipment.ring2 ? 'ring2' : 'ring1') : item.slot);
export const pairs = (main, off) => main.style === 'melee' || (main.style === 'magic' && off.style === 'magic');

export function equip(game, slotIndex) {
  const { state } = game;
  const item = state.inventory[slotIndex] && ITEMS[state.inventory[slotIndex].id];
  if (!item?.slot) return false;
  const fail = (text) => { game.events.emit('message', { text }); return false; };
  for (const [skill, need] of Object.entries(item.req || {})) {
    if (level(state, skill) < need) return fail(`Needs ${SKILLS[skill].name} level ${need}.`);
  }
  const target = slotFor(state, item), off = [];
  if (state.equipment[target]) off.push(target);
  const held = state.equipment.shield && ITEMS[state.equipment.shield];
  if (item.slot === 'weapon' && held && !pairs(item, held)) off.push('shield');
  if (item.slot === 'shield' && weapon(state) && !pairs(weapon(state), item)) off.push('weapon');
  const free = state.inventory.filter((s) => !s).length + 1; // includes the slot being vacated
  if (off.length > free) return fail('Not enough bag space to swap.');
  state.inventory[slotIndex] = null;
  for (const slot of off) { add(state, state.equipment[slot], 1); state.equipment[slot] = null; }
  state.equipment[target] = item.id;
  game.events.emit('action', { type: 'equip' });
  return true;
}

export function unequip(game, slot) {
  const id = game.state.equipment[slot];
  if (!id) return false;
  if (add(game.state, id, 1)) { game.events.emit('message', { text: 'Your bag is full.' }); return false; }
  game.state.equipment[slot] = null;
  game.events.emit('changed', {});
  return true;
}

// Food slots hold a favourite food; the food itself stays in the bag and is eaten from there.
export function assignFood(game, id) {
  const { state } = game;
  if (!ITEMS[id]?.heal) return false;
  if (state.foods.includes(id)) { game.events.emit('message', { text: `${ITEMS[id].name} is already in a food slot.` }); return false; }
  let i = state.foods.indexOf(null);
  if (i < 0) i = state.foods.findIndex((f) => !count(state, f));
  if (i < 0) i = 0;
  state.foods[i] = id;
  game.events.emit('changed', {});
  return true;
}
export function clearFood(game, i) { game.state.foods[i] = null; game.events.emit('changed', {}); }
// Ammunition goes to the stash (it would walk straight back into the slot if it went to the bag).
export function stashAmmo(game) {
  const { state } = game;
  if (!state.ammo) return false;
  state.stash[state.ammo.id] = (state.stash[state.ammo.id] || 0) + state.ammo.qty;
  state.ammo = null;
  game.events.emit('changed', {});
  return true;
}

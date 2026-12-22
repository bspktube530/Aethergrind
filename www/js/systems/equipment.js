import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { level } from './progression.js';
import { add, count, remove } from './inventory.js';
import { CONFIG } from '../data/config.js';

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

// Food slots hold stacks of their own: equipping moves the food out of the bag, and new food of the same kind joins the stack.
export function assignFood(game, id) {
  const { state } = game;
  if (!ITEMS[id]?.heal) return false;
  if (state.foods.some((f) => f?.id === id)) { game.events.emit('message', { text: `${ITEMS[id].name} is already in a food slot.` }); return false; }
  const i = state.foods.indexOf(null);
  if (i < 0) { game.events.emit('message', { text: 'All food slots are full. Remove one first.' }); return false; }
  const have = state.inventory.reduce((n, s) => n + (s?.id === id ? s.qty : 0), 0);
  if (!have) return false;
  for (let k = 0; k < state.inventory.length; k++) if (state.inventory[k]?.id === id) state.inventory[k] = null;
  state.foods[i] = { id, qty: have };
  game.events.emit('changed', {});
  return true;
}
export function clearFood(game, i) {
  const { state } = game, f = state.foods[i];
  if (!f) return;
  state.foods[i] = null;
  const left = add(state, f.id, f.qty, true);
  if (left) { state.stash[f.id] = (state.stash[f.id] || 0) + left; game.events.emit('message', { text: 'Bag full: the rest went to your stash.' }); }
  game.events.emit('changed', {});
}
// Ammunition goes to the stash (it would walk straight back into the slot if it went to the bag).
export function stashAmmo(game) {
  const { state } = game;
  if (!state.ammo) return false;
  state.stash[state.ammo.id] = (state.stash[state.ammo.id] || 0) + state.ammo.qty;
  state.ammo = null;
  game.events.emit('changed', {});
  return true;
}

// Put a different kind of arrow in the ammo slot; the old ones go back to the bag (or the stash if the bag is full).
export function pickAmmo(game, id) {
  const { state } = game;
  if (state.ammo?.id === id || ITEMS[id]?.arrowPower === undefined) return false;
  const have = state.inventory.reduce((n, s) => n + (s?.id === id ? s.qty : 0), 0);
  if (!have) return false;
  const old = state.ammo;
  state.ammo = null;
  const take = Math.min(have, CONFIG.bigStackLimit);
  remove(state, id, take);
  state.ammo = { id, qty: take };
  if (old) { const left = add(state, old.id, old.qty); if (left) state.stash[old.id] = (state.stash[old.id] || 0) + left; }
  game.events.emit('changed', {});
  return true;
}

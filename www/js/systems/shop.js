import { ITEMS } from '../data/items.js';
import { SHOPS } from '../data/npcs.js';
import { spaceFor, add, remove, count, stowTool } from './inventory.js';
import { buyPrice, sellPrice } from './reputation.js';

export function buy(game, shopId, id, qty = 1) {
  const { state } = game;
  const fail = (text) => { game.events.emit('message', { text }); return false; };
  if (!SHOPS[shopId]?.includes(id) || !Number.isInteger(qty) || qty < 1) return fail('That is not for sale.');
  const cost = buyPrice(state, id) * qty;
  if (state.gold < cost) return fail('Not enough gold.');
  const item = ITEMS[id], worn = item.type === 'tool' && state.equipment[item.tool];
  const toSlot = item.type === 'tool' && qty === 1 && (!worn || ITEMS[worn].power < item.power);
  if (!toSlot && spaceFor(state, id) < qty) return fail('Not enough bag space.');
  state.gold -= cost;
  if (!toSlot || !stowTool(state, id)) add(state, id, qty);
  game.events.emit('trade', { text: `Bought ${qty} × ${ITEMS[id].name} for ${cost}g` });
  return true;
}

export const sellable = (id) => !ITEMS[id].noSell && ITEMS[id].type !== 'quest' && ITEMS[id].sell > 0;

// Only bag items can be sold, so equipped gear is always safe.
export function sell(game, id, qty = 1) {
  const { state } = game;
  if (!sellable(id) || !Number.isInteger(qty) || qty < 1 || count(state, id) < qty) return false;
  remove(state, id, qty);
  const gold = sellPrice(state, id) * qty;
  state.gold += gold;
  game.events.emit('trade', { text: `Sold ${qty} × ${ITEMS[id].name} for ${gold}g` });
  return true;
}

// Several bag slots at once. Returns the gold earned.
export function sellSlots(game, indexes) {
  const { state } = game;
  let gold = 0, n = 0;
  for (const i of new Set(indexes)) {
    const s = state.inventory[i];
    if (!s || !sellable(s.id)) continue;
    gold += sellPrice(state, s.id) * s.qty; n += s.qty;
    state.inventory[i] = null;
  }
  if (!n) return 0;
  state.gold += gold;
  game.events.emit('trade', { text: `Sold ${n} items for ${gold}g` });
  return gold;
}

// Selling straight from the stash. qty omitted = the whole stack.
export function sellStash(game, id, qty) {
  const { state } = game, have = state.stash[id] || 0, n = qty ?? have;
  if (!sellable(id) || !Number.isInteger(n) || n < 1 || n > have) return false;
  state.stash[id] -= n;
  if (!state.stash[id]) delete state.stash[id];
  const gold = sellPrice(state, id) * n;
  state.gold += gold;
  game.events.emit('trade', { text: `Sold ${n} × ${ITEMS[id].name} for ${gold}g` });
  return true;
}
// Whole stacks of several stash items. Returns the gold earned.
export function sellStashMany(game, ids) {
  let gold = 0, n = 0;
  for (const id of new Set(ids)) {
    const have = game.state.stash[id] || 0;
    if (!have || !sellable(id)) continue;
    gold += sellPrice(game.state, id) * have; n += have;
    delete game.state.stash[id];
  }
  if (!n) return 0;
  game.state.gold += gold;
  game.events.emit('trade', { text: `Sold ${n} items for ${gold}g` });
  return gold;
}

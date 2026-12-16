import { ITEMS } from '../data/items.js';
import { SHOPS } from '../data/npcs.js';
import { spaceFor, add, remove, count } from './inventory.js';

export function buy(game, shopId, id, qty = 1) {
  const { state } = game;
  const fail = (text) => { game.events.emit('message', { text }); return false; };
  if (!SHOPS[shopId]?.includes(id) || !Number.isInteger(qty) || qty < 1) return fail('That is not for sale.');
  const cost = ITEMS[id].value * qty;
  if (state.gold < cost) return fail('Not enough gold.');
  if (spaceFor(state, id) < qty) return fail('Not enough bag space.');
  state.gold -= cost;
  add(state, id, qty);
  game.events.emit('trade', { text: `Bought ${qty} × ${ITEMS[id].name} for ${cost}g` });
  return true;
}

export const sellable = (id) => !ITEMS[id].noSell && ITEMS[id].type !== 'quest' && ITEMS[id].sell > 0;

// Only bag items can be sold, so equipped gear is always safe.
export function sell(game, id, qty = 1) {
  const { state } = game;
  if (!sellable(id) || !Number.isInteger(qty) || qty < 1 || count(state, id) < qty) return false;
  remove(state, id, qty);
  const gold = ITEMS[id].sell * qty;
  state.gold += gold;
  game.events.emit('trade', { text: `Sold ${qty} × ${ITEMS[id].name} for ${gold}g` });
  return true;
}

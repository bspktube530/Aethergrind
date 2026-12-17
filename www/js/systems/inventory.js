import { CONFIG } from '../data/config.js';
import { ITEMS } from '../data/items.js';

export function stackLimit(id) {
  const t = ITEMS[id].type;
  if (t === 'ammo') return CONFIG.bigStackLimit;
  return t === 'resource' || t === 'food' ? CONFIG.stackLimit : 1;
}
export const count = (state, id) => state.inventory.reduce((n, s) => n + (s && s.id === id ? s.qty : 0), 0);
export const spaceFor = (state, id) => {
  const limit = stackLimit(id);
  return state.inventory.reduce((n, s) => n + (!s ? limit : s.id === id ? limit - s.qty : 0), 0);
};

// Returns how many did NOT fit.
export function add(state, id, qty = 1) {
  const limit = stackLimit(id);
  for (const s of state.inventory) {
    if (qty && s && s.id === id && s.qty < limit) { const n = Math.min(qty, limit - s.qty); s.qty += n; qty -= n; }
  }
  for (let i = 0; i < state.inventory.length && qty; i++) {
    if (!state.inventory[i]) { const n = Math.min(qty, limit); state.inventory[i] = { id, qty: n }; qty -= n; }
  }
  return qty;
}

// All or nothing.
export function remove(state, id, qty = 1) {
  if (qty <= 0 || count(state, id) < qty) return false;
  for (let i = state.inventory.length - 1; i >= 0 && qty; i--) {
    const s = state.inventory[i];
    if (!s || s.id !== id) continue;
    const n = Math.min(qty, s.qty);
    s.qty -= n; qty -= n;
    if (!s.qty) state.inventory[i] = null;
  }
  return true;
}

// Never destroys anything: overflow waits in the reward chest.
export function give(game, id, qty = 1) {
  const left = add(game.state, id, qty);
  if (left) {
    const p = game.state.pending.find((e) => e.id === id);
    if (p) p.qty += left; else game.state.pending.push({ id, qty: left });
    game.events.emit('message', { text: `Bag full: ${ITEMS[id].name} is waiting in your reward chest.` });
  }
  if (ITEMS[id].log) game.state.collection[id] = (game.state.collection[id] || 0) + qty;
  if (ITEMS[id].rare) game.events.emit('rare', { id });
}

export function claimPending(game) {
  const waiting = game.state.pending.splice(0);
  for (const { id, qty } of waiting) {
    const left = add(game.state, id, qty);
    if (left) game.state.pending.push({ id, qty: left });
  }
  if (game.state.pending.length) game.events.emit('message', { text: 'Make room in your bag to collect the rest.' });
}

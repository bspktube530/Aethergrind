// The Greyhaven stash: one stack per item, no limit, equipment included.
import { ITEMS } from '../data/items.js';
import { add, spaceFor, count, remove } from './inventory.js';

export const stashCount = (state, id) => state.stash[id] || 0;
export const owned = (state, id) => count(state, id) + stashCount(state, id);
export function toStash(state, id, qty) { if (qty > 0) state.stash[id] = stashCount(state, id) + qty; }

// Bag slot -> stash. qty defaults to the whole stack in that slot.
export function deposit(state, index, qty) {
  const s = state.inventory[index];
  if (!s) return 0;
  const n = Math.min(s.qty, qty ?? s.qty);
  toStash(state, s.id, n);
  s.qty -= n;
  if (!s.qty) state.inventory[index] = null;
  return n;
}
// Every copy of one item in the bag.
export function depositItem(state, id) {
  const n = count(state, id);
  if (n) { remove(state, id, n); toStash(state, id, n); }
  return n;
}
// mode: 'all' | 'materials' | 'stack' (only things the stash already holds)
export function depositMany(state, mode) {
  let moved = 0;
  state.inventory.forEach((s, i) => {
    if (!s) return;
    if (mode === 'materials' && ITEMS[s.id].type !== 'resource') return;
    if (mode === 'stack' && !stashCount(state, s.id)) return;
    moved += deposit(state, i);
  });
  return moved;
}
export function withdraw(state, id, qty) {
  const n = Math.min(stashCount(state, id), qty ?? Infinity, spaceFor(state, id));
  if (n <= 0) return 0;
  add(state, id, n);
  state.stash[id] -= n;
  if (!state.stash[id]) delete state.stash[id];
  return n;
}
// Takes from the bag first, then the stash. All or nothing.
export function spend(state, id, qty) {
  if (owned(state, id) < qty) return false;
  const bag = Math.min(qty, count(state, id));
  if (bag) remove(state, id, bag);
  const rest = qty - bag;
  if (rest) { state.stash[id] -= rest; if (!state.stash[id]) delete state.stash[id]; }
  return true;
}

import { CONFIG } from '../data/config.js';
import { ITEMS } from '../data/items.js';
import { RARITY } from '../data/rarity.js';
import { boardProgress } from './board.js';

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

// Tools live in their own slots. The best one of each kind is kept there automatically.
export function stowTool(state, id) {
  const item = ITEMS[id];
  if (item.type !== 'tool') return false;
  const current = state.equipment[item.tool];
  if (current && ITEMS[current].power >= item.power) return false;
  state.equipment[item.tool] = id;
  if (current && add(state, current, 1)) state.stash[current] = (state.stash[current] || 0) + 1;
  return true;
}

// Rare-or-better monster and gathering drops get the big pop-up; crafted or rewarded items only from epic up.
export function record(game, id, qty, source = 'other') {
  if (ITEMS[id].log) game.state.collection[id] = (game.state.collection[id] || 0) + qty;
  if (ITEMS[id].rare || RARITY[ITEMS[id].rarity].rank >= (source === 'drop' ? 2 : 3)) game.events.emit('rare', { id, source });
}

// Never destroys anything: overflow waits in the reward chest.
export function give(game, id, qty = 1, source = 'other') {
  const tooled = qty === 1 && stowTool(game.state, id);
  const left = tooled ? 0 : add(game.state, id, qty);
  if (left) {
    const p = game.state.pending.find((e) => e.id === id);
    if (p) p.qty += left; else game.state.pending.push({ id, qty: left });
    game.events.emit('message', { text: `Bag full: ${ITEMS[id].name} is waiting in your reward chest.` });
  }
  record(game, id, qty, source);
  boardProgress(game, 'collect', id, qty);
}

// Merge stacks, then order by kind, rarity and name.
const KINDS = ['weapon', 'armor', 'tool', 'ammo', 'food', 'resource', 'quest'];
export function sortInventory(state) {
  const totals = new Map();
  for (const s of state.inventory) if (s) totals.set(s.id, (totals.get(s.id) || 0) + s.qty);
  const ids = [...totals.keys()].sort((a, b) => {
    const x = ITEMS[a], y = ITEMS[b];
    return KINDS.indexOf(x.type) - KINDS.indexOf(y.type) || RARITY[y.rarity].rank - RARITY[x.rarity].rank || x.name.localeCompare(y.name);
  });
  const size = state.inventory.length;
  state.inventory = new Array(size).fill(null);
  for (const id of ids) add(state, id, totals.get(id));
}

// Drag and drop: merge matching stacks, otherwise swap.
export function moveSlot(state, from, to) {
  const a = state.inventory[from], b = state.inventory[to];
  if (from === to || !a || to < 0 || to >= state.inventory.length) return false;
  if (b && b.id === a.id && b.qty < stackLimit(a.id)) {
    const n = Math.min(a.qty, stackLimit(a.id) - b.qty);
    b.qty += n; a.qty -= n;
    if (!a.qty) state.inventory[from] = null;
  } else { state.inventory[from] = b; state.inventory[to] = a; }
  return true;
}

export function claimPending(game) {
  const waiting = game.state.pending.splice(0);
  for (const { id, qty } of waiting) {
    const left = add(game.state, id, qty);
    if (left) game.state.pending.push({ id, qty: left });
  }
  if (game.state.pending.length) game.events.emit('message', { text: 'Make room in your bag to collect the rest.' });
}

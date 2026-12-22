import { BOARD } from '../data/board.js';
import { perks, addRep } from './reputation.js';
import { MONSTERS } from '../data/monsters.js';
import { ITEMS } from '../data/items.js';

// Papers are named for what they ask: "Defeat 5 × Rat" or "Gather 12 × Ash Log".
export const goalText = (q) => `${q.type === 'kill' ? 'Defeat' : 'Gather'} ${q.count} × ${(q.type === 'kill' ? MONSTERS[q.target] : ITEMS[q.target]).name}`;
export const BOARD_SIZE = 6;
export const REFILL_MS = 30 * 60 * 1000;
const DIFFICULTY = ['', 'Easy', 'Hard', 'Elite'];

// Every town has its own board: Greyhaven's papers are about Greyhaven's lands, Brindlewick's about the goblin country.
export const boardOf = (state, region) => (region === 'brindlewick' ? state.boardB : state.board);
export const allBoards = (state) => [['greyhaven', state.board], ['brindlewick', state.boardB]];
const regionOfPaper = (t) => (t.needs ? 'brindlewick' : 'greyhaven');
function roll(state, rng, taken, region = 'greyhaven') {
  const top = region === 'brindlewick' ? Math.min(3, perks(state, 'brindlewick').quest + 1) : perks(state, 'greyhaven').quest;
  const open = (t) => t.tier <= top && regionOfPaper(t) === region;
  let pool = BOARD.filter((t) => open(t) && !taken.has(t.title));
  if (!pool.length) pool = BOARD.filter(open);
  // Higher tiers, once unlocked, turn up more often than the easy ones.
  const weight = (t) => (t.tier === top ? 2 : 1);
  let pick = rng() * pool.reduce((n, t) => n + weight(t), 0);
  const t = pool.find((p) => (pick -= weight(p)) < 0) || pool[pool.length - 1];
  const count = t.min + Math.floor(rng() * (t.max - t.min + 1));
  const scale = count / ((t.min + t.max) / 2);
  return { type: t.type, target: t.target, count, art: t.art, title: t.title, tier: t.tier, difficulty: DIFFICULTY[t.tier],
    gold: Math.round((t.gold * scale) / 5) * 5, rep: Math.round((t.rep * scale) / 5) * 5, taken: false, have: 0 };
}

// Only empty pins are ever filled. The clock starts when the first pin empties.
export function refreshBoard(state, rng = Math.random, now = Date.now(), region = 'greyhaven') {
  const board = boardOf(state, region);
  if (board.nextAt && now >= board.nextAt) {
    const titles = new Set(board.slots.filter(Boolean).map((s) => s.title));
    board.slots = board.slots.map((s) => { if (s) return s; const q = roll(state, rng, titles, region); titles.add(q.title); return q; });
    board.nextAt = 0;
    return true;
  }
  if (!board.filled) {
    const titles = new Set();
    board.slots = Array.from({ length: BOARD_SIZE }, () => { const q = roll(state, rng, titles, region); titles.add(q.title); return q; });
    board.filled = true; board.nextAt = 0;
    return true;
  }
  if (!board.nextAt && board.slots.some((s) => !s)) board.nextAt = now + REFILL_MS;
  return false;
}

export function takeQuest(game, i) {
  const q = boardOf(game.state, game.area.region).slots[i];
  if (!q || q.taken) return false;
  q.taken = true; q.have = 0;
  game.events.emit('message', { text: `Quest taken: ${goalText(q)}` });
  game.events.emit('changed', {});
  return true;
}
export function dropQuest(game, i) {
  const q = boardOf(game.state, game.area.region).slots[i];
  if (!q?.taken) return false;
  q.taken = false; q.have = 0;
  game.events.emit('changed', {});
  return true;
}

// Counts kills and freshly gathered or looted items, and pays out the moment a quest is done.
export function boardProgress(game, type, target, qty = 1) {
  for (const [region, board] of allBoards(game.state)) {
    const { slots } = board;
    slots.forEach((q, i) => {
      if (!q?.taken || q.type !== type || q.target !== target) return;
      q.have = Math.min(q.count, q.have + qty);
      game.events.emit('quest', { id: `board${i}` });
      if (q.have < q.count) return;
      slots[i] = null;
      game.state.gold += q.gold;
      game.events.emit('boardComplete', { quest: q });
      addRep(game, q.rep, { big: true, region });
      refreshBoard(game.state, game.rng, Date.now(), region);
    });
  }
}
// Both towns' boards: fill them for the first time, and top up empty pins when the clock runs out.
export function refreshAllBoards(state, rng, now = Date.now()) {
  let changed = false;
  for (const [region] of allBoards(state)) changed = refreshBoard(state, rng, now, region) || changed;
  return changed;
}

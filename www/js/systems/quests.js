import { QUESTS } from '../data/quests.js';
import { goalText } from './board.js';
import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { count, remove, give } from './inventory.js';
import { addXp } from './progression.js';
import { AREAS } from '../data/areas.js';
import { blocker } from './gathering.js';
import { MONSTERS } from '../data/monsters.js';
import { NODES } from '../data/nodes.js';
import { NPCS } from '../data/npcs.js';
import { ARENAS } from '../data/arenas.js';

// What finishing a story quest changes in the world.
const QUEST_HOOKS = {
  unlockBrindlewick(game) {
    const { state } = game;
    if (!state.waypoints.includes('brindlewick')) state.waypoints.push('brindlewick');
    game.events.emit('regionUnlocked', { title: 'BRINDLEWICK UNLOCKED', sub: 'Open the world map and teleport there', region: 'brindlewick' });
  },
  pitConquered(game) {
    game.events.emit('regionUnlocked', { title: 'THE PIT IS YOURS', sub: 'Brindlewick will remember your name', region: 'brindlewick' });
  },
};
const entry = (state, id) => (state.quests[id] ||= { active: false, progress: [], done: 0 });

export const progressOf = (state, id, i) => {
  const step = QUESTS[id].steps[i];
  const have = step.type === 'collect' ? count(state, step.target) : Math.max(entry(state, id).progress[i] || 0, step.have ? step.have(state) : 0);
  return Math.min(have, step.count);
};
export const isReady = (state, id) => QUESTS[id].steps.every((s, i) => progressOf(state, id, i) >= s.count);

export function status(state, id) {
  const q = QUESTS[id], e = entry(state, id);
  if (e.active) return isReady(state, id) ? 'ready' : 'active';
  if (e.done) return 'done';
  if (q.requires && !entry(state, q.requires).done) return 'locked';
  if (q.unlock && !q.unlock(state)) return 'locked';
  return 'available';
}

export function accept(game, id) {
  if (status(game.state, id) !== 'available') return false;
  const e = entry(game.state, id);
  e.active = true; e.progress = QUESTS[id].steps.map(() => 0);
  game.events.emit('message', { text: `Quest started: ${QUESTS[id].name}` });
  return true;
}

// Called for kills and player actions.
export function notify(game, type, target) {
  for (const [id, e] of Object.entries(game.state.quests)) {
    if (!e.active || !QUESTS[id]) continue;
    QUESTS[id].steps.forEach((step, i) => {
      if (step.type !== type || step.target !== target || (e.progress[i] || 0) >= step.count) return;
      e.progress[i] = (e.progress[i] || 0) + 1;
      game.events.emit('quest', { id });
      if (isReady(game.state, id)) game.events.emit('message', { text: `${QUESTS[id].name}: ready to claim!` });
    });
  }
}

export function claim(game, id) {
  if (status(game.state, id) !== 'ready') return false;
  const q = QUESTS[id], e = entry(game.state, id);
  e.active = false; e.done += 1; // set first so a reward can never be claimed twice
  for (const s of q.steps) if (s.type === 'collect') remove(game.state, s.target, s.count);
  game.state.gold += q.rewards.gold || 0;
  for (const [skill, xp] of Object.entries(q.rewards.xp || {})) addXp(game, skill, xp);
  for (const [item, qty] of q.rewards.items || []) give(game, item, qty);
  game.events.emit('questComplete', { id });
  if (q.onClaim) QUEST_HOOKS[q.onClaim]?.(game);
  return true;
}
export const rewardText = (q) => [
  q.rewards.gold && `${q.rewards.gold} gold`,
  ...Object.entries(q.rewards.xp || {}).map(([k, v]) => `${v} ${SKILLS[k].name} xp`),
  ...(q.rewards.items || []).map(([i, n]) => `${n > 1 ? n + ' × ' : ''}${ITEMS[i].name}`),
].filter(Boolean).join(', ');

const monstersOf = (a) => [...new Set([...(a.monsters || []).map((m) => m.id), ...(a.roster || [])])];
// What an area holds: creature kinds (arena creatures count as the wild kind they stand for), items from its nodes and
// creature drops, and the arena it leads to.
export function holdsOf(a) {
  const kinds = new Set(), items = new Set();
  for (const id of monstersOf(a)) { const m = MONSTERS[id]; kinds.add(id); if (m.counts) kinds.add(m.counts); if (!a.arena) for (const d of m.drops) items.add(d.item); }
  for (const n of a.nodes || []) { const d = NODES[n.id]; if (d.item) items.add(d.item); }
  const arenas = new Set([a.arena, ...(a.exits || []).map((e) => e.confirm)].filter(Boolean));
  return { kinds, items, arenas };
}
const boardsOf = (state) => [state.board, state.boardB].filter(Boolean);
// What the player's open quests and taken board papers still want: creature types, items, and arena ids.
export function questNeeds(state) {
  const kills = new Set(), items = new Set(), events = new Set(), turnIns = [];
  for (const [id, e] of Object.entries(state.quests)) {
    if (!e.active || !QUESTS[id]) continue;
    if (isReady(state, id)) { turnIns.push(QUESTS[id].giver); continue; }
    QUESTS[id].steps.forEach((st, i) => {
      if (progressOf(state, id, i) >= st.count) return;
      if (st.type === 'kill') kills.add(st.target);
      else if (st.type === 'collect') items.add(st.target);
      else if (st.type === 'event' && st.target.startsWith('arena:')) events.add(st.target.slice(6));
    });
  }
  for (const board of boardsOf(state)) for (const q of board.slots) {
    if (!q?.taken || q.have >= q.count) continue;
    if (q.type === 'kill') kills.add(q.target); else if (q.type === 'collect') items.add(q.target);
  }
  return { kills, items, events, turnIns };
}
// Does this area have something the open quests want?
export function wantedIn(need, a) {
  const h = holdsOf(a);
  return [...need.kills].some((k) => h.kinds.has(k)) || [...need.items].some((i) => h.items.has(i))
    || [...need.events].some((e) => h.arenas.has(e)) || a.npcs.some((n) => need.turnIns.includes(n.id));
}
// Other areas in the SAME region (reachable on foot) that hold something for the quests. Other towns are shown on the map instead.
export function questAreas(state, here, sameRegion = true) {
  const need = questNeeds(state), from = AREAS[here], found = new Set();
  for (const a of Object.values(AREAS)) {
    if (a.id === here || (a.region === from.region) !== sameRegion) continue;
    if (a.arena && !need.events.has(a.arena)) continue;
    if (wantedIn(need, a)) found.add(a.id);
  }
  return found;
}
// The quest lines worth showing under the health bar: only quests that can be worked on in this very area.
export function questsHere(state, area) {
  const need = questNeeds(state), h = holdsOf(area), out = [];
  for (const [id, e] of Object.entries(state.quests)) {
    if (!e.active || !QUESTS[id]) continue;
    const q = QUESTS[id];
    if (isReady(state, id)) { if (area.npcs.some((n) => n.id === q.giver)) out.push(`${q.name}: return to ${NPCS[q.giver].name}`); continue; }
    const i = q.steps.findIndex((st, k) => progressOf(state, id, k) < st.count);
    const st = q.steps[i];
    const here = st.type === 'kill' ? h.kinds.has(st.target) : st.type === 'collect' ? h.items.has(st.target)
      : st.target.startsWith('arena:') ? h.arenas.has(st.target.slice(6)) : AREAS[NPCS_AREA[q.giver]]?.region === area.region;
    if (here) out.push(`${st.text} ${progressOf(state, id, i)}/${st.count}`);
  }
  for (const board of boardsOf(state)) for (const q of board.slots) {
    if (!q?.taken || q.have >= q.count) continue;
    if (q.type === 'kill' ? h.kinds.has(q.target) : h.items.has(q.target)) out.push(`${goalText(q)} ${q.have}/${q.count}`);
  }
  return out;
}
const NPCS_AREA = Object.fromEntries(Object.values(AREAS).flatMap((a) => a.npcs.map((n) => [n.id, a.id])));

// ---- Walking to quest targets. Directions are physical (which way you walk), found by following the real exits.
const exitDir = (e) => e.dir || (e.x < 100 ? 'left' : 'right');
const sealed = (state, e) => !!(e.requires && !state.quests[e.requires]?.done);
// The first exit on the shortest walk from `from` to `target` (arena doors only when the arena itself is the goal).
function firstExit(state, from, target) {
  const seen = new Set([from]);
  let queue = AREAS[from].exits.filter((e) => !sealed(state, e)).map((e) => ({ id: e.to, first: e }));
  while (queue.length) {
    const next = [];
    for (const { id, first } of queue) {
      if (seen.has(id)) continue;
      seen.add(id);
      if (id === target) return first;
      if (AREAS[id].arena || AREAS[id].region !== AREAS[from].region) continue;
      for (const e of AREAS[id].exits) if (!sealed(state, e)) next.push({ id: e.to, first });
    }
    queue = next;
  }
  return null;
}
// One entry per other area in this region that holds something for your quests: { target, exit, dir }.
export function questRoutes(state, areaId) {
  if (AREAS[areaId].arena) return [];
  const out = [];
  for (const target of questAreas(state, areaId)) { const exit = firstExit(state, areaId, target); if (exit) out.push({ target, exit, dir: exitDir(exit) }); }
  return out;
}
// What tapping the side arrow does: the nearest quest target on that side of you in this area, else the way to the next area.
export function questGoal(game, dir) {
  const { state } = game, need = questNeeds(state), sign = dir === 'left' ? -1 : 1, here = state.x, found = [];
  const ahead = (x) => (x - here) * sign > 20;
  for (const n of game.nodes) if (need.items.has(n.def.item) && n.depleted <= 0 && !blocker(game, n) && ahead(n.x)) found.push({ d: Math.abs(n.x - here), goal: { type: 'node', x: n.x, ref: n } });
  for (const m of game.monsters) {
    const wanted = need.kills.has(m.type) || need.kills.has(m.def.counts) || m.def.drops.some((d) => need.items.has(d.item));
    if (m.alive && wanted && ahead(m.x)) found.push({ d: Math.abs(m.x - here), goal: { type: 'monster', x: m.x, ref: m } });
  }
  for (const s of game.area.npcs) if (need.turnIns.includes(s.id) && ahead(s.x)) found.push({ d: Math.abs(s.x - here), goal: { type: 'npc', x: s.x, ref: s.id } });
  if (found.length) return found.sort((a, b) => a.d - b.d)[0].goal;
  const route = questRoutes(state, game.area.id).filter((r) => r.dir === dir).sort((a, b) => Math.abs(a.exit.x - here) - Math.abs(b.exit.x - here))[0];
  return route ? { type: 'exit', x: route.exit.x, ref: route.exit } : null;
}

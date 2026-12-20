import { QUESTS } from '../data/quests.js';
import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { count, remove, give } from './inventory.js';
import { addXp } from './progression.js';

// What finishing a story quest changes in the world.
const QUEST_HOOKS = {
  unlockBrindlewick(game) {
    const { state } = game;
    if (!state.waypoints.includes('brindlewick')) state.waypoints.push('brindlewick');
    game.events.emit('regionUnlocked', { title: 'BRINDLEWICK UNLOCKED', sub: 'Walk right from the Webwalker\'s Nest, or teleport from the map', region: 'brindlewick' });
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

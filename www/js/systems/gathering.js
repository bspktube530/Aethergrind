import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { RECIPES } from '../data/nodes.js';
import { level, addXp } from './progression.js';
import { count, remove, give, spaceFor } from './inventory.js';
import { owned, spend } from './stash.js';
import { notify } from './quests.js';
import { addRep, dropMultiplier } from './reputation.js';

export function bestTool(state, kind) {
  let best = null;
  for (const id of [state.equipment[kind], ...state.inventory.map((s) => s?.id)]) {
    const item = id && ITEMS[id];
    if (item && item.tool === kind && (!best || item.power > best.power)) best = item;
  }
  return best;
}
const recipeFor = (state) => RECIPES.find((r) => owned(state, r.from) && level(state, 'cooking') >= r.level);
export const spawnNode = (def, x) => ({ def, x, depleted: 0 });
const TOOL_NAMES = { axe: 'an axe', pick: 'a pickaxe', rod: 'a fishing rod' };

// A reason string if the player cannot use this node right now, otherwise null.
export function blocker(game, node) {
  const { state } = game, d = node.def;
  if (node.depleted > 0) return `${d.name} is depleted.`;
  if (level(state, d.skill) < d.level) return `Needs ${SKILLS[d.skill].name} level ${d.level}.`;
  if (d.cook) return recipeFor(state) ? null : 'You have no raw fish you can cook.';
  if (d.tool && !bestTool(state, d.tool)) return `You need ${TOOL_NAMES[d.tool]}.`;
  if (spaceFor(state, d.item) < 1) return 'Your bag is full.';
  return null;
}

export function startGather(game, node) {
  const why = blocker(game, node);
  if (why) { game.events.emit('message', { text: why }); return false; }
  const tool = node.def.tool && bestTool(game.state, node.def.tool);
  game.gather = { node, elapsed: 0, total: node.def.time * (tool ? 1 - 0.2 * Math.min(tool.power, 3) : 1) };
  return true;
}

export const successChance = (state, d) => {
  const tool = d.tool && bestTool(state, d.tool);
  const gap = level(state, d.skill) - d.level;
  if (gap >= 25) return 1;   // far above the resource: it never fails
  return Math.min(0.97, d.chance + gap * 0.025 + (tool ? tool.power * 0.08 : 0));
};

export function updateNodes(game, dt) {
  for (const n of game.nodes) n.depleted = Math.max(0, n.depleted - dt);
  const g = game.gather;
  if (!g) return;
  if ((g.elapsed += dt) < g.total) return;
  g.elapsed = 0;
  const { state, rng } = game, d = g.node.def;
  const why = blocker(game, g.node);
  if (why) { game.gather = null; game.events.emit('message', { text: why }); return; }
  game.events.emit('swing', { node: g.node });
  if (d.cook) return cook(game, g.node);
  if (rng() >= successChance(state, d)) return;
  give(game, d.item, 1, 'drop');
  addXp(game, d.skill, d.xp);
  if (d.bonus && rng() < d.bonus[1] * dropMultiplier(state)) { give(game, d.bonus[0], 1, 'drop'); game.events.emit('gathered', { node: g.node, id: d.bonus[0] }); }
  game.events.emit('gathered', { node: g.node, id: d.item });
  game.events.emit('action', { type: 'gather' });
  notify(game, 'gather', d.item);
  addRep(game, 1 + Math.floor(d.level / 5));
  if (rng() < d.deplete) { g.node.depleted = d.respawn; game.gather = null; game.events.emit('depleted', { node: g.node });
    // Auto-gather: walk on to the nearest untouched one of the same resource and carry on.
    if (state.settings.autoGather) {
      const next = game.nodes.filter((n) => n.def === d && n.depleted <= 0 && !blocker(game, n) && Math.abs(n.x - state.x) < 900).sort((a, b) => Math.abs(a.x - state.x) - Math.abs(b.x - state.x))[0];
      if (next) game.goal = { type: 'node', x: next.x, ref: next };
    }
  }
}

function cook(game, node) {
  const { state, rng } = game;
  const r = recipeFor(state);
  spend(state, r.from, 1);
  const burnt = rng() < Math.max(0, r.burn - (level(state, 'cooking') - r.level) * 0.025);
  give(game, burnt ? 'burnt_fish' : r.to, 1);
  if (!burnt) { addXp(game, 'cooking', r.xp); addRep(game, 1 + Math.floor(r.level / 5)); }
  game.events.emit('gathered', { node, id: burnt ? 'burnt_fish' : r.to });
  if (!recipeFor(state)) game.gather = null;
}

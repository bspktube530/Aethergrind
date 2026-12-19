import { CONFIG } from '../data/config.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { AREAS, WAYPOINTS } from '../data/areas.js';
import { ABILITIES, BAR_SIZE } from '../data/abilities.js';
import { REGIONS } from '../data/reputation.js';
import { BOARD_SIZE } from '../systems/board.js';
import { stowTool } from '../systems/inventory.js';

export const SAVE_VERSION = 3;

export function newState() {
  const inv = new Array(CONFIG.inventorySize).fill(null);
  inv[0] = { id: 'rusty_sword', qty: 1 };
  inv[1] = { id: 'bread', qty: 5 };
  return {
    version: SAVE_VERSION,
    gold: CONFIG.startGold,
    xp: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])),
    hp: 30,
    inventory: inv,
    equipment: { weapon: null, head: null, neck: null, body: null, shield: null, legs: null, hands: null, feet: null, axe: 'bronze_axe', pick: 'bronze_pick', rod: 'fishing_rod' },
    stash: {},          // id -> quantity, kept in Greyhaven
    mana: 32,
    rep: Object.fromEntries(Object.keys(REGIONS).map((k) => [k, 0])),
    board: { filled: false, nextAt: 0, slots: [] },
    abilities: { learned: [], bar: { melee: [], ranged: [], magic: [] } },
    quests: {},         // id -> { active, progress: [], done }
    kills: {},
    collection: {},     // rare items ever obtained
    unlocked: ['greyhaven'],
    waypoints: ['greyhaven'],
    area: 'greyhaven',
    x: 180,
    settings: { autoHunt: true, sfx: 0.6, music: 0.3, food: null, craftToStash: false },
  };
}

const num = (v, fallback) => (Number.isFinite(v) && v >= 0 ? v : fallback);
const stack = (s) => (s && ITEMS[s.id] && Number.isInteger(s.qty) && s.qty > 0 ? { id: s.id, qty: s.qty } : null);

// Fill in anything an older or partly damaged save is missing, without discarding progress.
export function migrate(saved) {
  const base = newState();
  if (!saved || typeof saved !== 'object') return base;
  const s = { ...base, ...saved };
  s.xp = Object.fromEntries(Object.entries(base.xp).map(([k, v]) => [k, num(saved.xp?.[k], v)]));
  s.inventory = base.inventory.map((v, i) => (Array.isArray(saved.inventory) ? stack(saved.inventory[i]) : v));
  s.equipment = Object.fromEntries(Object.keys(base.equipment).map((slot) => {
    const id = saved.equipment?.[slot];
    return [slot, ITEMS[id]?.slot === slot ? id : null];
  }));
  s.stash = {};
  for (const [id, n] of Object.entries(saved.stash || {})) if (ITEMS[id] && Number.isInteger(n) && n > 0) s.stash[id] = n;
  // Older saves carried tools in the bag: move the best of each into its tool slot.
  s.inventory.forEach((slot, i) => {
    if (!slot || ITEMS[slot.id].type !== 'tool') return;
    const id = slot.id;
    s.inventory[i] = null;
    if (!stowTool(s, id)) s.inventory[i] = slot;
  });
  s.rep = Object.fromEntries(Object.keys(REGIONS).map((k) => [k, num(saved.rep?.[k], 0)]));
  const slots = Array.isArray(saved.board?.slots) ? saved.board.slots : [];
  s.board = saved.board?.filled && slots.length === BOARD_SIZE
    ? { filled: true, nextAt: num(saved.board.nextAt, 0), slots: slots.map((q) => (q && (q.type === 'kill' ? MONSTERS[q.target] : ITEMS[q.target]) && q.count > 0 ? q : null)) }
    : { filled: false, nextAt: 0, slots: [] };
  // Version 3 rebuilt the ability trees (long routes, many passives): earlier picks are refunded for a free re-spend.
  const known2 = (saved.version >= 3 && Array.isArray(saved.abilities?.learned) ? saved.abilities.learned : []).filter((id) => ABILITIES[id]);
  s.abilities = { learned: [...new Set(known2)], bar: {} };
  for (const tree of ['melee', 'ranged', 'magic']) {
    s.abilities.bar[tree] = (saved.abilities?.bar?.[tree] || []).filter((id) => known2.includes(id) && ABILITIES[id].tree === tree).slice(0, BAR_SIZE);
  }
  s.mana = num(saved.mana, base.mana);
  // The old reward chest is gone: anything still waiting in it moves to the stash.
  for (const e of (Array.isArray(saved.pending) ? saved.pending : []).map(stack).filter(Boolean)) s.stash[e.id] = (s.stash[e.id] || 0) + e.qty;
  const known = Array.isArray(saved.waypoints) ? saved.waypoints.filter((id) => WAYPOINTS.some((w) => w.id === id)) : [];
  s.waypoints = [...new Set([...base.waypoints, ...known])];
  s.settings = { ...base.settings, ...saved.settings };
  s.gold = num(saved.gold, base.gold);
  s.hp = num(saved.hp, base.hp);
  s.area = AREAS[saved.area] ? saved.area : 'greyhaven';
  s.x = Math.min(num(saved.x, base.x), AREAS[s.area].width - 60);
  s.version = SAVE_VERSION;
  return s;
}

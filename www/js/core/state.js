import { CONFIG } from '../data/config.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { AREAS, WAYPOINTS } from '../data/areas.js';

export const SAVE_VERSION = 1;

export function newState() {
  const inv = new Array(CONFIG.inventorySize).fill(null);
  ['rusty_sword', 'bronze_axe', 'bronze_pick', 'fishing_rod'].forEach((id, i) => { inv[i] = { id, qty: 1 }; });
  inv[4] = { id: 'bread', qty: 5 };
  return {
    version: SAVE_VERSION,
    gold: CONFIG.startGold,
    xp: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])),
    hp: 30,
    inventory: inv,
    equipment: { weapon: null, head: null, neck: null, body: null, shield: null, legs: null, hands: null, feet: null },
    pending: [],        // rewards that did not fit in the bag
    quests: {},         // id -> { active, progress: [], done }
    kills: {},
    collection: {},     // rare items ever obtained
    unlocked: ['greyhaven'],
    waypoints: ['greyhaven'],
    area: 'greyhaven',
    x: 180,
    settings: { autoHunt: true, sfx: 0.6, music: 0.3 },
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
  s.pending = (Array.isArray(saved.pending) ? saved.pending : []).map(stack).filter(Boolean);
  const known = Array.isArray(saved.waypoints) ? saved.waypoints.filter((id) => WAYPOINTS.some((w) => w.id === id)) : [];
  s.waypoints = [...new Set([...base.waypoints, ...known])];
  s.settings = { ...base.settings, ...saved.settings };
  s.gold = num(saved.gold, base.gold);
  s.hp = num(saved.hp, base.hp);
  s.area = AREAS[saved.area] ? saved.area : 'greyhaven';
  s.x = num(saved.x, base.x);
  s.version = SAVE_VERSION;
  return s;
}

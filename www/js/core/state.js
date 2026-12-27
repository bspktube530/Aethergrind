import { CONFIG } from '../data/config.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/items.js';
import { MONSTERS } from '../data/monsters.js';
import { AREAS, WAYPOINTS } from '../data/areas.js';
import { ABILITIES, BAR_SIZE } from '../data/abilities.js';
import { REGIONS } from '../data/reputation.js';
import { ARENAS } from '../data/arenas.js';
import { BOARD_SIZE } from '../systems/board.js';
import { stowTool } from '../systems/inventory.js';

export const SAVE_VERSION = 4;
// Equipment slots. Rings fill ring1 then ring2; ammo and food have their own slots in the state.
export const EQUIP_SLOTS = ['cape', 'head', 'neck', 'weapon', 'body', 'shield', 'ring1', 'legs', 'ring2', 'hands', 'feet', 'axe', 'pick', 'rod'];
export const slotFits = (slot, id) => !!ITEMS[id] && (slot.startsWith('ring') ? ITEMS[id].slot === 'ring' : ITEMS[id].slot === slot);

// Food already in the bag moves into empty food slots (one kind per slot).
function autoSlotFoods(s) {
  for (let i = 0; i < s.foods.length; i++) {
    if (s.foods[i]) continue;
    const k = s.inventory.findIndex((x) => x && ITEMS[x.id]?.heal && !s.foods.some((f) => f?.id === x.id));
    if (k < 0) break;
    const id = s.inventory[k].id; let q = 0;
    s.inventory.forEach((x, j) => { if (x?.id === id) { q += x.qty; s.inventory[j] = null; } });
    s.foods[i] = { id, qty: q };
  }
}
export function newState() {
  const s = baseState();
  autoSlotFoods(s);
  return s;
}
function baseState() {
  const inv = new Array(CONFIG.inventorySize).fill(null);
  inv[0] = { id: 'rusty_sword', qty: 1 };
  inv[1] = { id: 'bread', qty: 5 };
  return {
    version: SAVE_VERSION,
    gold: CONFIG.startGold,
    xp: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, 0])),
    hp: 30,
    inventory: inv,
    equipment: { cape: null, weapon: null, head: null, neck: null, body: null, shield: null, ring1: null, ring2: null, legs: null, hands: null, feet: null, axe: 'axe', pick: 'pickaxe', rod: 'fishing_rod' },
    ammo: null,         // { id, qty }: ammunition lives in its own slot, not the bag
    foods: [null, null, null],
    arena: null,        // the arena run in progress, if any
    arenaWins: {},
    stash: {},          // id -> quantity, kept in Greyhaven
    mana: 32,
    rep: Object.fromEntries(Object.keys(REGIONS).map((k) => [k, 0])),
    board: { filled: false, nextAt: 0, slots: [] },
    boardB: { filled: false, nextAt: 0, slots: [] },
    abilities: { learned: [], bar: { melee: [], ranged: [], magic: [] } },
    quests: {},         // id -> { active, progress: [], done }
    kills: {},
    collection: {},     // rare items ever obtained
    unlocked: ['greyhaven'],
    waypoints: ['greyhaven'],
    area: 'greyhaven',
    x: 180,
    settings: { autoHunt: true, autoGather: true, sfx: 0.6, music: 0.3, food: null, craftToStash: false, dmgSize: 1.35, cutouts: false },
  };
}

const num = (v, fallback) => (Number.isFinite(v) && v >= 0 ? v : fallback);
const stack = (s) => (s && ITEMS[s.id] && Number.isInteger(s.qty) && s.qty > 0 ? { id: s.id, qty: s.qty } : null);

// Fill in anything an older or partly damaged save is missing, without discarding progress.
// Tools used to come in bronze, iron and steel; there is now just an Axe and a Pickaxe.
const oldTool = (id) => (/^(bronze|iron|steel)_axe$/.test(id) ? 'axe' : /^(bronze|iron|steel)_pick$/.test(id) ? 'pickaxe' : id);
function renameTools(saved) {
  const out = { ...saved };
  if (Array.isArray(saved.inventory)) out.inventory = saved.inventory.map((v) => (v && typeof v === 'object' ? { ...v, id: oldTool(v.id) } : v));
  if (saved.equipment && typeof saved.equipment === 'object') out.equipment = Object.fromEntries(Object.entries(saved.equipment).map(([k, v]) => [k, typeof v === 'string' ? oldTool(v) : v]));
  if (saved.stash && typeof saved.stash === 'object') { out.stash = {}; for (const [id, n] of Object.entries(saved.stash)) out.stash[oldTool(id)] = (out.stash[oldTool(id)] || 0) + n; }
  return out;
}
export function migrate(saved) {
  const base = newState();
  if (!saved || typeof saved !== 'object') return base;
  saved = renameTools(saved);
  const s = { ...base, ...saved };
  s.xp = Object.fromEntries(Object.entries(base.xp).map(([k, v]) => [k, num(saved.xp?.[k], v)]));
  s.inventory = base.inventory.map((v, i) => (Array.isArray(saved.inventory) ? stack(saved.inventory[i]) : v));
  s.equipment = Object.fromEntries(Object.keys(base.equipment).map((slot) => {
    const id = saved.equipment?.[slot];
    return [slot, slotFits(slot, id) ? id : null];
  }));
  // Rings used to share the hand slot.
  if (ITEMS[saved.equipment?.hands]?.slot === 'ring' && !s.equipment.ring1) s.equipment.ring1 = saved.equipment.hands;
  // Ammunition moves out of the bag into the ammo slot.
  const sa = saved.ammo;
  s.ammo = sa && ITEMS[sa.id]?.type === 'ammo' && Number.isInteger(sa.qty) && sa.qty > 0 ? { id: sa.id, qty: sa.qty } : null;
  s.inventory.forEach((slot, i) => {
    if (!slot || slot.id !== 'arrow' || (s.ammo && s.ammo.id !== slot.id)) return;
    s.ammo = { id: slot.id, qty: (s.ammo?.qty || 0) + slot.qty };
    s.inventory[i] = null;
  });
  s.foods = [0, 1, 2].map((i) => {
    const f = saved.foods?.[i];
    if (typeof f === 'string' && ITEMS[f]?.heal) {   // older saves: the slot only named a food that stayed in the bag
      let q = 0; s.inventory.forEach((slot, k) => { if (slot?.id === f) { q += slot.qty; s.inventory[k] = null; } });
      return q ? { id: f, qty: q } : null;
    }
    return f && ITEMS[f.id]?.heal && Number.isInteger(f.qty) && f.qty > 0 ? { id: f.id, qty: f.qty } : null;
  });
  s.arenaWins = Object.fromEntries(Object.entries(saved.arenaWins || {}).filter(([k, v]) => ARENAS[k] && Number.isInteger(v) && v > 0));
  const run = saved.arena;
  s.arena = run && ARENAS[run.id] && ['fight', 'won'].includes(run.phase) ? { id: run.id, phase: run.phase, wave: num(run.wave, 0), kills: Object.fromEntries(Object.entries(run.kills || {}).filter(([k, v]) => MONSTERS[k] && v > 0)), chest: Array.isArray(run.chest) ? run.chest.map(stack).filter(Boolean) : null, opened: !!run.opened, dir: run.dir === -1 ? -1 : 1 } : null;
  s.stash = {};
  for (const [id, n] of Object.entries(saved.stash || {})) if (ITEMS[id] && Number.isInteger(n) && n > 0) s.stash[id] = n;
  // Older saves carried tools in the bag: move the best of each into its tool slot.
  s.inventory.forEach((slot, i) => {
    if (!slot || ITEMS[slot.id].type !== 'tool') return;
    const id = slot.id;
    s.inventory[i] = null;
    if (s.equipment[ITEMS[id].tool === 'axe' ? 'axe' : 'pick'] === id) return;   // already wearing one: the spare (an old higher tier) is dropped
    if (!stowTool(s, id)) s.inventory[i] = slot;
  });
  s.rep = Object.fromEntries(Object.keys(REGIONS).map((k) => [k, num(saved.rep?.[k], 0)]));
  const readBoard = (b) => {
    const slots = Array.isArray(b?.slots) ? b.slots : [];
    return b?.filled && slots.length === BOARD_SIZE
      ? { filled: true, nextAt: num(b.nextAt, 0), slots: slots.map((q) => (q && (q.type === 'kill' ? MONSTERS[q.target] : ITEMS[q.target]) && q.count > 0 ? q : null)) }
      : { filled: false, nextAt: 0, slots: [] };
  };
  s.board = readBoard(saved.board);
  s.boardB = readBoard(saved.boardB);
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
  // An arena can only be resumed if its run was saved; otherwise walk out to the town.
  if (AREAS[s.area].arena && (!s.arena || ARENAS[s.arena.id].area !== s.area)) { s.area = ARENAS[Object.keys(ARENAS).find((k) => ARENAS[k].area === s.area)].returnTo.area; s.x = AREAS[s.area].waypoints[0].x; s.arena = null; }
  s.x = Math.min(num(s.x, base.x), AREAS[s.area].width - 60);
  s.version = SAVE_VERSION;
  autoSlotFoods(s);
  return s;
}

// Painted armour from the melee armour sheet (tools/sheets/armor_melee.json -> img/sprites/armor_melee.*).
// Every piece has two drawings: `worn` (fitted layer for the hero) and `icon` (the item on its own, for the bag).
// ChatGPT's sheet order: one row per set (bronze, iron, steel, brood, mire, warcamp), five worn pieces then five icons.
import { atlas } from './atlas.js';

// The ranged and magic sets (tools/slice_batches.py): sheet name -> item ids (head, body, legs, feet, hands).
const STYLES = {
  leather: ['leather_cap', 'leather_vest', 'leather_legs', 'leather_boots', 'leather_gloves'],
  silk: ['cloth_hood', 'cloth_robe', 'cloth_skirt', 'cloth_shoes', 'cloth_gloves'],
  ...Object.fromEntries(['ranger', 'adept', 'mire_range', 'mire_magic', 'war_range', 'war_magic', 'brood_range', 'brood_magic']
    .map((s) => [s, ['head', 'body', 'legs', 'feet', 'hands'].map((slot) => `${s}_${slot}`)])),
};
const HOODS = new Set(Object.values(STYLES).map((ids) => ids[0]));
export const isHood = (id) => HOODS.has(id);

const SLOT_KEY = { head: 'helm', body: 'body', legs: 'legs', feet: 'boots', hands: 'gloves' };
const SETS = { bronze_: 'bronze', iron_: 'iron', steel_: 'steel2', brood_melee_: 'brood2', mire_melee_: 'mire2', war_melee_: 'warcamp2' };
const IDS = {   // item id -> sheet name of that piece
  bronze_helm: 'bronze2_helm', bronze_body: 'bronze2_body', bronze_legs: 'bronze2_legs', bronze_boots: 'bronze2_boots', bronze_gauntlets: 'bronze2_gloves',
  iron_helm: 'iron2_helm', iron_body: 'iron2_body', iron_legs: 'iron2_legs', iron_boots: 'iron2_boots', iron_gauntlets: 'iron2_gloves',
};
for (const [prefix, set] of Object.entries(SETS)) {
  if (prefix === 'bronze_' || prefix === 'iron_') continue;
  for (const [slot, key] of Object.entries(SLOT_KEY)) IDS[`${prefix}${slot}`] = `${set}_${key}`;
}

for (const [set, ids] of Object.entries(STYLES)) ['helm', 'body', 'legs', 'boots', 'gloves'].forEach((key, i) => { IDS[ids[i]] = `${set}_${key}`; });

export const ARMOR_IDS = Object.keys(IDS);
export const armorSprite = (id, kind) => {   // kind: 'worn' | 'icon' | 'fist' (the glove drawn on one hand)
  if (!IDS[id]) return null;
  if (kind !== 'fist') return `${IDS[id]}_${kind}`;
  const set = IDS[id].replace(/_gloves$/, '');
  // '2' marks a melee set redrawn in the newer style
  return STYLES[set] || set.endsWith('2') ? `${set}_glove_front` : `${IDS[id]}_icon`;
};

// Draw an atlas frame centred on (cx, cy), scaled to fit inside maxW x maxH (never upscaled past `max`).
export function drawFit(c, name, key, cx, cy, maxW, maxH) {
  const A = atlas(name), f = A?.frames[key];
  if (!A?.ready || !f) return false;
  const k = Math.min(maxW / f.w, maxH / f.h);
  c.drawImage(A.img, f.x, f.y, f.w, f.h, cx - f.w * k / 2, cy - f.h * k / 2, f.w * k, f.h * k);
  return true;
}

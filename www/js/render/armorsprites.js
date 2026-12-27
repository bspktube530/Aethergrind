// Painted armour from the melee armour sheet (tools/sheets/armor_melee.json -> img/sprites/armor_melee.*).
// Every piece has two drawings: `worn` (fitted layer for the hero) and `icon` (the item on its own, for the bag).
// ChatGPT's sheet order: one row per set (bronze, iron, steel, brood, mire, warcamp), five worn pieces then five icons.
import { atlas } from './atlas.js';

const SLOT_KEY = { head: 'helm', body: 'body', legs: 'legs', feet: 'boots', hands: 'gloves' };
const SETS = { bronze_: 'bronze', iron_: 'iron', steel_: 'steel', brood_melee_: 'brood', mire_melee_: 'mire', war_melee_: 'warcamp' };
const IDS = {   // item id -> sheet name of that piece
  bronze_helm: 'bronze_helm', bronze_body: 'bronze_body', bronze_legs: 'bronze_legs', bronze_boots: 'bronze_boots', bronze_gauntlets: 'bronze_gloves',
  iron_helm: 'iron_helm', iron_body: 'iron_body', iron_legs: 'iron_legs', iron_boots: 'iron_boots', iron_gauntlets: 'iron_gloves',
};
for (const [prefix, set] of Object.entries(SETS)) {
  if (prefix === 'bronze_' || prefix === 'iron_') continue;
  for (const [slot, key] of Object.entries(SLOT_KEY)) IDS[`${prefix}${slot}`] = `${set}_${key}`;
}

export const ARMOR_IDS = Object.keys(IDS);
export const armorSprite = (id, kind) => (IDS[id] ? `${IDS[id]}_${kind}` : null);   // kind: 'worn' | 'icon'

// Draw an atlas frame centred on (cx, cy), scaled to fit inside maxW x maxH (never upscaled past `max`).
export function drawFit(c, name, key, cx, cy, maxW, maxH) {
  const A = atlas(name), f = A?.frames[key];
  if (!A?.ready || !f) return false;
  const k = Math.min(maxW / f.w, maxH / f.h);
  c.drawImage(A.img, f.x, f.y, f.w, f.h, cx - f.w * k / 2, cy - f.h * k / 2, f.w * k, f.h * k);
  return true;
}

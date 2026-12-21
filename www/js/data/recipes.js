// Everything the Crafter can make. A recipe shows in the workshop even if you cannot make it yet.
import { ITEMS, BROOD_PIECES, BROOD_SETS, GOBLIN_SETS } from './items.js';

const r = (out, skill, level, gold, xp, mats, qty = 1) => ({ id: out, out, skill, level, gold, xp, mats, qty });

export const CRAFT_RECIPES = [
  // Smithing: metal weapons and plate
  r('bronze_sword', 'smithing', 1, 15, 45, { copper_ore: 3, tin_ore: 2 }),
  r('iron_sword', 'smithing', 5, 60, 130, { iron_ore: 4, ash_log: 1 }),
  r('iron_helm', 'smithing', 5, 40, 100, { iron_ore: 3 }),
  r('iron_body', 'smithing', 8, 90, 220, { iron_ore: 7 }),
  r('iron_legs', 'smithing', 7, 70, 170, { iron_ore: 5 }),
  r('iron_boots', 'smithing', 5, 35, 80, { iron_ore: 2 }),
  r('iron_gauntlets', 'smithing', 5, 35, 80, { iron_ore: 2 }),
  r('iron_shield', 'smithing', 6, 50, 130, { iron_ore: 4, ash_log: 2 }),
  r('broodfang_blade', 'smithing', 15, 800, 600, { brood_leg: 1, brood_fang: 1, iron_ore: 6 }),
  // Fletching: bows and ammunition
  r('arrow', 'fletching', 1, 2, 20, { ash_log: 1 }, 25),
  r('copper_arrow', 'fletching', 4, 4, 30, { ash_log: 1, copper_ore: 1 }, 20),
  r('iron_arrow', 'fletching', 10, 10, 60, { dusk_log: 1, iron_ore: 1 }, 20),
  r('bog_arrow', 'fletching', 15, 25, 110, { mire_log: 1, bogiron_ore: 1 }, 20),
  r('black_arrow', 'fletching', 20, 60, 200, { ironbark_log: 1, blackiron_ore: 1 }, 20),
  r('ash_bow', 'fletching', 1, 10, 40, { ash_log: 3, spider_silk: 1 }),
  r('hunter_bow', 'fletching', 7, 70, 150, { dusk_log: 3, spider_silk: 4 }),
  r('widowstring_bow', 'fletching', 15, 800, 600, { brood_leg: 1, brood_web: 1, dusk_log: 6 }),
  // Crafting: staves, leather, cloth and jewellery
  r('apprentice_staff', 'crafting', 1, 10, 40, { ash_log: 3, meadowleaf: 3 }),
  r('ember_staff', 'crafting', 7, 70, 150, { dusk_log: 3, nightbloom: 3 }),
  r('eye_broodmother', 'crafting', 15, 800, 600, { brood_leg: 1, brood_eye: 1, nightbloom: 6 }),
  r('apprentice_orb', 'crafting', 3, 25, 50, { rough_gem: 1, tin_ore: 3 }),
  r('apprentice_tome', 'crafting', 3, 25, 50, { spider_hide: 4, meadowleaf: 4 }),
  r('ember_orb', 'crafting', 9, 90, 170, { rough_gem: 3, dusk_log: 2, nightbloom: 2 }),
  r('grimoire', 'crafting', 11, 110, 200, { spider_hide: 6, venom_sac: 2, nightbloom: 4 }),
  r('storm_orb', 'crafting', 16, 250, 380, { rough_gem: 6, venom_sac: 3, iron_ore: 4 }),
  r('plank_shield', 'crafting', 1, 8, 30, { ash_log: 4 }),
  r('leather_gloves', 'crafting', 1, 8, 25, { spider_hide: 2 }),
  r('leather_boots', 'crafting', 1, 8, 25, { spider_hide: 2 }),
  r('leather_cap', 'crafting', 2, 10, 35, { spider_hide: 3 }),
  r('leather_legs', 'crafting', 3, 15, 55, { spider_hide: 4 }),
  r('leather_vest', 'crafting', 4, 20, 70, { spider_hide: 5 }),
  r('cloth_gloves', 'crafting', 1, 8, 25, { spider_silk: 3 }),
  r('cloth_shoes', 'crafting', 1, 8, 25, { spider_silk: 3 }),
  r('cloth_hood', 'crafting', 2, 10, 35, { spider_silk: 4 }),
  r('cloth_skirt', 'crafting', 3, 15, 55, { spider_silk: 6 }),
  r('cloth_robe', 'crafting', 4, 20, 70, { spider_silk: 8 }),
  r('might_ring', 'crafting', 4, 30, 60, { copper_ore: 3, rough_gem: 1 }),
  r('keen_ring', 'crafting', 4, 30, 60, { tin_ore: 3, rough_gem: 1 }),
  r('mind_ring', 'crafting', 4, 30, 60, { tin_ore: 2, meadowleaf: 3, rough_gem: 1 }),
  r('war_bracelet', 'crafting', 6, 45, 90, { iron_ore: 2, rough_gem: 1 }),
  r('archer_bracer', 'crafting', 6, 45, 90, { copper_ore: 4, spider_hide: 3, rough_gem: 1 }),
  r('rune_bangle', 'crafting', 6, 45, 90, { copper_ore: 4, nightbloom: 2, rough_gem: 1 }),
  r('fang_amulet', 'crafting', 8, 60, 130, { spider_fang: 6, copper_ore: 2, rough_gem: 2 }),
  r('hunter_amulet', 'crafting', 8, 60, 130, { spider_silk: 6, tin_ore: 2, rough_gem: 2 }),
  r('sage_amulet', 'crafting', 8, 60, 130, { venom_sac: 2, tin_ore: 2, rough_gem: 2 }),
];
// Brood armour: hide, plus iron ore (melee) or spider silk (magic); ranged is hide alone.
BROOD_SETS.forEach(([style, key]) => {
  for (const [slot, , hide] of BROOD_PIECES) {
    const mats = { brood_hide: hide };
    if (style === 'melee') mats.iron_ore = hide;
    if (style === 'magic') mats.spider_silk = hide * 2;
    CRAFT_RECIPES.push(r(`${key}_${slot}`, style === 'melee' ? 'smithing' : 'crafting', 10, 100 * hide, 120 * hide, mats));
  }
});

// Goblin region sets. Tier 15 uses Mudfang Mire materials, tier 20 Grimtooth Warcamp ones.
const PIECE_SIZE = [2, 4, 3, 2, 2]; // head, body, legs, feet, hands
const GOBLIN_MATS = {
  15: { melee: ['bogiron_ore', 'goblin_scrap'], ranged: ['goblin_hide', 'goblin_tooth'], magic: ['goblin_rags', 'gloomcap'] },
  20: { melee: ['blackiron_ore', 'hobgoblin_plate'], ranged: ['hobgoblin_hide', 'ironbark_log'], magic: ['warbanner_cloth', 'hexbloom'] },
};
for (const [tier, , sets] of GOBLIN_SETS) {
  for (const [style, key] of sets) {
    const [main, second] = GOBLIN_MATS[tier][style];
    BROOD_PIECES.forEach(([slot], i) => {
      const n = PIECE_SIZE[i];
      CRAFT_RECIPES.push(r(`${key}_${slot}`, style === 'melee' ? 'smithing' : 'crafting', tier, (tier === 15 ? 150 : 300) * n, (tier === 15 ? 300 : 600) * n, { [main]: n * 3, [second]: n * 2, ...(tier === 20 ? { king_tusk: n } : {}) }));
    });
  }
}
const W = (out, skill, tier, mats) => CRAFT_RECIPES.push(r(out, skill, tier, tier === 15 ? 1500 : 4000, tier === 15 ? 1800 : 3600, mats));
W('mire_blade', 'smithing', 15, { bogiron_ore: 10, goblin_scrap: 6, mire_log: 3 });
W('mire_bow', 'fletching', 15, { mire_log: 8, goblin_hide: 4, goblin_tooth: 3 });
W('mire_staff', 'crafting', 15, { mire_log: 4, gloomcap: 8, goblin_rags: 4, goblin_tooth: 3 });
W('war_cleaver', 'smithing', 20, { blackiron_ore: 12, hobgoblin_plate: 6, ironbark_log: 3, king_tusk: 1 });
W('war_bow', 'fletching', 20, { ironbark_log: 10, hobgoblin_hide: 6, king_tusk: 1 });
W('war_staff', 'crafting', 20, { ironbark_log: 4, hexbloom: 10, warbanner_cloth: 5, king_tusk: 1 });

// Crafted gear is worth a little less than what went into it, so crafting never prints gold.
for (const recipe of CRAFT_RECIPES) {
  const item = ITEMS[recipe.out];
  if (item.type === 'ammo') continue;
  const cost = recipe.gold + Object.entries(recipe.mats).reduce((n, [id, q]) => n + ITEMS[id].sell * q, 0);
  item.sell = Math.min(item.sell, Math.floor(cost * 0.6));
}

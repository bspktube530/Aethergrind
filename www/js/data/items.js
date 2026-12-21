// type: weapon | armor | ammo | tool | food | resource | quest
// value = shop buy price. sell = what a merchant pays (default 40% of value).
// style on gear: its accuracy/power only count while a weapon of that style is equipped.
// log: true = recorded in the collection log. rare: true = shows the big drop/craft banner.
const weapon = (style, name, value, accuracy, power, speed, level, look, extra = {}) =>
  ({ name, type: 'weapon', slot: 'weapon', style, value, accuracy, power, speed,
     req: level > 1 ? { [style === 'melee' ? 'attack' : style]: level } : {},
     look, icon: look, twoHanded: style === 'ranged', ...extra });
// gear(slot, style, name, [defence, accuracy, power], defence level, colour, trim, shape)
const gear = (slot, style, name, [def = 0, accuracy = 0, power = 0], level, color, trim, shape, extra = {}) =>
  ({ name, type: 'armor', slot, style, def, accuracy, power, value: 30 + (def + accuracy + power) * 9,
     req: level > 1 ? { defence: level } : {}, look: { color, trim, shape },
     icon: { kind: ['ring', 'amulet', 'bracelet', 'orb', 'book'].includes(shape) ? shape : slot, color, trim, shape }, ...extra });
const thing = (type, name, value, icon, extra = {}) => ({ name, type, value, icon, ...extra });
const mat = (name, sell, icon, extra = {}) => thing('resource', name, sell * 2, icon, { sell, ...extra });

export const ITEMS = {
  rusty_sword:  weapon('melee', 'Rusty Sword', 15, 6, 5, 2200, 1, { kind: 'sword', blade: '#a8866a', hilt: '#6b4a2f' }, { desc: 'Seen better centuries.' }),
  bronze_sword: weapon('melee', 'Bronze Sword', 70, 9, 8, 2200, 1, { kind: 'sword', blade: '#d99a5a', hilt: '#5a3a20' }, { desc: 'Copper and tin, well hammered.' }),
  iron_sword:   weapon('melee', 'Greyhaven Sword', 180, 14, 13, 2200, 5, { kind: 'sword', blade: '#d5dde6', hilt: '#8a5a2b' }, { desc: 'Honest town steel.' }),
  ash_bow:      weapon('ranged', 'Ashwood Shortbow', 40, 8, 6, 2100, 1, { kind: 'bow', limb: '#b07a3e', string: '#eeeeee' }, { desc: 'A light training bow.' }),
  hunter_bow:   weapon('ranged', "Hunter's Longbow", 190, 16, 13, 2400, 5, { kind: 'bow', limb: '#6f4a2a', string: '#f4f0d8' }, { desc: 'Draws deep and hits hard.' }),
  apprentice_staff: weapon('magic', 'Apprentice Staff', 45, 8, 7, 2500, 1, { kind: 'staff', shaft: '#8b5e3c', gem: '#5ad1ff' }, { desc: 'Hums with its own power.' }),
  ember_staff:  weapon('magic', 'Ember Staff', 210, 16, 15, 2500, 5, { kind: 'staff', shaft: '#5b3a35', gem: '#ff9a3c' }, { desc: 'Warm to the touch.' }),
  broodfang_blade: weapon('melee', 'Broodfang Blade', 1500, 26, 22, 2100, 5, { kind: 'fang', blade: '#f3ead0', hilt: '#2a1f33', accent: '#9dff6a' }, { rare: true, log: true, sell: 600, desc: "Carved from the Broodmother's own fang. Venom still beads along its curve." }),
  eye_broodmother: weapon('magic', 'Eye of the Broodmother', 1500, 28, 24, 2400, 5, { kind: 'eyestaff', shaft: '#2b2030', gem: '#ff3df2' }, { rare: true, log: true, sell: 600, desc: 'It blinks when you are not looking.' }),
  widowstring_bow: weapon('ranged', 'Widowstring Bow', 1500, 28, 21, 2000, 5, { kind: 'widowbow', limb: '#3a2a4e', string: '#b8ff5c' }, { rare: true, log: true, sell: 600, desc: 'Chitin limbs, fang tips and a string of living silk.' }),

  // Leather (ranged)
  leather_cap:    gear('head', 'ranged', 'Leather Cap', [4, 1], 1, '#9b6b3f', '#6d4627', 'leather'),
  leather_vest:   gear('body', 'ranged', 'Leather Vest', [8, 2, 1], 1, '#9b6b3f', '#6d4627', 'leather'),
  leather_legs:   gear('legs', 'ranged', 'Leather Trousers', [6, 1], 1, '#7d5634', '#54381f', 'leather'),
  leather_boots:  gear('feet', 'ranged', 'Leather Boots', [3, 1], 1, '#8a5a34', '#5a3a20', 'leather'),
  leather_gloves: gear('hands', 'ranged', 'Leather Gloves', [2, 2], 1, '#8a5a34', '#5a3a20', 'leather'),
  // Cloth (magic)
  cloth_hood:   gear('head', 'magic', 'Silk Hood', [2, 2, 1], 1, '#4a5a9a', '#cfd8ff', 'robe'),
  cloth_robe:   gear('body', 'magic', 'Silk Robe', [4, 3, 2], 1, '#4a5a9a', '#cfd8ff', 'robe'),
  cloth_skirt:  gear('legs', 'magic', 'Silk Leggings', [3, 2, 1], 1, '#3a477e', '#cfd8ff', 'robe'),
  cloth_shoes:  gear('feet', 'magic', 'Silk Slippers', [1, 1], 1, '#3a477e', '#cfd8ff', 'robe'),
  cloth_gloves: gear('hands', 'magic', 'Silk Gloves', [1, 2, 1], 1, '#4a5a9a', '#cfd8ff', 'robe'),
  // Plate (melee)
  bronze_helm:    gear('head', 'melee', 'Bronze Helm', [5], 1, '#e0b54a', '#8a5a1e', 'plate'),
  bronze_body:    gear('body', 'melee', 'Bronze Cuirass', [10], 1, '#e0b54a', '#8a5a1e', 'plate'),
  bronze_legs:    gear('legs', 'melee', 'Bronze Greaves', [7], 1, '#d2a540', '#8a5a1e', 'plate'),
  bronze_boots:   gear('feet', 'melee', 'Bronze Boots', [4], 1, '#e0b54a', '#8a5a1e', 'plate'),
  bronze_gauntlets: gear('hands', 'melee', 'Bronze Gauntlets', [3], 1, '#e0b54a', '#8a5a1e', 'plate'),
  iron_helm:      gear('head', 'melee', 'Iron Helm', [9], 5, '#aab4c2', '#c9a24b', 'plate'),
  iron_body:      gear('body', 'melee', 'Iron Cuirass', [18, 0, 1], 5, '#aab4c2', '#c9a24b', 'plate'),
  iron_legs:      gear('legs', 'melee', 'Iron Greaves', [13], 5, '#8d97a6', '#c9a24b', 'plate'),
  iron_boots:     gear('feet', 'melee', 'Iron Boots', [7], 5, '#aab4c2', '#c9a24b', 'plate'),
  iron_gauntlets: gear('hands', 'melee', 'Iron Gauntlets', [5, 0, 2], 5, '#aab4c2', '#c9a24b', 'plate'),
  plank_shield:   gear('shield', null, 'Plank Shield', [5], 1, '#a9743f', '#5f3f22', 'leather'),
  iron_shield:    gear('shield', null, 'Iron Kite Shield', [11], 5, '#8d97a6', '#b23a48', 'plate'),
  // Magic off-hands: orbs add punch, books add mana
  apprentice_orb: gear('shield', 'magic', 'Apprentice Orb', [1, 3, 2], 1, '#5ad1ff', '#d8f6ff', 'orb', { mana: 6 }),
  ember_orb:      gear('shield', 'magic', 'Ember Orb', [2, 6, 5], 1, '#ff8a2a', '#ffe0a0', 'orb', { mana: 10 }),
  storm_orb:      gear('shield', 'magic', 'Storm Orb', [3, 9, 8], 1, '#b66dff', '#eadcff', 'orb', { mana: 14 }),
  apprentice_tome: gear('shield', 'magic', "Apprentice's Tome", [2, 2, 1], 1, '#3a5aa0', '#e8d9a0', 'book', { mana: 18, regen: 0.6 }),
  grimoire:        gear('shield', 'magic', 'Blood Grimoire', [4, 4, 4], 1, '#7a1f35', '#ff8aa0', 'book', { mana: 28, regen: 1.1 }),
  // Jewellery
  fang_amulet:   gear('neck', 'melee', 'Fang Amulet', [1, 2, 3], 1, '#e08a4a', '#f3ead0', 'amulet'),
  hunter_amulet: gear('neck', 'ranged', "Hunter's Amulet", [1, 3, 2], 1, '#dfe6ee', '#7ccf5f', 'amulet'),
  sage_amulet:   gear('neck', 'magic', "Sage's Amulet", [1, 3, 2], 1, '#dfe6ee', '#5aa9ff', 'amulet'),
  might_ring:    gear('ring', 'melee', 'Ring of Might', [0, 1, 3], 1, '#e08a4a', '#e5604d', 'ring'),
  keen_ring:     gear('ring', 'ranged', 'Keen-Eye Ring', [0, 3, 1], 1, '#dfe6ee', '#7ccf5f', 'ring'),
  mind_ring:     gear('ring', 'magic', 'Ring of Focus', [0, 2, 2], 1, '#dfe6ee', '#5aa9ff', 'ring'),
  war_bracelet:  gear('hands', 'melee', 'War Bracelet', [3, 3, 1], 1, '#c9d2dd', '#e5604d', 'bracelet'),
  archer_bracer: gear('hands', 'ranged', "Archer's Bracelet", [2, 4, 1], 1, '#c98a4b', '#7ccf5f', 'bracelet'),
  rune_bangle:   gear('hands', 'magic', 'Rune Bangle', [2, 3, 2], 1, '#c9a24b', '#5aa9ff', 'bracelet'),

  bronze_axe:  thing('tool', 'Bronze Axe', 20, { kind: 'axe', head: '#c98a4b' }, { tool: 'axe', power: 0 }),
  iron_axe:    thing('tool', 'Iron Axe', 160, { kind: 'axe', head: '#c9d2dd' }, { tool: 'axe', power: 1 }),
  bronze_pick: thing('tool', 'Bronze Pickaxe', 20, { kind: 'pick', head: '#c98a4b' }, { tool: 'pick', power: 0 }),
  iron_pick:   thing('tool', 'Iron Pickaxe', 160, { kind: 'pick', head: '#c9d2dd' }, { tool: 'pick', power: 1 }),
  fishing_rod: thing('tool', 'Fishing Rod', 15, { kind: 'rod' }, { tool: 'rod', power: 0 }),

  arrow:       thing('ammo', 'Ash Arrows', 2, { kind: 'arrow' }, { sell: 0, arrowPower: 0 }),
  copper_arrow: thing('ammo', 'Copper Arrows', 4, { kind: 'arrow', tip: '#e08a4a' }, { sell: 0, arrowPower: 2, desc: 'Copper-tipped. +2 power. Tier 4.' }),
  iron_arrow:  thing('ammo', 'Iron Arrows', 8, { kind: 'arrow', tip: '#d0604e' }, { sell: 0, arrowPower: 5, desc: 'Duskoak shafts, iron heads. +5 power. Tier 10.' }),
  bog_arrow:   thing('ammo', 'Bogiron Arrows', 14, { kind: 'arrow', tip: '#7fb08f' }, { sell: 0, arrowPower: 9, desc: 'Mirewillow shafts, bogiron heads. +9 power. Tier 15.' }),
  black_arrow: thing('ammo', 'Blackiron Arrows', 24, { kind: 'arrow', tip: '#5a6080' }, { sell: 0, arrowPower: 14, desc: 'Ironbark shafts, blackiron heads. +14 power. Tier 20.' }),
  spark_shard: thing('ammo', 'Spark Shard', 3, { kind: 'shard', color: '#7fdcff' }, { sell: 1, desc: 'Magic no longer needs these. A merchant will take them.' }),

  bread:            thing('food', 'Hearth Bread', 8, { kind: 'bread' }, { heal: 8, mana: 6, sell: 2 }),
  cooked_silverfin: thing('food', 'Cooked Silverfin', 16, { kind: 'fish', color: '#d98b45' }, { heal: 12, mana: 12, sell: 9 }),
  cooked_mire_eel:  thing('food', 'Cooked Mire Eel', 34, { kind: 'fish', color: '#8a6a3a' }, { heal: 22, mana: 22, sell: 22 }),

  burnt_fish:    mat('Burnt Fish', 1, { kind: 'fish', color: '#3a3330' }),
  ash_log:       mat('Ashwood Log', 4, { kind: 'log', color: '#b98a55' }),
  dusk_log:      mat('Duskoak Log', 11, { kind: 'log', color: '#8a5a8a' }),
  copper_ore:    mat('Copper Ore', 5, { kind: 'ore', color: '#e08a4a' }),
  tin_ore:       mat('Tin Ore', 5, { kind: 'ore', color: '#dfe6ee' }),
  iron_ore:      mat('Iron Ore', 14, { kind: 'ore', color: '#c0604a' }),
  rough_gem:     mat('Rough Gem', 30, { kind: 'gem', color: '#63e6c9' }),
  raw_silverfin: mat('Raw Silverfin', 6, { kind: 'fish', color: '#b7d8e8' }),
  raw_mire_eel:  mat('Raw Mire Eel', 14, { kind: 'fish', color: '#6f9a6a' }),
  meadowleaf:    mat('Meadowleaf', 6, { kind: 'herb', color: '#8ee06a' }),
  nightbloom:    mat('Nightbloom', 16, { kind: 'herb', color: '#c08bff' }),
  spider_silk:   mat('Spider Silk', 10, { kind: 'silk' }),
  spider_hide:   mat('Spider Hide', 9, { kind: 'hide', color: '#8a6a4a' }),
  spider_fang:   mat('Spider Fang', 8, { kind: 'tooth' }),
  venom_sac:     mat('Venom Sac', 24, { kind: 'sac' }),
  brood_leg:     mat('Broodmother Leg', 150, { kind: 'leg' }, { rare: true, log: true, desc: 'The core of every Broodmother weapon.' }),
  brood_fang:    mat('Broodmother Fang', 150, { kind: 'broodfang' }, { rare: true, log: true, desc: 'Needed for the Broodfang Blade.' }),
  brood_eye:     mat('Broodmother Eye', 150, { kind: 'eye' }, { rare: true, log: true, desc: 'Needed for the Eye of the Broodmother.' }),
  brood_web:     mat('Broodmother Web', 150, { kind: 'broodweb' }, { rare: true, log: true, desc: 'Needed for the Widowstring Bow.' }),
  brood_hide:    mat('Broodmother Hide', 40, { kind: 'hide', color: '#6a3a86' }, { log: true, desc: 'Tough purple hide. Makes all three Brood armour sets.' }),

  // Brindlewick region: goblin materials, bog and warcamp resources
  goblin_hide:   mat('Goblin Hide', 22, { kind: 'hide', color: '#6a8a3a' }),
  goblin_scrap:  mat('Scrap Iron', 20, { kind: 'ore', color: '#8a8f98' }),
  goblin_rags:   mat('Goblin Rags', 20, { kind: 'silk' }),
  goblin_tooth:  mat('Goblin Tooth', 24, { kind: 'tooth' }),
  mire_log:      mat('Mirewillow Log', 22, { kind: 'log', color: '#6a8a5a' }),
  bogiron_ore:   mat('Bogiron Ore', 28, { kind: 'ore', color: '#6aa08a' }),
  gloomcap:      mat('Gloomcap', 26, { kind: 'herb', color: '#7ac0a0' }),
  raw_bog_pike:  mat('Raw Bog Pike', 30, { kind: 'fish', color: '#7a9a5a' }),
  hobgoblin_plate: mat('Hobgoblin Plate', 60, { kind: 'ore', color: '#b0764a' }),
  hobgoblin_hide:  mat('Hobgoblin Hide', 60, { kind: 'hide', color: '#9a5a3a' }),
  warbanner_cloth: mat('Warbanner Cloth', 55, { kind: 'hide', color: '#b03a3a' }),
  ironbark_log:  mat('Ironbark Log', 55, { kind: 'log', color: '#5a4a3a' }),
  blackiron_ore: mat('Blackiron Ore', 65, { kind: 'ore', color: '#4a5075' }),
  hexbloom:      mat('Hexbloom', 58, { kind: 'herb', color: '#ff7ab0' }),
  raw_ash_carp:  mat('Raw Ash Carp', 60, { kind: 'fish', color: '#b0a090' }),
  king_tusk:     mat('Goblin King Tusk', 400, { kind: 'tooth' }, { rare: true, log: true, desc: "Needed for every Warcamp weapon. Grubnak's own tusk." }),
  cooked_bog_pike: thing('food', 'Cooked Bog Pike', 60, { kind: 'fish', color: '#b8803a' }, { heal: 36, mana: 32, sell: 32 }),
  cooked_ash_carp: thing('food', 'Cooked Ash Carp', 110, { kind: 'fish', color: '#d08a3a' }, { heal: 50, mana: 46, sell: 60 }),
  steel_axe:   thing('tool', 'Steel Axe', 420, { kind: 'axe', head: '#dfe8f2' }, { tool: 'axe', power: 2 }),
  steel_pick:  thing('tool', 'Steel Pickaxe', 420, { kind: 'pick', head: '#dfe8f2' }, { tool: 'pick', power: 2 }),

  pit_laurel:  mat('Pit Champion Laurel', 500, { kind: 'gem', color: '#ffd23f' }, { rare: true, log: true, desc: 'Awarded for beating Velka in the Greyhaven Arena.' }),
  pit_warbrand: mat('Pit Warchief Brand', 1200, { kind: 'gem', color: '#ff6b35' }, { rare: true, log: true, desc: "Awarded for beating Thrag in the Brindlewick Pit." }),
  brood_sigil: thing('quest', 'Sigil of the Nest', 0, { kind: 'sigil' }, { noSell: true, desc: 'Proof you felled the Broodmother.' }),
};

// The three Broodmother armour sets: [slot, name part, hide, defence/accuracy/power per style]
export const BROOD_PIECES = [
  ['head', ['Broodplate Helm', 'Broodstalker Hood', 'Broodweave Cowl'], 2, [[14, 0, 1], [9, 3, 2], [6, 3, 2]]],
  ['body', ['Broodplate Cuirass', 'Broodstalker Jerkin', 'Broodweave Robe'], 4, [[28, 0, 3], [18, 5, 3], [12, 6, 4]]],
  ['legs', ['Broodplate Greaves', 'Broodstalker Chaps', 'Broodweave Skirt'], 3, [[20, 0, 2], [13, 4, 2], [9, 4, 3]]],
  ['feet', ['Broodplate Sabatons', 'Broodstalker Boots', 'Broodweave Slippers'], 1, [[11, 0, 1], [7, 2, 1], [4, 2, 1]]],
  ['hands', ['Broodplate Gauntlets', 'Broodstalker Gloves', 'Broodweave Gloves'], 1, [[8, 0, 2], [5, 3, 2], [3, 3, 2]]],
];
export const BROOD_SETS = [['melee', 'brood_melee', '#4a2a5e', '#ff8a3c', 'brood_plate', 10], ['ranged', 'brood_range', '#3f5a3a', '#c14bff', 'brood_leather', 5], ['magic', 'brood_magic', '#5a2a86', '#ff7af0', 'brood_robe', 5]];
BROOD_SETS.forEach(([style, key, color, trim, shape, req], s) => {
  for (const [slot, names, , stats] of BROOD_PIECES) ITEMS[`${key}_${slot}`] = gear(slot, style, names[s], stats[s], req, color, trim, shape, { log: true });
});

// Mana from cloth gear and magic jewellery.
for (const [id, mana, regen] of [['cloth_hood', 5, 0.2], ['cloth_robe', 10, 0.4], ['cloth_skirt', 7, 0.3], ['cloth_shoes', 3, 0.1], ['cloth_gloves', 3, 0.1],
  ['sage_amulet', 10, 0.5], ['mind_ring', 6, 0.3], ['rune_bangle', 8, 0.4], ['apprentice_staff', 4, 0], ['ember_staff', 8, 0.3], ['eye_broodmother', 20, 1],
  ['brood_magic_head', 10, 0.4], ['brood_magic_body', 20, 0.8], ['brood_magic_legs', 14, 0.6], ['brood_magic_feet', 6, 0.3], ['brood_magic_hands', 6, 0.3]]) {
  Object.assign(ITEMS[id], { mana, regen });
}

// ---- Capes: the Broodmother drops a tier 10 cape, Grubnak a tier 20 one.
ITEMS.brood_cape = gear('cape', null, "Broodmother's Shroud", [10, 3, 3], 10, '#3a2050', '#c14bff', 'cape', { log: true, desc: 'Spun from the Broodmother\'s own silk. Tier 10.' });
ITEMS.goblin_king_cape = gear('cape', null, "Goblin King's Mantle", [22, 6, 6], 20, '#8a1f2a', '#ffd23f', 'cape', { log: true, desc: 'Stitched from a warlord\'s banner. Tier 20.' });

// ---- Tier 10 garrison kit, sold in Brindlewick. Weaker than the Broodmother sets and not craftable.
const scaled = (stats, k) => stats.map((v) => (v ? Math.max(1, Math.round(v * k)) : 0));
export const GARRISON_SETS = [['melee', 'steel', ['Steel Helm', 'Steel Cuirass', 'Steel Greaves', 'Steel Boots', 'Steel Gauntlets'], '#9fb0c4', '#4a90d9', 'plate'],
  ['ranged', 'ranger', ['Ranger Cap', 'Ranger Jerkin', 'Ranger Chaps', 'Ranger Boots', 'Ranger Gloves'], '#5d7a3a', '#d9c27a', 'leather'],
  ['magic', 'adept', ['Adept Hood', 'Adept Robe', 'Adept Leggings', 'Adept Slippers', 'Adept Gloves'], '#3f6ab0', '#f0e0a0', 'robe']];
// ---- Tier 15 (Mudfang Mire) and tier 20 (Grimtooth Warcamp) crafted sets, one per style.
export const GOBLIN_SETS = [
  [15, 1.4, [['melee', 'mire_melee', ['Mirewrought Helm', 'Mirewrought Cuirass', 'Mirewrought Greaves', 'Mirewrought Sabatons', 'Mirewrought Gauntlets'], '#5f8a72', '#d9e8a0', 'plate'],
    ['ranged', 'mire_range', ['Mudhunter Hood', 'Mudhunter Jerkin', 'Mudhunter Chaps', 'Mudhunter Boots', 'Mudhunter Gloves'], '#6a7a3a', '#e0c070', 'leather'],
    ['magic', 'mire_magic', ['Mirehex Cowl', 'Mirehex Robe', 'Mirehex Skirt', 'Mirehex Slippers', 'Mirehex Gloves'], '#3f7a78', '#a0ffe0', 'robe']]],
  [20, 1.9, [['melee', 'war_melee', ['Warcamp Greathelm', 'Warcamp Breastplate', 'Warcamp Greaves', 'Warcamp Sabatons', 'Warcamp Gauntlets'], '#4a4f6a', '#ff9a3c', 'war_plate'],
    ['ranged', 'war_range', ['Warhunter Hood', 'Warhunter Jerkin', 'Warhunter Chaps', 'Warhunter Boots', 'Warhunter Gloves'], '#8a4a2a', '#ffd070', 'war_leather'],
    ['magic', 'war_magic', ['Hexbanner Cowl', 'Hexbanner Robe', 'Hexbanner Skirt', 'Hexbanner Slippers', 'Hexbanner Gloves'], '#8a2a5a', '#ff7ab0', 'war_robe']]],
];
BROOD_PIECES.forEach(([slot, , , stats], i) => {
  GARRISON_SETS.forEach(([style, key, names, color, trim, shape], s) => { ITEMS[`${key}_${slot}`] = gear(slot, style, names[i], scaled(stats[s], 0.7), 10, color, trim, shape); });
  for (const [level, k, sets] of GOBLIN_SETS) sets.forEach(([style, key, names, color, trim, shape], s) => { ITEMS[`${key}_${slot}`] = gear(slot, style, names[i], scaled(stats[s], level === 20 ? 2.2 : k), level, color, trim, shape, { log: level === 20, ...(level === 20 ? { desc: "Forged only from Grubnak's tusk. A boss unique: wear the full set and it glows. Tier 20." } : {}) }); });
});
Object.assign(ITEMS, {
  steel_sword: weapon('melee', 'Steel Longsword', 600, 20, 17, 2150, 10, { kind: 'sword', blade: '#cfd8e4', hilt: '#4a5a6a' }, { desc: 'Brindlewick garrison steel. Tier 10.' }),
  ranger_bow:  weapon('ranged', "Ranger's Bow", 600, 21, 16, 2050, 10, { kind: 'bow', limb: '#5d7a3a', string: '#f4f0d8' }, { desc: 'Brindlewick garrison issue. Tier 10.' }),
  adept_staff: weapon('magic', "Adept's Staff", 600, 21, 18, 2450, 10, { kind: 'staff', shaft: '#4a3a6a', gem: '#7fb0ff' }, { mana: 12, regen: 0.5, desc: 'Brindlewick garrison issue. Tier 10.' }),
  mire_blade:  weapon('melee', 'Mirewrought Blade', 3000, 34, 30, 2100, 15, { kind: 'sword', blade: '#9ad0b0', hilt: '#3a4a3a' }, { desc: 'Goblin scrap, folded in the bog. Tier 15.' }),
  mire_bow:    weapon('ranged', 'Mudhunter Longbow', 3000, 36, 28, 2000, 15, { kind: 'bow', limb: '#5a6a3a', string: '#e8e0b0' }, { desc: 'Mirewillow limbs. Tier 15.' }),
  mire_staff:  weapon('magic', 'Mirehex Staff', 3000, 36, 32, 2400, 15, { kind: 'staff', shaft: '#2f5a50', gem: '#a0ffe0' }, { mana: 22, regen: 1.2, desc: 'Gloomcap resin glows in its head. Tier 15.' }),
  war_cleaver: weapon('melee', 'Warcamp Cleaver', 9000, 44, 39, 2100, 20, { kind: 'sword', blade: '#5a6080', hilt: '#8a2a2a' }, { desc: 'Blackiron, and a king\'s tusk in the pommel. Tier 20.' }),
  war_bow:     weapon('ranged', 'Warhunter Greatbow', 9000, 46, 36, 2000, 20, { kind: 'bow', limb: '#7a3a1a', string: '#ffd070' }, { desc: 'Ironbark limbs, tusk-tipped. Tier 20.' }),
  war_staff:   weapon('magic', 'Hexbanner Staff', 9000, 46, 41, 2400, 20, { kind: 'staff', shaft: '#4a1a3a', gem: '#ff7ab0' }, { mana: 32, regen: 1.6, desc: 'A war banner and a king\'s tusk. Tier 20.' }),
});
for (const [id, mana, regen] of [['mire_magic_head', 14, 0.5], ['mire_magic_body', 28, 1.1], ['mire_magic_legs', 20, 0.8], ['mire_magic_feet', 8, 0.4], ['mire_magic_hands', 8, 0.4],
  ['war_magic_head', 19, 0.8], ['war_magic_body', 38, 1.5], ['war_magic_legs', 27, 1.1], ['war_magic_feet', 11, 0.6], ['war_magic_hands', 11, 0.6],
  ['adept_head', 7, 0.3], ['adept_body', 14, 0.6], ['adept_legs', 10, 0.4], ['adept_feet', 4, 0.2], ['adept_hands', 4, 0.2]].filter(([id]) => ITEMS[id])) Object.assign(ITEMS[id], { mana, regen });

// Rarity: everything not listed is common.
const RARITIES = {
  uncommon: ['iron_sword', 'hunter_bow', 'ember_staff', 'iron_helm', 'iron_body', 'iron_legs', 'iron_boots', 'iron_gauntlets', 'iron_shield', 'iron_axe', 'iron_pick',
    'might_ring', 'keen_ring', 'mind_ring', 'apprentice_orb', 'apprentice_tome', 'dusk_log', 'iron_ore', 'nightbloom', 'raw_mire_eel', 'cooked_mire_eel', 'venom_sac'],
  rare: ['war_bracelet', 'archer_bracer', 'rune_bangle', 'fang_amulet', 'hunter_amulet', 'sage_amulet', 'ember_orb', 'grimoire', 'rough_gem'],
  epic: ['storm_orb', 'brood_hide', 'brood_sigil'],
  legendary: ['brood_leg', 'brood_fang', 'brood_eye', 'brood_web', 'king_tusk', 'pit_laurel', 'pit_warbrand'],
  unique: ['brood_cape', 'goblin_king_cape', 'broodfang_blade', 'eye_broodmother', 'widowstring_bow', ...Object.keys(ITEMS).filter((id) => /^brood_(melee|range|magic)_/.test(id))],
};
const tierRarity = (rarity, test) => { for (const id of Object.keys(ITEMS)) if (test.test(id)) (RARITIES[rarity] ||= []).push(id); };
RARITIES.uncommon.push('steel_sword', 'ranger_bow', 'adept_staff', 'steel_axe', 'steel_pick', 'goblin_hide', 'goblin_scrap', 'goblin_rags', 'goblin_tooth', 'mire_log', 'bogiron_ore', 'gloomcap', 'raw_bog_pike', 'cooked_bog_pike');
tierRarity('uncommon', /^(steel|ranger|adept)_(head|body|legs|feet|hands)$/);
RARITIES.rare.push('mire_blade', 'mire_bow', 'mire_staff', 'hobgoblin_plate', 'hobgoblin_hide', 'warbanner_cloth', 'ironbark_log', 'blackiron_ore', 'hexbloom', 'raw_ash_carp', 'cooked_ash_carp');
tierRarity('rare', /^mire_(melee|range|magic)_/);
tierRarity('unique', /^war_(melee|range|magic)_/);
RARITIES.unique.push('war_cleaver', 'war_bow', 'war_staff');
for (const item of Object.values(ITEMS)) item.rarity = 'common';
for (const [rarity, ids] of Object.entries(RARITIES)) for (const id of ids) ITEMS[id].rarity = rarity;

for (const [id, item] of Object.entries(ITEMS)) {
  item.id = id;
  if (item.type === 'tool') item.slot = item.tool; // tools have their own gear slots
  item.sell ??= item.type === 'quest' ? 0 : Math.floor(item.value * 0.4);
}

// Boss gear glows on the hero, and boss weapons shed particles. The glow takes the piece's trim (or accent) colour.
for (const [id, it] of Object.entries(ITEMS)) {
  const boss = /^(brood_(melee|range|magic)_|war_)/.test(id) || ['brood_cape', 'goblin_king_cape', 'broodfang_blade', 'eye_broodmother', 'widowstring_bow'].includes(id);
  if (boss && it.look) it.look.glow = it.look.trim || it.look.accent || it.look.gem || '#ffd23f';
}

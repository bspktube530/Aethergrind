// type: weapon | armor | ammo | tool | food | resource | quest
// value = shop buy price. sell = what a merchant pays (default 40% of value).
// look / icon are read by render/sprites.js and render/icons.js.
const weapon = (style, name, value, accuracy, power, speed, level, look, extra = {}) =>
  ({ name, type: 'weapon', slot: 'weapon', style, value, accuracy, power, speed,
     req: level > 1 ? { [style === 'melee' ? 'attack' : style]: level } : {},
     look, icon: look, twoHanded: style !== 'melee', ...extra });
const armor = (slot, name, value, def, level, color, trim) =>
  ({ name, type: 'armor', slot, value, def, req: level > 1 ? { defence: level } : {},
     look: { color, trim }, icon: { kind: slot, color, trim } });
const thing = (type, name, value, icon, extra = {}) => ({ name, type, value, icon, ...extra });

export const ITEMS = {
  rusty_sword: weapon('melee', 'Rusty Sword', 15, 6, 5, 2200, 1, { kind: 'sword', blade: '#a8866a', hilt: '#6b4a2f' }, { desc: 'Seen better centuries.' }),
  iron_sword:  weapon('melee', 'Greyhaven Sword', 180, 14, 13, 2200, 5, { kind: 'sword', blade: '#d5dde6', hilt: '#8a5a2b' }, { desc: 'Honest town steel.' }),
  ash_bow:     weapon('ranged', 'Ashwood Shortbow', 40, 8, 6, 2100, 1, { kind: 'bow', limb: '#b07a3e', string: '#eeeeee' }, { desc: 'A light training bow.' }),
  hunter_bow:  weapon('ranged', "Hunter's Longbow", 190, 16, 13, 2400, 5, { kind: 'bow', limb: '#6f4a2a', string: '#f4f0d8' }, { desc: 'Draws deep and hits hard.' }),
  apprentice_staff: weapon('magic', 'Apprentice Staff', 45, 8, 7, 2500, 1, { kind: 'staff', shaft: '#8b5e3c', gem: '#5ad1ff' }, { desc: 'Hums with its own power.' }),
  ember_staff: weapon('magic', 'Ember Staff', 210, 16, 15, 2500, 5, { kind: 'staff', shaft: '#5b3a35', gem: '#ff9a3c' }, { desc: 'Warm to the touch.' }),

  broodfang_blade: weapon('melee', 'Broodfang Blade', 1500, 26, 22, 2100, 5, { kind: 'fang', blade: '#f3ead0', hilt: '#2a1f33', accent: '#9dff6a' }, { rare: true, sell: 600, desc: "Carved from the Broodmother's own fang. Venom still beads along its curve." }),
  eye_broodmother: weapon('magic', 'Eye of the Broodmother', 1500, 28, 24, 2400, 5, { kind: 'eyestaff', shaft: '#2b2030', gem: '#ff3df2' }, { rare: true, sell: 600, desc: 'It blinks when you are not looking.' }),
  widowstring_bow: weapon('ranged', 'Widowstring Bow', 1500, 28, 21, 2000, 5, { kind: 'widowbow', limb: '#3a2a4e', string: '#b8ff5c' }, { rare: true, sell: 600, desc: 'Chitin limbs, fang tips and a string of living silk.' }),

  leather_cap:  armor('head', 'Leather Cap', 30, 4, 1, '#9b6b3f', '#6d4627'),
  leather_vest: armor('body', 'Leather Vest', 60, 8, 1, '#9b6b3f', '#6d4627'),
  leather_legs: armor('legs', 'Leather Trousers', 45, 6, 1, '#7d5634', '#54381f'),
  plank_shield: armor('shield', 'Plank Shield', 35, 5, 1, '#a9743f', '#5f3f22'),
  leather_boots: armor('feet', 'Leather Boots', 25, 3, 1, '#8a5a34', '#5a3a20'),
  iron_boots:   armor('feet', 'Iron Boots', 120, 7, 5, '#aab4c2', '#c9a24b'),
  iron_helm:    armor('head', 'Iron Helm', 140, 9, 5, '#aab4c2', '#c9a24b'),
  iron_body:    armor('body', 'Iron Cuirass', 300, 18, 5, '#aab4c2', '#c9a24b'),
  iron_legs:    armor('legs', 'Iron Greaves', 220, 13, 5, '#8d97a6', '#c9a24b'),
  iron_shield:  armor('shield', 'Iron Kite Shield', 190, 11, 5, '#8d97a6', '#b23a48'),

  bronze_axe:  thing('tool', 'Bronze Axe', 20, { kind: 'axe', head: '#c98a4b' }, { tool: 'axe', power: 0 }),
  iron_axe:    thing('tool', 'Iron Axe', 160, { kind: 'axe', head: '#c9d2dd' }, { tool: 'axe', power: 1 }),
  bronze_pick: thing('tool', 'Bronze Pickaxe', 20, { kind: 'pick', head: '#c98a4b' }, { tool: 'pick', power: 0 }),
  iron_pick:   thing('tool', 'Iron Pickaxe', 160, { kind: 'pick', head: '#c9d2dd' }, { tool: 'pick', power: 1 }),
  fishing_rod: thing('tool', 'Fishing Rod', 15, { kind: 'rod' }, { tool: 'rod', power: 0 }),

  arrow:       thing('ammo', 'Ash Arrows', 2, { kind: 'arrow' }, { sell: 0 }),
  spark_shard: thing('ammo', 'Spark Shard', 3, { kind: 'shard', color: '#7fdcff' }, { sell: 1, desc: 'Magic no longer needs these. A merchant will take them.' }),

  bread:            thing('food', 'Hearth Bread', 8, { kind: 'bread' }, { heal: 8, sell: 2 }),
  cooked_silverfin: thing('food', 'Cooked Silverfin', 16, { kind: 'fish', color: '#d98b45' }, { heal: 12, sell: 9 }),
  cooked_mire_eel:  thing('food', 'Cooked Mire Eel', 34, { kind: 'fish', color: '#8a6a3a' }, { heal: 22, sell: 22 }),

  burnt_fish:    thing('resource', 'Burnt Fish', 2, { kind: 'fish', color: '#3a3330' }, { sell: 1 }),
  ash_log:       thing('resource', 'Ashwood Log', 8, { kind: 'log', color: '#b98a55' }, { sell: 4 }),
  dusk_log:      thing('resource', 'Duskoak Log', 22, { kind: 'log', color: '#8a5a8a' }, { sell: 11 }),
  copper_ore:    thing('resource', 'Copper Ore', 10, { kind: 'ore', color: '#e08a4a' }, { sell: 5 }),
  tin_ore:       thing('resource', 'Tin Ore', 10, { kind: 'ore', color: '#dfe6ee' }, { sell: 5 }),
  iron_ore:      thing('resource', 'Iron Ore', 28, { kind: 'ore', color: '#c0604a' }, { sell: 14 }),
  raw_silverfin: thing('resource', 'Raw Silverfin', 12, { kind: 'fish', color: '#b7d8e8' }, { sell: 6 }),
  raw_mire_eel:  thing('resource', 'Raw Mire Eel', 28, { kind: 'fish', color: '#6f9a6a' }, { sell: 14 }),
  meadowleaf:    thing('resource', 'Meadowleaf', 12, { kind: 'herb', color: '#8ee06a' }, { sell: 6 }),
  nightbloom:    thing('resource', 'Nightbloom', 32, { kind: 'herb', color: '#c08bff' }, { sell: 16 }),
  spider_silk:   thing('resource', 'Spider Silk', 20, { kind: 'silk' }, { sell: 10 }),
  spider_fang:   thing('resource', 'Spider Fang', 16, { kind: 'tooth' }, { sell: 8 }),
  venom_sac:     thing('resource', 'Venom Sac', 48, { kind: 'sac' }, { sell: 24 }),

  brood_sigil: thing('quest', 'Sigil of the Nest', 0, { kind: 'sigil' }, { noSell: true, desc: 'Proof you felled the Broodmother.' }),
};
for (const [id, item] of Object.entries(ITEMS)) {
  item.id = id;
  item.sell ??= item.type === 'quest' ? 0 : Math.floor(item.value * 0.4);
}

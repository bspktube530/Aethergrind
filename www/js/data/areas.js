const at = (id, x) => ({ id, x });
export const AREAS = {
  greyhaven: {
    name: 'Greyhaven', blurb: 'Town · shops and quests', width: 2150,
    waypoints: [{ id: 'greyhaven', name: 'Greyhaven Square', x: 115 }], theme: 'town', safe: true,
    objects: [at('board', 1340), at('stash', 1950)],
    exits: [{ x: 2090, to: 'woods', spawnX: 110, label: 'Whispering Woods' }],
    npcs: [at('guide', 260), at('merchant', 490), at('smith', 700), at('fletcher', 910), at('arcanist', 1120), at('trainer', 1560), at('crafter', 1760)],
    nodes: [at('cookfire', 375)], monsters: [],
  },
  woods: {
    name: 'Whispering Woods', blurb: 'Levels 1–6 · gathering', width: 3300,
    waypoints: [{ id: 'woods', name: 'Woods Crossing', x: 1540 }], theme: 'forest',
    exits: [{ x: 45, to: 'greyhaven', spawnX: 2020, label: 'Greyhaven' }, { x: 3255, to: 'nest', spawnX: 110, label: "Webwalker's Nest" }],
    npcs: [],
    nodes: [
      // west clearing: a grove, a herb meadow and two ore outcrops
      at('ash_tree', 200), at('ash_tree', 292), at('ash_tree', 372), at('ash_tree', 470), at('ash_tree', 556),
      at('meadow_herb', 700), at('meadow_herb', 762), at('meadow_herb', 826),
      at('copper_rock', 940), at('copper_rock', 1020), at('tin_rock', 1120), at('tin_rock', 1200),
      // east lake and wood
      at('silver_spot', 2420), at('silver_spot', 2508), at('silver_spot', 2596),
      at('ash_tree', 2740), at('ash_tree', 2826), at('ash_tree', 2918), at('meadow_herb', 3030), at('meadow_herb', 3094), at('copper_rock', 3170),
    ],
    monsters: [at('young_spider', 1300), at('young_spider', 1390), at('young_spider', 1690), at('young_spider', 1790), at('forest_spider', 1950), at('forest_spider', 2060), at('forest_spider', 2170), at('forest_spider', 2280)],
  },
  nest: {
    name: "Webwalker's Nest", blurb: 'Levels 11+ · boss', width: 3200,
    waypoints: [{ id: 'nest_edge', name: 'Nest Threshold', x: 340 }, { id: 'nest_lair', name: 'Lair Approach', x: 2670 }], theme: 'nest',
    exits: [{ x: 45, to: 'woods', spawnX: 3190, label: 'Whispering Woods' }],
    npcs: [],
    nodes: [at('dusk_tree', 200), at('dusk_tree', 290), at('dusk_tree', 384), at('night_herb', 540), at('night_herb', 604), at('night_herb', 668),
      at('iron_rock', 1550), at('iron_rock', 1632), at('iron_rock', 1716), at('eel_spot', 1860), at('eel_spot', 1948), at('eel_spot', 2036)],
    monsters: [at('webland_spider', 850), at('webland_spider', 1000), at('webland_spider', 1300), at('broodkeeper', 2250), at('broodkeeper', 2500), at('broodmother', 2980)],
  },
};
for (const [id, a] of Object.entries(AREAS)) Object.assign(a, { id, region: 'greyhaven', objects: a.objects || [] });

export const MAP_ORDER = ['greyhaven', 'woods', 'nest']; // left (west) to right (east)
export const WAYPOINTS = Object.values(AREAS).flatMap((a) => a.waypoints.map((w) => ({ ...w, area: a.id })));

const at = (id, x) => ({ id, x });
export const AREAS = {
  greyhaven: {
    name: 'Greyhaven', blurb: 'Town · shops and quests', width: 1900,
    waypoints: [{ id: 'greyhaven', name: 'Greyhaven Square', x: 115 }], theme: 'town', safe: true,
    exits: [{ x: 1840, to: 'woods', spawnX: 110, label: 'Whispering Woods' }],
    npcs: [at('guide', 260), at('merchant', 490), at('smith', 700), at('fletcher', 910), at('arcanist', 1120), at('warden', 1340), at('trainer', 1560)],
    nodes: [at('cookfire', 375)], monsters: [],
  },
  woods: {
    name: 'Whispering Woods', blurb: 'Levels 1–6 · gathering', width: 2900,
    waypoints: [{ id: 'woods', name: 'Woods Crossing', x: 1540 }], theme: 'forest',
    exits: [{ x: 45, to: 'greyhaven', spawnX: 1780, label: 'Greyhaven' }, { x: 2855, to: 'nest', spawnX: 110, label: "Webwalker's Nest" }],
    npcs: [],
    nodes: [at('ash_tree', 250), at('ash_tree', 380), at('meadow_herb', 520), at('copper_rock', 900), at('tin_rock', 1010), at('silver_spot', 1430), at('ash_tree', 1850), at('meadow_herb', 2120), at('copper_rock', 2440), at('tin_rock', 2540)],
    monsters: [at('young_spider', 650), at('young_spider', 780), at('young_spider', 1180), at('young_spider', 1280), at('forest_spider', 1650), at('forest_spider', 1990), at('forest_spider', 2280), at('forest_spider', 2700)],
  },
  nest: {
    name: "Webwalker's Nest", blurb: 'Levels 11+ · boss', width: 3200,
    waypoints: [{ id: 'nest_edge', name: 'Nest Threshold', x: 340 }, { id: 'nest_lair', name: 'Lair Approach', x: 2670 }], theme: 'nest',
    exits: [{ x: 45, to: 'woods', spawnX: 2790, label: 'Whispering Woods' }],
    npcs: [],
    nodes: [at('dusk_tree', 250), at('night_herb', 640), at('iron_rock', 1090), at('eel_spot', 1560), at('dusk_tree', 2020), at('iron_rock', 2240)],
    monsters: [at('webland_spider', 450), at('webland_spider', 860), at('webland_spider', 1310), at('broodkeeper', 1800), at('broodkeeper', 2450), at('broodmother', 2980)],
  },
};
for (const [id, a] of Object.entries(AREAS)) a.id = id;

export const MAP_ORDER = ['greyhaven', 'woods', 'nest']; // left (west) to right (east)
export const WAYPOINTS = Object.values(AREAS).flatMap((a) => a.waypoints.map((w) => ({ ...w, area: a.id })));

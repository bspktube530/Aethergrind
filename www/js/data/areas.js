import { ARENAS, arenaRoster } from './arenas.js';
const at = (id, x) => ({ id, x });
export const AREAS = {
  greyhaven: {
    name: 'Greyhaven', blurb: 'Town · shop, crafter and quests', width: 1400,
    waypoints: [{ id: 'greyhaven', name: 'Greyhaven Square', x: 115 }], theme: 'town', safe: true,
    objects: [at('stash', 1010), at('board', 1130)],
    exits: [{ x: 45, to: 'arena', spawnX: 550, label: 'Greyhaven Arena', confirm: 'greyhaven_arena' }, { x: 1340, to: 'woods', spawnX: 110, label: 'Whispering Woods' }],
    npcs: [at('guide', 260), at('merchant', 560), at('crafter', 800)],
    nodes: [at('cookfire', 395)], monsters: [],
  },
  woods: {
    name: 'Whispering Woods', blurb: 'Levels 1–6 · gathering', width: 3300,
    waypoints: [{ id: 'woods', name: 'Woods Crossing', x: 1540 }], theme: 'forest',
    exits: [{ x: 45, to: 'greyhaven', spawnX: 1290, label: 'Greyhaven' }, { x: 3255, to: 'nest', spawnX: 110, label: "Webwalker's Nest" }],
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
    name: "Webwalker's Nest", blurb: 'Levels 11+ · boss', width: 3500,
    waypoints: [{ id: 'nest_edge', name: 'Nest Threshold', x: 340 }, { id: 'nest_lair', name: 'Lair Approach', x: 2670 }], theme: 'nest',
    exits: [{ x: 45, to: 'woods', spawnX: 3190, label: 'Whispering Woods' }],
    npcs: [],
    nodes: [at('dusk_tree', 200), at('dusk_tree', 290), at('dusk_tree', 384), at('night_herb', 540), at('night_herb', 604), at('night_herb', 668),
      at('iron_rock', 1550), at('iron_rock', 1632), at('iron_rock', 1716), at('eel_spot', 1860), at('eel_spot', 1948), at('eel_spot', 2036)],
    monsters: [at('webland_spider', 850), at('webland_spider', 1000), at('webland_spider', 1300), at('broodkeeper', 2250), at('broodkeeper', 2500), at('broodmother', 2980)],
  },
arena: {
    name: 'Greyhaven Arena', blurb: 'Arena · 10 waves · no escape until you win', width: 1100, theme: 'arena', noEscape: true,
    waypoints: [], objects: [], exits: [], npcs: [], nodes: [], monsters: [], arena: 'greyhaven_arena',
  },
  brindlewick: {
    name: 'Brindlewick', blurb: 'Town · shop, crafter, quests and the Pit', width: 1700, region: 'brindlewick', requires: 'arena_trial',
    waypoints: [{ id: 'brindlewick', name: 'Brindlewick Gate', x: 330 }], theme: 'frontier', safe: true,
    objects: [at('stash', 1330), at('board', 1450)],
    exits: [{ x: 170, to: 'pit', spawnX: 550, label: 'Brindlewick Pit', confirm: 'brindlewick_pit', dir: 'left' },
      { x: 1655, to: 'mire', spawnX: 110, label: 'Mudfang Mire' }],
    npcs: [at('crafter2', 520), at('guide2', 860), at('merchant2', 1130)],
    nodes: [at('cookfire', 700)], monsters: [],
  },
  pit: {
    name: 'Brindlewick Pit', blurb: 'Arena · 9 waves · no escape until you win', width: 1100, theme: 'pit', noEscape: true, region: 'brindlewick', requires: 'arena_trial',
    waypoints: [], objects: [], exits: [], npcs: [], nodes: [], monsters: [], arena: 'brindlewick_pit',
  },
  mire: {
    name: 'Mudfang Mire', blurb: 'Levels 15+ · goblins and elites', width: 3300, region: 'brindlewick', requires: 'arena_trial',
    waypoints: [{ id: 'mire', name: 'Mire Causeway', x: 1540 }], theme: 'bog',
    exits: [{ x: 45, to: 'brindlewick', spawnX: 1590, label: 'Brindlewick' }, { x: 3255, to: 'warcamp', spawnX: 110, label: 'Grimtooth Warcamp' }],
    npcs: [],
    nodes: [
      at('mire_tree', 200), at('mire_tree', 292), at('mire_tree', 372), at('mire_tree', 470), at('mire_tree', 556),
      at('gloom_herb', 700), at('gloom_herb', 762), at('gloom_herb', 826),
      at('bog_rock', 940), at('bog_rock', 1020), at('bog_rock', 1120), at('bog_rock', 1200),
      at('pike_spot', 2420), at('pike_spot', 2508), at('pike_spot', 2596),
      at('mire_tree', 2740), at('mire_tree', 2826), at('mire_tree', 2918), at('gloom_herb', 3030), at('gloom_herb', 3094), at('bog_rock', 3170),
    ],
    monsters: [at('goblin', 1260), at('goblin', 1350), at('goblin', 1660), at('goblin', 1760), at('goblin', 1900), at('goblin', 2000), at('goblin', 2100),
      at('goblin_elite', 2230), at('goblin_elite', 2310), at('goblin_elite', 2990), at('goblin_elite', 3090)],
  },
  warcamp: {
    name: 'Grimtooth Warcamp', blurb: 'Levels 20+ · hobgoblins · boss', width: 3300, region: 'brindlewick', requires: 'arena_trial',
    waypoints: [{ id: 'warcamp_gate', name: 'Warcamp Gate', x: 340 }, { id: 'warcamp_throne', name: 'Throne Approach', x: 2650 }], theme: 'warcamp',
    exits: [{ x: 45, to: 'mire', spawnX: 3190, label: 'Mudfang Mire' }],
    npcs: [],
    nodes: [at('iron_bark', 200), at('iron_bark', 290), at('iron_bark', 384), at('hex_herb', 540), at('hex_herb', 604), at('hex_herb', 668),
      at('black_rock', 1550), at('black_rock', 1632), at('black_rock', 1716), at('carp_spot', 1860), at('carp_spot', 1948), at('carp_spot', 2036)],
    monsters: [at('hobgoblin', 850), at('hobgoblin', 1000), at('hobgoblin', 1150), at('hobgoblin', 1300), at('hobgoblin', 2250), at('hobgoblin', 2400), at('hobgoblin', 2520), at('goblin_king', 2980)],
  },
};
for (const [id, a] of Object.entries(AREAS)) Object.assign(a, { id, region: a.region || 'greyhaven', objects: a.objects || [], roster: a.arena ? arenaRoster(ARENAS[a.arena]) : [...new Set(a.monsters.map((m) => m.id))] });

// Each region's town: where you wake after falling and where its portal leads.
export const homeTown = (area) => { const town = Object.values(AREAS).find((a) => a.safe && !a.arena && a.region === (area?.region || 'greyhaven')) || AREAS.greyhaven; return { area: town.id, x: town.waypoints[0].x }; };
export const MAP_ORDER = ['arena', 'greyhaven', 'woods', 'nest', 'pit', 'brindlewick', 'mire', 'warcamp'];
// Areas behind an unfinished quest are greyed out on the map and their gates stay shut.
export const isLocked = (state, area) => !!area.requires && !state.quests?.[area.requires]?.done; // left (west) to right (east)
export const WAYPOINTS = Object.values(AREAS).flatMap((a) => a.waypoints.map((w) => ({ ...w, area: a.id })));

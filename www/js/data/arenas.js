// Arenas: wave fights you cannot leave until you win. Everything is data, so a new arena is a new entry here
// plus an area in data/areas.js. Monsters in an arena never respawn and drop nothing; the chest at the end
// rolls their drop tables instead (chestRolls rolls per monster slain).
const wave = (...mobs) => mobs.map(([id, n]) => ({ id, n }));
export const ARENAS = {
  greyhaven_arena: {
    id: 'greyhaven_arena', area: 'arena', name: 'Greyhaven Arena', region: 'greyhaven', renown: 1000, chestRolls: 2,
    quest: 'arena_trial', returnTo: { area: 'greyhaven', x: 95 }, rewardGold: 600,
    waves: [
      wave(['pit_spiderling', 3]), wave(['pit_spiderling', 4]), wave(['pit_spiderling', 3], ['pit_stalker', 1]), wave(['pit_stalker', 3]),
      wave(['pit_stalker', 3], ['pit_spiderling', 3]), wave(['pit_broodguard', 1], ['pit_stalker', 3]), wave(['pit_broodguard', 2], ['pit_stalker', 2]),
      wave(['pit_broodguard', 3], ['pit_spiderling', 3]), wave(['pit_broodguard', 4], ['pit_stalker', 2]), wave(['arena_champion', 1], ['pit_broodguard', 2]),
    ],
  },
  brindlewick_pit: {
    id: 'brindlewick_pit', area: 'pit', name: 'Brindlewick Pit', region: 'brindlewick', renown: 1000, chestRolls: 2,
    quest: 'pit_trial', returnTo: { area: 'brindlewick', x: 230 }, rewardGold: 3000,
    waves: [
      wave(['pit_goblin', 3]), wave(['pit_goblin', 5]), wave(['pit_goblin', 4], ['pit_hobgoblin', 1]), wave(['pit_hobgoblin', 2], ['pit_goblin', 3]),
      wave(['pit_hobgoblin', 3], ['pit_goblin', 3]), wave(['pit_hobgoblin', 4], ['pit_goblin', 2]), wave(['pit_hobgoblin', 4], ['pit_goblin', 4]),
      wave(['pit_hobgoblin', 5], ['pit_goblin', 4]), wave(['arena_warchief', 1], ['pit_hobgoblin', 2], ['pit_goblin', 2]),
    ],
  },
};
export const arenaRoster = (arena) => [...new Set(arena.waves.flatMap((w) => w.map((m) => m.id)))];
export const arenaByArea = (areaId) => Object.values(ARENAS).find((a) => a.area === areaId) || null;

// Templates for the random quests pinned to the quest board.
// tier: 1 always, 2 and 3 unlock with reputation. art picks the drawing on the paper.
const q = (tier, type, target, min, max, art, title, gold, rep) => ({ tier, type, target, min, max, art, title, gold, rep });
export const BOARD = [
  q(1, 'collect', 'meadowleaf', 6, 12, 'herb', 'Herbs for the healers', 60, 110),
  q(1, 'collect', 'ash_log', 6, 12, 'log', 'Timber for the palisade', 60, 110),
  q(1, 'collect', 'copper_ore', 5, 10, 'ore', 'Copper for the forge', 60, 110),
  q(1, 'collect', 'tin_ore', 5, 10, 'ore', 'Tin for the forge', 60, 110),
  q(1, 'collect', 'raw_silverfin', 5, 10, 'fish', 'Fish for supper', 65, 120),
  q(1, 'collect', 'spider_silk', 6, 12, 'silk', 'Silk for bowstrings', 80, 130),
  q(1, 'kill', 'young_spider', 6, 12, 'spider', 'Hatchling trouble', 55, 100),
  q(1, 'kill', 'forest_spider', 4, 8, 'spider', 'Clear the far trail', 100, 170),
  q(2, 'collect', 'nightbloom', 8, 14, 'herb', 'Night-blooming remedy', 220, 340),
  q(2, 'collect', 'dusk_log', 8, 14, 'log', 'Duskoak beams', 220, 340),
  q(2, 'collect', 'iron_ore', 8, 14, 'ore', 'Iron for the watch', 260, 380),
  q(2, 'collect', 'raw_mire_eel', 8, 12, 'fish', 'A feast of eels', 240, 360),
  q(2, 'kill', 'webland_spider', 8, 14, 'spider', 'Webs on the road', 260, 400),
  q(2, 'kill', 'broodkeeper', 3, 6, 'spider', 'The brood guards', 300, 460),
  q(2, 'kill', 'broodmother', 1, 1, 'broodmother', 'Wanted: The Broodmother', 500, 700),
  q(3, 'collect', 'iron_ore', 25, 40, 'ore', 'Arm the whole garrison', 800, 900),
  q(3, 'collect', 'nightbloom', 25, 35, 'herb', 'Plague remedy', 750, 900),
  q(3, 'kill', 'broodkeeper', 12, 20, 'spider', 'Break the brood guard', 900, 1100),
  q(3, 'kill', 'broodmother', 3, 4, 'broodmother', 'Wanted: end her brood', 1800, 1800),
];

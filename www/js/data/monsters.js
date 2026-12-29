// A new spider is a new entry here plus a spawn in data/areas.js.
// drops are independent rolls; chance is a probability from 0 to 1 (0.01 = 1%).
// The Bestiary reads this same table, so what it shows is what gets rolled.
const d = (item, chance, min = 1, max = min) => ({ item, chance, qty: [min, max] });

export const MONSTERS = {
  young_spider: {
    name: 'Young Forest Spider', level: 2, hp: 12, maxHit: 2, accuracy: 2, defence: 1, speed: 2600,
    respawn: 5000, xp: 12, gold: [1, 4], look: { scale: 0.65, body: '#8a6a45', accent: '#e8c27a', eye: '#ff5a4a' },
    drops: [
      d('spider_silk', 0.45), d('spider_fang', 0.2), d('spider_hide', 0.3), d('ash_log', 0.15), d('copper_ore', 0.15), d('tin_ore', 0.15), d('meadowleaf', 0.15), d('arrow', 0.2, 3, 8), d('bread', 0.08),
    ],
  },
  forest_spider: {
    name: 'Forest Spider', level: 6, hp: 26, maxHit: 4, accuracy: 8, defence: 4, speed: 2500,
    respawn: 8000, xp: 30, gold: [4, 10], look: { scale: 0.95, body: '#4d6b3a', accent: '#b9e06a', eye: '#ffd84a' },
    drops: [
      d('spider_silk', 0.55, 1, 2), d('spider_hide', 0.45, 1, 2), d('spider_fang', 0.3), d('venom_sac', 0.06), d('ash_log', 0.2, 1, 2), d('copper_ore', 0.15, 1, 2), d('tin_ore', 0.15, 1, 2), d('meadowleaf', 0.2, 1, 2), d('rough_gem', 0.04), d('arrow', 0.2, 5, 12),
    ],
  },
  webland_spider: {
    name: 'Webland Spider', level: 11, hp: 46, maxHit: 6, accuracy: 16, defence: 8, speed: 2500,
    respawn: 10000, xp: 70, gold: [9, 20], look: { scale: 1.15, body: '#55507a', accent: '#d9d4ff', eye: '#7affd9' },
    drops: [
      d('spider_silk', 0.7, 1, 3), d('spider_hide', 0.5, 1, 2), d('spider_fang', 0.4), d('venom_sac', 0.2), d('dusk_log', 0.18, 1, 2), d('iron_ore', 0.2, 1, 2), d('nightbloom', 0.12), d('rough_gem', 0.07), d('cooked_silverfin', 0.12), d('arrow', 0.2, 8, 20),
    ],
  },
  broodkeeper: {
    name: 'Broodkeeper Spider', level: 17, hp: 80, maxHit: 8, accuracy: 24, defence: 13, speed: 2900,
    respawn: 18000, xp: 150, gold: [20, 45], look: { scale: 1.55, body: '#6a2a42', accent: '#ff8a3c', eye: '#ffef5a', spikes: true },
    drops: [
      d('spider_silk', 0.85, 2, 4), d('spider_hide', 0.7, 1, 3), d('venom_sac', 0.5, 1, 2), d('spider_fang', 0.5, 1, 2), d('iron_ore', 0.35, 1, 3), d('dusk_log', 0.25, 1, 3), d('rough_gem', 0.14), d('cooked_mire_eel', 0.15),
    ],
  },
  broodmother: {
    name: 'The Broodmother', level: 28, hp: 250, maxHit: 11, accuracy: 28, defence: 9, speed: 2900,
    respawn: 45000, xp: 600, gold: [90, 180], boss: true, aggroRange: 230,
    look: { scale: 2.6, body: '#3a2050', accent: '#c14bff', eye: '#ff2f6d' },
    specials: {
      venom: { name: 'Venom Bite', every: 4, damage: 3, ticks: 4, tickMs: 1500 },
      web:   { name: 'Web Snare', every: 3, telegraph: 1800, damage: 5, stun: 1500 },
      slam:  { name: 'Brood Slam', every: 4, telegraph: 2000, damage: 14, belowHp: 0.5 },
    },
    drops: [
      d('brood_cape', 0.05), d('brood_leg', 0.05), d('brood_fang', 0.03), d('brood_eye', 0.03), d('brood_web', 0.03), d('brood_hide', 0.75, 1, 3),
      d('spider_silk', 1, 4, 8), d('venom_sac', 0.8, 1, 3), d('spider_fang', 0.8, 2, 4), d('rough_gem', 0.4, 1, 2), d('cooked_mire_eel', 0.5, 1, 3),
    ],
  },
};

// ---- Brindlewick region: goblins (look.kind 'goblin' is drawn by drawGoblin)
const goblin = (scale, skin, cloth, weapon, extra = {}) => ({ kind: 'goblin', scale, skin, cloth, weapon, ...extra });
Object.assign(MONSTERS, {
  goblin: {
    name: 'Mudfang Goblin', level: 30, hp: 100, maxHit: 12, accuracy: 36, defence: 20, speed: 2400,
    respawn: 7000, xp: 160, gold: [20, 45], look: goblin(0.85, '#7fa04a', '#6a4a2a', 'club'),
    drops: [
      d('goblin_hide', 0.5, 1, 2), d('goblin_scrap', 0.5, 1, 2), d('goblin_rags', 0.4, 1, 2), d('goblin_tooth', 0.15), d('mire_log', 0.15), d('bogiron_ore', 0.15), d('gloomcap', 0.15), d('cooked_bog_pike', 0.08), d('arrow', 0.2, 10, 25),
    ],
  },
  goblin_elite: {
    name: 'Goblin Elite', level: 38, hp: 170, maxHit: 17, accuracy: 48, defence: 28, speed: 2500,
    respawn: 12000, xp: 280, gold: [40, 90], look: goblin(1.05, '#5f8a3a', '#3f4a5a', 'sword', { helm: '#8d97a6', shield: '#6a4a2a' }),
    drops: [
      d('goblin_hide', 0.7, 1, 3), d('goblin_scrap', 0.6, 1, 3), d('goblin_rags', 0.5, 1, 3), d('goblin_tooth', 0.4, 1, 2), d('bogiron_ore', 0.3, 1, 2), d('mire_log', 0.25, 1, 2), d('gloomcap', 0.25, 1, 2), d('rough_gem', 0.1), d('cooked_bog_pike', 0.12),
    ],
  },
  hobgoblin: {
    name: 'Hobgoblin', level: 48, hp: 280, maxHit: 24, accuracy: 62, defence: 40, speed: 2700,
    respawn: 16000, xp: 450, gold: [80, 160], look: goblin(1.3, '#b0743c', '#4a3a3a', 'axe', { helm: '#5a5f70', plate: '#6a6f80' }),
    drops: [
      d('hobgoblin_plate', 0.5, 1, 2), d('hobgoblin_hide', 0.6, 1, 3), d('warbanner_cloth', 0.45, 1, 3), d('goblin_tooth', 0.3), d('blackiron_ore', 0.35, 1, 3), d('ironbark_log', 0.25, 1, 2), d('hexbloom', 0.25, 1, 2), d('rough_gem', 0.12), d('cooked_ash_carp', 0.12),
    ],
  },
  goblin_king: {
    name: 'Grubnak, the Goblin King', level: 62, hp: 800, maxHit: 32, accuracy: 74, defence: 48, speed: 2800,
    respawn: 60000, xp: 2000, gold: [300, 600], boss: true, aggroRange: 260,
    look: goblin(2.2, '#8a9a3a', '#8a1f2a', 'cleaver', { crown: true, helm: '#c9a24b', plate: '#4a4f6a' }),
    specials: {
      venom: { name: 'Rusty Cleaver', every: 4, damage: 5, ticks: 4, tickMs: 1500 },
      web:   { name: 'Shield Bash', every: 3, telegraph: 1800, damage: 12, stun: 1500 },
      slam:  { name: 'Warcry Smash', every: 4, telegraph: 2000, damage: 30, belowHp: 0.5 },
    },
    drops: [
      d('goblin_king_cape', 0.05), d('king_tusk', 0.08), d('hobgoblin_plate', 1, 2, 4), d('hobgoblin_hide', 1, 2, 4), d('warbanner_cloth', 0.9, 2, 4), d('blackiron_ore', 0.8, 2, 5),
      d('rough_gem', 0.5, 1, 3), d('cooked_ash_carp', 0.5, 1, 3),
    ],
  },

  // ---- Arena monsters. They never respawn and drop nothing on the spot: the arena chest rolls these tables instead.
  pit_spiderling: {
    name: 'Pit Spiderling', counts: 'young_spider', level: 14, hp: 40, maxHit: 5, accuracy: 14, defence: 6, speed: 2500, arena: true,
    respawn: Infinity, xp: 40, gold: [2, 6], look: { scale: 0.8, body: '#6a5a45', accent: '#ffcf5a', eye: '#ff5a4a' },
    drops: [d('spider_silk', 0.6, 1, 2), d('spider_hide', 0.5, 1, 2), d('spider_fang', 0.3), d('ash_log', 0.2), d('copper_ore', 0.2), d('arrow', 0.2, 5, 15)],
  },
  pit_stalker: {
    name: 'Pit Stalker', counts: 'forest_spider', level: 22, hp: 70, maxHit: 8, accuracy: 22, defence: 12, speed: 2500, arena: true,
    respawn: Infinity, xp: 80, gold: [5, 12], look: { scale: 1.1, body: '#4d5a7a', accent: '#d9e4ff', eye: '#7affd9' },
    drops: [d('spider_silk', 0.7, 1, 3), d('spider_hide', 0.6, 1, 2), d('venom_sac', 0.2), d('dusk_log', 0.25, 1, 2), d('iron_ore', 0.3, 1, 2), d('nightbloom', 0.2), d('rough_gem', 0.06)],
  },
  pit_broodguard: {
    name: 'Pit Broodguard', counts: 'webland_spider', level: 30, hp: 120, maxHit: 11, accuracy: 30, defence: 18, speed: 2800, arena: true,
    respawn: Infinity, xp: 150, gold: [12, 28], look: { scale: 1.5, body: '#6a2a42', accent: '#ffb03c', eye: '#ffef5a', spikes: true },
    drops: [d('spider_silk', 0.8, 2, 4), d('spider_hide', 0.7, 1, 3), d('venom_sac', 0.5, 1, 2), d('iron_ore', 0.4, 1, 3), d('brood_hide', 0.12), d('rough_gem', 0.15), d('cooked_mire_eel', 0.2)],
  },
  arena_champion: {
    name: 'Velka, the Pit Champion', level: 38, hp: 420, maxHit: 16, accuracy: 40, defence: 22, speed: 2800, arena: true, boss: true, aggroRange: 9999,
    respawn: Infinity, xp: 800, gold: [60, 120], look: { scale: 2.4, body: '#4a2a2a', accent: '#ffd23f', eye: '#ff3d2f' },
    specials: {
      venom: { name: 'Pit Venom', every: 4, damage: 3, ticks: 4, tickMs: 1500 },
      web:   { name: 'Net Throw', every: 3, telegraph: 1800, damage: 6, stun: 1500 },
      slam:  { name: 'Champion Slam', every: 4, telegraph: 2000, damage: 16, belowHp: 0.5 },
    },
    drops: [d('pit_laurel', 0.5), d('brood_hide', 0.6, 1, 2), d('spider_silk', 1, 3, 6), d('venom_sac', 0.7, 1, 3), d('rough_gem', 0.4, 1, 2), d('cooked_mire_eel', 0.5, 1, 3)],
  },
  pit_goblin: {
    name: 'Pit Goblin', counts: 'goblin', level: 44, hp: 140, maxHit: 18, accuracy: 55, defence: 32, speed: 2400, arena: true,
    respawn: Infinity, xp: 200, gold: [20, 50], look: goblin(0.95, '#8aaa4a', '#7a3a2a', 'club', { helm: '#7a7f90' }),
    drops: [d('goblin_hide', 0.7, 1, 3), d('goblin_scrap', 0.6, 1, 3), d('goblin_rags', 0.5, 1, 2), d('goblin_tooth', 0.25), d('bogiron_ore', 0.25, 1, 2), d('gloomcap', 0.2)],
  },
  pit_hobgoblin: {
    name: 'Pit Hobgoblin', counts: 'hobgoblin', level: 56, hp: 280, maxHit: 26, accuracy: 70, defence: 46, speed: 2700, arena: true,
    respawn: Infinity, xp: 480, gold: [60, 130], look: goblin(1.35, '#b8803c', '#5a2a2a', 'axe', { helm: '#6a6f80', plate: '#7a7f90' }),
    drops: [d('hobgoblin_plate', 0.5, 1, 2), d('hobgoblin_hide', 0.6, 1, 3), d('warbanner_cloth', 0.5, 1, 3), d('blackiron_ore', 0.4, 1, 3), d('hexbloom', 0.25), d('ironbark_log', 0.25, 1, 2), d('rough_gem', 0.15)],
  },
  arena_warchief: {
    name: 'Thrag, the Pit Warchief', level: 70, hp: 900, maxHit: 34, accuracy: 85, defence: 50, speed: 2800, arena: true, boss: true, aggroRange: 9999,
    respawn: Infinity, xp: 2500, gold: [200, 400], look: goblin(2.4, '#6a8a3a', '#2a2a3a', 'cleaver', { helm: '#c9a24b', plate: '#3a3f55', crown: true }),
    specials: {
      venom: { name: 'Bleeding Cut', every: 4, damage: 6, ticks: 4, tickMs: 1500 },
      web:   { name: 'Shield Bash', every: 3, telegraph: 1800, damage: 14, stun: 1500 },
      slam:  { name: 'Warchief Roar', every: 4, telegraph: 2000, damage: 34, belowHp: 0.5 },
    },
    drops: [d('pit_warbrand', 0.5), d('hobgoblin_plate', 1, 3, 6), d('hobgoblin_hide', 1, 3, 6), d('warbanner_cloth', 0.9, 2, 5), d('blackiron_ore', 0.9, 3, 6), d('rough_gem', 0.6, 1, 3), d('cooked_ash_carp', 0.6, 1, 3)],
  },
});
for (const [id, m] of Object.entries(MONSTERS)) { m.id = id; m.leash ??= m.arena ? Infinity : 420; if (m.arena) m.aggroRange ??= 9999; }

// Hidden recommended gear score (the player's ⚔ power level) for every killable creature, with the Broodmother as the 100 mark.
// Not shown to the player yet; the level text and the map's power ranges are coloured by comparing it with the player's score.
const GEAR_SCORE = {
  young_spider: 3, forest_spider: 35, webland_spider: 50, broodkeeper: 70, broodmother: 100,
  goblin: 100, goblin_elite: 125, hobgoblin: 150, goblin_king: 190,
  pit_spiderling: 30, pit_stalker: 50, pit_broodguard: 70, arena_champion: 105,
  pit_goblin: 115, pit_hobgoblin: 160, arena_warchief: 215,
};
for (const [id, m] of Object.entries(MONSTERS)) m.gs = GEAR_SCORE[id];

// Painted sprite of each monster: [drawings, standing height, recolour]. Smaller relatives share one set.
const SPRITES = {
  young_spider: ['forest_spider', 25, '#8a6a45'], forest_spider: ['forest_spider', 33], webland_spider: ['webland_spider', 42],
  broodkeeper: ['broodkeeper', 56], broodmother: ['broodmother', 100], pit_spiderling: ['forest_spider', 30, '#8a7a45'],
  pit_stalker: ['webland_spider', 40, '#4d5a7a'], pit_broodguard: ['broodkeeper', 54], arena_champion: ['arena_champion', 92],
  goblin: ['goblin', 52], goblin_elite: ['goblin_elite', 64], hobgoblin: ['hobgoblin', 82], goblin_king: ['goblin_king', 128],
  pit_goblin: ['goblin', 56], pit_hobgoblin: ['hobgoblin', 85], arena_warchief: ['arena_warchief', 136],
};
for (const [id, [sprite, h, tint]] of Object.entries(SPRITES)) Object.assign(MONSTERS[id].look, { sprite, h, tint });

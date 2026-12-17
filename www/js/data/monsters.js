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
      d('brood_leg', 0.05), d('brood_fang', 0.03), d('brood_eye', 0.03), d('brood_web', 0.03), d('brood_hide', 0.75, 1, 3),
      d('spider_silk', 1, 4, 8), d('venom_sac', 0.8, 1, 3), d('spider_fang', 0.8, 2, 4), d('rough_gem', 0.4, 1, 2), d('cooked_mire_eel', 0.5, 1, 3),
    ],
  },
};
for (const [id, m] of Object.entries(MONSTERS)) m.id = id;

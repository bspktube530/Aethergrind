export const CONFIG = {
  inventorySize: 24,
  stackLimit: 50,          // resources, food, materials
  bigStackLimit: 9999,     // ammunition
  playerSpeed: 240,        // world px per second
  maxLevel: 99,
  xpPerDamage: { melee: { attack: 3, strength: 3 }, ranged: { ranged: 6 }, magic: { magic: 6 }, always: { hitpoints: 2, defence: 1.5 } },
  regenEveryMs: 3000,      // out of combat
  autosaveMs: 5000,
  startGold: 30,
};

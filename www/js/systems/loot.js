// Every entry is rolled on its own. rng() is in [0, 1), so chance 0.01 is exactly 1%.
export const randInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));

export function rollDrops(table, rng = Math.random, mult = 1) {
  const out = [];
  for (const drop of table) {
    if (rng() < Math.min(1, drop.chance * mult)) out.push({ id: drop.item, qty: randInt(rng, drop.qty[0], drop.qty[1]) });
  }
  return out;
}
export const chanceText = (chance) => `${Number((chance * 100).toFixed(2))}%`;
export const rarityName = (chance) => (chance >= 0.5 ? 'Common' : chance >= 0.15 ? 'Uncommon' : chance > 0.01 ? 'Rare' : 'Very rare');

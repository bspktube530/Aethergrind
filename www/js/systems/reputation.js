import { REGIONS, REP_TIERS } from '../data/reputation.js';
import { AREAS } from '../data/areas.js';
import { ITEMS } from '../data/items.js';

export const regionOf = (areaId) => AREAS[areaId]?.region || 'greyhaven';
export const repOf = (state, region = regionOf(state.area)) => state.rep[region] || 0;

export function perks(state, region) {
  const have = repOf(state, region), out = { drop: 0, buy: 0, sell: 0, quest: 1 };
  for (const tier of REP_TIERS) {
    if (have < tier.at) continue;
    for (const k of ['drop', 'buy', 'sell']) out[k] += tier[k] || 0;
    if (tier.quest) out.quest = Math.max(out.quest, tier.quest);
  }
  return out;
}
export const nextTier = (state, region) => REP_TIERS.find((t) => repOf(state, region) < t.at) || null;

// Drop chances are multiplied, so a +1% bonus turns a 40% drop into 40.4%.
export const dropMultiplier = (state) => 1 + perks(state).drop / 100;
export const buyPrice = (state, id) => Math.max(1, Math.ceil(ITEMS[id].value * (1 - perks(state).buy / 100) - 1e-9));
export const sellPrice = (state, id) => Math.floor(ITEMS[id].sell * (1 + perks(state).sell / 100) + 1e-9);

export function addRep(game, amount, { big = false, region = regionOf(game.state.area) } = {}) {
  amount = Math.round(amount);
  if (amount <= 0 || !REGIONS[region]) return;
  const before = repOf(game.state, region);
  game.state.rep[region] = before + amount;
  const unlocked = REP_TIERS.filter((t) => before < t.at && before + amount >= t.at);
  game.events.emit('rep', { region, amount, big, unlocked });
}

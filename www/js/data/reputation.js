// Reputation is earned per region. Every area belongs to one region.
// Each tier adds its bonus on top of the ones before. drop / buy / sell are percentages.
export const REGIONS = {
  greyhaven: { name: 'Greyhaven', note: 'Greyhaven, its Arena, Whispering Woods and the Nest' },
  brindlewick: { name: 'Brindlewick', note: 'Brindlewick, its Pit, Mudfang Mire and Grimtooth Warcamp' },
};
const t = (at, text, bonus) => ({ at, text, ...bonus });
export const REP_TIERS = [
  t(500, '+1% drop rate in Greyhaven territories', { drop: 1 }),
  t(1000, 'Shops charge 2% less', { buy: 2 }),
  t(2000, 'Merchants pay 5% more for your goods', { sell: 5 }),
  t(3500, 'Hard quests appear on the quest board', { quest: 2 }),
  t(5000, '+2% more drop rate', { drop: 2 }),
  t(8000, 'Shops charge 3% less and pay 5% more', { buy: 3, sell: 5 }),
  t(12000, 'Elite quests appear on the quest board', { quest: 3 }),
  t(18000, '+4% more drop rate', { drop: 4 }),
  t(25000, 'Shops charge 5% less and pay 10% more', { buy: 5, sell: 10 }),
];

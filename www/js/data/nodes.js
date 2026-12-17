// time = ms per attempt, chance = base success, deplete = chance to empty after a success.
const node = (name, skill, level, tool, item, xp, time, chance, deplete, respawn, look) =>
  ({ name, skill, level, tool, item, xp, time, chance, deplete, respawn, look });

export const NODES = {
  ash_tree:    node('Ashwood Tree', 'woodcutting', 1, 'axe', 'ash_log', 25, 1800, 0.6, 0.2, 8000, { kind: 'tree', leaf: '#5fae4a', trunk: '#7a5230' }),
  dusk_tree:   node('Duskoak', 'woodcutting', 10, 'axe', 'dusk_log', 68, 2200, 0.45, 0.15, 14000, { kind: 'tree', leaf: '#8a5aa8', trunk: '#4f3846' }),
  copper_rock: node('Copper Rock', 'mining', 1, 'pick', 'copper_ore', 18, 2000, 0.6, 0.35, 6000, { kind: 'rock', ore: '#e08a4a' }),
  tin_rock:    node('Tin Rock', 'mining', 1, 'pick', 'tin_ore', 18, 2000, 0.6, 0.35, 6000, { kind: 'rock', ore: '#eef3f8' }),
  iron_rock:   node('Iron Rock', 'mining', 10, 'pick', 'iron_ore', 45, 2400, 0.45, 0.5, 12000, { kind: 'rock', ore: '#d0604e' }),
  silver_spot: node('Silverfin Shoal', 'fishing', 1, 'rod', 'raw_silverfin', 22, 2200, 0.55, 0.1, 10000, { kind: 'water', fish: '#cfeaff' }),
  eel_spot:    node('Eel Pool', 'fishing', 10, 'rod', 'raw_mire_eel', 55, 2600, 0.45, 0.1, 12000, { kind: 'water', fish: '#9bd08a' }),
  meadow_herb: node('Meadowleaf Patch', 'herbalism', 1, null, 'meadowleaf', 20, 1600, 0.65, 0.3, 9000, { kind: 'herb', bloom: '#fff38a' }),
  night_herb:  node('Nightbloom Patch', 'herbalism', 8, null, 'nightbloom', 48, 2000, 0.5, 0.3, 14000, { kind: 'herb', bloom: '#c08bff' }),
  cookfire:    { name: 'Cookfire', skill: 'cooking', level: 1, tool: null, time: 1500, cook: true, look: { kind: 'fire' } },
};
// Small chance of an extra material, so skilling supplies the workshop as well as fighting does.
const BONUS = { woodcutting: ['spider_silk', 0.1], herbalism: ['spider_hide', 0.14], mining: ['rough_gem', 0.06], fishing: ['rough_gem', 0.03] };
for (const [id, n] of Object.entries(NODES)) { n.id = id; n.bonus = BONUS[n.skill]; }

export const RECIPES = [
  { from: 'raw_mire_eel', to: 'cooked_mire_eel', level: 10, xp: 75, burn: 0.4 },
  { from: 'raw_silverfin', to: 'cooked_silverfin', level: 1, xp: 30, burn: 0.35 },
];

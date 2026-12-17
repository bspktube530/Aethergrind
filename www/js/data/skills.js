// Add a skill here and it appears in the Skills panel and in saves automatically.
const s = (name, color, how, unlocks = []) => ({ name, color, how, unlocks });
export const SKILLS = {
  attack:      s('Attack', '#e5604d', 'Fight with a sword. Improves melee accuracy.'),
  strength:    s('Strength', '#e08a3c', 'Fight with a sword. Improves melee damage.'),
  defence:     s('Defence', '#b9c4d6', 'Trains in any fight. Enemies miss you more.'),
  ranged:      s('Ranged', '#7ccf5f', 'Fight with a bow. Uses arrows.'),
  magic:       s('Magic', '#5aa9ff', 'Cast with a staff. No runes needed.'),
  hitpoints:   s('Hitpoints', '#ff8fb0', 'Trains in any fight. Raises maximum health.'),
  woodcutting: s('Woodcutting', '#c58a4a', 'Tap a tree. Needs an axe.'),
  mining:      s('Mining', '#d9a066', 'Tap an ore rock. Needs a pickaxe.'),
  fishing:     s('Fishing', '#4fd0d0', 'Tap a fishing spot. Needs a rod.'),
  herbalism:   s('Herbalism', '#9be37a', 'Tap a herb patch.'),
  smithing:    s('Smithing', '#c9d2dd', 'Forge metal weapons and plate at the Crafter.'),
  crafting:    s('Crafting', '#d8a0ff', 'Make leather, robes, staves and jewellery at the Crafter.'),
  fletching:   s('Fletching', '#a8e06a', 'Make bows and arrows at the Crafter.'),
  cooking:     s('Cooking', '#ffb347', 'Take raw fish to the Greyhaven cookfire.'),
};
export const PLANNED_SKILLS = ['Firemaking', 'Runecrafting'];

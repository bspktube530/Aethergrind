const look = (skin, hair, robe, trim, hat) => ({ skin, hair, robe, trim, hat });
export const NPCS = {
  guide:    { name: 'Maren', title: 'Town Guide', look: look('#e8b48c', '#c9c2b8', '#3f7d5a', '#e6c46a'), lines: ['Welcome to Greyhaven. Tap the ground to walk. Tap the symbol above someone or something to use it.'] },
  merchant: { name: 'Tobbin', title: 'General Merchant', shop: 'general', look: look('#c98d62', '#4a2c17', '#b5762f', '#f0e0b0', '#7a4a1f'), lines: ['Buying, selling, and very little haggling.'] },
  smith:    { name: 'Hilde', title: 'Blacksmith', shop: 'smith', look: look('#e3a882', '#b4452c', '#4a4f5c', '#c97b3c'), lines: ['Good steel keeps the fangs out of your ribs.'] },
  fletcher: { name: 'Sefa', title: 'Ranged Outfitter', shop: 'fletcher', look: look('#a9714b', '#1f1a17', '#5d7f34', '#d9c27a', '#3f5a22'), lines: ['A bow lets you bite first. Mind your arrows.'] },
  arcanist: { name: 'Ilvane', title: 'Arcane Instructor', shop: 'arcane', look: look('#efc6a8', '#d8d0ff', '#4a3a86', '#7fdcff', '#3a2d6e'), lines: ['Equip a staff and cast. A good staff needs no runes: its power is your power.'] },
  crafter:  { name: 'Brannoc', title: 'Crafter', craft: true, look: look('#c08a66', '#5a3a20', '#5a4636', '#d9a04a'), lines: ['Bring me materials and coin. Smithing, fletching, crafting: all at my bench.'] },
  warden:   { name: 'Captain Orlo', title: 'Quest Warden', look: look('#8d5a3b', '#222222', '#8c2f39', '#d8d8d8'), lines: ['The woods are crawling. I pay for results.'] },
  trainer:  { name: 'Old Pell', title: 'Skill Trainer', trainer: true, look: look('#d9a47c', '#eeeeee', '#6a5a45', '#9be37a'), lines: ['Every skill grows by doing. Which one puzzles you?'] },
};
for (const [id, n] of Object.entries(NPCS)) n.id = id;

export const SHOPS = {
  general:  ['bread', 'bronze_axe', 'bronze_pick', 'fishing_rod', 'plank_shield', 'leather_cap', 'leather_boots', 'iron_axe', 'iron_pick'],
  smith:    ['rusty_sword', 'iron_sword', 'leather_vest', 'leather_legs', 'leather_boots', 'iron_boots', 'iron_helm', 'iron_body', 'iron_legs', 'iron_shield'],
  fletcher: ['ash_bow', 'hunter_bow', 'arrow'],
  arcane:   ['apprentice_staff', 'ember_staff'],
};

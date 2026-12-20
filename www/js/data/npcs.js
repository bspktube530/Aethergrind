const look = (skin, hair, robe, trim, hat) => ({ skin, hair, robe, trim, hat });
export const NPCS = {
  guide:    { name: 'Maren', title: 'Town Guide', look: look('#e8b48c', '#c9c2b8', '#3f7d5a', '#e6c46a'), lines: ['Welcome to Greyhaven. Tap the ground to walk. Tap the symbol above someone or something to use it.'] },
  merchant: { name: 'Tobbin', title: 'General Store', shop: 'general', look: look('#c98d62', '#4a2c17', '#b5762f', '#f0e0b0', '#7a4a1f'), lines: ['Everything an adventurer starts with, in every style. Buying, selling, and very little haggling.'] },
  crafter:  { name: 'Brannoc', title: 'Crafter', craft: true, look: look('#c08a66', '#5a3a20', '#5a4636', '#d9a04a'), lines: ['Bring me materials and coin. Smithing, fletching, crafting: all at my bench.'] },
  // Brindlewick: the same three trades, different people.
  guide2:    { name: 'Captain Veyra', title: 'Warden of Brindlewick', look: look('#d6a07c', '#2a2a30', '#5a3a3a', '#c9a24b', '#3a3a44'), lines: ['Brindlewick holds the line against the goblin warbands. Walk right into the Mire if you want to meet them.'] },
  merchant2: { name: 'Odo Fenn', title: 'General Store', shop: 'brindlewick', look: look('#b88a64', '#8a8a8a', '#4a6a4a', '#e8d9a0', '#6a5a3a'), lines: ['Garrison kit, bog-fresh fish and ammunition. Tier ten gear, honest prices.'] },
  crafter2:  { name: 'Hildra Stonehand', title: 'Crafter', craft: true, look: look('#c89a78', '#7a3a1a', '#3a3a48', '#ff9a3c'), lines: ['Goblin scrap, hide and rags: bring it to my forge. Smithing, fletching, crafting, all at the bench.'] },
};
for (const [id, n] of Object.entries(NPCS)) n.id = id;

// One general store. Gear here is all level 1, for every combat style; better kit is crafted or dropped.
const T10 = ['steel', 'ranger', 'adept'].flatMap((k) => ['head', 'body', 'legs', 'feet', 'hands'].map((slot) => `${k}_${slot}`));
export const SHOPS = {
  brindlewick: ['steel_sword', 'ranger_bow', 'adept_staff', ...T10, 'arrow', 'steel_axe', 'steel_pick', 'cooked_bog_pike', 'cooked_mire_eel', 'bread'],
  general: [
    'rusty_sword', 'bronze_sword', 'bronze_helm', 'bronze_body', 'bronze_legs', 'bronze_boots', 'bronze_gauntlets', 'plank_shield',
    'ash_bow', 'leather_cap', 'leather_vest', 'leather_legs', 'leather_boots', 'leather_gloves', 'arrow',
    'apprentice_staff', 'cloth_hood', 'cloth_robe', 'cloth_skirt', 'cloth_shoes', 'cloth_gloves', 'apprentice_orb', 'apprentice_tome',
    'bronze_axe', 'bronze_pick', 'fishing_rod', 'iron_axe', 'iron_pick', 'bread',
  ],
};

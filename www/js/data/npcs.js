const look = (skin, hair, robe, trim, hat) => ({ skin, hair, robe, trim, hat });
export const NPCS = {
  guide:    { name: 'Maren', title: 'Town Guide', look: look('#e8b48c', '#c9c2b8', '#3f7d5a', '#e6c46a'), lines: ['Welcome to Greyhaven. Tap the ground to walk. Tap the symbol above someone or something to use it.'] },
  merchant: { name: 'Tobbin', title: 'General Store', shop: 'general', look: look('#c98d62', '#4a2c17', '#b5762f', '#f0e0b0', '#7a4a1f'), lines: ['Everything an adventurer starts with, in every style. Buying, selling, and very little haggling.'] },
  crafter:  { name: 'Brannoc', title: 'Crafter', craft: true, look: look('#c08a66', '#5a3a20', '#5a4636', '#d9a04a'), lines: ['Bring me materials and coin. Smithing, fletching, crafting: all at my bench.'] },
};
for (const [id, n] of Object.entries(NPCS)) n.id = id;

// One general store. Gear here is all level 1, for every combat style; better kit is crafted or dropped.
export const SHOPS = {
  general: [
    'rusty_sword', 'bronze_sword', 'bronze_helm', 'bronze_body', 'bronze_legs', 'bronze_boots', 'bronze_gauntlets', 'plank_shield',
    'ash_bow', 'leather_cap', 'leather_vest', 'leather_legs', 'leather_boots', 'leather_gloves', 'arrow',
    'apprentice_staff', 'cloth_hood', 'cloth_robe', 'cloth_skirt', 'cloth_shoes', 'cloth_gloves', 'apprentice_orb', 'apprentice_tome',
    'bronze_axe', 'bronze_pick', 'fishing_rod', 'iron_axe', 'iron_pick', 'bread',
  ],
};

// step types: event (a game action), kill, collect (handed in from your bag)
const step = (type, target, count, text) => ({ type, target, count, text });
export const QUESTS = {
  first_steps: {
    name: "A Hero's First Steps", giver: 'guide',
    intro: 'A few small things and you will know more than most adventurers.',
    steps: [
      step('event', 'move', 1, 'Walk somewhere'),
      step('event', 'openBag', 1, 'Open your bag'),
      step('event', 'equip', 1, 'Equip the Rusty Sword from your bag'),
      step('kill', 'young_spider', 1, 'Defeat a Young Forest Spider (Whispering Woods)'),
      step('event', 'gather', 1, 'Gather a resource'),
    ],
    rewards: { gold: 60, xp: { hitpoints: 60, attack: 60 }, items: [['ash_bow', 1], ['arrow', 120], ['apprentice_staff', 1], ['spark_shard', 100], ['bread', 5]] },
  },
  clearing: {
    name: 'Clearing the Woods', giver: 'warden', intro: 'Forest Spiders have taken the far trail. Take it back.',
    steps: [step('kill', 'forest_spider', 5, 'Defeat Forest Spiders')],
    rewards: { gold: 160, xp: { attack: 150, strength: 150, hitpoints: 150 }, items: [['iron_helm', 1]] },
  },
  materials: {
    name: 'Useful Materials', giver: 'warden', intro: 'The palisade needs timber and the smith needs copper.',
    steps: [step('collect', 'ash_log', 6, 'Bring Ashwood Logs'), step('collect', 'copper_ore', 6, 'Bring Copper Ore')],
    rewards: { gold: 100, xp: { woodcutting: 120, mining: 120 }, items: [['iron_axe', 1]] },
  },
  webbed_path: {
    name: 'The Webbed Path', giver: 'warden', requires: 'clearing', intro: 'Into the Nest. Burn a path and bring me venom for antidotes.',
    steps: [
      step('kill', 'webland_spider', 6, 'Defeat Webland Spiders'),
      step('kill', 'broodkeeper', 2, 'Defeat Broodkeeper Spiders'),
      step('collect', 'venom_sac', 3, 'Bring Venom Sacs'),
    ],
    rewards: { gold: 350, xp: { defence: 600 }, items: [['iron_body', 1], ['cooked_mire_eel', 6]] },
  },
  broodmother: {
    name: 'The Broodmother', giver: 'warden', requires: 'webbed_path', intro: 'End her. Eat well first, and DODGE when she rears up.',
    steps: [step('kill', 'broodmother', 1, 'Defeat The Broodmother')],
    rewards: { gold: 500, xp: { hitpoints: 800, defence: 400 }, items: [['brood_sigil', 1], ['cooked_mire_eel', 5]] },
  },
  small_cull: {
    name: 'Little Legs', giver: 'warden', repeatable: true, intro: 'The hatchlings are getting bold. Thin them out.',
    steps: [step('kill', 'young_spider', 8, 'Defeat Young Forest Spiders')],
    rewards: { gold: 45, xp: { defence: 100 }, items: [['bread', 3]] },
  },
  herb_run: {
    name: 'Poultice Supplies', giver: 'warden', repeatable: true, intro: 'Our healers are out of meadowleaf.',
    steps: [step('collect', 'meadowleaf', 8, 'Bring Meadowleaf')],
    rewards: { gold: 80, xp: { herbalism: 150 }, items: [['cooked_silverfin', 4]] },
  },
  silk_order: {
    name: 'Silk Order', giver: 'warden', repeatable: true, intro: 'The fletchers want silk for bowstrings.',
    steps: [step('collect', 'spider_silk', 10, 'Bring Spider Silk')],
    rewards: { gold: 150, xp: { ranged: 150 }, items: [['arrow', 60], ['spark_shard', 40]] },
  },
};
for (const [id, q] of Object.entries(QUESTS)) q.id = id;

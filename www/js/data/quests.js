// One-off story quests. Everything else comes from the quest board (data/board.js).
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
    rewards: { gold: 60, xp: { hitpoints: 60, attack: 60 }, items: [['ash_bow', 1], ['arrow', 120], ['apprentice_staff', 1], ['bread', 5]] },
  },
};
for (const [id, q] of Object.entries(QUESTS)) q.id = id;

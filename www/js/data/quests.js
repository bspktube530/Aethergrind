// One-off story quests. Everything else comes from the quest board (data/board.js).
// step types: event (a game action), kill, collect (handed in from your bag)
import { powerLevel } from '../systems/gear.js';
const step = (type, target, count, text, have) => ({ type, target, count, text, have });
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
  // Offered once you reach power level 100 or have beaten the Broodmother. Finishing it opens the road to Brindlewick.
  arena_trial: {
    name: 'The Grey Trial', giver: 'guide',
    intro: 'Greyhaven Arena lies through the gate on the far left of town. Once the doors close there is no portal and no way out until all ten waves are beaten. Win, and Brindlewick opens on your world map.',
    unlock: (state) => powerLevel(state).total >= 100 || (state.kills.broodmother || 0) > 0,
    lockedText: 'Reach power level 100 or beat the Broodmother.',
    steps: [step('event', 'arena:greyhaven_arena', 1, 'Beat all ten waves in Greyhaven Arena', (state) => (state.arenaWins?.greyhaven_arena ? 1 : 0))],
    rewards: { gold: 2000, xp: { hitpoints: 4000, defence: 3000 }, items: [['cooked_mire_eel', 10]] },
    onClaim: 'unlockBrindlewick',
  },
  // Offered at power level 200 or after Grubnak has fallen.
  pit_trial: {
    name: 'The Pit Trial', giver: 'guide2',
    intro: 'The Brindlewick Pit lies behind the left-hand gate of town. Nine waves of goblins and hobgoblins, then the Warchief himself, with no escape until the last one falls.',
    unlock: (state) => powerLevel(state).total >= 200 || (state.kills.goblin_king || 0) > 0,
    lockedText: 'Reach power level 200 or beat Grubnak, the Goblin King.',
    steps: [step('event', 'arena:brindlewick_pit', 1, 'Beat all nine waves in Brindlewick Pit', (state) => (state.arenaWins?.brindlewick_pit ? 1 : 0))],
    rewards: { gold: 8000, xp: { hitpoints: 12000, defence: 9000 }, items: [['cooked_ash_carp', 10]] },
    onClaim: 'pitConquered',
  },
};
for (const [id, q] of Object.entries(QUESTS)) q.id = id;

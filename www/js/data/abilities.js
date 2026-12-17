// Three ability trees. Each node costs one point from its own tree and needs its parent.
// mult = damage as a multiple of your normal biggest hit, per hit.
export const TREES = {
  melee:  { name: 'Melee', skills: 'Attack + Strength', per: 'every 10 combined levels', color: '#ff8a70' },
  ranged: { name: 'Range', skills: 'Ranged', per: 'every 5 levels', color: '#8fe07a' },
  magic:  { name: 'Magic', skills: 'Magic', per: 'every 5 levels', color: '#7ab8ff' },
};
const a = (tree, id, parent, name, path, mana, cd, fx, color, desc, effect) => ({ tree, id, parent, name, path, mana, cd: cd * 1000, fx, color, desc, ...effect });

export const ABILITIES = Object.fromEntries([
  // Melee: Berserker and Guardian
  a('melee', 'double_slash', null, 'Double Slash', 'Basics', 8, 4, 'slash', '#ffffff', 'Two quick cuts.', { hits: 2, mult: 0.9 }),
  a('melee', 'rend', 'double_slash', 'Rend', 'Berserker', 10, 7, 'slash', '#ff5a5a', 'A deep cut that keeps bleeding.', { hits: 1, mult: 1.2, dot: { mult: 0.3, ticks: 5 } }),
  a('melee', 'whirlwind', 'rend', 'Whirlwind', 'Berserker', 14, 9, 'spin', '#ffd9d0', 'Spin and hit everything around you.', { hits: 1, mult: 1.5, aoe: 120 }),
  a('melee', 'earthsplitter', 'whirlwind', 'Earthsplitter', 'Berserker', 24, 18, 'crack', '#ffb060', 'Break the ground: hits and stuns all nearby.', { hits: 1, mult: 2.4, aoe: 190, stun: 2500 }),
  a('melee', 'bloodrage', 'rend', 'Blood Rage', 'Berserker', 16, 24, 'aura', '#ff3030', 'For 10s: +35% damage and faster swings.', { buff: { dmg: 0.35, haste: 0.25, ms: 10000 } }),
  a('melee', 'executioner', 'bloodrage', 'Executioner', 'Berserker', 20, 14, 'smite', '#ff3030', 'Huge blow, doubled on foes under 35% health.', { hits: 1, mult: 2.4, execute: 0.35 }),
  a('melee', 'shield_bash', 'double_slash', 'Shield Bash', 'Guardian', 10, 8, 'burst', '#c9d2dd', 'Stuns your foe.', { hits: 1, mult: 1.1, stun: 2200 }),
  a('melee', 'iron_skin', 'shield_bash', 'Iron Skin', 'Guardian', 14, 20, 'aura', '#c9d2dd', 'A ward that soaks damage for 12s.', { ward: 0.4, wardMs: 12000 }),
  a('melee', 'holy_smite', 'iron_skin', 'Holy Smite', 'Guardian', 22, 14, 'smite', '#ffe25a', 'Light from above that also heals you.', { hits: 1, mult: 2.2, heal: 0.25 }),
  a('melee', 'war_cry', 'shield_bash', 'War Cry', 'Guardian', 12, 22, 'aura', '#ffd23f', 'For 12s: +20% damage, 30% less damage taken.', { buff: { dmg: 0.2, guard: 0.3, ms: 12000 } }),
  a('melee', 'judgement', 'war_cry', 'Judgement', 'Guardian', 26, 22, 'smite', '#fff3a0', 'Judge every nearby foe and stun them.', { hits: 1, mult: 2.2, aoe: 200, stun: 2000 }),
  // Range: Sharpshooter and Beastmaster
  a('ranged', 'rapid_fire', null, 'Rapid Fire', 'Basics', 8, 4, 'arrows', '#f3ead0', 'Three arrows in a blink.', { hits: 3, mult: 0.62 }),
  a('ranged', 'power_shot', 'rapid_fire', 'Power Shot', 'Sharpshooter', 10, 7, 'beam', '#ffd23f', 'One heavy, armour-breaking arrow.', { hits: 1, mult: 2.1 }),
  a('ranged', 'multishot', 'power_shot', 'Multishot', 'Sharpshooter', 14, 9, 'arrows', '#ffd23f', 'A fan of arrows that hits a whole group.', { hits: 2, mult: 0.8, aoe: 170 }),
  a('ranged', 'arrow_storm', 'multishot', 'Arrow Storm', 'Sharpshooter', 26, 20, 'rain', '#f3ead0', 'Arrows rain over a wide area.', { hits: 5, mult: 0.55, aoe: 220 }),
  a('ranged', 'frost_arrow', 'power_shot', 'Frost Arrow', 'Sharpshooter', 14, 11, 'beam', '#9fe8ff', 'Freezes the target in place.', { hits: 1, mult: 1.3, stun: 3000 }),
  a('ranged', 'deadeye', 'frost_arrow', 'Deadeye', 'Sharpshooter', 24, 18, 'beam', '#ff5a5a', 'A perfect shot, doubled under 40% health.', { hits: 1, mult: 3, execute: 0.4 }),
  a('ranged', 'poison_arrow', 'rapid_fire', 'Poison Arrow', 'Beastmaster', 10, 7, 'beam', '#9dff6a', 'Venom that keeps working.', { hits: 1, mult: 0.9, dot: { mult: 0.35, ticks: 6 } }),
  a('ranged', 'wolf_companion', 'poison_arrow', 'Call Wolf', 'Beastmaster', 18, 30, 'summon', '#c9b8a0', 'A wolf fights beside you for 20s.', { summon: { kind: 'wolf', count: 1, mult: 0.55, ms: 20000 } }),
  a('ranged', 'alpha_pack', 'wolf_companion', 'Alpha Pack', 'Beastmaster', 28, 45, 'summon', '#ffd23f', 'Three wolves answer for 20s.', { summon: { kind: 'wolf', count: 3, mult: 0.5, ms: 20000 } }),
  a('ranged', 'plague_arrow', 'poison_arrow', 'Plague Arrow', 'Beastmaster', 16, 11, 'burst', '#9dff6a', 'A burst of poison over a group.', { hits: 1, mult: 0.8, aoe: 170, dot: { mult: 0.3, ticks: 6 } }),
  a('ranged', 'toxic_rain', 'plague_arrow', 'Toxic Rain', 'Beastmaster', 26, 20, 'rain', '#9dff6a', 'Venomous arrows fall on everything.', { hits: 3, mult: 0.55, aoe: 220, dot: { mult: 0.35, ticks: 6 } }),
  // Magic: Elementalist (fire) and Necromancer (blood)
  a('magic', 'magic_bolt', null, 'Magic Bolt', 'Basics', 8, 4, 'bolt', '#7ab8ff', 'A focused bolt of raw magic.', { hits: 1, mult: 1.8 }),
  a('magic', 'fireball', 'magic_bolt', 'Fireball', 'Elementalist', 11, 6, 'fireball', '#ff8a2a', 'Explodes and leaves foes burning.', { hits: 1, mult: 1.5, aoe: 90, dot: { mult: 0.25, ticks: 4 } }),
  a('magic', 'flame_wave', 'fireball', 'Flame Wave', 'Elementalist', 17, 10, 'wave', '#ff6a2a', 'A wall of fire rolls over the ground.', { hits: 1, mult: 1.7, aoe: 210, dot: { mult: 0.3, ticks: 4 } }),
  a('magic', 'meteor', 'flame_wave', 'Meteor', 'Elementalist', 30, 24, 'meteor', '#ff5a1a', 'Call down a burning rock.', { hits: 1, mult: 4, aoe: 170, stun: 2000 }),
  a('magic', 'chain_lightning', 'fireball', 'Chain Lightning', 'Elementalist', 16, 9, 'lightning', '#d8f4ff', 'Lightning leaps between foes.', { hits: 2, mult: 0.85, aoe: 230 }),
  a('magic', 'blizzard', 'chain_lightning', 'Blizzard', 'Elementalist', 28, 24, 'blizzard', '#bfeaff', 'A storm of ice that freezes all.', { hits: 4, mult: 0.6, aoe: 230, stun: 3000 }),
  a('magic', 'blood_lance', 'magic_bolt', 'Blood Lance', 'Necromancer', 9, 6, 'drain', '#ff3050', 'Costs 5% health, drains back far more.', { hits: 1, mult: 2, leech: 0.5, hpCost: 0.05 }),
  a('magic', 'raise_skeleton', 'blood_lance', 'Raise Skeleton', 'Necromancer', 18, 30, 'summon', '#e8e4d0', 'A skeleton fights for you for 25s.', { summon: { kind: 'skeleton', count: 1, mult: 0.6, ms: 25000 } }),
  a('magic', 'lich_form', 'raise_skeleton', 'Lich Form', 'Necromancer', 28, 50, 'aura', '#7dffb0', 'For 15s: become a lich. +45% damage, heal from hits.', { buff: { dmg: 0.45, leech: 0.25, lich: true, ms: 15000 } }),
  a('magic', 'hemorrhage', 'blood_lance', 'Hemorrhage', 'Necromancer', 15, 10, 'drain', '#c00028', 'Heavy bleeding on a whole group.', { hits: 1, mult: 0.9, aoe: 150, dot: { mult: 0.45, ticks: 6 }, leech: 0.25 }),
  a('magic', 'army_dead', 'hemorrhage', 'Army of the Dead', 'Necromancer', 30, 60, 'summon', '#7dffb0', 'Four skeletons rise for 20s.', { summon: { kind: 'skeleton', count: 4, mult: 0.45, ms: 20000 } }),
].map((x) => [x.id, x]));
export const BAR_SIZE = 4;

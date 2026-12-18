// Three ability trees. Each node costs one point from its own tree and needs its parent.
// mult = damage as a multiple of your normal biggest hit, per hit.
export const TREES = {
  melee:  { name: 'Melee', skills: 'Attack + Strength', per: 'every 10 combined levels', color: '#ff8a70' },
  ranged: { name: 'Range', skills: 'Ranged', per: 'every 5 levels', color: '#8fe07a' },
  magic:  { name: 'Magic', skills: 'Magic', per: 'every 5 levels', color: '#7ab8ff' },
};
const a = (tree, id, parent, name, path, mana, cd, fx, color, desc, effect) => ({ tree, id, parent, name, path, mana, cd: cd * 1000, fx, color, desc, ...effect });

const BASE = [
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
];

// Passives sit between the actives. They cost a point like everything else but never go on the bar.
// Keys: dmg (ability damage), cdr (cooldowns), cost (mana cost), mana (max mana), regen (mana per second),
// dr (damage taken), dot (damage over time), summon (summon strength and time), stun (stun length).
const p = (tree, id, name, path, desc, passive) => ({ tree, id, parent: null, name, path, passive, passiveText: desc, mana: 0, cd: 0, fx: 'passive', color: TREES[tree].color, desc });
const EXTRA = [
  // Melee
  p('melee', 'p_keen', 'Keen Edge', 'Basics', '+5% ability damage.', { dmg: 0.05 }),
  p('melee', 'p_bloodlust', 'Bloodlust', 'Berserker', 'Bleeds hurt 30% more.', { dot: 0.3 }),
  p('melee', 'p_momentum', 'Momentum', 'Berserker', 'Abilities cost 10% less mana.', { cost: 0.1 }),
  p('melee', 'p_frenzy', 'Frenzy', 'Berserker', 'Cooldowns 8% shorter.', { cdr: 0.08 }),
  p('melee', 'p_crusher', 'Crusher', 'Berserker', '+6% ability damage.', { dmg: 0.06 }),
  p('melee', 'p_bloodthirst', 'Bloodthirst', 'Berserker', '+20 maximum mana.', { mana: 20 }),
  p('melee', 'p_bulwark', 'Bulwark', 'Guardian', 'Take 5% less damage.', { dr: 0.05 }),
  p('melee', 'p_fortify', 'Fortify', 'Guardian', 'Take 5% less damage.', { dr: 0.05 }),
  p('melee', 'p_rally', 'Rally', 'Guardian', '+5% ability damage.', { dmg: 0.05 }),
  p('melee', 'p_zeal', 'Zeal', 'Guardian', '+0.5 mana per second.', { regen: 0.5 }),
  p('melee', 'p_valor', 'Valor', 'Guardian', 'Cooldowns 8% shorter.', { cdr: 0.08 }),
  a('melee', 'skullcrusher', 'p_crusher', 'Skullcrusher', 'Berserker', 22, 20, 'crack', '#ff9a50', 'One crushing overhead blow that stuns for a long time.', { hits: 1, mult: 3, stun: 3500 }),
  a('melee', 'bladestorm', 'p_bloodthirst', 'Bladestorm', 'Berserker', 28, 26, 'spin', '#ffd9d0', 'Four whirling cuts around you.', { hits: 4, mult: 0.8, aoe: 150 }),
  a('melee', 'aegis', 'p_zeal', 'Aegis', 'Guardian', 22, 40, 'aura', '#9fe8ff', 'A heavy ward that soaks 70% of your health for 8s.', { ward: 0.7, wardMs: 8000 }),
  a('melee', 'hammer_dawn', 'p_valor', 'Hammer of Dawn', 'Guardian', 30, 28, 'smite', '#fff3a0', 'Radiant hammer: hits and stuns nearby foes, heals you.', { hits: 1, mult: 3.2, aoe: 180, stun: 2500, heal: 0.15 }),
  // Range
  p('ranged', 'p_steady', 'Steady Hands', 'Basics', '+5% ability damage.', { dmg: 0.05 }),
  p('ranged', 'p_aim', 'True Aim', 'Sharpshooter', 'Cooldowns 8% shorter.', { cdr: 0.08 }),
  p('ranged', 'p_volley', 'Volley Craft', 'Sharpshooter', 'Abilities cost 10% less mana.', { cost: 0.1 }),
  p('ranged', 'p_focus', 'Focus', 'Sharpshooter', '+6% ability damage.', { dmg: 0.06 }),
  p('ranged', 'p_eagle', 'Eagle Eye', 'Sharpshooter', '+6% ability damage.', { dmg: 0.06 }),
  p('ranged', 'p_hawk', 'Hawk Reflexes', 'Sharpshooter', 'Cooldowns 8% shorter.', { cdr: 0.08 }),
  p('ranged', 'p_venom', 'Virulence', 'Beastmaster', 'Poisons hurt 30% more.', { dot: 0.3 }),
  p('ranged', 'p_pack', 'Pack Bond', 'Beastmaster', 'Companions hit 20% harder and stay 20% longer.', { summon: 0.2 }),
  p('ranged', 'p_toxins', 'Toxins', 'Beastmaster', 'Poisons hurt 30% more.', { dot: 0.3 }),
  p('ranged', 'p_wild', 'Wild Spirit', 'Beastmaster', '+25 maximum mana.', { mana: 25 }),
  p('ranged', 'p_hunter', 'Hunter', 'Beastmaster', '+6% ability damage.', { dmg: 0.06 }),
  a('ranged', 'ricochet', 'p_eagle', 'Ricochet Shot', 'Sharpshooter', 24, 16, 'arrows', '#ffd23f', 'An arrow that bounces through a whole group.', { hits: 4, mult: 0.6, aoe: 200 }),
  a('ranged', 'snipe', 'p_hawk', 'Snipe', 'Sharpshooter', 30, 28, 'beam', '#ff9a3f', 'A single enormous shot.', { hits: 1, mult: 4.4 }),
  a('ranged', 'snare_shot', 'p_wild', 'Snare Shot', 'Beastmaster', 18, 18, 'burst', '#c9b8a0', 'A net that pins a group in place.', { hits: 1, mult: 1.2, aoe: 160, stun: 3500 }),
  a('ranged', 'dire_wolves', 'p_hunter', 'Dire Wolves', 'Beastmaster', 32, 55, 'summon', '#ffd23f', 'Two huge wolves fight for 25s.', { summon: { kind: 'wolf', count: 2, mult: 0.9, ms: 25000 } }),
  // Magic
  p('magic', 'p_arcane', 'Arcane Focus', 'Basics', '+5% ability damage.', { dmg: 0.05 }),
  p('magic', 'p_kindle', 'Kindling', 'Elementalist', 'Burns hurt 30% more.', { dot: 0.3 }),
  p('magic', 'p_inferno', 'Inferno', 'Elementalist', '+6% ability damage.', { dmg: 0.06 }),
  p('magic', 'p_conduct', 'Conduit', 'Elementalist', 'Cooldowns 8% shorter.', { cdr: 0.08 }),
  p('magic', 'p_ember', 'Ember Mind', 'Elementalist', 'Abilities cost 10% less mana.', { cost: 0.1 }),
  p('magic', 'p_frost', 'Deep Freeze', 'Elementalist', 'Stuns last 30% longer.', { stun: 0.3 }),
  p('magic', 'p_bloodpact', 'Blood Pact', 'Necromancer', '+20 maximum mana.', { mana: 20 }),
  p('magic', 'p_grave', 'Grave Bond', 'Necromancer', 'Summons hit 25% harder and stay 25% longer.', { summon: 0.25 }),
  p('magic', 'p_sanguine', 'Sanguine', 'Necromancer', 'Bleeds hurt 30% more.', { dot: 0.3 }),
  p('magic', 'p_undying', 'Undying', 'Necromancer', 'Take 6% less damage.', { dr: 0.06 }),
  p('magic', 'p_lore', 'Forbidden Lore', 'Necromancer', 'Cooldowns 8% shorter.', { cdr: 0.08 }),
  a('magic', 'immolate', 'p_ember', 'Immolate', 'Elementalist', 26, 20, 'fireball', '#ff7a1a', 'Set foes ablaze with a long, hot burn.', { hits: 1, mult: 2.4, aoe: 130, dot: { mult: 0.5, ticks: 8 } }),
  a('magic', 'storm_surge', 'p_frost', 'Storm Surge', 'Elementalist', 32, 26, 'lightning', '#d8f4ff', 'Three thunderclaps over a wide area.', { hits: 3, mult: 1.1, aoe: 260, stun: 1500 }),
  a('magic', 'soul_siphon', 'p_undying', 'Soul Siphon', 'Necromancer', 20, 18, 'drain', '#9dffd0', 'Costs 8% health, drains most of the damage back.', { hits: 1, mult: 3.2, leech: 0.8, hpCost: 0.08 }),
  a('magic', 'bone_storm', 'p_lore', 'Bone Storm', 'Necromancer', 30, 28, 'burst', '#e8e4d0', 'A whirl of bone shards around the target.', { hits: 5, mult: 0.6, aoe: 220 }),
];

// Which node each node hangs from (passives are spliced into the old chains), and where it sits in the picture: [row, column of 5].
const PARENT = {
  rend: 'p_keen', shield_bash: 'p_keen', whirlwind: 'p_bloodlust', bloodrage: 'p_bloodlust', earthsplitter: 'p_momentum', executioner: 'p_frenzy',
  iron_skin: 'p_bulwark', war_cry: 'p_bulwark', holy_smite: 'p_fortify', judgement: 'p_rally',
  power_shot: 'p_steady', poison_arrow: 'p_steady', multishot: 'p_aim', frost_arrow: 'p_aim', arrow_storm: 'p_volley', deadeye: 'p_focus',
  wolf_companion: 'p_venom', plague_arrow: 'p_venom', alpha_pack: 'p_pack', toxic_rain: 'p_toxins',
  fireball: 'p_arcane', blood_lance: 'p_arcane', flame_wave: 'p_kindle', chain_lightning: 'p_kindle', meteor: 'p_inferno', blizzard: 'p_conduct',
  raise_skeleton: 'p_bloodpact', hemorrhage: 'p_bloodpact', lich_form: 'p_grave', army_dead: 'p_sanguine',
  // the passives themselves
  p_keen: 'double_slash', p_bloodlust: 'rend', p_momentum: 'whirlwind', p_frenzy: 'bloodrage', p_crusher: 'earthsplitter', p_bloodthirst: 'executioner',
  p_bulwark: 'shield_bash', p_fortify: 'iron_skin', p_rally: 'war_cry', p_zeal: 'holy_smite', p_valor: 'judgement',
  p_steady: 'rapid_fire', p_aim: 'power_shot', p_volley: 'multishot', p_focus: 'frost_arrow', p_eagle: 'arrow_storm', p_hawk: 'deadeye',
  p_venom: 'poison_arrow', p_pack: 'wolf_companion', p_toxins: 'plague_arrow', p_wild: 'alpha_pack', p_hunter: 'toxic_rain',
  p_arcane: 'magic_bolt', p_kindle: 'fireball', p_inferno: 'flame_wave', p_conduct: 'chain_lightning', p_ember: 'meteor', p_frost: 'blizzard',
  p_bloodpact: 'blood_lance', p_grave: 'raise_skeleton', p_sanguine: 'hemorrhage', p_undying: 'lich_form', p_lore: 'army_dead',
};
const AT = {
  // melee
  double_slash: [0, 2], p_keen: [1, 2], rend: [2, 1], shield_bash: [2, 3],
  p_bloodlust: [3, 1], whirlwind: [4, 0], bloodrage: [4, 1], p_momentum: [5, 0], p_frenzy: [5, 1], earthsplitter: [6, 0], executioner: [6, 1],
  p_crusher: [7, 0], p_bloodthirst: [7, 1], skullcrusher: [8, 0], bladestorm: [8, 1],
  p_bulwark: [3, 3], iron_skin: [4, 3], war_cry: [4, 4], p_fortify: [5, 3], p_rally: [5, 4], holy_smite: [6, 3], judgement: [6, 4],
  p_zeal: [7, 3], p_valor: [7, 4], aegis: [8, 3], hammer_dawn: [8, 4],
  // ranged
  rapid_fire: [0, 2], p_steady: [1, 2], power_shot: [2, 1], poison_arrow: [2, 3],
  p_aim: [3, 1], multishot: [4, 0], frost_arrow: [4, 1], p_volley: [5, 0], p_focus: [5, 1], arrow_storm: [6, 0], deadeye: [6, 1],
  p_eagle: [7, 0], p_hawk: [7, 1], ricochet: [8, 0], snipe: [8, 1],
  p_venom: [3, 3], wolf_companion: [4, 3], plague_arrow: [4, 4], p_pack: [5, 3], p_toxins: [5, 4], alpha_pack: [6, 3], toxic_rain: [6, 4],
  p_wild: [7, 3], p_hunter: [7, 4], snare_shot: [8, 3], dire_wolves: [8, 4],
  // magic
  magic_bolt: [0, 2], p_arcane: [1, 2], fireball: [2, 1], blood_lance: [2, 3],
  p_kindle: [3, 1], flame_wave: [4, 0], chain_lightning: [4, 1], p_inferno: [5, 0], p_conduct: [5, 1], meteor: [6, 0], blizzard: [6, 1],
  p_ember: [7, 0], p_frost: [7, 1], immolate: [8, 0], storm_surge: [8, 1],
  p_bloodpact: [3, 3], raise_skeleton: [4, 3], hemorrhage: [4, 4], p_grave: [5, 3], p_sanguine: [5, 4], lich_form: [6, 3], army_dead: [6, 4],
  p_undying: [7, 3], p_lore: [7, 4], soul_siphon: [8, 3], bone_storm: [8, 4],
};
export const ABILITIES = Object.fromEntries([...BASE, ...EXTRA].map((x) => {
  if (PARENT[x.id]) x.parent = PARENT[x.id];
  [x.row, x.col] = AT[x.id];
  return [x.id, x];
}));
export const ROWS = 9, COLS = 5;
export const BAR_SIZE = 4;

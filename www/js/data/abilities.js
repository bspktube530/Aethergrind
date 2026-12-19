// Three ability trees. Each node costs one point from its own tree and needs its parent.
// mult = damage as a multiple of your normal biggest hit, per hit.
export const TREES = {
  melee:  { name: 'Melee', skills: 'Attack + Strength', per: 'every 10 combined levels', color: '#ff8a70' },
  ranged: { name: 'Range', skills: 'Ranged', per: 'every 5 levels', color: '#8fe07a' },
  magic:  { name: 'Magic', skills: 'Magic', per: 'every 5 levels', color: '#7ab8ff' },
};
const a = (tree, id, parent, name, path, mana, cd, fx, color, desc, effect) => ({ tree, id, parent, name, path, mana, cd: cd * 1000, fx, color, desc, ...effect });

const ACTIVES = [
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
  a('melee', 'skullcrusher', 'p_crusher', 'Skullcrusher', 'Berserker', 22, 20, 'crack', '#ff9a50', 'One crushing overhead blow that stuns for a long time.', { hits: 1, mult: 3, stun: 3500 }),
  a('melee', 'bladestorm', 'p_bloodthirst', 'Bladestorm', 'Berserker', 28, 26, 'spin', '#ffd9d0', 'Four whirling cuts around you.', { hits: 4, mult: 0.8, aoe: 150 }),
  a('melee', 'aegis', 'p_zeal', 'Aegis', 'Guardian', 22, 40, 'aura', '#9fe8ff', 'A heavy ward that soaks 70% of your health for 8s.', { ward: 0.7, wardMs: 8000 }),
  a('melee', 'hammer_dawn', 'p_valor', 'Hammer of Dawn', 'Guardian', 30, 28, 'smite', '#fff3a0', 'Radiant hammer: hits and stuns nearby foes, heals you.', { hits: 1, mult: 3.2, aoe: 180, stun: 2500, heal: 0.15 }),
  a('ranged', 'ricochet', 'p_eagle', 'Ricochet Shot', 'Sharpshooter', 24, 16, 'arrows', '#ffd23f', 'An arrow that bounces through a whole group.', { hits: 4, mult: 0.6, aoe: 200 }),
  a('ranged', 'snipe', 'p_hawk', 'Snipe', 'Sharpshooter', 30, 28, 'beam', '#ff9a3f', 'A single enormous shot.', { hits: 1, mult: 4.4 }),
  a('ranged', 'snare_shot', 'p_wild', 'Snare Shot', 'Beastmaster', 18, 18, 'burst', '#c9b8a0', 'A net that pins a group in place.', { hits: 1, mult: 1.2, aoe: 160, stun: 3500 }),
  a('ranged', 'dire_wolves', 'p_hunter', 'Dire Wolves', 'Beastmaster', 32, 55, 'summon', '#ffd23f', 'Two huge wolves fight for 25s.', { summon: { kind: 'wolf', count: 2, mult: 0.9, ms: 25000 } }),
  a('magic', 'immolate', 'p_ember', 'Immolate', 'Elementalist', 26, 20, 'fireball', '#ff7a1a', 'Set foes ablaze with a long, hot burn.', { hits: 1, mult: 2.4, aoe: 130, dot: { mult: 0.5, ticks: 8 } }),
  a('magic', 'storm_surge', 'p_frost', 'Storm Surge', 'Elementalist', 32, 26, 'lightning', '#d8f4ff', 'Three thunderclaps over a wide area.', { hits: 3, mult: 1.1, aoe: 260, stun: 1500 }),
  a('magic', 'soul_siphon', 'p_undying', 'Soul Siphon', 'Necromancer', 20, 18, 'drain', '#9dffd0', 'Costs 8% health, drains most of the damage back.', { hits: 1, mult: 3.2, leech: 0.8, hpCost: 0.08 }),
  a('magic', 'bone_storm', 'p_lore', 'Bone Storm', 'Necromancer', 30, 28, 'burst', '#e8e4d0', 'A whirl of bone shards around the target.', { hits: 5, mult: 0.6, aoe: 220 }),
];

// ---- Tree shape --------------------------------------------------------------------------------
// Every route from the first ability to a last one is exactly 19 nodes:
//   root, 4 passives, class ability, 3 passives, ability, 4 passives, ability, 3 passives, final ability.
// 19 points is what 95+ Ranged or Magic (or 190 Attack + Strength) earns, so finishing a tree takes level 99-ish play.
const SHAPE = {
  melee: {
    root: 'double_slash', shared: ['dmg', 'mana', 'cost', 'cdr'],
    classes: [
      { a1: 'rend', t2: ['dot', 'dmg', 'cdr'], paths: [
        { a2: 'whirlwind', t3: ['dmg', 'cost', 'dot', 'mana'], a3: 'earthsplitter', t4: ['dmg', 'cdr', 'cost'], a4: 'skullcrusher' },
        { a2: 'bloodrage', t3: ['dmg', 'cdr', 'dmg', 'dot'], a3: 'executioner', t4: ['dot', 'dmg', 'cdr'], a4: 'bladestorm' }] },
      { a1: 'shield_bash', t2: ['dr', 'mana', 'dr'], paths: [
        { a2: 'iron_skin', t3: ['dr', 'regen', 'dr', 'mana'], a3: 'holy_smite', t4: ['dr', 'regen', 'dmg'], a4: 'aegis' },
        { a2: 'war_cry', t3: ['dmg', 'dr', 'cdr', 'regen'], a3: 'judgement', t4: ['dmg', 'cdr', 'dr'], a4: 'hammer_dawn' }] },
    ],
  },
  ranged: {
    root: 'rapid_fire', shared: ['dmg', 'cost', 'mana', 'cdr'],
    classes: [
      { a1: 'power_shot', t2: ['dmg', 'cdr', 'cost'], paths: [
        { a2: 'multishot', t3: ['dmg', 'cdr', 'cost', 'dmg'], a3: 'arrow_storm', t4: ['dmg', 'cost', 'cdr'], a4: 'ricochet' },
        { a2: 'frost_arrow', t3: ['dmg', 'stun', 'cdr', 'dmg'], a3: 'deadeye', t4: ['dmg', 'dmg', 'cdr'], a4: 'snipe' }] },
      { a1: 'poison_arrow', t2: ['dot', 'summon', 'mana'], paths: [
        { a2: 'wolf_companion', t3: ['summon', 'dmg', 'summon', 'regen'], a3: 'alpha_pack', t4: ['summon', 'mana', 'cdr'], a4: 'dire_wolves' },
        { a2: 'plague_arrow', t3: ['dot', 'dot', 'dmg', 'cdr'], a3: 'toxic_rain', t4: ['dot', 'dmg', 'cost'], a4: 'snare_shot' }] },
    ],
  },
  magic: {
    root: 'magic_bolt', shared: ['dmg', 'mana', 'cost', 'cdr'],
    classes: [
      { a1: 'fireball', t2: ['dot', 'dmg', 'mana'], paths: [
        { a2: 'flame_wave', t3: ['dmg', 'dot', 'cost', 'dmg'], a3: 'meteor', t4: ['dmg', 'dot', 'cdr'], a4: 'immolate' },
        { a2: 'chain_lightning', t3: ['cdr', 'dmg', 'stun', 'cost'], a3: 'blizzard', t4: ['stun', 'cdr', 'dmg'], a4: 'storm_surge' }] },
      { a1: 'blood_lance', t2: ['summon', 'mana', 'dot'], paths: [
        { a2: 'raise_skeleton', t3: ['summon', 'dr', 'summon', 'mana'], a3: 'lich_form', t4: ['dr', 'summon', 'cdr'], a4: 'soul_siphon' },
        { a2: 'hemorrhage', t3: ['dot', 'regen', 'dot', 'dmg'], a3: 'army_dead', t4: ['dmg', 'dot', 'cdr'], a4: 'bone_storm' }] },
    ],
  },
};

// What one passive gives. Several of the same kind stack.
export const PASSIVE_STATS = {
  dmg:    { value: 0.04, text: (v) => `+${Math.round(v * 100)}% ability damage.` },
  cdr:    { value: 0.04, text: (v) => `Cooldowns ${Math.round(v * 100)}% shorter.` },
  cost:   { value: 0.05, text: (v) => `Abilities cost ${Math.round(v * 100)}% less mana.` },
  mana:   { value: 10,   text: (v) => `+${v} maximum mana.` },
  regen:  { value: 0.3,  text: (v) => `+${v} mana per second.` },
  dr:     { value: 0.03, text: (v) => `Take ${Math.round(v * 100)}% less damage.` },
  dot:    { value: 0.15, text: (v) => `Bleeds, burns and poisons hurt ${Math.round(v * 100)}% more.` },
  summon: { value: 0.1,  text: (v) => `Summons hit ${Math.round(v * 100)}% harder and stay ${Math.round(v * 100)}% longer.` },
  stun:   { value: 0.15, text: (v) => `Stuns last ${Math.round(v * 100)}% longer.` },
};
const NAMES = {
  dmg: ['Keen Edge', 'Honed Focus', 'Brutal Force', 'Killer Instinct', 'Merciless', 'Ruthless Strikes', 'Devastation', 'Overkill', 'Relentless Power', 'Lethal Precision', 'Wrath', 'Perfect Form'],
  cdr: ['Quick Recovery', 'Fluid Motion', 'Rapid Cadence', 'Second Wind', 'Swift Hands', 'Tempo', 'Haste', 'Flow State', 'Quickening', 'Rhythm', 'Reflexes', 'Time Dilation'],
  cost: ['Efficiency', 'Thrift', 'Calm Mind', 'Economy of Motion', 'Frugal Casting', 'Lean Technique', 'Conservation', 'Discipline', 'Minimalism', 'Clear Head', 'Measured Breath', 'Spare Effort'],
  mana: ['Deep Reserves', 'Well of Power', 'Inner Spring', 'Brimming Soul', 'Vessel', 'Wellspring', 'Reservoir', 'Vital Pool', 'Boundless', 'Overflow', 'Deep Breath', 'Font of Might'],
  regen: ['Steady Breath', 'Meditation', 'Renewal', 'Calm Waters', 'Spirit Flow', 'Second Spring', 'Recovery', 'Trickle', 'Tranquility', 'Balance', 'Serenity', 'Respite'],
  dr: ['Thick Skin', 'Bulwark', 'Stoneward', 'Resolve', 'Hardened', 'Fortitude', 'Iron Will', 'Bastion', 'Stalwart', 'Unyielding', 'Heart of Oak', 'Resilience'],
  dot: ['Bloodlust', 'Festering', 'Lingering Pain', 'Virulence', 'Smoulder', 'Gnaw', 'Toxin', 'Seared Wounds', 'Rot', 'Cruel Barbs', 'Slow Death', 'Open Wounds'],
  summon: ['Pack Bond', 'Call of the Wild', 'Loyal Servants', 'Grave Bond', 'Command', 'Dominion', 'Tether', 'Legion', 'Rally the Dead', 'Shepherd', 'Kinship', 'Masterful Bonds'],
  stun: ['Deep Freeze', 'Crushing Blows', 'Staggering', 'Concussive', 'Numbing', 'Shock Wave', 'Paralytic', 'Daze', 'Heavy Hand', 'Cold Grip', 'Lockdown', 'Stupor'],
};
const NAME_OFFSET = { melee: 0, ranged: 4, magic: 8 };

const CLASS_NAMES = { melee: ['Berserker', 'Guardian'], ranged: ['Sharpshooter', 'Beastmaster'], magic: ['Elementalist', 'Necromancer'] };
const BYID = Object.fromEntries(ACTIVES.map((x) => [x.id, x]));
const NODES = [];
for (const [tree, shape] of Object.entries(SHAPE)) {
  const used = {};
  const place = (id, parent, row, col) => { const x = BYID[id]; x.parent = parent; x.row = row; x.col = col; NODES.push(x); return id; };
  // seg: which stretch of the route (1-4); rank: position inside it; branch 0 shared, 1 left class, 2 right class; side 0/1: which of the two routes
  const passives = (parent, stats, row, col, meta) => stats.reduce((prev, stat, i) => {
    const n = (used[stat] = (used[stat] || 0) + 1) - 1, id = `p_${tree}_${stat}_${n + 1}`, v = PASSIVE_STATS[stat].value;
    const name = NAMES[stat][(n + NAME_OFFSET[tree]) % NAMES[stat].length];
    NODES.push({ tree, id, parent: prev, name, path: meta.path, passive: { [stat]: v }, stat, branch: meta.branch, seg: meta.seg, rank: i + 1, side: meta.side,
      mana: 0, cd: 0, fx: 'passive', color: TREES[tree].color, desc: PASSIVE_STATS[stat].text(v), row: row + i, col });
    return id;
  }, parent);
  place(shape.root, null, 0, 2);
  const top = passives(shape.root, shape.shared, 1, 2, { path: 'Basics', branch: 0, seg: 1, side: 0 });
  shape.classes.forEach((cl, k) => {
    const left = k === 0, cc = left ? 1 : 3, path = left ? CLASS_NAMES[tree][0] : CLASS_NAMES[tree][1];
    place(cl.a1, top, 5, cc);
    const t2 = passives(cl.a1, cl.t2, 6, cc, { path, branch: k + 1, seg: 2, side: 0 });
    cl.paths.forEach((pt, j) => {
      const col = left ? j : 3 + j, side = j + 1;
      place(pt.a2, t2, 9, col);
      const t3 = passives(pt.a2, pt.t3, 10, col, { path, branch: k + 1, seg: 3, side });
      place(pt.a3, t3, 14, col);
      const t4 = passives(pt.a3, pt.t4, 15, col, { path, branch: k + 1, seg: 4, side });
      place(pt.a4, t4, 18, col);
    });
  });
}
export const ABILITIES = Object.fromEntries(NODES.map((x) => [x.id, x]));
export const ROWS = 19, COLS = 5;
export const BAR_SIZE = 4;

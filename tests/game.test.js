import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, migrate } from '../www/js/core/state.js';
import { exportSave, importSave } from '../www/js/core/save.js';
import { Game } from '../www/js/core/game.js';
import { ITEMS } from '../www/js/data/items.js';
import { MONSTERS } from '../www/js/data/monsters.js';
import { NODES, RECIPES } from '../www/js/data/nodes.js';
import { AREAS } from '../www/js/data/areas.js';
import { NPCS, SHOPS } from '../www/js/data/npcs.js';
import { CRAFT_RECIPES } from '../www/js/data/recipes.js';
import { craft, craftBlocker } from '../www/js/systems/crafting.js';
import { powerLevel, compareStats } from '../www/js/systems/gear.js';
import { QUESTS } from '../www/js/data/quests.js';
import { SKILLS } from '../www/js/data/skills.js';
import { levelFor, xpForLevel, addXp, maxHp } from '../www/js/systems/progression.js';
import * as inv from '../www/js/systems/inventory.js';
import { equip, unequip } from '../www/js/systems/equipment.js';
import { buy, sell } from '../www/js/systems/shop.js';
import { accept, claim, status, notify } from '../www/js/systems/quests.js';
import { rollDrops, chanceText } from '../www/js/systems/loot.js';
import { kill, spawnMonster, playerStats } from '../www/js/systems/combat.js';
import { startGather } from '../www/js/systems/gathering.js';

// Deterministic random numbers so tests repeat exactly.
const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const newGame = (seed = 1) => new Game(newState(), seeded(seed));
const run = (game, ms) => { for (let t = 0; t < ms; t += 50) game.update(50); };
const slotOf = (game, id) => game.state.inventory.findIndex((s) => s?.id === id);

test('data is consistent', () => {
  for (const item of Object.values(ITEMS)) { assert.ok(item.value >= 0 && item.sell >= 0, item.id); if (item.value) assert.ok(item.sell < item.value, `${item.id} must sell below buy price`); }
  for (const m of Object.values(MONSTERS)) {
    assert.ok(m.hp > 0 && m.xp > 0 && m.maxHit > 0 && m.respawn > 0 && m.gold[0] <= m.gold[1], m.id);
    for (const d of m.drops) { assert.ok(ITEMS[d.item], d.item); assert.ok(d.chance > 0 && d.chance <= 1); assert.ok(d.qty[0] >= 1 && d.qty[0] <= d.qty[1]); }
  }
  for (const a of Object.values(AREAS)) {
    a.monsters.forEach((x) => assert.ok(MONSTERS[x.id])); a.nodes.forEach((x) => assert.ok(NODES[x.id]));
    a.npcs.forEach((x) => assert.ok(NPCS[x.id])); a.exits.forEach((e) => assert.ok(AREAS[e.to]));
  }
  Object.values(SHOPS).flat().forEach((id) => assert.ok(ITEMS[id], id));
  for (const n of Object.values(NODES)) { assert.ok(SKILLS[n.skill]); if (n.item) assert.ok(ITEMS[n.item] && n.xp > 0); }
  RECIPES.forEach((r) => assert.ok(ITEMS[r.from] && ITEMS[r.to]));
  for (const q of Object.values(QUESTS)) {
    assert.ok(NPCS[q.giver]);
    Object.keys(q.rewards.xp || {}).forEach((s) => assert.ok(SKILLS[s], s));
    (q.rewards.items || []).forEach(([i]) => assert.ok(ITEMS[i], i));
    q.steps.forEach((s) => { if (s.type === 'kill') assert.ok(MONSTERS[s.target]); if (s.type === 'collect') assert.ok(ITEMS[s.target]); });
  }
});

test('xp curve and multi-level gains', () => {
  assert.equal(xpForLevel(2), 83);
  assert.equal(xpForLevel(10), 1154);
  assert.equal(levelFor(82), 1);
  assert.equal(levelFor(83), 2);
  const game = newGame();
  let ups = 0; game.events.on('levelup', () => ups++);
  const before = maxHp(game.state);
  addXp(game, 'hitpoints', 1154);
  assert.equal(levelFor(game.state.xp.hitpoints), 10);
  assert.equal(ups, 1);
  assert.equal(maxHp(game.state), before + 27);
});

test('inventory stacking and capacity', () => {
  const s = newState();
  s.inventory.fill(null);
  assert.equal(inv.add(s, 'ash_log', 120), 0);
  assert.equal(s.inventory.filter(Boolean).length, 3);
  assert.equal(inv.add(s, 'iron_sword', 30), 30 - 21);
  assert.equal(inv.add(s, 'copper_ore', 1), 1);
  assert.equal(inv.remove(s, 'ash_log', 121), false);
  assert.equal(inv.remove(s, 'ash_log', 120), true);
  assert.equal(inv.count(s, 'ash_log'), 0);
});

test('a full bag never destroys a rare drop', () => {
  const game = newGame();
  game.state.inventory = game.state.inventory.map(() => ({ id: 'rusty_sword', qty: 1 }));
  inv.give(game, 'broodfang_blade', 1);
  assert.deepEqual(game.state.pending, [{ id: 'broodfang_blade', qty: 1 }]);
  assert.equal(game.state.collection.broodfang_blade, 1);
  inv.claimPending(game);
  assert.equal(game.state.pending.length, 1);
  game.state.inventory[0] = null;
  inv.claimPending(game);
  assert.equal(game.state.pending.length, 0);
  assert.equal(inv.count(game.state, 'broodfang_blade'), 1);
});

test('equipment swaps neither lose nor duplicate items', () => {
  const game = newGame();
  const total = () => game.state.inventory.filter(Boolean).length + Object.values(game.state.equipment).filter(Boolean).length;
  inv.add(game.state, 'plank_shield'); inv.add(game.state, 'ash_bow');
  const n = total();
  assert.ok(equip(game, slotOf(game, 'rusty_sword')));
  assert.ok(equip(game, slotOf(game, 'plank_shield')));
  assert.ok(equip(game, slotOf(game, 'ash_bow')));
  assert.equal(game.state.equipment.weapon, 'ash_bow');
  assert.equal(game.state.equipment.shield, null);
  assert.equal(total(), n);
  assert.ok(unequip(game, 'weapon'));
  assert.equal(total(), n);
});

test('level requirements and better gear', () => {
  const game = newGame();
  inv.add(game.state, 'iron_sword');
  assert.equal(equip(game, slotOf(game, 'iron_sword')), false);
  equip(game, slotOf(game, 'rusty_sword'));
  const weak = playerStats(game.state);
  addXp(game, 'attack', 500);
  assert.ok(equip(game, slotOf(game, 'iron_sword')));
  const strong = playerStats(game.state);
  assert.ok(strong.maxHit > weak.maxHit && strong.attack > weak.attack);
});

test('shops reject invalid trades', () => {
  const game = newGame();
  const s = game.state;
  assert.equal(buy(game, 'smith', 'iron_body', 1), false);
  assert.equal(buy(game, 'smith', 'broodfang_blade', 1), false);
  assert.equal(buy(game, 'general', 'bread', -5), false);
  assert.equal(s.gold, 30);
  assert.ok(buy(game, 'general', 'bread', 2));
  assert.equal(s.gold, 14);
  assert.equal(sell(game, 'ash_log', 1), false);
  assert.equal(sell(game, 'bread', 99), false);
  assert.ok(sell(game, 'bread', 7));
  assert.equal(s.gold, 28);
  inv.add(s, 'brood_sigil');
  assert.equal(sell(game, 'brood_sigil', 1), false);
  equip(game, slotOf(game, 'rusty_sword'));
  assert.equal(sell(game, 'rusty_sword', 1), false);
});

test('loot chance is exactly what it says', () => {
  const table = [{ item: 'broodfang_blade', chance: 0.01, qty: [1, 1] }];
  assert.equal(rollDrops(table, () => 0.0099).length, 1);
  assert.equal(rollDrops(table, () => 0.01).length, 0);
  assert.equal(chanceText(0.01), '1%');
  assert.equal(chanceText(0.015), '1.5%');
  assert.equal(chanceText(1), '100%');
});

test('monsters drop materials, never equipment', () => {
  for (const m of Object.values(MONSTERS)) for (const d of m.drops) assert.ok(!ITEMS[d.item].slot, `${m.id} drops ${d.item}`);
  const boss = MONSTERS.broodmother.drops.map((d) => d.item);
  for (const part of ['brood_leg', 'brood_fang', 'brood_eye', 'brood_web', 'brood_hide']) assert.ok(boss.includes(part), part);
});

test('Broodmother weapons need a leg plus one more part; armour sets use hide', () => {
  const mats = (id) => CRAFT_RECIPES.find((r) => r.out === id).mats;
  for (const [weapon, part] of [['broodfang_blade', 'brood_fang'], ['eye_broodmother', 'brood_eye'], ['widowstring_bow', 'brood_web']]) assert.ok(mats(weapon).brood_leg && mats(weapon)[part], weapon);
  for (const slot of ['head', 'body', 'legs', 'feet', 'hands']) {
    assert.ok(mats(`brood_melee_${slot}`).brood_hide && mats(`brood_melee_${slot}`).iron_ore);
    assert.ok(mats(`brood_magic_${slot}`).brood_hide && mats(`brood_magic_${slot}`).spider_silk);
    assert.deepEqual(Object.keys(mats(`brood_range_${slot}`)), ['brood_hide']);
  }
});

test('crafting takes materials and gold, gives the item and xp, and never profits on resale', () => {
  for (const r of CRAFT_RECIPES) {
    const cost = r.gold + Object.entries(r.mats).reduce((n, [id, q]) => n + ITEMS[id].sell * q, 0);
    assert.ok(ITEMS[r.out].sell * r.qty <= cost, r.out);
    assert.ok(ITEMS[r.out] && SKILLS[r.skill] && r.xp > 0);
  }
  const game = newGame();
  const sword = CRAFT_RECIPES.find((r) => r.id === 'bronze_sword');
  assert.equal(craftBlocker(game.state, sword), 'Missing materials');
  assert.equal(craft(game, sword), false);
  inv.add(game.state, 'copper_ore', 3); inv.add(game.state, 'tin_ore', 2);
  assert.ok(craft(game, sword));
  assert.equal(inv.count(game.state, 'bronze_sword'), 1);
  assert.equal(inv.count(game.state, 'copper_ore'), 0);
  assert.equal(game.state.gold, 15);
  assert.equal(game.state.xp.smithing, 45);
  assert.equal(craftBlocker(game.state, CRAFT_RECIPES.find((r) => r.id === 'iron_body')), 'Needs Smithing 8');
});

test('power level follows the weapon style; comparisons point the right way', () => {
  const game = newGame();
  const s = game.state;
  addXp(game, 'attack', 1154); addXp(game, 'magic', 83);
  s.equipment.weapon = 'rusty_sword';
  assert.deepEqual(powerLevel(s), { total: 11 + 11, gear: 11, skills: 11, style: 'melee' });
  s.equipment.weapon = 'apprentice_staff';
  assert.equal(powerLevel(s).skills, 2);
  const before = playerStats(s);
  s.equipment.neck = 'fang_amulet';
  assert.equal(playerStats(s).attack, before.attack); // melee bonus does nothing for a staff
  s.equipment.neck = 'sage_amulet';
  assert.ok(playerStats(s).attack > before.attack);
  const rows = Object.fromEntries(compareStats('iron_sword', 'rusty_sword').map(([k, , d]) => [k, d]));
  assert.ok(rows.Accuracy > 0 && rows.Power > 0);
  assert.ok(compareStats('rusty_sword', 'iron_sword')[0][2] < 0);
});

test('one death pays out once', () => {
  const game = newGame();
  const m = spawnMonster('young_spider', 100);
  kill(game, m);
  const { gold } = game.state, xp = game.state.xp.attack;
  kill(game, m);
  assert.equal(game.state.gold, gold);
  assert.equal(game.state.xp.attack, xp);
  assert.equal(game.state.kills.young_spider, 1);
});

test('tutorial completes through real actions and can only be claimed once', () => {
  const game = newGame();
  assert.ok(accept(game, 'first_steps'));
  game.command({ type: 'move', x: 300 }); run(game, 3000);
  game.events.emit('action', { type: 'openBag' });
  equip(game, slotOf(game, 'rusty_sword'));
  game.enter('woods', 600);
  game.command({ type: 'monster', ref: game.monsters[0] }); run(game, 40000);
  const tree = game.nodes[0];
  game.command({ type: 'node', ref: tree, x: tree.x }); run(game, 30000);
  assert.equal(status(game.state, 'first_steps'), 'ready');
  const gold = game.state.gold;
  assert.ok(claim(game, 'first_steps'));
  assert.equal(game.state.gold, gold + 60);
  assert.equal(claim(game, 'first_steps'), false);
  assert.equal(inv.count(game.state, 'ash_bow'), 1);
});

test('collect quests consume materials; chains unlock in order', () => {
  const game = newGame();
  assert.equal(accept(game, 'webbed_path'), false);
  accept(game, 'materials');
  inv.add(game.state, 'ash_log', 8); inv.add(game.state, 'copper_ore', 6);
  assert.ok(claim(game, 'materials'));
  assert.equal(inv.count(game.state, 'ash_log'), 2);
  accept(game, 'clearing');
  for (let i = 0; i < 5; i++) notify(game, 'kill', 'forest_spider');
  claim(game, 'clearing');
  assert.equal(status(game.state, 'webbed_path'), 'available');
});

test('all gathering skills and cooking work', () => {
  for (const [area, node] of [['woods', 'ash_tree'], ['woods', 'copper_rock'], ['woods', 'tin_rock'], ['woods', 'silver_spot'], ['woods', 'meadow_herb']]) {
    const game = newGame(3);
    game.enter(area, 100);
    const n = game.nodes.find((x) => x.def.id === node);
    game.state.x = n.x;
    assert.ok(startGather(game, n), node);
    run(game, 40000);
    assert.ok(inv.count(game.state, n.def.item) > 0, node);
    assert.ok(game.state.xp[n.def.skill] > 0, node);
  }
  const game = newGame(3);
  inv.add(game.state, 'raw_silverfin', 10);
  startGather(game, game.nodes[0]); run(game, 30000);
  assert.equal(inv.count(game.state, 'raw_silverfin'), 0);
  assert.ok(inv.count(game.state, 'cooked_silverfin') > 0);
});

test('tool and level requirements are enforced', () => {
  const game = newGame();
  game.enter('nest', 100);
  assert.equal(startGather(game, game.nodes[0]), false);
  game.enter('woods', 100);
  game.state.inventory.fill(null);
  assert.equal(startGather(game, game.nodes[0]), false);
});

test('bows use arrows', () => {
  for (const [weapon, ammo] of [['ash_bow', 'arrow']]) {
    const game = newGame(5);
    inv.add(game.state, weapon); inv.add(game.state, ammo, 50);
    equip(game, slotOf(game, weapon));
    game.enter('woods', 600);
    game.command({ type: 'monster', ref: game.monsters[0] }); game.state.settings.autoHunt = false;
    run(game, 30000);
    assert.ok(inv.count(game.state, ammo) < 50);
    assert.equal(game.monsters.filter((m) => m.type === 'young_spider').some((m) => game.state.kills.young_spider), true);
  }
});

test('magic needs no runes, and boots can be worn', () => {
  const game = newGame(5);
  inv.add(game.state, 'apprentice_staff'); inv.add(game.state, 'leather_boots');
  equip(game, slotOf(game, 'apprentice_staff'));
  assert.ok(equip(game, slotOf(game, 'leather_boots')));
  assert.equal(game.state.equipment.feet, 'leather_boots');
  game.enter('woods', 600);
  game.command({ type: 'monster', ref: game.monsters[0] });
  run(game, 40000);
  assert.ok(game.state.kills.young_spider >= 1);
  assert.equal(inv.count(game.state, 'spark_shard'), 0);
});

test('areas connect and are remembered', () => {
  const game = newGame();
  const travel = () => { const exit = game.area.exits.at(-1); game.command({ type: 'exit', ref: exit, x: exit.x }); run(game, 30000); };
  travel(); assert.equal(game.area.id, 'woods');
  travel(); assert.equal(game.area.id, 'nest');
  assert.deepEqual(game.state.unlocked, ['greyhaven', 'woods', 'nest']);
});

test('waypoints unlock by walking near, then town can teleport to them', () => {
  const game = newGame();
  assert.equal(game.teleport('woods'), false);
  game.enter('woods', 110);
  let unlocked = 0; game.events.on('waypoint', () => unlocked++);
  game.command({ type: 'move', x: 1500 }); run(game, 12000);
  assert.ok(game.state.waypoints.includes('woods'));
  assert.equal(unlocked, 1);
  assert.equal(game.teleport('greyhaven'), false); // not from the field
  assert.ok(game.portal()); run(game, 2000);
  assert.equal(game.area.id, 'greyhaven');
  assert.equal(game.portal(), false); // no portal in town
  assert.equal(game.teleport('nest_lair'), false); // still locked
  assert.ok(game.teleport('woods'));
  assert.equal(game.area.id, 'woods');
  assert.equal(game.state.x, 1540);
});

test('walking cancels a portal, and older saves gain the town waypoint', () => {
  const game = newGame();
  game.enter('woods', 500);
  game.portal(); run(game, 500);
  game.command({ type: 'move', x: 700 }); run(game, 3000);
  assert.equal(game.area.id, 'woods');
  assert.deepEqual(migrate({ xp: {}, gold: 5 }).waypoints, ['greyhaven']);
  assert.deepEqual(migrate({ waypoints: ['woods', 'bogus'] }).waypoints, ['greyhaven', 'woods']);
});

test('saves round-trip, and old or damaged saves are repaired', () => {
  const s = newState();
  s.gold = 999; s.xp.magic = 5000;
  const back = importSave(exportSave(s));
  assert.equal(back.gold, 999);
  assert.equal(back.xp.magic, 5000);
  const fixed = migrate({ gold: -5, xp: { attack: 100 }, inventory: [{ id: 'nope', qty: 3 }, { id: 'bread', qty: 2 }], equipment: { weapon: 'bread' }, area: 'moon' });
  assert.equal(fixed.gold, 30);
  assert.equal(fixed.xp.attack, 100);
  assert.equal(fixed.xp.mining, 0);
  assert.equal(fixed.inventory[0], null);
  assert.equal(fixed.inventory[1].qty, 2);
  assert.equal(fixed.equipment.weapon, null);
  assert.equal(fixed.area, 'greyhaven');
  assert.throws(() => importSave('garbage'));
});

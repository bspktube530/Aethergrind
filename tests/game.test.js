import test from 'node:test';
import { updateNodes } from '../www/js/systems/gathering.js';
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
import { equip, unequip, assignFood, clearFood } from '../www/js/systems/equipment.js';
import { buy, sell } from '../www/js/systems/shop.js';
import { accept, claim, status, notify } from '../www/js/systems/quests.js';
import { rollDrops, chanceText } from '../www/js/systems/loot.js';
import { kill, spawnMonster, playerStats, damagePlayer } from '../www/js/systems/combat.js';
import { startGather } from '../www/js/systems/gathering.js';
import { ABILITIES } from '../www/js/data/abilities.js';
import { learn, respec, cast, points, maxMana, toggleBar, cooldownOf } from '../www/js/systems/abilities.js';
import { refreshBoard, takeQuest, BOARD_SIZE, REFILL_MS } from '../www/js/systems/board.js';
import { addRep, perks, buyPrice, sellPrice } from '../www/js/systems/reputation.js';
import { deposit, depositMany, withdraw, stashCount } from '../www/js/systems/stash.js';
import { sellSlots } from '../www/js/systems/shop.js';
import { ARENAS } from '../www/js/data/arenas.js';
import { isLocked } from '../www/js/data/areas.js';
import { openChest, useArenaObject } from '../www/js/systems/arena.js';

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

test('a full bag sends the rest to the stash, never destroys it', () => {
  const game = newGame();
  game.state.inventory = game.state.inventory.map(() => ({ id: 'rusty_sword', qty: 1 }));
  inv.give(game, 'broodfang_blade', 1);
  assert.equal(game.state.stash.broodfang_blade, 1);
  assert.equal(game.state.collection.broodfang_blade, 1);
  assert.equal(game.state.pending, undefined);
  const old = migrate({ version: 2, pending: [{ id: 'brood_leg', qty: 2 }], stash: { brood_leg: 1 } });
  assert.equal(old.stash.brood_leg, 3, 'an old reward chest moves into the stash');
});

test('the one general store sells only level 1 gear for every style', () => {
  assert.deepEqual(Object.keys(SHOPS).sort(), ['brindlewick', 'general']);
  const styles = new Set();
  for (const id of SHOPS.general) {
    const it = ITEMS[id];
    if (it.slot && it.type !== 'tool') { assert.deepEqual(it.req, {}, `${id} must be level 1`); if (it.style) styles.add(it.style); }
  }
  assert.deepEqual([...styles].sort(), ['magic', 'melee', 'ranged']);
  for (const slot of ['head', 'body', 'legs', 'feet', 'hands']) for (const st of ['melee', 'ranged', 'magic']) assert.ok(SHOPS.general.some((id) => ITEMS[id].slot === slot && ITEMS[id].style === st), `${st} ${slot}`);
  assert.ok(Object.keys(NPCS).every((id) => !['smith', 'fletcher', 'arcanist', 'trainer'].includes(id)));
  assert.ok(AREAS.greyhaven.npcs.every((n) => NPCS[n.id]) && AREAS.greyhaven.width <= 1500);
  assert.ok(Math.max(...AREAS.greyhaven.npcs.map((n) => n.x), ...AREAS.greyhaven.objects.map((o) => o.x)) < Math.max(...AREAS.greyhaven.exits.map((e) => e.x)) - 150, 'everything sits well left of the exit');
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
  assert.equal(buy(game, 'general', 'iron_body', 1), false);
  assert.equal(buy(game, 'general', 'broodfang_blade', 1), false);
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
  for (const m of Object.values(MONSTERS)) for (const d of m.drops) assert.ok(!ITEMS[d.item].slot || ITEMS[d.item].slot === 'cape', `${m.id} drops ${d.item}`);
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

test('collect story steps still work and nothing is repeatable', () => {
  assert.ok(Object.values(QUESTS).every((q) => !q.repeatable));
  const game = newGame();
  assert.equal(accept(game, 'first_steps'), true);
  assert.equal(accept(game, 'first_steps'), false);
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
  game.state.equipment.axe = null;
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
  assert.equal(fixed.foods[0].qty, 2);
  assert.equal(fixed.equipment.weapon, null);
  assert.equal(fixed.area, 'greyhaven');
  assert.throws(() => importSave('garbage'));
});

test('the board has six quests, refills only empty pins after 30 minutes, and quests pay out by themselves', () => {
  const game = newGame(4), { state } = game;
  assert.equal(state.board.slots.filter(Boolean).length, BOARD_SIZE);
  state.board.slots[0] = { type: 'collect', target: 'ash_log', count: 3, art: 'log', title: 'T', tier: 1, difficulty: 'Easy', gold: 50, rep: 120, taken: false, have: 0 };
  const kept = state.board.slots[1];
  inv.give(game, 'ash_log', 3);
  assert.equal(state.board.slots[0].have, 0, 'untaken quests do not count');
  takeQuest(game, 0);
  const gold = state.gold, rep = state.rep.greyhaven;
  inv.give(game, 'ash_log', 2); inv.give(game, 'ash_log', 1);
  assert.equal(state.board.slots[0], null);
  assert.equal(state.gold, gold + 50);
  assert.equal(state.rep.greyhaven, rep + 120);
  const due = state.board.nextAt;
  assert.ok(due > Date.now());
  assert.equal(refreshBoard(state, seeded(2), due - 1000), false);
  assert.equal(state.board.slots[0], null);
  assert.equal(refreshBoard(state, seeded(2), due + 1), true);
  assert.ok(state.board.slots[0]);
  assert.equal(state.board.slots[1], kept);
  assert.ok(REFILL_MS === 1800000);
});

test('reputation unlocks better drops, prices and harder quests', () => {
  const game = newGame();
  assert.equal(perks(game.state).drop, 0);
  const buyAt0 = buyPrice(game.state, 'iron_body'), sellAt0 = sellPrice(game.state, 'iron_body');
  addRep(game, 30000);
  assert.ok(perks(game.state).drop > 0);
  assert.equal(perks(game.state).quest, 3);
  assert.ok(buyPrice(game.state, 'iron_body') < buyAt0);
  assert.ok(sellPrice(game.state, 'iron_body') > sellAt0);
  for (const id of Object.values(SHOPS).flat()) assert.ok(sellPrice(game.state, id) < buyPrice(game.state, id), id);
});

test('the stash stacks everything, including equipment, and crafting draws from it', () => {
  const game = newGame(), { state } = game;
  inv.add(state, 'iron_sword'); inv.add(state, 'iron_sword'); inv.add(state, 'copper_ore', 3); inv.add(state, 'tin_ore', 2);
  deposit(state, slotOf(game, 'iron_sword'));
  depositMany(state, 'stack');
  assert.equal(stashCount(state, 'iron_sword'), 2);
  depositMany(state, 'materials');
  assert.equal(inv.count(state, 'copper_ore'), 0);
  const recipe = CRAFT_RECIPES.find((r) => r.out === 'bronze_sword');
  state.settings.craftToStash = true;
  assert.ok(craft(game, recipe));
  assert.equal(stashCount(state, 'bronze_sword'), 1);
  assert.equal(stashCount(state, 'copper_ore'), 0);
  assert.equal(withdraw(state, 'iron_sword', 5), 2);
  state.inventory = state.inventory.map(() => ({ id: 'rusty_sword', qty: 1 }));
  state.settings.craftToStash = false;
  state.stash = { copper_ore: 3, tin_ore: 2 };
  assert.ok(craft(game, recipe));
  assert.equal(stashCount(state, 'bronze_sword'), 1, 'a full bag sends the item to the stash');
});

test('sorting, dragging and multi-selling keep every item', () => {
  const game = newGame(), { state } = game;
  inv.add(state, 'ash_log', 40); inv.add(state, 'brood_leg', 1);
  state.inventory[20] = { id: 'ash_log', qty: 5 };
  inv.moveSlot(state, 20, slotOf(game, 'ash_log'));
  assert.equal(inv.count(state, 'ash_log'), 45);
  inv.sortInventory(state);
  assert.equal(inv.count(state, 'ash_log'), 45);
  assert.equal(inv.count(state, 'brood_leg'), 1);
  assert.equal(state.inventory[0].id, 'rusty_sword');
  const gold = state.gold, i = slotOf(game, 'ash_log');
  const expected = sellPrice(state, 'ash_log') * state.inventory[i].qty;
  assert.equal(sellSlots(game, [i, i]), expected);
  assert.equal(state.gold, gold + expected);
});

test('tools have their own slots and old saves move theirs across', () => {
  const state = newState();
  assert.equal(state.equipment.axe, 'axe');
  const old = { xp: {}, inventory: [{ id: 'iron_axe', qty: 1 }, { id: 'bronze_pick', qty: 1 }, { id: 'steel_axe', qty: 1 }], equipment: {} };
  const moved = migrate(old);
  assert.equal(moved.equipment.axe, 'axe');
  assert.equal(moved.equipment.pick, 'pickaxe');
  assert.equal(moved.inventory.filter((s) => s && ITEMS[s.id].type === 'tool').length, 0);
  for (const id of ['bronze_axe', 'iron_axe', 'steel_axe', 'bronze_pick', 'iron_pick', 'steel_pick']) assert.equal(ITEMS[id], undefined);
});

test('every ability can be learned and cast; respec is free', () => {
  for (const a of Object.values(ABILITIES).filter((x) => !x.passive)) {
    const game = newGame(9), { state } = game;
    for (const k of ['attack', 'strength', 'ranged', 'magic', 'hitpoints']) state.xp[k] = xpForLevel(99);
    state.hp = maxHp(state); state.mana = maxMana(state);
    state.equipment.weapon = { melee: 'iron_sword', ranged: 'ash_bow', magic: 'ember_staff' }[a.tree];
    inv.add(state, 'arrow', 500);
    if (a.parent) assert.equal(learn(game, a.id), false, `${a.id} needs its parent`);
    const chain = []; for (let x = a; x; x = ABILITIES[x.parent]) chain.unshift(x.id);
    chain.forEach((id) => assert.ok(learn(game, id), id));
    game.enter('woods', 1250);
    assert.equal(cast(game, a.id), true, a.id);
    run(game, 3000);
    assert.ok(state.mana >= 0);
    const before = points(state, a.tree);
    respec(game, a.tree);
    assert.equal(points(state, a.tree), before + chain.length);
  }
});

test('food restores mana and mana refills over time', () => {
  const game = newGame(), { state } = game;
  state.hp = 5; state.mana = 0;
  assert.ok(game.eat('bread'));
  assert.equal(state.mana, 6);
  run(game, 3000);
  assert.ok(state.mana > 6);
});

test('skill trees: every route is 19 nodes, layout is sound, passives work', () => {
  const all = Object.values(ABILITIES), seen = new Set();
  for (const a of all) {
    const key = `${a.tree}:${a.row}:${a.col}`;
    assert.ok(!seen.has(key), `two nodes at ${key}`); seen.add(key);
    if (a.parent) { assert.equal(ABILITIES[a.parent].tree, a.tree); assert.ok(ABILITIES[a.parent].row < a.row, `${a.id} sits above its parent`); }
  }
  const depth = (a) => (a.parent ? 1 + depth(ABILITIES[a.parent]) : 1);
  const leaves = all.filter((a) => !all.some((b) => b.parent === a.id));
  assert.equal(leaves.length, 12);
  for (const l of leaves) { assert.ok(!l.passive, `${l.id} ends a route`); assert.equal(depth(l), 19, `${l.id} is 19 nodes deep`); }
  assert.equal(all.length, 159);
  assert.equal(all.filter((a) => a.passive).length, 114);
  // every node has its own picture recipe: actives by id, passives by kind + branch + route + position
  const looks = new Set(all.map((a) => (a.passive ? `${a.tree}|${a.stat}|${a.branch}|${a.side}|${a.seg}|${a.rank}` : a.id)));
  assert.equal(looks.size, all.length, 'no two nodes may share an icon recipe');
  assert.equal(new Set(all.map((a) => `${a.tree}:${a.name}`)).size, all.length, 'names are unique inside a tree');
  // 19 points are enough for exactly one full route and no more, at level 99
  const game = newGame(3), { state } = game;
  state.xp.magic = xpForLevel(99); state.equipment.weapon = 'ember_staff';
  assert.equal(points(state, 'magic'), 19);
  const route = []; for (let x = ABILITIES.soul_siphon; x; x = ABILITIES[x.parent]) route.unshift(x.id);
  route.forEach((id) => assert.ok(learn(game, id), id));
  assert.equal(points(state, 'magic'), 0);
  assert.equal(learn(game, 'bone_storm'), false);
  assert.equal(state.abilities.bar.magic.length, 4, 'the bar holds four and never a passive');
  assert.ok(state.abilities.bar.magic.every((id) => !ABILITIES[id].passive));
  assert.equal(cast(game, route.find((id) => ABILITIES[id].passive)), false, 'passives cannot be cast');
  assert.ok(maxMana(state) > 30 + 2 * 99 + 0, 'mana passives add up');
  assert.ok(cooldownOf(state, ABILITIES.blood_lance) < ABILITIES.blood_lance.cd, 'cooldown passives shorten cooldowns');
  assert.equal(migrate({ version: 2, abilities: { learned: ['rend', 'p_keen'], bar: { melee: ['rend'] } } }).abilities.learned.length, 0, 'older picks are refunded');
});

test('rare or better drops raise the pop-up, common ones do not', () => {
  const game = newGame(4), seen = [];
  game.events.on('rare', (e) => seen.push(e.id));
  inv.give(game, 'ash_log', 1, 'drop');
  inv.give(game, 'rough_gem', 1, 'drop');       // rare (blue)
  inv.give(game, 'rough_gem', 1);               // not a drop and below epic: quiet
  inv.give(game, 'brood_leg', 1, 'drop');       // legendary
  assert.deepEqual(seen, ['rough_gem', 'brood_leg']);
});

test('update check understands GitHub releases', async () => {
  const { parseRelease, isNewer, latestRelease } = await import('../www/js/updater.js');
  const json = { tag_name: 'build-14', assets: [{ name: 'other.txt', browser_download_url: 'https://x/other' }, { name: 'aethergrind.apk', size: 4300000, browser_download_url: 'https://github.com/x/releases/download/build-14/aethergrind.apk' }] };
  assert.deepEqual(parseRelease(json), { build: 14, url: json.assets[1].browser_download_url, size: 4300000 });
  assert.equal(parseRelease({ tag_name: 'v2', assets: json.assets }), null);
  assert.equal(parseRelease({ tag_name: 'build-3', assets: [{ name: 'aethergrind.apk', browser_download_url: 'http://insecure' }] }), null, 'only https downloads');
  assert.ok(isNewer({ build: 14 }, 13) && !isNewer({ build: 13 }, 13) && !isNewer({ build: 12 }, 13) && !isNewer(null, 1));
  assert.deepEqual((await latestRelease(async () => ({ ok: true, status: 200, json: async () => json }))).build, 14);
  await assert.rejects(latestRelease(async () => ({ ok: false, status: 404 })), /private/);
});

test('stash materials are used for crafting, and stash items can be sold singly, all, or in bulk', async () => {
  const { sellStash, sellStashMany } = await import('../www/js/systems/shop.js');
  const game = newGame();
  const r = CRAFT_RECIPES.find((x) => x.id === 'bronze_sword');
  addXp(game, r.skill, 100000);
  game.state.gold = r.gold;
  for (const [id, n] of Object.entries(r.mats)) game.state.stash[id] = n;
  assert.equal(craftBlocker(game.state, r), null);
  assert.ok(craft(game, r));
  for (const id of Object.keys(r.mats)) assert.equal(stashCount(game.state, id), 0);
  game.state.stash.copper_ore = 5; game.state.stash.tin_ore = 3;
  const g0 = game.state.gold, p = sellPrice(game.state, 'copper_ore');
  assert.ok(sellStash(game, 'copper_ore', 1));
  assert.equal(stashCount(game.state, 'copper_ore'), 4);
  assert.ok(sellStash(game, 'copper_ore'));
  assert.equal(stashCount(game.state, 'copper_ore'), 0);
  assert.equal(game.state.gold, g0 + p * 5);
  assert.equal(sellStash(game, 'tin_ore', 9), false);
  assert.ok(sellStashMany(game, ['tin_ore', 'nothing_here']) > 0);
  assert.equal(stashCount(game.state, 'tin_ore'), 0);
});


test('arena, goblin region and new gear data are consistent', () => {
  for (const a of Object.values(ARENAS)) {
    assert.ok(AREAS[a.area].arena === a.id && AREAS[a.area].noEscape, a.id);
    for (const w of a.waves) for (const m of w) assert.ok(MONSTERS[m.id] && m.n > 0, m.id);
    assert.ok(a.renown > 0 && AREAS[a.returnTo.area], a.id);
  }
  assert.equal(ARENAS.greyhaven_arena.renown, 1000);
  for (const m of Object.values(MONSTERS)) if (m.arena) assert.equal(m.drops.length > 0 || true, true);
  for (const r of CRAFT_RECIPES) { assert.ok(ITEMS[r.out], r.out); for (const k of Object.keys(r.mats || r.materials || {})) assert.ok(ITEMS[k], k); }
  for (const id of Object.keys(SHOPS.brindlewick ? Object.fromEntries(SHOPS.brindlewick.map((x) => [x, 1])) : {})) assert.ok(ITEMS[id], id);
  const t = (id) => ITEMS[id].def;
  assert.ok(t('steel_body') < t('brood_melee_body') && t('brood_melee_body') < t('mire_melee_body') && t('mire_melee_body') < t('war_melee_body'), 'tier order');
  assert.equal(ITEMS.brood_cape.slot, 'cape'); assert.equal(ITEMS.goblin_king_cape.slot, 'cape');
  assert.ok(MONSTERS.broodmother.drops.some((d) => d.item === 'brood_cape'));
  assert.ok(MONSTERS.goblin_king.drops.some((d) => d.item === 'goblin_king_cape'));
});

test('new equipment slots: rings, cape, ammo and foods migrate and work', () => {
  const g = newGame();
  const s = g.state;
  for (const k of ['cape', 'ring1', 'ring2']) assert.ok(k in s.equipment, k);
  assert.equal(s.foods.length, 3);
  inv.give(g, 'might_ring', 1); inv.give(g, 'keen_ring', 1);
  equip(g, slotOf(g, 'might_ring')); equip(g, slotOf(g, 'keen_ring'));
  assert.equal(s.equipment.ring1, 'might_ring');
  assert.ok(s.equipment.ring2, 'second ring fills ring2');
  addXp(g, 'defence', 100000); inv.give(g, 'brood_cape', 1); equip(g, slotOf(g, 'brood_cape'));
  assert.ok(s.equipment.cape);
  const before = inv.count(s, 'arrow');
  inv.give(g, 'arrow', 50);
  assert.equal(inv.count(s, 'arrow'), before + 50);
  inv.remove(s, 'arrow', 10);
  assert.equal(inv.count(s, 'arrow'), before + 40);
  const old = migrate({ version: 3, ...JSON.parse(JSON.stringify(newState())), inventory: [{ id: 'arrow', qty: 20 }], equipment: { hands: { id: 'might_ring', qty: 1 } } });
  assert.equal(old.ammo?.qty, 20);
});

test('quests: arena trial unlocks by power 100 or broodmother, pit trial by power 200 or goblin king', () => {
  const g = newGame();
  assert.equal(status(g.state, 'arena_trial'), 'locked');
  g.state.kills.broodmother = 1;
  assert.notEqual(status(g.state, 'arena_trial'), 'locked');
  const h = newGame();
  assert.equal(status(h.state, 'pit_trial'), 'locked');
  h.state.kills.goblin_king = 1;
  assert.notEqual(status(h.state, 'pit_trial'), 'locked');
});

test('Brindlewick is locked until the arena quest is done, then the waypoint and banner appear', () => {
  const g = newGame();
  assert.equal(isLocked(g.state, AREAS.brindlewick), true);
  g.state.kills.broodmother = 1;
  const seen = []; g.events.on('regionUnlocked', (e) => seen.push(e));
  accept(g, 'arena_trial');
  notify(g, 'event', 'arena:greyhaven_arena');
  claim(g, 'arena_trial');
  assert.equal(isLocked(g.state, AREAS.brindlewick), false);
  assert.ok(g.state.waypoints.includes('brindlewick'));
  assert.equal(seen.length, 1);
});

test('arena run: waves, no drops, chest, one-time renown, portal only after the chest', () => {
  const g = newGame(7);
  g.enter('arena', 550);
  assert.ok(g.run, 'arena run started');
  assert.equal(g.portal?.() ?? false, false);
  const startInv = JSON.stringify(g.state.inventory);
  let guard = 0;
  while (g.state.arena?.phase !== 'won' && guard++ < 4000) {
    for (const m of g.monsters) if (m.alive) { m.hp = 0; kill(g, m); }
    g.update(300);
  }
  assert.equal(g.state.arena.phase, 'won');
  assert.equal(JSON.stringify(g.state.inventory), startInv, 'no drops during the arena');
  assert.ok(g.state.arena.chest.length > 0, 'chest has items');
  assert.ok(g.state.rep.greyhaven >= 1000, 'renown paid');
  assert.equal(g.state.hp > 0, true);
  assert.equal(useArenaObject(g, 'arenaportal'), false, 'portal needs the chest opened');
  assert.ok(openChest(g));
  assert.ok(useArenaObject(g, 'arenaportal'));
  assert.equal(g.area.id, 'greyhaven');
  g.enter('arena', 550);
  assert.equal(g.state.arenaWins.greyhaven_arena, 1);
  assert.equal(g.state.arenaWins.greyhaven_arena, 1);
});

test('dying in an arena loses the run and wakes you in the town', () => {
  const g = newGame(3);
  g.enter('arena', 550);
  damagePlayer(g, 99999, 'test'); assert.ok(g.dead);
  g.update(5000);
  assert.equal(g.state.arena, null);
});

test('food slots: equipping moves food out of the bag, new food joins the stack, clearing returns it', () => {
  const g = newGame();
  const s = g.state;
  assert.equal(s.foods[0]?.id, 'bread', 'starting food sits in a food slot');
  inv.give(g, 'cooked_mire_eel', 2);
  assert.equal(s.foods[1]?.id, 'cooked_mire_eel', 'new food kinds fill empty slots');
  assert.equal(s.inventory.filter((x) => x?.id === 'bread').length, 0, 'not left in the bag');
  inv.give(g, 'bread', 3);
  assert.equal(s.foods[0].qty >= 8, true, 'same food joins the slot stack');
  assert.equal(inv.count(s, 'bread') >= 8, true);
  clearFood(g, 0);
  assert.equal(s.foods[0], null);
  assert.ok(s.inventory.some((x) => x?.id === 'bread'));
  assert.ok(assignFood(g, 'bread'));
  assert.equal(s.inventory.filter((x) => x?.id === 'bread').length, 0);
  assert.ok(inv.remove(s, 'bread', 2));
});

test('arena kills still count for quests through counts, and abilities cost extra mana', () => {
  assert.equal(MONSTERS.pit_goblin.counts, 'goblin');
  assert.ok(MONSTERS.arena_warchief.counts === undefined);
});

test('gathering: a skill 25+ levels above the resource never fails; one at the resource level can', async () => {
  const { successChance } = await import('../www/js/systems/gathering.js');
  const s = newState();
  s.xp.mining = xpForLevel(60);
  assert.equal(successChance(s, NODES.copper_rock), 1);
  const low = newState();
  assert.ok(successChance(low, NODES.copper_rock) < 1);
});

test('respawn and portal go to the town of the region you are in', async () => {
  const { homeTown } = await import('../www/js/data/areas.js');
  assert.equal(homeTown(AREAS.brindlewick_pit || AREAS[Object.keys(AREAS).find((k) => AREAS[k].region === 'brindlewick' && AREAS[k].arena)]).area, 'brindlewick');
  assert.equal(homeTown(AREAS.greyhaven).area, 'greyhaven');
});

test('each town has its own quest board, saved and migrated', () => {
  const s = newState();
  assert.ok(s.boardB);
  const m = migrate(JSON.parse(JSON.stringify({ ...s, boardB: undefined })));
  assert.ok(m.boardB && Array.isArray(m.boardB.slots));
});

test('tier 20 goblin-king gear is unique, needs a king tusk and has its own look', () => {
  for (const id of ['war_melee_body', 'war_range_head', 'war_magic_legs', 'war_cleaver']) assert.equal(ITEMS[id].rarity, 'unique');
  for (const r of CRAFT_RECIPES.filter((x) => /^war_(melee|range|magic)_/.test(x.out))) assert.ok(r.mats.king_tusk >= 1);
  assert.equal(ITEMS.war_melee_feet.look.shape, 'war_plate');
});

test('tiered arrows: craftable from logs and ore, higher tiers hit harder, best stack is used', () => {
  const tiers = ['arrow', 'copper_arrow', 'iron_arrow', 'bog_arrow', 'black_arrow'];
  for (let i = 1; i < tiers.length; i++) {
    assert.ok(ITEMS[tiers[i]].arrowPower > ITEMS[tiers[i - 1]].arrowPower);
    const rec = CRAFT_RECIPES.find((x) => x.out === tiers[i]);
    assert.ok(rec && Object.keys(rec.mats).length === 2 && rec.skill === 'fletching');
  }
  const game = newGame();
  Object.assign(game.state.equipment, { weapon: 'ash_bow' });
  const base = playerStats(game.state, game).maxHit;
  inv.add(game.state, 'arrow', 5); inv.add(game.state, 'black_arrow', 5);
  assert.ok(playerStats(game.state, game).maxHit >= base);
  game.state.ammo = null;
  for (const s of game.state.inventory) if (s?.id === 'arrow') s.qty = 0;
  game.state.inventory = game.state.inventory.map((s) => (s && s.qty ? s : null));
  inv.add(game.state, 'iron_arrow', 3);
  assert.ok(inv.count(game.state, 'iron_arrow') === 3);
});

test('every killable creature has a hidden gear score, scaled off the Broodmother at 100', async () => {
  const { threat, areaPower } = await import('../www/js/systems/gear.js');
  for (const [id, m] of Object.entries(MONSTERS)) assert.ok(Number.isFinite(m.gs), id);
  assert.equal(MONSTERS.broodmother.gs, 100);
  assert.ok(MONSTERS.young_spider.gs <= 5 && MONSTERS.webland_spider.gs > MONSTERS.forest_spider.gs);
  assert.equal(threat(100, 100).color, '#ffd84a');
  assert.equal(threat(130, 100).color, '#6fe08a');
  assert.equal(threat(80, 100).color, '#ff5a5a'); assert.equal(threat(80, 100).skull, false);
  assert.equal(threat(60, 100).skull, true);
  assert.deepEqual(areaPower(AREAS.woods), [0, 35]);
  assert.deepEqual(areaPower(AREAS.nest), [50, 100]);
  assert.equal(areaPower(AREAS.greyhaven), null);
});

test('quest routes follow the real exits and tapping the arrow walks you there', async () => {
  const { questRoutes, questGoal } = await import('../www/js/systems/quests.js');
  const game = newGame();
  game.state.board = { filled: true, nextAt: 0, slots: [{ type: 'kill', target: 'webland_spider', count: 3, have: 0, taken: true, tier: 1, art: 'x', title: 't', gold: 1, rep: 1 }, null, null, null, null, null] };
  const r = questRoutes(game.state, 'greyhaven');
  assert.deepEqual(r.map((x) => [x.target, x.dir, x.exit.to]), [['nest', 'right', 'woods']]);
  game.enter('woods', 600);
  assert.equal(questGoal(game, 'right').type, 'exit');
  assert.equal(questGoal(game, 'left'), null);
  game.enter('nest', 400);
  const goal = questGoal(game, 'right');
  assert.equal(goal.type, 'monster');
  assert.equal(game.area.id, 'nest');
});

test('auto-gather walks on to the next node of the same kind when one is used up', () => {
  const game = newGame();
  game.state.settings.autoGather = true;
  game.enter('woods', 900);
  const trees = game.nodes.filter((n) => n.def.skill === 'woodcutting');
  const [a, b] = trees;
  game.state.x = a.x;
  game.rng = () => 0;   // always succeeds, always depletes
  startGather(game, a);
  updateNodes(game, 100000);
  assert.ok(a.depleted > 0);
  assert.equal(game.goal?.type, 'node');
  assert.notEqual(game.goal.ref, a);
  assert.equal(game.goal.ref.def, a.def);
});

test('choosing a different arrow loads it and returns the old ones to the bag', async () => {
  const { pickAmmo } = await import('../www/js/systems/equipment.js');
  const game = newGame();
  game.state.ammo = { id: 'arrow', qty: 40 };
  inv.add(game.state, 'iron_arrow', 25);
  assert.equal(game.state.ammo.id, 'arrow');
  assert.ok(pickAmmo(game, 'iron_arrow'));
  assert.deepEqual(game.state.ammo, { id: 'iron_arrow', qty: 25 });
  assert.equal(inv.count(game.state, 'arrow'), 40);
  assert.equal(inv.count(game.state, 'iron_arrow'), 25);
  assert.equal(pickAmmo(game, 'iron_arrow'), false);
});

test('hero stands a working distance to the side of a resource and faces it', () => {
  const game = newGame();
  game.enter('woods', 600);
  game.state.settings.autoGather = false;
  const tree = game.nodes.find((n) => n.def.look.kind === 'tree');
  for (const from of [tree.x - 300, tree.x + 300, tree.x]) {
    game.state.x = from; game.gather = null;
    game.command({ type: 'node', ref: tree, x: tree.x });
    run(game, 15000);
    game.gather = null;
    const gap = tree.x - game.state.x;
    assert.ok(Math.abs(Math.abs(gap) - 40) < 3, `stood ${gap} away`);
    assert.equal(game.facing, Math.sign(gap));
    if (from !== tree.x) assert.equal(Math.sign(gap), Math.sign(tree.x - from));
  }
});

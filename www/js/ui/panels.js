// Each panel is a function returning HTML. Buttons carry data-act; ui.js handles them.
import { ITEMS } from '../data/items.js';
import { SKILLS, PLANNED_SKILLS } from '../data/skills.js';
import { MONSTERS } from '../data/monsters.js';
import { NPCS, SHOPS } from '../data/npcs.js';
import { NODES, RECIPES } from '../data/nodes.js';
import { CRAFT_RECIPES } from '../data/recipes.js';
import { QUESTS } from '../data/quests.js';
import { AREAS } from '../data/areas.js';
import { BUILD } from '../version.js';
import { level, xpForLevel, combatLevel } from '../systems/progression.js';
import { playerStats, hitChance, monsterDefenceRoll, monsterAttackRoll } from '../systems/combat.js';
import { defenceBonus } from '../systems/equipment.js';
import { count } from '../systems/inventory.js';
import { RARITY } from '../data/rarity.js';
import { REGIONS, REP_TIERS } from '../data/reputation.js';
import { repOf, nextTier, buyPrice, sellPrice, dropMultiplier } from '../systems/reputation.js';
import { owned, stashCount } from '../systems/stash.js';
import { BOARD_SIZE, boardOf, allBoards, goalText } from '../systems/board.js';
import { TREES, ABILITIES, BAR_SIZE, ROWS, COLS } from '../data/abilities.js';
import { points, earned, learned, canLearn, maxMana, manaRegen, costOf, cooldownOf } from '../systems/abilities.js';
import { sellable } from '../systems/shop.js';
import { craftBlocker } from '../systems/crafting.js';
import { powerLevel, gearScore, compareStats } from '../systems/gear.js';
import { slotFor } from '../systems/equipment.js';
import { status, progressOf, rewardText } from '../systems/quests.js';
import { chanceText, rarityName } from '../systems/loot.js';
import { iconURL, skillIcon, abilityIcon, paperArt } from '../render/icons.js';
import { drawMonster, drawNpc } from '../render/sprites.js';
import { monsterSize } from '../render/painted.js';
import { esc, btn, ico, bar } from './dom.js';
export { map } from './worldmap.js';

const icon = (id, cls = 'icon') => `<img class="${cls}" src="${iconURL(id)}" alt="">`;
// An icon that opens the item card when pressed.
const rc = (id) => `--r:${RARITY[ITEMS[id].rarity].color}`;
const named = (id) => `<span class="rname" style="${rc(id)}">${esc(ITEMS[id].name)}</span>`;
const peek = (id, cls = 'icon') => `<button class="peek rframe" style="${rc(id)}" data-act="item" data-arg="${id}" aria-label="${esc(ITEMS[id].name)} stats">${icon(id, cls)}</button>`;
// One square of a grid of items.
const cell = (id, qty, act, arg, extra = '', cls = '') => `<button class="slot item ${ITEMS[id].rarity} ${cls}" style="${rc(id)}" data-act="${act}" data-arg="${arg}" ${extra} aria-label="${esc(ITEMS[id].name)}">${icon(id)}<b>${qty > 1 ? qty.toLocaleString('en-US') : ''}</b></button>`;
const row = (left, main, right = '') => `<div class="row">${left}<div class="grow">${main}</div>${right}</div>`;
const SLOT_NAMES = { axe: 'Axe', pick: 'Pickaxe', rod: 'Rod', weapon: 'Weapon', head: 'Head', neck: 'Neck', cape: 'Cape', body: 'Chest', shield: 'Off-hand', legs: 'Legs', hands: 'Hands', ring: 'Ring', ring1: 'Ring', ring2: 'Ring', feet: 'Boots', ammo: 'Ammo' };
const STYLE_NAMES = { melee: 'Melee', ranged: 'Range', magic: 'Magic', any: 'Any style' };

export function itemStats(item) {
  const bits = [];
  if (item.slot && item.type !== 'tool') {
    bits.push(item.type === 'weapon' ? `${STYLE_NAMES[item.style]} weapon` : `${SLOT_NAMES[item.slot]}${item.style ? ` · ${STYLE_NAMES[item.style]}` : ''}`);
    if (item.accuracy) bits.push(`acc ${item.accuracy}`);
    if (item.power) bits.push(`power ${item.power}`);
    if (item.def) bits.push(`def ${item.def}`);
    if (item.mana) bits.push(`mana +${item.mana}`);
    bits.push(`score ${gearScore(item.id)}`);
  }
  if (item.heal) bits.push(`heals ${item.heal} hp, ${item.mana} mana`);
  for (const [s, l] of Object.entries(item.req || {})) bits.push(`needs ${SKILLS[s].name} ${l}`);
  return bits.join(' · ');
}

// The pop-up card: stats with green/red arrows against what is in that slot now.
// ref: { id } plus where it came from: index (bag), slot (worn), stash, sale.
export function itemCard(ui, { id, slot, index, stash, sale, buy, ammo, food }) {
  const { state } = ui.game, item = ITEMS[id];
  const gear = item.slot && item.type !== 'tool';
  const worn = item.slot ? state.equipment[slotFor(state, item)] : null;
  const isWorn = slot != null;
  const arrow = (d) => (d > 0 ? `<span class="up">▲ ${typeof d === 'number' && Math.abs(d) < 100 ? d : ''}</span>` : d < 0 ? `<span class="down">▼ ${Math.abs(d) < 100 ? -d : ''}</span>` : '');
  const rows = compareStats(id, isWorn ? id : worn).map(([label, value, d]) => `<tr><td>${label}</td><td>${value}</td><td>${arrow(d)}</td></tr>`).join('');
  let head = '';
  if (gear) {
    const score = gearScore(id), diff = isWorn ? 0 : score - (worn ? gearScore(worn) : 0);
    head = `<div class="score"><small>GEAR SCORE</small><b>${score}</b>${arrow(diff)}</div>`;
  }
  const versus = item.slot && !isWorn ? `<small class="dim">${worn ? `Compared with ${esc(ITEMS[worn].name)}` : `Nothing in the ${SLOT_NAMES[item.slot].toLowerCase()} slot yet`}</small>` : '';
  const needs = Object.entries(item.req || {}).map(([s, l]) => `<span class="${level(state, s) >= l ? 'good' : 'bad'}">${SKILLS[s].name} ${l}</span>`).join(' ');
  const price = sellPrice(state, id);
  let actions = '';
  if (buy) {
    const cost = buyPrice(state, id), many = item.type === 'ammo' || item.type === 'food', amounts = many ? (item.type === 'ammo' ? [10, 100] : [1, 10]) : [1];
    actions = amounts.map((n) => btn(`Buy ${n > 1 ? n : ''} · ${cost * n}g`.replace('Buy  ', 'Buy '), 'buy', `${id}:${n}`, 'primary', state.gold < cost * n)).join('');
  } else if (sale) {
    const have = state.inventory[index]?.qty || 0;
    actions = `${btn(`Sell 1 · ${price}g`, 'sellslot', `${index}:1`, 'primary')}${have > 1 ? btn(`Sell ${have} · ${price * have}g`, 'sellslot', `${index}:${have}`, 'primary') : ''}`;
  } else if (ammo) {
    actions = btn('Store in stash', 'stashammo', '', 'primary');
  } else if (food != null) {
    actions = `${btn('Eat', 'eat', id, 'primary')}${btn('Clear slot', 'clearfood', String(food), 'primary')}`;
  } else if (stash === 'in') {
    const have = state.inventory[index]?.qty || 0;
    actions = `${btn('Store 1', 'deposit', `${index}:1`, 'primary')}${have > 1 || count(state, id) > 1 ? btn(`Store all ${count(state, id)}`, 'depositall', id, 'primary') : ''}${item.slot ? btn('Equip', 'equip', index) : ''}`;
  } else if (stash === 'out') {
    const have = stashCount(state, id);
    actions = `${btn('Take 1', 'withdraw', `${id}:1`, 'primary')}${have > 1 ? btn(`Take ${have}`, 'withdraw', `${id}:${have}`, 'primary') : ''}${price && !item.noSell && item.type !== 'quest' ? `${btn(`Sell 1 · ${price}g`, 'sellstash', `${id}:1`)}${have > 1 ? btn(`Sell all ${have} · ${price * have}g`, 'sellstash', `${id}:${have}`) : ''}` : ''}`;
  } else if (isWorn) actions = item.type === 'tool' ? '' : btn('Remove', 'unequip', slot, 'primary');
  else if (index != null) actions = `${item.slot ? btn('Equip', 'equip', index, 'primary') : ''}${item.heal ? btn('Eat', 'eat', id, 'primary') : ''}${item.heal ? btn('Food slot', 'equipfood', id) : ''}`;
  const rarity = RARITY[item.rarity];
  return `${head}<div class="row">${peek(id, 'icon big')}<div class="grow">${named(id)}<br><small><b style="color:${rarity.color}">${rarity.name}</b> · ${item.slot ? `${SLOT_NAMES[item.slot]}${item.style ? ` · ${STYLE_NAMES[item.style]}` : ''}` : item.type}${item.twoHanded ? ' · two-handed' : ''}</small></div></div>
    ${rows ? `<table class="stats">${rows}</table>` : ''}${versus}${needs ? `<p><small>Requires ${needs}</small></p>` : ''}${item.desc ? `<p><small class="dim">${esc(item.desc)}</small></p>` : ''}
    <p><small class="dim">${buy ? `Costs ${buyPrice(state, id)}g · ` : ''}${item.noSell || !price ? 'Cannot be sold' : `Sells for ${price}g`} · in bag ${count(state, id)} · stashed ${stashCount(state, id)}</small></p>
    <div class="actions wrap">${actions}${btn('Close', 'closeItem')}</div>`;
}

const DOLL = ['cape', 'head', 'neck', 'weapon', 'body', 'shield', 'ring1', 'legs', 'ring2', 'hands', 'feet', 'axe', 'pick', 'rod'];
// What an empty slot shows: a shadow of the thing that belongs there.
const GHOSTS = { cape: 'brood_cape', head: 'iron_helm', neck: 'fang_amulet', weapon: 'bronze_sword', body: 'iron_body', shield: 'iron_shield', ring1: 'might_ring', ring2: 'might_ring', legs: 'iron_legs', hands: 'leather_gloves', feet: 'iron_boots', axe: 'axe', pick: 'pickaxe', rod: 'fishing_rod', ammo: 'arrow', food: 'bread' };
// Painted empty-slot shapes; the three tool slots show their tool instead.
const ghost = (slot) => (['axe', 'pick', 'rod'].includes(slot) ? `<img class="ghost" src="${iconURL(GHOSTS[slot])}" alt="">` : `<img class="ghost gear" src="img/icons/gear_${slot.replace(/\d/, '')}.webp" alt="">`);

// Equipment laid out like a body on the left, the bag on the right.
export function bag(ui) {
  const { state } = ui.game, s = playerStats(state), p = powerLevel(state);
  const doll = DOLL.map((slot) => {
    const id = state.equipment[slot];
    return id ? `<button class="slot worn item ${slot} ${ITEMS[id].rarity}" style="${rc(id)}" data-act="worn" data-arg="${slot}" aria-label="${SLOT_NAMES[slot]}: ${esc(ITEMS[id].name)}">${icon(id)}</button>`
      : `<div class="slot empty ${slot}" role="img" aria-label="Empty ${SLOT_NAMES[slot]} slot">${ghost(slot)}</div>`;
  }).join('');
  const ammo = state.ammo
    ? `<button class="slot worn item ammo ${ITEMS[state.ammo.id].rarity}" style="${rc(state.ammo.id)}" data-act="ammoslot" aria-label="Ammunition: ${esc(ITEMS[state.ammo.id].name)}">${icon(state.ammo.id)}<b>${state.ammo.qty.toLocaleString('en-US')}</b></button>`
    : `<div class="slot empty ammo" role="img" aria-label="Empty ammo slot">${ghost('ammo')}</div>`;
  const foods = state.foods.map((f, i) => (f
    ? `<button class="slot worn item food${i + 1} ${ITEMS[f.id].rarity}" style="${rc(f.id)}" data-act="foodslot" data-arg="${i}" aria-label="Food slot: ${esc(ITEMS[f.id].name)}">${icon(f.id)}<b>${f.qty}</b></button>`
    : `<div class="slot empty food${i + 1}" role="img" aria-label="Empty food slot">${ghost('food')}</div>`)).join('');
  const cells = state.inventory.map((it, i) => (it ? cell(it.id, it.qty, 'select', i, `data-slot="${i}"`) : `<div class="slot" data-slot="${i}"></div>`)).join('');
  return `<div class="power"><span>POWER LEVEL</span><b>${p.total}</b><small>gear ${p.gear} + ${STYLE_NAMES[p.style].toLowerCase()} skills ${p.skills}</small></div>
    <div class="items"><div class="dollcol"><div class="doll">${doll}${ammo}${foods}</div><small>Max hit <b>${s.maxHit}</b> · Def <b>+${defenceBonus(state)}</b><br>Mana ${maxMana(state)} · +${manaRegen(state)}/s<br><span class="dim">Food slots: pick food in your bag, then Food slot.</span></small></div>
    <div class="bagcol"><div class="baghead"><small><span class="gold">${state.gold}g</span> · ${state.inventory.filter(Boolean).length}/${state.inventory.length}</small>${btn(`${ico('sort')} Sort`, 'sort', '', 'mini')}</div><div class="grid">${cells}</div></div></div>`;
}

function unlocks(state, skill) {
  const list = [
    ...Object.values(NODES).filter((n) => n.skill === skill && !n.cook).map((n) => [n.level, n.name, iconURL(n.item)]),
    ...(skill === 'cooking' ? RECIPES.map((r) => [r.level, ITEMS[r.to].name, iconURL(r.to)]) : []),
    ...CRAFT_RECIPES.filter((r) => r.skill === skill).map((r) => [r.level, `Make ${ITEMS[r.out].name}`, iconURL(r.out)]),
    ...Object.values(ITEMS).filter((i) => i.req?.[skill]).map((i) => [i.req[skill], `Equip ${i.name}`, iconURL(i.id)]),
  ];
  const style = { attack: 'melee', ranged: 'ranged', magic: 'magic' }[skill];
  for (const i of Object.values(ITEMS)) if (style && i.type === 'weapon' && i.style === style && !i.req?.[skill]) list.push([1, `Equip ${i.name}`, iconURL(i.id)]);
  if (skill === 'strength') list.push([1, 'Every few levels adds 1 to your biggest melee hit', skillIcon(skill)]);
  if (skill === 'hitpoints') list.push([1, 'Each level adds 3 maximum health', skillIcon(skill)]);
  if (skill === 'defence') list.push([1, 'Makes enemies miss you more often', skillIcon(skill)]);
  return list.sort((a, b) => a[0] - b[0]);
}
export const xpProgress = (state, id) => {
  const l = level(state, id), from = xpForLevel(l), to = xpForLevel(l + 1);
  return { level: l, xp: state.xp[id], next: to, ratio: to > from ? (state.xp[id] - from) / (to - from) : 1 };
};

export function skills(ui) {
  const { state } = ui.game;
  if (ui.openSkill) {
    const id = ui.openSkill, sk = SKILLS[id], mine = level(state, id);
    const rows = unlocks(state, id).map(([l, name, img]) => `<div class="row ${mine >= l ? '' : 'dim'}"><b class="lvl">${l}</b><img class="icon" src="${img}" alt=""><div class="grow">${esc(name)}</div>${mine >= l ? '<span class="good">✓</span>' : ico('lock')}</div>`).join('');
    return `${btn('‹ All skills', 'skill', '')}<div class="row"><img class="icon" src="${skillIcon(id)}" alt=""><div class="grow"><b style="color:${sk.color}">${sk.name}</b> ${mine}/99<br><small>${sk.how}</small></div></div>${rows}`;
  }
  const cells = Object.entries(SKILLS).map(([id, sk]) => {
    const p = xpProgress(state, id);
    return `<button class="skillbox" data-act="skill" data-arg="${id}" data-hold="${id}" aria-label="${sk.name} level ${p.level}"><img src="${skillIcon(id)}" alt="" draggable="false"><b><span>${p.level}</span>/99</b>${bar(p.ratio, sk.color)}</button>`;
  }).join('');
  const planned = PLANNED_SKILLS.map((n) => `<div class="skillbox soon"><img src="${skillIcon(n.toLowerCase())}" alt=""><small>${n}</small></div>`).join('');
  return `<div class="skillgrid">${cells}${planned}</div><p class="dim">Combat level ${combatLevel(state)} · Tap a skill for unlocks, hold it for XP.</p>`;
}

export function craft(ui) {
  const { state } = ui.game;
  const styleOf = (r) => ITEMS[r.out].style || (ITEMS[r.out].arrowPower !== undefined ? 'ranged' : 'any');
  const slotOf = (r) => ITEMS[r.out].slot || 'ammo';
  const toStash = !!state.settings.craftToStash;
  const chips = (act, current, options) => `<div class="chips-row">${options.map(([v, label]) => btn(label, act, v, `chipbtn ${current === v ? 'on' : ''}`)).join('')}</div>`;
  const style = ui.craftStyle || 'all', slot = ui.craftSlot || 'all';
  const shown = CRAFT_RECIPES.filter((r) => (style === 'all' || styleOf(r) === style) && (slot === 'all' || slotOf(r) === slot));
  const groups = Object.keys(SLOT_NAMES).map((key) => {
    const list = shown.filter((r) => slotOf(r) === key).sort((a, b) => a.level - b.level);
    if (!list.length) return '';
    return `<h3>${SLOT_NAMES[key]}</h3>` + ['melee', 'ranged', 'magic', 'any'].map((st) => {
      const mine = list.filter((r) => styleOf(r) === st);
      if (!mine.length) return '';
      return `<div class="stylehead ${st}">${STYLE_NAMES[st]}</div>` + mine.map((r) => {
        const item = ITEMS[r.out], why = craftBlocker(state, r);
        const mats = Object.entries(r.mats).map(([m, n]) => `<button class="mat ${owned(state, m) >= n ? 'good' : 'bad'}" data-act="item" data-arg="${m}">${icon(m)}${owned(state, m)}/${n}</button>`).join('');
        return `<div class="recipe ${why ? 'blocked' : ''}">${peek(r.out, 'icon big')}<div class="grow"><b>${named(r.out)}${r.qty > 1 ? ` ×${r.qty}` : ''}</b>
          <small class="${level(state, r.skill) >= r.level ? '' : 'bad'}">${SKILLS[r.skill].name} ${r.level} · +${r.xp} xp</small><div class="mats">${mats}<span class="mat ${state.gold >= r.gold ? 'good' : 'bad'}">${r.gold}g</span></div></div>
          <div class="stack">${btn('Make', 'make', r.id, 'primary', !!why)}${why ? `<small class="bad">${why}</small>` : ''}</div></div>`;
      }).join('');
    }).join('');
  }).join('');
  const used = [...new Set(CRAFT_RECIPES.map(slotOf))];
  const bar2 = `<div class="togglerow"><small class="dim">Materials come from your bag and stash.</small>${btn(`${toStash ? '☑' : '☐'} Send to stash`, 'tostash', '', `mini ${toStash ? 'on' : ''}`)}</div>`;
  return `<div class="filters">${chips('cstyle', style, [['all', 'All'], ['melee', 'Melee'], ['ranged', 'Range'], ['magic', 'Magic'], ['any', 'Other']])}
    ${chips('cslot', slot, [['all', 'All slots'], ...Object.entries(SLOT_NAMES).filter(([k]) => used.includes(k))])}${bar2}</div>${groups || '<p class="dim">Nothing matches those filters.</p>'}`;
}

export function questCard(ui, id, atGiver) {
  const { state } = ui.game, q = QUESTS[id], st = status(state, id);
  const steps = q.steps.map((s, i) => { const have = st === 'done' ? s.count : progressOf(state, id, i); return `<li class="${have >= s.count ? 'done' : ''}">${esc(s.text)} ${have}/${s.count}</li>`; }).join('');
  const action = !atGiver ? (st === 'ready' ? `<p class="good">Return to ${NPCS[q.giver].name} to claim.</p>` : '')
    : st === 'available' ? btn('Accept', 'accept', id, 'primary') : st === 'ready' ? btn('Claim reward', 'claim', id, 'primary') : '';
  return `<div class="card"><b>${esc(q.name)}</b> <em>${st}</em><br><small>${esc(q.intro)}</small><ul>${steps}</ul><small>${questIcon('reward')} Reward: ${esc(rewardText(q))}</small><div class="actions">${action}</div></div>`;
}
const questIcon = (name, cls = 'ic') => `<img class="${cls}" src="img/icons/quest_${name}.webp" alt="">`;
const seal = (difficulty) => questIcon(difficulty.toLowerCase());
export function quests(ui) {
  const { state } = ui.game;
  const paper = (q) => `<div class="card quest"><img class="icon big" src="${paperArt(q.art)}" alt=""><div class="grow"><b>${esc(goalText(q))}</b> <em>${seal(q.difficulty)}${q.difficulty}</em><br><small>${q.have}/${q.count} done</small>${bar(q.have / q.count, '#f2c14e')}<small><span class="gold">${q.gold}g</span> · ${ico('reputation')} ${q.rep} reputation</small></div></div>`;
  const townOf = (npc) => Object.values(AREAS).find((a) => a.npcs.some((n) => n.id === npc))?.region || 'greyhaven';
  const groups = [['greyhaven', 'Greyhaven'], ['brindlewick', 'Brindlewick']].map(([region, name]) => {
    const board = allBoards(state).find(([r]) => r === region)[1].slots.filter((q) => q?.taken).map(paper).join('');
    const story = Object.keys(QUESTS).filter((id) => townOf(QUESTS[id].giver) === region && !['done', 'locked'].includes(status(state, id))).map((id) => (status(state, id) === 'available'
      ? `<div class="card"><b>${QUESTS[id].name}</b><br><small>Speak to ${NPCS[QUESTS[id].giver].name} in ${Object.values(AREAS).find((a) => a.npcs.some((n) => n.id === QUESTS[id].giver))?.name}.</small></div>` : questCard(ui, id, false))).join('');
    if (!board && !story) return '';
    return `<details class="qgroup" open><summary>${name}</summary>${story ? `<h3>Story</h3>${story}` : ''}${board ? `<h3>Quest board</h3>${board}` : ''}</details>`;
  }).join('');
  return groups || '<p class="dim">No quests yet. Talk to the Town Guide or take a paper from the quest board. Quests finish and pay out by themselves.</p>';
}

// The wooden board that drops down over the world.
export function board(ui) {
  const { slots, nextAt } = boardOf(ui.game.state, ui.game.area.region);
  const left = nextAt ? Math.max(0, nextAt - Date.now()) : 0;
  const clock = left ? `New papers in ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : 'Every pin is full';
  const open = ui.paper != null && slots[ui.paper] ? slots[ui.paper] : null;
  const papers = Array.from({ length: BOARD_SIZE }, (_, i) => {
    const q = slots[i];
    if (!q) return '<div class="pin empty" aria-label="Empty pin"><i class="nail"></i></div>';
    return `<button class="pin paper p${i} tier${q.tier} ${q.taken ? 'taken' : ''}" data-act="paper" data-arg="${i}" aria-label="${esc(goalText(q))}"><i class="nail"></i><img src="${paperArt(q.art)}" alt=""><small>×${q.count}</small><em>${seal(q.difficulty)}${q.difficulty}</em>${q.taken ? `<span class="redx">✕</span><u>${q.have}/${q.count}</u>` : ''}</button>`;
  }).join('');
  const detail = open ? `<div class="note"><i class="nail"></i><img src="${paperArt(open.art)}" alt=""><div><b>${esc(goalText(open))}</b>${open.taken ? `<br><small>${open.have}/${open.count} done</small>` : ''}<br><small class="pay">${questIcon('reward')} ${open.gold} gold · ${ico('reputation')} ${open.rep} reputation</small></div>
    <div class="actions">${open.taken ? btn('Give up', 'dropquest', ui.paper) : btn('Take quest', 'takequest', ui.paper, 'primary')}${btn('Back', 'paper', '')}</div></div>` : '';
  return `<header><b>Quest Board</b><small id="boardclock">${clock}</small><button class="x" data-act="back" aria-label="Close">✕</button></header><div class="pins">${papers}</div>${detail}`;
}

export function rep(ui) {
  const { state } = ui.game;
  return Object.entries(REGIONS).map(([id, r]) => {
    const have = repOf(state, id), next = nextTier(state, id);
    const prev = [...REP_TIERS].reverse().find((t) => t.at <= have)?.at || 0;
    const tiers = REP_TIERS.map((t) => `<div class="tier ${have >= t.at ? 'open' : ''}"><b>${t.at.toLocaleString('en-US')}</b><span>${esc(t.text)}</span><i>${have >= t.at ? questIcon('done') : ico('lock')}</i></div>`).join('');
    return `<div class="card"><b class="zonename">${questIcon('rep', 'repflag')} ${r.name}</b><br><small class="dim">${r.note}</small><div class="repbig">${have.toLocaleString('en-US')}</div>${bar(next ? (have - prev) / (next.at - prev) : 1, '#f2c14e')}<small>${next ? `${(next.at - have).toLocaleString('en-US')} to the next reward` : 'Every reward unlocked'}</small></div>${tiers}
      <p class="dim">Earn reputation from quests (a lot), and a little from every kill, gather, cook and craft. Harder targets give more.</p>`;
  }).join('');
}

export function spells(ui) {
  const { state } = ui.game;
  const tree = ui.tree || (playerStats(state).style);
  const tabs = `<div class="actions tabs">${Object.entries(TREES).map(([id, t]) => btn(`${t.name}${points(state, id) ? ` <span class="badge">${points(state, id)}</span>` : ''}`, 'tree', id, tree === id ? 'on' : '')).join('')}</div>`;
  const T = TREES[tree], mine = Object.values(ABILITIES).filter((a) => a.tree === tree), barIds = state.abilities.bar[tree];
  const slots = Array.from({ length: BAR_SIZE }, (_, i) => (barIds[i] ? `<button class="abil" data-act="equipability" data-arg="${barIds[i]}"><img src="${abilityIcon(barIds[i])}" alt="${ABILITIES[barIds[i]].name}"></button>` : '<div class="abil none"></div>')).join('');
  const PITCH = 62, at = (a) => [(a.col + 0.5) / COLS * 100, a.row * PITCH + PITCH / 2];
  const lines = mine.filter((a) => a.parent).map((a) => {
    const b = ABILITIES[a.parent], state2 = learned(state, a.id) ? 'on' : learned(state, a.parent) ? 'open' : '';
    return `<line class="${state2}" x1="${b.col + 0.5}" y1="${b.row + 0.5}" x2="${a.col + 0.5}" y2="${a.row + 0.5}"/>`;
  }).join('');
  const nodes = mine.map((a) => {
    const has = learned(state, a.id), can = canLearn(state, a.id), [x, y] = at(a), onBar = barIds.includes(a.id);
    return `<button class="tn ${a.passive ? 'pas' : ''} ${has ? 'has' : ''} ${can ? 'can' : ''} ${ui.ability === a.id ? 'picked' : ''} ${onBar ? 'onbar' : ''}" style="left:${x}%;top:${y}px;--c:${a.color}" data-act="ability" data-arg="${a.id}" aria-label="${esc(a.name)}"><img src="${abilityIcon(a.id)}" alt=""></button>${a.passive ? '' : `<span class="tl" style="left:${x}%;top:${y + 27}px">${esc(a.name)}</span>`}`;
  }).join('');
  const sel = ui.ability && ABILITIES[ui.ability]?.tree === tree ? ABILITIES[ui.ability] : null;
  let detail = '<div class="card tdetail dim"><small>Tap an icon to read it. Lines show what unlocks what: round medallions are passives, square tiles are abilities you can cast.</small></div>';
  if (sel) {
    const has = learned(state, sel.id), can = canLearn(state, sel.id), open = !sel.parent || learned(state, sel.parent);
    const facts = sel.passive ? `Passive · ${sel.path}` : `${sel.path} · ${costOf(state, sel)} mana · ${(cooldownOf(state, sel) / 1000).toFixed(cooldownOf(state, sel) % 1000 ? 1 : 0)}s cooldown`;
    const act = has ? (sel.passive ? '' : btn(barIds.includes(sel.id) ? 'Take off bar' : 'Put on bar', 'equipability', sel.id, 'primary')) : btn(can ? 'Learn · 1 pt' : !open ? 'Locked' : 'No points', 'learn', sel.id, 'primary', !can);
    detail = `<div class="card tdetail"><div class="treerow"><img class="icon big" src="${abilityIcon(sel.id)}" alt=""><div class="grow"><b>${esc(sel.name)}</b> ${has ? '<em class="ok">learned</em>' : !open ? `<em class="lock">needs ${esc(ABILITIES[sel.parent].name)}</em>` : ''}<br><small class="dim">${facts}</small><br><small>${esc(sel.desc)}</small></div>${act}</div></div>`;
  }
  return `${tabs}<div class="card treehead"><div><b style="color:${T.color}">${points(state, tree)} point${points(state, tree) === 1 ? '' : 's'} to spend</b><br><small class="dim">${earned(state, tree)} earned · one ${T.per} of ${T.skills}</small></div>${btn('Respec (free)', 'respec', tree, 'mini')}</div>
    <div class="barpick">${slots}</div>${detail}<div class="tree" style="height:${ROWS * PITCH + 34}px"><svg viewBox="0 0 ${COLS} ${ROWS}" preserveAspectRatio="none" aria-hidden="true" style="height:${ROWS * PITCH}px;inset:0 0 auto 0">${lines}</svg>${nodes}</div>`;
}

// The stash: bag on top, everything stored below.
export function stash(ui) {
  const { state } = ui.game, multi = ui.multi;
  const bagCells = state.inventory.map((it, i) => (it ? cell(it.id, it.qty, multi ? 'mark' : 'stashbag', multi ? `b:${i}` : i, '', multi?.has(`b:${i}`) ? 'marked' : '') : '<div class="slot"></div>')).join('');
  const ids = Object.keys(state.stash).sort((a, b) => ITEMS[a].type.localeCompare(ITEMS[b].type) || RARITY[ITEMS[b].rarity].rank - RARITY[ITEMS[a].rarity].rank || ITEMS[a].name.localeCompare(ITEMS[b].name));
  const kept = ids.map((id) => cell(id, state.stash[id], multi ? 'mark' : 'stashitem', multi ? `s:${id}` : id, '', multi?.has(`s:${id}`) ? 'marked' : '')).join('');
  const worth = [...(multi || [])].filter((x) => x[0] === 's').reduce((g, k) => g + (sellable(k.slice(2)) ? sellPrice(state, k.slice(2)) * state.stash[k.slice(2)] : 0), 0);
  const marked = (k) => [...(multi || [])].filter((x) => x[0] === k).length;
  const actions = multi
    ? `${btn(`Store ${marked('b')}`, 'storemarked', '', 'primary', !marked('b'))}${btn(`Take ${marked('s')}`, 'takemarked', '', 'primary', !marked('s'))}${btn(`Sell ${marked('s')}${worth ? ` · ${worth}g` : ''}`, 'sellstashmarked', '', '', !worth)}${btn('Done', 'multi', '')}`
    : `${btn('Store all', 'quick', 'all', 'primary')}${btn('Materials', 'quick', 'materials')}${btn('Top up stacks', 'quick', 'stack')}${btn('Select', 'multi', 'on')}`;
  return `<div class="filters quickbar"><div class="actions">${actions}</div></div><h3>Your bag · ${state.inventory.filter(Boolean).length}/${state.inventory.length}</h3><div class="grid">${bagCells}</div>
    <h3>Stash · ${ids.length} kinds</h3>${ids.length ? `<div class="grid">${kept}</div>` : '<p class="dim">Empty. Anything you store here is safe, stacks without limit, is used automatically when you craft, and can be sold from here.</p>'}`;
}

// Lists whoever is in this area, straight from the area data, so new NPCs and monsters appear by themselves.
export function bestiary(ui) {
  const { area, state } = ui.game;
  if (ui.inspect) return monsterDetail(ui, ui.inspect);
  const types = area.roster;
  const monsters = types.map((id) => row(`<canvas data-portrait="${id}" width="96" height="72"></canvas>`, `<b>${MONSTERS[id].name}</b><br><small>${MONSTERS[id].boss ? 'Boss' : 'Monster'} · level ${MONSTERS[id].level} · defeated ${state.kills[id] || 0}</small>`,
    `<div class="stack">${btn('Drops', 'inspect', id)}${(ui.game.monsters.some((m) => m.type === id && m.alive) && !area.arena ? btn('Walk to', 'walk', `monster:${id}`, 'primary') : '')}</div>`)).join('');
  const npcs = area.npcs.map(({ id }) => row(`<canvas data-npc="${id}" width="96" height="96"></canvas>`, `<b>${NPCS[id].name}</b><br><small>${NPCS[id].title} · friendly</small>`, btn('Walk to', 'walk', `npc:${id}`, 'primary'))).join('');
  return `<h3>${esc(area.name)}</h3>${monsters}${npcs}`;
}
function monsterDetail(ui, id) {
  const m = MONSTERS[id], s = playerStats(ui.game.state);
  const where = Object.values(AREAS).filter((a) => a.roster.includes(id)).map((a) => a.name).join(', ');
  const bonus = dropMultiplier(ui.game.state);
  const drops = m.drops.map((d) => `<tr><td>${peek(d.item)}</td><td>${named(d.item)}<br><small>${rarityName(d.chance)}</small></td><td><b>${chanceText(Math.min(1, d.chance * bonus))}</b></td><td>${d.qty[0] === d.qty[1] ? d.qty[0] : `${d.qty[0]}–${d.qty[1]}`}</td></tr>`).join('');
  const sp = m.specials ? `<p><b>Special attacks:</b> ${m.specials.venom.name} (poison), ${m.specials.web.name} (stuns), ${m.specials.slam.name} (below half health). Tap <b>DODGE</b> while she winds up a snare or slam.</p>` : '';
  return `${btn('‹ Back', 'inspect', '')}<div class="row"><canvas data-portrait="${id}" width="96" height="72"></canvas><div class="grow"><h3>${m.name}</h3><small>Level ${m.level} · ${m.hp} HP · ${where}</small></div></div>
    <div class="card"><small>Hits up to ${m.maxHit} every ${m.speed / 1000}s · defence ${m.defence}<br>Your hit chance ${Math.round(hitChance(s.attack, monsterDefenceRoll(m)) * 100)}% · its hit chance ${Math.round(hitChance(monsterAttackRoll(m), s.defence) * 100)}%<br>
    Kill bonus ${m.xp} xp (plus xp per damage dealt) · ${m.gold[0]}–${m.gold[1]} gold · respawns after ${m.respawn / 1000}s</small></div>${sp}
    <h3>Drops</h3><table><tr><th></th><th>Item</th><th>Chance</th><th>Qty</th></tr>${drops}</table>
    <p class="dim">${bonus > 1 ? `Includes your +${Math.round((bonus - 1) * 100)}% reputation drop bonus. ` : ''}Every row is rolled separately, so one kill can give several items. 1% means a one-in-100 chance on each kill, not a promise.</p>`;
}
export function paintPortraits(root) {
  for (const cv of root.querySelectorAll('canvas[data-portrait]')) {
    const c = cv.getContext('2d'), look = MONSTERS[cv.dataset.portrait].look, fit = 1 / Math.max(1, look.scale);
    const size = monsterSize(look);
    if (size) { const k = Math.min(90 / size.w, 62 / size.h); c.translate(48 - size.cx * k, 68); c.scale(k, k); }
    else { c.translate(46, 62); c.scale(fit, fit); }
    drawMonster(c, look, { t: 0 });
  }
  for (const cv of root.querySelectorAll('canvas[data-npc]')) {
    const c = cv.getContext('2d');
    c.translate(48, 94); c.scale(1.2, 1.2);
    drawNpc(c, NPCS[cv.dataset.npc].look, 0, 0);
  }
}

// Every boss gets a page automatically: its logged drops and everything crafted from them.
export function log(ui) {
  const { state } = ui.game;
  const tile = (id) => { const got = state.collection[id] || 0; return `<button class="trophy ${got ? '' : 'locked'}" data-act="item" data-arg="${id}">${icon(id, 'icon big')}<small>${esc(ITEMS[id].name)}</small><b>${got ? `×${got}` : '—'}</b></button>`; };
  return Object.values(MONSTERS).filter((m) => m.boss).map((m) => {
    const parts = m.drops.map((d) => d.item).filter((id) => ITEMS[id].log);
    const made = CRAFT_RECIPES.filter((r) => Object.keys(r.mats).some((x) => parts.includes(x))).map((r) => r.out);
    const all = [...parts, ...made], have = all.filter((id) => state.collection[id]).length;
    return `<div class="card"><b class="zonename">${m.name}</b><br><small>${m.arena ? 'Arena boss' : 'Boss'} · Kills ${state.kills[m.id] || 0} · collected ${have}/${all.length}</small>${bar(all.length ? have / all.length : 0, '#c14bff')}</div>
      <h3>Drops</h3><div class="trophies">${parts.map(tile).join('')}</div>${made.length ? `<h3>Crafted from its parts</h3><div class="trophies">${made.map(tile).join('')}</div>` : ''}`;
  }).join('');
}

export function shop(ui) {
  const { state } = ui.game, tab = ui.shopTab || 'buy';
  const tabs = `<div class="actions">${btn('Buy', 'tab', 'buy', tab === 'buy' ? 'on' : '')}${btn('Sell', 'tab', 'sell', tab === 'sell' ? 'on' : '')}<span class="gold">${state.gold}g</span></div>`;
  if (tab === 'buy') {
    const list = !!state.settings.shopList, stock = SHOPS[ui.shopId];
    const head = `<div class="togglerow">${btn(list ? '▦ Grid view' : '☰ List view', 'shopview', '', 'mini')}<small class="dim">Tap an item to see its stats and buy it.</small></div>`;
    if (!list) {
      return tabs + head + `<div class="grid sellgrid">${stock.map((id) => {
        const cost = buyPrice(state, id), poor = state.gold < cost;
        return `<button class="slot item ${ITEMS[id].rarity} ${poor ? 'poor' : ''}" style="${rc(id)}" data-act="buypick" data-arg="${id}" aria-label="${esc(ITEMS[id].name)}, ${cost} gold">${icon(id)}<em class="tag">${cost}g</em></button>`;
      }).join('')}</div>`;
    }
    return tabs + head + stock.map((id) => {
      const item = ITEMS[id], many = item.type === 'ammo' || item.type === 'food', cost = buyPrice(state, id);
      const amounts = many ? (item.type === 'ammo' ? [10, 100] : [1, 10]) : [1];
      return row(peek(id), `<b>${named(id)}</b><br><small>${cost}g · have ${owned(state, id)}<br>${esc(itemStats(item))}</small>`,
        `<div class="stack">${amounts.map((n) => btn(many ? `Buy ${n}` : 'Buy', 'buy', `${id}:${n}`, '', state.gold < cost * n)).join('')}</div>`);
    }).join('');
  }
  // Selling shows the bag itself. Worn gear and tools are never here.
  const multi = ui.multi;
  let total = 0;
  const cells = state.inventory.map((it, i) => {
    if (!it) return '<div class="slot"></div>';
    if (!sellable(it.id)) return `<div class="slot off">${icon(it.id)}</div>`;
    const on = multi?.has(`b:${i}`);
    if (on) total += sellPrice(state, it.id) * it.qty;
    return cell(it.id, it.qty, multi ? 'mark' : 'sellpick', multi ? `b:${i}` : i, '', on ? 'marked' : '');
  }).join('');
  return `${tabs}<div class="togglerow">${btn(multi ? '☑ Select multiple' : '☐ Select multiple', 'multi', multi ? '' : 'on', `mini ${multi ? 'on' : ''}`)}
    ${multi ? btn(`Sell ${multi.size} · ${total}g`, 'sellmarked', '', 'primary', !multi.size) : '<small class="dim">Tap an item to see its price.</small>'}</div><div class="grid sellgrid">${cells}</div>`;
}

export function settings(ui) {
  const { settings: s } = ui.game.state;
  const slider = (key, label) => `<label>${label}<input type="range" min="0" max="1" step="0.05" value="${s[key]}" data-volume="${key}"></label>`;
  const dmg = `<label>Damage numbers: small ↔ large<input type="range" min="1" max="2.2" step="0.1" value="${s.dmgSize || 1.35}" data-dmg="dmgSize"></label>`;
  return `${slider('sfx', 'Sound effects')}${slider('music', 'Music')}${dmg}
    <div class="actions wrap">${btn(`${ico('reputation')} Reputation`, 'open', 'rep')}${btn(`Auto-hunt: ${s.autoHunt ? 'on' : 'off'}`, 'auto')}${btn(`Auto-gather: ${s.autoGather ? 'on' : 'off'}`, 'autogather')}${btn(`Gear cut-outs test: ${s.cutouts ? 'on' : 'off'}`, 'cutouts')}${btn('Check for updates', 'checkupdate')}${btn('Save now', 'save')}${btn('Export save', 'export')}${btn('Import save', 'import')}${btn('Reset progress', 'reset', '', 'danger')}</div>
    <textarea id="savetext" rows="4" placeholder="Save codes appear here. Paste one to import."></textarea>
    <p class="dim">Build ${BUILD}. Progress saves automatically on this device only. There is no cloud sync. Use Export to move it elsewhere.</p>`;
}

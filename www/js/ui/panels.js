// Each panel is a function returning HTML. Buttons carry data-act; ui.js handles them.
import { ITEMS } from '../data/items.js';
import { SKILLS, PLANNED_SKILLS } from '../data/skills.js';
import { MONSTERS } from '../data/monsters.js';
import { NPCS, SHOPS } from '../data/npcs.js';
import { NODES, RECIPES } from '../data/nodes.js';
import { CRAFT_RECIPES } from '../data/recipes.js';
import { QUESTS } from '../data/quests.js';
import { AREAS } from '../data/areas.js';
import { level, xpForLevel, combatLevel } from '../systems/progression.js';
import { playerStats, hitChance, monsterDefenceRoll, monsterAttackRoll } from '../systems/combat.js';
import { defenceBonus } from '../systems/equipment.js';
import { count } from '../systems/inventory.js';
import { sellable } from '../systems/shop.js';
import { craftBlocker } from '../systems/crafting.js';
import { powerLevel, gearScore, compareStats } from '../systems/gear.js';
import { status, progressOf, rewardText } from '../systems/quests.js';
import { chanceText, rarityName } from '../systems/loot.js';
import { iconURL, skillIcon } from '../render/icons.js';
import { drawSpider, drawNpc } from '../render/sprites.js';
import { esc, btn, bar } from './dom.js';
export { map } from './worldmap.js';

const icon = (id, cls = 'icon') => `<img class="${cls}" src="${iconURL(id)}" alt="">`;
// An icon that opens the item card when pressed.
const peek = (id, cls = 'icon') => `<button class="peek" data-act="item" data-arg="${id}" aria-label="${esc(ITEMS[id].name)} stats">${icon(id, cls)}</button>`;
const row = (left, main, right = '') => `<div class="row">${left}<div class="grow">${main}</div>${right}</div>`;
const SLOT_NAMES = { weapon: 'Weapon', head: 'Head', neck: 'Neck', body: 'Chest', shield: 'Off-hand', legs: 'Legs', hands: 'Hands', feet: 'Boots', ammo: 'Ammo' };
const STYLE_NAMES = { melee: 'Melee', ranged: 'Range', magic: 'Magic', any: 'Any style' };

export function itemStats(item) {
  const bits = [];
  if (item.slot) {
    bits.push(item.type === 'weapon' ? `${STYLE_NAMES[item.style]} weapon` : `${SLOT_NAMES[item.slot]}${item.style ? ` · ${STYLE_NAMES[item.style]}` : ''}`);
    if (item.accuracy) bits.push(`acc ${item.accuracy}`);
    if (item.power) bits.push(`power ${item.power}`);
    if (item.def) bits.push(`def ${item.def}`);
    bits.push(`score ${gearScore(item.id)}`);
  }
  if (item.heal) bits.push(`heals ${item.heal}`);
  for (const [s, l] of Object.entries(item.req || {})) bits.push(`needs ${SKILLS[s].name} ${l}`);
  return bits.join(' · ');
}

// The pop-up card: stats with green/red arrows against what is in that slot now.
export function itemCard(ui, { id, slot, index }) {
  const { state } = ui.game, item = ITEMS[id];
  const worn = item.slot ? state.equipment[item.slot] : null;
  const isWorn = slot != null;
  const arrow = (d) => (d > 0 ? `<span class="up">▲ ${typeof d === 'number' && Math.abs(d) < 100 ? d : ''}</span>` : d < 0 ? `<span class="down">▼ ${Math.abs(d) < 100 ? -d : ''}</span>` : '');
  const rows = compareStats(id, isWorn ? id : worn).map(([label, value, d]) => `<tr><td>${label}</td><td>${value}</td><td>${arrow(d)}</td></tr>`).join('');
  let head = '';
  if (item.slot) {
    const score = gearScore(id), diff = isWorn ? 0 : score - (worn ? gearScore(worn) : 0);
    head = `<div class="score"><small>GEAR SCORE</small><b>${score}</b>${arrow(diff)}</div>`;
  }
  const versus = item.slot && !isWorn ? `<small class="dim">${worn ? `Compared with ${esc(ITEMS[worn].name)}` : `Nothing in the ${SLOT_NAMES[item.slot].toLowerCase()} slot yet`}</small>` : '';
  const needs = Object.entries(item.req || {}).map(([s, l]) => `<span class="${level(state, s) >= l ? 'good' : 'bad'}">${SKILLS[s].name} ${l}</span>`).join(' ');
  const actions = isWorn ? btn('Remove', 'unequip', slot, 'primary')
    : index != null ? `${item.slot ? btn('Equip', 'equip', index, 'primary') : ''}${item.heal ? btn('Eat', 'eat', id, 'primary') : ''}` : '';
  return `${head}<div class="row">${icon(id, 'icon big')}<div class="grow"><b class="${item.rare ? 'raretext' : ''}">${esc(item.name)}</b><br><small>${item.slot ? `${SLOT_NAMES[item.slot]}${item.style ? ` · ${STYLE_NAMES[item.style]}` : ''}` : item.type}${item.twoHanded ? ' · two-handed' : ''}</small></div></div>
    ${rows ? `<table class="stats">${rows}</table>` : ''}${versus}${needs ? `<p><small>Requires ${needs}</small></p>` : ''}${item.desc ? `<p><small class="dim">${esc(item.desc)}</small></p>` : ''}
    <p><small class="dim">${item.noSell ? 'Cannot be sold' : `Sells for ${item.sell}g`}${index == null && !isWorn ? ` · you have ${count(state, id)}` : ''}</small></p>
    <div class="actions">${actions}${btn('Close', 'closeItem')}</div>`;
}

const DOLL = ['head', 'neck', 'weapon', 'body', 'shield', 'legs', 'hands', 'feet'];

// Equipment laid out like a body on the left, the bag on the right.
export function bag(ui) {
  const { state } = ui.game, s = playerStats(state), p = powerLevel(state);
  const doll = DOLL.map((slot) => {
    const id = state.equipment[slot];
    return id ? `<button class="slot worn ${slot} ${ITEMS[id].rare ? 'rare' : ''}" data-act="worn" data-arg="${slot}" aria-label="${SLOT_NAMES[slot]}: ${esc(ITEMS[id].name)}">${icon(id)}</button>`
      : `<div class="slot empty ${slot}"><span>${SLOT_NAMES[slot]}</span></div>`;
  }).join('');
  const cells = state.inventory.map((it, i) => it
    ? `<button class="slot ${ITEMS[it.id].rare ? 'rare' : ''}" data-act="select" data-arg="${i}">${icon(it.id)}<b>${it.qty > 1 ? it.qty : ''}</b></button>`
    : '<div class="slot"></div>').join('');
  const chest = state.pending.length ? `<div class="card"><b>Reward chest</b> ${state.pending.map((x) => `${icon(x.id)} ${x.qty}`).join(' ')}<div class="actions">${btn('Collect', 'collect')}</div></div>` : '';
  return `<div class="power"><span>POWER LEVEL</span><b>${p.total}</b><small>gear ${p.gear} + ${STYLE_NAMES[p.style].toLowerCase()} skills ${p.skills}</small></div>
    <div class="items"><div class="dollcol"><div class="doll">${doll}</div><small>Max hit <b>${s.maxHit}</b> · Def <b>+${defenceBonus(state)}</b></small></div>
    <div class="bagcol"><small><span class="gold">${state.gold}g</span> · ${state.inventory.filter(Boolean).length}/${state.inventory.length} slots</small><div class="grid">${cells}</div></div></div>${chest}`;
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
    const rows = unlocks(state, id).map(([l, name, img]) => `<div class="row ${mine >= l ? '' : 'dim'}"><b class="lvl">${l}</b><img class="icon" src="${img}" alt=""><div class="grow">${esc(name)}</div>${mine >= l ? '<span class="good">✓</span>' : '🔒'}</div>`).join('');
    return `${btn('‹ All skills', 'skill', '')}<div class="row"><img class="icon" src="${skillIcon(id)}" alt=""><div class="grow"><b style="color:${sk.color}">${sk.name}</b> ${mine}/99<br><small>${sk.how}</small></div></div>${rows}`;
  }
  const cells = Object.entries(SKILLS).map(([id, sk]) => {
    const p = xpProgress(state, id);
    return `<button class="skillbox" data-act="skill" data-arg="${id}" data-hold="${id}" aria-label="${sk.name} level ${p.level}"><img src="${skillIcon(id)}" alt="" draggable="false"><b><span>${p.level}</span>/99</b>${bar(p.ratio, sk.color)}</button>`;
  }).join('');
  const planned = PLANNED_SKILLS.map((n) => `<div class="skillbox soon"><b>🔒</b><small>${n}</small></div>`).join('');
  return `<div class="skillgrid">${cells}${planned}</div><p class="dim">Combat level ${combatLevel(state)} · Tap a skill for unlocks, hold it for XP.</p>`;
}

export function craft(ui) {
  const { state } = ui.game;
  const styleOf = (r) => ITEMS[r.out].style || (r.out === 'arrow' ? 'ranged' : 'any');
  const slotOf = (r) => ITEMS[r.out].slot || 'ammo';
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
        const mats = Object.entries(r.mats).map(([m, n]) => `<button class="mat ${count(state, m) >= n ? 'good' : 'bad'}" data-act="item" data-arg="${m}">${icon(m)}${count(state, m)}/${n}</button>`).join('');
        return `<div class="recipe ${why ? 'blocked' : ''}">${peek(r.out, 'icon big')}<div class="grow"><b class="${item.rare ? 'raretext' : ''}">${esc(item.name)}${r.qty > 1 ? ` ×${r.qty}` : ''}</b>
          <small class="${level(state, r.skill) >= r.level ? '' : 'bad'}">${SKILLS[r.skill].name} ${r.level} · +${r.xp} xp</small><div class="mats">${mats}<span class="mat ${state.gold >= r.gold ? 'good' : 'bad'}">${r.gold}g</span></div></div>
          <div class="stack">${btn('Make', 'make', r.id, 'primary', !!why)}${why ? `<small class="bad">${why}</small>` : ''}</div></div>`;
      }).join('');
    }).join('');
  }).join('');
  const used = [...new Set(CRAFT_RECIPES.map(slotOf))];
  return `<div class="filters">${chips('cstyle', style, [['all', 'All'], ['melee', 'Melee'], ['ranged', 'Range'], ['magic', 'Magic'], ['any', 'Other']])}
    ${chips('cslot', slot, [['all', 'All slots'], ...Object.entries(SLOT_NAMES).filter(([k]) => used.includes(k))])}</div>${groups || '<p class="dim">Nothing matches those filters.</p>'}`;
}

export function questCard(ui, id, atGiver) {
  const { state } = ui.game, q = QUESTS[id], st = status(state, id);
  const steps = q.steps.map((s, i) => { const have = st === 'done' ? s.count : progressOf(state, id, i); return `<li class="${have >= s.count ? 'done' : ''}">${esc(s.text)} ${have}/${s.count}</li>`; }).join('');
  const action = !atGiver ? (st === 'ready' ? `<p class="good">Return to ${NPCS[q.giver].name} to claim.</p>` : '')
    : st === 'available' ? btn('Accept', 'accept', id, 'primary') : st === 'ready' ? btn('Claim reward', 'claim', id, 'primary') : '';
  return `<div class="card"><b>${esc(q.name)}</b> <em>${st}${q.repeatable ? ' · repeatable' : ''}</em><br><small>${esc(q.intro)}</small><ul>${steps}</ul><small>Reward: ${esc(rewardText(q))}</small><div class="actions">${action}</div></div>`;
}
export function quests(ui) {
  const { state } = ui.game;
  const order = { ready: 0, active: 1, available: 2, locked: 3, done: 4 };
  return Object.keys(QUESTS).sort((a, b) => order[status(state, a)] - order[status(state, b)]).map((id) => {
    const st = status(state, id);
    if (st === 'locked') return `<div class="card dim">${QUESTS[id].name}: finish ${QUESTS[QUESTS[id].requires].name} first</div>`;
    if (st === 'available') return `<div class="card"><b>${QUESTS[id].name}</b><br><small>Speak to ${NPCS[QUESTS[id].giver].name} in Greyhaven.</small></div>`;
    return questCard(ui, id, false);
  }).join('');
}

// Lists whoever is in this area, straight from the area data, so new NPCs and monsters appear by themselves.
export function bestiary(ui) {
  const { area, state } = ui.game;
  if (ui.inspect) return monsterDetail(ui, ui.inspect);
  const types = [...new Set(area.monsters.map((m) => m.id))];
  const monsters = types.map((id) => row(`<canvas data-portrait="${id}" width="96" height="72"></canvas>`, `<b>${MONSTERS[id].name}</b><br><small>${MONSTERS[id].boss ? 'Boss' : 'Monster'} · level ${MONSTERS[id].level} · defeated ${state.kills[id] || 0}</small>`,
    `<div class="stack">${btn('Drops', 'inspect', id)}${btn('Walk to', 'walk', `monster:${id}`, 'primary')}</div>`)).join('');
  const npcs = area.npcs.map(({ id }) => row(`<canvas data-npc="${id}" width="96" height="96"></canvas>`, `<b>${NPCS[id].name}</b><br><small>${NPCS[id].title} · friendly</small>`, btn('Walk to', 'walk', `npc:${id}`, 'primary'))).join('');
  return `<h3>${esc(area.name)}</h3>${monsters}${npcs}`;
}
function monsterDetail(ui, id) {
  const m = MONSTERS[id], s = playerStats(ui.game.state);
  const where = Object.values(AREAS).filter((a) => a.monsters.some((x) => x.id === id)).map((a) => a.name).join(', ');
  const drops = m.drops.map((d) => `<tr><td>${peek(d.item)}</td><td class="${ITEMS[d.item].rare ? 'raretext' : ''}">${esc(ITEMS[d.item].name)}<br><small>${rarityName(d.chance)}</small></td><td><b>${chanceText(d.chance)}</b></td><td>${d.qty[0] === d.qty[1] ? d.qty[0] : `${d.qty[0]}–${d.qty[1]}`}</td></tr>`).join('');
  const sp = m.specials ? `<p><b>Special attacks:</b> ${m.specials.venom.name} (poison), ${m.specials.web.name} (stuns), ${m.specials.slam.name} (below half health). Tap <b>DODGE</b> while she winds up a snare or slam.</p>` : '';
  return `${btn('‹ Back', 'inspect', '')}<div class="row"><canvas data-portrait="${id}" width="96" height="72"></canvas><div class="grow"><h3>${m.name}</h3><small>Level ${m.level} · ${m.hp} HP · ${where}</small></div></div>
    <div class="card"><small>Hits up to ${m.maxHit} every ${m.speed / 1000}s · defence ${m.defence}<br>Your hit chance ${Math.round(hitChance(s.attack, monsterDefenceRoll(m)) * 100)}% · its hit chance ${Math.round(hitChance(monsterAttackRoll(m), s.defence) * 100)}%<br>
    Kill bonus ${m.xp} xp (plus xp per damage dealt) · ${m.gold[0]}–${m.gold[1]} gold · respawns after ${m.respawn / 1000}s</small></div>${sp}
    <h3>Drops</h3><table><tr><th></th><th>Item</th><th>Chance</th><th>Qty</th></tr>${drops}</table>
    <p class="dim">Every row is rolled separately, so one kill can give several items. 1% means a one-in-100 chance on each kill, not a promise.</p>`;
}
export function paintPortraits(root) {
  for (const cv of root.querySelectorAll('canvas[data-portrait]')) {
    const c = cv.getContext('2d'), look = MONSTERS[cv.dataset.portrait].look, fit = 1 / Math.max(1, look.scale);
    c.translate(46, 62); c.scale(fit, fit);
    drawSpider(c, look, { t: 0 });
  }
  for (const cv of root.querySelectorAll('canvas[data-npc]')) {
    const c = cv.getContext('2d');
    c.translate(48, 92); c.scale(1.15, 1.15);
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
    return `<div class="card"><b class="zonename">${m.name}</b><br><small>Kills ${state.kills[m.id] || 0} · collected ${have}/${all.length}</small>${bar(have / all.length, '#c14bff')}</div>
      <h3>Drops</h3><div class="trophies">${parts.map(tile).join('')}</div><h3>Crafted from her</h3><div class="trophies">${made.map(tile).join('')}</div>`;
  }).join('');
}

export function shop(ui) {
  const { state } = ui.game, tab = ui.shopTab || 'buy';
  const tabs = `<div class="actions">${btn('Buy', 'tab', 'buy', tab === 'buy' ? 'on' : '')}${btn('Sell', 'tab', 'sell', tab === 'sell' ? 'on' : '')}<span class="gold">${state.gold}g</span></div>`;
  let list;
  if (tab === 'buy') {
    list = SHOPS[ui.shopId].map((id) => {
      const item = ITEMS[id], many = item.type === 'ammo' || item.type === 'food';
      const amounts = many ? (item.type === 'ammo' ? [10, 100] : [1, 10]) : [1];
      return row(peek(id), `<b>${esc(item.name)}</b><br><small>${item.value}g · have ${count(state, id)}<br>${esc(itemStats(item))}</small>`,
        `<div class="stack">${amounts.map((n) => btn(many ? `Buy ${n}` : 'Buy', 'buy', `${id}:${n}`, '', state.gold < item.value * n)).join('')}</div>`);
    }).join('');
  } else {
    const ids = [...new Set(state.inventory.filter((s) => s && sellable(s.id)).map((s) => s.id))];
    list = ids.map((id) => { const n = count(state, id); return row(peek(id), `<b>${esc(ITEMS[id].name)}</b><br><small>${ITEMS[id].sell}g each · have ${n}</small>`,
      `<div class="stack">${btn('Sell 1', 'sell', `${id}:1`)}${n > 1 ? btn(`Sell all (${ITEMS[id].sell * n}g)`, 'sell', `${id}:${n}`) : ''}</div>`); }).join('') || '<p class="dim">Nothing to sell. Equipped gear is never listed.</p>';
  }
  return tabs + list;
}

export function settings(ui) {
  const { settings: s } = ui.game.state;
  const slider = (key, label) => `<label>${label}<input type="range" min="0" max="1" step="0.05" value="${s[key]}" data-volume="${key}"></label>`;
  return `${slider('sfx', 'Sound effects')}${slider('music', 'Music')}
    <div class="actions wrap">${btn(`Auto-hunt: ${s.autoHunt ? 'on' : 'off'}`, 'auto')}${btn('Save now', 'save')}${btn('Export save', 'export')}${btn('Import save', 'import')}${btn('Reset progress', 'reset', '', 'danger')}</div>
    <textarea id="savetext" rows="4" placeholder="Save codes appear here. Paste one to import."></textarea>
    <p class="dim">Progress saves automatically on this device only. There is no cloud sync. Use Export to move it elsewhere.</p>`;
}

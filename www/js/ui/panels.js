// Each panel is a function returning HTML. Buttons carry data-act; ui.js handles them.
import { ITEMS } from '../data/items.js';
import { SKILLS, PLANNED_SKILLS } from '../data/skills.js';
import { MONSTERS } from '../data/monsters.js';
import { NPCS, SHOPS } from '../data/npcs.js';
import { NODES, RECIPES } from '../data/nodes.js';
import { QUESTS } from '../data/quests.js';
import { AREAS, MAP_ORDER, WAYPOINTS } from '../data/areas.js';
import { level, xpForLevel, maxHp, combatLevel } from '../systems/progression.js';
import { playerStats, hitChance, monsterDefenceRoll, monsterAttackRoll } from '../systems/combat.js';
import { defenceBonus } from '../systems/equipment.js';
import { count } from '../systems/inventory.js';
import { sellable } from '../systems/shop.js';
import { status, progressOf, rewardText } from '../systems/quests.js';
import { chanceText, rarityName } from '../systems/loot.js';
import { iconURL } from '../render/icons.js';
import { drawSpider, drawNpc } from '../render/sprites.js';
import { esc, btn, bar } from './dom.js';

const icon = (id, cls = 'icon') => `<img class="${cls}" src="${iconURL(id)}" alt="">`;
const row = (left, main, right = '') => `<div class="row">${left}<div class="grow">${main}</div>${right}</div>`;

export function itemStats(item) {
  const bits = [];
  if (item.type === 'weapon') bits.push(`${item.style} weapon`, `accuracy ${item.accuracy}`, `power ${item.power}`, `${(item.speed / 1000).toFixed(1)}s per attack`, item.twoHanded ? 'two-handed' : 'one-handed');
  if (item.def) bits.push(`defence +${item.def}`);
  if (item.heal) bits.push(`heals ${item.heal}`);
  for (const [s, l] of Object.entries(item.req || {})) bits.push(`needs ${SKILLS[s].name} ${l}`);
  bits.push(item.noSell ? 'cannot be sold' : `sells for ${item.sell}g`);
  return bits.join(' · ');
}

export function bag(ui) {
  const { state } = ui.game;
  const cells = state.inventory.map((s, i) => s
    ? `<button class="slot ${ITEMS[s.id].rare ? 'rare' : ''} ${ui.selected === i ? 'on' : ''}" data-act="select" data-arg="${i}">${icon(s.id)}<b>${s.qty > 1 ? s.qty : ''}</b></button>`
    : '<div class="slot"></div>').join('');
  const sel = state.inventory[ui.selected];
  let info = '<p class="dim">Tap an item to inspect it.</p>';
  if (sel) {
    const item = ITEMS[sel.id];
    info = `<div class="card">${row(icon(sel.id, 'icon big'), `<b class="${item.rare ? 'raretext' : ''}">${esc(item.name)}</b>${item.rare ? ' <em>RARE</em>' : ''}<br><small>${esc(itemStats(item))}</small><br><small>${esc(item.desc || '')}</small>`)}
      <div class="actions">${item.slot ? btn('Equip', 'equip', ui.selected) : ''}${item.heal ? btn('Eat', 'eat', sel.id) : ''}</div></div>`;
  }
  const chest = state.pending.length ? `<div class="card"><b>Reward chest</b> ${state.pending.map((p) => `${icon(p.id)} ${p.qty}`).join(' ')}<div class="actions">${btn('Collect', 'collect')}</div></div>` : '';
  return `<p>Gold <b>${state.gold}</b> · ${state.inventory.filter(Boolean).length}/${state.inventory.length} slots</p>${info}${chest}<div class="grid">${cells}</div>`;
}

export function gear(ui) {
  const { state } = ui.game, s = playerStats(state);
  const slots = Object.entries(state.equipment).map(([slot, id]) => row(
    id ? icon(id) : '<div class="icon empty"></div>',
    `<small class="dim">${slot}</small><br><b>${id ? esc(ITEMS[id].name) : 'Empty'}</b>${id ? `<br><small>${esc(itemStats(ITEMS[id]))}</small>` : ''}`,
    id ? btn('Remove', 'unequip', slot) : '')).join('');
  const rares = ['broodfang_blade', 'eye_broodmother', 'widowstring_bow'].map((id) =>
    `<div class="trophy ${state.collection[id] ? '' : 'locked'}">${icon(id, 'icon big')}<small>${esc(ITEMS[id].name)}<br>${state.collection[id] ? `found ×${state.collection[id]}` : 'not yet found'}</small></div>`).join('');
  return `<div class="card">Style <b>${s.style}</b> · Max hit <b>${s.maxHit}</b> · Defence bonus <b>+${defenceBonus(state)}</b></div>${slots}<h3>Broodmother collection</h3><div class="trophies">${rares}</div>`;
}

function unlocks(state, skill) {
  const nodes = Object.values(NODES).filter((n) => n.skill === skill && !n.cook).map((n) => [n.level, n.name]);
  const recipes = skill === 'cooking' ? RECIPES.map((r) => [r.level, ITEMS[r.to].name]) : [];
  const gearReq = Object.values(ITEMS).flatMap((i) => (i.req?.[skill] ? [[i.req[skill], i.name]] : []));
  const all = [...nodes, ...recipes, ...gearReq].sort((a, b) => a[0] - b[0]);
  return all.map(([l, n]) => `<span class="${level(state, skill) >= l ? '' : 'dim'}">${esc(n)} (${l})</span>`).join(', ');
}
export function skills(ui) {
  const { state } = ui.game;
  const rows = Object.entries(SKILLS).map(([id, s]) => {
    const l = level(state, id), xp = state.xp[id], from = xpForLevel(l), to = xpForLevel(l + 1);
    const open = ui.openSkill === id;
    return `<button class="skill" data-act="skill" data-arg="${id}"><span><b style="color:${s.color}">${s.name}</b><b>Lv ${l}</b></span>${bar((xp - from) / (to - from || 1), s.color)}
      <small>${xp} xp · ${to - xp > 0 ? `${to - xp} to level ${l + 1}` : 'max'}</small>${open ? `<small class="block">${s.how}</small><small class="block">${unlocks(state, id)}</small>` : ''}</button>`;
  }).join('');
  return `<p>Combat level <b>${combatLevel(state)}</b> · Max HP <b>${maxHp(state)}</b>. Tap a skill for unlocks.</p>${rows}<p class="dim">Coming later: ${PLANNED_SKILLS.join(', ')}.</p>`;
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

// The bestiary reads MONSTERS directly, the same table combat rolls from.
export function bestiary(ui) {
  const { area, state } = ui.game;
  if (ui.inspect) return monsterDetail(ui, ui.inspect);
  const types = [...new Set(area.monsters.map((m) => m.id))];
  const monsters = types.map((id) => `<button class="row" data-act="inspect" data-arg="${id}"><canvas data-portrait="${id}" width="96" height="72"></canvas><div class="grow"><b>${MONSTERS[id].name}</b><br><small>${MONSTERS[id].boss ? 'Boss' : 'Monster'} · level ${MONSTERS[id].level} · defeated ${state.kills[id] || 0}</small></div>›</button>`).join('');
  const npcs = area.npcs.map(({ id }) => row(`<canvas data-npc="${id}" width="96" height="96"></canvas>`, `<b>${NPCS[id].name}</b><br><small>${NPCS[id].title} · friendly · no drops</small>`)).join('');
  const others = Object.keys(MONSTERS).filter((id) => !types.includes(id)).map((id) => btn(MONSTERS[id].name, 'inspect', id)).join('');
  return `<h3>${esc(area.name)}</h3>${monsters}${npcs}<h3>Elsewhere</h3><div class="actions wrap">${others}</div>`;
}
function monsterDetail(ui, id) {
  const m = MONSTERS[id], s = playerStats(ui.game.state);
  const where = Object.values(AREAS).filter((a) => a.monsters.some((x) => x.id === id)).map((a) => a.name).join(', ');
  const drops = m.drops.map((d) => `<tr><td>${icon(d.item)}</td><td class="${ITEMS[d.item].rare ? 'raretext' : ''}">${esc(ITEMS[d.item].name)}<br><small>${ITEMS[d.item].rare ? 'Unique' : rarityName(d.chance)}</small></td><td><b>${chanceText(d.chance)}</b></td><td>${d.qty[0] === d.qty[1] ? d.qty[0] : `${d.qty[0]}–${d.qty[1]}`}</td></tr>`).join('');
  const sp = m.specials ? `<p><b>Special attacks:</b> ${m.specials.venom.name} (poison), ${m.specials.web.name} (stuns), ${m.specials.slam.name} (below half health). Tap <b>DODGE</b> while she winds up a snare or slam.</p>` : '';
  return `${btn('‹ Back', 'inspect', '')}<div class="row"><canvas data-portrait="${id}" width="96" height="72"></canvas><div class="grow"><h3>${m.name}</h3><small>Level ${m.level} · ${m.hp} HP · ${where}</small></div></div>
    <div class="card"><small>Hits up to ${m.maxHit} every ${m.speed / 1000}s · defence ${m.defence}<br>Your hit chance ${Math.round(hitChance(s.attack, monsterDefenceRoll(m)) * 100)}% · its hit chance ${Math.round(hitChance(monsterAttackRoll(m), s.defence) * 100)}%<br>
    Kill bonus ${m.xp} xp (plus xp per damage dealt) · ${m.gold[0]}–${m.gold[1]} gold · respawns after ${m.respawn / 1000}s</small></div>${sp}
    <h3>Drops</h3><table><tr><th></th><th>Item</th><th>Chance</th><th>Qty</th></tr>${drops}</table>
    <p class="dim">Every row is rolled separately, so one kill can give several items. 1% means a one-in-100 chance on each kill, not a promise within 100 kills.</p>`;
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

export function shop(ui) {
  const { state } = ui.game, tab = ui.shopTab || 'buy';
  const tabs = `<div class="actions">${btn('Buy', 'tab', 'buy', tab === 'buy' ? 'on' : '')}${btn('Sell', 'tab', 'sell', tab === 'sell' ? 'on' : '')}<span class="gold">${state.gold}g</span></div>`;
  let list;
  if (tab === 'buy') {
    list = SHOPS[ui.shopId].map((id) => {
      const item = ITEMS[id], many = item.type === 'ammo' || item.type === 'food';
      const amounts = many ? (item.type === 'ammo' ? [10, 100] : [1, 10]) : [1];
      return row(icon(id), `<b>${esc(item.name)}</b><br><small>${item.value}g · have ${count(state, id)}<br>${esc(itemStats(item))}</small>`,
        `<div class="stack">${amounts.map((n) => btn(many ? `Buy ${n}` : 'Buy', 'buy', `${id}:${n}`, '', state.gold < item.value * n)).join('')}</div>`);
    }).join('');
  } else {
    const ids = [...new Set(state.inventory.filter((s) => s && sellable(s.id)).map((s) => s.id))];
    list = ids.map((id) => { const n = count(state, id); return row(icon(id), `<b>${esc(ITEMS[id].name)}</b><br><small>${ITEMS[id].sell}g each · have ${n}</small>`,
      `<div class="stack">${btn('Sell 1', 'sell', `${id}:1`)}${n > 1 ? btn(`Sell all (${ITEMS[id].sell * n}g)`, 'sell', `${id}:${n}`) : ''}</div>`); }).join('') || '<p class="dim">Nothing to sell. Equipped gear is never listed.</p>';
  }
  return tabs + list;
}

export function map(ui) {
  const { area, state } = ui.game;
  const here = MAP_ORDER.indexOf(area.id);
  const cards = MAP_ORDER.map((id, i) => {
    const a = AREAS[id], current = i === here;
    const where = current ? 'YOU ARE HERE' : i < here ? '◀ Go LEFT' : 'Go RIGHT ▶';
    const pct = (x) => Math.round((x / a.width) * 100);
    const stones = a.waypoints.map((w) => `<i class="stone ${state.waypoints.includes(w.id) ? 'lit' : ''}" style="left:${pct(w.x)}%">◆</i>`).join('');
    const you = current ? `<i class="you" style="left:${pct(state.x)}%">▼</i>` : '';
    return `<div class="zone ${id} ${current ? 'current' : ''}"><em>${where}</em><b>${a.name}</b><small>${a.blurb}</small><div class="track">${stones}${you}</div></div>`;
  }).join('<span class="link">⇄</span>');
  const list = WAYPOINTS.map((w) => {
    const known = state.waypoints.includes(w.id);
    const action = !known ? '<small class="dim">Locked</small>'
      : area.safe ? (w.area === area.id ? '<small class="dim">Here</small>' : btn('Teleport', 'teleport', w.id, 'primary'))
      : '<small class="good">Unlocked</small>';
    return row(`<span class="stone ${known ? 'lit' : ''}">◆</span>`, `<b>${w.name}</b><br><small>${AREAS[w.area].name}${known ? '' : ' · walk up to the stone to unlock it'}</small>`, action);
  }).join('');
  return `<div class="compass"><span>◀ LEFT (west)</span><span>RIGHT (east) ▶</span></div><div class="worldmap">${cards}</div>
    <h3>Waypoints</h3>${area.safe ? '' : '<p class="dim">You can teleport to waypoints from Greyhaven. Use the Portal button to get there.</p>'}${list}`;
}

export function settings(ui) {
  const { settings: s } = ui.game.state;
  const slider = (key, label) => `<label>${label}<input type="range" min="0" max="1" step="0.05" value="${s[key]}" data-volume="${key}"></label>`;
  return `${slider('sfx', 'Sound effects')}${slider('music', 'Music')}
    <div class="actions wrap">${btn(`Auto-hunt: ${s.autoHunt ? 'on' : 'off'}`, 'auto')}${btn('Save now', 'save')}${btn('Export save', 'export')}${btn('Import save', 'import')}${btn('Reset progress', 'reset', '', 'danger')}</div>
    <textarea id="savetext" rows="4" placeholder="Save codes appear here. Paste one to import."></textarea>
    <p class="dim">Progress saves automatically on this device only. There is no cloud sync. Use Export to move it elsewhere.</p>`;
}

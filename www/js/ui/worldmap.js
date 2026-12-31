// The illustrated world map (inline SVG) and the card describing the tapped area.
import { AREAS, MAP_ORDER, isLocked } from '../data/areas.js';
import { MONSTERS } from '../data/monsters.js';
import { NODES } from '../data/nodes.js';
import { NPCS } from '../data/npcs.js';
import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { level } from '../systems/progression.js';
import { iconURL } from '../render/icons.js';
import { ico, btn } from './dom.js';
import { questsHere } from '../systems/quests.js';
import { powerLevel, threat, areaPower } from '../systems/gear.js';

// The map is one painted picture (img/map.jpg). Every island is the same picture cut out with a clip-path, so an island can be
// greyed out or lifted off the map on its own. The dotted roads are drawn on top of the water and follow the way you really walk.
const W = 864, H = 1152;
const ISLES = {
  arena:       { c: [215, 180], r: [172, 122], label: [215, 300] },
  greyhaven:   { c: [597, 238], r: [172, 128], label: [597, 372] },
  woods:       { c: [340, 430], r: [168, 122], label: [340, 556] },
  nest:        { c: [668, 515], r: [160, 122], label: [668, 646] },
  pit:         { c: [190, 672], r: [152, 108], label: [190, 786] },
  brindlewick: { c: [512, 738], r: [164, 130], label: [512, 874] },
  mire:        { c: [280, 948], r: [168, 108], label: [280, 1062] },
  warcamp:     { c: [652, 980], r: [168, 124], label: [652, 1108] },
};
// The roads: each pair is a real exit you can walk through.
const ROADS = [['arena', 'greyhaven'], ['greyhaven', 'woods'], ['woods', 'nest'], ['nest', 'brindlewick'], ['brindlewick', 'pit'], ['brindlewick', 'mire'], ['mire', 'warcamp']];
const pct = (v, total) => `${((v / total) * 100).toFixed(2)}%`;
// Grey until the player can reach it and has been there. A town that is open but not yet visited stays in colour.
const dimmed = (state, id) => isLocked(state, AREAS[id]) || (!state.unlocked.includes(id) && !AREAS[id].safe);

function road([from, to], state) {
  const [x1, y1] = ISLES[from].c, [x2, y2] = ISLES[to].c;
  const bend = (x2 - x1) * 0.0 + ((from + to).length % 2 ? 40 : -40);
  const mx = (x1 + x2) / 2 + bend, my = (y1 + y2) / 2;
  const off = dimmed(state, to) || dimmed(state, from);
  return `<path d="M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="${off ? '#9aa5ad' : '#f1e2b0'}" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round" opacity="${off ? 0.55 : 0.95}"/>`;
}

const BOX = {"arena": [43, 53, 348, 247], "greyhaven": [428, 130, 339, 241], "woods": [168, 315, 340, 239], "nest": [510, 406, 318, 234], "pit": [36, 567, 299, 214], "brindlewick": [349, 605, 322, 266], "mire": [103, 838, 349, 234], "warcamp": [488, 853, 333, 258]};
function island(ui, id) {
  const { state } = ui.game, { c: [cx, cy], r: [rx, ry] } = ISLES[id], [bx, by, bw, bh] = BOX[id], sel = ui.zone === id;
  const cls = `${dimmed(state, id) ? 'locked' : ''} ${sel ? 'sel' : ''} ${sel && ui.popZone ? 'pop' : ''} ${ui.zone && !sel ? 'faded' : ''}`;
  // the painted island (never takes taps) and an invisible oval over it that does
  return `<div class="isle ${cls}" style="left:${pct(bx, W)};top:${pct(by, H)};width:${pct(bw, W)};height:${pct(bh, H)};background-image:url(img/isle_${id}.png)"></div>
    <div class="ishit" data-act="zone" data-arg="${id}" role="button" aria-label="${AREAS[id].name}" style="clip-path:ellipse(${pct(rx, W)} ${pct(ry, H)} at ${pct(cx, W)} ${pct(cy, H)})"></div>`;
}
function tagPower(state, id) {
  const pr = areaPower(AREAS[id]);
  if (!pr) return '';
  const th = threat(powerLevel(state).total, pr[1]);
  return `<small class="isepower" style="color:${th.color}">${th.skull ? `${ico('boss')} ` : ''}${ico('power')} ${pr[0]}–${pr[1]}</small>`;
}
function tag(ui, id) {
  const { area, state } = ui.game, [lx, ly] = ISLES[id].label, sel = ui.zone === id, off = dimmed(state, id);
  const [cx, cy] = ISLES[id].c, [, , bw] = BOX[id], hasQuest = !isLocked(state, AREAS[id]) && questsHere(state, AREAS[id]).length > 0;
  return `<div class="isletag ${sel ? 'sel' : ''} ${off ? 'locked' : ''}" style="left:${pct(lx, W)};top:${pct(ly, H)}">${isLocked(state, AREAS[id]) ? `${ico('lock')} ` : ''}${AREAS[id].name}${tagPower(state, id)}</div>`
    + (hasQuest ? `<div class="qpin" style="left:${pct(cx + bw * 0.28, W)};top:${pct(cy - 70, H)}" aria-label="Quest here">!</div>` : '')
    + (area.id === id ? `<div class="youpin" style="left:${pct(ISLES[id].c[0], W)};top:${pct(ISLES[id].c[1], H)}"><b>▼</b><small>YOU</small></div>` : '');
}

function details(ui, id) {
  const { area, state } = ui.game, a = AREAS[id], locked = isLocked(state, a);
  const roster = (a.roster || a.monsters.map((m) => m.id));
  const here = MAP_ORDER.indexOf(area.id), there = MAP_ORDER.indexOf(id);
  const way = here === there ? 'You are here' : there < here ? '◀ Walk LEFT to get there' : 'Walk RIGHT to get there ▶';
  const unique = (list) => [...new Set(list.map((x) => x.id))];
  const chips = (items) => `<div class="chips">${items.join('')}</div>`;
  const monsters = [...new Set(roster)].map((m) => `<button class="chip" data-act="maplook" data-arg="${m}" aria-label="Drops of ${MONSTERS[m].name}"><canvas data-portrait="${m}" width="96" height="72"></canvas>${MONSTERS[m].name}<small><span style="color:${threat(powerLevel(state).total, MONSTERS[m].gs).color}">${threat(powerLevel(state).total, MONSTERS[m].gs).skull ? `${ico('boss')} ` : ''}Lv ${MONSTERS[m].level}</span>${MONSTERS[m].boss ? ' · BOSS' : ''}</small><em class="tapnote">tap for drops</em></button>`);
  const jobs = questsHere(state, a).map((t) => `<div class="row"><b class="qbang">!</b><div class="grow"><small>${t.replace(/</g, '&lt;')}</small></div></div>`);
  const resources = unique(a.nodes).filter((n) => !NODES[n].cook).map((n) => {
    const node = NODES[n], ok = level(state, node.skill) >= node.level;
    return `<span class="chip"><img src="${iconURL(node.item)}" alt="">${node.name}<small class="${ok ? '' : 'dim'}">${SKILLS[node.skill].name} ${node.level}</small></span>`;
  });
  const people = a.npcs.map((n) => `<span class="chip">${NPCS[n.id].name}<small>${NPCS[n.id].title}</small></span>`);
  if (a.nodes.some((n) => NODES[n.id].cook)) people.push('<span class="chip">Cookfire<small>Cooking</small></span>');
  const rares = roster.flatMap((m) => MONSTERS[m].drops).filter((d) => ITEMS[d.item].log)
    .map((d) => `<span class="chip"><img src="${iconURL(d.item)}" alt="">${ITEMS[d.item].name}<small>${Number((d.chance * 100).toFixed(1))}% boss drop</small></span>`);
  const travel = locked ? '' : a.waypoints.map((w) => {
    const known = state.waypoints.includes(w.id);
    const action = !known ? `<small class="dim">${ico('lock')} walk up to it to unlock</small>`
      : area.safe && id !== area.id ? btn('Teleport', 'teleport', w.id, 'primary')
      : !area.safe && !area.noEscape && (id === 'greyhaven' || id === 'brindlewick') && id === (area.region === 'brindlewick' ? 'brindlewick' : 'greyhaven') ? btn('Portal home', 'portal', '', 'primary')
      : id === area.id && area.safe ? '<small class="dim">You are here</small>' : '<small class="good">Unlocked</small>';
    return `<div class="row"><span class="stone ${known ? 'lit' : ''}">◆</span><div class="grow"><b>${w.name}</b></div>${action}</div>`;
  }).join('');
  const section = (title, list) => (list.length ? `<h3>${title}</h3>${chips(list)}` : '');
  const pr = areaPower(a), th = pr && threat(powerLevel(state).total, pr[1]);
  const power = pr ? `<br><small>Power level: <b style="color:${th.color}">${th.skull ? `${ico('boss')} ` : ''}${pr[0]}–${pr[1]}</b></small>` : '';
  return `<div class="card zonecard ${ui.popZone ? 'pop' : ''}"><b class="zonename">${a.name}</b><br><small>${a.blurb} · <b class="gold">${way}</b></small>${power}
    ${locked ? `<p class="lockmsg">${ico('lock')} Locked. Complete the quest <b>The Grey Trial</b> (from the Town Guide in Greyhaven) to open this area.</p>` : (travel ? `<h3>Teleport</h3>${travel}` : '')}${!area.safe && !locked && !area.noEscape && id !== 'greyhaven' && id !== 'brindlewick' ? '<p class="dim">Teleporting works from Greyhaven. Use Portal first.</p>' : ''}
    ${jobs.length ? `<h3>Quests here</h3>${jobs.join('')}` : ''}${section('Monsters', monsters)}${section('Resources', resources)}${section('People and places', people)}${section('Boss materials', rares)}</div>`;
}

export function map(ui) {
  const { state } = ui.game;
  const html = `<div class="mapwrap"><div class="atlaswrap"><div class="atlas ${ui.zone ? 'zoomed' : ''}" style="aspect-ratio:${W}/${H}">
      <div class="sea"></div>
      <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${ROADS.map((r) => road(r, state)).join('')}</svg>
      ${MAP_ORDER.filter((id) => ISLES[id]).sort((a, b) => (a === ui.zone) - (b === ui.zone)).map((id) => island(ui, id)).join('')}
      ${MAP_ORDER.filter((id) => ISLES[id]).map((id) => tag(ui, id)).join('')}
    </div></div>
    <div class="zoneinfo">${ui.zone ? details(ui, ui.zone) : '<p class="dim">Tap an area to see what is inside and where you can teleport.</p>'}</div></div>`;
  ui.popZone = false; // animate only on the tap that selected it
  return html;
}

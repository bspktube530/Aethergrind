// The illustrated world map (inline SVG) and the card describing the tapped area.
import { AREAS, MAP_ORDER, isLocked } from '../data/areas.js';
import { MONSTERS } from '../data/monsters.js';
import { NODES } from '../data/nodes.js';
import { NPCS } from '../data/npcs.js';
import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { level } from '../systems/progression.js';
import { iconURL } from '../render/icons.js';
import { btn } from './dom.js';

const INK = 'stroke="#1c1420" stroke-width="1.5" stroke-linejoin="round"';
const poly = (points, fill, extra = INK) => `<polygon points="${points}" fill="${fill}" ${extra}/>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const house = (x, y, roof) => poly(`${x - 11},${y} ${x - 11},${y - 13} ${x + 11},${y - 13} ${x + 11},${y}`, '#ecd9ae') +
  poly(`${x - 15},${y - 12} ${x},${y - 27} ${x + 15},${y - 12}`, roof) + `<rect x="${x - 3}" y="${y - 8}" width="6" height="8" fill="#6b4426"/>`;
const pine = (x, y, s, fill) => `<rect x="${x - 2}" y="${y - 6}" width="4" height="8" fill="#6b4426"/>` + poly(`${x - 11 * s},${y - 5} ${x},${y - 30 * s} ${x + 11 * s},${y - 5}`, fill);
const web = (x, y, r) => {
  const at = (a, k) => `${(x + Math.cos(a * 0.785) * r * k).toFixed(1)},${(y + Math.sin(a * 0.785) * r * k).toFixed(1)}`;
  const spokes = [...Array(8).keys()].map((a) => `M${x},${y}L${at(a, 1)}`).join('');
  const rings = [0.4, 0.75].map((k) => `M${[...Array(8).keys()].map((a) => at(a, k)).join('L')}Z`).join('');
  return `<path d="${spokes}${rings}" fill="none" stroke="#e8e4f8" stroke-width=".7" opacity=".75"/>`;
};

// Each region: land shape, scenery, where its label sits and where its path (waypoints) runs.
const REGIONS = {
  greyhaven: {
    center: [66, 122], anchor: 14, path: [28, 106], y: 150,
    land: 'M8 92 Q30 50 76 60 Q122 58 128 102 Q134 160 100 182 Q62 206 24 180 Q-2 140 8 92Z', fill: '#86c35c',
    art: () => house(42, 108, '#b34a3c') + house(78, 96, '#4a6e9a') + house(98, 126, '#4f7a3a') + house(58, 136, '#8a5a2b') +
      `<ellipse cx="80" cy="166" rx="11" ry="6" fill="#9a96a0" ${INK}/><ellipse cx="80" cy="165" rx="6" ry="3" fill="#3f9fc9"/>`,
  },
  woods: {
    center: [183, 112], path: [132, 232], y: 140,
    land: 'M128 84 Q150 42 196 50 Q238 52 238 96 Q250 150 222 178 Q190 204 148 182 Q122 160 128 84Z', fill: '#4f9a46',
    art: () => `<ellipse cx="182" cy="166" rx="22" ry="9" fill="#3f9fc9" ${INK}/>` +
      [[146, 108, 1], [166, 92, 1.2], [194, 86, 1], [216, 108, 1.2], [152, 138, 0.9], [220, 150, 1], [142, 172, 0.8]].map(([x, y, s]) => pine(x, y, s, '#2f7a3a')).join('') +
      poly('196,128 204,116 214,128', '#8d8a99') + dot(203, 123, 2, '#e08a4a'),
  },
  nest: {
    center: [297, 116], anchor: 346, path: [240, 330], y: 144,
    land: 'M238 90 Q262 40 312 54 Q358 68 354 124 Q362 180 320 192 Q276 208 248 172 Q232 140 238 90Z', fill: '#4a3558',
    art: () => poly('292,138 306,88 334,76 352,112 346,142', '#1a1024') +
      [[318, 112], [330, 112]].map(([x, y]) => dot(x, y, 3, '#ff2f6d')).join('') +
      web(264, 102, 20) + web(338, 160, 18) + web(292, 72, 14) +
      `<path d="M262 178 l2 -34 -12 -14 M264 150 l14 -16 M340 92 l-2 -18 8 -10" fill="none" stroke="#1c1420" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="274" cy="168" rx="6" ry="8" fill="#cfc8e0" ${INK}/><ellipse cx="286" cy="172" rx="4" ry="6" fill="#cfc8e0" ${INK}/>`,
  },
  arena: {
    center: [-62, 122], path: [-100, -26], y: 140, anchor: -62,
    land: 'M-118 110 Q-112 70 -62 66 Q-10 70 -6 116 Q0 170 -62 176 Q-120 170 -118 110Z', fill: '#d8b878',
    art: () => `<ellipse cx="-62" cy="120" rx="42" ry="34" fill="#a98a52" ${INK}/><ellipse cx="-62" cy="120" rx="30" ry="23" fill="#e8d09a" ${INK}/><ellipse cx="-62" cy="120" rx="6" ry="4" fill="#8a6a3a"/>` +
      [[-62, 84], [-96, 120], [-28, 120], [-62, 156]].map(([x, y]) => poly(`${x - 6},${y + 6} ${x - 6},${y - 8} ${x + 6},${y - 8} ${x + 6},${y + 6}`, '#8a8090')).join('') + `<path d="M-64 112 l8 0 l0 -10 l8 0" fill="none" stroke="#c0392b" stroke-width="2"/>`,
  },
  pit: {
    center: [404, 124], path: [366, 442], y: 150, anchor: 404,
    land: 'M360 112 Q366 78 404 76 Q446 80 448 122 Q452 164 404 172 Q358 168 360 112Z', fill: '#8a6a48',
    art: () => `<ellipse cx="404" cy="124" rx="30" ry="24" fill="#4a3228" ${INK}/><ellipse cx="404" cy="124" rx="19" ry="14" fill="#a2804c" ${INK}/>` +
      [[-22, 0], [22, 0], [0, -22], [0, 22]].map(([dx, dy]) => poly(`${404 + dx - 3},${124 + dy + 5} ${404 + dx},${124 + dy - 8} ${404 + dx + 3},${124 + dy + 5}`, '#d8d0c0')).join(''),
  },
  brindlewick: {
    center: [510, 118], path: [466, 556], y: 144, anchor: 510,
    land: 'M456 98 Q470 56 512 58 Q556 62 562 104 Q570 150 530 176 Q486 190 464 156 Q448 128 456 98Z', fill: '#8aa850',
    art: () => poly('474,120 474,104 494,104 494,120', '#8a6a44') + poly('470,106 484,92 498,106', '#3f4a5a') + poly('510,128 510,86 524,86 524,128', '#6a4a2c') + poly('505,88 517,70 529,88', '#2f3f55') +
      poly('534,124 534,108 552,108 552,124', '#a8362e') + poly('530,110 543,98 556,110', '#c9b890') + `<path d="M458 150 Q510 168 560 148" fill="none" stroke="#5a4630" stroke-width="3" stroke-dasharray="3 3"/>` + dot(502, 142, 3, '#ffd36a'),
  },
  mire: {
    center: [632, 112], path: [574, 690], y: 140, anchor: 632,
    land: 'M570 92 Q590 48 634 54 Q680 56 688 100 Q700 150 664 178 Q620 200 586 176 Q562 140 570 92Z', fill: '#4a7a58',
    art: () => `<ellipse cx="632" cy="150" rx="24" ry="10" fill="#6a9a70" ${INK}/><ellipse cx="624" cy="148" rx="9" ry="4" fill="#2f5a4a"/>` +
      [[594, 100], [616, 82], [650, 88], [670, 110], [600, 136]].map(([x, y]) => `<path d="M${x} ${y + 12} l-2 -22 M${x} ${y - 4} l-9 -8 M${x} ${y - 8} l9 -9" fill="none" stroke="#1f3a2e" stroke-width="3" stroke-linecap="round"/>`).join('') +
      [[640, 118], [610, 118]].map(([x, y]) => dot(x, y, 4, '#7ad0a8', INK)).join(''),
  },
  warcamp: {
    center: [752, 116], path: [700, 806], y: 144, anchor: 752,
    land: 'M696 96 Q712 52 756 56 Q800 58 806 102 Q816 152 780 176 Q734 196 706 166 Q688 134 696 96Z', fill: '#7a4a38',
    art: () => poly('724,140 742,98 760,140', '#5a3a2e') + poly('752,140 770,92 790,140', '#8a1f2a') + poly('740,120 754,100 768,120', '#2a1418') +
      `<path d="M720 80 l0 -16 l14 5 l-14 5 M786 74 l0 -16 l14 5 l-14 5" fill="none" stroke="#c9a24b" stroke-width="2"/>` + dot(758, 132, 3, '#ff9a3c') + dot(752, 66, 4, '#ffd23f', INK),
  },
};

// Where a world x position falls along a region's path.
const spot = (id, x) => {
  const { path: [from, to], y } = REGIONS[id];
  const f = x / AREAS[id].width;
  return [from + (to - from) * f, y + Math.sin(f * Math.PI * 2) * 6];
};

function region(ui, id) {
  const { area, state } = ui.game, r = REGIONS[id], [cx, cy] = r.center;
  const wps = AREAS[id].waypoints || [], locked = isLocked(state, AREAS[id]);
  const track = Array.from({ length: 11 }, (_, i) => spot(id, (AREAS[id].width * i) / 10).join(',')).join(' ');
  const stones = wps.map((w) => {
    const [x, y] = spot(id, w.x), lit = state.waypoints.includes(w.id);
    return (lit ? dot(x, y, 8, '#6fe8ff', 'opacity=".4"') : '') + poly(`${x},${y - 7} ${x + 5},${y} ${x},${y + 7} ${x - 5},${y}`, lit ? '#bdf6ff' : '#77738a');
  }).join('');
  let you = '';
  if (area.id === id) {
    const [x, y] = spot(id, state.x);
    you = `<g transform="translate(${x} ${y - 8})"><g class="bob">${poly('-7,-13 7,-13 0,0', '#ffd23f')}${dot(0, -17, 5, '#ffd23f', INK)}</g></g>`;
  }
  const sel = ui.zone === id;
  return `<g class="region ${locked ? 'locked' : ''} ${sel ? 'sel' : ''} ${sel && ui.popZone ? 'pop' : ''} ${ui.zone && !sel ? 'faded' : ''}" data-act="zone" data-arg="${id}" role="button" aria-label="${AREAS[id].name}" style="transform-origin:${r.anchor ?? cx}px ${cy}px">
    <path d="${r.land}" fill="${r.fill}" stroke="${sel ? '#ffd23f' : '#e8d9a8'}" stroke-width="${sel ? 4 : 3}"/>${r.art()}
    <polyline points="${track}" fill="none" stroke="#e8d3a0" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>${stones}${you}
    <text x="${cx}" y="${cy + 52}" class="maplabel">${locked ? '🔒 ' : ''}${AREAS[id].name}</text></g>`;
}

function details(ui, id) {
  const { area, state } = ui.game, a = AREAS[id], locked = isLocked(state, a);
  const roster = a.roster || a.monsters;
  const here = MAP_ORDER.indexOf(area.id), there = MAP_ORDER.indexOf(id);
  const way = here === there ? 'You are here' : there < here ? '◀ Walk LEFT to get there' : 'Walk RIGHT to get there ▶';
  const unique = (list) => [...new Set(list.map((x) => x.id))];
  const chips = (items) => `<div class="chips">${items.join('')}</div>`;
  const monsters = unique(roster).map((m) => `<span class="chip"><canvas data-portrait="${m}" width="96" height="72"></canvas>${MONSTERS[m].name}<small>Lv ${MONSTERS[m].level}${MONSTERS[m].boss ? ' · BOSS' : ''}</small></span>`);
  const resources = unique(a.nodes).filter((n) => !NODES[n].cook).map((n) => {
    const node = NODES[n], ok = level(state, node.skill) >= node.level;
    return `<span class="chip"><img src="${iconURL(node.item)}" alt="">${node.name}<small class="${ok ? '' : 'dim'}">${SKILLS[node.skill].name} ${node.level}</small></span>`;
  });
  const people = a.npcs.map((n) => `<span class="chip">${NPCS[n.id].name}<small>${NPCS[n.id].title}</small></span>`);
  if (a.nodes.some((n) => NODES[n.id].cook)) people.push('<span class="chip">Cookfire<small>Cooking</small></span>');
  const rares = roster.flatMap((m) => MONSTERS[m.id].drops).filter((d) => ITEMS[d.item].log)
    .map((d) => `<span class="chip"><img src="${iconURL(d.item)}" alt="">${ITEMS[d.item].name}<small>${Number((d.chance * 100).toFixed(1))}% boss drop</small></span>`);
  const travel = locked ? '' : a.waypoints.map((w) => {
    const known = state.waypoints.includes(w.id);
    const action = !known ? '<small class="dim">🔒 walk up to it to unlock</small>'
      : area.safe && id !== area.id ? btn('Teleport', 'teleport', w.id, 'primary')
      : !area.safe && !area.noEscape && (id === 'greyhaven' || id === 'brindlewick') && id === (area.region === 'brindlewick' ? 'brindlewick' : 'greyhaven') ? btn('Portal home', 'portal', '', 'primary')
      : id === area.id && area.safe ? '<small class="dim">You are here</small>' : '<small class="good">Unlocked</small>';
    return `<div class="row"><span class="stone ${known ? 'lit' : ''}">◆</span><div class="grow"><b>${w.name}</b></div>${action}</div>`;
  }).join('');
  const section = (title, list) => (list.length ? `<h3>${title}</h3>${chips(list)}` : '');
  return `<div class="card zonecard ${ui.popZone ? 'pop' : ''}"><b class="zonename">${a.name}</b><br><small>${a.blurb} · <b class="gold">${way}</b></small>
    ${locked ? `<p class="lockmsg">🔒 Locked. Complete the quest <b>The Grey Trial</b> (from the Town Guide in Greyhaven) to open this area.</p>` : `<h3>Teleport</h3>${travel}`}${!area.safe && !locked && !area.noEscape && id !== 'greyhaven' && id !== 'brindlewick' ? '<p class="dim">Teleporting works from Greyhaven. Use Portal first.</p>' : ''}
    ${section('Monsters', monsters)}${section('Resources', resources)}${section('People and places', people)}${section('Boss materials', rares)}</div>`;
}

export function map(ui) {
  // Draw the tapped region last so it sits on top when it grows.
  const order = [...MAP_ORDER].sort((a, b) => (a === ui.zone) - (b === ui.zone));
  const html = `<div class="mapwrap"><div class="atlaswrap">
    <svg class="atlas" viewBox="-130 0 960 224" xmlns="http://www.w3.org/2000/svg">
      <rect x="-130" width="960" height="224" rx="12" fill="#2f6d8f"/>
      <path d="M12 30 q8 -6 16 0 t16 0 M150 24 q8 -6 16 0 t16 0 M96 206 q8 -6 16 0 t16 0 M322 30 q8 -6 16 0" fill="none" stroke="#9fd4e8" stroke-width="1.5" opacity=".6"/>
      <text x="-120" y="18" class="compassw">◀ LEFT</text><text x="820" y="18" class="compassw" text-anchor="end">RIGHT ▶</text>
      <path d="M104 148 Q128 132 144 146 M224 138 Q244 124 260 146" fill="none" stroke="#c9a878" stroke-width="7" stroke-linecap="round"/>
      ${order.map((id) => region(ui, id)).join('')}
    </svg></div>
    <div class="zoneinfo">${ui.zone ? details(ui, ui.zone) : '<p class="dim">Tap an area to see what is inside and where you can teleport.</p>'}</div></div>`;
  ui.popZone = false; // animate only on the tap that selected it
  return html;
}

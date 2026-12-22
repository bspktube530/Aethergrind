import { ITEMS } from '../data/items.js';
import { level } from './progression.js';
import { weapon } from './equipment.js';
import { MONSTERS } from '../data/monsters.js';

export const gearScore = (id) => { const i = ITEMS[id]; if (i.type === 'tool') return 0; return (i.def || 0) + (i.accuracy || 0) + (i.power || 0) + Math.round((i.mana || 0) / 4); };

// Power level: everything you wear, plus the skills your current weapon actually uses.
export function powerLevel(state) {
  const gear = Object.values(state.equipment).reduce((n, id) => n + (id ? gearScore(id) : 0), 0);
  const style = weapon(state)?.style || 'melee';
  const skills = style === 'melee' ? level(state, 'attack') + level(state, 'strength') : level(state, style);
  return { total: gear + skills, gear, skills, style };
}

// Rows for the item card: [label, shown value, change vs. the other item (+ is better)].
export function compareStats(id, otherId) {
  const a = ITEMS[id], b = otherId ? ITEMS[otherId] : null;
  const rows = [];
  const add = (label, key) => {
    const mine = a[key] || 0, theirs = b?.[key] || 0;
    if (mine || theirs) rows.push([label, mine, otherId === id ? 0 : mine - theirs]);
  };
  if (a.slot) { add('Accuracy', 'accuracy'); add('Power', 'power'); add('Defence', 'def'); add('Max mana', 'mana'); add('Mana per second', 'regen'); }
  if (a.type === 'tool') rows.push(['Tool power', a.power, b && otherId !== id ? a.power - b.power : 0]);
  if (a.type === 'weapon') rows.push(['Attack speed', `${(a.speed / 1000).toFixed(1)}s`, b?.speed && otherId !== id ? b.speed - a.speed : 0]);
  if (a.heal) rows.push(['Heals', a.heal, 0], ['Restores mana', a.mana, 0]);
  return rows;
}

// How a creature (or an area) looks to you: compare your score with its hidden recommended one.
//   20+ above  -> green   |  about equal -> yellow  |  15+ below -> red  |  30+ below -> red with a skull
export function threat(playerScore, gs) {
  const diff = playerScore - gs;
  return diff >= 20 ? { color: '#6fe08a', skull: false } : diff > -15 ? { color: '#ffd84a', skull: false } : diff > -30 ? { color: '#ff5a5a', skull: false } : { color: '#ff5a5a', skull: true };
}
// Recommended power range of an area: its weakest to its strongest creature (null when nothing there fights back).
export function areaPower(area) {
  const scores = (area.roster || []).map((id) => MONSTERS[id]?.gs).filter((n) => n !== undefined);
  if (!scores.length) return null;
  const lo = Math.min(...scores), hi = Math.max(...scores);
  return [lo <= 5 ? 0 : Math.floor(lo / 5) * 5, Math.ceil(hi / 5) * 5];
}

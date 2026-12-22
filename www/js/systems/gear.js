import { ITEMS } from '../data/items.js';
import { level } from './progression.js';
import { weapon } from './equipment.js';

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

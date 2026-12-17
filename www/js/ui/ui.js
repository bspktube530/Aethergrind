import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { NPCS, SHOPS } from '../data/npcs.js';
import { QUESTS } from '../data/quests.js';
import { maxHp, combatLevel } from '../systems/progression.js';
import { equip, unequip } from '../systems/equipment.js';
import { claimPending, count } from '../systems/inventory.js';
import { buy, sell } from '../systems/shop.js';
import { accept, claim, status, progressOf, rewardText } from '../systems/quests.js';
import { AMMO, playerWeapon } from '../systems/combat.js';
import { save, exportSave, importSave } from '../core/save.js';
import { newState } from '../core/state.js';
import { iconURL, skillIcon } from '../render/icons.js';
import * as audio from '../audio.js';
import * as panels from './panels.js';
import { celebrate } from './levelup.js';
import { craft } from '../systems/crafting.js';
import { CRAFT_RECIPES } from '../data/recipes.js';
import { powerLevel } from '../systems/gear.js';
import { $, esc, btn, bar } from './dom.js';

const TITLES = { bag: 'Items', skills: 'Skills', quests: 'Quests', bestiary: 'Bestiary', map: 'World Map', settings: 'Settings', craft: 'Workshop', log: 'Collection Log' };
const OVERLAYS = ['map', 'shop', 'craft', 'log']; // closing these returns to the open tab
const CONFIRM_ABOVE = 100;

export class UI {
  constructor(game) {
    this.game = game;
    this.panel = null; this.selected = null; this.dirty = true;
    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-act]');
      if (!el || el.disabled) return;
      audio.play('click');
      this.act(el.dataset.act, el.dataset.arg);
    });
    document.addEventListener('input', (ev) => {
      const key = ev.target.dataset.volume;
      if (!key) return;
      game.state.settings[key] = Number(ev.target.value);
      audio.setVolume(key, game.state.settings[key]);
      this.dirty = true;
    });
    this.listen();
    this.bindHold();
    this.tab = 'bag';
    this.open('bag');
  }

  // Press and hold a skill to see exact XP; a normal tap still opens its unlocks.
  bindHold() {
    const tip = $('#tip');
    let timer = null, held = false;
    const end = () => { clearTimeout(timer); tip.hidden = true; };
    document.addEventListener('pointerdown', (ev) => {
      held = false;
      const el = ev.target.closest('[data-hold]');
      if (!el) return;
      const id = el.dataset.hold, box = el.getBoundingClientRect();
      timer = setTimeout(() => {
        held = true;
        const p = panels.xpProgress(this.game.state, id), n = (v) => Math.floor(v).toLocaleString('en-US');
        tip.innerHTML = `<b style="color:${SKILLS[id].color}">${SKILLS[id].name}</b><br>${n(p.xp)} / ${n(p.next)} XP<br><small>${n(Math.max(0, p.next - p.xp))} to level ${p.level + 1}</small>`;
        tip.hidden = false;
        tip.style.left = `${Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, box.left + box.width / 2 - tip.offsetWidth / 2))}px`;
        tip.style.top = `${Math.max(6, box.top - tip.offsetHeight - 8)}px`;
      }, 400);
    });
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
    document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('[data-hold]')) ev.preventDefault(); });
    document.addEventListener('click', (ev) => { // swallow the click that follows a hold
      if (held && ev.target.closest('[data-hold]')) { ev.stopPropagation(); ev.preventDefault(); }
      held = false;
    }, true);
  }

  listen() {
    const g = this.game, on = (name, fn) => g.events.on(name, fn);
    const changed = () => { this.dirty = true; this.stale = true; };
    for (const name of ['xp', 'kill', 'gathered', 'trade', 'quest', 'eat', 'changed', 'action', 'questComplete', 'death']) on(name, changed);
    on('message', ({ text }) => this.toast(text));
    on('trade', ({ text }) => { this.toast(text); audio.play('gold'); });
    on('xp', ({ skill, amount }) => this.xpDrop(skill, amount));
    on('levelup', ({ skill, level }) => { celebrate(skill, level); audio.play('levelup'); });
    on('crafted', ({ recipe }) => { this.toast(`Made ${recipe.qty > 1 ? recipe.qty + ' × ' : ''}${ITEMS[recipe.out].name}`, 'loot'); audio.play('chop'); changed(); });
    on('kill', ({ monster, drops }) => {
      audio.play('death');
      if (drops.length) this.toast(`Loot: ${drops.map((d) => `${d.qty > 1 ? d.qty + '× ' : ''}${ITEMS[d.id].name}`).join(', ')}`, 'loot');
      if (monster.def.boss) this.toast('The Broodmother falls! She will rise again in 45s.', 'level');
    });
    on('rare', ({ id }) => this.rare(id));
    on('questComplete', ({ id }) => { this.toast(`Quest complete: ${QUESTS[id].name}. ${rewardText(QUESTS[id])}`, 'level'); audio.play('levelup'); });
    on('playerAttack', ({ style }) => audio.play(style));
    on('playerHit', ({ damage }) => damage && audio.play('hurt'));
    on('swing', () => audio.play('chop'));
    on('gathered', () => audio.play('pickup'));
    on('telegraph', () => audio.play('boss'));
    on('death', ({ cause }) => this.toast(`You were slain by ${cause}. Waking in Greyhaven, nothing lost.`, 'danger'));
    on('area', ({ area }) => { this.close(); audio.setTheme(area.theme); this.toast(area.name, 'level'); changed(); });
    on('waypoint', () => { audio.play('waypoint'); changed(); });
    on('portal', () => audio.play('portal'));
    on('talk', ({ npc }) => this.talk(npc));
  }

  toast(text, kind = '') {
    const box = $('#toasts'), el = document.createElement('div');
    el.className = `toast ${kind}`; el.textContent = text;
    box.append(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.remove(), 3200);
  }
  // OSRS-style drops: skill icon plus amount, floating up the right side.
  xpDrop(skill, amount) {
    this.xpQueue ||= new Map();
    this.xpQueue.set(skill, (this.xpQueue.get(skill) || 0) + amount);
    this.xpTimer ||= setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'xpdrop';
      el.innerHTML = [...this.xpQueue].map(([id, n]) => `<div style="color:${SKILLS[id].color}"><img src="${skillIcon(id)}" alt="${SKILLS[id].name}">+${n}</div>`).join('');
      $('#xp').append(el);
      while ($('#xp').children.length > 4) $('#xp').firstChild.remove();
      setTimeout(() => el.remove(), 1600);
      this.xpQueue.clear(); this.xpTimer = null;
    }, 80);
  }
  rare(id) {
    audio.play('rare');
    this.modal(`<div class="rarebox"><small>✦ RARE ITEM ✦</small><img src="${iconURL(id)}" alt=""><h2>${esc(ITEMS[id].name)}</h2><p>${esc(ITEMS[id].desc)}</p>${btn('Magnificent!', 'dismiss', '', 'primary')}</div>`);
  }
  modal(html, onYes) { this.onYes = onYes; $('#modal').innerHTML = `<div>${html}</div>`; $('#modal').hidden = false; }
  confirm(text, onYes) { this.modal(`<p>${esc(text)}</p><div class="actions">${btn('Cancel', 'dismiss')}${btn('Confirm', 'yes', '', 'primary')}</div>`, onYes); }

  open(panel) {
    this.panel = panel; this.inspect = null; this.selected = null; this.zone = null; this.openSkill = null;
    if (!OVERLAYS.includes(panel)) this.tab = panel;
    this.closeItem();
    this.collapsed = false;
    $('#dialog').hidden = true;
    this.render(true);
  }
  // Leaving the map, a shop or a conversation returns to whichever tab was open before.
  close() {
    $('#dialog').hidden = true;
    this.closeItem();
    if (OVERLAYS.includes(this.panel)) { this.panel = this.collapsed ? null : this.tab; this.render(true); }
  }
  toggle(panel) {
    if (panel === 'bag') this.game.events.emit('action', { type: 'openBag' });
    if (this.panel !== panel) return this.open(panel);
    if (OVERLAYS.includes(panel)) return this.close();
    this.collapsed = true; this.panel = null; this.render();
  }
  // Android back button. False means there was nothing to close.
  back() {
    if (!$('#modal').hidden) { $('#modal').hidden = true; return true; }
    if (!$('#item').hidden) { this.closeItem(); return true; }
    if (!$('#dialog').hidden || OVERLAYS.includes(this.panel)) { this.close(); return true; }
    if (this.inspect || this.openSkill) { this.inspect = this.openSkill = null; this.render(true); return true; }
    return false;
  }

  render(top = false) {
    this.stale = false;
    document.body.classList.toggle('collapsed', !!this.collapsed);
    for (const b of document.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.arg === this.panel);
    $('#sheet').hidden = !this.panel;
    if (!this.panel) return;
    const body = $('#body'), scroll = body.scrollTop;
    $('#title').textContent = this.panel === 'shop' ? NPCS[this.shopNpc].title : TITLES[this.panel];
    body.innerHTML = panels[this.panel](this);
    panels.paintPortraits(body);
    body.scrollTop = top ? 0 : scroll;
    $('#sheet').dataset.panel = this.panel;
    $('#sheet').classList.toggle('wide', ['map', 'log'].includes(this.panel));
  }

  showItem(ref) {
    this.card = ref;
    const box = $('#item');
    box.innerHTML = `<div class="itemcard">${panels.itemCard(this, ref)}</div>`;
    box.hidden = false;
  }
  closeItem() { this.card = null; $('#item').hidden = true; }

  talk(npcId, extra = '') {
    const npc = NPCS[npcId], { state } = this.game;
    this.close();
    const offered = Object.values(QUESTS).filter((q) => q.giver === npcId && ['ready', 'available', 'active'].includes(status(state, q.id)));
    offered.sort((a, b) => ['ready', 'active', 'available'].indexOf(status(state, a.id)) - ['ready', 'active', 'available'].indexOf(status(state, b.id)));
    let body = `<p>${esc(extra || npc.lines[0])}</p>${offered.map((q) => panels.questCard(this, q.id, true)).join('')}`;
    let actions = npc.shop ? btn(`Browse wares`, 'shop', npcId, 'primary') : '';
    if (npc.craft) actions = btn('Open workshop', 'workshop', npcId, 'primary');
    if (npc.trainer) actions = Object.entries(SKILLS).map(([id, s]) => btn(s.name, 'ask', id)).join('');
    this.talking = npcId;
    $('#dialog').innerHTML = `<header><b>${npc.name}</b> <small>${npc.title}</small>${btn('✕', 'closeDialog', '', 'x')}</header>${body}<div class="actions wrap">${actions}</div>`;
    $('#dialog').hidden = false;
  }

  act(act, arg) {
    const g = this.game, [id, qty] = (arg || '').split(':');
    const after = () => { this.dirty = true; if (this.panel) this.render(); };
    switch (act) {
      case 'open': return this.toggle(arg);
      case 'close': return this.close();
      case 'closeDialog': $('#dialog').hidden = true; return;
      case 'back': return this.close();
      case 'dismiss': $('#modal').hidden = true; return;
      case 'yes': $('#modal').hidden = true; this.onYes?.(); return after();
      case 'select': { const i = Number(arg); return this.game.state.inventory[i] && this.showItem({ id: this.game.state.inventory[i].id, index: i }); }
      case 'worn': return this.showItem({ id: g.state.equipment[arg], slot: arg });
      case 'item': return this.showItem({ id: arg });
      case 'closeItem': return this.closeItem();
      case 'equip': if (equip(g, Number(arg))) this.closeItem(); return after();
      case 'unequip': if (unequip(g, arg)) this.closeItem(); return after();
      case 'workshop': this.open('craft'); return;
      case 'cstyle': this.craftStyle = arg; return this.render(true);
      case 'cslot': this.craftSlot = arg; return this.render(true);
      case 'make': craft(g, CRAFT_RECIPES.find((r) => r.id === arg)); return after();
      case 'walk': {
        const [kind, key] = arg.split(':');
        const near = (list) => list.sort((a, b) => Math.abs(a.x - g.state.x) - Math.abs(b.x - g.state.x))[0];
        const spot = kind === 'npc' ? near(g.area.npcs.filter((n) => n.id === key)) : near(g.monsters.filter((m) => m.type === key));
        if (!spot) return;
        const side = g.state.x < spot.x ? -1 : 1;
        this.closeItem();
        g.command({ type: 'move', x: Math.max(30, Math.min(g.area.width - 30, spot.x + side * (kind === 'npc' ? 40 : 95))) });
        return;
      }
      case 'eat': g.eat(arg || undefined); this.closeItem(); return after();
      case 'dodge': g.dodge(); return;
      case 'portal': this.close(); g.portal(); return;
      case 'teleport': if (g.teleport(arg)) this.close(); return;
      case 'collect': claimPending(g); return after();
      case 'zone': this.zone = this.zone === arg ? null : arg; this.popZone = true; return this.render();
      case 'skill': this.openSkill = arg || null; return this.render(true);
      case 'inspect': this.inspect = arg || null; return this.render(true);
      case 'shop': this.shopNpc = arg; this.shopId = NPCS[arg].shop; this.shopTab = 'buy'; this.panel = 'shop'; this.collapsed = false; $('#dialog').hidden = true; return this.render(true);
      case 'tab': this.shopTab = arg; return this.render(true);
      case 'buy': {
        const item = ITEMS[id], cost = item.value * Number(qty);
        const go = () => buy(g, this.shopId, id, Number(qty));
        if (cost >= CONFIRM_ABOVE) return this.confirm(`Buy ${qty} × ${item.name} for ${cost} gold?`, go);
        go(); return after();
      }
      case 'sell': return this.confirm(`Sell ${qty} × ${ITEMS[id].name} for ${ITEMS[id].sell * Number(qty)} gold?`, () => sell(g, id, Number(qty)));
      case 'accept': accept(g, arg); this.dirty = true; return this.talk(this.talking);
      case 'claim': claim(g, arg); this.dirty = true; return this.talk(this.talking);
      case 'ask': return this.talk(this.talking, SKILLS[arg].how);
      case 'auto': g.state.settings.autoHunt = !g.state.settings.autoHunt; return after();
      case 'save': return void save(g.state).then((ok) => this.toast(ok ? 'Game saved.' : 'Saving failed: storage is unavailable.', ok ? '' : 'danger'));
      case 'export': { const box = $('#savetext'); box.value = exportSave(g.state); box.select(); return; }
      case 'import': {
        let state;
        try { state = importSave($('#savetext').value); } catch (err) { return this.toast(err.message, 'danger'); }
        return this.confirm('Replace your current progress with this save?', () => this.replaceState(state));
      }
      case 'reset': return this.confirm('Erase ALL progress and start over?', () => this.replaceState(newState()));
    }
  }
  replaceState(state) {
    this.locked = true; // stop autosave writing the old game back over the new one
    save(state).then(() => location.reload());
  }

  questMark(npcId) {
    const mine = Object.values(QUESTS).filter((q) => q.giver === npcId).map((q) => status(this.game.state, q.id));
    return mine.includes('ready') ? '?' : mine.includes('available') ? '!' : null;
  }

  tracker() {
    const { state } = this.game;
    const active = Object.values(QUESTS).find((q) => ['ready', 'active'].includes(status(state, q.id)));
    if (!active) return status(state, 'first_steps') === 'available' ? 'Tap the ! above Maren, the Town Guide, to begin.' : '';
    if (status(state, active.id) === 'ready') return `${active.name}: return to ${NPCS[active.giver].name}`;
    const i = active.steps.findIndex((s, k) => progressOf(state, active.id, k) < s.count);
    return `${active.steps[i].text} ${progressOf(state, active.id, i)}/${active.steps[i].count}`;
  }

  // Called every frame; only touches the DOM when something visible changed.
  update() {
    const g = this.game, { state } = g;
    const boss = g.monsters.find((m) => m.def.boss && m.alive && (m.engaged || g.target === m));
    const t = g.target;
    const tele = g.monsters.some((m) => m.telegraph && !m.telegraph.dodged);
    const food = state.inventory.reduce((n, s) => n + (s && ITEMS[s.id].heal ? s.qty : 0), 0);
    const ammo = AMMO[playerWeapon(state).style];
    const key = [state.hp, state.gold, g.area.id, t?.hp, t?.type, boss?.hp, tele, food, ammo && count(state, ammo), this.dirty].join('|');
    if (key === this.key) return;
    const redraw = this.dirty;
    this.key = key; this.dirty = false;
    const max = maxHp(state);
    $('#hp').innerHTML = `${bar(state.hp / max, '#e5484d')}<span>HP ${state.hp}/${max}</span>`;
    $('#info').innerHTML = `<b>${g.area.name}</b><span>Lv ${combatLevel(state)} · ⚔ ${powerLevel(state).total} · <span class="gold">${state.gold}g</span>${ammo ? ` · ${count(state, ammo)} arrows` : ''}</span>`;
    $('#target').innerHTML = boss ? `<div class="boss"><b>☠ ${boss.def.name}</b>${bar(boss.hp / boss.def.hp, '#b14bff')}<small>${boss.hp} / ${boss.def.hp}</small></div>`
      : t?.alive ? `<div><b>${t.def.name}</b>${bar(t.hp / t.def.hp, '#e5484d')}</div>` : '';
    $('#eat').textContent = `Eat (${food})`;
    $('#dodge').hidden = !tele;
    $('#portal').hidden = !!g.area.safe;
    if (redraw) {
      $('#tracker').textContent = this.tracker();
      // The skills grid is patched in place so a tap or hold is never lost mid-fight.
      if (this.panel === 'skills' && !this.openSkill) {
        for (const el of document.querySelectorAll('.skillbox[data-hold]')) {
          const p = panels.xpProgress(state, el.dataset.hold);
          el.querySelector('b span').textContent = p.level;
          el.querySelector('.bar i').style.width = `${Math.min(1, p.ratio) * 100}%`;
        }
      }
      // Other panels re-render only when their contents can have changed.
      const sig = JSON.stringify([state.inventory, state.equipment, state.gold, state.quests, state.pending, state.kills, state.waypoints, state.collection]);
      if (this.stale && this.panel && !['settings', 'skills'].includes(this.panel) && sig !== this.sig) this.render();
      this.sig = sig;
    }
  }
}

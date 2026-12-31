import { ITEMS } from '../data/items.js';
import { SKILLS } from '../data/skills.js';
import { NPCS, SHOPS } from '../data/npcs.js';
import { QUESTS } from '../data/quests.js';
import { maxHp, combatLevel } from '../systems/progression.js';
import { equip, unequip, assignFood, clearFood, stashAmmo, pickAmmo } from '../systems/equipment.js';
import { isLocked } from '../data/areas.js';
import { questAreas, questsHere, questRoutes, questGoal } from '../systems/quests.js';
import { MAP_ORDER } from '../data/areas.js';
import { arenaDef, monstersLeft, useArenaObject } from '../systems/arena.js';
import { count, sortInventory, moveSlot } from '../systems/inventory.js';
import { deposit, depositItem, depositMany, withdraw } from '../systems/stash.js';
import { takeQuest, dropQuest, boardOf, goalText } from '../systems/board.js';
import { repOf, nextTier, buyPrice, sellPrice } from '../systems/reputation.js';
import { learn, toggleBar, respec, maxMana, costOf, cooldownOf, points } from '../systems/abilities.js';
import { ABILITIES, BAR_SIZE } from '../data/abilities.js';
import * as updater from '../updater.js';
import { RARITY } from '../data/rarity.js';
import { REGIONS, REP_TIERS } from '../data/reputation.js';
import { buy, sell, sellSlots, sellStash, sellStashMany } from '../systems/shop.js';
import { accept, claim, status, progressOf, rewardText } from '../systems/quests.js';
import { ammoFor, playerWeapon } from '../systems/combat.js';
import { ARENAS } from '../data/arenas.js';
import { save, exportSave, importSave } from '../core/save.js';
import { newState } from '../core/state.js';
import { iconURL, skillIcon, abilityIcon, coinPile } from '../render/icons.js';
import * as audio from '../audio.js';
import * as panels from './panels.js';
import { celebrate } from './levelup.js';
import { craft } from '../systems/crafting.js';
import { CRAFT_RECIPES } from '../data/recipes.js';
import { powerLevel } from '../systems/gear.js';
import { $, esc, btn, ico, bar } from './dom.js';

const TITLES = { stash: 'Your Stash', rep: 'Reputation', spells: 'Abilities', bag: 'Items', skills: 'Skills', quests: 'Quests', bestiary: 'Bestiary', map: 'World Map', settings: 'Settings', craft: 'Workshop', log: 'Collection Log' };
const OVERLAYS = ['map', 'shop', 'craft', 'log', 'stash', 'rep']; // closing these returns to the open tab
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
      if (ev.target.dataset.dmg) { game.state.settings.dmgSize = Number(ev.target.value); return; }
      const key = ev.target.dataset.volume;
      if (!key) return;
      game.state.settings[key] = Number(ev.target.value);
      audio.setVolume(key, game.state.settings[key]);
      this.dirty = true;
    });
    this.listen();
    this.bindHold();
    this.bindDrag();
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

  // Drag a bag item onto another square. A sideways drag starts at once; otherwise hold briefly, so lists still scroll.
  bindDrag() {
    let d = null;
    const begin = () => {
      d.active = true;
      d.ghost = d.el.querySelector('img').cloneNode();
      d.ghost.className = 'dragghost';
      document.body.append(d.ghost);
      d.el.classList.add('lifted');
      move(d.x, d.y);
    };
    const move = (x, y) => { d.ghost.style.left = `${x}px`; d.ghost.style.top = `${y}px`; };
    const end = () => { if (!d) return; clearTimeout(d.timer); d.ghost?.remove(); d.el.classList.remove('lifted'); d = null; };
    document.addEventListener('pointerdown', (ev) => {
      end();
      const el = ev.target.closest('button[data-slot]');
      if (!el) return;
      d = { el, from: Number(el.dataset.slot), x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY };
      d.timer = setTimeout(begin, 220);
    });
    document.addEventListener('pointermove', (ev) => {
      if (!d) return;
      d.x = ev.clientX; d.y = ev.clientY;
      const dx = Math.abs(d.x - d.sx), dy = Math.abs(d.y - d.sy);
      if (!d.active && dx > 8 && dx > dy) { clearTimeout(d.timer); begin(); }
      else if (!d.active && dy > 10) end();
      if (d?.active) move(d.x, d.y);
    });
    document.addEventListener('touchmove', (ev) => { if (d?.active) ev.preventDefault(); }, { passive: false });
    document.addEventListener('pointerup', (ev) => {
      if (d?.active) {
        const to = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-slot]');
        if (to) moveSlot(this.game.state, d.from, Number(to.dataset.slot));
        this.dropped = performance.now();
        this.game.events.emit('changed', {});
        this.render();
      }
      end();
    });
    document.addEventListener('pointercancel', end);
    document.addEventListener('click', (ev) => { // the click that follows a drag is not a tap
      if (this.dropped && performance.now() - this.dropped < 350 && ev.target.closest('[data-slot]')) { ev.stopPropagation(); ev.preventDefault(); }
    }, true);
    document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.slot')) ev.preventDefault(); });
    document.addEventListener('dragstart', (ev) => ev.preventDefault());
  }

  listen() {
    const g = this.game, on = (name, fn) => g.events.on(name, fn);
    const changed = () => { this.dirty = true; this.stale = true; };
    for (const name of ['boardComplete', 'crafted', 'xp', 'kill', 'gathered', 'trade', 'quest', 'eat', 'changed', 'action', 'questComplete', 'death']) on(name, changed);
    on('message', ({ text }) => this.toast(text));
    on('trade', ({ text }) => { this.toast(text); audio.play('gold'); });
    on('xp', ({ skill, amount }) => this.xpDrop(skill, amount));
    on('levelup', ({ skill, level }) => { celebrate(skill, level); audio.play('levelup'); });
    on('crafted', ({ recipe, stashed }) => { this.toast(`Made ${recipe.qty > 1 ? recipe.qty + ' × ' : ''}${ITEMS[recipe.out].name}${stashed ? ' (sent to stash)' : ''}`, 'loot'); audio.play('chop'); changed(); });
    on('kill', ({ monster, drops }) => {
      audio.play('death');
      for (const d of drops) this.lootDrop(d.id, d.qty);
      if (monster.def.boss && Number.isFinite(monster.def.respawn)) this.toast(`${monster.def.name} falls! It will return in ${Math.round(monster.def.respawn / 1000)}s.`, 'level');
    });
    on('rare', ({ id }) => this.rare(id));
    on('questComplete', ({ id }) => { this.toast(`Quest complete: ${QUESTS[id].name}. ${rewardText(QUESTS[id])}`, 'level'); audio.play('levelup'); });
    on('playerAttack', ({ style }) => audio.play(style));
    on('workhit', ({ kind }) => audio.play({ chop: 'wood', mine: 'rock', fish: 'water', forage: 'rustle', cook: 'sizzle' }[kind]));
    on('playerHit', ({ damage }) => damage && audio.play('hurt'));
    on('gathered', ({ id }) => { audio.play('pickup'); this.lootDrop(id, 1); });
    on('telegraph', () => audio.play('boss'));
    on('death', ({ cause }) => this.toast(g.area.arena ? `You fell in the arena to ${cause}. The run is lost: no chest. Waking in Greyhaven.` : `You were slain by ${cause}. Waking in Greyhaven, nothing lost.`, 'danger'));
    on('confirmLeave', () => this.modal(`<h2>Leave without your chest?</h2><p>You have not opened the arena chest. <b>Leave now and all of its loot is lost.</b></p><div class="actions">${btn('Go back', 'dismiss')}${btn('Leave anyway', 'arenaleave', '', 'danger')}</div>`));
    on('confirmExit', ({ exit }) => this.confirmArena(exit));
    on('regionUnlocked', ({ title }) => { this.toast(title, 'level'); audio.play('rare'); changed(); });
    on('arenaWave', ({ wave, total, boss }) => { audio.play(boss ? 'boss' : 'waypoint'); changed(); });
    on('arenaWon', ({ def, first, gold }) => { this.toast(`${def.name} cleared! +${gold} gold${first ? ` · +${def.renown} renown` : ''}`, 'level'); audio.play('rare'); changed(); });
    on('arenaChest', ({ items }) => { for (const d of items) this.lootDrop(d.id, d.qty); if (!items.length) this.toast('The chest is empty.'); audio.play('rare'); changed(); });
    on('area', ({ area }) => { this.close(); audio.setTheme(area.theme); this.toast(area.name, 'level'); changed(); });
    on('waypoint', () => { audio.play('waypoint'); changed(); });
    on('portal', () => audio.play('portal'));
    on('talk', ({ npc }) => this.talk(npc));
    on('use', ({ object }) => { this.paper = null; this.multi = null; this.close(); if (object === 'board') this.openBoard(); else this.open('stash'); });
    on('boardRefill', () => { this.toast('New papers on the quest board.', 'level'); changed(); this.boardDirty = true; });
    on('boardComplete', ({ quest }) => { this.toast(`Quest complete: ${goalText(quest)}! +${quest.gold} gold`, 'level'); audio.play('levelup'); this.boardDirty = true; });
    on('rep', (info) => this.repGain(info));
    on('cast', ({ ability }) => audio.play(ability.tree === 'melee' ? 'melee' : ability.tree === 'ranged' ? 'ranged' : 'magic'));
  }

  repGain({ region, amount, big, unlocked }) {
    const bar_ = $('#repbar');
    bar_.classList.remove('flash', 'bigflash'); void bar_.offsetWidth; // restart the animation
    bar_.classList.add(big ? 'bigflash' : 'flash');
    this.dirty = true;
    if (!big && !unlocked.length) return;
    const box = $('#repflash');
    box.innerHTML = `<div class="${unlocked.length ? 'tierup' : ''}"><span>${ico('reputation')}</span><b>+${amount}</b><small>${REGIONS[region].name} reputation</small>${unlocked.map((t) => `<em>Unlocked: ${esc(t.text)}</em>`).join('')}</div>`;
    box.hidden = false;
    clearTimeout(this.repTimer);
    this.repTimer = setTimeout(() => { box.hidden = true; }, unlocked.length ? 3200 : 1700);
    audio.play(unlocked.length ? 'rare' : 'gold');
  }
  openBoard() { this.boardOpen = true; this.renderBoard(); }
  closeBoard() { this.boardOpen = false; $('#board').hidden = true; }
  renderBoard() {
    if (!this.boardOpen) return;
    const box = $('#board');
    box.innerHTML = panels.board(this);
    box.hidden = false;
    this.boardDirty = false;
  }

  // Entering an arena is a one-way door until the last wave falls, so the player has to say yes.
  confirmArena(exit) {
    const def = ARENAS[exit.confirm];
    this.modal(`<h2>Enter ${esc(def.name)}?</h2>
      <p>You cannot leave until you have died or defeated the arena.</p>
      <div class="actions">${btn('Not yet', 'dismiss')}${btn('Enter the arena', 'arenayes', exit.confirm, 'danger')}</div>`);
  }

  toast(text, kind = '') {
    const box = $('#toasts'), el = document.createElement('div');
    for (const old of [...box.children]) if (old.textContent === text) old.remove(); // never stack the same message
    el.className = `toast ${kind}`; el.textContent = text;
    box.append(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.remove(), 3200);
  }
  // Loot drops: item picture and name, one at a time, fading in as they slide up the left side, then fading away.
  lootDrop(id, qty = 1) {
    if (!ITEMS[id]) return;
    this.lootQueue ||= [];
    const waiting = this.lootQueue.find((d) => d.id === id);
    if (waiting) waiting.qty += qty; else this.lootQueue.push({ id, qty });
    this.lootTimer ||= setInterval(() => {
      const d = this.lootQueue.shift();
      if (!d) { clearInterval(this.lootTimer); this.lootTimer = null; return; }
      const box = $('#loot'), el = document.createElement('div');
      el.className = 'lootdrop'; el.style.setProperty('--r', RARITY[ITEMS[d.id].rarity].color);
      el.innerHTML = `<img src="${iconURL(d.id)}" alt=""><span>${d.qty > 1 ? `${d.qty.toLocaleString('en-US')} × ` : ''}${esc(ITEMS[d.id].name)}</span>`;
      box.append(el);
      while (box.children.length > 5) box.firstChild.remove();
      setTimeout(() => el.remove(), 2200);
    }, 380);
  }
  // OSRS-style drops: skill icon plus amount, floating up the right side.
  xpDrop(skill, amount) {
    this.xpQueue ||= new Map();
    this.xpQueue.set(skill, (this.xpQueue.get(skill) || 0) + amount);
    // One drop per tick: everything earned in the tick is added up per skill, so drops never pile on top of each other.
    this.xpTimer ||= setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'xpdrop';
      el.innerHTML = [...this.xpQueue].map(([id, n]) => `<div style="color:${SKILLS[id].color}"><img src="${skillIcon(id)}" alt="${SKILLS[id].name}">+${n}</div>`).join('');
      $('#xp').append(el);
      while ($('#xp').children.length > 4) $('#xp').firstChild.remove();
      setTimeout(() => el.remove(), 1600);
      this.xpQueue.clear(); this.xpTimer = null;
    }, 1000);
  }
  // A flashy, non-blocking pop-up for rare-or-better drops. Bigger rarity, bigger show. Several in a row queue up.
  rare(id) {
    (this.dropQueue ||= []).push(id);
    if (!this.dropShowing) this.nextDrop();
  }
  nextDrop() {
    const id = this.dropQueue.shift();
    if (!id) { this.dropShowing = false; return; }
    this.dropShowing = true;
    const item = ITEMS[id], r = RARITY[item.rarity], rank = r.rank;
    audio.play(rank >= 3 ? 'rare' : 'levelup');
    const box = document.createElement('div');
    box.className = `dropfx rank${rank}`;
    box.style.setProperty('--c', r.color);
    box.innerHTML = `<img src="${iconURL(id)}" alt=""><div><small>${rank >= 5 ? 'UNIQUE DROP' : rank >= 4 ? 'LEGENDARY DROP' : rank >= 3 ? 'EPIC DROP' : 'RARE DROP'}</small><b>${esc(item.name)}</b></div>`;
    document.body.append(box);
    const done = () => { box.classList.add('out'); setTimeout(() => { box.remove(); this.nextDrop(); }, 350); };
    box.addEventListener('pointerdown', (e) => { e.stopPropagation(); done(); });
    setTimeout(done, rank >= 3 ? 2600 : 1800);
  }
  modal(html, onYes) { this.onYes = onYes; $('#modal').innerHTML = `<div>${html}</div>`; $('#modal').hidden = false; }
  // ---- In-app updates (Android app only)
  async checkUpdate(manual = false) {
    if (!updater.isApp()) { if (manual) this.toast('Updates install from inside the Android app.'); return; }
    try {
      const release = await updater.latestRelease();
      if (updater.isNewer(release)) { this.offerUpdate(release); return; }
      if (manual) this.toast(`You are up to date (build ${updater.BUILD}).`);
    } catch (err) {
      if (manual) this.toast(err.message === 'private' ? 'The update server cannot be read. The GitHub project has to be public for in-app updates.' : 'Could not check for updates. Are you online?', 'danger');
    }
  }
  offerUpdate(release) {
    this.release = release;
    const mb = release.size ? ` (${(release.size / 1048576).toFixed(1)} MB)` : '';
    this.modal(`<h2>Update available</h2><p>Build ${release.build} is ready${mb}. You have build ${updater.BUILD}.</p><p><small class="dim">It installs over this version and keeps your progress.</small></p><div class="actions">${btn('Not now', 'dismiss')}${btn('Download and install', 'updatenow', '', 'primary')}</div>`);
  }
  async runUpdate() {
    const release = this.release;
    if (!release) return;
    if (!(await updater.canInstall())) {
      return this.modal(`<h2>One quick permission</h2><p>Android needs you to allow Aethergrind to install updates. Turn on “Allow from this source”, then come back and tap Update again.</p><div class="actions">${btn('Cancel', 'dismiss')}${btn('Open settings', 'installsettings', '', 'primary')}</div>`);
    }
    await save(this.game.state);
    this.modal(`<h2>Downloading build ${release.build}</h2><div class="upbar"><i id="upfill"></i></div><p id="uptext"><small class="dim">Starting…</small></p>`);
    try {
      await updater.downloadAndInstall(release.url, (loaded, total) => {
        const f = $('#upfill'), t = $('#uptext');
        if (!f) return;
        f.style.width = `${total ? Math.round((loaded / total) * 100) : 50}%`;
        t.innerHTML = `<small class="dim">${(loaded / 1048576).toFixed(1)}${total ? ` / ${(total / 1048576).toFixed(1)}` : ''} MB</small>`;
      });
      this.modal(`<h2>Ready to install</h2><p>Confirm the installation in the Android window. If it did not appear, tap below.</p><div class="actions">${btn('Close', 'dismiss')}${btn('Install again', 'updatenow', '', 'primary')}</div>`);
    } catch (err) {
      this.modal(`<h2>Update failed</h2><p>${esc(err.message || 'The download did not finish.')}</p><div class="actions">${btn('Close', 'dismiss')}${btn('Try again', 'updatenow', '', 'primary')}</div>`);
    }
  }
  confirm(text, onYes) { this.modal(`<p>${esc(text)}</p><div class="actions">${btn('Cancel', 'dismiss')}${btn('Confirm', 'yes', '', 'primary')}</div>`, onYes); }

  open(panel) {
    this.panel = panel; this.inspect = null; this.selected = null; this.zone = null; this.openSkill = null; this.multi = null; this.ability = null; this.tree = null;
    this.closeBoard(); $('#foods').hidden = true;
    if (!OVERLAYS.includes(panel)) this.tab = panel;
    this.closeItem();
    this.collapsed = false;
    $('#dialog').hidden = true;
    this.render(true);
  }
  // Leaving the map, a shop or a conversation returns to whichever tab was open before.
  close() {
    $('#dialog').hidden = true;
    this.closeBoard(); $('#foods').hidden = true; this.multi = null;
    this.closeItem();
    if (OVERLAYS.includes(this.panel)) { this.panel = this.collapsed ? null : this.tab; this.render(true); }
  }
  toggle(panel) {
    if (panel === 'bag') this.game.events.emit('action', { type: 'openBag' });
    if (this.panel !== panel) return this.open(panel);
    if (OVERLAYS.includes(panel)) return this.close();
    // The bottom panel stays open: pressing the tab you are on does nothing (so the camera never jumps).
  }
  // Android back button. False means there was nothing to close.
  back() {
    if (!$('#modal').hidden) { $('#modal').hidden = true; return true; }
    if (!$('#item').hidden) { this.closeItem(); return true; }
    if (!$('#foods').hidden) { $('#foods').hidden = true; return true; }
    if (this.boardOpen) { if (this.paper != null) { this.paper = null; this.renderBoard(); } else this.closeBoard(); return true; }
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
    // Filter rows keep their sideways position when the list is rebuilt.
    const same = this.drawn === this.panel, sideways = same ? [...body.querySelectorAll('.chips-row')].map((el) => el.scrollLeft) : [];
    this.drawn = this.panel;
    $('#title').textContent = this.panel === 'shop' ? NPCS[this.shopNpc].title : TITLES[this.panel];
    body.innerHTML = panels[this.panel](this);
    panels.paintPortraits(body);
    body.scrollTop = top ? 0 : scroll;
    body.querySelectorAll('.chips-row').forEach((el, i) => { el.scrollLeft = sideways[i] || 0; });
    $('#sheet').dataset.panel = this.panel;
    $('#sheet').classList.toggle('wide', ['map', 'log', 'stash', 'rep'].includes(this.panel));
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
    const later = Object.values(QUESTS).filter((q) => q.giver === npcId && status(state, q.id) === 'locked' && q.lockedText);
    let body = `<p>${esc(extra || npc.lines[0])}</p>${offered.map((q) => panels.questCard(this, q.id, true)).join('')}${later.map((q) => `<div class="card"><b>${esc(q.name)}</b> <em>locked</em><br><small class="dim">${esc(q.lockedText)}</small></div>`).join('')}`;
    let actions = npc.shop ? btn(`Browse wares`, 'shop', npcId, 'primary') : '';
    if (npc.craft) actions = btn('Open workshop', 'workshop', npcId, 'primary');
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
      case 'sort': sortInventory(g.state); g.events.emit('changed', {}); return after();
      case 'multi': this.multi = arg ? new Set() : null; return this.render();
      case 'mark': if (!this.multi.delete(arg)) this.multi.add(arg); return this.render();
      case 'quick': { const n = depositMany(g.state, arg); this.toast(n ? `Stored ${n} items` : 'Nothing to store'); g.events.emit('changed', {}); return after(); }
      case 'stashbag': return this.showItem({ id: g.state.inventory[Number(arg)].id, index: Number(arg), stash: 'in' });
      case 'stashitem': return this.showItem({ id: arg, stash: 'out' });
      case 'deposit': deposit(g.state, Number(id), Number(qty)); this.closeItem(); g.events.emit('changed', {}); return after();
      case 'depositall': depositItem(g.state, arg); this.closeItem(); g.events.emit('changed', {}); return after();
      case 'withdraw': if (!withdraw(g.state, id, Number(qty))) this.toast('Your bag is full.'); this.closeItem(); g.events.emit('changed', {}); return after();
      case 'storemarked': for (const k of this.multi) if (k[0] === 'b') deposit(g.state, Number(k.slice(2))); this.multi = new Set(); g.events.emit('changed', {}); return after();
      case 'takemarked': { let full = false; for (const k of this.multi) if (k[0] === 's' && !withdraw(g.state, k.slice(2))) full = true; if (full) this.toast('Your bag is full.'); this.multi = new Set(); g.events.emit('changed', {}); return after(); }
      case 'sellstash': if (sellStash(g, id, qty ? Number(qty) : undefined)) this.closeItem(); g.events.emit('changed', {}); return after();
      case 'sellstashmarked': { const ids = [...this.multi].filter((k) => k[0] === 's').map((k) => k.slice(2)); const gold = sellStashMany(g, ids); this.toast(gold ? `Sold for ${gold}g` : 'Nothing sellable'); this.multi = new Set(); g.events.emit('changed', {}); return after(); }
      case 'sellpick': return this.showItem({ id: g.state.inventory[Number(arg)].id, index: Number(arg), sale: true });
      case 'sellslot': {
        const i = Number(id), s = g.state.inventory[i];
        if (!s) return this.closeItem();
        if (Number(qty) >= s.qty) sellSlots(g, [i]); else sell(g, s.id, Number(qty));
        this.closeItem(); return after();
      }
      case 'sellmarked': {
        const list = [...this.multi].map((k) => Number(k.slice(2)));
        const gold = list.reduce((n, i) => n + (g.state.inventory[i] ? sellPrice(g.state, g.state.inventory[i].id) * g.state.inventory[i].qty : 0), 0);
        return this.confirm(`Sell ${list.length} stacks for ${gold} gold?`, () => { sellSlots(g, list); this.multi = new Set(); });
      }
      case 'tostash': g.state.settings.craftToStash = !g.state.settings.craftToStash; g.events.emit('changed', {}); return after();
      case 'paper': this.paper = arg === '' ? null : Number(arg); return this.renderBoard();
      case 'takequest': takeQuest(g, Number(arg)); this.paper = null; this.dirty = true; return this.renderBoard();
      case 'dropquest': dropQuest(g, Number(arg)); this.paper = null; this.dirty = true; return this.renderBoard();
      case 'tree': this.tree = arg; this.ability = null; return this.render(true);
      case 'ability': this.ability = this.ability === arg ? null : arg; return this.render();
      case 'learn': learn(g, arg); return after();
      case 'equipability': toggleBar(g, arg); return after();
      case 'respec': respec(g, arg); this.ability = null; return after();
      case 'cast': g.cast(arg); return;
      case 'foods': return this.foodPicker();
      case 'arrowpick': return this.arrowPicker();
      case 'pickarrow': pickAmmo(g, arg); $('#ammos').hidden = true; return after();
      case 'pickfood': g.state.settings.food = arg; $('#foods').hidden = true; g.events.emit('changed', {}); return after();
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
      case 'maplook': this.open('bestiary'); this.inspect = arg; return this.render(true);
      case 'arenaleave': this.dismissModal?.(); $('#modal').hidden = true; useArenaObject(g, 'arenaportal', true); return;
      case 'arenayes': {
        $('#modal').hidden = true;
        const exit = g.area.exits.find((e) => e.confirm === arg);
        if (exit) g.command({ type: 'exit', ref: exit, x: exit.x, confirmed: true });
        return;
      }
      case 'equipfood': if (assignFood(g, arg)) this.closeItem(); return after();
      case 'clearfood': clearFood(g, Number(arg)); this.closeItem(); return after();
      case 'foodslot': return g.state.foods[Number(arg)] && this.showItem({ id: g.state.foods[Number(arg)].id, food: Number(arg) });
      case 'ammoslot': return g.state.ammo && this.showItem({ id: g.state.ammo.id, ammo: true });
      case 'stashammo': stashAmmo(g); this.closeItem(); return after();
      case 'portal': this.close(); g.portal(); return;
      case 'teleport': if (g.teleport(arg)) this.close(); return;
      case 'zone': this.zone = this.zone === arg ? null : arg; this.popZone = true; return this.render();
      case 'skill': this.openSkill = arg || null; return this.render(true);
      case 'inspect': this.inspect = arg || null; return this.render(true);
      case 'shop': this.multi = null; this.shopNpc = arg; this.shopId = NPCS[arg].shop; this.shopTab = 'buy'; this.panel = 'shop'; this.collapsed = false; $('#dialog').hidden = true; return this.render(true);
      case 'shopview': g.state.settings.shopList = !g.state.settings.shopList; return this.render(true);
      case 'buypick': return this.showItem({ id: arg, buy: true });
      case 'tab': this.shopTab = arg; this.multi = null; return this.render(true);
      case 'buy': {
        const item = ITEMS[id], cost = buyPrice(g.state, id) * Number(qty);
        const go = () => buy(g, this.shopId, id, Number(qty));
        if (cost >= CONFIRM_ABOVE) return this.confirm(`Buy ${qty} × ${item.name} for ${cost} gold?`, go);
        go(); this.closeItem(); return after();
      }
            case 'updatenow': return void this.runUpdate();
      case 'installsettings': return void updater.openInstallSettings();
      case 'checkupdate': return void this.checkUpdate(true);
      case 'accept': accept(g, arg); this.dirty = true; return this.talk(this.talking);
      case 'claim': claim(g, arg); this.dirty = true; return this.talk(this.talking);
      case 'ask': return this.talk(this.talking, SKILLS[arg].how);
      case 'cutouts': g.state.settings.cutouts = !g.state.settings.cutouts; g.events.emit('changed', {}); this.render(true); return after();
      case 'auto': g.state.settings.autoHunt = !g.state.settings.autoHunt; return after();
      case 'autogather': g.state.settings.autoGather = !g.state.settings.autoGather; return after();
      case 'questgo': { const goal = questGoal(g, arg); if (goal) g.command(goal); return; }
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

  // Arrows you carry: the slot first, then whatever else is in the bag. Tapping one loads it.
  arrowChoices() {
    const { state } = this.game, ids = [];
    if (state.ammo) ids.push(state.ammo.id);
    for (const sl of state.inventory) if (sl && ITEMS[sl.id].arrowPower !== undefined && !ids.includes(sl.id)) ids.push(sl.id);
    return ids;
  }
  arrowPicker() {
    const box = $('#ammos');
    if (!box.hidden) { box.hidden = true; return; }
    const { state } = this.game, now = ammoFor(state, 'ranged');
    box.innerHTML = this.arrowChoices().map((id) => `<button class="${id === now ? 'on' : ''}" data-act="pickarrow" data-arg="${id}"><img src="${iconURL(id)}" alt=""><span>${esc(ITEMS[id].name)}<small>+${ITEMS[id].arrowPower} power · ×${count(state, id)}</small></span></button>`).join('') || '<small class="dim">No arrows.</small>';
    box.hidden = false;
  }
  // Bottom-left: a pile of coins that grows with your gold (white from 100k, green from 10m), and the arrow in use.
  updateWallet() {
    const { state } = this.game, gold = state.gold;
    const tier = gold < 50 ? 0 : gold < 1000 ? 1 : gold < 10000 ? 2 : gold < 1e6 ? 3 : 4;
    const text = gold >= 1e7 ? `${(gold / 1e6).toFixed(1).replace(/\.0$/, '')}m` : gold >= 1e5 ? `${Math.floor(gold / 1000)}k` : gold.toLocaleString('en-US');
    const color = gold >= 1e7 ? '#6fe08a' : gold >= 1e5 ? '#ffffff' : '#ffd84a';
    const g = `${tier}|${text}`;
    if (g !== this.goldSig) { this.goldSig = g; $('#goldbox').innerHTML = `<img src="${coinPile(tier)}" alt=""><b style="color:${color}">${text}</b>`; }
    const ammo = ammoFor(state, playerWeapon(state).style), box = $('#arrowbox');
    box.hidden = !ammo;
    if (ammo) {
      const a = `${ammo}|${count(state, ammo)}`;
      if (a !== this.ammoSig) { this.ammoSig = a; $('#arrowshow').innerHTML = `<img src="${iconURL(ammo)}" alt=""><b>${count(state, ammo).toLocaleString('en-US')}</b>`; }
    } else $('#ammos').hidden = true;
  }

  foodPicker() {
    const box = $('#foods');
    if (!box.hidden) { box.hidden = true; return; }
    const { state } = this.game, chosen = this.game.chosenFood();
    const ids = this.game.foodChoices();
    box.innerHTML = ids.map((id) => `<button class="${id === chosen ? 'on' : ''}" data-act="pickfood" data-arg="${id}"><img src="${iconURL(id)}" alt=""><span>${esc(ITEMS[id].name)}<small>+${ITEMS[id].heal} hp · +${ITEMS[id].mana} mana · ×${count(state, id)}</small></span></button>`).join('') || '<small class="dim">No food in your bag. The merchant sells bread.</small>';
    box.hidden = false;
  }

  // The eat button shows what you are about to eat and what it gives back.
  // Small quest markers at the screen edge, pointing the way to other areas that hold something for an open quest.
  updateQuestDirs() {
    const g = this.game, dirs = { left: 0, right: 0 }, shown = this.renderer?.signShown || {};
    // Once an area's sign is on screen the quest icon moves up onto the sign itself, so the side arrow steps aside.
    if (!g.dead && !g.area.arena) for (const r of questRoutes(g.state, g.area.id)) if (!shown[r.dir]) dirs[r.dir]++;
    const sig = `${dirs.left}:${dirs.right}`;
    if (sig === this.qdirSig) return;
    this.qdirSig = sig;
    let box = $('#qdirs');
    if (!box) { box = document.createElement('div'); box.id = 'qdirs'; document.body.append(box); }
    box.innerHTML = ['left', 'right'].map((d) => (dirs[d] ? `<button class="qdir ${d}" data-act="questgo" data-arg="${d}" aria-label="Walk ${d} to your quest"><b>!</b><i>${d === 'left' ? '◀' : '▶'}</i></button>` : '')).join('');
  }
  updateFood() {
    const { state } = this.game, id = this.game.chosenFood();
    const html = id ? `<img src="${iconURL(id)}" alt="${esc(ITEMS[id].name)}"><span><b class="hp">+${ITEMS[id].heal} HP</b><b class="mp">+${ITEMS[id].mana} MP</b></span><i>${count(state, id)}</i>` : '<span>No food</span>';
    if (html !== this.foodHtml) { $('#eat').innerHTML = html; this.foodHtml = html; }
  }
  updateAbilities() {
    const g = this.game, { state } = g;
    const style = playerWeapon(state).style, ids = state.abilities.bar[style] || [];
    // Red count on the Abilities button: unspent points for the tree of the weapon in hand only.
    const tabBtn = document.querySelector('nav [data-arg="spells"]'), owed = points(state, style);
    if (tabBtn && tabBtn.dataset.owed !== String(owed)) {
      tabBtn.dataset.owed = String(owed);
      tabBtn.querySelector('.badge')?.remove();
      if (owed > 0) tabBtn.insertAdjacentHTML('beforeend', `<span class="badge navbadge">${owed}</span>`);
    }
    const sig = `${style}:${ids.join()}:${ids.map((id) => costOf(state, ABILITIES[id])).join()}`, box = $('#abilities');
    if (sig !== this.barSig) {
      this.barSig = sig;
      // Always four sockets on the painted bar; an empty one opens the abilities screen.
      box.innerHTML = Array.from({ length: BAR_SIZE }, (_, i) => {
        const id = ids[i];
        return id ? `<button class="abil" data-act="cast" data-arg="${id}" aria-label="${ABILITIES[id].name}"><img src="${abilityIcon(id)}" alt=""><i></i><b class="cdnum"></b><small>${costOf(state, ABILITIES[id])}</small></button>`
          : '<button class="abil none" data-act="open" data-arg="spells" aria-label="Empty ability slot"></button>';
      }).join('');
    }
    for (const el of box.querySelectorAll('[data-act="cast"]')) {
      const id = el.dataset.arg, left = g.cooldowns[id] || 0;
      const total = cooldownOf(state, ABILITIES[id]) || 1, text = left > 0 ? (left >= 10000 ? Math.ceil(left / 1000) : left >= 1000 ? Math.ceil(left / 1000) : (left / 1000).toFixed(1)) : '';
      const hgt = `${Math.min(100, Math.round((left / total) * 50) * 2)}%`;
      if (el.children[1].style.height !== hgt) el.children[1].style.height = hgt;
      if (el.children[2].textContent !== String(text)) el.children[2].textContent = text;
      el.classList.toggle('dry', state.mana < costOf(state, ABILITIES[id]));
      el.classList.toggle('queued', g.queued === id);
    }
  }

  questMark(npcId) {
    const mine = Object.values(QUESTS).filter((q) => q.giver === npcId).map((q) => status(this.game.state, q.id));
    return mine.includes('ready') ? '?' : mine.includes('available') ? '!' : null;
  }

  tracker() {
    const { state } = this.game;
    if (this.game.run && this.game.state.arena?.phase === 'fight') { const d = this.game.run.def; return `${d.name}: wave ${this.game.state.arena.wave + 1}/${d.waves.length} · ${monstersLeft(this.game)} left`; }
    if (this.game.run) return this.game.state.arena?.opened ? 'Step into the portal to leave the arena.' : 'Victory! Open the chest beside the portal.';
    const lines = questsHere(state, this.game.area);
    if (lines.length) return lines.slice(0, 3).join('\n');
    return status(state, 'first_steps') === 'available' && this.game.area.id === 'greyhaven' ? 'Tap the ! above Maren, the Town Guide, to begin.' : '';
  }

  // Called every frame; only touches the DOM when something visible changed.
  update() {
    const g = this.game, { state } = g;
    this.updateAbilities();
    if ((this.qdirTick = (this.qdirTick || 0) + 1) % 6 === 0) this.updateQuestDirs();   // follows the camera, so it can't wait for other changes
    if (this.boardOpen) {
      if (this.boardDirty) this.renderBoard();
      else if (boardOf(state, g.area.region).nextAt) {
        const left = Math.max(0, boardOf(state, g.area.region).nextAt - Date.now()), el = $('#boardclock');
        const text = `New papers in ${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
        if (el && el.textContent !== text) el.textContent = text;
      }
    }
    const away = g.monsters.find((m) => m.def.boss && !m.alive && Number.isFinite(m.def.respawn)), timer = $('#bosstimer');
    if (away) {
      const sec = Math.ceil(away.respawnIn / 1000), text = `${ico('timer')}<span>${away.def.name}<b>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}</b></span>`;
      if (timer.dataset.t !== text) { timer.innerHTML = text; timer.dataset.t = text; }
      timer.hidden = false;
    } else if (!timer.hidden) { timer.hidden = true; timer.dataset.t = ''; }
    const boss = g.monsters.find((m) => m.def.boss && m.alive && (m.engaged || g.target === m));
    const t = g.target;
    const tele = g.monsters.some((m) => m.telegraph && !m.telegraph.dodged);
    const food = g.chosenFood();
    const ammo = ammoFor(state, playerWeapon(state).style);
    const mana = Math.floor(state.mana);
    const key = [mana, repOf(state), state.hp, state.gold, g.area.id, t?.hp, t?.type, boss?.hp, powerLevel(state).total, tele, food, ammo, ammo && count(state, ammo), g.run ? `${g.run.step}${state.arena?.wave}${monstersLeft(g)}` : '', this.dirty].join('|');
    if (key === this.key) return;
    const redraw = this.dirty;
    this.key = key; this.dirty = false;
    const max = maxHp(state);
    $('#hp').innerHTML = `${bar(state.hp / max, '#e5484d')}<span><img class="ic" src="img/icons/fx_heart.webp" alt=""> ${state.hp}/${max}</span>`;
    $('#info').innerHTML = `<b>${g.area.name}</b><span>Lv ${combatLevel(state)} · ${ico('power')} ${powerLevel(state).total}</span>`;
    $('#target').innerHTML = boss ? `<div class="boss"><b>${ico('boss')} ${boss.def.name}</b>${bar(boss.hp / boss.def.hp, '#b14bff')}<small>${Math.ceil(boss.hp)} / ${boss.def.hp}</small></div>`
      : t?.alive ? `<div><b>${t.def.name}</b>${bar(t.hp / t.def.hp, '#e5484d')}<small>${Math.ceil(t.hp)} / ${t.def.hp}</small></div>` : '';
    $('#mp').innerHTML = `${bar(state.mana / maxMana(state), '#3f86e8')}<span><img class="ic" src="img/icons/fx_mana.webp" alt=""> ${mana}/${maxMana(state)}</span>`;
    const have = repOf(state), next = nextTier(state, g.area.region), prev = [...REP_TIERS].reverse().find((t) => t.at <= have)?.at || 0;
    $('#repbar').innerHTML = `<b>${ico('reputation')} ${REGIONS[g.area.region].name}</b><small>${have.toLocaleString('en-US')}${next ? ` / ${next.at.toLocaleString('en-US')}` : ''}</small>${bar(next ? (have - prev) / (next.at - prev) : 1, '#f2c14e')}`;
    this.updateFood();
    this.updateWallet();
    $('#dodge').hidden = !tele;
    $('#portal').hidden = !!g.area.safe || !!g.area.noEscape;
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
      const sig = JSON.stringify([state.inventory, state.equipment, state.gold, state.quests, state.kills, state.waypoints, state.collection, state.stash, state.board, state.abilities, state.settings.craftToStash, repOf(state)]);
      if (this.stale && this.panel && !['settings', 'skills'].includes(this.panel) && sig !== this.sig) this.render();
      this.sig = sig;
    }
  }
}

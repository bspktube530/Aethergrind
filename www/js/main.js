import { CUSTOM_GEAR } from './render/herosprite.js';
import { CONFIG } from './data/config.js';
import { Game } from './core/game.js';
import { load, save } from './core/save.js';
import { Renderer } from './render/renderer.js';
import { UI } from './ui/ui.js';
import { playerWeapon } from './systems/combat.js';
import * as audio from './audio.js';
import { loadAtlas, loadParts, mergeAtlases } from './render/atlas.js';
import { loadPainted } from './render/painted.js';
import { loadPix } from './render/pixart.js';

// Blue Puzzle Games intro: plays once while the game loads, tap to skip (add ?nosplash to skip it).
function intro() {
  const splash = document.getElementById('splash');
  if (!splash) return;
  if (new URLSearchParams(location.search).has('nosplash')) { splash.remove(); return; }
  let done = false;
  const hide = () => {
    if (done) return;
    done = true;
    audio.stopJingle();
    splash.classList.add('out');
    setTimeout(() => splash.remove(), 700);
  };
  splash.addEventListener('click', hide);   // click, not pointerdown: the skipping tap must not reach the game
  setTimeout(hide, 3800);
  audio.jingle();
}

async function start() {
  intro();
  await Promise.all([loadParts('hero'), loadParts('hero_run'), mergeAtlases('armor', ['armor_melee', 'armor_styles']), loadPainted(), loadAtlas('hero_parts'), ...Object.values(CUSTOM_GEAR).map(loadAtlas), loadPix()]);   // painted sprites; the game falls back to vector art if they are missing
  const { state, corrupted } = await load();
  const canvas = document.getElementById('world');
  // Construct with the saved state, then attach listeners and announce the area once.
  const game = new Game(state);
  const renderer = new Renderer(canvas, game);
  const ui = new UI(game);
  renderer.questMark = (id) => ui.questMark(id);
  ui.renderer = renderer;
  audio.setVolume('sfx', state.settings.sfx);
  audio.setVolume('music', state.settings.music);
  audio.setTheme(game.area.theme);
  renderer.snap = true;
  if (corrupted) ui.toast('Your save was damaged. A copy was kept and a new game started.', 'danger');

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    if (ui.boardOpen) return; // the quest board covers the world: taps behind it do nothing
    ui.close();
    const goal = renderer.pick(ev.clientX, ev.clientY);
    game.command(goal);
    // holding on empty ground keeps walking toward the finger
    stopHold();
    if (goal.type === 'move') {
      hold = { x: ev.clientX, id: ev.pointerId };
      holdTimer = setTimeout(() => { holdTimer = setInterval(walkHeld, 90); }, 200);
    }
  });
  let hold = null, holdTimer = null;
  const stopHold = () => { clearTimeout(holdTimer); clearInterval(holdTimer); hold = null; holdTimer = null; };
  function walkHeld() {
    if (!hold || ui.boardOpen || game.dead) return stopHold();
    const px = (game.state.x - renderer.camX) * renderer.scale;
    const x = game.state.x + (hold.x < px ? -170 : 170);
    const exit = game.area.exits.find((e) => Math.abs(e.x - x) < 90);
    game.command(exit ? { type: 'exit', ref: exit, x: exit.x } : { type: 'move', x: Math.max(30, Math.min(game.area.width - 30, x)) });
  }
  addEventListener('pointermove', (ev) => { if (hold && ev.pointerId === hold.id) hold.x = ev.clientX; });
  addEventListener('pointerup', stopHold);
  addEventListener('pointercancel', stopHold);
  addEventListener('pointerdown', audio.unlock);
  addEventListener('keydown', (ev) => {
    if (ev.target.tagName === 'TEXTAREA') return;
    const panel = { i: 'bag', e: 'bag', k: 'skills', q: 'quests', b: 'bestiary', m: 'map', r: 'spells' }[ev.key];
    if (panel) ui.act('open', panel);
    else if (ev.key === 'Escape') ui.back();
    else if (ev.key === ' ') { ev.preventDefault(); game.dodge(); }
    else if (ev.key === 'f') game.eat();
    else if (ev.key >= '1' && ev.key <= '4') { const id = game.state.abilities.bar[playerWeapon(game.state).style][ev.key - 1]; if (id) game.cast(id); }
    else if (ev.key === 't') game.portal();
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      const x = game.state.x + (ev.key === 'ArrowLeft' ? -90 : 90);
      const exit = game.area.exits.find((e) => Math.abs(e.x - x) < 70);
      game.command(exit ? { type: 'exit', ref: exit, x: exit.x } : { type: 'move', x: Math.max(30, Math.min(game.area.width - 30, x)) });
    }
  });

  const persist = () => { if (!ui.locked) save(game.state); };
  let sinceSave = 0, soon = false;
  for (const name of ['kill', 'gathered', 'trade', 'action', 'questComplete', 'area', 'changed', 'quest', 'waypoint', 'crafted', 'boardComplete', 'boardRefill', 'rep']) game.events.on(name, () => { soon = true; });
  addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); audio.pause(); } else audio.unlock(); });

  // Android back button (present only inside the APK): close what is open, otherwise save and exit.
  const app = window.Capacitor?.Plugins?.App;
  app?.addListener('backButton', () => { if (!ui.back()) { persist(); app.exitApp(); } });

  let last = performance.now(), frameNo = 0;
  function frame(now) {
    const dt = Math.min(100, Math.max(0, now - last)); // clamped so resuming never fast-forwards
    last = now;
    game.update(dt);
    renderer.update(dt);
    renderer.draw();
    if ((frameNo = (frameNo + 1) % 3) === 0 || ui.dirty) ui.update();   // the HUD needs about 20 refreshes a second, not 60
    sinceSave += dt;
    if (sinceSave > CONFIG.autosaveMs || (soon && sinceSave > 800)) { persist(); sinceSave = 0; soon = false; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  setTimeout(() => ui.checkUpdate(false), 4000);   // quietly look for a newer build a few seconds after start
  window.aether = { game, ui, renderer }; // handy for debugging and browser tests
}

start().catch((err) => {
  console.error(err);
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;inset:20px;color:#fff;white-space:pre-wrap;z-index:99';
  box.textContent = `Aethergrind could not start.\n${err.stack || err}`;
  document.body.append(box);
});

import { CONFIG } from './data/config.js';
import { Game } from './core/game.js';
import { load, save } from './core/save.js';
import { Renderer } from './render/renderer.js';
import { UI } from './ui/ui.js';
import { playerWeapon } from './systems/combat.js';
import * as audio from './audio.js';

async function start() {
  const { state, corrupted } = await load();
  const canvas = document.getElementById('world');
  // Construct with the saved state, then attach listeners and announce the area once.
  const game = new Game(state);
  const renderer = new Renderer(canvas, game);
  const ui = new UI(game);
  renderer.questMark = (id) => ui.questMark(id);
  audio.setVolume('sfx', state.settings.sfx);
  audio.setVolume('music', state.settings.music);
  audio.setTheme(game.area.theme);
  renderer.snap = true;
  if (corrupted) ui.toast('Your save was damaged. A copy was kept and a new game started.', 'danger');

  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    if (ui.boardOpen) return; // the quest board covers the world: taps behind it do nothing
    ui.close();
    game.command(renderer.pick(ev.clientX, ev.clientY));
  });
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
  for (const name of ['kill', 'gathered', 'trade', 'action', 'questComplete', 'area', 'eat', 'changed', 'quest', 'waypoint', 'crafted', 'boardComplete', 'boardRefill', 'rep']) game.events.on(name, () => { soon = true; });
  addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); audio.pause(); } else audio.unlock(); });

  // Android back button (present only inside the APK): close what is open, otherwise save and exit.
  const app = window.Capacitor?.Plugins?.App;
  app?.addListener('backButton', () => { if (!ui.back()) { persist(); app.exitApp(); } });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(100, Math.max(0, now - last)); // clamped so resuming never fast-forwards
    last = now;
    game.update(dt);
    renderer.update(dt);
    renderer.draw();
    ui.update();
    sinceSave += dt;
    if (sinceSave > CONFIG.autosaveMs || (soon && sinceSave > 800)) { persist(); sinceSave = 0; soon = false; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.aether = { game, ui, renderer }; // handy for debugging and browser tests
}

start().catch((err) => {
  console.error(err);
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;inset:20px;color:#fff;white-space:pre-wrap;z-index:99';
  box.textContent = `Aethergrind could not start.\n${err.stack || err}`;
  document.body.append(box);
});

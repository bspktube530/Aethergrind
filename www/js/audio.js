// All sound is synthesised here (original, no audio files or licences needed).
let ctx, sfxGain, musicGain, timer, theme = 'town', beat = 0;
const vol = { sfx: 0.6, music: 0.3 };

export function setVolume(kind, value) {
  vol[kind] = value;
  const gain = kind === 'sfx' ? sfxGain : musicGain;
  if (gain) gain.gain.value = value;
}
export function unlock() {   // browsers only allow audio after a touch or click
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfxGain = ctx.createGain(); musicGain = ctx.createGain();
      sfxGain.connect(ctx.destination); musicGain.connect(ctx.destination);
      sfxGain.gain.value = vol.sfx; musicGain.gain.value = vol.music;
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    timer ||= setInterval(music, 320);
  } catch { /* the game works without audio */ }
}
export function pause() { clearInterval(timer); timer = null; ctx?.suspend(); }
export function setTheme(name) { theme = name; beat = 0; }

function tone(freq, dur, { type = 'square', gain = 0.12, to, delay = 0, out = sfxGain } = {}) {
  const at = ctx.currentTime + delay, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  osc.connect(g).connect(out); osc.start(at); osc.stop(at + dur);
}
const chord = (notes, step, opts) => notes.forEach((f, i) => tone(f, 0.22, { ...opts, delay: i * step }));
const SOUNDS = {
  click: () => tone(520, 0.05, { gain: 0.05 }),
  pickup: () => chord([660, 880], 0.06, { gain: 0.07 }),
  gold: () => chord([1200, 1600], 0.05, { type: 'triangle' }),
  chop: () => tone(160, 0.09, { type: 'sawtooth', to: 70 }),
  melee: () => tone(240, 0.1, { type: 'sawtooth', to: 60 }),
  ranged: () => tone(900, 0.12, { type: 'triangle', to: 250 }),
  magic: () => tone(300, 0.28, { type: 'sine', to: 1100, gain: 0.18 }),
  hurt: () => tone(130, 0.14, { to: 60 }),
  death: () => tone(320, 0.35, { type: 'sawtooth', to: 40 }),
  levelup: () => chord([523, 659, 784, 1047], 0.11, { type: 'triangle', gain: 0.18 }),
  rare: () => chord([784, 988, 1175, 1568, 1175, 1568], 0.13, { type: 'triangle', gain: 0.22 }),
  waypoint: () => chord([392, 523, 659, 784, 1047], 0.09, { type: 'sine', gain: 0.22 }),
  portal: () => tone(180, 1.3, { type: 'sine', to: 900, gain: 0.16 }),
  boss: () => chord([110, 98, 82], 0.14, { type: 'sawtooth', gain: 0.16 }),
};
export function play(name) { if (ctx && ctx.state === 'running' && vol.sfx > 0) SOUNDS[name]?.(); }

const SCALES = { town: [262, 294, 330, 392, 440], forest: [220, 262, 294, 330, 392], nest: [147, 156, 196, 220, 233],
  arena: [196, 233, 262, 294, 349], pit: [175, 208, 233, 262, 311], frontier: [247, 277, 311, 370, 415], bog: [185, 208, 247, 277, 311], warcamp: [131, 156, 175, 196, 233] };
const TUNE = [0, 2, 4, 2, 3, 1, 2, -1, 0, 1, 2, 4, 3, -1, 1, -1];
function music() {
  if (!ctx || ctx.state !== 'running' || vol.music <= 0) return;
  const scale = SCALES[theme] || SCALES.town, n = TUNE[beat % TUNE.length];
  if (n >= 0) tone(scale[n] * 2, 0.5, { type: 'triangle', gain: 0.09, out: musicGain });
  if (beat % 8 === 0) { tone(scale[0] / 2, 2.4, { type: 'sine', gain: 0.18, out: musicGain }); tone(scale[2], 2.4, { type: 'sine', gain: 0.05, out: musicGain }); }
  beat++;
}

// The Blue Puzzle Games logo tune, timed to the intro animation. Silent if the browser still blocks audio.
let logoBus;
export function jingle() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfxGain = ctx.createGain(); musicGain = ctx.createGain();
      sfxGain.connect(ctx.destination); musicGain.connect(ctx.destination);
      sfxGain.gain.value = vol.sfx; musicGain.gain.value = vol.music;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (vol.sfx <= 0) return;
    logoBus = ctx.createGain(); logoBus.gain.value = 0.9; logoBus.connect(sfxGain);
    const at = (t, freq, dur, type, gain, to) => tone(freq, dur, { type, gain, to, delay: 0.03 + t, out: logoBus });
    at(0, 1800, 0.55, 'sine', 0.12, 260);                                  // piece falls
    at(0.58, 150, 0.22, 'sine', 0.7, 55); at(0.58, 900, 0.05, 'triangle', 0.18, 400); // lands
    at(0.92, 170, 0.16, 'sine', 0.35, 70);                                 // little hop
    at(1.12, 420, 0.16, 'sine', 0.25, 760);                                // face appears
    for (const [t, f] of [[1.35, 523.25], [1.6, 659.25], [1.85, 783.99]]) { at(t, f, 0.7, 'sine', 0.3); at(t, f * 2, 0.4, 'triangle', 0.06); }
    [1.5, 1.62, 1.75, 1.9, 2.02].forEach((t, i) => at(t, 1568 * (1 + i * 0.12), 0.25, 'sine', 0.07)); // sparkle
    for (const f of [523.25, 659.25, 783.99, 1046.5]) at(2.3, f, 1.2, 'sine', 0.14); // closing chord
  } catch { /* the logo must never block the game */ }
}
export function stopJingle() { if (logoBus && ctx) logoBus.gain.setTargetAtTime(0, ctx.currentTime, 0.1); }

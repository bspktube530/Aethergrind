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

const SCALES = { town: [262, 294, 330, 392, 440], forest: [220, 262, 294, 330, 392], nest: [147, 156, 196, 220, 233] };
const TUNE = [0, 2, 4, 2, 3, 1, 2, -1, 0, 1, 2, 4, 3, -1, 1, -1];
function music() {
  if (!ctx || ctx.state !== 'running' || vol.music <= 0) return;
  const scale = SCALES[theme], n = TUNE[beat % TUNE.length];
  if (n >= 0) tone(scale[n] * 2, 0.5, { type: 'triangle', gain: 0.09, out: musicGain });
  if (beat % 8 === 0) { tone(scale[0] / 2, 2.4, { type: 'sine', gain: 0.18, out: musicGain }); tone(scale[2], 2.4, { type: 'sine', gain: 0.05, out: musicGain }); }
  beat++;
}

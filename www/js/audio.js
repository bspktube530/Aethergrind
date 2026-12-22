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
// Filtered noise gives the airy, physical part of a sound (swishes, thuds, whooshes) that plain tones cannot.
let noiseBuf;
function noise(dur, { filter = 'bandpass', from = 1000, to = from, q = 1, gain = 0.2, delay = 0, attack = 0.005, out = sfxGain } = {}) {
  noiseBuf ||= (() => { const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const at = ctx.currentTime + delay, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuf; src.loop = true; f.type = filter; f.Q.value = q;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  src.connect(f).connect(g).connect(out); src.start(at, Math.random() * 0.5); src.stop(at + dur + 0.02);
}
const chord = (notes, step, opts) => notes.forEach((f, i) => tone(f, 0.22, { ...opts, delay: i * step }));
const SOUNDS = {
  click: () => tone(520, 0.05, { gain: 0.05 }),
  pickup: () => chord([660, 880], 0.06, { gain: 0.07 }),
  gold: () => chord([1200, 1600], 0.05, { type: 'triangle' }),
  chop: () => { noise(0.09, { filter: 'lowpass', from: 900, to: 200, gain: 0.35 }); tone(95, 0.12, { type: 'sine', to: 55, gain: 0.3 }); noise(0.03, { filter: 'highpass', from: 3000, gain: 0.08 }); },
  // Gathering. One strike each; they play on every visible hit of the work animation.
  // Axe on wood: a hollow knock (low sine + lowpassed noise) with a crisp splinter tick.
  wood: () => [0].forEach((d, i) => { const f = 1 - i * 0.07; noise(0.07, { filter: 'lowpass', from: 1400, to: 300, gain: 0.4, delay: d }); tone(150 * f, 0.13, { type: 'sine', to: 70, gain: 0.38, delay: d }); tone(310 * f, 0.05, { type: 'triangle', to: 200, gain: 0.1, delay: d }); noise(0.025, { filter: 'highpass', from: 3500, gain: 0.1, delay: d + 0.01 }); }),
  // Pick on rock: sharp metallic clink over a dull crack, with falling grit.
  rock: () => [0].forEach((d) => { noise(0.04, { filter: 'highpass', from: 2500, gain: 0.3, delay: d }); tone(1750, 0.12, { type: 'triangle', to: 1500, gain: 0.07, delay: d }); tone(2650, 0.08, { type: 'sine', gain: 0.035, delay: d }); tone(110, 0.1, { type: 'sine', to: 60, gain: 0.25, delay: d }); noise(0.22, { filter: 'bandpass', from: 3000, to: 900, q: 0.8, gain: 0.08, delay: d + 0.05, attack: 0.02 }); }),
  // Fishing: a line whip, then a plop and ripple.
  water: () => { noise(0.18, { from: 1200, to: 4200, q: 1, gain: 0.12, attack: 0.08 }); tone(420, 0.12, { type: 'sine', to: 180, gain: 0.2, delay: 0.25 }); noise(0.35, { filter: 'bandpass', from: 900, to: 400, q: 2, gain: 0.14, delay: 0.25, attack: 0.03 }); },
  // Herbs: soft leafy rustle and a snip.
  rustle: () => { noise(0.3, { filter: 'bandpass', from: 2800, to: 5200, q: 0.7, gain: 0.12, attack: 0.1 }); noise(0.025, { filter: 'highpass', from: 4500, gain: 0.16, delay: 0.28 }); },
  sizzle: () => { noise(0.6, { filter: 'highpass', from: 4000, gain: 0.12, attack: 0.1 }); tone(300, 0.05, { type: 'sine', gain: 0.05, delay: 0.1 }); },
  // Sword: an airy swish, then steel meeting something solid.
  melee: () => { noise(0.2, { from: 700, to: 3800, q: 0.9, gain: 0.22, attack: 0.07 }); noise(0.05, { filter: 'highpass', from: 2500, gain: 0.2, delay: 0.14 }); tone(140, 0.14, { type: 'sine', to: 60, gain: 0.3, delay: 0.14 }); tone(1900, 0.1, { type: 'triangle', gain: 0.025, delay: 0.14 }); },
  // Bow: the string snaps, the limbs thrum, the arrow hisses away.
  ranged: () => { tone(210, 0.16, { type: 'triangle', to: 150, gain: 0.22 }); tone(420, 0.1, { type: 'sine', to: 300, gain: 0.07 }); noise(0.025, { filter: 'highpass', from: 4000, gain: 0.18 }); noise(0.3, { filter: 'bandpass', from: 5200, to: 1800, q: 1.4, gain: 0.1, delay: 0.03, attack: 0.04 }); },
  // Magic: a rising airy swell with a soft bell shimmer on top.
  magic: () => { noise(0.45, { from: 300, to: 2600, q: 2, gain: 0.2, attack: 0.18 }); tone(392, 0.5, { type: 'sine', gain: 0.07, delay: 0.1 }); tone(587, 0.5, { type: 'sine', gain: 0.05, delay: 0.14 }); tone(1175, 0.6, { type: 'sine', gain: 0.03, delay: 0.18 }); },
  hurt: () => { tone(90, 0.16, { type: 'sine', to: 50, gain: 0.35 }); noise(0.12, { filter: 'lowpass', from: 1100, to: 250, gain: 0.3 }); },
  death: () => { tone(160, 0.6, { type: 'sine', to: 40, gain: 0.3 }); noise(0.5, { filter: 'lowpass', from: 1500, to: 120, gain: 0.25 }); },
  levelup: () => chord([523, 659, 784, 1047], 0.11, { type: 'triangle', gain: 0.18 }),
  rare: () => chord([784, 988, 1175, 1568, 1175, 1568], 0.13, { type: 'triangle', gain: 0.22 }),
  waypoint: () => chord([392, 523, 659, 784, 1047], 0.09, { type: 'sine', gain: 0.22 }),
  portal: () => tone(180, 1.3, { type: 'sine', to: 900, gain: 0.16 }),
  boss: () => chord([110, 98, 82], 0.14, { type: 'sawtooth', gain: 0.16 }),
};
const lastPlayed = {}, trims = {};
const QUIET = { wood: 0.55, rock: 0.55, water: 0.6, rustle: 0.7, sizzle: 0.5 };
export function play(name) {
  if (!ctx || ctx.state !== 'running' || vol.sfx <= 0) return;
  const now = performance.now();
  if (now - (lastPlayed[name] || 0) < 120) return;   // never stack the same sound on top of itself
  lastPlayed[name] = now;
  if (!QUIET[name]) return void SOUNDS[name]?.();
  // Gathering sounds repeat all day, so they go through their own quieter trim.
  const real = sfxGain;
  if (!trims[name]) { trims[name] = ctx.createGain(); trims[name].gain.value = QUIET[name]; trims[name].connect(real); }
  sfxGain = trims[name];
  try { SOUNDS[name]?.(); } finally { sfxGain = real; }
}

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

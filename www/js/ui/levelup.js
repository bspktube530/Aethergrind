// Level-up show: skill icon in a circle at the top, fading into the new level, with fireworks behind.
import { SKILLS } from '../data/skills.js';
import { skillIcon } from '../render/icons.js';
import { $ } from './dom.js';

const queue = [];
let busy = false;

export function celebrate(skill, level) {
  queue.push({ skill, level });
  if (!busy) next();
}

function next() {
  const job = queue.shift();
  const box = $('#levelup');
  if (!job) { busy = false; box.hidden = true; return; }
  busy = true;
  const { name, color } = SKILLS[job.skill];
  box.innerHTML = `<canvas width="520" height="440"></canvas><div class="medal" style="border-color:${color};box-shadow:0 0 24px ${color}"><img src="${skillIcon(job.skill)}" alt=""><b>${job.level}</b></div><div class="medalname" style="color:${color}">${name}</div>`;
  box.hidden = false;
  fireworks(box.querySelector('canvas'), color);
  setTimeout(next, 2300);
}

function fireworks(canvas, color) {
  const c = canvas.getContext('2d');
  const colours = [color, '#ffd23f', '#ffffff', '#ff7af0', '#7fdcff'];
  const sparks = [];
  for (let burst = 0; burst < 5; burst++) {
    const x = 260 + (burst % 2 ? -1 : 1) * (40 + Math.random() * 130), y = 110 + Math.random() * 190;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2, v = 60 + Math.random() * 90;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: 250 + burst * 220, color: colours[burst % colours.length] });
    }
  }
  const start = performance.now();
  const frame = (now) => {
    const t = now - start;
    if (t > 2300 || !canvas.isConnected) return;
    c.clearRect(0, 0, 520, 440);
    for (const s of sparks) {
      const age = (t - s.born) / 1000;
      if (age < 0 || age > 0.95) continue;
      const at = (u) => [s.x + s.vx * u, s.y + s.vy * u + 70 * u * u];
      c.globalAlpha = 1 - age / 0.95;
      c.strokeStyle = s.color; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(...at(Math.max(0, age - 0.08))); c.lineTo(...at(age)); c.stroke();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

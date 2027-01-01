// Arranges the top of the screen for whatever size it is. The status box, reputation bar and side buttons keep their
// corners; the target frame, boss timer and quest text then take the highest free spot, hugging an edge. The middle is
// only used for a spot along the top row that nothing else is in, so the view stays clear and nothing overlaps.
const EDGE = 8, GAP = 5;

const hit = (a, b) => a.left < b.right + GAP && a.right + GAP > b.left && a.top < b.bottom + GAP && a.bottom + GAP > b.top;

// The highest y at which a w x h box starting at x clears everything already placed.
function drop(x, w, h, top, taken) {
  let y = top;
  for (;;) {
    const box = { left: x, right: x + w, top: y, bottom: y + h };
    const under = taken.filter((r) => hit(box, r));
    if (!under.length) return y;
    y = Math.max(...under.map((r) => r.bottom)) + GAP;
  }
}

export function layoutHud() {
  const W = window.innerWidth, top = document.querySelector('#top').getBoundingClientRect().top;
  const taken = [...document.querySelectorAll('#status, #repbar, #side button')].map((el) => el.getBoundingClientRect()).filter((r) => r.width);
  const status = document.querySelector('#status').getBoundingClientRect();
  // free stretch of the top row, between what sits on the left and the buttons on the right
  const row = taken.filter((r) => r.top < top + 30);
  const from = Math.max(EDGE, ...row.filter((r) => r.left < W / 2).map((r) => r.right + GAP));
  const to = Math.min(W - EDGE, ...row.filter((r) => r.left >= W / 2).map((r) => r.left - GAP));
  for (const el of document.querySelectorAll('#target, #bosstimer, #tracker')) {
    if (el.hidden || !el.textContent.trim()) continue;
    const want = el.id === 'bosstimer' ? 190 : Math.min(300, Math.max(150, W - status.right - GAP - EDGE));
    const spots = [];
    const fit = (x, w, rank) => {
      el.style.width = `${Math.floor(w)}px`;
      const h = el.offsetHeight, y = drop(x, w, h, top, taken);
      spots.push({ x, y, w, h, rank });
    };
    if (to - from >= 170) { const w = Math.min(300, to - from); fit(from + (to - from - w) / 2, w, 0); }
    fit(W - EDGE - want, want, 1);
    fit(EDGE, want, 2);
    // the middle spot only counts while it stays up in the top row
    const usable = spots.filter((s) => s.rank > 0 || s.y < top + 60);
    const best = usable.sort((a, b) => a.y - b.y || a.rank - b.rank)[0];
    el.style.width = `${Math.floor(best.w)}px`;
    el.style.left = `${Math.round(best.x)}px`;
    el.style.top = `${Math.round(best.y)}px`;
    el.classList.toggle('atright', best.rank === 1);
    taken.push({ left: best.x, right: best.x + best.w, top: best.y, bottom: best.y + best.h });
  }
  // Pop-up messages sit centred, as high as they can without covering any of the above.
  const toasts = document.querySelector('#toasts'), w = toasts.offsetWidth;
  toasts.style.top = `${Math.round(drop((W - w) / 2, w, Math.max(34, toasts.offsetHeight), top, taken))}px`;
}

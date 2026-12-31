export const $ = (sel) => document.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
export const btn = (label, act, arg = '', cls = '', disabled = false) =>
  `<button class="${cls}" data-act="${act}" data-arg="${esc(arg)}" ${disabled ? 'disabled' : ''}>${label}</button>`;
export const bar = (ratio, color) => `<div class="bar"><i style="width:${Math.max(0, Math.min(1, ratio)) * 100}%;background:${color}"></i></div>`;
// A small painted interface icon that sits in a line of text.
export const ico = (name) => `<img class="ic" src="img/icons/ui_${name}.webp" alt="">`;

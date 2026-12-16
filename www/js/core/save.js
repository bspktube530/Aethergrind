// IndexedDB with a localStorage mirror. The newest readable copy wins on load.
import { migrate } from './state.js';

const DB = 'aethergrind', STORE = 'save', KEY = 'main';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idb(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };

export async function load() {
  const copies = [];
  let corrupted = false;
  try { const v = await idb('readonly', (s) => s.get(KEY)); if (v) copies.push(v); } catch { /* use the mirror */ }
  const raw = read(DB);
  if (raw) {
    try { copies.push(JSON.parse(raw)); } catch { corrupted = true; write(DB + '.corrupt', raw); }
  }
  const best = copies.filter((c) => c && typeof c === 'object' && c.xp).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0];
  return { state: migrate(best), corrupted: corrupted && !best };
}

export async function save(state) {
  state.savedAt = Date.now();
  const json = JSON.stringify(state);
  const mirrored = write(DB, json); // synchronous, so it survives the app closing immediately
  try { await idb('readwrite', (s) => s.put(JSON.parse(json), KEY)); return true; } catch { return mirrored; }
}

export const exportSave = (state) => btoa(unescape(encodeURIComponent(JSON.stringify(state))));
export function importSave(text) {
  let data;
  try { data = JSON.parse(decodeURIComponent(escape(atob(text.trim())))); } catch { throw new Error('That is not a save code.'); }
  if (!data?.xp || !Array.isArray(data.inventory)) throw new Error('That is not an Aethergrind save.');
  return migrate(data);
}

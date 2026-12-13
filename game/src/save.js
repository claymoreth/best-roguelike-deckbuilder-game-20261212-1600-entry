// Run persistence: the whole run (deck, relics, map, position) in localStorage.
const KEY = 'gilded-requiem-run-v1';
export function saveRun(run) {
  try { localStorage.setItem(KEY, JSON.stringify(run)); } catch { /* storage unavailable */ }
}
export function loadRun() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const run = JSON.parse(raw);
    return run && run.deck && run.map ? run : null;
  } catch { return null; }
}
export function clearRun() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
export function hasSave() { return !!loadRun(); }

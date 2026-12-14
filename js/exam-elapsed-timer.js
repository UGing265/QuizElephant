// Count-up timer helpers. Elapsed is always derived from startedAt, so reloads stay correct.

/** Format milliseconds as mm:ss (minutes may exceed 59). */
export function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/** Calls onTick(elapsedMs) now and every second; returns a stop function. */
export function startElapsedTimer(startedAt, onTick) {
  const tick = () => onTick(Date.now() - startedAt);
  tick();
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}

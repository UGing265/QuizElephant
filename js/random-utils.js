// Uniform random helpers backed by crypto.getRandomValues (pure, no DOM).

/** Uniform integer in [0, n) using rejection sampling (no modulo bias). */
export function randomInt(n) {
  if (!Number.isInteger(n) || n <= 0 || n > 0x100000000) {
    throw new RangeError(`randomInt: invalid bound ${n}`);
  }
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / n) * n;
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % n;
}

/** Fisher-Yates shuffle; returns a new array. `rand(n)` must return int in [0, n). */
export function shuffle(items, rand = randomInt) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

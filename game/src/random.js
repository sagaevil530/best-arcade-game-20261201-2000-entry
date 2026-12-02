// Seeded random numbers (mulberry32) so screenshot staging and wave layouts
// are reproducible from a seed, while live play uses a time-based seed.

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function randomPointOnEdge(rng, width, height, margin) {
  const side = Math.floor(rng() * 4);
  if (side === 0) return { x: range(rng, margin, width - margin), y: -margin };
  if (side === 1) return { x: width + margin, y: range(rng, margin, height - margin) };
  if (side === 2) return { x: range(rng, margin, width - margin), y: height + margin };
  return { x: -margin, y: range(rng, margin, height - margin) };
}

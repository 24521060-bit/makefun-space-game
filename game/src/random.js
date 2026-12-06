// A small seeded random source (mulberry32): the same seed always deals the
// same starfield, so a screenshot staged from a seed is reproducible.

/** Make a function returning a number in [0, 1) from a 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deal `count` stars over the field: x, y, radius and brightness each. */
export function makeStars(random, count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * width,
      y: random() * height,
      r: 0.6 + random() * 1.7,
      twinkle: random() * Math.PI * 2,
      warm: random() < 0.22,
    });
  }
  return stars;
}

/* The seed: one rule beneath shape, size, time and sound.
   Rule: every point may be a center, and every center draws the same circle, just wide enough to reach the centers beside it.
   Everything below follows from that rule and one number it produces, the square root of 3. No page, no canvas: plain numbers any part may read. */
(function (root) {
  const R3 = Math.sqrt(3), TAU = Math.PI * 2;
  // shape: how far the nth step reaches, and how far it turns. Two steps are exactly a third, facing the same way again (after a turn of 60 degrees, which a six-fold shape does not notice)
  const reach = n => R3 ** n, turn = n => n * TAU / 12;
  // the centers within n rings of (0,0), spacing 1. There are 3n(n+1)+1 of them: 1, 7, 19, 37, 61, without end
  const centers = n => { const a = []; for (let q = -n; q <= n; q++) for (let r = Math.max(-n, -q - n); r <= Math.min(n, -q + n); r++) a.push([q, r]); return a; };
  const place = ([q, r]) => [q + r / 2, r * R3 / 2], rings = ([q, r]) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
  // the flat star: two triangles, points at distance 1. Its middle is a hexagon whose corners lie at 1/sqrt(3)
  const star = (size = 1, angle = 0) => [0, 1].map(t => [0, 1, 2].map(k => { const a = angle - TAU / 4 + (t ? TAU / 2 : 0) + k * TAU / 3; return [Math.cos(a) * size, Math.sin(a) * size]; }));
  // the star tetrahedron: two tetrahedra on the corners of a cube. Its middle is an octahedron that holds the whole star again at exactly one third
  const UP = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], DOWN = UP.map(p => p.map(v => -v)), solid = (size = 1) => [UP, DOWN].map(t => t.map(p => p.map(v => v * size))), INNER = 1 / 3;
  // size and time: whole steps for space and time, half steps for type. 17 px is the body text of every family site
  const EASE = 'cubic-bezier(.16,1,.3,1)', size = (n, base = 17) => base * R3 ** (n / 2), space = (n, base = 17) => base * R3 ** n, time = (n, base = .35) => base * R3 ** n;
  // sound: three times the length sounds a third of the pitch. Six steps of three, folded into one octave about the heart, give seven notes that mirror each other
  const NOTES = [3 / 4, 27 / 32, 8 / 9, 1, 9 / 8, 32 / 27, 4 / 3], HEART = 130.81 * 4 / 3, note = level => HEART * NOTES[level];
  // three meanings, as amounts. Each takes a trait k (1 = as built) that the rounds may vary inside GENES, and each keeps one thing that never varies
  const GENES = { give: { now: 1, next: 1.25, low: .6, high: 1.4 }, balance: { now: 1, next: .75, low: 0, high: 1.2 }, align: { now: 1, next: 1.25, low: .6, high: 1.7 } };
  const held = (name, k = GENES[name].now) => Math.min(GENES[name].high, Math.max(GENES[name].low, k));
  // giving (the Cross): the center keeps less so the others have more. What it gives up is exactly what arrives: center + all arms = 1
  const giving = (arms = 4, k) => { const g = .55 * held('give', k); return { center: 1 - g, each: g / arms }; };
  // balance (the Tao): two halves trade light over one slow breath, and always add up to 2
  const BREATH = 4 * time(3), balance = (seconds, k) => { const d = .42 * held('balance', k) * Math.sin(seconds * TAU / BREATH); return [1 + d, 1 - d]; };
  // alignment (the Hexagram): how far out of line things still are, from 1 to 0, and it always arrives. Heard, it is two notes a hair apart sliding into one
  const align = (seconds, k) => (1 - Math.min(1, Math.max(0, seconds / (time(3) * held('align', k))))) ** 4, detune = (seconds, k) => 1 + .012 * align(seconds, k);
  const api = { R3, reach, turn, centers, place, rings, star, solid, INNER, size, space, time, EASE, NOTES, HEART, note, GENES, BREATH, giving, balance, align, detune };
  if (typeof module !== 'undefined') module.exports = api; else root.seed = api;
})(this);

// Random numbers for the rules of a fight: enemy choices, rests, Orders. With a seed set (?debug) every enemy rolls its own
// numbers in the same order each time, so its choices repeat. A fight is close to the same, not exactly: the physics engine
// drifts a little after a restart, and distance decides which attacks an enemy may use. Particles and other looks keep using rnd() in core.js.
// With no seed set this is plain Math.random().
let seed = null,
  vary = 1;
const fight = { s: 0 }, // Orders, spawns and everything that belongs to no one enemy
  walk = { s: 0 }; // sidesteps and wandering: how many are rolled depends on positions, so they have their own
let dice = fight;
// mulberry32: small, fast and even enough for a game
function next(d) {
  d.s = (d.s + 0x6d2b79f5) | 0;
  let t = Math.imul(d.s ^ (d.s >>> 15), 1 | d.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const random = () => (seed === null ? Math.random() : next(dice));
export const randomStep = () => (seed === null ? Math.random() : next(walk));
// rnd(a) is 0 to a. rnd(a, b) is a to b, drawn in toward the middle when variation is under 1
export const rnd = (a = 1, b) =>
  b === undefined ? random() * a : (a + b) / 2 + (random() - 0.5) * (b - a) * vary;
export const pickOne = (a) => a[(random() * a.length) | 0];
// whose dice are rolled from here on: an enemy's own, or the fight's with none given
export function diceOf(e) {
  dice = fight;
  if (e && seed !== null) dice = e.dice ??= { s: (random() * 4294967296) | 0 };
}
export const setSeed = (n) => {
  seed = n === null ? null : n | 0;
  replay();
};
export const setVary = (v) => (vary = v);
// back to the first number of the seed: called when a fight starts
export function replay() {
  dice = fight;
  fight.s = seed ?? 0;
  walk.s = ~fight.s;
}

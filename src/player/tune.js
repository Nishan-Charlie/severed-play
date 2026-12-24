// The hero's movement and combat feel numbers in one place, so they can be tuned live: open the game with ?tune
// for the slider panel (ui/tunePanel.js). The defaults reproduce the game as it played before the panel existed;
// acceleration and stopping of 0 mean instant, as before.
export const TUNE_DEFAULT = Object.freeze({
  speed: 1.05, // walk speed, times the hero's own speed
  accel: 0, // m/s² to speed up while walking (0 = instant)
  decel: 0, // m/s² to slow down and stop (0 = instant)
  turn: 24, // how fast the hero turns to face the aim while walking
  sprint: 1.42, // sprint speed, times walk speed
  sprintSta: 13, // stamina a second while sprinting
  rollSpd: 15.5, // roll speed at the start (it eases to half by the end)
  rollDur: 0.34, // roll length in seconds
  rollInv: 0.33, // roll i-frames in seconds
  rollCost: 21, // roll stamina
  rollOut: 0.12, // earliest roll out of a light or special, in seconds
  parryWin: 0.26, // parry window in seconds
  parryCost: 13, // parry stamina
  buffer: 0.22, // how long a pressed button waits for the current move to end
  hurtDur: 0.2, // flinch after a hit, in seconds
  mercy: 0.5, // i-frames after a hit, in seconds
  hitstop: 0.035, // freeze on landing a swing, in seconds
  shake: 0.12, // camera shake on landing a swing
  gravity: 22, // m/s² pulling every body in the physics world down
  jump: 7.6, // m/s upward at the start of a jump
  leap: 1.25, // speed along the run while jumping, times run speed
});
export const TUNE = { ...TUNE_DEFAULT };
// slider ranges and steps for the panel: [min, max, step]
export const TUNE_RANGE = {
  speed: [0.6, 1.6, 0.01],
  accel: [0, 200, 1],
  decel: [0, 200, 1],
  turn: [4, 60, 1],
  sprint: [1, 2, 0.01],
  sprintSta: [0, 40, 1],
  rollSpd: [8, 26, 0.1],
  rollDur: [0.18, 0.6, 0.01],
  rollInv: [0.1, 0.6, 0.01],
  rollCost: [0, 50, 1],
  rollOut: [0, 0.4, 0.01],
  parryWin: [0.08, 0.5, 0.01],
  parryCost: [0, 40, 1],
  buffer: [0.05, 0.5, 0.01],
  hurtDur: [0, 0.6, 0.01],
  mercy: [0, 1.5, 0.01],
  hitstop: [0, 0.15, 0.005],
  shake: [0, 0.6, 0.01],
  gravity: [5, 60, 0.5],
  jump: [3, 16, 0.1],
  leap: [0.5, 2.5, 0.05],
};
// walk velocity eased toward the stick: accel when speeding up or turning, decel when slowing; 0 snaps as before
export function ease(o, tx, tz, dt) {
  const cx = o.mvx || 0,
    cz = o.mvz || 0,
    dx = tx - cx,
    dz = tz - cz,
    d = Math.hypot(dx, dz),
    rate = tx * tx + tz * tz >= cx * cx + cz * cz - 1e-6 ? TUNE.accel : TUNE.decel;
  if (rate <= 0 || d <= rate * dt) return [tx, tz];
  const k = (rate * dt) / d;
  return [cx + dx * k, cz + dz * k];
}

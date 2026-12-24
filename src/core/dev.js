// The switches the ?debug tools turn on (debug/debug.js). Everything is off in the normal game, so a hook costs one check.
export const dev = {
  god: false, // hits land, flash and shake, but take no health
  shape: null, // (shape, x, z, yaw, side) is called for every swing as it lands, so it can be drawn
  frame: null, // (seconds, tick, render) runs the frame instead of main.js: pause, step, slow motion, fixed steps
  tools: null, // what tests reach through severed.debug
};

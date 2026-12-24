// Automatic picture quality: small steps down until the game holds 60 frames a second. No step builds a shader.
// [sharpness (pixels per screen pixel, at most), smooth-edge samples, glow, frames between shadow updates]
export const LEVELS = [
  [1.6, 4, true, 1],
  [1.25, 4, true, 1],
  [1, 4, true, 2],
  [1, 2, true, 2],
  [0.85, 2, true, 2],
  [0.7, 0, false, 2],
];
// chips that share the processor's memory start lower: their weak point is the number of pixels
export const integrated = (gpu) =>
  /Intel(?!.*Arc)|Radeon\(TM\) (Vega|Graphics)|Mali|Adreno/i.test(gpu || '');
export const startLevel = (gpu) => (integrated(gpu) ? 2 : 0);

const WINDOW = 90, // frames looked at together: the middle one counts, so a single hitch changes nothing
  SLOW = 19.5, // ms: just over a 60 Hz frame
  REST = 1200; // frames to wait after finding that lower quality does not help
export function makeWatch(get, set) {
  let ms = [],
    skip = 60,
    last = null, // [level, middle frame time] before the latest step down
    from = 0,
    useless = 0;
  return (t) => {
    if (skip > 0) return void skip--;
    ms.push(t);
    if (ms.length < WINDOW) return;
    const mid = ms.sort((a, b) => a - b)[WINDOW >> 1];
    ms = [];
    if (last && mid > last * 0.95) {
      // the picture was not what held it up (a frame cap, or a busy processor): after two tries, put it back
      if (++useless >= 2) {
        set(from);
        last = null;
        useless = 0;
        skip = REST;
        return;
      }
    } else useless = 0;
    if (mid <= SLOW || get() >= LEVELS.length - 1) return void (last = null);
    if (!useless) from = get();
    last = mid;
    set(get() + 1);
    skip = 20; // the first frames after a change pay for the new buffers
  };
}

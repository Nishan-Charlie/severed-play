// How the hero moves on an open stage (GAME_DESIGN.md section 4). ?stage&tune turns every number into a slider.
import { panel, tuning } from '../ui/tunePanel.js';
export const WALK_DEFAULT = Object.freeze({
  accel: 60, // m/s² to speed up (full speed in about 0.12 s)
  decel: 60, // m/s² to stop
  up: 0.35, // how much a slope of 1 slows a climb
  down: 0.25, // how much a slope of 1 speeds a descent
  late: 0.1, // seconds after leaving an edge when a jump still counts
  early: 0.15, // seconds before landing when a press still counts
  leap: 1.1, // speed kept into a jump, times the speed on the ground
  air: 16, // m/s² of steering in the air
  slideFrom: 0.2, // the slope a sprint has to run down to become a slide
  slidePull: 0.9, // how strongly a slope speeds a slide up, times gravity
  slideDrag: 2, // m/s² always slowing a slide
  slideFlat: 7, // m/s² slowing it on level ground
  slideMax: 1.8, // the fastest slide, times walking speed
  slideTurn: 1.5, // radians a second of steering
  drop: 0.35, // an edge higher than this is a fall, not a step
});
export const WALK = { ...WALK_DEFAULT };
if (tuning && /[?&]stage\b/.test(location.search))
  panel({
    title: 'Open stage movement',
    id: 'walktune',
    store: 'severed-walk',
    values: WALK,
    defaults: WALK_DEFAULT,
    ranges: {
      accel: [5, 200, 1],
      decel: [5, 200, 1],
      up: [0, 1, 0.05],
      down: [0, 1, 0.05],
      late: [0, 0.3, 0.01],
      early: [0, 0.4, 0.01],
      leap: [0.8, 1.6, 0.05],
      air: [0, 60, 1],
      slideFrom: [0.05, 0.6, 0.01],
      slidePull: [0.2, 2, 0.05],
      slideDrag: [0, 10, 0.5],
      slideFlat: [0, 30, 0.5],
      slideMax: [1.2, 3, 0.05],
      slideTurn: [0.2, 6, 0.1],
      drop: [0.15, 1, 0.05],
    },
    side: 'right',
  });

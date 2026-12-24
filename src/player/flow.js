// The new design's fighting rhythm, in the test modes (?duel, ?arena, ?stage) only: attacks never run out, so they can go on and on.
// There is no stamina. Attacks, jumps, sprints and parries are free, a missed parry leaves you open, and rolls come back one by one.
// Holding attack chains the cuts without a gap, each cut closes in on the enemy it is aimed at, and a parry or a roll breaks
// into any attack. The normal game keeps its stamina. ?tune makes the numbers sliders.
import { G, P, L } from '../core/state.js';
import { angd, clamp, dist, yawTo } from '../core/core.js';
import { tuning, panel } from '../ui/tunePanel.js';

export const FLOW_DEFAULT = Object.freeze({
  rolls: 2, // how many can be used in a row
  rollBack: 1, // seconds for one to return
  out: 0.12, // seconds into any attack before a parry or a roll can break into it
  miss: 0.5, // seconds a parry that meets nothing leaves you open, from the press
  rollCut: 0.22, // seconds into a roll before an attack can come out of it
  third: 0.3, // seconds into the third cut before the first can follow
  reach: 5, // metres from which a cut closes in on an enemy
  turn: 0.7, // radians off the aim at which it still finds one
  gap: 1.5, // metres it leaves between them
  close: 26, // the fastest it closes in, m/s
});
export const FLOW = { ...FLOW_DEFAULT };
if (tuning && /[?&](duel|arena|stage)\b/.test(location.search))
  panel({
    title: 'Attack flow',
    id: 'tuneflow',
    store: 'severed-tune-flow',
    values: FLOW,
    defaults: FLOW_DEFAULT,
    ranges: {
      rolls: [1, 5, 1],
      rollBack: [0.2, 3, 0.05],
      out: [0, 0.4, 0.01],
      miss: [0.26, 1.2, 0.01],
      rollCut: [0.05, 0.34, 0.01],
      third: [0.1, 0.6, 0.01],
      reach: [0, 10, 0.5],
      turn: [0, 1.5, 0.05],
      gap: [0.5, 3, 0.1],
      close: [0, 40, 1],
    },
    at: 306, // beside the feel panel
  });

export const flowing = () => !!G.duel;
const CUTS = ['light', 'heavy', 'special', 'throw'];
export function refill() {
  P.rolls = FLOW.rolls;
}
export function tickFlow(dt) {
  if (!flowing()) return;
  if (P.sta < P.staM - 20) P.rolls = Math.max(0, (P.rolls ?? 0) - 1); // a scream or frost that drains breath takes a roll
  P.sta = P.staM; // everything that still asks for stamina finds it full
  P.rolls = Math.min(
    FLOW.rolls,
    (P.rolls ?? 0) + (dt / FLOW.rollBack) * (P.ail.frost > 0 ? 0.4 : 1),
  );
}
/** a perfect roll gives one back */
export const giveRoll = () => (P.rolls = Math.min(FLOW.rolls, (P.rolls || 0) + 1));
/** takes a roll, or says there is none */
export function takeRoll() {
  if (P.rolls < 1) return false;
  P.rolls--;
  return true;
}
/** may `a` break into what he is doing? */
export const breaks = (a) =>
  flowing() &&
  (((a === 'roll' || a === 'parry') && CUTS.includes(P.st) && P.t > FLOW.out && !P.hold) ||
    (a === 'light' && P.st === 'roll' && P.t > FLOW.rollCut));
/** attack is held: is it time for the next cut? */
export const chains = () =>
  P.st === 'idle' ||
  (flowing() && P.st === 'light' && !!P.act?.cancel && P.t > P.act.cancel) ||
  (flowing() && P.st === 'roll' && P.t > FLOW.rollCut);

let step = null; // m/s of the current cut's closing step
/** a cut begins: turn to the enemy it is aimed at and work out how far to step */
export function closeIn() {
  step = null; // nobody there: the cut keeps its own step
  if (!flowing() || P.st !== 'light') return;
  let best = null,
    score = 1e9;
  for (const e of L.enemies) {
    if (e.dead || e.st === 'spawn') continue;
    const d = dist(e.pos, P.pos) - (e.r || 0.4),
      off = Math.abs(angd(P.yaw, yawTo(P.pos, e.pos)));
    if (d > FLOW.reach || off > FLOW.turn || Math.abs(e.pos.y - P.pos.y) > 1.5) continue;
    const s = d + off * 4;
    if (s < score) ((score = s), (best = e));
  }
  if (!best) return;
  P.yaw = yawTo(P.pos, best.pos);
  step = clamp((dist(best.pos, P.pos) - (best.r || 0.4) - FLOW.gap) / 0.12, 0, FLOW.close);
}
/** the step forward a cut takes: its own, or as far as the enemy when that is known */
export const lunge = (l) =>
  step !== null && P.st === 'light' ? (P.t < 0.12 ? step : Math.min(l, 1)) : l;

// Shared game state and a tiny event hook system. Every other module reads from here.
import { V, calm } from './core.js';
// Most effects are asked for at a height above flat ground. On an open stage, where all land lies above 20 m, a low height means
// 'above the ground here', so it is lifted onto it
export const lift = (x, y, z) => (G.stage && y < G.stage.sea ? y + G.stage.ground(x, z) : y);
export const G = {
  mode: 'title',
  round: 0,
  t: 0,
  slow: 1,
  slowT: 0,
  stop: 0,
  trauma: 0,
  kills: 0,
  time: 0,
  rerolls: 2,
  clear: 0,
  hurtFx: 0,
  gap: 0,
  hunt: 0,
  tokens: 1,
  boss: false,
  hero: 'ren',
};
export const S = { U: {} }; // owned upgrades: id -> stacks
export const L = { enemies: [], haz: [], souls: [], timers: [] }; // live objects
export const P = {
  pos: V(0, 0, 4),
  yaw: 0,
  st: 'idle',
  t: 0,
  hp: 100,
  max: 100,
  sta: 100,
  staD: 0,
  flask: 3,
  inv: 0,
  buf: null,
  bufT: 0,
  kn: V(),
  parry: 0,
  perfect: false,
  dir: V(),
  act: null,
  did: 0,
  combo: 0,
  comboT: 0,
  vx: 0,
  vz: 0,
  hits: new Set(),
  stats: {},
  points: 0,
  staM: 100,
  bu: {},
  buT: 0,
  ail: {},
  res: {},
  found: null,
  using: false,
};
export const keys = {},
  mouse = { x: 0, y: 0, down: false },
  aim = V();
export const stat = (k) => P.stats?.[k] ?? 10; // vig end str dex arc, 10 is average
export const has = (k) => S.U[k] || 0;
export const maxThrows = () => 3 + has('pouch');
export const dealt = (n) => {
  const h = G.hitlog || (G.hitlog = []);
  h.push(G.t, n);
  if (n > (G.bestHit || 0)) G.bestHit = n;
}; // damage you deal, for the damage-per-second readout
// XP: what kills leave behind. It fills the bar (progression/progress.js)
export const gainAura = (n) => {
  n = Math.round(n);
  P.aura = (P.aura || 0) + n;
  G.aura = (G.aura || 0) + n;
  return n;
};
export const later = (t, f) => L.timers.push({ t, f });
export const shake = (v) => {
    G.rumble?.(v);
    if (!calm) G.trauma = Math.min(1, G.trauma + v);
  },
  hitstop = (t) => (G.stop = Math.max(G.stop, t)),
  slowmo = (s, t) => {
    G.slow = s;
    G.slowT = t;
  };
// Upgrades can define hooks: { on: { kill(e, stacks){} } }. emit('kill', e) runs the owned ones.
const hooks = {};
export const register = (id, on) => {
  for (const k in on) (hooks[k] || (hooks[k] = [])).push([id, on[k]]);
};
export function emit(k, ...a) {
  for (const [id, f] of hooks[k] || []) if (has(id)) f(...a, has(id));
}

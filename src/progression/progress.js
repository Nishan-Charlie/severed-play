// What the player has done across runs, saved in this browser. Heroes declare what unlocks them.
import { G, P } from '../core/state.js';
import { bus } from '../core/events.js';
const KEY = 'severed.save',
  blank = {
    best: {},
    top: null, // the highest score: { score, hero, wave }
    kills: 0,
    bosses: {},
    broken: 0,
    runs: 0,
    chambers: 0,
    perfects: 0,
    seen: [],
    met: {},
    foes: {},
    aura: 0, // XP in the bar
    lvl: 1,
    pts: 0, // levels not yet spent on a stat
    heroStats: {},
    mats: {},
    wlv: {},
    seenWeapons: {},
    seenItems: [],
  };
let s = { ...blank };
try {
  s = { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  const old = JSON.parse(localStorage.getItem('severed.best') || 'null');
  if (old && !Object.keys(s.best).length) s.best = old;
  // chests once had four tiers (0-3), now five: the best tier found of each weapon moves to its new name
  if (s.tiers !== 5)
    for (const i in s.seenWeapons) s.seenWeapons[i] = [0, 1, 2, 4][s.seenWeapons[i]] ?? 0;
  s.tiers = 5;
  // XP used to be one total to spend. Bars and levels begin again from nothing; the old save is kept beside the new one
  if (s.levels !== 1) {
    const was = localStorage.getItem(KEY);
    Object.assign(s, { aura: 0, lvl: 1, pts: 0, heroStats: {}, levels: 1 });
    if (!/[?&](duel|arena|stage)\b/.test(location.search)) {
      if (was) localStorage.setItem(KEY + '.before-levels', was);
      localStorage.setItem(KEY, JSON.stringify(s));
    }
  }
} catch {}
export const save = s;
let heroes = [],
  told = () => {};
export function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}
export const amount = (h) => (h.unlock ? Math.min(h.unlock.goal, h.unlock.value(s)) : 0),
  unlocked = (h) => !h.unlock || amount(h) >= h.unlock.goal;
export function begin(list, f) {
  heroes = list;
  told = f;
  for (const h of list) if (h.unlock && unlocked(h) && !s.seen.includes(h.id)) s.seen.push(h.id);
}
// Call after anything that could unlock a hero
export function note(f) {
  if (G.duel) return; // the test chamber never touches the saved game
  f(s);
  store();
  for (const h of heroes)
    if (h.unlock && unlocked(h) && !s.seen.includes(h.id)) {
      s.seen.push(h.id);
      store();
      told(h);
    }
}
export function meet(type) {
  const first = !s.met?.[type];
  note((d) => {
    d.met = d.met || {};
    d.met[type] = (d.met[type] || 0) + 1;
  });
  return first;
}
export const reached = () =>
  note((s) => {
    s.best[G.hero] = Math.max(s.best[G.hero] || 0, G.round);
    const score = Math.round(G.score || 0);
    if (score > (s.top?.score || 0)) s.top = { score, hero: G.hero, wave: G.round };
  });
/* XP fills a bar, saved as it is earned. A full bar becomes a level, what is left over starts the next one, and each level is
   a point for the Mirror in the hub. Nothing is banked or lost on death. P.aura is the XP in the bar: folk who take XP as
   payment take it from there and never from a level. */
export const xpNeed = (lvl) => Math.round((400 * 1.17 ** (lvl - 1)) / 5) * 5; // from this level to the next
// where a total of XP stands: the level, what is in its bar and how long that bar is
export function levelAt(total) {
  let lvl = 1,
    xp = total;
  while (xp >= xpNeed(lvl)) xp -= xpNeed(lvl++);
  return { lvl, xp, need: xpNeed(lvl) };
}
export function xpTotal() {
  if (G.duel) return G.duel.xp;
  let n = s.aura;
  for (let i = 1; i < s.lvl; i++) n += xpNeed(i);
  return n;
}
Object.defineProperty(P, 'aura', {
  configurable: true,
  enumerable: true,
  get: () => (G.duel ? G.duel.xp : s.aura || 0),
  set(v) {
    note((d) => {
      d.aura = Math.max(0, Math.round(v || 0));
      while (d.aura >= xpNeed(d.lvl)) {
        d.aura -= xpNeed(d.lvl++);
        d.pts++;
      }
    });
  },
});
// which weapons and keepsakes have been found (save.seenWeapons[id] = best tier; save.seenItems = ids)
export const seeWeapon = (w) => {
  if (!w?.id || (s.seenWeapons || (s.seenWeapons = {}))[w.id] >= (w.tier || 0)) return;
  note((d) => {
    d.seenWeapons[w.id] = w.tier || 0;
  });
};
export const seeItems = (ids) => {
  const o = s.seenItems || (s.seenItems = []),
    n = ids.filter((i) => !o.includes(i));
  if (n.length)
    note((d) => {
      d.seenItems.push(...n);
    });
};
// upgrade materials found while exploring: save.mats = {scrap, shard, ore}
export const addMat = (k, n = 1) =>
  note((d) => {
    const m = d.mats || (d.mats = {});
    m[k] = (m[k] || 0) + n;
  });
// healing flask: 1 charge at the start, +1 per Refill Shard (save.flaskShards, max 4, so 5 charges); potency save.flaskLv (0-5) heals 35% of max HP +6% a level. Tests under window.__manual keep 3 flasks of 45 HP.
export const FLASK_MAX = 5,
  FLASK_COST = [2, 4, 6, 8, 10],
  flaskMax = () => (window.__manual ? 3 : Math.min(FLASK_MAX, 1 + (s.flaskShards || 0))),
  flaskLv = () => Math.min(5, s.flaskLv || 0),
  flaskPct = (lv = flaskLv()) => 0.35 + 0.06 * lv;
export const flaskHeal = () => (window.__manual ? 45 : P.max * flaskPct()) * (P.mheal || 1);
// a Refill Shard: pass the source key to make it once-only ('rex','idol','mo'), or none for repeatable finds. Returns false at the cap
export function addShard(once) {
  if ((s.flaskShards || 0) >= FLASK_MAX - 1 || (once && s.shardSrc?.includes(once))) return false;
  note((d) => {
    d.flaskShards = (d.flaskShards || 0) + 1;
    if (once) (d.shardSrc || (d.shardSrc = [])).push(once);
  });
  if (P.fm != null && G.mode !== 'hub' && !window.__manual) {
    P.flask++;
    P.fm++;
  }
  import('../ui/ui.js').then((u) => u.shardToast(flaskMax())).catch(() => {});
  return true;
}
export const buyFlask = () => {
  const lv = flaskLv(),
    c = FLASK_COST[lv];
  if (lv >= 5 || (s.mats?.shard || 0) < c) return false;
  note((d) => {
    d.mats.shard -= c;
    d.flaskLv = lv + 1;
  });
  return true;
};
bus.on('boss-down', (e) => {
  if (e?.type === 'rex') addShard('rex');
  else if (e?.type === 'idol') addShard('idol');
}); // first-ever kills only: addShard is once-per-source

/* The good streamers' side of the game: Likes (a gift), bonds (hearts), keepsakes at five hearts, Commissions (a quest list, at most 3 at once) and Archived Posts (lore).
   Everything is saved in progress.js: save.q = {act, done, posts, likes, sev, weak, dBoss, dRound}, save.npc[id] = {h hearts, seen [line ids], keep}.
   Events come from achievements.js: ach.note is wrapped here, so kills, parries, hits, waves, chests and deaths arrive without touching combat.js.
   Severs and weak spots arrive on the event bus (src/events.js), with the floating text in #nums as a fallback; flasks from P.flask dropping. */
import { $, pickOne } from '../core/core.js';
import { G, P, has } from '../core/state.js';
import * as PR from '../progression/progress.js';
import { screen, toast, num } from '../ui/ui.js';
import { sfx } from '../effects/fx.js';
import { ach } from '../progression/achievements.js';
import { byId, take } from '../player/upgrades.js';
import { label } from '../ui/gamepad.js';
import { NPC_COLOR } from './portraits.js';
import { LINES, POSTS, TEXT } from './story.js';
const s = PR.save,
  Z = () => {
    const o = s.q || (s.q = {});
    o.act ||= {};
    o.done ||= {};
    o.posts ||= [];
    o.likes ||= 0;
    o.sev ||= 0;
    o.weak ||= 0;
    return o;
  },
  nr = (id) => {
    const o = s.npc || (s.npc = {});
    return o[id] || (o[id] = { n: 0, used: [] });
  },
  save = (f) => PR.note(() => f());
const esc = (t) =>
  String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
export const DEFS = [
  {
    id: 'speed',
    by: 'patty',
    n: 'Under Forty',
    d: 'Clear a wave in under 40 seconds.',
    goal: 1,
    rw: { rc: 40, like: 1 },
    say: 'Time attack! One wave, forty seconds. Splits are on. Go go go.',
  },
  {
    id: 'sever10',
    by: 'patty',
    n: 'Cut Loose',
    d: 'Sever 10 enemies.',
    goal: 10,
    rw: { rc: 50 },
    say: 'Ten Severs. Clean ones. I want ten red splits and a tiny noise each.',
  },
  {
    id: 'dry',
    by: 'mo',
    n: 'Dry Run',
    d: 'Reach wave 8 without drinking a flask after wave 3.',
    goal: 8,
    run: 1,
    rw: { rc: 45, shard: 1 },
    say: "Could you try not drinking flasks after wave three? I'll make the tea. It's a trade. A gentle one.",
  },
  {
    id: 'clean3',
    by: 'mo',
    n: 'Gentle Hands',
    d: 'Clear 3 waves in a row without being hit.',
    goal: 3,
    run: 1,
    rw: { rc: 35 },
    say: 'Three calm waves, back to back, not a scratch. Like a slow walk with a very sharp umbrella.',
  },
  {
    id: 'parry15',
    by: 'gran',
    n: 'Denied, Dearie',
    d: 'Parry 15 attacks.',
    goal: 15,
    rw: { rc: 40, post: 1 },
    say: "Fifteen parries, dear. Show them manners. I'll bring you a story for your trouble.",
  },
  {
    id: 'bossclean',
    by: 'gran',
    n: 'Mind Your Manners',
    d: 'Beat a boss while being hit 5 times or fewer.',
    goal: 1,
    rw: { rc: 80, like: 1 },
    say: "Beat a boss and don't get hit more than five times. Five. That's one hand, dear. Count them.",
  },
  {
    id: 'five',
    by: 'dex',
    n: 'Tool Library',
    d: 'Get kills with 5 different weapons.',
    goal: 5,
    rw: { rc: 60, like: 1 },
    say: 'I need test data. Kill things with five different weapons. Log everything. Or just remember it.',
  },
  {
    id: 'weak20',
    by: 'dex',
    n: 'Exploit Hunter',
    d: 'Hit 20 weaknesses.',
    goal: 20,
    rw: { rc: 50, post: 1 },
    say: "Find twenty weak spots. Bug report: 'enemy dies faster if you hit it here.' Please attach screenshots. Or just hit it.",
  },
];
const R = { t0: 0, hurts: 0, hit: false, streak: 0, late: 0, like: 0, pf: null, sp: new Set() };
const act = () => Z().act,
  done = () => Z().done,
  get = (id) => (act()[id] ? DEFS.find((d) => d.id === id) : null);
export const active = () => DEFS.filter((d) => act()[d.id]),
  full = () => active().length >= 3,
  avail = (by) => DEFS.find((d) => d.by === by && !act()[d.id] && !done()[d.id]),
  hearts = (id) => nr(id).h || 0,
  likes = () => Z().likes,
  postsLeft = () => POSTS.length - Z().posts.length;
const rwText = (r) =>
  [
    r.rc && `${r.rc} Receipts`,
    r.like && 'a Like',
    r.shard && 'a Refill Shard',
    r.post && 'an Archived Post',
  ]
    .filter(Boolean)
    .join(', ');
/* ── Commissions ── */
export function accept(d) {
  if (full() || act()[d.id]) return [TEXT[d.by]?.ask?.[0] || 'Not now.'];
  save(() => {
    act()[d.id] = { p: 0, set: [], m: 0 };
  });
  if (d.run) act()[d.id].p = 0;
  sfx.pick();
  toast('Commission accepted', `${d.n}: ${d.d}`);
  if (d.id === 'five') R.sp = new Set();
  return [pickOne(TEXT[d.by].ask), d.say];
}
function put(d, p) {
  const a = act()[d.id];
  if (!a || p === a.p) return;
  const up = p > a.p;
  a.p = Math.min(d.goal, p);
  PR.store();
  if (a.p >= d.goal) return finish(d);
  if (up && !a.m && a.p * 2 >= d.goal) {
    a.m = 1;
    PR.store();
    toast('Commission halfway', `${d.n}: ${a.p} / ${d.goal}`);
    sfx.pick();
  } else if (up && d.goal <= 3) toast('Commission progress', `${d.n}: ${a.p} / ${d.goal}`);
}
const bump = (id) => {
  const d = get(id);
  if (d) put(d, act()[id].p + 1);
};
function finish(d) {
  const r = d.rw;
  save(() => {
    delete act()[d.id];
    done()[d.id] = Date.now();
    if (r.rc) {
      s.receipts = (s.receipts || 0) + r.rc;
      s.rcTotal = (s.rcTotal || 0) + r.rc;
    }
    if (r.like) Z().likes++;
  });
  if (r.shard) PR.addShard('mo');
  const p = r.post ? grantPost(true) : null;
  sfx.pick();
  sfx.win?.();
  try {
    G.rumble?.(0.25);
  } catch {}
  toast('Commission complete!', `${d.n}. ${rwText(r)}${p ? ` (${p.t})` : ''}`);
  try {
    num(P.pos.x, 3.1, P.pos.z, 'Commission done', '#8ff0dc', 28);
  } catch {}
}
/* ── Likes and Archived Posts ── */
export function dropLike(force) {
  if (!force && (!R.like || Math.random() > 0.35)) return;
  R.like = 0;
  save(() => {
    Z().likes++;
  });
  sfx.pick();
  toast('You found a Like', 'Give it to a good streamer to deepen your bond');
  try {
    num(P.pos.x, 3, P.pos.z, '+1 Like', '#ff8aa8', 30);
  } catch {}
}
export function grantPost(quiet) {
  const p = POSTS.find((x) => !Z().posts.includes(x.id));
  if (!p) return null;
  save(() => {
    Z().posts.push(p.id);
  });
  if (!quiet) {
    sfx.pick();
    toast('Archived Post found', `"${p.t}" is in your Commissions screen`);
  }
  return p;
}
const HINT = [
  "Sit, dear. The Kingdom of Clout wasn't wicked. It was hungry. That's worse.",
  'Everything in the old city was built to be looked at. Nobody built anything to be looked after.',
  'I streamed there when it opened. We were happy. Then the numbers started to love us instead.',
  'The Golden Idol was somebody once. A good somebody. The masks came after.',
  "Reactor Rex wasn't always a copycat. He started as a boy who liked other people's joy.",
];
export function story() {
  const p = grantPost(true);
  if (!p)
    return [
      "That's every old post I kept, dear. You've heard the lot. The rest is for the Idol to say.",
    ];
  toast('Archived Post received', `"${p.t}"`);
  sfx.pick();
  return [pickOne(HINT), `Here. I saved this one. "${p.t}", from ${p.by}.`];
}
/* ── Hades-style line picker ── */
export const ctx = (id) => ({
  n: nr(id).n,
  h: hearts(id),
  hp: P.max ? P.hp / P.max : 1,
  wep: P.using && P.found ? P.found.id : null,
  runs: s.runs || 0,
  dBoss: !!Z().dBoss,
  dRound: Z().dRound || 0,
  sev: Z().sev,
  idol: !!s.story?.idolDown,
  round: G.round || 0,
  likes: likes(),
});
export function pick(id) {
  const L = LINES[id];
  if (!L) return null;
  const c = ctx(id),
    seen = nr(id).seen || [];
  let ok = [];
  try {
    ok = L.filter((l) => !seen.includes(l.id) && (!l.w || l.w(c)));
  } catch (e) {
    console.warn('lines', e);
  }
  if (!ok.length) return null;
  const top = Math.max(...ok.map((l) => l.p)),
    l = pickOne(ok.filter((x) => x.p === top));
  save(() => {
    (nr(id).seen || (nr(id).seen = [])).push(l.id);
  });
  return l.t;
}
/* ── bonds, gifts, keepsakes ── */
const th = document.createElement('div');
th.id = 'thearts';
th.hidden = true;
$('tbox').append(th);
const HEART =
  '<path d="M12 21s-7.5-4.6-9.3-9.4C1.4 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.8 1.3-1.7 2.9-2.8 4.9-2.8 3.5 0 5.7 3.5 4.4 7.1C19.5 16.4 12 21 12 21z"/>';
export function showHearts(id, pop) {
  const ok = id && TEXT[id];
  th.hidden = !ok;
  if (!ok) return;
  const h = hearts(id);
  th.innerHTML =
    [0, 1, 2, 3, 4]
      .map(
        (i) =>
          `<svg viewBox="0 0 24 24" class="${i < h ? 'on' : ''}${pop && i === h - 1 ? ' pop' : ''}" aria-label="heart">${HEART}</svg>`,
      )
      .join('') + `<small>${likes()} Like${likes() === 1 ? '' : 's'}</small>`;
  th.title = `Bond: ${h} of 5 hearts`;
}
export function keep(id, re) {
  const u = byId(TEXT[id]?.keep?.id);
  if (!u) return;
  if (has(u.id)) {
    if (re) u.apply?.();
    return;
  }
  take(u);
  try {
    toast('Keepsake from ' + TEXT[id].name, `${u.name}: ${u.text}`);
  } catch {}
}
export function gift(id) {
  const h = hearts(id),
    T = TEXT[id];
  if (!T || likes() < 1 || h >= 5) return ['(You have no Like to give.)'];
  save(() => {
    Z().likes--;
    nr(id).h = h + 1;
    if (h + 1 >= 5) nr(id).keep = 1;
  });
  const ls = [...T.gift[h]];
  sfx.pick();
  sfx.heal?.();
  try {
    num(P.pos.x, 3, P.pos.z, `♥ ${h + 1} / 5`, '#ff8aa8', 32);
  } catch {}
  if (h + 1 >= 5) {
    keep(id);
    ls.push(`(${T.name} gave you ${T.keep.name}. It stays with you from now on.)`);
  }
  showHearts(id, 1);
  toast(
    `${T.name}: bond ${h + 1} / 5`,
    h + 1 >= 5 ? `Keepsake: ${T.keep.name}` : 'A Like was given',
  );
  return ls;
}
/* ── events from the rest of the game ── */
export function ev(k, d) {
  if (G.duel) return; // the test modes never count towards a commission
  switch (k) {
    case 'parry':
      bump('parry15');
      break;
    case 'sever':
      save(() => {
        Z().sev++;
      });
      bump('sever10');
      break;
    case 'weak':
      save(() => {
        Z().weak++;
      });
      bump('weak20');
      break;
    case 'hurt':
      R.hurts++;
      R.hit = true;
      break;
    case 'drink':
      if (G.round > 3) {
        R.late = 1;
        const x = get('dry');
        if (x) put(x, 0);
      }
      break;
    case 'kill': {
      const w = P.using && P.found ? P.found.id : 'hero',
        x = get('five');
      if (x) {
        const a = act()[x.id];
        a.set ||= [];
        if (!a.set.includes(w)) {
          a.set.push(w);
          put(x, a.set.length);
        }
      }
      if (d?.boss) {
        if (R.hurts <= 5) bump('bossclean');
        if (R.like) dropLike(true);
        if (Math.random() < 0.3) grantPost();
      } else if (d?.elite) dropLike();
      break;
    }
    case 'chest':
      dropLike();
      if (Math.random() < 0.06) grantPost();
      break;
    case 'wave': {
      const tm = G.t - R.t0,
        x = get('speed');
      if (x && tm < 40) bump('speed');
      R.streak = R.hit ? 0 : R.streak + 1;
      R.hit = false;
      const c = get('clean3');
      if (c) put(c, Math.min(3, R.streak));
      const y = get('dry');
      if (y && !R.late) put(y, Math.min(y.goal, G.round));
      break;
    }
    case 'end':
      if (d?.kind === 'death')
        save(() => {
          Z().dBoss = !!G.boss;
          Z().dRound = d.round || G.round;
        });
      break;
  }
}
{
  const o = ach.note;
  ach.note = (k, d) => {
    o(k, d);
    try {
      ev(k, d);
    } catch (e) {
      console.warn('quests', e);
    }
  };
}
// severs and weak spots come from the event bus (src/events.js); if it cannot load, fall back to reading the floating text in #nums
import('../core/events.js').then(
  ({ bus }) => {
    bus.on('sever', () => ev('sever'));
    bus.on('weak', () => ev('weak'));
  },
  () => {
    try {
      new MutationObserver((ms) => {
        for (const m of ms)
          for (const n of m.addedNodes) {
            const t = n.textContent;
            if (t === 'SEVERED!') ev('sever');
            else if (t === 'WEAK!') ev('weak');
          }
      }).observe($('nums'), { childList: true, subtree: true });
    } catch (e) {
      console.warn('quests observer', e);
    }
  },
);
export function onWave() {
  R.t0 = G.t;
  R.hurts = 0;
  R.hit = false;
}
function newRun() {
  G.qRun = s.runs;
  Object.assign(R, {
    hurts: 0,
    hit: false,
    streak: 0,
    late: 0,
    pf: null,
    like: Math.random() < 0.55 ? 1 : 0,
    sp: new Set(),
  });
  for (const d of DEFS)
    if (d.run && act()[d.id]) {
      act()[d.id].p = 0;
      act()[d.id].m = 0;
    }
  PR.store();
  for (const id in TEXT) if (nr(id).keep) keep(id, true);
}
export function step() {
  if (G.mode !== 'play') return;
  if (G.qRun !== s.runs) newRun();
  if (R.pf != null && P.flask < R.pf) ev('drink');
  R.pf = P.flask;
}
/* ── the Commissions screen ── */
let tab = 0,
  from = 'pause';
const root = $('quests');
const bar = (p, g) =>
  `<div class="qbar"><i style="width:${Math.round((p / g) * 100)}%"></i><b>${p} / ${g}</b></div>`;
function card(d, st) {
  const c = NPC_COLOR[d.by] || '#d8a640',
    T = TEXT[d.by],
    p = st === 'done' ? d.goal : act()[d.id]?.p || 0;
  return `<article class="kc qc ${st}" style="--c:${c}"><span class="kb"><b>${{ mo: 'M', patty: 'P', gran: 'G', dex: 'D' }[d.by]}</b></span><div><h4>${esc(d.n)}${st === 'done' ? ' <em>Done</em>' : ''}</h4><small>${esc(T.name)}. Reward: ${esc(rwText(d.rw))}</small><p>${esc(d.d)}</p>${bar(p, d.goal)}</div></article>`;
}
function draw() {
  const a = active(),
    dn = DEFS.filter((d) => done()[d.id]),
    ps = Z().posts;
  $('qsub').textContent =
    `${a.length} of 3 active. ${dn.length} of ${DEFS.length} complete. ${ps.length} of ${POSTS.length} Archived Posts. ${likes()} Like${likes() === 1 ? '' : 's'} held.`;
  $('qtab0').classList.toggle('on', !tab);
  $('qtab1').classList.toggle('on', !!tab);
  $('qtab0').setAttribute('aria-pressed', !tab);
  $('qtab1').setAttribute('aria-pressed', !!tab);
  $('qback').innerHTML = `Back ${label(from === 'pause' ? 'back' : 'back2')}`;
  $('qbody').innerHTML = tab
    ? `<section class="qs wide"><h3>Archive <small>The fall of the Kingdom of Clout, in the order it was posted</small></h3><div class="ql">${POSTS.map((p, i) => (ps.includes(p.id) ? `<article class="kc qp" style="--c:#c9a6ff"><span class="kb"><b>${i + 1}</b></span><div><h4>${esc(p.t)}</h4><small>${esc(p.by)}. ${esc(p.d)}</small><p>${esc(p.x)}</p></div></article>` : `<article class="kc qp lock" style="--c:#8a7a92"><span class="kb"><b>?</b></span><div><h4>Archived Post ${i + 1}</h4><small>Not found yet</small><p>Rare in chests and from bosses. Grandma Glitch keeps some.</p></div></article>`)).join('')}</div></section>`
    : `<section class="qs"><h3>Active <small>${a.length} of 3</small></h3><div class="ql">${a.length ? a.map((d) => card(d, 'on')).join('') : '<p class="none">No commissions yet. Good streamers offer them when they visit. Talk to Mo, Patty, Grandma Glitch or Dex.</p>'}</div></section><section class="qs"><h3>Completed <small>${dn.length}</small></h3><div class="ql">${dn.length ? dn.map((d) => card(d, 'done')).join('') : '<p class="none">Nothing finished yet.</p>'}</div></section>`;
}
export const isOpen = () => root.classList.contains('on');
export function open() {
  const m = G.mode;
  if (m !== 'pause' && m !== 'build') return;
  from = m;
  G.mode = 'build';
  tab = 0;
  draw();
  screen('quests');
  $('qbody').scrollTop = 0;
  sfx.click?.();
}
export function close() {
  if (!isOpen()) return false;
  G.mode = from;
  screen(from);
  sfx.click?.();
  return true;
}
export const back = () => close();
$('qback').onclick = close;
$('qtab0').onclick = () => {
  tab = 0;
  draw();
  sfx.click?.();
};
$('qtab1').onclick = () => {
  tab = 1;
  draw();
  sfx.click?.();
};
if ($('qbtn')) $('qbtn').onclick = open;
if ($('bq')) $('bq').onclick = open;
addEventListener(
  'keydown',
  (e) => {
    if (!isOpen()) return;
    if (e.code === 'Escape' || e.code === 'Tab' || e.code === 'KeyP') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  },
  true,
);
export const Q = {
  DEFS,
  active,
  full,
  avail,
  hearts,
  likes,
  accept,
  gift,
  story,
  pick,
  ctx,
  showHearts,
  keep,
  dropLike,
  grantPost,
  open,
  close,
  isOpen,
  ev,
  onWave,
  step,
  R,
  postsLeft,
  get state() {
    return Z();
  },
};

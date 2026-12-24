// Meta progression. Receipts (proof of what you did) are earned when a run ends and spent at the Blood Altar on ranks
// that apply at the start of every later run. With no ranks bought nothing here changes the game (every field falls back to neutral).
// Hooks into the game: apply(continued) in newRun, end(kind) when a run ends, back() for the pad, and the P.m* fields read in a few spots.
import { $ } from '../core/core.js';
import { G, P } from '../core/state.js';
import * as PR from './progress.js';
import { screen, toast, num } from '../ui/ui.js';
import { sfx, ringFx, puff } from '../effects/fx.js';
import { mi } from '../icons/metaicons.js';
import { ach, render } from './achievements.js';
const s = PR.save,
  ranks = () => s.ranks || (s.ranks = {}),
  rank = (id) => s.ranks?.[id] || 0,
  bal = () => s.receipts || 0;
/* ── the tree: x is 0 (left) .5 (centre) or 1 (right) inside a branch, y is the row ── */
export const BRANCH = [
  { id: 'flesh', n: 'Flesh', c: '#d8544a' },
  { id: 'edge', n: 'Edge', c: '#e8a23c' },
  { id: 'luck', n: 'Luck', c: '#8fd05a' },
  { id: 'wits', n: 'Wits', c: '#5fb8d8' },
  { id: 'social', n: 'Social', c: '#d58ad8' },
];
const U =
  (per, unit, pre = '+') =>
  (r) =>
    r ? `${pre}${+(per * r).toFixed(3)}${unit}` : 'nothing yet';
export const NODES = [
  {
    id: 'hp',
    b: 0,
    n: 'Thick Skin',
    ic: 'heart-plus',
    max: 5,
    base: 12,
    x: 0.5,
    y: 0,
    fx: U(8, ' max health'),
  },
  {
    id: 'flask',
    b: 0,
    n: 'Deep Flasks',
    ic: 'round-bottom-flask',
    max: 3,
    base: 20,
    x: 0,
    y: 1,
    p: 'hp',
    fx: U(1, ' flask'),
  },
  {
    id: 'heal',
    b: 0,
    n: 'Better Brew',
    ic: 'potion-ball',
    max: 4,
    base: 20,
    x: 1,
    y: 1,
    p: 'hp',
    fx: U(12, '% flask healing'),
  },
  {
    id: 'second',
    b: 0,
    n: 'Second Life',
    ic: 'shining-heart',
    max: 3,
    base: 40,
    x: 1,
    y: 2,
    p: 'heal',
    fx: (r) => (r ? `Once a run, rise again at ${[0, 30, 50, 70][r]}% health` : 'nothing yet'),
  },
  {
    id: 'dmg',
    b: 1,
    n: 'Sharpened Edge',
    ic: 'sword-brandish',
    max: 5,
    base: 14,
    x: 0.5,
    y: 0,
    fx: U(4, '% damage'),
  },
  {
    id: 'crit',
    b: 1,
    n: 'Keen Eye',
    ic: 'eye-target',
    max: 4,
    base: 22,
    x: 0,
    y: 1,
    p: 'dmg',
    fx: U(3, '% chance to hit twice as hard'),
  },
  {
    id: 'stun',
    b: 1,
    n: 'Stagger',
    ic: 'fist',
    max: 4,
    base: 22,
    x: 1,
    y: 1,
    p: 'dmg',
    fx: U(15, '% longer stuns'),
  },
  {
    id: 'hands',
    b: 1,
    n: 'Quick Hands',
    ic: 'lightning-trio',
    max: 3,
    base: 28,
    x: 0,
    y: 2,
    p: 'crit',
    fx: U(15, '% faster throw recharge'),
  },
  {
    id: 'aura',
    b: 2,
    n: 'Soul Collector',
    ic: 'sparkles',
    max: 5,
    base: 14,
    x: 0.5,
    y: 0,
    fx: U(5, '% XP from kills'),
  },
  {
    id: 'chest',
    b: 2,
    n: 'Lucky Streak',
    ic: 'clover',
    max: 4,
    base: 22,
    x: 0,
    y: 1,
    p: 'aura',
    fx: U(3, '% better chest rolls'),
  },
  {
    id: 'start',
    b: 2,
    n: 'Pocket Change',
    ic: 'coins',
    max: 4,
    base: 20,
    x: 1,
    y: 1,
    p: 'aura',
    fx: U(25, ' XP at the start'),
  },
  {
    id: 'shuffle',
    b: 2,
    n: 'Fresh Deck',
    ic: 'card-random',
    max: 3,
    base: 30,
    x: 0,
    y: 2,
    p: 'chest',
    fx: U(1, ' keepsake shuffle'),
  },
  {
    id: 'res',
    b: 3,
    n: 'Iron Constitution',
    ic: 'magic-shield',
    max: 5,
    base: 14,
    x: 0.5,
    y: 0,
    fx: U(4, '% resistance to every ailment'),
  },
  {
    id: 'dodge',
    b: 3,
    n: 'Fleet Foot',
    ic: 'dodge',
    max: 4,
    base: 22,
    x: 0,
    y: 1,
    p: 'res',
    fx: (r) => (r ? `+${(0.025 * r).toFixed(3)} s of safety when you roll` : 'nothing yet'),
  },
  {
    id: 'reg',
    b: 3,
    n: 'Second Wind',
    ic: 'sprint',
    max: 4,
    base: 22,
    x: 1,
    y: 1,
    p: 'res',
    fx: U(6, '% faster stamina'),
  },
  {
    id: 'visit',
    b: 4,
    n: 'Friendly Face',
    ic: 'shaking-hands',
    max: 4,
    base: 14,
    x: 0.5,
    y: 0,
    fx: U(6, '% more visitors'),
  },
  {
    id: 'deal',
    b: 4,
    n: 'Haggler',
    ic: 'price-tag',
    max: 4,
    base: 20,
    x: 0,
    y: 1,
    p: 'visit',
    fx: U(8, '% off at Mags and Vendy', '−'),
  },
  {
    id: 'favour',
    b: 4,
    n: 'Lingering Favours',
    ic: 'hourglass',
    max: 3,
    base: 30,
    x: 1,
    y: 1,
    p: 'visit',
    fx: U(1, ' extra wave of favours'),
  },
];
const byId = Object.fromEntries(NODES.map((n) => [n.id, n])),
  SCALE = [1, 1.8, 2.9, 4.4, 6.2],
  cost = (n, r) => Math.round(n.base * SCALE[r]),
  open_ = (n) => !n.p || rank(n.p) > 0;
const LOGS = [
  'PLAYER PERFORMANCE OPTIMIZED',
  'NARRATIVE PROGRESSION: ACCEPTABLE',
  'FRAGMENTS ACCEPTED. NO REFUNDS. (REFUNDS PENDING.)',
  'RECEIPT FILED UNDER: SUFFERING',
  'STATS UPDATED. DIGNITY NOT FOUND',
  'LOG: PLAYER SEEMS STRONGER. CAUSE: UNKNOWN',
  'TRANSACTION OK. THE ALTAR IS NOT SORRY',
  'UPGRADE APPLIED. SIDE EFFECTS: VIBES',
  'WARNING: PLAYER IS NOW SLIGHTLY LESS DISPOSABLE',
  'SYNC COMPLETE. NOBODY WAS ASKED',
  'BLOOD ALTAR v0.0.4 // ALL SYSTEMS MOSTLY',
  'ERROR 200: EVERYTHING IS FINE',
  'PATCH NOTES: YOU, BUT MORE',
  'CALIBRATING SUFFERING... DONE',
  'FRAGMENT COUNT BALANCED. MORALITY: NULL',
];

/* ── at the start of a run ── */
const AIL = ['bleed', 'burn', 'poison', 'disease', 'shock', 'frost', 'slow', 'curse'];
export function apply(cont) {
  const r = rank;
  ach.begin(G.hero);
  ach.note('start', { hero: G.hero });
  Object.assign(P, {
    mdmg: 1 + 0.04 * r('dmg'),
    mcrit: 0.03 * r('crit'),
    mstun: 1 + 0.15 * r('stun'),
    mhands: 0.15 * r('hands'),
    mheal: 1 + 0.12 * r('heal'),
    maura: 1 + 0.05 * r('aura'),
    mluck: 0.03 * r('chest'),
    mdodge: 0.025 * r('dodge'),
    mreg: 0.06 * r('reg'),
    mvisit: 0.06 * r('visit'),
    mdeal: 1 - 0.08 * r('deal'),
    mfav: r('favour'),
  });
  P.res = P.res || {};
  const o = P.mresA || {},
    n = {};
  for (const k of AIL) {
    n[k] = 4 * r('res');
    P.res[k] = (P.res[k] || 0) - (o[k] || 0) + n[k];
  }
  P.mresA = n; // flat bonuses, replaced (not stacked) on every start
  G.revived = false;
  G.revive = revive;
  if (cont) return;
  const hp = 8 * r('hp');
  P.max += hp;
  P.hp += hp;
  P.flask += r('flask');
  P.aura = (P.aura || 0) + 25 * r('start');
  G.rerolls += r('shuffle');
}
function revive() {
  const k = rank('second');
  if (!k || G.revived) return false;
  G.revived = true;
  P.hp = Math.max(1, P.max * [0, 0.3, 0.5, 0.7][k]);
  P.inv = 2.5;
  P.ail = {};
  P.bu = {};
  P.sta = P.staM;
  G.hurtFx = 0;
  num(P.pos.x, 3, P.pos.z, 'Second Life', '#ff9a8a', 32);
  ringFx(P.pos.x, P.pos.z, 4, 0xff9a8a, 0.8);
  puff(30, P.pos.x, 1, P.pos.z, 0xff9a8a, { spd: 3, up: 5, size: 0.9, power: 0.7 });
  sfx.heal();
  sfx.win?.();
  ach.note('altar', 'revive');
  return true;
}

/* ── when a run ends: Receipts for what you did ── */
export function end(kind) {
  if (G.runEnded === s.runs) return;
  G.runEnded = s.runs;
  ach.note('end', { kind, round: G.round });
  const R = ach.run(),
    w = Math.max(1, G.round),
    k = Math.floor((G.kills || 0) / 5),
    lines = [[`Wave ${w} reached`, w * 10]];
  if (R.bosses) lines.push([`${R.bosses} boss${R.bosses > 1 ? 'es' : ''} beaten`, R.bosses * 50]);
  if (k) lines.push([`${G.kills} enemies felled`, k]);
  const run = lines.reduce((a, l) => a + l[1], 0),
    won = R.unlocked.reduce((a, u) => a + u.r, 0);
  for (const u of R.unlocked) lines.push([`“${u.n}”`, u.r]);
  s.receipts = bal() + run;
  s.rcTotal = (s.rcTotal || 0) + run;
  PR.store();
  G.lastReceipt = { lines, total: run + won };
  drawReceipt();
  if (kind !== 'death') toast(`Receipts +${run + won}`, 'The Blood Altar kept your receipt');
}
function drawReceipt() {
  const e = $('rcpt');
  if (!e) return;
  const r = G.lastReceipt;
  e.hidden = !r;
  if (!r) return;
  e.replaceChildren(el('h3', null, 'Receipts'));
  const row = (a, b, c) => {
    const p = el('p', null, '<span></span><b></b>', c);
    p.firstChild.textContent = a;
    p.lastChild.textContent = b;
    e.append(p);
  };
  for (const l of r.lines) row(l[0], '+' + l[1]);
  row('Earned', '+' + r.total, 'tot');
  row('In your pocket', bal(), 'bal');
}

/* ── screens ── */
const el = (t, id, h, c) => {
  const e = document.createElement(t);
  if (id) e.id = id;
  if (c) e.className = c;
  e.innerHTML = h;
  return e;
};
let from = 'title',
  sel = null,
  armed = 0,
  log = 'BLOOD ALTAR ONLINE. FRAGMENTS ACCEPTED.';
const W = 1100,
  H = 470,
  altar = el(
    'section',
    'altar',
    `<header><div><h2>The Blood Altar</h2><p>Spend Receipts on what the dead left behind.</p></div><div class="rbal"><small>Receipts</small><b id="abal"></b></div></header>
 <div id="awrap"><div id="atree"><svg id="alines" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"></svg></div></div>
 <div id="ainfo" aria-live="polite"></div><p id="alog" aria-live="polite"></p><div class="row"><button class="seal" id="aback">Back</button><button class="plain" id="areset">Factory reset</button></div>`,
    'screen',
  ),
  achs = el('section', 'achs', '', 'screen');
document.body.append(altar, achs);
const tree = $('atree');
tree.append(
  ...BRANCH.map((b, i) => el('h3', null, b.n, 'abr')).map((h, i) => {
    h.style.cssText = `left:${i * 220}px;color:${BRANCH[i].c}`;
    return h;
  }),
);
const pos = (n) => ({ x: n.b * 220 + 8 + n.x * 102, y: 50 + n.y * 140 });
for (const n of NODES) {
  const p = pos(n),
    b = el('button', null, '', 'nd');
  b.dataset.id = n.id;
  b.style.cssText = `left:${p.x}px;top:${p.y}px;--c:${BRANCH[n.b].c}`;
  tree.append(b);
}
const scale = () => {
  const k = Math.min(1, (innerWidth - 30) / W, (innerHeight - 405) / H),
    w = $('awrap');
  w.style.height = H * k + 'px';
  w.style.width = W * k + 'px';
  tree.style.transform = `scale(${k})`;
};
addEventListener('resize', scale);
function paint() {
  $('abal').textContent = bal();
  const l = $('alines');
  l.innerHTML = NODES.filter((n) => n.p)
    .map((n) => {
      const a = pos(byId[n.p]),
        c = pos(n),
        on = rank(n.id) > 0,
        ok = rank(n.p) > 0;
      return `<line x1="${a.x + 45}" y1="${a.y + 45}" x2="${c.x + 45}" y2="${c.y + 45}" stroke="${BRANCH[n.b].c}" stroke-width="${on ? 5 : 3}" stroke-dasharray="${ok ? '' : '3 9'}" opacity="${on ? 0.95 : ok ? 0.6 : 0.28}"/>`;
    })
    .join('');
  for (const b of tree.querySelectorAll('.nd')) {
    const n = byId[b.dataset.id],
      r = rank(n.id),
      ok = open_(n),
      full = r >= n.max,
      c = full ? 0 : cost(n, r);
    b.className = `nd${ok ? '' : ' lock'}${full ? ' max' : ''}${ok && !full && bal() >= c ? ' can' : ''}${b.classList.contains('pf') ? ' pf' : ''}`;
    b.innerHTML = `${mi(n.ic)}<i class="pips">${Array.from({ length: n.max }, (_, i) => `<u${i < r ? ' class="on"' : ''}></u>`).join('')}</i><small>${full ? 'MAX' : ok ? c : 'locked'}</small>`;
    b.setAttribute(
      'aria-label',
      `${n.n}, rank ${r} of ${n.max}${full ? ', maxed' : ok ? `, costs ${c} Receipts` : ', locked'}`,
    );
  }
  $('alog').textContent = '> ' + log;
  detail(sel || 'hp');
}
function detail(id) {
  const n = byId[id];
  if (!n) return;
  sel = id;
  const r = rank(id),
    full = r >= n.max,
    ok = open_(n);
  $('ainfo').style.setProperty('--c', BRANCH[n.b].c);
  $('ainfo').innerHTML =
    `<h3></h3><small>${BRANCH[n.b].n} · rank ${r} / ${n.max}</small><p>Now: <b>${n.fx(r)}</b>${full ? '' : ` &nbsp;→&nbsp; Next: <b>${n.fx(r + 1)}</b>`}</p><p class="cost">${full ? 'Fully learned.' : ok ? `Cost: <b>${cost(n, r)}</b> Receipts${bal() < cost(n, r) ? ' (not enough yet)' : ''}` : `Needs a rank in ${byId[n.p].n} first.`}</p>`;
  $('ainfo').querySelector('h3').textContent = n.n;
}
function say(t) {
  log = t;
  $('alog').textContent = '> ' + t;
}
function buy(id) {
  const n = byId[id],
    r = rank(id);
  if (!open_(n)) return (say(`ACCESS DENIED. REQUIRES: ${byId[n.p].n.toUpperCase()}`), sfx.click());
  if (r >= n.max) return say('NODE AT MAXIMUM. NOTHING MORE TO GIVE.');
  const c = cost(n, r);
  if (bal() < c) return (say(`INSUFFICIENT RECEIPTS. NEED ${c}, HAVE ${bal()}.`), sfx.click());
  s.receipts = bal() - c;
  ranks()[id] = r + 1;
  PR.store();
  sfx.pick();
  log = LOGS[(Math.random() * LOGS.length) | 0];
  ach.note('altar', 'buy');
  paint();
  tree.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
}
tree.addEventListener('click', (e) => {
  const b = e.target.closest('.nd');
  if (b) buy(b.dataset.id);
});
tree.addEventListener('mouseover', (e) => {
  const b = e.target.closest('.nd');
  if (b && b.dataset.id !== sel) detail(b.dataset.id);
});
tree.addEventListener('focusin', (e) => {
  const b = e.target.closest('.nd');
  if (b && b.dataset.id !== sel) detail(b.dataset.id);
});
setInterval(() => {
  if (!altar.classList.contains('on')) return;
  const f = altar.querySelector('.nd.pf');
  if (f && f.dataset.id !== sel) detail(f.dataset.id);
}, 120); // pad highlight
$('areset').onclick = () => {
  sfx.click();
  if (!armed) {
    armed = setTimeout(() => {
      armed = 0;
      $('areset').textContent = 'Factory reset';
    }, 3500);
    $('areset').textContent = 'Really? Press again';
    return;
  }
  clearTimeout(armed);
  armed = 0;
  $('areset').textContent = 'Factory reset';
  let back = 0;
  for (const n of NODES) for (let i = 0; i < rank(n.id); i++) back += cost(n, i);
  s.ranks = {};
  s.receipts = bal() + back;
  PR.store();
  sfx.pick();
  log = `FACTORY RESET COMPLETE. ${back} RECEIPTS RETURNED. NO QUESTIONS ASKED.`;
  ach.note('altar', 'reset');
  paint();
};
$('aback').onclick = () => {
  sfx.click();
  close();
};
function show(id) {
  from = G.mode === 'end' ? 'end' : 'title';
  if (id === 'altar') {
    scale();
    paint();
    screen('altar', false);
    setTimeout(() => tree.querySelector('.nd')?.focus({ preventScroll: true }), 30);
  } else {
    render(achs);
    screen('achs', false);
    achs.querySelector('.acard')?.focus({ preventScroll: true });
  }
}
export const hooks = { close: null }; // the hub borrows these two screens and gets them back when they close
function close() {
  armed && clearTimeout(armed);
  armed = 0;
  $('areset').textContent = 'Factory reset';
  if (G.mode === 'hub' && hooks.close) return hooks.close();
  if (from === 'end') {
    screen('end');
    drawReceipt();
  } else {
    screen('title', false);
    paintTitle();
  }
}
export const isOpen = () => altar.classList.contains('on') || achs.classList.contains('on');
export function back() {
  if (!isOpen()) return false;
  sfx.click();
  close();
  return true;
}
/* Escape / Backspace close it; arrows, WASD and the pad move focus through gamepad.js (spatial navigation) */
addEventListener(
  'keydown',
  (e) => {
    if (!isOpen()) return;
    if (e.code === 'Escape' || e.code === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      back();
    }
  },
  true,
);
/* buttons on the title and death screens */
const paintTitle = () => {
  const b = $('altarbtn');
  if (b) b.innerHTML = `Blood Altar${bal() ? ` <small>${bal()}</small>` : ''}`;
  const a = $('achbtn');
  if (a) a.innerHTML = `Achievements <small>${ach.count()}/${ach.total()}</small>`;
};
const nav = document.querySelector('#title nav'),
  mk = (id, t, c) => {
    const b = document.createElement('button');
    b.id = id;
    b.className = c || '';
    b.innerHTML = t;
    return b;
  };
nav.insertBefore(mk('altarbtn', 'Blood Altar'), $('catbtn'));
nav.insertBefore(mk('achbtn', 'Achievements'), $('catbtn'));
paintTitle();
$('altarbtn').onclick = () => {
  sfx.click();
  show('altar');
};
$('achbtn').onclick = () => {
  sfx.click();
  show('achs');
};
{
  $('rcpt').hidden = true;
  $('eAltar').onclick = () => {
    sfx.click();
    show('altar');
  };
  $('eAch').onclick = () => {
    sfx.click();
    show('achs');
  };
}
export const meta = { apply, end, back, isOpen, rank, receipts: bal, NODES, show };

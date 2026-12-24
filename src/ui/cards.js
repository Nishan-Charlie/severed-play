// Weapon cards (found-weapon choice, death summary) and death summary itself

import { $ } from '../core/core.js';
import { G, P, S } from '../core/state.js';
import { AFFIX, TIER_C, STATS } from '../player/weapons.js';
import { svg, gr, kicon } from './ui.js';
import { gicon } from '../icons/gameicons.js';
import { label } from './gamepad.js';
import { byId } from '../player/upgrades.js';
import { place_ } from '../world/world.js';
import { deathQuip, deathLine } from '../story/npcs.js';
import * as PR from '../progression/progress.js';

// --------------------------------------------------
// Utilities
// --------------------------------------------------

const esc = (t) =>
  String(t ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );

const split = (t) => {
  const i = t.indexOf(':');
  return i > 0 ? [t.slice(0, i), t.slice(i + 1).trim()] : [t, ''];
};

const upperFirst = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

const get = (id) => $(id);

// --------------------------------------------------
// Weapon information
// --------------------------------------------------

/* One weapon as a plain description:
   found weapon or hero's own weapon. */

export function winfo(w) {
  const h = P.hero;

  if (w) {
    return {
      id: w.id,
      name: w.name,
      c: TIER_C[w.tier] || '#efe4cc',
      tag: w.label,
      kind: w.kind,
      af: w.affix ? AFFIX[w.affix] : null,
      dmg: w.mult,
      lv: w.lvl,
      g: w.grades || {},
      mv: w.moves.map((m, i) => [w.icons[i], ...split(m)]),
      tier: w.tier,
    };
  }

  return {
    id: 'h:' + h.id,
    name: h.weapon,
    c: '#efe4cc',
    tag: 'Your own',
    kind: h.title || '',
    af: null,
    dmg: null,
    g: h.grades || {},
    mv: ['light', 'heavy']
      .filter((k) => h.slots?.[k])
      .map((k) => {
        const [i, n, t] = h.slots[k];
        return [i, n, t];
      }),
    own: 1,
    tier: 0,
  };
}

// --------------------------------------------------
// Weapon card rendering
// --------------------------------------------------

/* Tier-coloured frame, medallion, name, grades and moves.
   Compact mode hides move descriptions. */

export function wcard(i, o = {}) {
  if (!i) {
    return `
      <article class="wc empty">
        <div class="med"></div>
        <h3>Empty</h3>
        <small class="kind">Nothing carried yet</small>
      </article>
    `;
  }

  const compact = !!o.compact;

  const classes = ['wc', `t${i.tier}`, compact ? 'mini' : '', o.cls || '']
    .filter(Boolean)
    .join(' ');

  const grades = Object.entries(i.g)
    .map(
      ([k, v]) => `
      <span class="gc">
        <em>${esc(STATS[k]?.[0] || k)}</em>
        ${gr(v)}
      </span>
    `,
    )
    .join('');

  const damage = i.dmg
    ? `
      <span class="gc">
        <em>Damage</em>
        <b>×${Number(i.dmg).toFixed(2)}</b>
      </span>
    `
    : '';

  const affix = i.af
    ? `
      <p class="af">
        <b>${esc(i.af[0])}</b> ${esc(i.af[1])}
      </p>
    `
    : '';

  const moves = compact
    ? ''
    : `
      <div class="chips">${damage}${grades}</div>
      ${affix}
      <ul class="mv">
        ${i.mv
          .map(
            ([ic, n, t], k) => `
          <li>
            <span class="ico">${svg(ic)}</span>
            <span>
              <b>${esc(n)}</b>
              ${k < 2 ? label(k ? 'heavy' : 'light') : ''}
              <small>${esc(t)}</small>
            </span>
          </li>
        `,
          )
          .join('')}
      </ul>
    `;

  return `
    <article class="${classes}" style="--c:${esc(i.c)}">
      <span class="gem"></span>
      <span class="tier">${esc(i.tag)}</span>
      <div class="med">${gicon(i.id)}</div>
      <h3>${esc(i.name)}</h3>
      <small class="kind">${esc(i.kind)}</small>
      ${moves}
    </article>
  `;
}

// --------------------------------------------------
// Weapon slots
// --------------------------------------------------

/* The hero's own weapon cannot be replaced.
   Found weapons can occupy either available slot. */

export function slots() {
  const f = P.found;
  const own = winfo();
  const fi = f && winfo(f);

  const usingFound = !!(P.using && f);

  const held = usingFound ? fi : own;
  const pack = usingFound ? own : fi;

  return {
    held,
    pack,
    f,
    heldOwn: !usingFound,
    packOwn: usingFound,

    can: (s) => !f || (s === 'held' ? P.using : !P.using),
  };
}

export const can = (s) => slots().can(s);

// --------------------------------------------------
// Found weapon screen
// --------------------------------------------------

export function showFound(w) {
  const S_ = slots();
  const n = winfo(w);

  const newCard = get('fnew');
  const heldCard = get('fheld');
  const packCard = get('fpack');

  newCard.querySelector('.cs').innerHTML = wcard(n, { cls: 'new' });

  heldCard.querySelector('.cs').innerHTML = wcard(S_.held);

  packCard.querySelector('.cs').innerHTML = wcard(S_.pack);

  const heldWeapon = heldCard.querySelector('.wc');
  const packWeapon = packCard.querySelector('.wc');

  heldWeapon.dataset.go = '#take';
  packWeapon.dataset.go = '#take2';

  heldWeapon.dataset.slot = 'held';
  packWeapon.dataset.slot = 'carried';

  get('fhead').textContent = `${upperFirst(w.label)} ${w.kind.toLowerCase()}`;

  get('fhead').style.color = n.c;

  const one = !S_.f;
  const hd = !S_.can('held');
  const pk = !S_.can('carried');

  const take = get('take');
  const take2 = get('take2');

  take.disabled = hd;
  take2.disabled = pk;

  take.innerHTML = `
    ${hd ? 'Your own weapon stays' : one ? 'Wield it' : 'Replace held'}
    ${hd ? '' : `<span class="kb">Press ${label('pick1')}</span>`}
  `;

  take2.innerHTML = `
    ${pk ? 'Your own weapon stays' : one ? 'Carry it' : 'Replace carried'}
    ${pk ? '' : `<span class="kb">Press ${label('pick2')}</span>`}
  `;

  get('leave').innerHTML = `Leave it for 25 XP <span class="kb">Press ${label('pick3')}</span>`;

  get('fnote').innerHTML = one
    ? `Wield it to swap into your hand, or carry it on your back. Press ${label('swap')} to swap any time.`
    : 'You carry one found weapon at a time. Your own weapon cannot be replaced.';
}

// --------------------------------------------------
// Death summary configuration
// --------------------------------------------------

const KC = {
  common: '#7fc08a',
  rare: '#e8b04a',
  cursed: '#e0594a',
  charm: '#6fa8ff',
};

const KN = {
  common: 'Common',
  rare: 'Rare',
  cursed: 'Cursed',
  charm: 'Charm',
};

const RK = {
  cursed: 0,
  charm: 1,
  rare: 2,
  common: 3,
};

// --------------------------------------------------
// Death summary
// --------------------------------------------------

export function summary() {
  const h = P.hero;

  const stats = PR.save.heroStats?.[h.id] || {};

  const lv = 10 + Object.values(stats).reduce((a, b) => a + b, 0);

  get('dquip').textContent = deathQuip();
  get('dline').textContent = deathLine(G.round);

  get('dname').textContent = h.name;
  get('dtitle').textContent = h.title || '';

  get('dfell').innerHTML = `
    Fell in <b>${esc(place_?.name || 'the plaza')}</b>,
    wave <b>${G.round}</b>
  `;

  get('dlvn').textContent = lv;

  const seconds = Math.round(G.time || 0);

  get('dsub').textContent =
    `${(seconds / 60) | 0}m ${seconds % 60}s, ` +
    `${G.kills || 0} kills, ` +
    `${Math.round(G.score || 0).toLocaleString()} score` +
    `${G.bestFlawless ? `, ${G.bestFlawless} best flawless` : ''}` +
    `${G.round > (G.old || 0) ? ', a new best' : ''}`;

  // Weapons.
  const sl = slots();

  get('dweps').innerHTML = [sl.held, sl.pack]
    .filter(Boolean)
    .map(
      (w, i) => `
      <div class="dw">
        ${wcard(w, { compact: 1 })}
        <small>${i ? 'Carried' : 'In hand'}</small>
      </div>
    `,
    )
    .join('');

  // Keepsakes.
  const keepsakes = Object.keys(S.U)
    .filter((id) => S.U[id] > 0 && byId(id))
    .map(byId)
    .sort((a, b) => RK[a.kind] - RK[b.kind]);

  get('dgrid').innerHTML = keepsakes.length
    ? keepsakes
        .map(
          (u) => `
        <button
          class="km ${esc(u.kind)}"
          style="--c:${KC[u.kind] || KC.common}"
          data-t="${esc(u.name)}"
          data-d="${esc(u.text)}"
          data-k="${KN[u.kind] || ''}"
          aria-label="${esc(u.name)}: ${esc(u.text)}"
        >
          ${kicon(u)}
          ${S.U[u.id] > 1 ? `<b>${S.U[u.id]}</b>` : ''}
        </button>
      `,
        )
        .join('')
    : `
      <p class="none">
        No keepsakes this time. The altar is not judging. (It is.)
      </p>
    `;

  tip(null);

  get('dkeeps').hidden = false;
  get('end').scrollTop = 0;

  restart();
}

// --------------------------------------------------
// Keepsake tooltip
// --------------------------------------------------

function tip(b) {
  const t = get('dtip');

  if (!b) {
    t.innerHTML = '<i>Hover or focus a keepsake to read it</i>';
    return;
  }

  t.innerHTML = `
    <b style="color:${esc(b.style.getPropertyValue('--c'))}">
      ${esc(b.dataset.t)}
    </b>
    <em>${esc(b.dataset.k)}</em>
    ${esc(b.dataset.d)}
  `;
}

// --------------------------------------------------
// Death screen animation
// --------------------------------------------------

function restart() {
  const r = get('dsum');

  r.classList.remove('go');

  // Force reflow to restart CSS animation.
  void r.offsetWidth;

  r.classList.add('go');
}

// --------------------------------------------------
// Keepsake interaction
// --------------------------------------------------

const dgrid = get('dgrid');

dgrid.addEventListener('mouseover', (e) => {
  const b = e.target.closest('.km');

  if (b && dgrid.contains(b)) {
    tip(b);
  }
});

dgrid.addEventListener('focusin', (e) => {
  const b = e.target.closest('.km');

  if (b && dgrid.contains(b)) {
    tip(b);
  }
});

// --------------------------------------------------
// Gamepad tooltip synchronization
// --------------------------------------------------

setInterval(() => {
  if (!get('end').classList.contains('on')) return;

  const focused = dgrid.querySelector('.km.pf');

  if (focused && focused !== tip.b) {
    tip.b = focused;
    tip(focused);
  }
}, 140);

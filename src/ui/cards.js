// Weapon cards (the found-weapon choice, the death summary) and the death summary itself
import { $, clamp } from '../core/core.js';
import { G, P, S } from '../core/state.js';
import { AFFIX, TIER_C, STATS } from '../player/weapons.js';
import { svg, gr, kicon } from './ui.js';
import { gicon } from '../icons/gameicons.js';
import { label } from './gamepad.js';
import { byId } from '../player/upgrades.js';
import { place_ } from '../world/world.js';
import { deathQuip, deathLine } from '../story/npcs.js';
import * as PR from '../progression/progress.js';
const esc = (t) =>
  String(t ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const split = (t) => {
  const i = t.indexOf(':');
  return i > 0 ? [t.slice(0, i), t.slice(i + 1).trim()] : [t, ''];
};
/* one weapon as a plain description: a found weapon, or the hero's own */
export function winfo(w) {
  const h = P.hero;
  if (w)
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
/* the card: tier colour frame, medallion with the icon, name, grades, moves. compact drops the move text */
export function wcard(i, o = {}) {
  if (!i)
    return `<article class="wc empty"><div class="med"></div><h3>Empty</h3><small class="kind">Nothing carried yet</small></article>`;
  const gs = Object.entries(i.g)
    .map(([k, v]) => `<span class="gc"><em>${STATS[k]?.[0] || k}</em>${gr(v)}</span>`)
    .join('');
  return (
    `<article class="wc t${i.tier}${o.compact ? ' mini' : ''}${o.cls ? ' ' + o.cls : ''}" style="--c:${i.c}"><span class="gem"></span><span class="tier">${esc(i.tag)}</span><div class="med">${gicon(i.id)}</div><h3>${esc(i.name)}</h3><small class="kind">${esc(i.kind)}</small>` +
    (o.compact
      ? ''
      : `<div class="chips">${i.dmg ? `<span class="gc"><em>Damage</em><b>×${i.dmg.toFixed(2)}</b></span>` : ''}${gs}</div>${i.af ? `<p class="af"><b>${i.af[0]}</b> ${i.af[1]}</p>` : ''}<ul class="mv">${i.mv.map(([ic, n, t], k) => `<li><span class="ico">${svg(ic)}</span><span><b>${n}</b> <kbd>${label(k ? 'heavy' : 'light').replace(/<[^>]+>/g, '')}</kbd><small>${esc(t)}</small></span></li>`).join('')}</ul>`) +
    `</article>`
  );
}
/* which slot holds what: the hero's own weapon can never be replaced, so it is only a target while there is no found weapon to take its place */
export function slots() {
  const f = P.found,
    own = winfo(),
    fi = f && winfo(f),
    held = P.using && f ? fi : own,
    pack = P.using && f ? own : fi;
  return {
    held,
    pack,
    f,
    heldOwn: !(P.using && f),
    packOwn: !!(P.using && f),
    can: (s) => !f || (s === 'held' ? P.using : !P.using),
  };
}
let cur = null;
export const can = (s) => (cur ? cur.can(s) : true);
export function showFound(w) {
  const S_ = (cur = slots()),
    n = winfo(w);
  $('fnew').querySelector('.cs').innerHTML = wcard(n, { cls: 'new' });
  $('fheld').querySelector('.cs').innerHTML = wcard(S_.held);
  $('fpack').querySelector('.cs').innerHTML = wcard(S_.pack);
  $('fheld').querySelector('.wc').dataset.go = '#take';
  $('fpack').querySelector('.wc').dataset.go = '#take2';
  $('fheld').querySelector('.wc').dataset.slot = 'held';
  $('fpack').querySelector('.wc').dataset.slot = 'carried';
  $('fhead').textContent = `${w.label[0].toUpperCase() + w.label.slice(1)} ${w.kind.toLowerCase()}`;
  $('fhead').style.color = n.c;
  const one = !S_.f,
    hd = !S_.can('held'),
    pk = !S_.can('carried');
  $('take').disabled = hd;
  $('take2').disabled = pk;
  $('take').innerHTML =
    `${hd ? 'Your own weapon stays' : one ? 'Wield it' : 'Replace held'} <span class="kb">Press ${label('pick1')}</span>`;
  $('take2').innerHTML =
    `${pk ? 'Your own weapon stays' : one ? 'Carry it' : 'Replace carried'} <span class="kb">Press ${label('pick2')}</span>`;
  $('leave').innerHTML = `Leave it for 25 Aura <span class="kb">Press ${label('pick3')}</span>`;
  $('fnote').innerHTML = one
    ? `Wield it to swap into your hand, or carry it on your back. Press ${label('swap')} to swap any time.`
    : 'You carry one found weapon at a time. Your own weapon cannot be replaced.';
}
/* death summary */
const KC = { common: '#7fc08a', rare: '#e8b04a', cursed: '#e0594a', charm: '#6fa8ff' },
  KN = { common: 'Common', rare: 'Rare', cursed: 'Cursed', charm: 'Charm' },
  RK = { cursed: 0, charm: 1, rare: 2, common: 3 };
export function summary() {
  const h = P.hero,
    lv = 10 + Object.values(PR.save.heroStats?.[h.id] || {}).reduce((a, b) => a + b, 0);
  $('dquip').textContent = deathQuip();
  $('dline').textContent = deathLine(G.round);
  $('dname').textContent = h.name;
  $('dtitle').textContent = h.title || '';
  $('dfell').innerHTML =
    `Fell in <b>${esc(place_?.name || 'the plaza')}</b>, wave <b>${G.round}</b>`;
  $('dlvn').textContent = lv;
  const s = Math.round(G.time || 0);
  $('dsub').textContent =
    `${(s / 60) | 0}m ${s % 60}s, ${G.kills || 0} felled${G.round > (G.old || 0) ? ', a new best' : ''}`;
  const sl = slots();
  $('dweps').innerHTML = [sl.held, sl.pack]
    .filter(Boolean)
    .map(
      (w, i) =>
        `<div class="dw">${wcard(w, { compact: 1 })}<small>${i ? 'Carried' : 'In hand'}</small></div>`,
    )
    .join('');
  const ks = Object.keys(S.U)
    .filter((i) => S.U[i] > 0 && byId(i))
    .map(byId)
    .sort((a, b) => RK[a.kind] - RK[b.kind]);
  $('dgrid').innerHTML = ks.length
    ? ks
        .map(
          (u) =>
            `<button class="km ${u.kind}" style="--c:${KC[u.kind] || KC.common}" data-t="${esc(u.name)}" data-d="${esc(u.text)}" data-k="${KN[u.kind] || ''}" aria-label="${esc(u.name)}: ${esc(u.text)}">${kicon(u)}${S.U[u.id] > 1 ? `<b>${S.U[u.id]}</b>` : ''}</button>`,
        )
        .join('')
    : '<p class="none">No keepsakes this time. The altar is not judging. (It is.)</p>';
  tip(null);
  $('dkeeps').hidden = false;
  $('end').scrollTop = 0;
  restart();
}
function tip(b) {
  const t = $('dtip');
  if (!b) {
    t.innerHTML = '<i>Hover or focus a keepsake to read it</i>';
    return;
  }
  t.innerHTML = `<b style="color:${b.style.getPropertyValue('--c')}">${b.dataset.t}</b> <em>${b.dataset.k}</em> ${b.dataset.d}`;
}
// restart the staggered entrance each time the screen opens
function restart() {
  const r = $('dsum');
  r.classList.remove('go');
  void r.offsetWidth;
  r.classList.add('go');
}
$('dgrid').addEventListener('mouseover', (e) => {
  const b = e.target.closest('.km');
  if (b) tip(b);
});
$('dgrid').addEventListener('focusin', (e) => {
  const b = e.target.closest('.km');
  if (b) tip(b);
});
setInterval(() => {
  if (!$('end').classList.contains('on')) return;
  const f = $('dgrid').querySelector('.km.pf');
  if (f && f !== tip.b) {
    tip.b = f;
    tip(f);
  }
}, 140);

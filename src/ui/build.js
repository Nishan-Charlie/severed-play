// "Your build": every keepsake and charm taken, weapons, stats, favours and ailments in one pause screen (Tab, or from the pause menu)
import { $ } from '../core/core.js';
import { G, P, S, mouse } from '../core/state.js';
import { save as SAVE } from '../progression/progress.js';
import { byId } from '../player/upgrades.js';
import { STATS, AFFIX, TIER_C } from '../player/weapons.js';
import {
  screen,
  flaskSvg,
  kicon,
  gi,
  svg,
  gr,
  weaps,
  AILS,
  ailIcon,
  favIcon,
  resistOf,
} from './ui.js';
import { gicon } from '../icons/gameicons.js';
import { label } from './gamepad.js';
import { matsHTML } from '../world/village.js';
const KIND = {
    common: ['Common', '#6f9f6a'],
    rare: ['Rare', '#c98a1c'],
    cursed: ['Cursed', '#b5352b'],
    charm: ['Charm', '#3d5f9e'],
  },
  RANK = { cursed: 0, charm: 1, rare: 2, common: 3 };
const esc = (t) =>
  String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const move = (ic, t) => {
  const i = t.indexOf(':'),
    n = i > 0 ? t.slice(0, i) : t,
    d = i > 0 ? t.slice(i + 1).trim() : '';
  return `<li><span class="ico">${svg(ic)}</span><span><b>${esc(n)}</b> ${esc(d)}</span></li>`;
};
export function keeps() {
  const ks = Object.keys(S.U)
    .filter((i) => S.U[i] > 0 && byId(i))
    .map(byId)
    .sort((a, b) => RANK[a.kind] - RANK[b.kind]);
  return ks.length
    ? ks
        .map((u) => {
          const [k, c] = KIND[u.kind] || KIND.common,
            n = S.U[u.id];
          return `<article class="kc ${u.kind}" style="--c:${c}"><span class="kb">${kicon(u)}</span><div><h4>${esc(u.name)}${n > 1 ? ` <em>×${n}</em>` : ''}</h4><small>${k}${u.max < 99 ? `, ${n} of ${u.max}` : ''}</small><p>${esc(u.text)}</p></div></article>`;
        })
        .join('')
    : '<p class="none">Nothing taken yet. A keepsake is offered after every wave.</p>';
}
export function weapons() {
  return weaps()
    .map((w) => {
      const f = w.own ? null : P.found,
        c = f ? TIER_C[f.tier] || '#efe4cc' : '#efe4cc',
        h = P.hero,
        mv = f
          ? f.moves.map((m, i) => move(f.icons[i], m))
          : ['light', 'heavy']
              .filter((k) => h.slots?.[k])
              .map((k) => {
                const [i, n, t] = h.slots[k];
                return move(i, n + ': ' + t);
              }),
        af = f?.affix ? AFFIX[f.affix] : null;
      return `<article class="bw${w.held ? ' held' : ''}" style="--c:${c}"><div class="wt">${gicon(w.id)}</div><div><h4>${esc(w.name)} <em>${w.held ? 'In hand' : 'Carried'}</em></h4><small style="color:${f ? c : '#6d5a4e'}">${f ? esc(f.label + ' ' + f.kind.toLowerCase()) : 'Your own'}</small>${af ? `<p class="af"><b>${af[0]}</b>. ${af[1]}</p>` : ''}<ul>${mv.join('')}</ul></div></article>`;
    })
    .join('');
}
export function stats() {
  const ws = weaps();
  return Object.keys(STATS)
    .map(
      (k) =>
        `<div class="bs" title="${esc(STATS[k][1])}"><span>${STATS[k][0]}</span><b>${P.stats[k] ?? 10}</b><span class="gs">${ws.map((w) => (w.g[k] ? gr(w.g[k]).replace('<i ', '<i title="' + esc(w.name) + '" ') : '')).join('')}</span></div>`,
    )
    .join('');
}
function effects() {
  const q = G.quest,
    o = [];
  if (q)
    o.push(
      `<li class="${q.on ? '' : 'dim'}"><span class="ico">${gi('scroll-unfurled')}</span><span><b>Gary's quest</b> ${q.on ? (q.rolled ? 'failed, you rolled' : `${Math.min(q.need, G.kills - q.k0)} of ${q.need} kills without rolling`) : 'starts next wave'}. Reward ${q.rew} XP.</span></li>`,
    );
  for (const t of G.bl || []) {
    const [ic, bad] = favIcon(t);
    o.push(
      `<li class="${bad ? 'bad' : 'good'}"><span class="ico">${gi(ic)}</span><span>${esc(t)}</span></li>`,
    );
  }
  return o.length ? o.join('') : '<li class="none">No favours, curses or quests right now.</li>';
}
function ailments() {
  const A = AILS();
  return Object.keys(A)
    .map((q) => {
      const a = A[q],
        r = resistOf(q),
        v = r == null ? null : Math.round(Math.abs(r) <= 1 && !Number.isInteger(r) ? r * 100 : r),
        on = P.ail[q] > 0,
        bu = Math.round(P.bu[q] || 0);
      return `<li class="${on ? 'on' : ''}" style="--c:${a.css || '#fff'}"><span class="ico">${ailIcon(q)}</span><span><b>${esc(a.name)}</b> ${on ? `<em>active, ${Math.ceil(P.ail[q])}s</em>` : bu > 4 ? `<em>building ${bu}%</em>` : ''}<small>${esc(a.text || '')}</small></span><strong>${v == null ? '' : v + '%'}<small>${v == null ? '' : 'resist'}</small></strong></li>`;
    })
    .join('');
}
export function draw() {
  const n = Object.keys(S.U).filter((i) => S.U[i] > 0 && byId(i)).length;
  $('bsub').innerHTML =
    esc(
      `${P.hero.name}, wave ${G.round}. ${n} keepsake${n === 1 ? '' : 's'}, level ${SAVE.lvl}, ${P.aura || 0} XP.`,
    ) +
    ' ' +
    matsHTML() +
    `<span class="fkrow" title="Healing flasks">${Array.from({ length: Math.max(P.fm || 0, P.flask) }, (_, i) => flaskSvg(i < P.flask)).join('')}</span>`;
  $('bbody').innerHTML =
    `<section class="bk"><h3>Keepsakes and charms</h3><div class="kl">${keeps()}</div></section><div class="br"><section><h3>Weapons</h3>${weapons()}</section><section><h3>Stats <small>weapon scaling grades beside each</small></h3><div class="sgrid">${stats()}</div></section><section><h3>Favours and quests</h3><ul class="fl">${effects()}</ul></section><section><h3>Ailments and resistance</h3><ul class="al">${ailments()}</ul></section></div>`;
  $('bback').innerHTML = `Back ${label(G.from === 'pause' ? 'back' : 'back2')}`;
}
export function openBuild() {
  const m = G.mode;
  if ((m !== 'play' && m !== 'pause') || G.busy) return;
  G.from = m;
  G.mode = 'build';
  mouse.down = false;
  draw();
  screen('build');
  $('bbody').scrollTop = 0;
}
export function closeBuild() {
  if (G.mode !== 'build') return;
  G.mode = G.from || 'play';
  screen(G.mode === 'pause' ? 'pause' : '');
}
$('bback').onclick = closeBuild;
$('bld').onclick = openBuild;

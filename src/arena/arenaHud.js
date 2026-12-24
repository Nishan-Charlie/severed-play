// The enemy tester's screens: the picker, the line that names the coming attack, the result with its questions,
// and the feedback kept in this browser under its own key, so it can be copied out in one press.
import { G } from '../core/state.js';
import { TYPES } from '../enemies/enemies.js';
import { screen } from '../ui/ui.js';
import { label } from '../ui/gamepad.js';
import { KINDS, attacksOf, answerOf, nameOf } from './attackInfo.js';

const KEY = 'severed-arena',
  KEEP = 80; // fights remembered
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = 'css/arena.css';
document.head.append(link);
document.body.classList.add('arena');
const make = (tag, id, cls, html) => {
  const e = document.createElement(tag);
  Object.assign(e, { id, className: cls, innerHTML: html });
  return e;
};
document
  .getElementById('hud')
  .append(
    make('div', 'arenahud', '', '<p id="arnext"></p><p id="arlast"></p>'),
    make('div', 'arenakeys', '', ''),
  );
document.body.append(
  make(
    'section',
    'arenapick',
    'screen',
    `<div class="paper bpaper"><div class="bhead"><div><h2>Enemy tester</h2><p>Choose who to fight, then say how it felt.</p></div>
    <div class="brow"><button class="seal" id="arfight" data-def>Fight</button></div></div>
    <div id="aropts"></div><div id="arkinds"></div>
    <div class="row arfoot"><button class="plain dark" id="arcopy1"></button><button class="plain dark" id="arclear">Clear feedback</button><button class="plain dark" id="arleave">Back to the game</button></div></div>`,
  ),
  make(
    'section',
    'arenaend',
    'screen',
    `<div class="paper bpaper"><div class="bhead"><div><h2 id="arhow"></h2><p id="arsum"></p></div>
    <div class="brow"><button class="plain dark" id="aragain">Fight again</button><button class="seal" id="arnextfoe">Save and choose another</button></div></div>
    <div id="arbody"><div id="arlog"></div><div id="arask"></div>
    <label for="arnote">Anything else?</label><textarea id="arnote" rows="2" placeholder="What felt unfair, slow, boring or good"></textarea>
    <div class="row arfoot"><button class="plain dark" id="arcopy2"></button></div></div></div>`,
  ),
);
const $ = (id) => document.getElementById(id);
$('quit').textContent = 'Stop and give feedback';
for (const id of ['tutrep', 'qbtn']) $(id).hidden = true;

const RULES = [
    [1, 'One at a time'],
    [2, 'Two at a time'],
    [0, 'As in the game now'],
  ],
  ASK = [
    ['see', 'Could you see the attacks coming?'],
    ['time', 'Was there time to parry or roll?'],
    ['fun', 'Was it fun to fight?'],
  ],
  SAY = ['Yes', 'Sometimes', 'No'],
  DO = { parry: 'Parry', roll: 'Roll', jump: 'Jump', move: 'Walk out', none: 'No danger' };

/* ── feedback kept in this browser ── */
let book = [];
try {
  book = JSON.parse(localStorage.getItem(KEY)) || [];
} catch {}
const store = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(book));
  } catch {}
};
export const feedback = () => book;
export function asText() {
  return book
    .map((r) =>
      [
        `## ${r.who} (${r.how})`,
        `${r.end}, ${r.secs} s, hit ${r.hits} times${r.falls ? `, would have died ${r.falls} times` : ''}`,
        ...r.log.map(
          (l) =>
            `- ${l.foe}, ${l.name} (${DO[l.answer]}): seen ${l.seen}, parried ${l.parried}, perfect rolls ${l.rolled}, hit me ${l.hit} for ${l.dmg}`,
        ),
        ...ASK.filter(([k]) => r.ans[k]).map(([k, q]) => `${q} ${r.ans[k]}`),
        r.note ? `Note: ${r.note}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n\n');
}
const copyWord = () => `Copy all feedback (${book.length} fight${book.length === 1 ? '' : 's'})`;
async function copy(b) {
  keep();
  const text = asText();
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    ok = document.execCommand('copy');
    t.remove();
  }
  b.textContent = ok ? 'Copied. Paste it in the chat' : 'Could not copy';
}

/* ── the picker ── */
let H = null, // what the buttons do (arena.js)
  now = null; // the fight on the result screen, saved when it is left
const chip = (set, v, text, on) =>
  `<button class="archip${on ? ' on' : ''}" data-k="${set}" data-id="${v}">${text}</button>`;
function drawPicker() {
  const { pick } = H,
    one = pick.kinds[0],
    line = (t, l) => `<div class="arline"><b>${t}</b><div>${l}</div></div>`;
  const list = attacksOf(one);
  $('aropts').innerHTML =
    line('Fight', chip('gang', 0, 'Single', !pick.gang) + chip('gang', 1, 'Gang up', pick.gang)) +
    (pick.gang
      ? line(
          'How many',
          [2, 3, 4, 5, 6, 8].map((n) => chip('size', n, n, pick.size === n)).join(''),
        ) + line('They attack', RULES.map(([v, t]) => chip('rule', v, t, pick.rule === v)).join(''))
      : line(
          'Attack',
          chip('only', '', 'All', !pick.only) +
            (list.length > 1
              ? list.map((a) => chip('only', a, nameOf(a), pick.only === a)).join('')
              : ''),
        )) +
    line(
      'Practice',
      chip('practice', 0, 'Off', !pick.practice) +
        chip('practice', 1, 'I cannot die and they come back', pick.practice),
    );
  $('arkinds').innerHTML = KINDS.map((k) => {
    const t = TYPES[k],
      l = attacksOf(k).map(answerOf),
      n = (a) => l.filter((x) => x === a).length,
      tag = (a, w) => (n(a) ? `<i class="${a}">${n(a)} ${w}</i>` : '');
    return `<button class="arfoe${pick.kinds.includes(k) ? ' on' : ''}" data-k="kind" data-id="${k}" aria-pressed="${pick.kinds.includes(k)}"><b>${t.name}</b><span>${tag('parry', 'parry')}${tag('roll', 'roll')}${tag('jump', 'jump')}${tag('move', 'walk out')}</span></button>`;
  }).join('');
  $('arfight').textContent = pick.gang ? `Fight ${pick.size}` : `Fight ${TYPES[one].name}`;
  $('arcopy1').textContent = copyWord();
  $('arcopy1').disabled = $('arclear').disabled = !book.length;
  $('arclear').textContent = 'Clear feedback';
}
function choose(k, v) {
  const { pick } = H;
  if (k === 'kind') {
    if (!pick.gang) pick.kinds = [v];
    else if (!pick.kinds.includes(v)) pick.kinds.push(v);
    else if (pick.kinds.length > 1) pick.kinds = pick.kinds.filter((x) => x !== v);
    pick.only = '';
  } else if (k === 'only') pick.only = v;
  else if (k === 'gang' || k === 'practice') pick[k] = v === '1';
  else pick[k] = +v;
  if (!pick.gang) pick.kinds.length = 1;
  if (pick.size < pick.kinds.length) pick.size = Math.min(8, Math.max(2, pick.kinds.length));
  drawPicker();
}
export function showPicker() {
  drawPicker();
  screen('arenapick', false);
}
export function wire(h) {
  H = h;
  $('arenapick').onclick = (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const { k, id } = b.dataset;
    choose(k, id);
    $('arenapick')
      .querySelector(`[data-k="${k}"][data-id="${id}"]`)
      ?.focus({ preventScroll: true });
  };
  $('arfight').onclick = () => H.fight();
  $('arleave').onclick = () => (location.search = '');
  $('arclear').onclick = (e) => {
    if (e.target.textContent !== 'Press again to clear')
      return void (e.target.textContent = 'Press again to clear');
    book = [];
    store();
    drawPicker();
  };
  $('arcopy1').onclick = $('arcopy2').onclick = (e) => copy(e.currentTarget);
  $('aragain').onclick = () => {
    keep();
    H.fight();
  };
  $('arnextfoe').onclick = () => {
    keep();
    H.menu();
  };
  $('arask').onclick = (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    now.ans[b.dataset.k] = b.dataset.id;
    for (const x of $('arask').querySelectorAll(`[data-k="${b.dataset.k}"]`))
      x.classList.toggle('on', x === b);
  };
  $('arnote').onkeydown = (e) => e.stopPropagation(); // typing is not a game key
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyB' && !e.repeat && !e.ctrlKey && !e.metaKey && G.mode === 'play') H.finish();
  });
}

/* ── during the fight ── */
const was = {};
const put = (id, v) => {
  if (was[id] === v) return;
  was[id] = v;
  $(id).innerHTML = v;
};
export function drawFight(s, r) {
  put(
    'arnext',
    r
      ? `<span class="${r.answer}">${DO[r.answer]}${['parry', 'roll'].includes(r.answer) ? ` ${label(r.answer)}` : ''}</span> ${r.foe}: ${r.name}`
      : '',
  );
  const l = s.last;
  put(
    'arlast',
    l && s.t - l.t < 4 ? `Hit by ${l.foe}: ${l.name}, ${l.n} damage. Answer: ${DO[l.answer]}` : '',
  );
  put('arenakeys', `${label('talk')} Restart<br><b>B</b> Stop and give feedback`);
}

/* ── after it ── */
export function showResult(s, pick) {
  const log = Object.values(s.log).sort((a, b) => b.dmg - a.dmg || b.seen - a.seen),
    names = pick.kinds.map((k) => TYPES[k].name);
  now = {
    who: pick.gang ? `${pick.size} x ${names.join(', ')}` : names[0],
    how:
      (pick.gang
        ? `gang, ${RULES.find(([v]) => v === pick.rule)[1].toLowerCase()}`
        : `single${pick.only ? `, only ${nameOf(pick.only)}` : ''}`) +
      (pick.practice ? ', practice' : ''),
    end: { won: 'Won', fell: 'Died', stopped: 'Stopped' }[s.over],
    secs: Math.round(s.t),
    hits: s.hits,
    falls: s.falls,
    log,
    ans: {},
    note: '',
  };
  $('arhow').textContent = { won: 'You won', fell: 'You fell', stopped: 'Fight stopped' }[s.over];
  $('arsum').textContent =
    `${now.who}, ${now.how}. ${now.secs} seconds, hit ${s.hits} time${s.hits === 1 ? '' : 's'}.`;
  $('arlog').innerHTML = log.length
    ? `<table><tr><th>Attack</th><th>Answer</th><th>Seen</th><th>Parried</th><th>Hit you</th><th>Damage</th></tr>${log
        .map(
          (l) =>
            `<tr><td>${pick.kinds.length > 1 || l.foe !== names[0] ? `${l.foe}: ` : ''}${l.name}</td><td class="${l.answer}">${DO[l.answer]}</td><td>${l.seen}</td><td>${l.parried}</td><td>${l.hit}</td><td>${l.dmg}</td></tr>`,
        )
        .join('')}</table>`
    : '<p>No attacks seen.</p>';
  $('arask').innerHTML = ASK.map(
    ([k, q]) =>
      `<div class="arline"><b>${q}</b><div>${SAY.map((v) => chip(k, v, v)).join('')}</div></div>`,
  ).join('');
  $('arnote').value = '';
  $('arcopy2').textContent = 'Copy all feedback';
  screen('arenaend', false);
}
function keep() {
  if (!now) return;
  now.note = $('arnote').value.trim();
  if (!book.includes(now)) book.push(now);
  book = book.slice(-KEEP);
  store();
}

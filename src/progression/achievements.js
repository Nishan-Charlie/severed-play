// Achievements: silly, groan-worthy, remembered between runs. Game code only calls ach.note(event, data); everything else lives here.
// Events: start{hero} kill(e) wave level hurt parry chest{tier} talk end{kind,round} altar(what). A kill may be a boss (e.boss).
// Each achievement is checked after every event: it unlocks when get(save,run) reaches goal, pays Receipts, and pops a toast without pausing the game.
import { G, P } from '../core/state.js';
import * as PR from './progress.js';
import { mi } from '../icons/metaicons.js';
const s = PR.save,
  cnt = () => s.cnt || (s.cnt = {}),
  sub = (k, o = cnt()) => o[k] || (o[k] = {});
let R = {},
  hooked = false;
const fresh = () => ({ kills: 0, bosses: 0, hit: false, ns: 0, aura: 0, unlocked: [] });
R = fresh();
const sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0),
  best = () => Math.max(0, ...Object.values(s.best || {})),
  talked = (id) => s.npc?.[id]?.n || 0;
const A = (id, n, j, d, ic, r, get, goal = 1) => ({ id, n, j, d, ic, r, get, goal });
export const LIST = [
  A(
    'start',
    'Clicked Start',
    'Participation trophy. You earned it. Barely.',
    'Start your first run',
    'trophy',
    5,
    (s) => s.runs || 0,
  ),
  A(
    'first',
    'First Blood, Second Thoughts',
    'Somewhere, a Gravedigger is filing a complaint.',
    'Fell your first enemy',
    'plain-dagger',
    5,
    (s) => s.kills || 0,
  ),
  A(
    'hollow',
    'Empty Threat',
    'They had nothing to say for themselves.',
    'Fell 50 Gravediggers',
    'broken-skull',
    10,
    (s) => s.foes?.grunt || 0,
    50,
  ),
  A(
    'k100',
    'Century Break',
    'A hundred down. The crowd goes mild.',
    'Fell 100 enemies',
    'crossed-swords',
    10,
    (s) => s.kills || 0,
    100,
  ),
  A(
    'k500',
    'Mass Appeal',
    'Your fan club: zero. Your body count: five hundred.',
    'Fell 500 enemies',
    'skull-crossed-bones',
    20,
    (s) => s.kills || 0,
    500,
  ),
  A('w5', 'High Five', 'Give yourself one. We will not look.', 'Reach wave 5', 'hand', 10, best, 5),
  A(
    'w10',
    'Perfect Ten, Questionable Form',
    'The judges are conferring.',
    'Reach wave 10',
    'medal',
    20,
    best,
    10,
  ),
  A(
    'w20',
    'Twenty Questions',
    'The answer to all of them is still more swords.',
    'Reach wave 20',
    'laurel-crown',
    40,
    best,
    20,
  ),
  A(
    'vale',
    'Ash and Burn',
    'It is not the heat. It is the ash-idity.',
    'Reach the Ashen Vale (wave 6)',
    'flame',
    15,
    best,
    6,
  ),
  A(
    'shelf',
    'Bone Appetit',
    'French for good eating. Not here.',
    'Reach the Bone Shelf (wave 11)',
    'tombstone',
    25,
    best,
    11,
  ),
  A(
    'moor',
    'Same Moor, Different Day',
    'You came all this way to see the same moor.',
    'Come back around to the Hollow Moor (wave 16)',
    'owl',
    30,
    best,
    16,
  ),
  A(
    'boss1',
    'Gouda Job',
    'He was the big cheese. Now he is just cheese.',
    'Defeat your first boss',
    'death-skull',
    15,
    (s) => sum(s.bosses),
  ),
  A(
    'boss5',
    'Management Shake-up',
    'Layoffs, but for monsters.',
    'Defeat 5 bosses',
    'laurels',
    30,
    (s) => sum(s.bosses),
    5,
  ),
  A(
    'hammer',
    'Bonk to Basics',
    'Sometimes the old ways are the blunt ways.',
    'Defeat a boss with the hammer',
    'hammer-drop',
    20,
    (s) => cnt().bw?.hammer || 0,
  ),
  A(
    'chicken',
    'Fowl Play',
    'It was a rubber chicken. It was also a crime scene.',
    'Fell 50 enemies with the rubber chicken',
    'chicken-leg',
    20,
    (s) => cnt().wk?.chicken || 0,
    50,
  ),
  A(
    'dung',
    'Number Two Is Number One',
    'A messy victory, but a victory.',
    'Defeat a boss with The Number Two',
    'poison-bottle',
    20,
    (s) => cnt().bw?.numbertwo || 0,
  ),
  A(
    'gold',
    'Gold Digger',
    'Dig deeper. It is mostly dirt, then gold.',
    'Open a chest that lands on Epic or better',
    'coins',
    10,
    (s) => cnt().gold || 0,
  ),
  A(
    'legend',
    'Pot of Gold, Minus the Pot',
    'The rainbow was not hiring.',
    'Open a Legendary chest',
    'clover',
    25,
    (s) => cnt().legend || 0,
  ),
  A(
    'aura1k',
    'Glow Getter',
    'Your glow is so bright the Warden asked you to dim it.',
    'Gather 1,000 XP over all your runs',
    'sparkles',
    10,
    (s) => cnt().aura || 0,
    1000,
  ),
  A(
    'aura10k',
    'Halo Effect',
    'Technically just a very bright shower.',
    'Gather 10,000 XP over all your runs',
    'spiked-halo',
    30,
    (s) => cnt().aura || 0,
    10000,
  ),
  A(
    'lv10',
    'Level Headed',
    'Stats go up. Self-esteem unaffected.',
    'Raise your stats 10 times in one run',
    'brain',
    10,
    (s) => cnt().lvl || 0,
    10,
  ),
  A(
    'parry25',
    'Denied!',
    'Should come with its own emoji.',
    'Parry 25 attacks',
    'shield',
    10,
    (s) => cnt().parries || 0,
    25,
  ),
  A(
    'parry100',
    'Parry, Parry, Quite Contrary',
    'How does your garden grow? Mostly with corpses.',
    'Parry 100 attacks',
    'magic-shield',
    25,
    (s) => cnt().parries || 0,
    100,
  ),
  A(
    'perfect',
    'Close Shave',
    'Closer than the barber ever gets.',
    'Roll through 25 attacks at the last moment',
    'dodge',
    15,
    (s) => s.perfects || 0,
    25,
  ),
  A(
    'clean',
    'Spotless Record',
    'Your mother would be proud. She cannot see this, though.',
    'Clear a wave without being hit',
    'check-mark',
    10,
    (s) => cnt().clean || 0,
  ),
  A(
    'clean10',
    'Clean Sweep',
    'Ten fights, zero scratches. The dodge button wants a raise.',
    'Clear 10 waves without being hit',
    'ace',
    25,
    (s) => cnt().clean || 0,
    10,
  ),
  A(
    'jars',
    'Pot Luck',
    'Nobody invited the jars.',
    'Break 100 jars, barrels and crates',
    'cube',
    10,
    (s) => s.broken || 0,
    100,
  ),
  A(
    't_warden',
    'Small Talk',
    'He asked if you come here often. You said yes.',
    'Talk to the Warden',
    'padlock',
    8,
    (s) => talked('warden'),
  ),
  A(
    't_merchant',
    'Final Sale, Final Answer',
    'No refunds on conversations either.',
    'Talk to Mags the Merchant',
    'price-tag',
    8,
    (s) => talked('merchant'),
  ),
  A(
    't_gary',
    'Standing Ovation',
    'Gary stood. You stood. A moment was had.',
    'Talk to Gary',
    'talk',
    8,
    (s) => talked('gary'),
  ),
  A(
    't_vendy',
    'Insert Coin, Receive Feelings',
    'Machine out of order. Emotionally.',
    'Talk to Vendy',
    'cash',
    8,
    (s) => talked('vendy'),
  ),
  A(
    't_goose',
    'Honk If You Listened',
    'Gerald gained a listener. Gerald wept.',
    'Talk to Gerald the goose',
    'wolf-howl',
    8,
    (s) => talked('goose'),
  ),
  A(
    't_brayden',
    'Follow, Like, Haunt',
    'Smash the subscribe button. Afterlife edition.',
    'Talk to Brayden the ghost',
    'ghost',
    8,
    (s) => talked('brayden'),
  ),
  A(
    'social',
    'Social Butterfly',
    'Six conversations. That is a whole weekend for some.',
    'Talk to all six visitors',
    'conversation',
    30,
    (s) => ['warden', 'merchant', 'gary', 'vendy', 'goose', 'brayden'].filter(talked).length,
    6,
  ),
  A(
    'costume',
    'Costume Party',
    'You have worn every hat. A few were skulls.',
    'Play every hero',
    'pointy-hat',
    40,
    (s) => Object.keys(cnt().played || {}).length,
    8,
  ),
  A(
    'w1',
    'Wave Goodbye',
    'Short wave. Hello, goodbye.',
    'Die in wave 1',
    'hourglass',
    10,
    (s) => cnt().w1 || 0,
  ),
  A(
    'curse',
    'Curses, Foiled Again',
    'He would have gotten away with it, too.',
    'Die while cursed',
    'cursed-star',
    10,
    (s) => cnt().curseDeaths || 0,
  ),
  A(
    'scrooge',
    'Penny Pincher',
    'Hoarding is not a build.',
    'Clear 5 waves in a row without spending XP',
    'coins',
    15,
    (s, r) => r.ns,
    5,
  ),
  A(
    'knock',
    'Knock Knock',
    'Who is there? Still you.',
    'Die 10 times',
    'coffin',
    10,
    (s) => cnt().deaths || 0,
    10,
  ),
  A(
    'door',
    'Revolving Door',
    'The door has your name on it now. Misspelled.',
    'Die 25 times',
    'back-forth',
    20,
    (s) => cnt().deaths || 0,
    25,
  ),
  A(
    'time',
    'Time Flies',
    'Ten minutes alive. Your longest relationship this year.',
    'Survive 10 minutes in one run',
    'stopwatch',
    15,
    (s, r) => Math.floor((G.time || 0) / 60),
    10,
  ),
  A(
    'altar',
    'Receipts, Please',
    'Keep it. The Altar certainly will.',
    'Buy a rank at the Blood Altar',
    'scroll-unfurled',
    10,
    (s) => cnt().bought || 0,
  ),
  A(
    'reset',
    'Turn It Off and On Again',
    'A classic for a reason.',
    'Factory reset the Blood Altar',
    'cycle',
    10,
    (s) => cnt().reset || 0,
  ),
  A(
    'encore',
    'Encore!',
    'The crowd demanded it. The crowd is you.',
    'Come back with Second Life',
    'heart-plus',
    15,
    (s) => cnt().encore || 0,
  ),
];
export const got = (id) => !!s.ach?.[id],
  count = () => LIST.filter((a) => got(a.id)).length,
  prog = (a) => Math.min(a.goal, a.get(s, R) || 0);

/* toast: stacks at the top, never pauses, never touches the boss bar */
let box;
const toasts = (a) => {
  if (!box) {
    box = document.createElement('div');
    box.id = 'acht';
    box.setAttribute('aria-live', 'polite');
    document.body.append(box);
  }
  const e = document.createElement('div');
  e.className = 'at';
  e.innerHTML = `${mi(a.ic)}<div><small>Achievement unlocked</small><b></b><span></span></div><em>+${a.r}</em>`;
  e.querySelector('b').textContent = a.n;
  e.querySelector('span').textContent = a.j;
  box.append(e);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => e.classList.add('out'), 5200);
  setTimeout(() => e.remove(), 5800);
};
let queue = [],
  qt = 0;
const pump = () => {
  if (qt || !queue.length) return;
  if (document.querySelector('.screen.on,body.talking')) {
    qt = setTimeout(() => {
      qt = 0;
      pump();
    }, 700);
    return;
  } // held while any menu, build or talk screen is open
  toasts(queue.shift());
  qt = setTimeout(() => {
    qt = 0;
    pump();
  }, 900);
};
function check() {
  let any = false;
  for (const a of LIST) {
    if (got(a.id)) continue;
    let v = 0;
    try {
      v = a.get(s, R) || 0;
    } catch {}
    if (v < a.goal) continue;
    (s.ach || (s.ach = {}))[a.id] = Date.now();
    s.receipts = (s.receipts || 0) + a.r;
    s.rcTotal = (s.rcTotal || 0) + a.r;
    R.unlocked.push({ id: a.id, n: a.n, r: a.r });
    queue.push(a);
    any = true;
    try {
      window.severed?.G?.rumble?.(0.2);
    } catch {}
  }
  if (any) {
    PR.store();
    pump();
  }
}

const weapon = () => (P.using && P.found ? P.found.id : null);
export function begin(hero) {
  R = fresh();
  R.hero = hero;
  sub('played')[hero] = 1;
  if (!hooked && G.onWave) {
    hooked = true;
    const o = G.onWave;
    G.onWave = (r) => {
      o(r);
      R.hit = false;
    };
  }
  check();
}
export function note(ev, d) {
  if (G.duel) return;
  const c = cnt();
  if (ev === 'kill') {
    R.kills++;
    const w = weapon() || 'hero';
    sub('wk')[w] = (c.wk[w] || 0) + 1;
    if (d?.boss) {
      R.bosses++;
      sub('bw')[w] = (c.bw[w] || 0) + 1;
    }
  } else if (ev === 'wave') {
    if (!R.hit) c.clean = (c.clean || 0) + 1;
    R.hit = false;
    R.ns++;
    const da = (G.aura || 0) - R.aura;
    if (da > 0) {
      c.aura = (c.aura || 0) + da;
      R.aura = G.aura;
    }
    c.lvl = Math.max(c.lvl || 0, P.lv || 0);
    PR.store();
  } else if (ev === 'level') {
    R.ns = 0;
    c.lvl = Math.max(c.lvl || 0, P.lv || 0);
  } else if (ev === 'hurt') R.hit = true;
  else if (ev === 'parry') c.parries = (c.parries || 0) + 1;
  else if (ev === 'chest') {
    c.chests = (c.chests || 0) + 1;
    if (d.tier >= 3) c.gold = (c.gold || 0) + 1;
    if (d.tier >= 4) c.legend = (c.legend || 0) + 1;
  } else if (ev === 'end') {
    const da = (G.aura || 0) - R.aura;
    if (da > 0) {
      c.aura = (c.aura || 0) + da;
      R.aura = G.aura;
    }
    if (d.kind === 'death') {
      c.deaths = (c.deaths || 0) + 1;
      if (d.round <= 1) c.w1 = (c.w1 || 0) + 1;
      if (P.ail?.curse > 0) c.curseDeaths = (c.curseDeaths || 0) + 1;
    }
    PR.store();
  } else if (ev === 'altar') {
    if (d === 'buy') c.bought = (c.bought || 0) + 1;
    else if (d === 'reset') c.reset = (c.reset || 0) + 1;
    else if (d === 'revive') c.encore = (c.encore || 0) + 1;
  }
  check();
}
export const ach = { note, begin, run: () => R, count, total: () => LIST.length };

/* the list screen: names always visible, the jokes and rules stay ??? until earned */
export function render(el) {
  const n = count();
  el.innerHTML = `<header><h2>Achievements</h2><p><b>${n}</b> / ${LIST.length} earned</p></header><div class="agrid">${LIST.map(
    (a) => {
      const ok = got(a.id),
        p = prog(a);
      return `<button class="acard${ok ? ' ok' : ''}" tabindex="0" aria-label="${a.n}: ${ok ? a.d : 'locked'}">${mi(ok ? a.ic : 'padlock')}<div><b>${a.n}</b><span>${ok ? a.j : '???'}</span><small>${ok ? a.d + ' · +' + a.r : a.goal > 1 ? `${p} / ${a.goal}` : '???'}</small></div></button>`;
    },
  ).join('')}</div>`;
}

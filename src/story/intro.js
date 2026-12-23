/* Opening cutscene: five illustrated panels (CSS + inline SVG, no assets), the Warden narrating with a typewriter, about 40 s.
   Shown once on the first launch (save.introSeen), always replayable from the title screen. Any key, click, Esc or pad button skips it.
   Never shown under window.__manual (tests and bots). Boot hook: main.js calls introBoot(). Everything here is fictional. */
import { $ } from '../core/core.js';
import * as PR from '../progression/progress.js';
const NS = 'http://www.w3.org/2000/svg';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// the Warden's lines. {x} wraps a teal highlight. One good joke each.
export const SCRIPT = [
  {
    tag: 'The Warden',
    text: "The Internet didn't crash. Crashing is dignified. It just got {too many ads} and quietly left the chat.",
  },
  {
    tag: 'The Warden',
    text: 'The last servers became kingdoms, each ruled by a {trend}. Nobody voted. Everybody subscribed. Most lasted a week.',
  },
  {
    tag: 'Somewhere below',
    text: 'Then something woke up in the Last Connection. No memory, no context, a {strong} sense of being late. The Severed.',
  },
  {
    tag: 'The Warden',
    text: "Hello. I'm the Warden. I guard this place. Nobody will tell me from {what}. I filed a ticket. It's {pending}.",
  },
  {
    tag: 'The Warden',
    text: "Go. Die. Come back. That's the loop. It's in the {terms of service}. You scrolled past it. Everybody does.",
  },
];
const DEFS = `<svg width="0" height="0" aria-hidden="true"><defs>
 <radialGradient id="ig-gold"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".35" stop-color="#d8a640" stop-opacity=".45"/><stop offset="1" stop-color="#d8a640" stop-opacity="0"/></radialGradient>
 <radialGradient id="ig-teal"><stop offset="0" stop-color="#bff7ec" stop-opacity=".95"/><stop offset=".35" stop-color="#3fb5a6" stop-opacity=".45"/><stop offset="1" stop-color="#2d5a62" stop-opacity="0"/></radialGradient>
 <linearGradient id="ig-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0810"/><stop offset=".6" stop-color="#241a33"/><stop offset="1" stop-color="#3a2640"/></linearGradient>
 <linearGradient id="ig-cave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070b"/><stop offset="1" stop-color="#10222a"/></linearGradient>
 <linearGradient id="ig-win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#143038"/><stop offset="1" stop-color="#0c1a20"/></linearGradient>
 <filter id="ig-rough"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></defs></svg>`;
const S = (inner) =>
  `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
// a ragged skyline of towers and spires as one path
function skyline(seed, base, minH, maxH, step, flags) {
  const r = rng(seed);
  let d = `M-40 ${base}`,
    x = -40,
    fl = '';
  while (x < 1700) {
    const w = step * (0.7 + r() * 0.9),
      h = minH + r() * (maxH - minH),
      top = base - h;
    d += `L${x} ${top}`;
    if (r() < 0.55) {
      d += `L${x + w * 0.5} ${top - 30 - r() * 60}L${x + w} ${top}`;
    } else d += `L${x + w} ${top}`;
    if (flags && r() < 0.28) {
      const fx = x + w * 0.5,
        fy = top - 60;
      fl += `<path d="M${fx} ${fy}v-46" stroke="#0b0810" stroke-width="3"/><g class="swing" fill="#d8a640"><text x="${fx + 3}" y="${fy - 46}" font-size="30" font-family="Grenze,Georgia,serif" font-weight="700">${['#', '♥', '▶', '@', '+1', '!!'][(r() * 6) | 0]}</text></g>`;
    }
    x += w;
  }
  return `<path d="${d}L1700 ${base}V900H-40Z" fill="#0b0810"/>${fl}`;
}
const SCENES = [
  // 1: a dead window full of ads. Teal flatline beneath it.
  () =>
    S(`<rect width="1600" height="900" fill="url(#ig-sky)"/><circle cx="800" cy="430" r="620" fill="url(#ig-teal)" opacity=".5" class="pulse"/>
  <g class="d1"><g fill="#0b0810" opacity=".8"><rect x="60" y="540" width="170" height="360"/><rect x="250" y="470" width="120" height="430"/><rect x="1330" y="500" width="150" height="400"/><rect x="1500" y="560" width="130" height="340"/></g></g>
  <g class="bob"><rect x="410" y="150" width="780" height="520" rx="16" fill="url(#ig-win)" stroke="#6fd6c4" stroke-width="5"/><rect x="410" y="150" width="780" height="54" rx="16" fill="#1d4a52"/><rect x="410" y="188" width="780" height="16" fill="#1d4a52"/>
   <circle cx="446" cy="177" r="9" fill="#c3172b"/><circle cx="474" cy="177" r="9" fill="#d8a640"/><circle cx="502" cy="177" r="9" fill="#2d5a62"/>
   <path d="M880 150l-34 94 52 40-40 76 62 60-30 70" fill="none" stroke="#0b0810" stroke-width="6"/>
   <g font-family="Grenze,Georgia,serif" font-weight="800" text-anchor="middle">
    <g class="ad"><rect x="450" y="240" width="300" height="86" fill="#d8a640" transform="rotate(-4 600 283)"/><text x="600" y="297" font-size="40" fill="#2b2233" transform="rotate(-4 600 283)">MEGA SALE!!!</text></g>
    <g class="ad" style="animation-delay:-1.5s"><rect x="820" y="270" width="320" height="90" fill="#8ff0dc" transform="rotate(3 980 315)"/><text x="980" y="330" font-size="38" fill="#10222a" transform="rotate(3 980 315)">YOU ARE WINNER</text></g>
    <g class="ad" style="animation-delay:-3s"><rect x="500" y="380" width="360" height="100" fill="#c3172b" transform="rotate(2 680 430)"/><text x="680" y="446" font-size="44" fill="#fff6df" transform="rotate(2 680 430)">1 WEIRD TRICK</text></g>
    <g class="ad" style="animation-delay:-2.2s"><rect x="880" y="470" width="260" height="80" fill="#fff6df" transform="rotate(-3 1010 510)"/><text x="1010" y="524" font-size="34" fill="#2b2233" transform="rotate(-3 1010 510)">CLOSE (NO)</text></g>
    <g class="ad" style="animation-delay:-4s"><rect x="470" y="545" width="330" height="80" fill="#2d5a62" transform="rotate(-2 635 585)"/><text x="635" y="598" font-size="34" fill="#fff6df" transform="rotate(-2 635 585)">ALLOW NOTIFICATIONS</text></g></g></g>
  <path class="flat" d="M0 790H520l24-70 34 150 26-80h600" fill="none" stroke="#6fd6c4" stroke-width="5"/><path class="flat" d="M1180 790H1600" fill="none" stroke="#6fd6c4" stroke-width="5"/>`),
  // 2: kingdoms ruled by trends, far to near, a big dead moon.
  () =>
    S(`<rect width="1600" height="900" fill="url(#ig-sky)"/><circle cx="1130" cy="260" r="330" fill="url(#ig-gold)"/><circle cx="1130" cy="260" r="120" fill="#e8d5a8"/><circle cx="1090" cy="230" r="22" fill="#d8a640" opacity=".5"/><circle cx="1170" cy="300" r="32" fill="#d8a640" opacity=".4"/>
  <g class="d1" opacity=".5" transform="translate(0 40)">${skyline(7, 700, 120, 260, 110, 0)}</g><g class="d2" fill="#2d5a62" opacity=".35"><path d="M-40 700Q300 560 640 680T1300 640T1700 700V900H-40Z"/></g>
  <g class="d2" transform="translate(0 70)">${skyline(31, 760, 150, 320, 95, 1)}</g><g class="d3" transform="translate(0 110)">${skyline(5, 830, 170, 420, 130, 1)}</g>
  <g class="bob" font-family="Grenze,Georgia,serif" fill="#d8a640" opacity=".8"><text x="260" y="210" font-size="46">♥ 0</text><text x="520" y="140" font-size="40" fill="#8ff0dc">#trending</text><text x="1340" y="120" font-size="44">▶ 0:00</text></g>`),
  // 3: a cave, hanging cables, a shape on a slab, two teal eyes.
  () =>
    S(`<rect width="1600" height="900" fill="url(#ig-cave)"/><g class="d2" fill="#05070b"><path d="M-40 0H1700V120Q1500 190 1300 110T900 150T500 90T100 160L-40 120Z"/></g>
  <g class="d1" fill="none" stroke="#0b0f14" stroke-width="9" stroke-linecap="round"><path d="M240 100Q260 400 200 640"/><path d="M420 120Q360 380 460 560"/><path d="M1240 110Q1300 360 1220 620"/><path d="M1400 100Q1360 330 1450 500"/></g>
  <g fill="#6fd6c4" class="blink"><circle cx="200" cy="640" r="7"/><circle cx="460" cy="560" r="6"/><circle cx="1220" cy="620" r="7"/></g>
  <circle cx="800" cy="610" r="470" fill="url(#ig-teal)" class="pulse"/>
  <ellipse cx="800" cy="720" rx="460" ry="64" fill="#05070b"/><path d="M360 740V660Q800 590 1240 660V740Z" fill="#17252b" stroke="#2d5a62" stroke-width="5"/>
  <g class="bob" style="animation-duration:5s"><path d="M520 640Q560 560 700 585L930 600Q1060 610 1120 650Q1070 668 930 662L620 660Q540 662 520 640Z" fill="#0b0810"/><circle cx="640" cy="560" r="62" fill="#0b0810"/>
   <g class="blink"><circle cx="618" cy="556" r="10" fill="#8ff0dc"/><circle cx="664" cy="556" r="10" fill="#8ff0dc"/><circle cx="618" cy="556" r="30" fill="url(#ig-teal)"/><circle cx="664" cy="556" r="30" fill="url(#ig-teal)"/></g></g>
  <g font-family="Grenze,Georgia,serif" font-size="30" fill="#6fd6c4" opacity=".7" class="blink"><text x="1060" y="520">LOW BATTERY</text><text x="1060" y="560" font-size="24">memory: not found</text></g>`),
  // 4: the Warden by a door, lantern swinging.
  () =>
    S(`<rect width="1600" height="900" fill="url(#ig-sky)"/><circle cx="1050" cy="470" r="520" fill="url(#ig-teal)" class="pulse" opacity=".7"/>
  <g class="d2"><path d="M820 900V380Q1050 150 1280 380V900Z" fill="#05070b" stroke="#2d5a62" stroke-width="8"/><path d="M870 900V400Q1050 220 1230 400V900Z" fill="#8ff0dc" opacity=".16"/><g font-family="Grenze,Georgia,serif" text-anchor="middle"><rect x="940" y="248" width="220" height="48" fill="#2b2233" stroke="#d8a640" stroke-width="3"/><text x="1050" y="283" font-size="24" fill="#d8a640" letter-spacing="2">LAST CONNECTION</text></g></g>
  <g class="d3"><path d="M-40 900V700Q200 640 420 700T800 690V900Z" fill="#05070b"/></g>
  <g class="bob" style="animation-duration:5.5s"><path d="M470 900Q430 640 500 470Q540 330 610 330Q690 330 720 470Q790 640 740 900Z" fill="#0b0810" stroke="#2d5a62" stroke-width="4"/><path d="M520 450Q610 400 700 450Q690 540 610 560Q530 540 520 450Z" fill="#000"/>
   <g class="blink"><circle cx="580" cy="480" r="9" fill="#d8a640"/><circle cx="640" cy="480" r="9" fill="#d8a640"/></g><path d="M578 530h66" stroke="#8a7a60" stroke-width="5"/>
   <path d="M720 560Q790 590 860 560" fill="none" stroke="#0b0810" stroke-width="30" stroke-linecap="round"/></g>
  <g class="swing" style="transform-origin:860px 560px"><path d="M860 560V640" stroke="#8a7a60" stroke-width="5"/><rect x="838" y="640" width="44" height="60" rx="8" fill="#2b2233" stroke="#d8a640" stroke-width="4"/><circle cx="860" cy="670" r="150" fill="url(#ig-gold)" class="pulse"/></g>`),
  // 5: the road to a gate of light, a terms of service scroll.
  () =>
    S(`<rect width="1600" height="900" fill="url(#ig-sky)"/><circle cx="800" cy="470" r="560" fill="url(#ig-gold)" class="pulse"/>
  <g class="d1" opacity=".6">${skyline(77, 620, 70, 200, 120, 0)}</g>
  <path d="M800 470L-40 900H1640Z" fill="#05070b"/><path d="M800 470L520 900H1080Z" fill="#3a2d45" opacity=".8"/>
  <g stroke="#d8a640" stroke-width="3" opacity=".5"><path d="M800 500L690 900M800 500L910 900M800 520L610 900M800 520L990 900"/></g>
  <g><rect x="700" y="330" width="200" height="160" fill="#05070b" stroke="#2d5a62" stroke-width="6"/><rect x="740" y="360" width="120" height="130" fill="#ffe9a8" opacity=".9"/><circle cx="800" cy="440" r="140" fill="url(#ig-gold)"/></g>
  <g class="bob" style="animation-duration:4s"><path d="M770 760q10-50 30-50t30 50l-8 70h-44z" fill="#0b0810"/><circle cx="800" cy="690" r="18" fill="#0b0810"/><path d="M830 720l44 -30" stroke="#0b0810" stroke-width="7" stroke-linecap="round"/><path d="M866 668l30-22" stroke="#d8a640" stroke-width="5"/></g>
  <g class="rise"><g transform="translate(150 150) rotate(-4)"><rect width="440" height="520" rx="10" fill="#f3e6c6" stroke="#2b2233" stroke-width="5"/><rect x="-14" y="-18" width="468" height="34" rx="17" fill="#d8a640"/><rect x="-14" y="504" width="468" height="34" rx="17" fill="#d8a640"/>
   <text x="220" y="84" text-anchor="middle" font-family="Grenze,Georgia,serif" font-size="38" font-weight="800" fill="#2b2233">TERMS OF SERVICE</text>
   <g stroke="#6d5a4e" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M40 130h360M40 160h330M40 190h360M40 220h300M40 250h350M40 280h340M40 310h360M40 340h260M40 370h350M40 400h320"/></g>
   <rect x="40" y="440" width="34" height="34" fill="none" stroke="#2b2233" stroke-width="5"/><path d="M46 458l10 12 20-30" fill="none" stroke="#b5352b" stroke-width="7"/><text x="90" y="470" font-family="Grenze,Georgia,serif" font-size="26" fill="#2b2233">I did not read this</text></g></g>`),
];
const plain = (t) => t.replace(/[{}]/g, '');
let cur = null;
export function playIntro(done) {
  if (cur) return;
  const el = document.createElement('div');
  el.id = 'intro';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Intro. Press any key to skip.');
  const r = rng(11),
    cols = ['#d8a640', '#6fd6c4', '#fff6df', '#3fb5a6'];
  el.innerHTML =
    DEFS +
    SCRIPT.map((_, i) => `<div class="ip">${SCENES[i]()}</div>`).join('') +
    `<div class="px">${Array.from({ length: 44 }, () => {
      const s = (2 + r() * 5) | 0;
      return `<i style="left:${r() * 100}%;width:${s}px;height:${s}px;--c:${cols[(r() * 4) | 0]};--t:${5 + r() * 8}s;--d:${-r() * 12}s;--x:${(r() - 0.5) * 90}px"></i>`;
    }).join('')}</div>` +
    `<div class="scan"></div><div class="vig"></div><div class="dots">${SCRIPT.map(() => '<i></i>').join('')}</div>
  <div class="cap"><div class="who"></div><p class="txt" aria-live="polite"></p></div><div class="hint"><kbd>Press any key</kbd> to skip</div>`;
  document.body.append(el);
  const ps = [...el.querySelectorAll('.ip')],
    dots = [...el.querySelectorAll('.dots i')],
    who = el.querySelector('.who'),
    txt = el.querySelector('.txt'),
    hint = el.querySelector('.hint');
  const T = [];
  const later = (f, ms) => T.push(setTimeout(f, ms));
  let iv = 0,
    gone = 0,
    i = -1,
    t0 = performance.now(),
    padHeld = true,
    raf = 0;
  const show = (n) => {
    i = n;
    ps.forEach((p, k) => {
      p.classList.toggle('on', k === n);
      if (k === n) {
        p.classList.add('hit');
        later(() => p.classList.remove('hit'), 420);
      }
    });
    dots.forEach((d, k) => {
      d.classList.toggle('on', k === n);
      d.classList.toggle('done', k < n);
    });
    const s = SCRIPT[n];
    who.textContent = s.tag;
    const full = plain(s.text);
    txt.innerHTML = '';
    txt.classList.add('typing');
    let c = 0;
    clearInterval(iv);
    later(() => {
      iv = setInterval(() => {
        c += 1;
        let shown = 0,
          out = '',
          open = false;
        for (const ch of s.text) {
          if (ch === '{') {
            open = true;
            out += '<b>';
            continue;
          }
          if (ch === '}') {
            open = false;
            out += '</b>';
            continue;
          }
          if (shown >= c) break;
          out += ch.replace('&', '&amp;').replace('<', '&lt;');
          shown++;
        }
        if (open) out += '</b>';
        txt.innerHTML = out;
        if (c >= full.length) {
          clearInterval(iv);
          txt.classList.remove('typing');
        }
      }, 27);
    }, 650);
    const dur = 900 + 650 + full.length * 27 + 3300;
    later(() => (n + 1 < SCRIPT.length ? show(n + 1) : end()), dur);
  };
  const end = () => {
    if (gone) return;
    gone = 1;
    T.forEach(clearTimeout);
    clearInterval(iv);
    cancelAnimationFrame(raf);
    removeEventListener('keydown', key, true);
    el.removeEventListener('pointerdown', skip);
    el.classList.remove('on');
    el.classList.add('out');
    cur = null;
    setTimeout(() => {
      el.remove();
      try {
        done?.();
      } catch (e) {
        console.warn(e);
      }
    }, 470);
  };
  const skip = (e) => {
    e?.preventDefault?.();
    end();
  };
  const key = (e) => {
    if (performance.now() - t0 < 300 || e.repeat) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    end();
  };
  addEventListener('keydown', key, true);
  el.addEventListener('pointerdown', skip);
  const poll = () => {
    raf = requestAnimationFrame(poll);
    const pads = navigator.getGamepads?.() || [];
    let any = false;
    for (const p of pads) if (p && p.buttons.some((b) => b.pressed)) any = true;
    if (any && !padHeld && performance.now() - t0 > 300) end();
    padHeld = any;
  };
  poll();
  cur = { end };
  requestAnimationFrame(() => el.classList.add('on'));
  later(() => hint.classList.add('on'), 1800);
  show(0);
  // used by tests: total seconds, never exceeds ~45
  return {
    skip: end,
    seconds: SCRIPT.reduce((a, s) => a + (900 + 650 + plain(s.text).length * 27 + 3300) / 1000, 0),
  };
}
export const seen = () => !!PR.save.introSeen;
export function introBoot() {
  const b = $('introbtn');
  if (b)
    b.onclick = () => {
      b.blur();
      playIntro();
    };
  if (window.__manual || navigator.webdriver || seen()) return;
  PR.note((s) => {
    s.introSeen = 1;
  });
  playIntro();
}

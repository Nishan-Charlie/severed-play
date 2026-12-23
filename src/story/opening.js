/* First run, first fight: a four-line comic exchange before the first hollow reaches you. Plays once per save (save.openingSeen).
   Needs no hook in the frame loop: it watches G on a timer and uses the talk screen (npcs.js script()). Never under window.__manual unless window.__forceOpening. */
import { G, P, L } from '../core/state.js';
import * as PR from '../progression/progress.js';
import { script } from './npcs.js';
import { wake } from '../enemies/enemies.js';
import { startTutorial } from './tutorial.js';
let PT = {};
import('./portraits.js').then(
  (m) => (PT = m),
  () => {},
);
const hexOf = (c) =>
    typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c || '#9aa0b8',
  allowed = () => !window.__manual || window.__forceOpening;
export const FOE = '#ff6a5a';
export function lines() {
  const h = P.hero || {},
    col = hexOf(h.color),
    art = PT.PORTRAIT?.['h_' + h.id] || PT.hoodFor?.(col) || '',
    foe = PT.PORTRAIT?.grunt || '',
    me = { name: h.name || 'You', title: h.title || '', color: col, portrait: art, side: 'l' },
    g = { name: 'Grunt', title: 'Extremely hollow', color: FOE, portrait: foe, side: 'r' };
  return [
    { ...me, text: 'Where am I?', pace: 1.3 },
    { ...g, text: 'Ehh....', pace: 1.9, dot: 16 },
    { ...me, text: 'Uh… who are you?', pace: 1.1 },
    { ...g, text: 'Ehhhhhhh......', pace: 1.9, dot: 16 },
    { ...g, text: 'KILL. KILL.', cls: 'kill', pace: 0.45, dot: 3 },
  ];
}
export function play() {
  return script(lines(), () => {
    PR.note((s) => {
      s.openingSeen = 1;
    });
    G.trauma = Math.max(G.trauma || 0, 0.95);
    G.punch = Math.max(G.punch || 0, 0.5);
    for (const e of L.enemies)
      if (!e.dead)
        try {
          wake(e);
          if (e.st === 'camp' || e.st === 'alert') e.st = 'idle';
        } catch {}
    startTutorial();
  });
}
let done = 0;
setInterval(() => {
  if (done || !allowed()) return;
  if (PR.save.openingSeen) {
    done = 1;
    return;
  }
  if (
    G.mode === 'play' &&
    !G.busy &&
    G.round === 1 &&
    P.st !== 'dead' &&
    P.hero &&
    L.enemies.some((e) => !e.dead)
  ) {
    done = 1;
    PR.note((s) => {
      s.openingSeen = 1;
    });
    play();
  }
}, 120);
// a new run (or the next hero) is another chance only if the first never played: reset the latch when the run changes
let run = -1;
setInterval(() => {
  if (run !== PR.save.runs) {
    run = PR.save.runs;
    if (!PR.save.openingSeen) done = 0;
  }
}, 500);

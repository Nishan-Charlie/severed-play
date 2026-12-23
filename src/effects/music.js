/* Original soundtrack, written for this game and performed live by the synthesiser below. No samples, no borrowed tunes.
   A fast chase in D minor: gallop bass, drums, arpeggio and lead. Layers join as the fight grows; bosses are faster and higher. */
import { audioCtx, musicBus, noiseBuf } from './fx.js';
const S = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 },
  hz = (n, t = 0) => {
    const m = /^([a-g])([#b]?)(\d)$/.exec(n);
    return (
      440 *
      2 ** ((S[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) - 69 + t) / 12)
    );
  };
const bars = (s) =>
  s
    .trim()
    .split('\n')
    .map((l) => l.trim().split(/\s+/));
const CH = {
  Dm: ['d2', 'd4', 'f4', 'a4'],
  Bb: ['bb1', 'd4', 'f4', 'bb4'],
  C: ['c2', 'e4', 'g4', 'c5'],
  F: ['f2', 'c4', 'f4', 'a4'],
  A: ['a1', 'c#4', 'e4', 'a4'],
  Gm: ['g1', 'd4', 'g4', 'bb4'],
  Em: ['e2', 'e4', 'g4', 'bb4'],
};
const PART = [
  {
    ch: 'Dm Dm Bb C Dm F C A'.split(' '),
    lead: bars(`
 d5 . a4 d5 . f5 . e5 d5 . a4 . c5 . d5 .
 f5 . e5 f5 . g5 . f5 e5 . d5 . c5 . a4 .
 d5 . bb4 d5 . f5 . g5 f5 . d5 . bb4 . d5 .
 e5 . c5 e5 . g5 . a5 g5 . e5 . d5 . e5 .
 a5 . f5 a5 . g5 . f5 g5 . f5 . e5 . d5 .
 c5 . a4 c5 . f5 . a5 g5 . f5 . e5 . f5 .
 g5 . e5 g5 . c5 . e5 d5 . e5 . g5 . e5 .
 c#5 . e5 a5 . g5 . e5 f5 . e5 . c#5 . a4 .`),
  },
  {
    ch: 'Gm Bb F C Gm Dm Em A'.split(' '),
    lead: bars(`
 g5 - - - bb5 - a5 - g5 - - - d5 - f5 -
 f5 - - - d5 - f5 - bb5 - - - a5 - g5 -
 a5 - - - f5 - c5 - f5 - g5 - a5 - - -
 g5 - - - e5 - g5 - c6 - - - bb5 - a5 -
 bb5 - a5 - g5 - d5 - g5 - a5 - bb5 - - -
 a5 - g5 - f5 - d5 - a4 - d5 - f5 - - -
 g5 - f5 - e5 - g5 - bb5 - g5 - e5 - - -
 a5 - - - e5 - c#5 - a5 a5 . a5 g5 . e5 .`),
  },
  {
    ch: 'Dm C Bb A Dm C Bb A'.split(' '),
    lead: bars(`
 d5 d5 . d5 . . f5 . a5 . . g5 . f5 . .
 e5 e5 . e5 . . g5 . c5 . . d5 . e5 . .
 d5 d5 . d5 . . f5 . bb5 . . a5 . f5 . .
 e5 . c#5 . e5 . a5 . g5 . e5 . c#5 . e5 .
 d6 . a5 . f5 . a5 . d6 . c6 . a5 . f5 .
 c6 . g5 . e5 . g5 . c6 . bb5 . g5 . e5 .
 bb5 . f5 . d5 . f5 . bb5 . a5 . f5 . d5 .
 a5 a5 . a5 . a5 . a5 a5 . g5 . e5 . c#5 .`),
  },
];
const ORDER = [0, 1, 0, 2];
let step = 0,
  at = 0,
  heat = 0;
function osc(type, f, t, d, g, cut, slide) {
  const ac = audioCtx(),
    o = ac.createOscillator(),
    v = ac.createGain(),
    l = ac.createBiquadFilter();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  l.type = 'lowpass';
  l.frequency.setValueAtTime(cut, t);
  l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + d);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(g, t + 0.006);
  v.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(l);
  l.connect(v);
  v.connect(musicBus());
  o.start(t);
  o.stop(t + d + 0.02);
}
function hiss(t, d, g, type, f) {
  const ac = audioCtx(),
    s = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    v = ac.createGain();
  s.buffer = noiseBuf();
  b.type = type;
  b.frequency.value = f;
  v.gain.setValueAtTime(g, t);
  v.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(b);
  b.connect(v);
  v.connect(musicBus());
  s.start(t, Math.random() * 0.6);
  s.stop(t + d);
}
/* mood: 0 calm, 1 fight, 2 crowded fight, 3 boss */
function play(i, t, mood, len) {
  const bar = Math.floor(i / 16) % 32,
    s = i % 16,
    p = PART[ORDER[Math.floor(bar / 8)]],
    b = bar % 8,
    c = CH[p.ch[b]],
    tr = mood === 3 ? 2 : 0,
    n = p.lead[b][s];
  if (mood === 0) {
    if (s % 2 === 0)
      osc('triangle', hz(c[1 + [0, 1, 2, 1, 2, 1, 0, 1][s / 2]], 0), t, 0.34, 0.12, 2200);
    if (s === 0) osc('sawtooth', hz(c[0]), t, len * 15, 0.05, 420);
    if (s % 8 === 4) hiss(t, 0.05, 0.03, 'highpass', 7000);
    if (b % 2 === 0 && n !== '.' && n !== '-' && s % 4 === 0)
      osc('triangle', hz(n), t, 0.5, 0.07, 2600);
    return;
  }
  // drums
  const kick = mood === 3 ? [0, 3, 4, 8, 10, 11, 12] : [0, 4, 8, 10, 12];
  if (kick.includes(s) && !(b === 7 && s > 11)) {
    osc('sine', 150, t, 0.17, 0.5, 900, 44);
    hiss(t, 0.02, 0.12, 'highpass', 2500);
  }
  if (s === 4 || s === 12 || (b === 7 && s >= 12 && mood > 1)) {
    hiss(t, 0.13, 0.25, 'bandpass', 1900);
    osc('triangle', 220, t, 0.09, 0.16, 1500, 130);
  }
  hiss(t, s % 4 === 2 ? 0.075 : 0.028, s % 4 === 2 ? 0.1 : 0.05, 'highpass', 8200);
  if (s === 0 && b === 0) hiss(t, 0.9, 0.13, 'highpass', 5200);
  if (mood > 1 && (s === 7 || s === 15)) osc('sine', 118, t, 0.14, 0.24, 700, 62);
  // gallop bass
  if (s % 4 !== 1)
    osc(
      'sawtooth',
      hz(c[0], tr) * (s % 8 === 6 ? 2 : 1),
      t,
      len * 1.05,
      0.19,
      mood === 3 ? 1100 : 760,
    );
  // arpeggio
  osc(
    'square',
    hz(c[1 + [0, 1, 2, 1][s % 4]], tr + (s % 8 > 3 ? 12 : 0)),
    t,
    len * 0.9,
    0.03,
    mood > 1 ? 3400 : 2300,
  );
  // lead, and a harmony once the field is crowded
  if (n !== '.' && n !== '-') {
    let d = 1;
    while (s + d < 16 && p.lead[b][s + d] === '-') d++;
    const f = hz(n, tr),
      L = Math.min(d * len * 1.25 + 0.05, 0.62);
    osc('sawtooth', f, t, L, 0.075, 3000);
    osc('square', f * 1.004, t, L, 0.035, 2600);
    if (mood > 1) osc('sawtooth', f / 2, t, L, 0.05, 1900);
  }
  if (s === 0)
    for (const q of [1, 2, 3]) osc('sawtooth', hz(c[q], tr - 12), t, len * 14, 0.022, 900);
}
const TRACKS = { calm: 'calm', battle: 'battle', boss: 'boss' },
  mbuf = {},
  mload = {};
let curTrack = null,
  curGain = null,
  curSrc = null,
  windOn = false;
function startWind(ac) {
  if (windOn) return;
  windOn = true;
  fetch('assets/sounds/wind.mp3')
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ac.decodeAudioData(b))
    .then((b) => {
      const s = ac.createBufferSource(),
        g = ac.createGain();
      s.buffer = b;
      s.loop = true;
      g.gain.value = 0.12;
      s.connect(g);
      g.connect(musicBus());
      s.start();
    })
    .catch(() => {});
}
function loadTrack(k) {
  if (mload[k]) return;
  mload[k] = 1;
  const ac = audioCtx();
  if (!ac) return;
  startWind(ac);
  fetch(`assets/music/${TRACKS[k]}.mp3`)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then((b) => ac.decodeAudioData(b))
    .then((b) => {
      mbuf[k] = b;
    })
    .catch(() => {});
}
function swapTrack(k, ac) {
  if (curTrack === k && curSrc) return;
  if (!mbuf[k]) {
    loadTrack(k);
    return;
  }
  const t = ac.currentTime;
  if (curGain && curSrc) {
    const g = curGain,
      s = curSrc;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.1);
    setTimeout(() => {
      try {
        s.stop();
      } catch {}
    }, 1200);
  }
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = mbuf[k];
  s.loop = true;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.55, t + 1.1);
  s.connect(g);
  g.connect(musicBus());
  s.start(t);
  curTrack = k;
  curSrc = s;
  curGain = g;
}
export function music(dt, fight, boss, crowd = 0) {
  const ac = audioCtx();
  if (!ac || ac.state !== 'running') return;
  heat = fight ? Math.min(1, heat + dt * 3) : Math.max(0, heat - dt * 0.35);
  const mood = boss ? 3 : heat > 0.12 ? (crowd > 9 ? 2 : 1) : 0,
    len = 60 / (boss ? 172 : mood ? 158 : 104) / 4;
  const k = mood === 3 ? 'boss' : mood > 0 ? 'battle' : 'calm';
  swapTrack(k, ac);
  if (curTrack === k && curSrc) return;
  if (at < ac.currentTime - 0.25) {
    at = ac.currentTime + 0.05;
  }
  while (at < ac.currentTime + 0.16) {
    play(step++, at, mood, len);
    at += len;
  }
}
export const _play = play; // used by the audio level test

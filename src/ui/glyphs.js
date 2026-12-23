// Input prompt glyphs: Xelu "Free Controller & Key Prompts" (CC0), assets/ui/prompts/. One <kbd class="gl"> per control, so it can be swapped live
const D = 'assets/ui/prompts/',
  e = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const XB = {
  A: 'a',
  B: 'b',
  X: 'x',
  Y: 'y',
  LB: 'lb',
  RB: 'rb',
  LT: 'lt',
  RT: 'rt',
  View: 'view',
  Menu: 'menu',
  LS: 'left_stick_click',
  RS: 'right_stick_click',
  Up: 'dpad_up',
  Down: 'dpad_down',
  Left: 'dpad_left',
  Right: 'dpad_right',
  'Left stick': 'left_stick',
  'Right stick': 'right_stick',
  'D-pad': 'dpad',
};
const PS = {
  A: 'cross',
  B: 'circle',
  X: 'square',
  Y: 'triangle',
  LB: 'l1',
  RB: 'r1',
  LT: 'l2',
  RT: 'r2',
  View: 'share',
  Menu: 'options',
  LS: 'left_stick_click',
  RS: 'right_stick_click',
  Up: 'dpad_up',
  Down: 'dpad_down',
  Left: 'dpad_left',
  Right: 'dpad_right',
  'Left stick': 'left_stick',
  'Right stick': 'right_stick',
  'D-pad': 'dpad',
};
const KB = {
  'Left click': 'mouse_left',
  'Right click': 'mouse_right',
  'Middle click': 'mouse_middle',
  Mouse: 'mouse_simple',
  Esc: 'esc',
  Tab: 'tab',
  Space: 'space',
  Shift: 'shift',
  Enter: 'enter',
  Ctrl: 'ctrl',
  Alt: 'alt',
  Up: 'arrow_up',
  Down: 'arrow_down',
  Left: 'arrow_left',
  Right: 'arrow_right',
};
const file = (k, t) =>
  k === 'kbm'
    ? KB[t] || (/^[a-z0-9]$/i.test(t) ? t.toLowerCase() : '')
    : (k === 'ps' ? PS : XB)[t] || '';
const img = (k, t) => {
  const f = file(k, t);
  return f
    ? `<img src="${D}${k === 'kbm' ? 'key' : k}_${f}.png" alt="${e(t)}" title="${e(t)}" draggable="false">`
    : e(t);
};
// kind: 'kbm' | 'xbox' | 'ps'. tok: a control name ('A', 'Left click', 'Q', 'WASD'). a: optional action id so refresh() can re-render it
export const glyphImg = (kind, tok, a) =>
  `<kbd class="gl ${kind}"${a ? ` data-a="${a}"` : ''}${tok ? '' : ' hidden'}>${tok === 'WASD' && kind === 'kbm' ? [...'WASD'].map((c) => img('kbm', c)).join('') : tok ? img(kind, tok) : ''}</kbd>`;

// Hades-style side portraits for the talking NPCs. Inline SVG, viewBox 400x520, facing RIGHT, bottom edge cut by the frame.
const I = '#2b2233';
const svg = (id, rim, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" preserveAspectRatio="xMidYMax meet"><defs><radialGradient id="g${id}" cx=".55" cy=".4" r=".6"><stop offset="0" stop-color="${rim}" stop-opacity=".45"/><stop offset="1" stop-color="${rim}" stop-opacity="0"/></radialGradient></defs><rect width="400" height="520" fill="url(#g${id})"/><g stroke="${I}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const rimL = (c, d, w = 5) =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".95"/>`;
const eyeW = (x, y, rx = 22, ry = 26, px = 7) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff"/><circle cx="${x + px}" cy="${y + 2}" r="${rx * 0.5}" fill="${I}" stroke="none"/><circle cx="${x + px + 4}" cy="${y - 5}" r="4" fill="#fff" stroke="none"/>`;

export const PORTRAIT = {
  warden: svg(
    'w',
    '#9fe3d8',
    `
<path d="M20 520 C30 400 90 350 160 340 L300 340 C360 360 390 430 392 520Z" fill="#4f6f73"/>
<path d="M20 520 C30 400 90 350 160 340 C150 400 130 470 120 520Z" fill="#3a5558" stroke="none"/>
<path d="M20 520 C30 400 90 350 160 340 L300 340 C360 360 390 430 392 520" fill="none"/>
<path d="M150 90 C150 30 230 10 290 50 C340 90 350 200 330 290 C320 330 300 350 260 360 L170 360 C130 340 120 250 130 170Z" fill="#5b8286"/>
<path d="M150 90 C150 30 230 10 290 50 C260 60 230 70 215 120 C205 190 215 290 235 355 L170 360 C130 340 120 250 130 170Z" fill="#46676b" stroke="none"/>
<path d="M200 150 C210 110 280 105 310 150 C335 210 330 280 300 320 C270 345 220 335 205 290 C195 240 195 190 200 150Z" fill="#14101a"/>
<ellipse cx="258" cy="215" rx="15" ry="9" fill="#e6fff8" stroke="none"/><ellipse cx="302" cy="215" rx="13" ry="8" fill="#e6fff8" stroke="none"/>
<path d="M236 190 L280 198 M284 200 L322 194" stroke="#e6fff8" stroke-width="5" fill="none" opacity=".7"/>
<path d="M255 275 L305 280" stroke="#3a5558" stroke-width="5" fill="none"/>
<path d="M160 350 C200 395 280 395 330 350" fill="none" stroke="#9a9aa3" stroke-width="6"/>
<circle cx="245" cy="400" r="22" fill="none" stroke="#6e6e78" stroke-width="9"/><path d="M245 420 L245 490" stroke="#6e6e78" stroke-width="12"/><path d="M245 460 H275 M245 482 H268" stroke="#6e6e78" stroke-width="10"/>
<path d="M330 420 C345 450 350 480 345 520" fill="#e6ddc6"/><path d="M330 420 C320 440 325 470 330 500" fill="none" stroke="#bfb497" stroke-width="5"/>
${rimL('#9fe3d8', 'M290 50 C340 90 350 200 330 290 C324 322 310 340 292 350')}${rimL('#9fe3d8', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  merchant: svg(
    'm',
    '#ffd24a',
    `
<path d="M6 330 C-5 230 40 150 120 150 L190 150 L205 420 L40 520 L6 520Z" fill="#7d5a3a"/>
<path d="M40 190 L130 170 M30 230 L120 215" stroke="#cfd6e2" stroke-width="12" fill="none"/>
<path d="M20 175 L-2 120 L22 112 L54 165Z" fill="#cdd5e0"/><path d="M62 160 L55 96 L82 94 L96 156Z" fill="#cdd5e0"/><path d="M104 152 L124 88 L146 98 L134 160Z" fill="#cdd5e0"/>
<rect x="14" y="170" width="150" height="22" rx="8" fill="#c9a04a"/>
<path d="M60 300 H150 M60 360 H150" stroke="#5a3b28" stroke-width="6" fill="none"/><rect x="70" y="280" width="46" height="46" rx="6" fill="#5a7a8a"/>
<path d="M120 520 C130 420 170 380 215 372 L330 372 C380 392 398 450 400 520Z" fill="#8a4a3a"/>
<path d="M150 410 h50 v40 h-50z" fill="#c9a04a" stroke-width="5"/><path d="M270 420 l40 8 l-6 44 l-40 -8z" fill="#5a7a8a" stroke-width="5"/>
<path d="M230 400 L260 380 L300 392" fill="#6b3a2e"/>
<rect x="245" y="320" width="60" height="62" rx="14" fill="#e0b896"/>
<ellipse cx="258" cy="220" rx="78" ry="105" fill="#f0c9a3"/>
<path d="M180 200 C190 130 250 105 300 130 C325 160 330 190 334 215 C300 170 240 160 184 214Z" fill="#6b3a2e" stroke-width="6"/>
<path d="M170 140 C190 85 280 70 330 125 L338 150 C280 118 220 118 175 160Z" fill="#b2523c"/><path d="M160 150 L350 160 C352 175 340 182 330 180 L170 172 C158 168 156 156 160 150Z" fill="#8a3a2e"/>
<circle cx="236" cy="228" r="34" fill="#fff9e0" fill-opacity=".5"/><circle cx="314" cy="228" r="31" fill="#fff9e0" fill-opacity=".5"/><path d="M270 226 H283" fill="none"/><path d="M336 224 L360 214" fill="none"/>
<circle cx="238" cy="230" r="9" fill="${I}" stroke="none"/><circle cx="316" cy="230" r="9" fill="${I}" stroke="none"/>
<path d="M222 210 L248 250 M236 200 L226 238" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>
<path d="M205 190 L252 204 M300 204 L338 188" fill="none" stroke="#6b3a2e" stroke-width="9"/>
<path d="M304 238 C314 256 312 268 300 272" fill="none" stroke-width="5"/>
<path d="M230 296 C260 330 310 322 334 288 C310 296 260 300 230 296Z" fill="#fff" stroke-width="6"/><rect x="282" y="298" width="12" height="14" rx="3" fill="#ffd24a" stroke-width="3"/><rect x="302" y="296" width="12" height="14" rx="3" fill="#ffd24a" stroke-width="3"/>
<path d="M232 292 C260 312 310 306 338 284" fill="none" stroke-width="5"/>
<path d="M240 318 C250 342 270 356 300 346 C310 330 306 312 296 320Z" fill="#6b3a2e" stroke-width="5"/>
${rimL('#ffd24a', 'M335 130 C346 180 340 250 316 320')}${rimL('#ffd24a', 'M398 470 C395 420 380 395 355 380', 4)}`,
  ),
  gary: svg(
    'y',
    '#ffe066',
    `
<path d="M40 520 C40 420 90 372 160 366 L300 366 C370 380 392 440 392 520Z" fill="#c9b48a"/>
<path d="M40 520 C40 420 90 372 160 366 C150 420 140 480 140 520Z" fill="#b09a70" stroke="none"/>
<path d="M170 366 C200 392 280 392 310 366" fill="#f0c9a0"/><path d="M200 520 V430 M230 430 h40" stroke="#8a6a4a" stroke-width="6" fill="none" opacity=".6"/>
<rect x="215" y="330" width="62" height="50" rx="14" fill="#f0c9a0"/>
<ellipse cx="248" cy="235" rx="104" ry="112" fill="#f0c9a0"/>
<ellipse cx="146" cy="245" rx="14" ry="26" fill="#e6b88c"/>
<path d="M140 220 C132 120 190 92 250 94 C320 96 362 140 350 210 C340 170 300 150 250 150 C200 150 160 170 140 220Z" fill="#7a5530"/>
<path d="M140 220 C132 120 190 92 250 94 C220 110 190 150 176 210Z" fill="#5f4224" stroke="none"/>
<path d="M200 150 H340" stroke="${I}" stroke-width="6" fill="none"/>
<ellipse cx="238" cy="238" rx="13" ry="17" fill="${I}" stroke="none"/><ellipse cx="308" cy="238" rx="13" ry="17" fill="${I}" stroke="none"/><circle cx="242" cy="232" r="4" fill="#fff" stroke="none"/><circle cx="312" cy="232" r="4" fill="#fff" stroke="none"/>
<path d="M214 204 H258 M286 204 H330" stroke="#5f4224" stroke-width="8" fill="none"/>
<path d="M276 248 C290 262 296 270 282 274" fill="none" stroke-width="5"/>
<path d="M224 288 C250 332 300 332 332 288 C300 306 254 306 224 288Z" fill="#fff"/>
<path d="M232 295 C260 312 296 312 324 295" fill="none" stroke-width="3"/>
<circle cx="214" cy="272" r="12" fill="#ff9a8a" stroke="none" opacity=".45"/><circle cx="340" cy="272" r="12" fill="#ff9a8a" stroke="none" opacity=".45"/>
<path d="M270 20 L284 20 L282 70 L272 70Z" fill="#ffe066"/><circle cx="277" cy="88" r="9" fill="#ffe066"/>
<path d="M270 20 L284 20 M268 24 L286 24" stroke="#fff6b0" stroke-width="3" fill="none" opacity=".8"/>
${rimL('#ffe066', 'M340 140 C360 170 360 210 350 250')}${rimL('#ffe066', 'M392 520 C390 450 372 400 340 378', 4)}`,
  ),
  vendy: svg(
    'v',
    '#ff6ad5',
    `
<path d="M70 520 V70 Q70 40 100 40 H340 Q380 40 380 80 V520Z" fill="#6a4a7a"/>
<path d="M70 520 V70 Q70 40 100 40 H120 V520Z" fill="#553a63" stroke="none"/>
<path d="M70 520 V70 Q70 40 100 40 H340 Q380 40 380 80 V520" fill="none"/>
<rect x="100" y="70" width="190" height="190" rx="14" fill="#1a1424"/><rect x="112" y="82" width="166" height="166" rx="8" fill="#37294a"/>
<path d="M130 100 L170 100 L120 160Z" fill="#fff" opacity=".12" stroke="none"/>
<path d="M200 82 L186 130 L214 150 L192 196 L210 248" fill="none" stroke="#1a1424" stroke-width="5"/>
<g stroke="none" fill="#5cff9a"><rect x="136" y="130" width="24" height="24"/><rect x="160" y="154" width="24" height="12" /><rect x="232" y="130" width="24" height="24"/><rect x="208" y="154" width="24" height="12"/></g>
<path d="M130 120 L158 112 M258 112 L236 120" fill="none" stroke="#5cff9a" stroke-width="7"/>
<path d="M140 206 L160 190 L180 206 L200 190 L220 206 L240 190 L256 206" fill="none" stroke="#ff6ad5" stroke-width="7"/>
<rect x="300" y="80" width="62" height="150" rx="10" fill="#2b2233"/><rect x="326" y="104" width="12" height="46" rx="4" fill="#ff6ad5" stroke-width="4"/><rect x="316" y="170" width="32" height="12" rx="4" fill="#5cff9a" stroke-width="4"/>
<rect x="100" y="280" width="260" height="120" rx="10" fill="#2b2233"/>
<g stroke-width="4"><rect x="112" y="292" width="54" height="40" rx="6" fill="#ff6ad5"/><rect x="176" y="292" width="54" height="40" rx="6" fill="#ffd24a"/><rect x="240" y="292" width="54" height="40" rx="6" fill="#22e6ff"/><rect x="304" y="292" width="44" height="40" rx="6" fill="#5cff9a"/><rect x="112" y="344" width="54" height="40" rx="6" fill="#5cff9a"/><rect x="176" y="344" width="54" height="40" rx="6" fill="#ff6ad5"/><rect x="240" y="344" width="54" height="40" rx="6" fill="#ffd24a"/><rect x="304" y="344" width="44" height="40" rx="6" fill="#22e6ff"/></g>
<rect x="100" y="420" width="260" height="70" rx="12" fill="#1a1424"/><rect x="130" y="440" width="200" height="30" rx="6" fill="#0c0810" stroke-width="5"/><path d="M135 455 H325" stroke="#ff6ad5" stroke-width="3" fill="none" opacity=".6"/>
<g transform="rotate(8 70 340)"><rect x="30" y="300" width="92" height="84" fill="#ffe066" stroke-width="5"/><path d="M42 326 H108 M42 346 H100 M42 366 H90" stroke="#2b2233" stroke-width="4" fill="none"/></g>
${rimL('#ff6ad5', 'M380 90 V500')}${rimL('#ff6ad5', 'M340 42 Q378 42 380 82', 5)}`,
  ),
  goose: svg(
    'o',
    '#ff9a3c',
    `
<path d="M80 520 C80 440 130 410 200 400 L330 400 C390 420 398 480 398 520Z" fill="#f5f0e6"/><path d="M80 520 C80 440 130 410 200 400 C190 450 180 490 180 520Z" fill="#d8d0c0" stroke="none"/>
<path d="M170 410 C150 330 160 250 205 210 L290 210 C300 280 290 350 300 405Z" fill="#f5f0e6"/>
<path d="M170 410 C150 330 160 250 205 210 C200 280 205 340 215 405Z" fill="#d8d0c0" stroke="none"/>
<ellipse cx="256" cy="140" rx="86" ry="82" fill="#f5f0e6"/>
<path d="M300 130 C340 120 392 130 396 152 C392 176 340 182 300 172Z" fill="#ff9a3c"/><path d="M300 160 C340 154 380 158 394 156" fill="none" stroke-width="4"/>
<path d="M330 128 l6 0 M342 130 l6 0" stroke-width="5" fill="none"/>
<path d="M222 110 C240 96 268 98 286 112 L286 140 L220 140Z" fill="#fff"/>
<path d="M222 126 C240 136 268 136 286 126 L286 142 C268 150 240 150 222 142Z" fill="#f5f0e6" stroke-width="5"/>
<circle cx="262" cy="128" r="10" fill="${I}" stroke="none"/><circle cx="265" cy="124" r="3" fill="#fff" stroke="none"/>
<path d="M216 100 L292 112" stroke="${I}" stroke-width="7" fill="none"/>
<path d="M170 140 C172 40 250 20 310 62" fill="none" stroke="${I}" stroke-width="16"/><path d="M170 140 C172 40 250 20 310 62" fill="none" stroke="#3a3040" stroke-width="7" stroke-linecap="butt"/>
<rect x="150" y="96" width="46" height="84" rx="20" fill="#ff6a2a"/><rect x="156" y="106" width="20" height="62" rx="10" fill="#ff9a3c" stroke="none"/>
<rect x="292" y="50" width="24" height="32" rx="10" fill="#ff6a2a" stroke-width="5"/>
<path d="M290 150 C320 200 330 260 300 300" fill="none" stroke="#ff9a3c" stroke-width="3" opacity="0"/>
<path d="M330 250 V420" stroke="#9a9aa3" stroke-width="14"/><path d="M330 250 V420" stroke="${I}" stroke-width="4" opacity=".4"/>
<rect x="296" y="196" width="68" height="104" rx="30" fill="#2b2233" stroke="#9a9aa3" stroke-width="7"/><path d="M308 220 H352 M308 240 H352 M308 260 H352" stroke="#9a9aa3" stroke-width="4" fill="none"/>
<path d="M250 420 C290 440 350 440 392 420" fill="none" stroke="#ff9a3c" stroke-width="0"/>
${rimL('#ff9a3c', 'M330 70 C346 110 330 160 306 190', 4)}${rimL('#ff9a3c', 'M398 520 C396 470 380 435 350 418', 4)}`,
  ),
  brayden: svg(
    'b',
    '#22e6ff',
    `
<g opacity=".78">
<circle cx="225" cy="160" r="130" fill="none" stroke="#22e6ff" stroke-width="26" opacity=".35" stroke-linejoin="round"/><circle cx="225" cy="160" r="130" fill="none" stroke="#e8fcff" stroke-width="12"/>
<path d="M60 520 C70 430 110 372 170 360 L300 360 C350 372 380 430 390 480 L360 520Z" fill="#a8dcf5"/><path d="M60 520 C70 430 110 372 170 360 C160 430 150 480 150 520Z" fill="#8fc8e8" stroke="none"/>
<path d="M210 372 L230 450 L260 372" fill="#5a7a9a" stroke-width="5"/>
<rect x="212" y="318" width="52" height="56" rx="14" fill="#9fd8f0"/>
<ellipse cx="236" cy="225" rx="82" ry="94" fill="#9fd8f0"/>
<ellipse cx="160" cy="236" rx="12" ry="22" fill="#8fc8e8"/>
<path d="M156 200 C150 110 210 80 262 90 C316 100 330 150 322 190 C290 150 220 150 156 200Z" fill="#f1f6ff"/><path d="M160 190 C130 178 92 188 88 202 C104 214 140 206 162 200Z" fill="#dce8f8"/>
<circle cx="258" cy="136" r="9" fill="#22e6ff" stroke="none"/><path d="M170 150 C200 118 250 112 300 130" fill="none" stroke="#c4d6ec" stroke-width="5"/>
${eyeW(236, 226, 21, 25, 7)}${eyeW(298, 226, 19, 24, 7)}
<path d="M210 192 L254 200 M282 198 L322 186" stroke="#5f7a8f" stroke-width="8" fill="none"/>
<path d="M276 240 C286 258 288 266 276 270" fill="none" stroke-width="5"/>
<path d="M232 286 C250 322 296 318 316 278 C288 296 256 296 232 286Z" fill="#fff"/><path d="M240 288 C262 300 292 298 308 284" fill="none" stroke-width="3"/>
<path d="M300 400 C340 380 370 330 366 280" fill="#a8dcf5"/><rect x="340" y="190" width="58" height="104" rx="12" fill="#2b2233" transform="rotate(10 368 242)"/><rect x="348" y="200" width="42" height="84" rx="6" fill="#22e6ff" stroke="none" transform="rotate(10 368 242)"/><circle cx="369" cy="190" r="5" fill="#fff" stroke="none"/>
<path d="M352 318 C346 300 344 290 346 280" fill="none"/>
<path d="M360 330 L350 262 L366 258 L380 322Z" fill="#9fd8f0" stroke-width="5"/><path d="M372 336 L384 264 L372 260 L362 330Z" fill="#9fd8f0" stroke-width="5"/>
<path d="M366 352 C360 372 340 380 320 380" fill="#9fd8f0"/>
</g>
${rimL('#22e6ff', 'M318 150 C334 190 322 240 300 300', 5)}`,
  ),
};
export const NPC_COLOR = {
  warden: '#9fe3d8',
  merchant: '#ffd24a',
  gary: '#ffe066',
  vendy: '#ff6ad5',
  goose: '#ff9a3c',
  brayden: '#22e6ff',
};

/* ── hero and foe busts for the scripted opening (src/opening.js) ── */
const SK = '#f0c9a0',
  BODY = 'M30 520 C40 410 100 370 170 360 L290 360 C350 375 385 440 392 520Z',
  NECK = '<path d="M200 318 L272 318 L278 376 L194 376Z" fill="#d9a97e"/>',
  HEAD = (sk = SK) =>
    `<path d="M162 232 C150 150 200 128 244 128 C300 128 328 170 322 232 C318 290 285 322 240 322 C195 322 168 290 162 232Z" fill="${sk}"/><ellipse cx="166" cy="240" rx="14" ry="22" fill="${sk}"/>`;
const huh = (x = 300) => `<ellipse cx="${x}" cy="284" rx="9" ry="11" fill="#7a2f3a"/>`;
const brow = (y = 190, tilt = 10) =>
  `<path d="M214 ${y + tilt} L262 ${y - tilt / 2}" fill="none" stroke-width="6"/><path d="M276 ${y - tilt / 2} L322 ${y + tilt}" fill="none" stroke-width="6"/>`;
export const hoodFor = (col = '#9aa0b8') =>
  svg(
    'hx',
    col,
    `
<path d="${BODY}" fill="#3a3550"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#2c2840" stroke="none"/>
<path d="M150 360 C180 400 290 402 330 360 L336 400 C290 436 190 436 146 400Z" fill="${col}"/>
<path d="M150 250 C140 120 210 80 270 96 C335 112 365 190 340 290 C330 330 300 350 272 360 L186 364 C158 330 152 290 150 250Z" fill="${col}"/>
<path d="M190 215 C196 170 280 160 322 200 C340 250 330 305 296 330 C250 345 205 320 192 280Z" fill="#14101a"/>
${eyeW(262, 236, 13, 17, 5)}${eyeW(304, 238, 11, 15, 5)}<path d="M246 214 L282 224 M292 226 L322 222" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>${huh(296).replace('284', '300')}
${rimL('#fff', 'M270 96 C335 112 365 190 340 290', 5)}`,
  );
Object.assign(PORTRAIT, {
  h_ren: svg(
    'hren',
    '#2fd0c0',
    `
<path d="${BODY}" fill="#33384f"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#262a3d" stroke="none"/>
<path d="M120 380 L330 520 M180 372 L380 520" stroke="#232738" stroke-width="10" fill="none"/>${NECK}${HEAD()}
<path d="M160 236 C146 130 200 100 250 104 C312 106 340 150 326 214 C314 178 292 160 262 160 C232 160 190 176 160 236Z" fill="#1d1a2a"/>
<path d="M170 140 L150 96 L196 124Z M214 112 L214 62 L250 108Z M264 108 L296 62 L304 118Z M306 122 L346 100 L334 150Z" fill="#1d1a2a"/>
<path d="M164 300 C200 332 280 338 322 300 L330 346 C282 376 200 376 160 346Z" fill="#2fd0c0"/><path d="M164 300 C180 340 200 380 214 400 L250 396 L232 340Z" fill="#26a89c"/>
${eyeW(246, 240, 16, 20, 6)}${eyeW(300, 240, 14, 18, 6)}${brow(206, -8)}${huh(318)}
<path d="M220 252 C222 270 220 280 218 286" fill="none" stroke="#c99a70" stroke-width="4"/>
${rimL('#2fd0c0', 'M250 104 C312 106 340 150 326 214', 5)}${rimL('#2fd0c0', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  h_isolde: svg(
    'hisolde',
    '#ffd05a',
    `
<path d="M150 200 C100 280 110 400 150 470 L260 380Z" fill="#e6c25e"/>
<path d="${BODY}" fill="#b9bfd0"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#8f96ab" stroke="none"/>
<path d="M40 430 C30 380 70 350 130 352 C150 380 150 420 100 450Z" fill="#ffd05a"/><path d="M300 370 C340 380 372 420 380 470 L330 460 C320 430 310 400 300 370Z" fill="#ffd05a"/>
<path d="M190 372 L240 440 L292 372" fill="none" stroke="#ffd05a" stroke-width="9"/>${NECK}${HEAD('#f5d3b0')}
<path d="M160 236 C146 128 200 100 252 104 C312 106 340 150 326 214 C318 176 296 150 262 148 C232 150 180 166 160 236Z" fill="#f1d27a"/>
<path d="M170 150 C190 120 290 112 322 160" fill="none" stroke="#ffd05a" stroke-width="9"/><path d="M246 118 L256 96 L266 118Z" fill="#ffd05a"/>
${eyeW(246, 240, 16, 19, 7)}${eyeW(300, 240, 14, 17, 7)}${brow(204, -12)}
<path d="M298 296 C306 294 316 296 322 300" fill="none" stroke="#a9524e" stroke-width="5"/>
${rimL('#ffd05a', 'M252 104 C312 106 340 150 326 214', 5)}${rimL('#ffd05a', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  h_kael: svg(
    'hkael',
    '#ffa040',
    `
<path d="${BODY}" fill="#4a3b2e"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#372b21" stroke="none"/>
<path d="M120 380 L350 520" stroke="#a8612a" stroke-width="16" fill="none"/><path d="M104 330 L84 250 L112 244 L134 322Z" fill="#8a5a30"/><path d="M92 250 L82 214 M104 247 L98 208" stroke="#ffa040" stroke-width="7" fill="none"/>${NECK}${HEAD('#d9a574')}
<path d="M148 250 C132 120 200 78 262 90 C336 104 366 190 338 270 C330 220 312 176 270 168 C226 162 178 186 166 262Z" fill="#e8742a"/>
<path d="M148 250 C132 120 200 78 262 90 C220 110 180 160 170 262Z" fill="#c25a1c" stroke="none"/>
<path d="M164 300 C200 336 280 340 326 300 L336 352 C284 384 196 384 160 352Z" fill="#e8742a"/>
${eyeW(248, 240, 15, 17, 6)}${eyeW(300, 240, 13, 15, 6)}${brow(208, -6)}${huh(314)}
<path d="M214 262 L234 266 M262 268 L290 266" stroke="#a9754a" stroke-width="4" fill="none"/>
${rimL('#ffa040', 'M262 90 C336 104 366 190 338 270', 5)}`,
  ),
  grunt: svg(
    'grunt',
    '#ff6a5a',
    `
<path d="${BODY}" fill="#6a5440"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#54402f" stroke="none"/>
<path d="M120 400 L150 430 M300 400 L270 450 M200 470 L230 440" stroke="#3a2c20" stroke-width="7" fill="none"/>
<path d="M205 316 L275 316 L282 376 L196 376Z" fill="#7d8a6e"/>
<path d="M150 250 C134 150 190 126 246 130 C312 134 346 180 336 252 C330 318 290 336 244 336 C196 336 156 316 150 250Z" fill="#8e9c7e"/>
<ellipse cx="152" cy="250" rx="16" ry="26" fill="#8e9c7e"/>
<path d="M146 214 C140 130 200 90 262 98 C324 108 352 160 338 208 C318 168 280 150 240 152 C196 154 160 176 146 214Z" fill="#5d5f6e"/>
<path d="M156 160 L336 168" stroke="#454757" stroke-width="7" fill="none"/><path d="M262 98 L252 70 L282 102Z" fill="#454757"/><path d="M200 112 L260 124 L224 170Z" fill="#7a7c8c" stroke="none" opacity=".55"/>
<ellipse cx="226" cy="226" rx="24" ry="28" fill="#1a1420"/><ellipse cx="298" cy="224" rx="22" ry="26" fill="#1a1420"/>
<circle cx="234" cy="234" r="6" fill="#fff" stroke="none"/><circle cx="294" cy="214" r="6" fill="#fff" stroke="none"/><circle cx="237" cy="238" r="2.6" fill="${I}" stroke="none"/><circle cx="296" cy="212" r="2.6" fill="${I}" stroke="none"/>
<path d="M200 190 L246 202 M276 196 L322 186" stroke-width="7" fill="none"/>
<path d="M232 280 C250 270 292 274 306 286 C312 312 294 334 266 334 C238 334 224 308 232 280Z" fill="#3a1e26"/>
<path d="M244 282 L250 296 L258 283 M278 280 L284 292 L292 282" fill="#f2ecd2" stroke-width="4"/>
<path d="M270 330 C274 352 262 366 268 388 C270 398 282 396 280 384 C276 366 290 350 284 328Z" fill="#bfeaf0" stroke-width="5"/>
${rimL('#ff6a5a', 'M262 98 C324 108 352 160 338 208', 5)}${rimL('#ff6a5a', 'M336 252 C330 318 300 334 270 336', 4)}`,
  ),
});

/* ── the four good streamers: Mo, Patty, Grandma Glitch, Dex ── */
Object.assign(NPC_COLOR, { mo: '#f2a98a', patty: '#6f8cff', gran: '#c9a6ff', dex: '#4fe0b0' });
const lid = (x, y, w = 26) =>
  `<path d="M${x - w / 2} ${y} Q${x} ${y - 14} ${x + w / 2} ${y}" fill="none" stroke-width="6"/>`;
Object.assign(PORTRAIT, {
  mo: svg(
    'mo',
    '#f2a98a',
    `
<path d="${BODY}" fill="#7f9f7a"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#668564" stroke="none"/>
<path d="M196 372 L236 520 M300 366 L272 520" stroke="#e8d9b0" stroke-width="12" fill="none"/><circle cx="236" cy="452" r="8" fill="#e8d9b0" stroke-width="4"/><circle cx="240" cy="486" r="8" fill="#e8d9b0" stroke-width="4"/>
<path d="M200 316 L272 316 L278 376 L194 376Z" fill="#9a6a48"/>${HEAD('#b9805a')}
<path d="M146 236 C134 110 200 70 252 74 C312 78 350 132 330 232 C300 192 196 188 146 236Z" fill="#f4e7c8"/>
<path d="M148 214 C200 170 296 172 330 212" fill="none" stroke="#e08a6a" stroke-width="16"/><path d="M152 190 C200 150 300 150 326 188" fill="none" stroke="#e8d9b0" stroke-width="5" opacity=".8"/>
<circle cx="250" cy="70" r="24" fill="#e08a6a"/><path d="M236 62 L262 78 M262 62 L238 80" stroke="#c46a4a" stroke-width="4" fill="none"/>
<path d="M222 246 Q246 226 270 246" fill="none" stroke-width="7"/><path d="M286 246 Q306 228 326 246" fill="none" stroke-width="7"/>
<path d="M198 214 L236 208 M290 206 L326 212" fill="none" stroke="#6a4630" stroke-width="7"/>
<path d="M244 298 C268 314 300 312 316 292" fill="none" stroke-width="6"/><circle cx="214" cy="274" r="13" fill="#f2a98a" stroke="none" opacity=".5"/><circle cx="336" cy="272" r="13" fill="#f2a98a" stroke="none" opacity=".5"/>
<path d="M290 440 L360 440 L354 520 L296 520Z" fill="#f4e7c8" stroke-width="6"/><path d="M360 458 C392 456 392 500 356 500" fill="none" stroke-width="8"/><path d="M296 470 H356" stroke="#e08a6a" stroke-width="10" fill="none"/>
<path d="M312 428 C298 408 330 398 316 374 M338 428 C324 408 356 398 342 374" fill="none" stroke="#fff" stroke-width="6" opacity=".7"/>
${rimL('#f2a98a', 'M252 74 C312 78 350 132 330 232')}${rimL('#f2a98a', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  patty: svg(
    'pt',
    '#6f8cff',
    `
<path d="${BODY}" fill="#4a63d8"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#3a4eb4" stroke="none"/>
<path d="M230 372 L214 520 M262 372 L286 520" stroke="#ffe94a" stroke-width="10" fill="none"/><path d="M120 430 H340" stroke="#fff" stroke-width="7" fill="none" opacity=".65"/>
${NECK}${HEAD('#f3c7a4')}
<path d="M154 238 C140 120 200 94 252 98 C312 100 346 148 326 222 C310 176 280 160 248 162 C206 164 170 190 154 238Z" fill="#2a2f6e"/>
<circle cx="170" cy="112" r="34" fill="#2a2f6e"/><circle cx="318" cy="94" r="38" fill="#2a2f6e"/><path d="M146 196 C196 164 300 160 332 196" fill="none" stroke="#ffe94a" stroke-width="14"/>
<path d="M164 214 L338 206 L330 232 L170 242Z" fill="#6aff7a" fill-opacity=".85" stroke-width="5"/><path d="M190 224 L240 222" stroke="#fff" stroke-width="5" opacity=".7" fill="none"/>
${eyeW(244, 256, 15, 19, 7)}${eyeW(298, 254, 13, 17, 7)}
<path d="M214 232 L252 222 M286 222 L324 230" fill="none" stroke="#2a2f6e" stroke-width="6"/>
<path d="M230 292 C256 340 306 338 330 294 C300 308 260 308 230 292Z" fill="#fff" stroke-width="6"/><path d="M240 306 H320" stroke="${I}" stroke-width="3" fill="none"/>
<circle cx="338" cy="268" r="12" fill="#ff7ab0" stroke="none" opacity=".5"/>
<circle cx="318" cy="440" r="56" fill="#ffe94a" stroke-width="7"/><circle cx="318" cy="440" r="40" fill="#fff" stroke-width="5"/><path d="M318 440 V412 M318 440 L338 450" stroke="${I}" stroke-width="6" fill="none"/><rect x="306" y="372" width="24" height="18" rx="4" fill="#ffe94a" stroke-width="5"/>
<path d="M232 416 L312 404 M240 456 L302 456" stroke="${I}" stroke-width="2" fill="none" opacity="0"/>
${rimL('#6f8cff', 'M252 98 C312 100 346 148 326 222')}${rimL('#6f8cff', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  gran: svg(
    'gr',
    '#c9a6ff',
    `
<path d="${BODY}" fill="#8b6bb8"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#6f5496" stroke="none"/>
<path d="M200 372 L236 520 M290 366 L262 520" stroke="#e6d8ff" stroke-width="10" fill="none"/><path d="M160 440 H200 M310 440 H350" stroke="#e6d8ff" stroke-width="6" fill="none" opacity=".6"/>
<path d="M200 316 L272 316 L278 376 L194 376Z" fill="#e2c3a5"/>${HEAD('#efd2b8')}
<path d="M154 240 C136 124 196 92 252 94 C316 96 346 150 328 232 C316 186 286 162 248 162 C206 162 168 190 154 240Z" fill="#e8e8f4"/><circle cx="168" cy="108" r="40" fill="#e8e8f4"/><path d="M150 160 C170 120 220 100 250 100" fill="none" stroke="#c4c4d8" stroke-width="5"/>
<path d="M164 232 C140 170 188 130 252 128 C316 128 344 168 336 224" fill="none" stroke="#18d6c6" stroke-width="10"/><path d="M330 214 C346 240 332 270 296 300 L276 312" fill="none" stroke="#18d6c6" stroke-width="7"/><circle cx="268" cy="316" r="9" fill="#18d6c6" stroke-width="4"/>
<circle cx="240" cy="246" r="28" fill="#fff" fill-opacity=".3" stroke-width="6"/><circle cx="304" cy="244" r="26" fill="#fff" fill-opacity=".3" stroke-width="6"/><path d="M268 246 H278" fill="none" stroke-width="6"/><path d="M212 240 L168 228 M330 240 L346 232" fill="none" stroke-width="5"/>
<circle cx="244" cy="250" r="7" fill="${I}" stroke="none"/><circle cx="308" cy="248" r="7" fill="${I}" stroke="none"/><circle cx="247" cy="246" r="2.5" fill="#fff" stroke="none"/>
<path d="M214 214 L260 206 M290 204 L330 214" fill="none" stroke="#b6b6c8" stroke-width="7"/>
<path d="M238 296 C262 322 306 316 322 288" fill="none" stroke-width="6"/><path d="M322 288 C326 282 332 280 336 282" fill="none" stroke-width="5"/><path d="M200 272 C204 280 204 288 200 294 M340 270 C336 280 336 288 340 296" fill="none" stroke="#c9a88a" stroke-width="3"/>
<rect x="232" y="418" width="120" height="58" rx="26" fill="#2b2f4a" stroke-width="6"/><circle cx="262" cy="446" r="11" fill="#c9a6ff" stroke-width="4"/><circle cx="318" cy="436" r="7" fill="#ff5ec4" stroke="none"/><circle cx="332" cy="450" r="7" fill="#18d6c6" stroke="none"/><circle cx="304" cy="450" r="7" fill="#ffe94a" stroke="none"/>
<rect x="40" y="130" width="36" height="12" fill="#ff5ec4" stroke="none"/><rect x="60" y="150" width="46" height="10" fill="#18d6c6" stroke="none"/><rect x="354" y="320" width="30" height="10" fill="#18d6c6" stroke="none"/><rect x="340" y="336" width="40" height="8" fill="#ff5ec4" stroke="none"/><rect x="26" y="300" width="22" height="22" fill="#c9a6ff" stroke="none" opacity=".6"/>
${rimL('#c9a6ff', 'M252 94 C316 96 346 150 328 232')}${rimL('#c9a6ff', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  dex: svg(
    'dx',
    '#4fe0b0',
    `
<path d="${BODY}" fill="#4a6a5a"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#385046" stroke="none"/>
<path d="M120 420 L350 470" stroke="#8a5a30" stroke-width="22" fill="none"/><rect x="214" y="438" width="34" height="34" rx="6" fill="#d8a640" stroke-width="5"/><rect x="262" y="448" width="26" height="40" rx="5" fill="#b7bcc7" stroke-width="5"/>
${NECK}${HEAD('#d9a574')}
<path d="M148 244 C130 130 198 90 262 96 C330 104 362 180 336 250 C326 206 300 170 262 168 C216 166 170 196 148 244Z" fill="#e8742a"/>
<path d="M164 130 L132 84 L184 112Z M214 104 L206 54 L250 98Z M268 98 L300 52 L312 106Z M312 112 L360 92 L340 150Z" fill="#e8742a"/>
<path d="M154 208 C200 170 300 168 340 206" fill="none" stroke="#2b2233" stroke-width="12"/><circle cx="226" cy="190" r="34" fill="#4fe0b0" fill-opacity=".9" stroke-width="7"/><circle cx="296" cy="188" r="30" fill="#4fe0b0" fill-opacity=".9" stroke-width="7"/><path d="M212 178 L232 172 M284 176 L300 172" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>
${eyeW(248, 246, 14, 18, 7)}${eyeW(300, 244, 12, 16, 7)}
<path d="M216 224 L258 232 M292 230 L328 220" fill="none" stroke="#e8742a" stroke-width="8"/>
<circle cx="276" cy="268" r="3" fill="#c28a5c" stroke="none"/><circle cx="288" cy="272" r="3" fill="#c28a5c" stroke="none"/><circle cx="264" cy="272" r="3" fill="#c28a5c" stroke="none"/>
<path d="M232 292 C258 332 306 326 330 288 C300 304 260 304 232 292Z" fill="#fff" stroke-width="6"/>
<path d="M316 410 L360 330" stroke="#9a9aa3" stroke-width="16" fill="none"/><circle cx="364" cy="318" r="22" fill="none" stroke="#9a9aa3" stroke-width="12"/><path d="M364 296 V340" stroke="${I}" stroke-width="3" fill="none"/>
${rimL('#4fe0b0', 'M262 96 C330 104 362 180 336 250')}${rimL('#4fe0b0', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
});

/* ── Act I bosses (src/enemies.js): Reactor Rex, the Golden Idol, and the final mask. Original parodies, no real person. ── */
Object.assign(NPC_COLOR, { rex: '#ff5ec4', idol: '#ffc23a', thumb: '#ffd35a' });
const lens = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#14101a" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${r * 0.68}" fill="#2a5a8a" stroke="#0c0a12" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r * 0.34}" fill="#0c0a12" stroke="none"/><circle cx="${x + r * 0.28}" cy="${y - r * 0.3}" r="${r * 0.18}" fill="#eaf6ff" stroke="none"/>`;
Object.assign(PORTRAIT, {
  rex: svg(
    'rex',
    '#ff5ec4',
    `
<path d="${BODY}" fill="#e03a8a"/><path d="M30 520 C40 410 100 370 170 360 C160 420 140 480 130 520Z" fill="#b82a70" stroke="none"/>
<path d="M150 360 C190 410 290 410 330 362 L338 396 C292 440 186 440 144 396Z" fill="#2b2233"/><text x="232" y="486" font-family="Impact,Arial Black,sans-serif" font-size="46" fill="#fff" stroke="none" text-anchor="middle">REACT</text>
${NECK}${HEAD('#f2c29a')}
<path d="M150 232 C130 150 170 96 236 92 C300 88 340 130 334 210 L318 176 L306 206 L292 168 L274 200 L262 160 L244 196 L232 156 L212 192 L198 160 L184 200 L170 172Z" fill="#7aff6a"/>
<path d="M150 214 C140 120 330 100 336 214" fill="none" stroke="#2b2233" stroke-width="16"/><rect x="132" y="206" width="44" height="70" rx="18" fill="#2b2233"/><rect x="318" y="200" width="40" height="66" rx="16" fill="#2b2233"/><circle cx="154" cy="240" r="10" fill="#22e6ff" stroke="none"/>
<path d="M338 256 C372 280 368 316 330 318" fill="none" stroke="#2b2233" stroke-width="9"/><circle cx="326" cy="318" r="12" fill="#ff5ec4" stroke-width="5"/>
${eyeW(236, 234, 24, 30, 4)}${eyeW(296, 232, 21, 27, 4)}
<path d="M208 192 L252 182 M278 180 L320 190" fill="none" stroke="#3a8a2a" stroke-width="8"/>
<ellipse cx="266" cy="292" rx="22" ry="27" fill="#7a2f3a" stroke-width="6"/><ellipse cx="266" cy="302" rx="11" ry="9" fill="#ff8a9a" stroke="none"/>
<circle cx="214" cy="272" r="12" fill="#ff7ab0" stroke="none" opacity=".5"/>
<path d="M60 90 h70 v40 h-50 l-14 14 v-14 h-6z" fill="#fff" stroke-width="5"/><text x="95" y="118" font-family="Arial Black,sans-serif" font-size="20" fill="#e03a8a" stroke="none" text-anchor="middle">OMG</text>
<circle cx="48" cy="160" r="9" fill="#ff3a3a" stroke="none"/><text x="64" y="167" font-family="Arial Black,sans-serif" font-size="18" fill="#ff3a3a" stroke="none">LIVE</text>
${rimL('#ff5ec4', 'M236 92 C300 88 340 130 334 210')}${rimL('#ff5ec4', 'M392 520 C390 450 365 395 340 372', 4)}`,
  ),
  idol: svg(
    'idol',
    '#ffc23a',
    `
<path d="M10 520 C20 400 90 340 170 330 L300 330 C370 350 396 430 398 520Z" fill="#c8901e"/><path d="M10 520 C20 400 90 340 170 330 C150 410 130 470 120 520Z" fill="#9a6a12" stroke="none"/>
${[
  [90, 430, 0.9],
  [170, 470, 1],
  [260, 440, 0.85],
  [330, 480, 0.9],
  [60, 500, 0.7],
]
  .map(
    ([x, y, k]) =>
      `<g transform="translate(${x} ${y}) scale(${k})"><ellipse rx="40" ry="48" fill="#ffd76a" stroke-width="6"/><ellipse cx="-14" cy="-8" rx="8" ry="6" fill="#2b2233" stroke="none"/><ellipse cx="14" cy="-8" rx="8" ry="6" fill="#2b2233" stroke="none"/><path d="M-16 18 Q0 30 16 18" fill="none" stroke-width="5"/></g>`,
  )
  .join('')}
${[0, 1, 2, 3, 4, 5, 6]
  .map((i) => {
    const a = -2.6 + i * 0.42,
      x = 245 + Math.cos(a) * 175,
      y = 210 + Math.sin(a) * 120;
    return `<rect x="${x - 26}" y="${y - 16}" width="52" height="32" rx="4" fill="${['#ff4a4a', '#4a8aff', '#ffe94a', '#4fe0b0', '#ff5ec4', '#ff8a2a', '#c9a6ff'][i]}" stroke-width="5"/><circle cx="${x - 8}" cy="${y}" r="7" fill="#fff" stroke="none"/><path d="M${x + 4} ${y - 6} l14 6 l-14 6z" fill="#fff" stroke="none"/>`;
  })
  .join('')}
<path d="M160 230 C150 140 200 100 250 100 C310 100 344 150 336 232 C330 300 296 336 248 336 C200 336 166 300 160 230Z" fill="#ffc23a"/>
<path d="M160 230 C150 140 200 100 250 100 C220 120 200 160 200 230 C200 290 220 320 248 336 C200 336 166 300 160 230Z" fill="#d99a1e" stroke="none"/>
<path d="M180 160 L220 130 L250 150 L290 128 L326 162" fill="none" stroke="#9a6a12" stroke-width="5"/><path d="M178 262 L214 250 M300 250 L332 264 M246 196 L250 236" fill="none" stroke="#9a6a12" stroke-width="5"/>
${lens(226, 214, 30)}${lens(296, 212, 27)}
<path d="M216 286 L300 286 L292 304 L224 304Z" fill="#2b2233"/><path d="M228 286 V304 M244 286 V304 M260 286 V304 M276 286 V304" stroke="#ffd76a" stroke-width="4"/>
${rimL('#fff2b0', 'M250 100 C310 100 344 150 336 232')}${rimL('#fff2b0', 'M398 520 C396 450 370 380 330 352', 4)}`,
  ),
  thumb: svg(
    'thumb',
    '#ffd35a',
    `
<path d="M70 120 C70 40 330 40 336 130 C350 250 320 400 204 430 C90 400 56 250 70 120Z" fill="#ffd35a"/><path d="M70 120 C70 40 150 46 170 60 C120 120 110 300 204 430 C90 400 56 250 70 120Z" fill="#e0a82a" stroke="none"/>
<path d="M104 120 L150 92 L184 112 M222 112 L262 90 L306 118" fill="none" stroke-width="10"/>
${eyeW(150, 170, 34, 38, 3)}${eyeW(258, 170, 32, 36, 3)}
<path d="M110 250 C130 350 280 350 300 250 Z" fill="#7a2f3a" stroke-width="8"/><path d="M114 254 L296 254 L290 284 L120 284Z" fill="#fff" stroke-width="5"/><path d="M144 254 V284 M174 254 V284 M204 254 V284 M234 254 V284 M264 254 V284" stroke="#d8c8b0" stroke-width="4"/><path d="M150 320 Q204 300 258 320" fill="#ff8a9a" stroke="none"/>
<circle cx="96" cy="222" r="16" fill="#ff8a6a" stroke="none" opacity=".6"/><circle cx="312" cy="222" r="16" fill="#ff8a6a" stroke="none" opacity=".6"/>
<circle cx="330" cy="330" r="52" fill="none" stroke="#ff2a2a" stroke-width="10"/><path d="M372 470 L344 392 L322 414 L354 470Z M310 380 L360 380 L334 412Z" fill="#ff2a2a" stroke="#ff2a2a" stroke-width="4"/>
<path d="M120 470 L150 452 L180 474 L214 448 L248 476 L280 452" fill="none" stroke="#c8901e" stroke-width="6" opacity=".7"/>
${rimL('#fff6c0', 'M336 130 C350 250 320 400 204 430', 6)}`,
  ),
});

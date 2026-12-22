// Hades-style side portraits for the talking NPCs. Inline SVG, viewBox 400x520, facing RIGHT, bottom edge cut by the frame.
const I='#2b2233';
const svg=(id,rim,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520" preserveAspectRatio="xMidYMax meet"><defs><radialGradient id="g${id}" cx=".55" cy=".4" r=".6"><stop offset="0" stop-color="${rim}" stop-opacity=".45"/><stop offset="1" stop-color="${rim}" stop-opacity="0"/></radialGradient></defs><rect width="400" height="520" fill="url(#g${id})"/><g stroke="${I}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const rimL=(c,d,w=5)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity=".95"/>`;
const eyeW=(x,y,rx=22,ry=26,px=7)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff"/><circle cx="${x+px}" cy="${y+2}" r="${rx*.5}" fill="${I}" stroke="none"/><circle cx="${x+px+4}" cy="${y-5}" r="4" fill="#fff" stroke="none"/>`;

export const PORTRAIT={
warden:svg('w','#9fe3d8',`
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
${rimL('#9fe3d8','M290 50 C340 90 350 200 330 290 C324 322 310 340 292 350')}${rimL('#9fe3d8','M392 520 C390 450 365 395 340 372',4)}`),
merchant:svg('m','#ffd24a',`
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
${rimL('#ffd24a','M335 130 C346 180 340 250 316 320')}${rimL('#ffd24a','M398 470 C395 420 380 395 355 380',4)}`),
gary:svg('y','#ffe066',`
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
${rimL('#ffe066','M340 140 C360 170 360 210 350 250')}${rimL('#ffe066','M392 520 C390 450 372 400 340 378',4)}`),
vendy:svg('v','#ff6ad5',`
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
${rimL('#ff6ad5','M380 90 V500')}${rimL('#ff6ad5','M340 42 Q378 42 380 82',5)}`),
goose:svg('o','#ff9a3c',`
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
${rimL('#ff9a3c','M330 70 C346 110 330 160 306 190',4)}${rimL('#ff9a3c','M398 520 C396 470 380 435 350 418',4)}`),
brayden:svg('b','#22e6ff',`
<g opacity=".78">
<circle cx="225" cy="160" r="130" fill="none" stroke="#22e6ff" stroke-width="26" opacity=".35" stroke-linejoin="round"/><circle cx="225" cy="160" r="130" fill="none" stroke="#e8fcff" stroke-width="12"/>
<path d="M60 520 C70 430 110 372 170 360 L300 360 C350 372 380 430 390 480 L360 520Z" fill="#a8dcf5"/><path d="M60 520 C70 430 110 372 170 360 C160 430 150 480 150 520Z" fill="#8fc8e8" stroke="none"/>
<path d="M210 372 L230 450 L260 372" fill="#5a7a9a" stroke-width="5"/>
<rect x="212" y="318" width="52" height="56" rx="14" fill="#9fd8f0"/>
<ellipse cx="236" cy="225" rx="82" ry="94" fill="#9fd8f0"/>
<ellipse cx="160" cy="236" rx="12" ry="22" fill="#8fc8e8"/>
<path d="M156 200 C150 110 210 80 262 90 C316 100 330 150 322 190 C290 150 220 150 156 200Z" fill="#f1f6ff"/><path d="M160 190 C130 178 92 188 88 202 C104 214 140 206 162 200Z" fill="#dce8f8"/>
<circle cx="258" cy="136" r="9" fill="#22e6ff" stroke="none"/><path d="M170 150 C200 118 250 112 300 130" fill="none" stroke="#c4d6ec" stroke-width="5"/>
${eyeW(236,226,21,25,7)}${eyeW(298,226,19,24,7)}
<path d="M210 192 L254 200 M282 198 L322 186" stroke="#5f7a8f" stroke-width="8" fill="none"/>
<path d="M276 240 C286 258 288 266 276 270" fill="none" stroke-width="5"/>
<path d="M232 286 C250 322 296 318 316 278 C288 296 256 296 232 286Z" fill="#fff"/><path d="M240 288 C262 300 292 298 308 284" fill="none" stroke-width="3"/>
<path d="M300 400 C340 380 370 330 366 280" fill="#a8dcf5"/><rect x="340" y="190" width="58" height="104" rx="12" fill="#2b2233" transform="rotate(10 368 242)"/><rect x="348" y="200" width="42" height="84" rx="6" fill="#22e6ff" stroke="none" transform="rotate(10 368 242)"/><circle cx="369" cy="190" r="5" fill="#fff" stroke="none"/>
<path d="M352 318 C346 300 344 290 346 280" fill="none"/>
<path d="M360 330 L350 262 L366 258 L380 322Z" fill="#9fd8f0" stroke-width="5"/><path d="M372 336 L384 264 L372 260 L362 330Z" fill="#9fd8f0" stroke-width="5"/>
<path d="M366 352 C360 372 340 380 320 380" fill="#9fd8f0"/>
</g>
${rimL('#22e6ff','M318 150 C334 190 322 240 300 300',5)}`)
};
export const NPC_COLOR={warden:'#9fe3d8',merchant:'#ffd24a',gary:'#ffe066',vendy:'#ff6ad5',goose:'#ff9a3c',brayden:'#22e6ff'};

// All interface code: screens, hero select, cards, and what is shown during play
import {$,V,clamp,rnd,cam,calm} from './core.js';
import {G,P,L,S,has,levelCost} from './state.js';
import {drawMini} from './world.js';
import {label,pad} from './gamepad.js';
import {amount,unlocked} from './progress.js';
import {STATS,AFFIX,cur,TIER_C,GRADE} from './weapons.js';
import {byId} from './upgrades.js';
import {gicon,GI,UI,KEEP} from './gameicons.js';
import {STATUS} from './status.js';
import * as ST from './status.js';
import {chest} from './loot.js';
import {left} from './waves.js';
// every ICON/svg name resolves to a game-icons.net icon (UI map in gameicons.js); ICON keeps the raw path data for canvas use (512 box)
export const ICON=Object.fromEntries(Object.entries(UI).map(([k,v])=>[k,[...(GI['gi:'+v]||'').matchAll(/ d="([^"]+)"/g)].map(m=>m[1]).join(' ')]));
export const svg=n=>gicon('gi:'+(UI[n]||UI.common),'gi ui'),gi=n=>GI['gi:'+n]?gicon('gi:'+n,'gi ui'):svg('common'),kicon=u=>gi(KEEP[u.id]||UI[u.kind]||UI.common);
export function screen(id,hud=true){if(id)$('ban').style.opacity=0;for(const s of document.querySelectorAll('.screen'))s.classList.toggle('on',s.id===id);$('hud').classList.toggle('on',hud)}
export function fade(f){if(window.__manual||calm)return f();G.busy=true;$('fade').classList.add('on');setTimeout(()=>{f();G.busy=false;$('fade').classList.remove('on')},330)}
/* floating text and banners */
const nums=[...Array(60)].map(()=>{const d=document.createElement('div');d.className='num';$('nums').append(d);return{d,t:9,p:V(),vx:0,hit:false}});let ni=0;
// damage is a bare number: it pops in a pixel face, hops up and to one side, then drops away. Words keep the storybook face and float up
export function num(x,y,z,txt,color='#fff6df',size=20){const n=nums[ni++%60],hit=typeof txt==='number';n.t=0;n.done=false;n.hit=hit;n.vx=hit?rnd(-1.1,1.1):0;n.p.set(x+rnd(-.3,.3),y,z);n.d.className=hit?'num dmg':'num';n.d.textContent=txt;n.d.style.color=hit&&color==='#fff6df'?'#ffffff':color;n.d.style.fontSize=(hit?Math.round(size*1.1):size)+'px'}
let banT=0;export function banner(a,b='',t=2.4){const[h,p]=$('ban').children;h.textContent=a;p.textContent=b;p.style.display=b?'':'none';$('ban').style.opacity=1;banT=t}
/* A card for each enemy a wave introduces: what it does and what it is weak to. The hunt waits (G.hold) until the card is read,
   dismissed by attacking or rolling, or for a few seconds. */
const WK={bleed:['Bleed','#ff5a68'],frost:['Frostbite','#a8e4ff'],poison:['Poison','#b6e04a'],curse:['Curse','#c89aff'],wind:['Wind','#dff3ea']};let cardOn=false,cardAge=0;
const role=T=>T.boss?'Boss':T.ranged?'Fights from afar':T.pool==='light'?'Quick and light'+(T.group?`, comes ${T.group} at a time`:''):T.hp>150?'Slow and heavy':'Front line';
export function foeCard(list,t=7){const c=$('foe');c.innerHTML=`<small>${list[0].boss?'Boss':list.length>1?'New enemies':'New enemy'}</small>`+list.map(T=>`<article><h3>${T.name}</h3><i>${T.say||role(T)}</i><p>${T.weak||T.tip||''}</p>${WK[T.vuln]?`<p class="wk">Weak to <b style="color:${WK[T.vuln][1]}">${WK[T.vuln][0]}</b></p>`:''}</article>`).join('')+`<em>${label('light')} or ${label('roll')} when ready</em>`;c.classList.add('on');cardOn=true;cardAge=0;G.hold=t}
export function dropCard(){G.hold=0;if(cardOn){cardOn=false;$('foe').classList.remove('on')}}
/* hero select */
export function showHero(h){$('hname').textContent=h.name;$('htitle').textContent=h.title;$('hstory').textContent=h.story;$('hlevel').textContent=`${h.weapon}. ${h.level}.`;
  $('habil').innerHTML=Object.entries(h.slots).map(([k,[i,n,t]])=>`<li><span class="ico">${svg(i)}</span><span><b>${n} ${label(k)}</b>${t}</span></li>`).join('');const n=amount(h),lk=!unlocked(h);$('bio').classList.toggle('locked',lk);$('lock').hidden=!lk;$('go').hidden=lk;if(lk){$('locktext').textContent=h.unlock.text;$('lockbar').style.transform=`scaleX(${n/h.unlock.goal})`;$('locknum').textContent=`${n} of ${h.unlock.goal}`}for(const b of $('roster').children)b.classList.toggle('on',b.dataset.h===h.id)}
export function toast(a,b){const t=$('toast');t.innerHTML='<b></b><span></span>';t.firstChild.textContent=a;t.lastChild.textContent=b;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),5200)}
export function keyList(){const st=pad.active;$('keylist').innerHTML=[[st?'<kbd>Left stick</kbd>':'<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>','Move'],[st?'<kbd>Right stick</kbd>':'<kbd>Mouse</kbd>','Aim'],[label('light'),'Light attack'],[label('heavy'),'Heavy attack'],[label('special'),'Special'],[label('throw'),'Throw'],[label('roll'),'Roll. Hold to sprint'],[label('parry'),'Parry at the last moment'],[label('drink'),'Drink a flask'],[label('swap'),'Swap weapon'],[label('talk'),'Talk to a visitor'],[label('build'),'Your build: keepsakes, weapons, stats'],[label('pause'),'Pause']].map(([a,b])=>`<li>${a} ${b}</li>`).join('')}
const KN=Object.keys(STATS),grades=g=>Object.entries(g).map(([k,v])=>`${STATS[k][0]} ${v}`).join(', ');
export const sheet=()=>{const w=cur();return`${KN.map(k=>`${STATS[k][0]} ${P.stats[k]}`).join(', ')}. In hand: ${w?`${w.label} ${w.name}`:P.hero.weapon}.`};
/* levelling: works with mouse, keyboard focus and controller */
let shownA=0,pend=0;const flies=[...Array(24)].map(()=>{const d=document.createElement('div');d.className='afly';$('nums').append(d);return{d,t:9,n:0,x:0,y:0,on:false}});let fi=0;
export function auraFly(x,y,z,n){pv.set(x,y,z).project(cam);const f=flies[fi++%24];if(f.on){pend-=f.n}f.on=true;f.t=0;f.n=n;f.x=(pv.x*.5+.5)*innerWidth;f.y=(-pv.y*.5+.5)*innerHeight;f.d.innerHTML=AURA_I+`<b>+${n}</b>`;f.d.style.opacity=1;pend+=n}
function stepFly(dt){const r=$('auran').getBoundingClientRect(),tx=r.left+14,ty=r.top+r.height/2;
  for(const f of flies){if(!f.on)continue;f.t+=dt;const k=Math.min(1,f.t/.75),e=k<.25?0:Math.pow((k-.25)/.75,2),lift=Math.sin(Math.min(1,k/.25)*Math.PI/2)*34;
    const x=f.x+(tx-f.x)*e,y=f.y-lift*(1-e)+(ty-f.y)*e;f.d.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%) scale(${1.15-e*.55})`;
    if(k>=1){f.on=false;f.d.style.opacity=0;pend-=f.n;$('aura').classList.remove('bump');void $('aura').offsetWidth;$('aura').classList.add('bump')}}
  const goal=(P.aura||0)-Math.max(0,pend);shownA+=(goal-shownA)*Math.min(1,dt*9);if(Math.abs(goal-shownA)<.5)shownA=goal}
export const AURA_I='<img class="aui" src="assets/ui/aura.png" alt="" draggable="false">';
const pct=v=>`${v>=0?'+':''}${Math.round(v*100)}%`;
// what one more level of a stat changes, as [what, now, after]
// weapons in hand and carried: the hero's own and the one found, held one first
export const weaps=()=>{const o={id:'h:'+P.hero.id,name:P.hero.weapon,g:P.hero.grades||{},held:!P.using,own:1},f=P.found&&{id:P.found.id,name:P.found.name,g:P.found.grades||{},held:!!P.using,tier:P.found.tier};return[o,f].filter(Boolean).sort((a,b)=>b.held-a.held)};
export const wbonus=(g,st)=>{let m=1;for(const q in g)m+=GRADE[g[q]]*((st[q]??10)-10);return Math.max(.7,m)-1};
const AILI={bleed:'bleeding-wound',frost:'snowflake-1',poison:'poison-bottle',curse:'cursed-star'};
export const AILS=()=>ST.AIL||STATUS;
export const ailIcon=q=>{const v=AILS()[q]?.svg;if(v)return v.replace('<svg ','<svg class="gi ui" ');const i=AILS()[q]?.icon;return i&&GI['gi:'+i]?gi(i):i&&UI[i]?svg(i):gi(AILI[q]||'sparkles')};
export const resistOf=(q,st)=>typeof ST.resistPct==='function'?ST.resistPct(q,st||P.stats):null;
export const gr=l=>l?`<i class="gr g${l}">${l}</i>`:'';
// the lines for ailment resistance a stat raises: [name, now, next]
const resist=(k,nx)=>{if(typeof ST.resistPct!=='function')return[];const out=[];for(const q in AILS()){let a,b;try{a=ST.resistPct(q,P.stats);b=ST.resistPct(q,nx)}catch{return[]}if(typeof a!=='number'||typeof b!=='number'||Math.abs(a-b)<1e-6)continue;const sc=Math.max(Math.abs(a),Math.abs(b))<=1?100:1;out.push([({frost:'Frost'}[q]||AILS()[q].name)+' resist',Math.round(a*sc)+'%',Math.round(b*sc)+'%','rs',ailIcon(q)])}return out};
function gains(k,g){const s=P.stats[k]||10,nx={...P.stats,[k]:s+1},rs=resist(k,nx),
   wr=weaps().filter(w=>w.g[k]||'strdexintarc'.includes(k)).map(w=>{const a=wbonus(w.g,P.stats),b=wbonus(w.g,nx);return[w.name+gr(w.g[k]),w.g[k]?pct(a):'unchanged',w.g[k]?pct(b):'','wl'+(w.held?' held':'')+(w.g[k]?'':' dim'),gicon(w.id,'gi w')]});
  return{vig:[['Max health',P.max,P.max+8],...(typeof ST.resistPct==='function'?rs:[['Ailment resistance',pct(.03*(s-10)),pct(.03*(s-9))]]),...wr],
   end:[['Stamina',P.staM,P.staM+4],['Stamina recovery',pct(.025*(s-10)),pct(.025*(s-9))],...rs,...wr],
   str:[['Guard breaking','','stronger'],...wr,...rs],
   dex:[['Attack speed','','quicker'],...wr,...rs],
   int:[['Charm power',pct(.04*(s-10)),pct(.04*(s-9))],...wr,...rs],
   arc:[['Status buildup',pct(.045*(s-10)),pct(.045*(s-9))],['Better chest rolls',pct(.02*(s-10)),pct(.02*(s-9))],...wr,...rs]}[k]}
export function showStats(f){const g=cur()?.grades||P.hero.grades||{};const c=levelCost(),ok=(P.aura||0)>=c;
  $('points').innerHTML=`<span class="abal">${AURA_I}<b>${P.aura||0}</b> Aura</span><span>Level <b>${10+(P.lv||0)}</b></span><span class="${ok?'can':'cant'}">Next level costs ${AURA_I}<b>${c}</b></span>`;
  $('stats').innerHTML=KN.map(k=>`<button data-k="${k}" ${ok?'':'disabled'} title="${STATS[k][1]}"><span class="sh">${STATS[k][0]}${gr(g[k])}</span><span class="sl"><b>${P.stats[k]}</b><em>→</em><b class="nx">${P.stats[k]+1}</b></span><ul>${gains(k,g).map(([a,b,n,c,ic])=>`<li${c?` class="${c}"`:''}><span>${ic||''}${a}</span><span>${b===''||n===''?b:b+' → '}${n===''?'':`<b>${n}</b>`}</span></li>`).join('')}</ul><small class="buy">${ok?'Level up':'Not enough Aura'}</small></button>`).join('');$('stats').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,pf=b.classList.contains('pf');f(k);if(pf){const n=$('stats').querySelector(`[data-k=${k}]:not(:disabled)`)||$('cards').querySelector('button:not(:disabled)');n?.classList.add('pf')}}}
export function showFound(w){const st=w.status?STATUS[w.status[0]]:null,c=P.found;$('fkind').textContent=`${w.label} ${w.kind.toLowerCase()}`;$('fkind').style.color=TIER_C[w.tier]||'';$('fname').textContent=w.name;$('fmoves').innerHTML=w.moves.map((m,i)=>`<li><span class="ico">${svg(w.icons[i])}</span><span><b>${label(i?'heavy':'light')}</b> ${m}</span></li>`).join('');
  $('finfo').innerHTML=`<li>Grows with <b>${grades(w.grades)}</b></li>${st?`<li><b style="color:${{bleed:'#b01e30',frost:'#2f7fa0',poison:'#5d7d12',curse:'#7a3ab0'}[w.status[0]]}">${st.name}</b>. ${st.text}</li>`:''}${w.affix?`<li><b>${AFFIX[w.affix][0]}</b>. ${AFFIX[w.affix][1]}</li>`:''}<li>${c?`Replaces your ${c.label} ${c.name}`:'Your special, throw and own weapon stay with you'}</li>`}
export function buildSlots(h){const W=cur();const K=['light','special','parry','heavy','throw'];$('slots').innerHTML=K.map(k=>`<div class="slot" data-k="${k}">${svg(k==='parry'?'shield':W&&k==='light'?W.icons[0]:W&&k==='heavy'?W.icons[1]:h.slots[k][0])}<em></em>${label(k).replace(' click','')}</div>`).join('')}
export function showCatalog(TYPES,save){const entries=Object.entries(TYPES),met=save.met||{},foes=save.foes||{},on=entries.filter(([id])=>met[id]>0).length;
  $('catcount').textContent=`${on} of ${entries.length} enemy cards activated`;
  $('catgrid').innerHTML=entries.map(([id,t])=>{const active=!!met[id],role=t.boss?'Boss':t.ranged?'Ranged':t.pool==='light'?'Light':'Heavy',felled=foes[id]||0,ail=t.inflict?STATUS[t.inflict[0]]?.name:'';
    if(!active)return`<article class="catcard locked"><span class="catbadge">${svg('lock')}</span><h3>???</h3><small>${t.boss?'Boss':'Appears from wave '+(t.from||1)}</small><p>Encounter this foe in a run to activate its card.</p></article>`;
    return`<article class="catcard ${t.boss?'boss':''}"><span class="catbadge">${svg(t.boss?'skull':t.ranged?'arrow':t.guard?'shield':'common')}</span><h3>${t.name}</h3><small>${role} &middot; ${t.hp} HP &middot; ${t.spd} spd${ail?' &middot; '+ail:''}</small><p>${t.say||t.tip||(t.boss?'Guarding the plaza.':'Hunts in packs.')}</p><b>Seen ${met[id]} &middot; Felled ${felled}</b></article>`}).join('')}
/* cards */
let rollN=0;export function showCards(offer,all,left){let n=calm?0:8;const id=++rollN;$('reroll').textContent=left?`Shuffle again (${left} left)`:'No shuffles left';$('reroll').disabled=!left;
  const tick=()=>{if(id!==rollN)return;const live=n<=0,l=live?offer:offer.map(()=>all[Math.random()*all.length|0]);$('cards').innerHTML=l.map((u,i)=>`<button class="${u.kind}" data-i="${i}" ${live?'':'disabled'}><span class="badge">${kicon(u)}</span><h3>${u.name}</h3><span>${u.text}</span><small>${{common:'Common',rare:'Rare',cursed:'Cursed',charm:'Charm, works by itself'}[u.kind]}${has(u.id)?`, you have ${has(u.id)}`:''}. <span class="kb">Press ${i+1}</span></small></button>`).join('');$('cards').dataset.live=live?1:'';if(n-->0)setTimeout(tick,55)};tick()}
/* play */
/* the stats panel under the flasks and the row of what you carry */
const SK=['vig','end','str','dex','int','arc'],FAV=[[/less damage taken|take \d+% less/i,'shield',0],[/more damage taken|take \d+% more/i,'broken-shield',1],[/Curse|enemies .*faster/i,'cursed-star',1],[/slower/i,'snail',1],[/faster/i,'sprint',0],[/more damage/i,'anvil-impact',0],[/less damage/i,'broken-heart',1]];
export const favIcon=t=>{for(const[r,i,bad]of FAV)if(r.test(t))return[GI['gi:'+i]?i:'sparkles',bad];return['sparkles',0]};
function drawSide(){const g=cur()?.grades||P.hero.grades||{},el=$('sp');if(!el.firstChild)el.innerHTML='<div class="sg">'+SK.map(k=>`<div data-k="${k}"><span>${k.toUpperCase()}</span><b></b><i></i></div>`).join('')+'</div><small></small>';
  for(const r of el.firstChild.children){const k=r.dataset.k,v=P.stats[k]??10;put('sp'+k,v,x=>{const b=r.children[1],was=b.textContent;b.textContent=x;if(was&&was!==String(x)){r.classList.remove('pulse');void r.offsetWidth;r.classList.add('pulse')}});put('sg'+k,g[k]||'',x=>{const i=r.children[2];i.textContent=x;i.className=x?'gr g'+x:''})}
  put('sph',pad.active,()=>el.lastChild.innerHTML=`${label('build')} your build`);
  const ks=Object.keys(S.U).filter(i=>S.U[i]>0&&byId(i)),fv=G.bl||[],key=ks.map(i=>i+S.U[i]).join()+'|'+fv.join();
  put('bufs',key,()=>{const o=[];for(const i of ks){const u=byId(i);o.push(`<span class="bf ${u.kind}">${kicon(u)}${S.U[i]>1?`<b>${S.U[i]}</b>`:''}</span>`)}for(const t of fv){const[ic,bad]=favIcon(t);o.push(`<span class="bf fav${bad?' bad':''}">${gi(ic)}</span>`)}$('bufs').innerHTML=o.length>14?o.slice(0,13).join('')+`<span class="bf more">+${o.length-13}</span>`:o.join('')})}
const pv=V(),sc=(i,v)=>$(i).style.transform=`scaleX(${clamp(v,0,1)})`,mg=$('mini').getContext('2d');let last={},mt=0;
const put=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};export const resetHud=()=>{last={}};
let hpLag=100;export function hud(dt){put('hpw',P.max,v=>{$('hpbar').style.width=Math.min(460,170+v*1.6)+'px';$('hpt').style.backgroundSize=`${100*25/v}% 100%`});sc('hpf',P.hp/P.max);hpLag+=(Math.max(P.hp,0)-hpLag)*Math.min(1,dt*(hpLag>P.hp?2.2:20));sc('hpl',hpLag/P.max);$('hpbar').classList.toggle('low',P.hp<P.max*.3);
  put('fl',has('hunger')?'x':P.flask,v=>$('flasks').innerHTML=v==='x'?'':`<svg viewBox="0 0 24 24"><path d="M10 2h4v6l5 10a2.500 2.500 0 0 1-2 4H7a2.500 2.500 0 0 1-2-4l5-10z"/></svg>${v} ${label('drink')}`);
  pv.set(P.pos.x+.75,1.9,P.pos.z).project(cam);$('ring').style.transform=`translate(${(pv.x*.5+.5)*innerWidth}px,${(-pv.y*.5+.5)*innerHeight-23}px)`;$('ring').style.opacity=P.sta<P.staM-1?1:0;$('ringv').style.strokeDasharray=`${Math.max(0,P.sta/P.staM*100)} 100`;$('ringv').style.stroke=P.sta<22?'#ff6a4a':'#8fd05a';
  for(const s of $('slots').children){const k=s.dataset.k,b=(k==='light'||k==='heavy')&&P.using?'':k==='throw'?Math.floor(P.thr):P.hero.badge[k]?.()??'';if(k==='throw')s.classList.toggle('off',P.thr<1);put('s'+k,b===0&&k==='special'?'':b,v=>s.lastElementChild.previousElementSibling.textContent=v)}
  put('pips',P.hero.pips?P.hero.pips().join():'',v=>$('pips').innerHTML=v?v.split(',').map(c=>`<i class="${c}"></i>`).join(''):'');
  const b=L.enemies.find(e=>e.boss);put('boss',b?b.name:'',v=>{$('boss').classList.toggle('on',!!v);$('boss').firstElementChild.textContent=v});if(b){sc('bh',b.hp/b.max);sc('bl',b.hp/b.max);put('bn',Math.ceil(Math.max(0,b.hp))+'/'+Math.round(b.max),v=>$('bn').textContent=v.replace('/',' / '))}
  put('hpn',Math.ceil(Math.max(0,P.hp))+'/'+P.max,v=>{const [a,b]=v.split('/');$('hpn').innerHTML=`<big>${a}</big><small>/ ${b}</small>`});
  {const h=G.hitlog||[];let i=0;while(i<h.length&&h[i]<G.t-3)i+=2;if(i)h.splice(0,i);let s=0;for(let k=1;k<h.length;k+=2)s+=h[k];put('dps',Math.round(s/3)+'|'+Math.round(G.bestHit||0),()=>$('dps').innerHTML=s?`<b>${Math.round(s/3)}</b> damage a second<span>best hit ${Math.round(G.bestHit||0)}</span>`:'')}
  stepFly(dt);drawSide();
  put('wave',G.round,v=>$('wave').textContent=`Wave ${v}`);put('clock',G.boss||G.mode==='title'?'':G.spawnT>0?((s=Math.ceil(G.spawnT))=>`${s/60|0}:${String(s%60).padStart(2,'0')}|${L.enemies.length} hunting you`)():L.enemies.length?`${L.enemies.length}|the last of them`:G.round?`Clear|`:'',v=>{const [a,b]=v.split('|');$('clock').classList.toggle('on',!!v);$('clock').classList.toggle('late',G.spawnT>0&&G.spawnT<=10);$('clockt').textContent=a||'';$('clocks').textContent=b||''});$('left').textContent='';put('aura',Math.round(shownA)+'|'+levelCost(),v=>{const [a,c]=v.split('|').map(Number),r=a>=c;$('auran').textContent=a;$('aringv').setAttribute('stroke-dashoffset',(100-Math.min(1,a/c)*100).toFixed(1));if(!$('aico').firstChild)$('aico').innerHTML=AURA_I;$('aura').classList.toggle('ready',r);$('anext').textContent=r?`Level up ready`:`${c-a} to level up`});
  put('amult',P.streak>1?Math.min(2.5,1+(P.streak-1)*.1).toFixed(1):'',v=>{$('amult').textContent=v?`×${v}`:'';$('amult').classList.remove('pop');if(v){void $('amult').offsetWidth;$('amult').classList.add('pop')}});put('wep',(P.found?1:0)+(P.using?2:0)+P.hero.id+(P.found?.name||'')+(P.found?.tier??'')+pad.active,()=>{const f=P.found,own={id:'h:'+P.hero.id,name:P.hero.weapon,c:'#efe4cc',sub:'Your own'},got=f&&{id:f.id,name:f.name,c:TIER_C[f.tier],sub:`${f.label} ${f.kind.toLowerCase()}`},a=P.using?got:own,b=P.using?own:got;
    $('wep').innerHTML=`<div class="wt" style="--c:${a.c}">${gicon(a.id)}</div><div class="wn"><b>${a.name}</b><small style="color:${a.c}">${a.sub}</small></div>${b?`<div class="wt sm" style="--c:${b.c}" title="${b.name}">${gicon(b.id)}<kbd>${label('swap')}</kbd></div>`:''}`});
  {let k=null,v=0;for(const q in P.bu)if(P.bu[q]>v){v=P.bu[q];k=q}const ail=Object.keys(P.ail).filter(q=>P.ail[q]>0);put('ail',ail.join()+(v>5?k:''),()=>$('ail').innerHTML=(v>5?`<p style="color:${STATUS[k].css}">${STATUS[k].name}<i id="aib"></i></p>`:'')+ail.filter(q=>STATUS[q]).map(q=>`<p class="on ap" style="color:${STATUS[q].css}">${ailIcon(q)}<span>${AILS()[q]?.name||STATUS[q].name}: ${AILS()[q]?.text||STATUS[q].text}</span></p>`).join(''));if(v>5&&$('aib'))$('aib').style.width=v*.8+'px'}
  {const c=chest;$('ptr').classList.toggle('on',!!c);if(c){pv.set(c.x,2.8,c.z).project(cam);const beh=pv.z>1;let x=pv.x*(beh?-1:1),y=pv.y*(beh?-1:1);const m=Math.max(Math.abs(x)/.86,Math.abs(y)/.72,beh?1.01:0);if(m>1){x/=m;y/=m}$('ptr').style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(-y*.5+.5)*innerHeight}px) translate(-50%,-50%)`;put('ptr',Math.ceil(c.t),v=>$('ptrt').textContent=v)}}
  if((mt-=dt)<0){mt=.12;const RG=34,s=v=>v,sx=x=>clamp((x-P.pos.x)/RG,-.93,.93)*92+92,sz=z=>clamp((z-P.pos.z)/RG,-.93,.93)*92+92;mg.clearRect(0,0,184,184);drawMini(mg,P.pos,184,RG);for(const e of L.enemies){mg.fillStyle=e.st==='camp'?'#d8892a':'#c22d20';mg.strokeStyle='#2b2233';mg.lineWidth=1.5;mg.beginPath();mg.arc(sx(e.pos.x),sz(e.pos.z),e.boss?7:4,0,7);mg.fill();mg.stroke()}
    for(const c of chest?[chest]:[]){mg.fillStyle='#e8b52e';mg.strokeStyle='#2b2233';mg.lineWidth=1.5;mg.fillRect(sx(c.x)-4,sz(c.z)-3,8,6);mg.strokeRect(sx(c.x)-4,sz(c.z)-3,8,6)}
    mg.save();mg.translate(sx(P.pos.x),sz(P.pos.z));mg.rotate(-P.yaw);mg.fillStyle='#1f7f76';mg.strokeStyle='#fff6df';mg.lineWidth=2;mg.beginPath();mg.moveTo(0,10);mg.lineTo(7,-7);mg.lineTo(0,-3);mg.lineTo(-7,-7);mg.closePath();mg.stroke();mg.fill();mg.restore()}
  if(cardOn){cardAge+=dt;if(!(G.hold>0)||cardAge>.6&&(P.st==='roll'||P.act))dropCard()}
  if(banT>0&&(banT-=dt)<=0)$('ban').style.opacity=0;G.hurtFx=Math.max(0,G.hurtFx-dt*2);$('hurt').style.opacity=Math.max(G.hurtFx*.8,P.hp<P.max*.25&&P.hp>0?.4:0);
  for(const n of nums){const T=n.hit?.75:.9;if(n.t>T){if(!n.done){n.d.style.opacity=0;n.done=true}continue}n.t+=dt;pv.copy(n.p);if(n.hit){pv.y+=n.t*3.2-n.t*n.t*4.4;pv.x+=n.vx*n.t}else pv.y+=n.t*1.6;pv.project(cam);n.d.style.transform=`translate(${(pv.x*.5+.5)*innerWidth}px,${(-pv.y*.5+.5)*innerHeight}px) translate(-50%,-50%) scale(${n.hit?1+Math.max(0,.09-n.t)*9:1+Math.max(0,.15-n.t)*4})`;n.d.style.opacity=Math.min(1,(T-n.t)*(n.hit?5:3))}}

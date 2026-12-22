// Xbox (and any standard) controller: play, menus, rumble, rebinding and on-screen prompts
import {$,V,clamp,dist,yawTo,angd} from './core.js';
import {G,P,L,aim,mouse} from './state.js';
import {los} from './world.js';
export const NAMES=['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','Up','Down','Left','Right'];
export const ACTIONS={light:'Light attack',heavy:'Heavy attack',special:'Special',throw:'Throw',roll:'Roll',parry:'Parry',drink:'Drink a flask',swap:'Swap weapon',talk:'Talk',build:'Your build',pause:'Pause'};
const DEFAULT={light:5,heavy:7,special:3,throw:6,roll:1,parry:4,drink:2,swap:12,talk:8,build:13,pause:9},KEYS={light:'Left click',heavy:'Right click',special:'E',throw:'Q',roll:'Space',parry:'F',drink:'R',swap:'X',talk:'T',build:'Tab',pause:'Esc'};
export const pad={on:false,active:false,blocked:false,mx:0,mz:0,name:'',cfg:{bind:{...DEFAULT},dead:.18,assist:true,rumble:true}};
try{const c=JSON.parse(localStorage.getItem('severed.pad'));if(c)pad.cfg={...pad.cfg,...c,bind:{...DEFAULT,...c.bind}}}catch{}
const save=()=>{try{localStorage.setItem('severed.pad',JSON.stringify(pad.cfg))}catch{}};
// The prompt to draw for an action on whichever device was used last
export const label=a=>{const t=pad.active?NAMES[pad.cfg.bind[a]]:KEYS[a];return`<kbd${pad.active?` class="x${t}"`:''}>${t}</kbd>`};
let H={},prev=[],rs=V(),repeat=0,listen=null,hold=0;export const setup=h=>{H=h};
const device=on=>{if(pad.active===on)return;pad.active=on;document.body.classList.toggle('pad',on);if(!on)for(const e of document.querySelectorAll('.pf'))e.classList.remove('pf');H.redraw?.()};
addEventListener('pointermove',e=>{if(Math.abs(e.movementX)+Math.abs(e.movementY)>3)device(false)});addEventListener('pointerdown',()=>device(false));addEventListener('keydown',()=>{if(listen){listen=null;drawSetup()}device(false)});
const stick=(x,y)=>{const l=Math.hypot(x,y),d=pad.cfg.dead;if(l<d)return[0,0];const k=Math.min(1,(l-d)/(.95-d))/l;return[x*k,y*k]};
export function rumble(v){if(!pad.active||!pad.cfg.rumble||v<.12)return;try{pad.gp?.vibrationActuator?.playEffect?.('dual-rumble',{duration:70+v*220,strongMagnitude:clamp(v,0,1),weakMagnitude:clamp(v*.7,0,1)})?.catch?.(()=>{})}catch{}}
/* menus: move a highlight between whatever buttons are visible */
const items=()=>[...document.querySelectorAll('.screen.on button,.screen.on input')].filter(b=>!b.disabled&&!b.hidden&&b.offsetParent!==null&&!b.closest('#roster'));
const mark=e=>{for(const x of document.querySelectorAll('.pf'))x.classList.remove('pf');if(e){e.classList.add('pf');e.scrollIntoView?.({block:'nearest'})}};
const current=()=>{const l=items();return l.find(e=>e.classList.contains('pf'))||null};
function move(dx,dy){const l=items(),c=current();if(!c)return mark(l[0]);if(c.type==='range'&&dx){c.value=+c.value+dx*+c.step;c.dispatchEvent(new Event('input'));return}const a=c.getBoundingClientRect(),ax=a.x+a.width/2,ay=a.y+a.height/2;let b=null,bs=1e9;for(const e of l){if(e===c)continue;const r=e.getBoundingClientRect(),x=r.x+r.width/2-ax,y=r.y+r.height/2-ay,f=x*dx+y*dy;if(f<6||dx&&Math.abs(y)>Math.max(60,a.height*.7))continue;const s=f+Math.abs(x*dy+y*dx)*2.2;if(s<bs){bs=s;b=e}}if(b)mark(b)}
export function poll(dt){let g=null;try{g=[...navigator.getGamepads()].filter(Boolean).find(p=>p.connected!==false&&(p.mapping==='standard'||p.buttons.length>=10))||null}catch{pad.blocked=true}
  if(!!g!==pad.on){pad.on=!!g;pad.name=g?g.id.replace(/\(.*$/,'').trim():'';if(!g){device(false);pad.mx=pad.mz=0;mouse.down=false;if(G.mode==='play')H.pause?.()}drawSetup()}pad.gp=g;if(!g)return;
  const down=g.buttons.map(b=>b.pressed||b.value>.4),hit=i=>down[i]&&!prev[i],[lx,ly]=stick(g.axes[0]||0,g.axes[1]||0),[rx,ry]=stick(g.axes[2]||0,g.axes[3]||0),B=pad.cfg.bind;
  if(down.some((d,i)=>d&&!prev[i])||Math.hypot(lx,ly)>.3||Math.hypot(rx,ry)>.3)device(true);
  if(listen){const i=down.findIndex((d,i)=>d&&!prev[i]);if(i>=0){const o=Object.keys(B).find(k=>B[k]===i);if(o&&o!==listen)B[o]=B[listen];B[listen]=i;listen=null;save();drawSetup();H.redraw?.()}prev=down;return}
  if(!pad.active){prev=down;return}
  if(G.mode==='play'){pad.mx=lx;pad.mz=ly;const tk=hit(0)&&H.near?.();for(const a in B)if(hit(B[a])&&!(tk&&B[a]===0))a==='pause'?H.pause():a==='build'?H.build?.():H.act(a);if(hit(0)&&(tk||!Object.values(B).includes(0)))H.act(tk?'talk':'roll');mouse.down=down[B.light]&&hold>.22;hold=down[B.light]?hold+dt:0;
    let yaw;if(Math.hypot(rx,ry)>.25)yaw=Math.atan2(rx,ry);else if(Math.hypot(lx,ly)>.2)yaw=Math.atan2(lx,ly);else yaw=P.yaw;
    let d=6.5;if(pad.cfg.assist){let best=null,bs=1e9;const free=Math.hypot(rx,ry)<=.25;for(const e of L.enemies){if(e.dead||e.st==='spawn')continue;const l=dist(e.pos,P.pos);if(l>(free?8:15))continue;const o=Math.abs(angd(yaw,yawTo(P.pos,e.pos)));if(o>(free?1.5:.3)||!los(P.pos,e.pos))continue;const s=l+o*(free?3:14);if(s<bs){bs=s;best=e}}if(best){yaw=yawTo(P.pos,best.pos);d=Math.max(3,dist(best.pos,P.pos))}}
    aim.set(P.pos.x+Math.sin(yaw)*d,.8,P.pos.z+Math.cos(yaw)*d)}
  else{pad.mx=pad.mz=0;mouse.down=false;if(!current()&&G.mode!=='select')mark(items().find(e=>e.classList.contains('seal'))||items()[0]);
    let dx=(down[15]||lx>.6?1:0)-(down[14]||lx<-.6?1:0),dy=(down[13]||ly>.6?1:0)-(down[12]||ly<-.6?1:0);if(dx||dy){if((repeat-=dt)<=0){repeat=repeat<-9?.35:.2;if(G.mode==='select'&&dx)H.hero(dx);else if(G.mode!=='select')move(dx,dx?0:dy)}}else repeat=-10;
    if(G.mode==='select'){if(hit(4))H.hero(-1);if(hit(5))H.hero(1);if(hit(3))$('diff').click();if(hit(0)||hit(9))$('go').click();else if(hit(1))H.back()}
    else if(hit(0))current()?.click();else if(hit(1)&&G.mode!=='pick')H.back();else if(hit(3)&&G.mode==='pick')$('reroll').click();else if(hit(9)&&G.mode==='pause')H.back()}
  prev=down}
/* settings screen */
export function drawSetup(){const s=$('padstate');if(!s)return;s.textContent=pad.blocked?'This browser is blocking controllers inside this page. Open the game in its own tab, or run it from the project files.':pad.on?`Connected: ${pad.name||'controller'}`:'No controller found. Connect it by USB or Bluetooth, then press any button.';
  $('binds').innerHTML=Object.entries(ACTIONS).map(([a,n])=>`<button data-a="${a}"><span>${n}</span>${listen===a?'<b>Press a button</b>':`<kbd class="x${NAMES[pad.cfg.bind[a]]}">${NAMES[pad.cfg.bind[a]]}</kbd>`}</button>`).join('');$('dead').value=pad.cfg.dead;$('assist').setAttribute('aria-pressed',pad.cfg.assist);$('assist').textContent=`Aim assist: ${pad.cfg.assist?'on':'off'}`;$('rumble').setAttribute('aria-pressed',pad.cfg.rumble);$('rumble').textContent=`Vibration: ${pad.cfg.rumble?'on':'off'}`}
$('binds').onclick=e=>{const b=e.target.closest('button');if(!b)return;listen=b.dataset.a;const a=listen;drawSetup();mark([...$('binds').children].find(x=>x.dataset.a===a))};
$('dead').oninput=e=>{pad.cfg.dead=+e.target.value;save()};$('assist').onclick=()=>{const f=current()===$('assist');pad.cfg.assist=!pad.cfg.assist;save();drawSetup();if(f)mark($('assist'))};$('rumble').onclick=()=>{pad.cfg.rumble=!pad.cfg.rumble;save();drawSetup();rumble(.6)};
$('padreset').onclick=()=>{pad.cfg={bind:{...DEFAULT},dead:.18,assist:true,rumble:true};save();drawSetup();H.redraw?.()};

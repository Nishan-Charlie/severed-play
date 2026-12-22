// Entry point: menus, input, camera and the frame loop
import {$,THREE,V,TAU,rnd,clamp,damp,angd,cam,renderer,gfx,resize,calm} from './core.js';
import {G,P,L,S,has,keys,mouse,aim,gainAura} from './state.js';
import {stepParticles,stepFx,slivers,leafM,pm,audio,sfx,vol,setVol,warm} from './fx.js';
import * as W from './world.js';
import {world,newWorld,stream,phase,stepWorld,place_,arena,debris,props} from './world.js';
import {figure,pose,SW,shade} from './models.js';
import {flashes} from './combat.js';
import {sweepLife} from './life.js';
import {meters} from './meters.js';
import {openPaths,clearPaths,stepPaths,grant,paths,REWARDS} from './paths.js';
import {WEAPON} from './models.js';
import {toon,inked} from './core.js';
import {HEROES} from './heroes/index.js';
import {all,offer,take,byId} from './upgrades.js';
import {setHero,resetPlayer,stepPlayer,act,spend} from './player.js';
import {stepEnemy,assignTurns,spawn,begin,TYPES,ATK} from './enemies.js';
import {startWave,stepWaves,clearField,loopOf,left,compose,DIAL} from './waves.js';
import {screen,showHero,buildSlots,showCards,toast,showStats,showFound,showCatalog,sheet,hud,resetHud,banner,num,keyList} from './ui.js';
import {music} from './music.js';
import {stepLoot,onWeapon,holding,dropChest,spill} from './loot.js';
import {hurry} from './gamble.js';
import {takeWeapon,packWeapon,dress,dressHero,makeWeapon,WEAPONS} from './weapons.js';
import {stepCharms,resetCharms} from './charms.js';
import * as PR from './progress.js';
import * as META from './meta.js';
import {ach} from './achievements.js';
import {pad,poll,setup,rumble,drawSetup} from './gamepad.js';
import {openBuild,closeBuild} from './build.js';
import {npc,visit,waveEnd,stepNpc,dismiss,talk,talkKey,back as talkBack} from './npcs.js';

/* heroes stand together on the title and selection screens */
const cast=HEROES.map((h,i)=>{const f=figure(h.id);return{h,f,x:i*1.95-.9,z:Math.abs(i-2)*.35,y:.12-(i-2)*.1}});let sel=0;
function lineUp(on){for(const c of cast){c.f.g.visible=on;if(on){shade(c.f,!PR.unlocked(c.h));c.f.head.visible=true;c.f.g.position.set(c.x,0,c.z);c.f.g.rotation.y=c.y;c.f.b.rotation.set(0,0,0);c.f.b.scale.y=1}}}
PR.begin(HEROES,h=>{toast(`${h.name} ${h.title}`,'joined your party. Choose them on your next journey.');sfx.unlock()});
function title(){document.body.classList.remove('dying','talking');G.mode='title';clearField();clearPaths();dismiss();arena(false);if(G.away){newWorld(1234);G.away=false}phase(1,true);lineUp(true);screen('title',false);const b=PR.save.best,k=Object.keys(b).sort((x,y)=>b[y]-b[x])[0];$('best').textContent=k&&byHero(k)?`Best: wave ${b[k]} as ${byHero(k).name}`:''}
const byHero=id=>HEROES.find(h=>h.id===id);
function choose(i){sel=(i+HEROES.length)%HEROES.length;showHero(HEROES[sel]);cast[sel].sw=0}
function select(){G.mode==='title'||title();G.mode='select';screen('select',false);choose(sel)}
const DN=['Wanderer','Hunter','Nightmare'],DT=['Gentler. Fewer enemies that hit less hard.','The intended challenge.','More of everything, and it hurts.'];try{G.diff=+(localStorage.getItem('severed.diff')??1)}catch{G.diff=1}const drawDiff=()=>{$('diff').innerHTML=`Difficulty: <b>${DN[G.diff]}</b>`;$('difft').textContent=DT[G.diff]};$('diff').onclick=()=>{G.diff=(G.diff+1)%3;try{localStorage.setItem('severed.diff',G.diff)}catch{}sfx.click();drawDiff()};drawDiff();
$('roster').innerHTML=HEROES.map(h=>`<button data-h="${h.id}">${h.name}</button>`).join('');$('roster').onclick=e=>{const b=e.target.closest('button');if(b){sfx.click();choose(HEROES.findIndex(h=>h.id===b.dataset.h))}};
export function newRun(id=HEROES[sel].id,save){const c=cast.find(c=>c.h.id===id);if(!PR.unlocked(c.h)&&!window.__manual)return;document.body.classList.remove('dying');lineUp(false);dismiss();shade(c.f,false);resetCharms();PR.note(s=>s.runs++);c.f.g.visible=true;setHero(c.h,c.f);S.U=save?.U||{};clearPaths();Object.assign(G,{mode:'play',reward:'boon',kills:save?.kills||0,time:save?.time||0,rerolls:save?.rerolls??2,fresh:true,away:true,old:PR.save.best[id]||0,slow:1,slowT:0,stop:0});resetPlayer(save?{...save,weapon:Array.isArray(save.weapon)?dress(...save.weapon):null}:{});META.apply(!!save);L.souls.forEach(s=>s.m.removeFromParent());L.souls.length=0;buildSlots(c.h);resetHud();screen('');startWave((save?.round||0)+1)}
const wg={},wt=toon(0xffffff,{vertexColors:true}),thrownWeapon=id=>{const m=inked(wg[id]||(wg[id]=WEAPON[id]()),wt);return m};
/* between chambers: the reward chosen at the last gate, a rest to spend Aura on stats, then the gates to the next chamber */
function cleared(){if(!G.granted){G.granted=true;if(grant(G.boss?'boon':G.reward||'boon'))return} // a weapon to pick up first
  G.between=true;waveEnd();{const a=gainAura(G.boss?150+G.round*10:25+G.round*5);num(P.pos.x,2.9,P.pos.z,`+${a} Aura`,'#8ff0dc',26)}P.hp=Math.min(P.max,P.hp+P.max*.08);PR.reached();PR.note(s=>s.chambers=(s.chambers||0)+1);ach.note('wave');if(G.boss||(G.reward||'boon')==='boon')pick();else rest()}
let cards=[];function pick(){G.mode='pick';sfx.page();cards=offer();screen('pick');$('pick').classList.remove('rest');showStats(level);showCards(cards,all.filter(u=>!u.hero||u.hero===G.hero),G.rerolls)}
// no keepsake this time: only Aura to spend, and a way on
function rest(){G.mode='pick';sfx.page();cards=[{go:1}];screen('pick');$('pick').classList.add('rest');showStats(level);$('cards').innerHTML='<button data-i="0" class="go">Go on</button>';$('cards').dataset.live=1}
function takePath(i){const p=paths[i];if(!p||G.busy)return;G.reward=p.k;clearPaths();sfx.dash();G.fresh=true;startWave(G.round+1)}
function level(k){if(spend(k)){sfx.pick();ach.note('level');showStats(level)}}
/* a weapon on the ground: compare, then take it or leave it */
let found=null;const wmesh={};onWeapon.mesh=w=>thrownWeapon(w.id);onWeapon.ask=w=>{found=w;G.mode='found';mouse.down=false;sfx.chest();showFound(w);screen('found')};
export function decide(yes){if(G.mode!=='found')return;if(yes){takeWeapon(found);sfx.parry(.6)}else{gainAura(25);num(P.pos.x,2.8,P.pos.z,'+25 Aura','#8ff0dc',24)}found=null;G.mode='play';screen('');resetHud();buildSlots(P.hero)}
$('take').onclick=()=>decide(true);$('leave').onclick=()=>decide(false);
export function pickCard(i){if(G.mode!=='pick'||!$('cards').dataset.live)return;if(cards[0]?.go)i=0;if(!cards[i])return;if(!cards[i].go)take(cards[i]);sfx.pick();G.mode='play';screen('');openPaths();visit()}
$('cards').onclick=e=>{const b=e.target.closest('button');if(b)pickCard(+b.dataset.i)};$('reroll').onclick=()=>{if(G.rerolls>0&&$('cards').dataset.live){G.rerolls--;cards=offer();showCards(cards,all.filter(u=>!u.hero||u.hero===G.hero),G.rerolls)}};
const owned=()=>sheet()+' '+kept(),kept=()=>{const k=Object.keys(S.U).filter(byId);return k.length?'Keepsakes: '+k.map(i=>byId(i).name+(S.U[i]>1?` ×${S.U[i]}`:'')).join(', ')+'.':'No keepsakes yet.'};
function finish(){G.mode='end';const rec=G.round>(G.old||0);PR.reached();sfx.lose();META.end('death');const s=Math.round(G.time);$('stat').textContent=`${P.hero.name} reached wave ${G.round} in ${s/60|0} min ${s%60} s and felled ${G.kills} enemies.${rec?' That is a new best.':''}`;$('own').textContent=owned();screen('end')}
function pause(){if(G.mode!=='play'||G.busy)return;G.mode='pause';mouse.down=false;$('plist').textContent=owned();screen('pause')}const resume=()=>{G.mode='play';screen('')};
const on=(id,f)=>$(id).onclick=()=>{$(id).blur();audio();sfx.click();f()};
const drawGfx=()=>{$('gfxq').textContent='Quality: '+gfx.quality[0].toUpperCase()+gfx.quality.slice(1)};drawGfx();
on('how',()=>{keyList();screen('help',false)});on('catbtn',()=>{showCatalog(TYPES,PR.save);screen('catalog',false)});on('catok',()=>screen('title',false));on('padbtn',()=>{drawSetup();screen('padset',false)});on('setbtn',()=>{$('vs').value=vol.sfx;$('vm').value=vol.music;drawGfx();screen('settings',false)});on('setok',()=>screen('title',false));$('vs').oninput=e=>setVol('sfx',+e.target.value);$('vs').onchange=()=>sfx.pick();$('vm').oninput=e=>setVol('music',+e.target.value);on('gfxq',()=>{const o=['auto','high','medium','low'];gfx.setQuality(o[(o.indexOf(gfx.quality)+1)%o.length]);drawGfx()});on('padok',()=>screen('title',false));on('helpok',()=>screen('title',false));on('go',()=>newRun());on('again',()=>newRun(G.hero));on('swap',()=>{title();select()});on('quit',()=>{META.end('quit');title()});on('resume',resume);

/* input */
const KEY={Space:'roll',ShiftLeft:'roll',KeyE:'special',KeyQ:'throw',KeyF:'parry',KeyX:'swap',KeyR:'drink'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey)return;const m=G.mode;if(m==='play'&&(KEY[e.code]||e.code.startsWith('Arrow')))e.preventDefault();if(e.repeat)return;keys[e.code]=true;if(e.code==='Tab'&&(m==='play'||m==='pause'||m==='build')){e.preventDefault();m==='build'?closeBuild():openBuild();return}if(m==='build'){if(e.code==='Escape'||e.code==='KeyP')closeBuild();return}
  if(m==='roll'){hurry();return}
  if(m==='talk'){talkKey(e);return}if(m==='play'){if(KEY[e.code])act(KEY[e.code]);if(e.code==='KeyT')talk();if(e.code==='Escape'||e.code==='KeyP')pause()}else if(m==='pause'){if(e.code==='Escape'||e.code==='KeyP')resume()}else if(m==='pick'){const i=['Digit1','Digit2','Digit3'].indexOf(e.code);if(i>=0)pickCard(i)}else if(m==='found'){if(e.code==='KeyE'||e.code==='Digit1')decide(true);if(e.code==='KeyX'||e.code==='Digit2'||e.code==='Escape')decide(false)}
  else if(m==='select'){if(e.code==='ArrowRight'||e.code==='KeyD')choose(sel+1);if(e.code==='ArrowLeft'||e.code==='KeyA')choose(sel-1);if(e.code==='Escape')title();if(e.code==='Enter'&&document.activeElement===document.body){audio();newRun()}}else if(m==='title'&&e.code==='Escape')screen('title',false)});
addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause()});
addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=1-e.clientY/innerHeight*2});
$('c').addEventListener('pointerdown',e=>{if(G.mode==='play'){if(e.button===2)act('heavy');else{act('light');mouse.down=true}}});addEventListener('pointerup',()=>mouse.down=false);addEventListener('contextmenu',e=>e.preventDefault());

/* camera */
const look=V(1,1.5,0),cp=V(),ct=V(),ray=new THREE.Raycaster(),plane=new THREE.Plane(V(0,1,0),-.8);cam.position.set(.8,1.7,9.6);
function camera(dt){const m=G.mode,narrow=innerWidth<820;let k=9;if(m==='title'){cp.set(1.5+Math.sin(G.t*.2)*.5,1.6,Math.max(11,17.6/cam.aspect));ct.set(1.5,2.2,0);k=3}else if(m==='select'){const c=cast[sel];cp.set(c.x+(narrow?0:.55),1.45,c.z+(narrow?5.4:4.5));ct.set(c.x+(narrow?0:.95),narrow?.55:1.12,c.z);k=5}
  else{const b=L.enemies.find(e=>e.boss),z=b?1.14:1,lx=P.pos.x+P.vx*.13+clamp(aim.x-P.pos.x,-8,8)*.17+(b?(b.pos.x-P.pos.x)*.14:0),lz=P.pos.z+P.vz*.13+clamp(aim.z-P.pos.z,-8,8)*.17+(b?(b.pos.z-P.pos.z)*.14:0);const dz=P.st==='dead'?Math.max(.42,1-P.t*.55):1;cp.set(lx,10.4*z*dz,lz+11.2*z*dz);ct.set(lx,1-(1-dz)*.6,lz);if(dz<1)k=2.2} // about 40 degrees down: low enough to see the figures move, high enough to read the ground
  cam.position.set(damp(cam.position.x,cp.x,k,dt),damp(cam.position.y,cp.y,k*.8,dt),damp(cam.position.z,cp.z,k,dt));look.set(damp(look.x,ct.x,k,dt),damp(look.y,ct.y,k,dt),damp(look.z,ct.z,k,dt));cam.lookAt(look);G.trauma=Math.max(0,G.trauma-dt*1.7);const s=G.trauma**2;if(s){cam.position.x+=rnd(-s,s)*.6;cam.position.y+=rnd(-s,s)*.45;cam.rotation.z+=rnd(-s,s)*.03}}

/* simulation */
const im=new THREE.Matrix4(),ie=new THREE.Euler();let nav=0;import {reflow} from './world.js';
function step(dt){G.t+=dt;const play=G.mode==='play'&&!G.busy;ray.setFromCamera(mouse,cam);if(!pad.active||G.mode!=='play')ray.ray.intersectPlane(plane,aim);world.timestep=dt;world.step();
  if(play){G.time+=dt;if((nav-=dt)<=0){nav=.18;reflow(P.pos.x,P.pos.z)}stepPlayer(dt);stepCharms(dt);stepLoot(dt);assignTurns(dt);for(const e of[...L.enemies])if(!e.dead)stepEnemy(e,dt);
    for(const h of[...L.haz]){if(!L.haz.includes(h))continue;if(h.u(dt)){h.end();const i=L.haz.indexOf(h);if(i>=0)L.haz.splice(i,1)}}
    for(let i=L.timers.length-1;i>=0;i--){const t=L.timers[i];if(t&&(t.t-=dt)<=0){L.timers.splice(i,1);t.f()}}
    stepWaves(dt);stepNpc(dt);if(paths.length)stepPaths(dt,takePath);if(P.st==='dead'){if((G.end-=dt)<=0)finish()}else if(!G.between&&G.clear>(G.boss?2.8:1.2)&&!holding())cleared()}
  else if(G.mode==='title'||G.mode==='select')cast.forEach((c,i)=>{c.sw=(c.sw??9)+dt;const s=G.mode==='select'&&i===sel&&c.sw<1.1,bow=c.h.id==='kael',gun=c.h.id==='juno';let a=null,b=bow?[.15,.5]:null;if(s)a=c.h.id==='vesper'?[0,c.sw<.45?-1.6:0]:bow?[-.5,.05]:gun?[0,.05]:SW.h[c.sw<.4?0:1];if(s&&bow)b=[.15,.02];pose(c.f,0,dt,a,12,b)});
  let n=0;for(const e of L.enemies)for(let i=0;i<e.marks&&n<400;i++){const a=i/e.marks*TAU+G.t*1.4,r=e.r+.45+(i%2)*.14;ie.set(.5+Math.sin(i*7),a,.6*(i%2?1:-1));im.makeRotationFromEuler(ie);im.setPosition(e.pos.x+Math.sin(a)*r,e.pos.y+(e.boss?1.9:1.15)+Math.sin(i*2.4)*.4,e.pos.z+Math.cos(a)*r);slivers.setMatrixAt(n++,im)}slivers.count=n;slivers.instanceMatrix.needsUpdate=true;
  const c=G.mode==='title'||G.mode==='select'?V():P.pos;stepWorld(dt,G.t,c);sweepLife(dt);stepFx(dt);stepParticles(dt);for(const l of flashes)l.intensity*=Math.exp(-9*dt);leafM.uniforms.t.value=calm?0:G.t;leafM.uniforms.o.value.set(c.x,c.z);leafM.uniforms.c.value.set(place_.fall||0xffffff)}
G.rumble=rumble;G.redraw=()=>{resetHud();buildSlots(P.hero)};setup({near:()=>npc.cur?.near,act:a=>a==='talk'?talk():act(a),pause,build:openBuild,hero:d=>{sfx.click();choose(sel+d)},redraw(){resetHud();keyList();showHero(HEROES[sel]);if(P.hero)buildSlots(P.hero)},back(){if(META.back())return;const m=G.mode;if(m==='build')closeBuild();else if(m==='pause')resume();else if(m==='found')decide(false);else if(m==='talk')talkBack();else if(m==='select')title();else if(m==='title')screen('title',false)}});P.holdRoll=()=>keys.Space||keys.ShiftLeft||pad.active&&pad.gp?.buttons[pad.cfg.bind.roll]?.pressed;keyList();
export function tick(raw){poll(raw);if(G.mode!=='pause'&&G.mode!=='build'&&G.mode!=='pick'&&G.mode!=='end'&&G.mode!=='found'&&G.mode!=='roll'&&G.mode!=='talk'){let dt=raw;if(G.stop>0){G.stop-=raw;dt=raw*.03}else if(G.slowT>0){G.slowT-=raw;dt=raw*G.slow}const n=Math.ceil(dt/.0175);for(let i=0;i<n;i++)step(dt/n);
    // the map grows at most one step per frame, however many simulation slices the frame needed
    {const play=G.mode==='play'&&!G.busy,c=G.mode==='title'||G.mode==='select'?V():P.pos;stream(c,play?P.vx:0,play?P.vz:0)}camera(raw);if(P.hero&&G.mode==='play')hud(raw);}meters();
  if(G.mode!=='pause')music(raw,G.mode==='play'&&L.enemies.length>0,G.mode==='play'&&G.boss&&L.enemies.length>0,L.enemies.length);
  pm.uniforms.h.value=leafM.uniforms.h.value=innerHeight*gfx.q/(2*Math.tan(cam.fov*Math.PI/360))}
let last=0,avg=16,slow=0;function frame(now){requestAnimationFrame(frame);const raw=Math.min(.1,(now-last)/1000||.016);last=now;avg+=(raw*1000-avg)*.04;if(gfx.quality==='auto'&&avg>25&&++slow>70){slow=0;if(gfx.q>.7){gfx.q=Math.max(.7,gfx.q-.25);resize()}else gfx.lite=true}tick(Math.min(raw,.066));gfx.render()}

/* boot, and pick up where a reload left off */
newWorld(1234);resize();title();warm(gfx.render);cam.position.set(1.5,1.6,Math.max(11,17.6/cam.aspect));look.set(1.5,2.2,0);
const hot=window.claude?.hot,boot=d=>{$('start').disabled=false;$('start').textContent='New journey';on('start',select);const s=d?.round>=0&&d.run?d:null;if(s){if(!byHero(s.hero))s.hero='ren';$('cont').hidden=false;$('cont').textContent=`Continue as ${byHero(s.hero).name}, wave ${s.round+1}`;on('cont',()=>newRun(s.hero,s))}if(!window.__manual)requestAnimationFrame(frame)};
hot?.snapshot?.(()=>['play','pick','pause','found'].includes(G.mode)?{run:1,stats:P.stats,points:0,aura:P.aura,lv:P.lv,weapon:packWeapon(P.found),using:P.using,hero:G.hero,round:Math.max(0,G.round-(G.mode==='pick'?0:1)),U:S.U,hp:P.hp,max:P.max,flask:P.flask,kills:G.kills,time:G.time,rerolls:G.rerolls}:{});
window.severed={npc,get paths(){return paths},takePath,REWARDS,dropChest,spill,spend,decide,takeWeapon,dress,WEAPONS,left,compose,DIAL,PR,W,G,P,S,L,tick,render:gfx.render,keys,mouse,aim,act,spawn,begin,newRun,pickCard,startWave,choose,select,title,cam,TYPES,ATK,HEROES,all,debris,props};
hot?.ready?hot.ready(boot):boot(hot?.data);

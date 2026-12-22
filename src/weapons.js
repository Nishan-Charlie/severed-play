/* Weapons found during a run. A weapon replaces the light and heavy attacks; the hero keeps their own special and throw,
   so the same weapon plays differently in different hands. Each has its own moves, status and scaling.
   Add one: a model in models.js (WEAPON) and a row in WEAPONS. */
import {THREE,V,TAU,rnd,pickOne,clamp,dist,yawTo,RED,toon,ink,mesh,rim,angd} from './core.js';
import {SW,WEAPON,STANCE} from './models.js';
import {puff,sparks,arcFx,cutFx,ringFx,sfx} from './fx.js';
import {G,P,L,has,stat,shake,hitstop,aim} from './state.js';
import {hit,sweep,burst,shoot,foes,near,flash,thrown,inside} from './combat.js';
import {los,mow,props,breakProp} from './world.js';
import {num} from './ui.js';
import {stir} from './air.js';
import {scene} from './core.js';
export const STATS={vig:['Vigour','8 more health, better resistance'],end:['Endurance','More stamina, faster recovery'],str:['Strength','Heavy weapons, breaks guards'],dex:['Dexterity','Fast weapons, quicker swings'],int:['Intellect','Magic weapons and charms'],arc:['Arcane','Status effects build faster, better finds']};
export const GRADE={S:.06,A:.048,B:.036,C:.026,D:.016,E:.008};
export const AFFIX={keen:['Keen','Critical hits 15% more often'],swift:['Swift','Attacks 15% faster'],bloody:['Bloodied','Builds bleed','bleed'],rimed:['Rimed','Builds frostbite','frost'],venom:['Venomous','Builds poison','poison'],hexed:['Hexed','Builds curse','curse'],mighty:['Mighty','Deals 18% more damage'],thirsty:['Thirsty','Heals 1 health per hit']};
let W=null;                       // the weapon in use, or null for the hero's own
export const cur=()=>P.using&&P.found?P.found:null;
const spd=()=>1/(1+.012*(stat('dex')-10)+(W?.affix==='swift'?.15:0));
// one weapon hit: scaled damage, status, affix, and the hero's own on-hit rule
function strike(e,n,dir,o={}){const w=W;if(!w)return;let m=w.mult*(w.affix==='mighty'?1.18:1);const b=w.affix==='keen'&&Math.random()<.15;if(b)m*=2;const st=[];if(w.status)st.push([w.status[0],w.status[1]*(o.sk??1)]);if(AFFIX[w.affix]?.[2])st.push([AFFIX[w.affix][2],16*(o.sk??1)]);
  if(hit(e,n*m,dir,{color:w.color,...o,big:o.big||b,st})){if(w.affix==='thirsty')P.hp=Math.min(P.max,P.hp+1);P.hero.weaponHit?.(e)}}
const arc=(r,a,n,o={})=>{arcFx(P.pos.x,o.y||1.1,P.pos.z,P.yaw,r,Math.min(a,6.2),W.color,{flip:o.flip??-1,tilt:o.tilt||0,follow:P.pos,life:o.life||.24});sweep({shape:a>6?'circle':'arc',r,a},P.yaw,e=>strike(e,n,P.yaw,o))};
const line=(len,w,n,o={})=>{cutFx(P.pos.x+Math.sin(P.yaw)*len/2,1.05,P.pos.z+Math.cos(P.yaw)*len/2,len,W.color,P.yaw,0,.26);sweep({shape:'line',len,w},P.yaw,e=>strike(e,n,P.yaw,o))};
const ahead=d=>({x:P.pos.x+Math.sin(P.yaw)*d,z:P.pos.z+Math.cos(P.yaw)*d});
const slam=(p,r,n,o={})=>{puff(18,p.x,.3,p.z,0xcdb58a,{spd:r*2.4,up:2,size:1,power:.4});ringFx(p.x,p.z,r,W.color,.4);sfx.slam();shake(.35);mow(p.x,p.z,r);sweep({shape:'circle',r},P.yaw,e=>strike(e,n,yawTo(p,e.pos),{heavy:1,kb:9,...o}),V(p.x,0,p.z))};
const missile=(yaw,o)=>{const w=W;shoot({x:P.pos.x,z:P.pos.z,yaw,color:w.color,dmg:0,...o,opts:{kb:0,silent:1},hit(e){const k=W;W=w;strike(e,o.n,yaw,o.so);W=k}})};
// a gust: a cone of wind that throws enemies back; pale streaks and dust run along it
const gust=(len,a,n,kb)=>{const x=P.pos.x,z=P.pos.z,y=P.yaw;arcFx(x,.9,z,y,len,a,W.color,{flip:1,life:.22});for(let i=0;i<14;i++){const o=rnd(-a/2,a/2),d=rnd(.6,len*.6);puff(1,x+Math.sin(y+o)*d,rnd(.3,1.6),z+Math.cos(y+o)*d,0xe8f6f0,{dir:y+o,cone:.2,spd:len*2.4,size:.55,life:.3})}
  stir(1);mow(x+Math.sin(y)*len/2,z+Math.cos(y)*len/2,len/2);sweep({shape:'arc',r:len,a},y,e=>strike(e,n,yawTo(P.pos,e.pos),{kb,wind:1}))};
// a whirlwind that walks forward, drags the crowd into its eye and throws them out when it dies down
function cyclone(yaw){const w=W,c=V(P.pos.x+Math.sin(yaw)*1.5,0,P.pos.z+Math.cos(yaw)*1.5);let t=0,tick=0;stir(1);
  L.haz.push({end(){},u(dt){t+=dt;tick-=dt;const sp=t<1.9?6.5:0;c.x+=Math.sin(yaw)*sp*dt;c.z+=Math.cos(yaw)*sp*dt;
    for(let i=0;i<3;i++){const a=t*14+i*2.1,h=rnd(.1,2.6),r=.5+h*.45;puff(1,c.x+Math.sin(a)*r,h,c.z+Math.cos(a)*r,i?0xe8f6f0:w.color,{size:.5,life:.25,spd:1})}
    if(Math.random()<dt*20)mow(c.x,c.z,1.6);
    for(const e of foes()){const d=dist(e.pos,c);if(d<3.4&&!e.boss){const k=Math.min(6,(3.4-d)*3)/(e.mass||1);e.kn.x+=(c.x-e.pos.x)/(d||1)*k*dt*6;e.kn.z+=(c.z-e.pos.z)/(d||1)*k*dt*6}}
    if(tick<=0){tick=.28;const k=W;W=w;for(const e of near(c.x,c.z,2.2))strike(e,7,rnd(TAU),{kb:1,wind:1,silent:1});W=k}
    if(t<2.3)return false;const k=W;W=w;ringFx(c.x,c.z,3.4,w.color,.4);puff(20,c.x,.8,c.z,0xe8f6f0,{spd:9,up:2,size:.9,life:.4});for(const e of near(c.x,c.z,3.4))strike(e,24,yawTo(c,e.pos),{kb:14,wind:1,heavy:1});W=k;sfx.slam();shake(.25);return true}})}
const step=n=>{P.combo=P.comboT>0?(P.combo+1)%n:0;P.comboT=1;return P.combo};
// run f in t seconds of game time (not setTimeout, so the manual time step keeps working); the weapon in hand then is the one that swung
const later=(t,f)=>{const w=W;L.haz.push({end(){},u(dt){if((t-=dt)>0)return false;const k=W;W=w;f();W=k;return true}})};
import {scene as SC} from './core.js';
import {solid as SOL} from './world.js';
// Slows from several sources at once (goo, dung puddles): e.sp is the enemy's speed multiplier; each source expires on its own and the original is restored
function slowE(e,key,m,t){if(e.dead||e.st==='spawn')return;(e.sl||(e.sl={}))[key]={m,t};if(e.slOn)return;e.slOn=1;e.slBase=e.sp;const off=()=>{e.sp=e.slBase;e.slOn=0;e.sl={}};
  L.haz.push({end(){if(e.slOn)off()},u(dt){if(e.dead){off();return true}let p=1,any=0;for(const k in e.sl){const s=e.sl[k];if((s.t-=dt)>0){p*=s.m;any=1}}if(!any){off();return true}e.sp=e.slBase*p;return false}})}
// Clingy Ex: goo stacks slow 15% each, four root the target; the stacks fade after 4 s, or a Blocked and Reported detonates them
function goo(e){if(e.dead||e.st==='spawn')return;e.gooT=4;if(e.rootT>0)return;e.goo=Math.min(4,(e.goo||0)+1);puff(4,e.pos.x,1,e.pos.z,0x8cf06a,{size:.6,life:.35,spd:1.5});
  if(!e.gooOn){e.gooOn=1;L.haz.push({end(){e.gooOn=0},u(dt){if(e.dead||!e.goo){e.gooOn=0;return true}if(e.rootT>0){if((e.rootT-=dt)<=0){e.goo=2;e.gooT=3;slowE(e,'goo',.7,3)}}else if((e.gooT-=dt)<=0){e.goo=0;e.gooOn=0;return true}if(Math.random()<dt*7)puff(1,e.pos.x+rnd(-.3,.3),rnd(.4,1.4)*e.f.s,e.pos.z+rnd(-.3,.3),0x8cf06a,{size:.45,life:.35,spd:.4});return false}})}
  if(e.goo>=4&&!e.boss){e.rootT=1.5;slowE(e,'root',.03,1.5);num(e.pos.x,2.6*e.f.s,e.pos.z,'Stuck','#8cf06a',20)}else slowE(e,'goo',1-(e.boss?.08:.15)*e.goo,4)}
const glob=(yaw,n,so,k=1)=>{const w=W;shoot({x:P.pos.x,z:P.pos.z,yaw,color:w.color,dmg:0,v:30,life:.5,size:.2,r:.3,opts:{kb:0,silent:1},hit(e){const q=W;W=w;strike(e,n,yaw,so);for(let i=0;i<k;i++)goo(e);W=q}})};
function popGoo(n){let c=0;for(const e of foes()){const g=e.goo;if(!g)continue;e.goo=0;e.rootT=0;if(e.sl){delete e.sl.goo;delete e.sl.root}c++;puff(10,e.pos.x,1,e.pos.z,0x8cf06a,{spd:5,up:3,size:.8,life:.4});ringFx(e.pos.x,e.pos.z,1.6,0x8cf06a,.35);strike(e,n*g,yawTo(P.pos,e.pos),{heavy:1,kb:3+g*2,big:g>=4,sk:g*.5})}if(c){sfx.boom(1);shake(.3)}return c}
// The Number Two: a lobbed pie that splats into a stink puddle that slows and builds poison; a stagger on the first touch when big
const PG=[[.2,0,0x6b4423],[.15,.2,0x7d5230],[.1,.37,0x8c5e38]].map(([r,y,c])=>[new THREE.SphereGeometry(r,10,8),y,new THREE.MeshBasicMaterial({color:c})]);
function puddle(c,r,life,stag){const w=W,seen=new Set();let t=0,tick=0;ringFx(c.x,c.z,r,0x6b4a1c,.4);puff(14,c.x,.4,c.z,0x6b4423,{spd:r*2.4,up:3,size:.9,life:.4,power:.4});
  L.haz.push({end(){},u(dt){t+=dt;tick-=dt;if(Math.random()<dt*30){const a=rnd(TAU),d=rnd(r);puff(1,c.x+Math.sin(a)*d,rnd(.1,.9),c.z+Math.cos(a)*d,Math.random()<.5?0x6b4423:0x9fd86a,{size:.7,life:.5,spd:.5})}
    const k=W;W=w;for(const e of near(c.x,c.z,r,false)){slowE(e,'mud',.5,.5);if(stag&&!seen.has(e)){seen.add(e);strike(e,2,rnd(TAU),{kb:0,stun:.5,silent:1,sk:.4})}}
    if(tick<=0){tick=.5;for(const e of near(c.x,c.z,r,false))strike(e,3,rnd(TAU),{kb:0,silent:1,sk:1.1})}W=k;return t>=life}})}
function lob(r,n,life,stag){const w=W,d=clamp(dist(P.pos,aim),3,11),T=d/17,m=new THREE.Group();for(const[g,y,mt]of PG){const b=new THREE.Mesh(g,mt);b.position.y=y-.2;m.add(b)}let t=0;
  L.haz.push({end(){},u(dt){t+=dt;m.position.y=1.05+Math.sin(Math.min(1,t/T)*Math.PI)*2.2;m.rotation.y+=9*dt;return t>T+.2}});
  shoot({mesh:m,x:P.pos.x,z:P.pos.z,yaw:P.yaw,v:17,life:T,r:.35,dmg:0,color:0x6b4423,opts:{kb:0,silent:1},end(q){const k=W;W=w;sfx.slap();shake(.15);puddle(V(q.x,0,q.z),r,life,stag);for(const e of near(q.x,q.z,r,false))strike(e,n,yawTo(q,e.pos),{kb:3,stun:stag?.4:0,heavy:stag?1:0});mow(q.x,q.z,r);W=k}})}
// Comeback Era: spins out, turns, and comes home to the player, cutting each foe once per leg; cv bends the outward path
const RGEO=new THREE.TorusGeometry(.42,.1,6,14,2.1).rotateX(Math.PI/2).translate(-.173,0,-.301),RMAT=new THREE.MeshBasicMaterial({color:0xe0a05a});
function rang(yaw,n,dst,cv,so){const w=W,m=new THREE.Mesh(RGEO,RMAT),q=m.position;q.set(P.pos.x+Math.sin(yaw)*.8,1.1,P.pos.z+Math.cos(yaw)*.8);SC.add(m);let d=0,t=0,out=true,seen=new Set(),y=yaw;
  L.haz.push({end(){m.removeFromParent()},u(dt){t+=dt;m.rotation.y+=24*dt;let v;if(out){v=Math.max(5,24*(1-d/dst));d+=v*dt;y+=cv*dt;const nx=q.x+Math.sin(y)*v*dt,nz=q.z+Math.cos(y)*v*dt;if(SOL(nx,nz)||d>=dst){out=false;seen=new Set()}else{q.x=nx;q.z=nz}}
    else{y=yawTo(q,P.pos);v=14+t*10;q.x+=Math.sin(y)*v*dt;q.z+=Math.cos(y)*v*dt}
    puff(1,q.x,1.1,q.z,w.color,{size:.4,life:.2,spd:.2});for(const e of foes())if(!seen.has(e)&&dist(e.pos,q)<e.r+.8){seen.add(e);const k=W;W=w;strike(e,out?n:n*.9,y,so);W=k}
    for(const p of[...props])if(!p.pillar&&dist(p,q)<p.r+.6)breakProp(p,{x:Math.sin(y),z:Math.cos(y)});return(!out&&dist(q,P.pos)<.9)||t>4}})}
let tolls=0;                      // Bell Glaive: swings landed, every fifth tolls a shockwave
// Eclipse Bow: where the orb stops, a pull field drags the crowd to its centre for two seconds, then bursts
function well(q,w){const c=V(q.x,0,q.z);let t=0;ringFx(c.x,c.z,5.2,w.color,.4);
  L.haz.push({end(){},u(dt){t+=dt;for(let i=0;i<3;i++){const a=t*9+i*2.1,r=3.4*(1-t/2)+.3;puff(1,c.x+Math.sin(a)*r,.4+i*.5,c.z+Math.cos(a)*r,i?0x6b4aa8:w.color,{size:.5,life:.25,spd:.3})}
    for(const e of foes()){const d=dist(e.pos,c);if(d<5.2&&!e.boss){const k=Math.min(7,(5.2-d)*2.6)/(e.mass||1);e.kn.x+=(c.x-e.pos.x)/(d||1)*k*dt*6;e.kn.z+=(c.z-e.pos.z)/(d||1)*k*dt*6}}
    if(t<2)return false;burst(c.x,c.z,3.4,70*w.mult,w.color,{heavy:1,stun:.8});return true}})}
export const WEAPONS=[
 {id:'numbertwo',name:'The Number Two',kind:'Dung launcher',floor:1,ranged:1,grades:{arc:'B',dex:'D'},status:['poison',24],color:0x8a5a2c,cost:{light:9,heavy:26},icons:['bullet','flame'],moves:['Stinky Lob: Lobs a steaming pie that splats into a small stink puddle that slows and builds poison','Bombastic Side Eye: A huge splat and a big puddle; whoever stands in it staggers'],
  light(){const s=spd();return{dur:.5*s,at:[.16*s],cancel:.36*s,arm:t=>[0,t<.14?-.35:.02],k:28,mv:.55,fn(){sfx.shot();lob(1.7,10,2.5,0)}}},
  heavy(){const s=spd();return{dur:.85*s,at:[.34*s],poise:1,arm:t=>SW.v[t<.3?0:1],k:20,mv:.2,fn(){sfx.pop();shake(.2);lob(2.9,26,3.5,1)}}}},
 {id:'chopped',name:'Chopped',kind:'Greataxe',floor:0,grades:{str:'B'},status:null,color:0xc0c8d4,cost:{light:13,heavy:30},icons:['slam','slash'],moves:['Chop Chop: Slow, huge arcs that cleave through a crowd','Let It Rip: Spin for over a second, hitting over and over while you keep moving'],
  light(){const c=step(2),s=spd();return{dur:.66*s,at:[.3*s],cancel:.5*s,poise:1,arm:t=>SW[c?'b':'h'][t<.28?0:1],k:20,mv:.3,lunge:t=>t<.34?4:0,fn(){sfx.swing();arc(4.3,3,28,{flip:c?1:-1,kb:9,life:.34})}}},
  heavy(){const s=spd();return{dur:1.35*s,at:[...Array(8)].map((_,i)=>(.18+i*.14)*s),poise:1,arm:t=>[Math.sin(t*24)*2.4,0],k:26,mv:.85,fn(i){sfx.swing();arc(3.8,6.28,i===7?22:7,{kb:i===7?11:1,stun:i===7?.4:.1,life:.2,heavy:i===7?1:0})}}}},
 {id:'clingy',name:'Clingy Ex',kind:'Goo gun',floor:2,ranged:1,grades:{dex:'B',arc:'C'},status:null,color:0x8cf06a,cost:{light:5,heavy:26},icons:['bullet','thread'],moves:['Texts at 3 AM: Fast goo globs; each one that lands sticks and slows 15%, and four stacks root the foe','Blocked and Reported: Detonates all the goo on every foe for damage per stack'],
  light(){const s=spd();return{dur:.28*s,at:[.07*s],cancel:.2*s,arm:t=>[0,t<.07?-.2:.03],k:42,mv:.65,fn(){sfx.pew?.();sfx.shot();glob(P.yaw+rnd(-.05,.05),6,{kb:1})}}},
  heavy(){const s=spd();return{dur:.7*s,at:[.22*s],arm:t=>[0,t<.2?-.4:.05],k:26,mv:.3,fn(){sfx.gun(1);if(!popGoo(10))glob(P.yaw,14,{kb:3,heavy:1},2)}}}},
 {id:'skillet',name:'Bussin Skillet',kind:'Frying pan',floor:0,grades:{str:'C',dex:'C'},status:null,color:0xe8e2d4,cost:{light:9,heavy:22},icons:['slam','shield'],moves:['Bonk Appetit: Big BONK swings with strong knockback and a high clang','Return to Sender: A swat that stuns and opens a short parry window'],
  light(){const c=step(2),s=spd();return{dur:.46*s,at:[.18*s],cancel:.34*s,poise:1,arm:t=>SW[c?'b':'h'][t<.16?0:1],k:26,mv:.35,lunge:t=>t<.2?4:0,fn(){sfx.parry(.6);sfx.slap();shake(.2);hitstop(.04);arc(3,1.8,17,{flip:c?1:-1,kb:14,stun:.2,life:.2})}}},
  heavy(){const s=spd();return{dur:.66*s,at:[.04*s,.24*s],poise:1,arm:t=>SW.t[t<.22?0:1],k:24,mv:.25,fn(i){if(!i){sfx.swing();P.parry=Math.max(P.parry,.5*(1+.4*has('iron')))}else{sfx.parry(1);sfx.slap();shake(.25);hitstop(.05);arc(3,2.3,18,{heavy:1,kb:11,stun:1.1,life:.22})}}}}},
 {id:'comeback',name:'Comeback Era',kind:'Boomerang',floor:1,ranged:1,grades:{dex:'A'},status:null,color:0xe0a05a,cost:{light:7,heavy:24},icons:['arrow','recall'],moves:['Comeback Arc: Throws a spinning boomerang that hits on the way out and on the way back','Villain Era: Three boomerangs at once, in a fan'],
  light(){const s=spd();return{dur:.4*s,at:[.13*s],cancel:.3*s,arm:t=>[0,t<.12?-.3:.03],k:34,mv:.6,fn(){sfx.shot();rang(P.yaw,12,9,0,{kb:3})}}},
  heavy(){const s=spd();return{dur:.64*s,at:[.22*s],arm:t=>[0,t<.2?-.4:.05],k:26,mv:.3,fn(){sfx.shot();shake(.15);for(const o of[-.5,0,.5])rang(P.yaw+o,10,8.5,-o*1.8,{kb:3,heavy:1})}}}},
 {id:'spear',name:'Lowkey Spear',kind:'Spear',floor:0,grades:{dex:'C',str:'D'},status:null,color:0xd9c9a0,cost:{light:8,heavy:24},icons:['pierce','dash'],moves:['Lowkey Pokes: Three long pokes in a line','Highkey Vault: Vault over the crowd and stab where you land'],
  light(){const c=step(3),s=spd();return{dur:(c===2?.4:.3)*s,at:[.11*s],cancel:.22*s,arm:t=>t<.1?[.6,.1]:[0,0],k:32,mv:.45,lunge:t=>t<.14?5:0,fn(){sfx.swing();line(c===2?6.6:5.6,1.1,c===2?15:10,{kb:c===2?5:2})}}},
  heavy(){const s=spd();return{dur:.72*s,at:[.08*s,.5*s],thru:1,arm:t=>t<.46?[0,-.9]:[0,0],k:36,mv:0,lunge:t=>t>.08&&t<.46?15:0,fn(i){if(!i){sfx.dash();P.inv=Math.max(P.inv,.46*s)}else{sfx.slam();shake(.25);puff(10,P.pos.x,.3,P.pos.z,0xcdb58a,{spd:6,up:2,size:.8});line(5,1.5,32,{heavy:1,kb:6,sk:1.5})}}}}},
 {id:'buckler',name:'The Ick Shield',kind:'Sword and buckler',floor:0,grades:{str:'D',dex:'D'},status:null,color:0xc8d0da,cost:{light:7,heavy:20},icons:['slash','shield'],moves:['Slay Slashes: Three quick sword cuts','Back Off Bash: A shield bash that opens a parry window'],
  light(){const c=step(3),s=spd();return{dur:(c===2?.34:.24)*s,at:[.08*s],cancel:.16*s,arm:t=>SW[c%2?'b':'h'][t<.07?0:1],k:38,mv:.5,lunge:t=>t<.1?4:0,fn(){sfx.cut();arc(c===2?3.3:2.9,c===2?1.9:1.6,c===2?13:9,{flip:c%2?1:-1,kb:c===2?5:2})}}},
  heavy(){const s=spd();return{dur:.5*s,at:[.14*s],poise:1,arm:t=>SW.t[t<.12?0:1],k:30,mv:.25,lunge:t=>t<.2?5:0,fn(){sfx.slam();shake(.25);hitstop(.04);P.parry=Math.max(P.parry,.4*(1+.4*has('iron')));arc(2.6,1.7,16,{heavy:1,kb:13,stun:.6,life:.2})}}}},
 {id:'cleaver',name:'Let Him Cook',kind:'Cleaver',floor:0,grades:{str:'B',vig:'D'},status:['bleed',20],color:0xb8503c,cost:{light:11,heavy:26},icons:['slam','slash'],moves:['Cook Chops: Slow chops, every third one bites deep','You\'re Cooked: An overhead chop that splits the ground'],
  light(){const c=step(3),s=spd();return{dur:.5*s,at:[.2*s],cancel:.36*s,poise:1,arm:t=>SW.v[t<.18?0:1],k:24,mv:.3,lunge:t=>t<.26?4:0,fn(){sfx.swing();arc(3,1.6,c===2?30:20,{kb:c===2?6:3,sk:c===2?2.4:1,heavy:c===2?1:0})}}},
  heavy(){const s=spd();return{dur:.9*s,at:[.46*s],poise:1,arm:t=>SW.v[t<.42?0:1],k:18,mv:.15,fn(){slam(ahead(2.1),2.5,44,{sk:1.8,stun:.4})}}}},
 {id:'slingstaff',name:'Yeet Stick',kind:'Sling staff',floor:0,ranged:1,grades:{dex:'C',str:'D'},status:null,color:0xb7a68a,cost:{light:8,heavy:22},icons:['bullet','arrow'],moves:['Yeet: Lobs a stone that stuns for a moment','Triple Yeet: Three stones in a spread'],
  light(){const s=spd();return{dur:.44*s,at:[.12*s],cancel:.34*s,arm:t=>[0,t<.12?-.3:.02],k:30,mv:.65,fn(){sfx.shot();missile(P.yaw,{v:25,life:.6,n:12,size:.2,so:{stun:.45,kb:3}})}}},
  heavy(){const s=spd();return{dur:.6*s,at:[.2*s],arm:t=>[0,t<.2?-.4:.05],k:26,mv:.35,fn(){sfx.shot();shake(.15);for(const o of[-.26,0,.26])missile(P.yaw+o,{v:24,life:.55,n:10,size:.2,so:{stun:.4,kb:4}})}}}},
 {id:'sickle',name:'Situationship Sickle',kind:'Chain sickle',floor:1,grades:{dex:'B',arc:'C'},status:['bleed',14],color:0xd7dde6,cost:{light:10,heavy:26},icons:['recall','thread'],moves:['Mixed Signals: Medium arcs, one hand then the other','Come Back Here: Hurl the sickle and drag the foes back to you'],
  light(){const c=step(2),s=spd();return{dur:.38*s,at:[.13*s],cancel:.27*s,arm:t=>SW[c?'b':'h'][t<.12?0:1],k:30,mv:.5,lunge:t=>t<.15?4:0,fn(){sfx.cut();arc(4.2,2.1,15,{flip:c?1:-1,kb:3})}}},
  heavy(){const s=spd();return{dur:.66*s,at:[.24*s],arm:t=>SW.t[t<.22?0:1],k:24,mv:.3,fn(){sfx.dash();shake(.2);line(8.5,1.7,24,{kb:-12,sk:1.4,heavy:1})}}}},
 {id:'tonfa',name:'NPC Beaters',kind:'Twin tonfa',floor:1,grades:{dex:'A',str:'D'},status:null,color:0xe8a05a,cost:{light:6,heavy:22},icons:['fist','slide'],moves:['NPC Combo: Four very fast strikes that build stagger','Side Quest Spin: A spinning flurry all around you'],
  light(){const c=step(4),s=spd();return{dur:(c===3?.3:.17)*s,at:[.05*s],cancel:.1*s,arm:t=>SW[c%2?'b':'h'][t<.05?0:1],armB:c%2?()=>[1,.1]:()=>[-.9,.1],k:48,mv:.6,lunge:t=>t<.1?6:0,fn(){sfx.cut();arc(c===3?2.7:2.2,c===3?2.4:1.5,c===3?9:5,{flip:c%2?1:-1,kb:c===3?6:1,stun:c===3?.5:.12})}}},
  heavy(){const s=spd();return{dur:.62*s,at:[.1,.2,.3,.4,.5].map(t=>t*s),arm:t=>[Math.sin(t*26)*2.2,0],armB:t=>[-Math.sin(t*26)*2.2,0],k:46,mv:.35,fn(i){sfx.swing();arc(2.7,6.28,i===4?11:6,{kb:i===4?9:1,stun:.15,life:.18})}}}},
 {id:'hornbow',name:'No Cap Bow',kind:'Bow',floor:1,ranged:1,grades:{dex:'B',str:'D'},status:null,color:0xe6d6a8,cost:{light:7,heavy:26},icons:['arrow','pierce'],moves:['No Cap Shot: A quick arrow','Caught in 4K: A drawn arrow that pierces everything in its path'],
  light(){const s=spd();return{dur:.34*s,at:[.1*s],cancel:.26*s,arm:t=>[0,t<.1?-.2:.03],k:34,mv:.7,fn(){sfx.shot();missile(P.yaw,{v:34,life:.6,n:13,size:.14,mesh:thrown('kunai',.9),so:{kb:3}})}}},
  heavy(){const s=spd();return{dur:.78*s,at:[.46*s],arm:t=>[0,t<.44?-.5:.05],k:22,mv:.15,step(){if(P.t<.44*s)puff(1,P.pos.x+Math.sin(P.yaw)*.9+rnd(-.2,.2),rnd(.8,1.3),P.pos.z+Math.cos(P.yaw)*.9+rnd(-.2,.2),W.color,{size:.3,life:.2})},fn(){sfx.gun(1);shake(.25);missile(P.yaw,{v:46,life:.7,n:40,r:.5,size:.2,mesh:thrown('kunai',1.5),pierce:1,so:{heavy:1,big:1,kb:8,sk:1.5}})}}}},
 {id:'censer',name:'Toxic Trait Flail',kind:'Flail',floor:1,grades:{str:'C',arc:'B'},status:['poison',22],color:0x9fd86a,cost:{light:12,heavy:28},icons:['flame','slam'],moves:['Red Flags: Wide swinging arcs','Toxic Trait Cloud: A spin that leaves a poison cloud behind'],
  light(){const c=step(2),s=spd();return{dur:.46*s,at:[.17*s],cancel:.32*s,poise:1,arm:t=>SW[c?'b':'h'][t<.16?0:1],k:24,mv:.4,lunge:t=>t<.2?4:0,fn(){sfx.swing();arc(4,2.6,20,{flip:c?1:-1,kb:4,life:.28})}}},
  heavy(){const s=spd();return{dur:.78*s,at:[.3*s],poise:1,arm:t=>[Math.sin(t*20)*2.4,0],k:20,mv:.3,fn(){sfx.slam();shake(.25);arc(3.8,6.28,22,{kb:6,sk:1.4,heavy:1,life:.3});const w=W,c=V(P.pos.x,0,P.pos.z);let t=0,tick=0;
    L.haz.push({end(){},u(dt){t+=dt;tick-=dt;for(let i=0;i<3;i++){const a=rnd(TAU),r=rnd(2.6);puff(1,c.x+Math.sin(a)*r,rnd(.2,1.2),c.z+Math.cos(a)*r,i?0x7fb03a:w.color,{size:.8,life:.5,spd:.6})}
      if(tick<=0){tick=.4;const k=W;W=w;for(const e of near(c.x,c.z,2.8))strike(e,5,rnd(TAU),{kb:0,silent:1,sk:1.6});W=k}
      return t>=3}})}}}},
 {id:'daggers',name:'Lil Stabbies',kind:'Twin daggers',grades:{dex:'A',arc:'C'},status:['bleed',17],color:0xff8a94,cost:{light:7,heavy:22},icons:['knife','fan'],moves:['Stab Spam: Four very quick stabs','Drip Flurry: A forward flurry of five cuts'],
  light(){const c=step(4),s=spd();return{dur:(c===3?.32:.18)*s,at:[.05*s],cancel:.11*s,arm:t=>SW[c%2?'b':'h'][t<.05?0:1],armB:c%2?()=>[1,.1]:()=>[-.9,.1],k:46,mv:.55,lunge:t=>t<.12?7:0,fn(){sfx.cut();arc(c===3?2.8:2.4,c===3?2.6:1.7,c===3?14:8,{flip:c%2?1:-1,kb:2})}}},
  heavy(){const s=spd();return{dur:.56*s,at:[.08,.16,.24,.32,.42].map(t=>t*s),arm:t=>SW[(t*12|0)%2?'b':'h'][1],armB:t=>[(t*12|0)%2?1:-.8,.1],k:50,mv:.2,lunge:t=>t<.44?8:0,fn(i){sfx.cut();arc(2.6,2.2,9,{flip:i%2?1:-1,kb:1,life:.16})}}}},
 {id:'katana',name:'Plot Armor',kind:'Long katana',grades:{dex:'B',str:'D',arc:'C'},status:['bleed',22],color:0xff5a68,cost:{light:12,heavy:28},icons:['slash','sheath'],moves:['Main Character Slice: Long, clean cuts','Anime Dash Cut: A drawn cut that crosses the whole field'],
  light(){const c=step(2),s=spd();return{dur:.36*s,at:[.12*s],cancel:.25*s,arm:t=>SW[c?'b':'h'][t<.11?0:1],k:30,mv:.4,lunge:t=>t<.18?6:0,fn(){sfx.cut();arc(3.7,2,17,{flip:c?1:-1})}}},
  heavy(){const s=spd();return{dur:.72*s,at:[.4*s],arm:t=>t<.38?[-1.5,.6]:SW.h[1],armB:t=>t<.38?[.5,.9]:[-.2,1],k:26,mv:.1,crouch:.88,fn(){sfx.dash();shake(.3);hitstop(.04);line(9.5,2,46,{sk:2.2,heavy:1,kb:4})}}}},
 {id:'scythe',name:'Ratio Reaper',kind:'Reaper',grades:{str:'C',arc:'A'},status:['curse',24],color:0xc48aff,cost:{light:15,heavy:32},icons:['wave','recall'],moves:['Get Ratioed: Huge arcs that drag enemies inward','Triple Ratio: Three full turns'],
  light(){const c=step(2),s=spd();return{dur:.54*s,at:[.22*s],cancel:.4*s,poise:1,arm:t=>SW[c?'b':'h'][t<.2?0:1],k:20,mv:.35,lunge:t=>t<.3?4:0,fn(){sfx.swing();arc(4.5,2.9,23,{flip:c?1:-1,kb:-7,life:.3})}}},
  heavy(){const s=spd();return{dur:1.02*s,at:[.2,.48,.76].map(t=>t*s),poise:1,arm:t=>[Math.sin(t*22)*2.4,0],k:30,mv:.6,fn(i){sfx.swing();arc(4.5,6.28,19,{kb:i===2?14:-4,life:.28})}}}},
 {id:'hammer',name:'Bonk Certified',kind:'Colossal hammer',grades:{str:'S'},status:null,color:0xffd97a,cost:{light:20,heavy:36},icons:['slam','stomp'],moves:['Certified Bonk: A slow blow that stuns','Bonk Bonk Bonk: Three shocks rolling forward'],
  light(){const s=spd();return{dur:.8*s,at:[.4*s],poise:1,arm:t=>SW.v[t<.36?0:1],k:18,mv:.2,lunge:t=>t>.2&&t<.4?7:0,fn(){slam(ahead(2.2),2.7,50,{stun:.7})}}},
  heavy(){const s=spd();return{dur:1.15*s,at:[.55,.7,.85].map(t=>t*s),poise:1,arm:t=>SW.v[t<.5?0:1],k:16,mv:.1,fn(i){slam(ahead(2.4+i*2.7),2.3+i*.35,38,{stun:.6})}}}},
 {id:'halberd',name:'Cold Take',kind:'Halberd',grades:{str:'C',dex:'C',int:'D'},status:['frost',24],color:0xa8e4ff,cost:{light:12,heavy:26},icons:['pierce','dash'],moves:['Frosty Pokes: Two long thrusts, then a sweep','Freezer Burn Rush: A charging thrust through everything'],
  light(){const c=step(3),s=spd();return{dur:(c===2?.54:.34)*s,at:[(c===2?.22:.12)*s],cancel:.25*s,arm:t=>c===2?SW.h[t<.2?0:1]:t<.11?[.6,.1]:[0,0],k:32,mv:.35,lunge:t=>t<.16?5:0,fn(){sfx.swing();c===2?arc(4.4,2.7,26,{kb:9}):line(5.8,1.3,20,{kb:3})}}},
  heavy(){return{dur:.6,at:[.1,.46],thru:1,arm:()=>[0,0],k:40,mv:0,lean:.4,lunge:t=>t>.1&&t<.42?26:0,fn(i){if(!i){sfx.dash();P.inv=Math.max(P.inv,.2)}},step(){if(P.t<.1||P.t>.44)return;puff(2,P.pos.x,1,P.pos.z,W.color,{size:.6,life:.3});mow(P.pos.x,P.pos.z,1);for(const e of foes())if(!P.hits.has(e)&&dist(e.pos,P.pos)<e.r+1.4){P.hits.add(e);strike(e,38,P.yaw+rnd(-.6,.6),{heavy:1,kb:10,sk:1.8})}for(const q of[...props])if(!q.pillar&&dist(q,P.pos)<1.2)breakProp(q,P.dir)}}}},
 {id:'fan',name:'Big Fan Energy',kind:'War fan',wind:1,grades:{dex:'B',int:'C'},status:null,color:0x7fe6cc,cost:{light:8,heavy:28},icons:['fan','wave'],moves:['Hater Blower: Gusts that throw enemies back','Vibe Tornado: A whirlwind that drags the crowd along'],
  light(){const c=step(3),s=spd();return{dur:(c===2?.46:.3)*s,at:[(c===2?.16:.1)*s],cancel:.22*s,arm:t=>SW[c%2?'b':'h'][t<.09?0:1],k:34,mv:.55,lunge:t=>t<.1?3:0,fn(){sfx.swing();c===2?gust(5.6,1.7,15,16):gust(4.4,1.15,9,10)}}},
  heavy(){const s=spd();return{dur:.72*s,at:[.32*s],arm:t=>SW.s[t<.3?0:1],k:22,mv:.25,step(){if(P.t<.32*s){const a=P.t*30;puff(1,P.pos.x+Math.sin(a)*1.2,rnd(.3,1.8),P.pos.z+Math.cos(a)*1.2,0xe8f6f0,{size:.45,life:.25})}},fn(){sfx.dash();cyclone(P.yaw)}}}},
 {id:'whip',name:'Rizz Lasso',kind:'Whip',grades:{dex:'C',arc:'B'},status:['poison',26],color:0xb6e04a,cost:{light:9,heavy:24},icons:['thread','recall'],moves:['W Rizz Crack: Cracks at long range','Rizz Them In: A full circle that pulls enemies in'],
  light(){const c=step(2),s=spd();return{dur:.34*s,at:[.13*s],cancel:.24*s,arm:t=>SW[c?'b':'h'][t<.12?0:1],k:30,mv:.6,fn(){sfx.cut();arc(6.3,1.15,14,{flip:c?1:-1,kb:2,life:.2})}}},
  heavy(){const s=spd();return{dur:.66*s,at:[.26*s],arm:t=>SW.s[t<.24?0:1],k:22,mv:.4,fn(){sfx.swing();arc(6.3,6.28,22,{kb:-12,sk:1.6,life:.32})}}}},
 {id:'moonblade',name:'Delulu Moonblade',kind:'Magic great sword',grades:{str:'D',int:'A'},status:['frost',10],color:0x9fd0ff,cost:{light:15,heavy:32},icons:['moon','wave'],moves:['Moonbeam Delusion: Every swing throws a wave of moonlight','Full Delulu: A great wave that cuts through everything'],
  light(){const c=step(2),s=spd();return{dur:.5*s,at:[.2*s],cancel:.36*s,poise:1,arm:t=>SW[c?'b':'h'][t<.18?0:1],k:22,mv:.4,lunge:t=>t<.26?4:0,fn(){sfx.swing();arc(3.6,2.2,20,{flip:c?1:-1});missile(P.yaw,{v:20,life:.5,n:13,r:1.1,mesh:thrown('wave',.72),pierce:1,so:{sk:.6}})}}},
  heavy(){const s=spd();return{dur:.95*s,at:[.55*s],poise:1,arm:t=>SW.v[t<.5?0:1],k:16,mv:.15,step(){if(P.t<.5*s)puff(1,P.pos.x+rnd(-1,1),rnd(.3,2),P.pos.z+rnd(-1,1),W.color,{size:.5,life:.35})},fn(){sfx.slam();shake(.35);missile(P.yaw,{v:23,life:.9,n:62,r:1.9,mesh:thrown('wave',1.35),pierce:1,so:{heavy:1,big:1,sk:2.4,kb:8}})}}}},
 {id:'staff',name:'Touch Grass Staff',kind:'Staff',ranged:1,grades:{int:'A',arc:'D'},status:['poison',13],color:0x9ccc3a,cost:{light:9,heavy:26},icons:['bolt','rib'],moves:['Touch Grass: Three seeking thorns','Grass Diff: A thicket erupts where you aim'],
  light(){const s=spd();return{dur:.36*s,at:[.1*s],cancel:.26*s,arm:()=>[0,.05],k:30,mv:.7,fn(){sfx.shot();for(const o of[-.22,0,.22])missile(P.yaw+o,{v:23,life:.7,n:9,size:.17,home:6})}}},
  heavy(){const s=spd();return{dur:.6*s,at:[.24*s],arm:t=>[0,t<.22?-1.7:.2],k:24,mv:.2,fn(){const d=clamp(dist(P.pos,aim),2,10),p=ahead(d);for(let i=0;i<14;i++){const a=rnd(TAU),r=rnd(2.6);cutFx(p.x+Math.sin(a)*r,.8,p.z+Math.cos(a)*r,2.2,W.color,rnd(TAU),-1.25,.5,rnd(.1))}slam(p,3,42,{sk:2.4,stun:.5})}}}},
 {id:'crossbow',name:'Big Back Ballista',kind:'Crossbow',ranged:1,grades:{str:'C',dex:'B'},status:null,color:0xffc27a,cost:{light:10,heavy:28},icons:['arrow','fan'],moves:['Bussin Bolt: A heavy bolt that pierces two foes','Triple Bussin: Three exploding bolts'],
  light(){const s=spd();return{dur:.46*s,at:[.07*s],cancel:.38*s,arm:t=>[0,t<.12?-.25:.02],k:30,mv:.65,fn(){sfx.gun();P.kn.x-=Math.sin(P.yaw)*3;P.kn.z-=Math.cos(P.yaw)*3;missile(P.yaw,{v:42,life:.55,n:32,r:.35,size:.18,pierce:1,so:{kb:9}})}}},
  heavy(){const s=spd();return{dur:.75*s,at:[.16*s],arm:t=>[0,t<.2?-.35:.05],k:26,mv:.3,fn(){sfx.gun(1);shake(.3);const w=W;for(const o of[-.2,0,.2])shoot({x:P.pos.x,z:P.pos.z,yaw:P.yaw+o,v:28,life:.55,dmg:6,size:.22,color:w.color,end:q=>burst(q.x,q.z,2.6,30*w.mult,0xff9a3a,{heavy:1})})}}}},
 {id:'rapier',name:'Sheesh Rapier',kind:'Rapier',floor:2,grades:{dex:'A'},status:null,color:0xffd97a,cost:{light:7,heavy:24},icons:['pierce','dash'],moves:['Sheesh Pokes: Quick narrow thrusts; after a perfect dodge the next thrust is a sure critical','SHEEEESH Lunge: A lunge that runs through a whole line, hardest on the first foe'],
  light(){const c=step(3),s=spd();return{dur:.27*s,at:[.07*s],cancel:.17*s,arm:t=>SW.t[t<.06?0:1],k:46,mv:.55,lunge:t=>t<.1?6:0,fn(){sfx.cut();const r=P.perfect;if(r){P.perfect=false;num(P.pos.x,2.8,P.pos.z,'Riposte','#ffe9a8',24)}line(c===2?4.8:4.2,.9,r?34:c===2?17:13,{kb:2,big:r})}}},
  heavy(){const s=spd();return{dur:.62*s,at:[.26*s],arm:t=>t<.24?[-.9,.5]:SW.t[1],k:30,mv:.1,lunge:t=>t>.22&&t<.4?24:0,fn(){sfx.dash();shake(.25);line(6.2,1.1,62,{heavy:1,kb:4,sk:1.5})}}}},
 {id:'gauntlets',name:'It\'s Giving Fire',kind:'Fist weapons',floor:2,grades:{str:'B',dex:'C'},status:null,color:0xff7a2a,cost:{light:8,heavy:26},icons:['fist','flame'],moves:['Hands Rated E: Four punches trailing embers; the fourth hurls them back','Spicy Uppercut: A rising uppercut that stuns and bursts into fire'],
  light(){const c=step(4),s=spd();return{dur:(c===3?.4:.24)*s,at:[.08*s],cancel:.16*s,arm:t=>SW.t[t<.07?0:1],armB:c%2?()=>[.3,.9]:()=>[-.1,1],k:42,mv:.5,lunge:t=>t<.12?(c===3?9:5):0,fn(){const p=ahead(1.5);sfx.hit();sparks(c===3?22:10,p.x,1.1,p.z,0xff7a2a,{spd:9,dir:P.yaw,cone:.9});puff(5,p.x,1,p.z,0xffb347,{size:.7,life:.3,spd:2});arc(c===3?2.7:2.3,c===3?1.9:1.5,c===3?26:11,{flip:c%2?1:-1,kb:c===3?11:3,heavy:c===3?1:0})}}},
  heavy(){const s=spd();return{dur:.7*s,at:[.3*s],poise:1,arm:t=>SW.v[t<.28?0:1],armB:t=>[0,t<.28?-.6:1.2],k:24,mv:.15,lunge:t=>t>.2&&t<.34?8:0,fn(){const p=ahead(1.7);sparks(40,p.x,.8,p.z,0xff7a2a,{spd:14});puff(18,p.x,.8,p.z,0xffb347,{spd:7,up:6,size:1,life:.5,power:.5});slam(p,2.5,40,{stun:1.4,kb:5})}}}},
 {id:'lanterns',name:'Hot and Cold Lanterns',kind:'Twin lanterns',floor:2,grades:{int:'B',arc:'C'},status:['frost',16],color:0x8fe0ff,cost:{light:9,heavy:28},icons:['star','moon'],moves:['Left on Read: Swings alternate: the pale lantern builds frost, the green one builds poison','Double Text Slam: Both lanterns slam down in a small blast'],
  light(){const c=step(2),s=spd();return{dur:.4*s,at:[.15*s],cancel:.28*s,arm:t=>SW[c?'b':'h'][t<.14?0:1],armB:c?()=>[1,.1]:()=>[-.9,.1],k:30,mv:.5,lunge:t=>t<.18?3:0,fn(){sfx.swing();W.status=c?['poison',17]:['frost',17];W.color=c?0x9ee86a:0x8fe0ff;arc(3,2.1,13,{flip:c?1:-1,kb:3})}}},
  heavy(){const s=spd();return{dur:.8*s,at:[.4*s],poise:1,arm:t=>SW.v[t<.36?0:1],armB:t=>[.2,t<.36?-2.2:.2],k:20,mv:.15,fn(){W.status=['frost',22];const p=ahead(2.2);slam(p,2.6,30,{stun:.6});burst(p.x,p.z,2.2,18*W.mult,0x9ee86a,{heavy:1,st:[['poison',22]]})}}}},
 {id:'glaive',name:'Push Notification',kind:'Glaive',floor:2,grades:{str:'B',dex:'C'},status:null,color:0xe6c35a,cost:{light:12,heavy:30},icons:['moon','wave'],moves:['Ding Ding Ding: Wide sweeps; every fifth one tolls a ring shockwave','Spam Spin: Two big spinning sweeps'],
  light(){const c=step(2),s=spd();return{dur:.46*s,at:[.18*s],cancel:.32*s,arm:t=>SW[c?'b':'h'][t<.16?0:1],k:24,mv:.4,lunge:t=>t<.24?4:0,fn(){sfx.swing();arc(4.4,2.8,22,{flip:c?1:-1,kb:4,life:.28});if(++tolls%5===0){sfx.horn();slam({x:P.pos.x,z:P.pos.z},5.2,30,{kb:12,stun:.4})}}}},
  heavy(){const s=spd();return{dur:.92*s,at:[.3*s,.58*s],poise:1,arm:t=>[Math.sin(t*20)*2.4,0],k:28,mv:.5,fn(i){sfx.swing();arc(4.6,6.28,i?34:26,{kb:i?13:-3,life:.3,heavy:i})}}}},
 {id:'idolbreaker',name:'Sigma Grindset',kind:'Greatsword',floor:3,grades:{str:'A'},status:null,color:0xffb347,cost:{light:16,heavy:36},icons:['slam','slash'],moves:['Grindset Cuts: Heavy cuts that hit up to half again harder on a long kill streak','Sigma Split: A slam that splits the ground in a long line'],
  light(){const c=step(2),s=spd();return{dur:.6*s,at:[.26*s],cancel:.44*s,poise:1,arm:t=>SW[c?'b':'h'][t<.24?0:1],k:18,mv:.3,lunge:t=>t<.3?5:0,fn(){sfx.swing();arc(4,2.5,38*(1+Math.min(.5,(P.streak||0)*.025)),{flip:c?1:-1,kb:7,life:.3})}}},
  heavy(){const s=spd();return{dur:1.1*s,at:[.58*s],poise:1,arm:t=>SW.v[t<.54?0:1],k:14,mv:.1,fn(){sfx.slam();shake(.5);hitstop(.05);for(let i=1;i<9;i++){const p=ahead(i*1.25);puff(8,p.x,.3,p.z,0xcdb58a,{spd:5,up:3,size:1,power:.4});sparks(4,p.x,.4,p.z,0xffb347,{spd:6});ringFx(p.x,p.z,1.2,W.color,.35)}line(10,2.6,90*(1+Math.min(.5,(P.streak||0)*.025)),{heavy:1,kb:10,sk:2,stun:.6})}}}},
 {id:'ribbons',name:'Ate No Crumbs',kind:'Ribbon whip',floor:3,grades:{dex:'A',arc:'B'},status:['bleed',20],color:0xff6fa8,cost:{light:9,heavy:26},icons:['thread','fan'],moves:['Slay Lash: Each lash throws three ribbons in a fan','Left No Crumbs: A full circle of ribbons that drags every enemy in'],
  light(){const c=step(2),s=spd();return{dur:.32*s,at:[.12*s],cancel:.22*s,arm:t=>SW[c?'b':'h'][t<.11?0:1],k:34,mv:.6,fn(){sfx.cut();const y=P.yaw;for(const o of[0,-.35,.35]){P.yaw=y+o;arc(5.6,.55,o?7:9,{flip:c?1:-1,kb:2,life:.2})}P.yaw=y}}},
  heavy(){const s=spd();return{dur:.7*s,at:[.24*s,.42*s],arm:t=>SW.s[t<.22?0:1],k:22,mv:.4,fn(i){sfx.swing();arc(6.4,6.28,i?26:20,{kb:-13,sk:1.8,life:.34})}}}},
 {id:'eclipse',name:'Rent Free Bow',kind:'Bow',ranged:1,floor:3,grades:{int:'A',dex:'C'},status:null,color:0xb28cff,cost:{light:9,heavy:30},icons:['arrow','moon'],moves:['Living Rent Free: Fast piercing arrows that lean toward their mark','Main Event Horizon: An orb that opens a pull field, drags enemies to its centre, then bursts'],
  light(){const s=spd();return{dur:.4*s,at:[.12*s],cancel:.3*s,arm:t=>[0,t<.14?-.3:.02],k:32,mv:.7,fn(){sfx.shot();missile(P.yaw,{v:40,life:.6,n:30,r:.3,size:.15,pierce:1,home:2,so:{kb:3}})}}},
  heavy(){const s=spd();return{dur:.72*s,at:[.22*s],arm:t=>[0,t<.2?-.4:.05],k:26,mv:.25,fn(){sfx.gun(1);shake(.2);const w=W;shoot({x:P.pos.x,z:P.pos.z,yaw:P.yaw,v:20,life:.7,dmg:0,size:.5,r:.5,color:w.color,opts:{silent:1},end:q=>well(q,w)})}}}},
 {id:'encore',name:'Run It Back',kind:'Mirror blade',floor:3,grades:{dex:'B',int:'C'},status:null,color:0xd6e8ff,cost:{light:11,heavy:28},icons:['slash','star'],moves:['Run It Back: A clean combo; every cut echoes once more a moment later for 60% damage','Double Take: A wide arc, then its echo'],
  light(){const c=step(3),s=spd();return{dur:.38*s,at:[.13*s],cancel:.26*s,arm:t=>SW[c%2?'b':'h'][t<.12?0:1],k:32,mv:.45,lunge:t=>t<.16?5:0,fn(){sfx.cut();const y=P.yaw,f=c%2?1:-1,n=c===2?24:18;arc(3.6,2.1,n,{flip:f});later(.25,()=>{const k=P.yaw;P.yaw=y;arc(3.6,2.1,n*.6,{flip:-f,life:.32});P.yaw=k})}}},
  heavy(){const s=spd();return{dur:.8*s,at:[.34*s],poise:1,arm:t=>SW.h[t<.3?0:1],k:22,mv:.2,crouch:.92,fn(){sfx.swing();shake(.2);const y=P.yaw;arc(4.8,3.2,44,{heavy:1,kb:8,life:.3});later(.3,()=>{const k=P.yaw;P.yaw=y;sfx.swing();arc(4.8,3.2,26,{heavy:1,kb:8,life:.4,flip:1});P.yaw=k})}}}},
 {id:'megaphone',name:'Loud and Wrong',kind:'Megaphone',floor:2,grades:{int:'B',arc:'C'},status:null,color:0xff7a4a,cost:{light:9,heavy:30},icons:['wave','fan'],moves:['Hot Take: A cone of sound that staggers and shoves; every third blast is a much bigger one','Unhinged Rant: Three rings of shockwave burst out around you'],
  light(){const s=spd();return{dur:.44*s,at:[.14*s],cancel:.3*s,arm:t=>[0,t<.12?-.3:.02],k:30,mv:.5,fn(){sfx.horn();honk(++blasts%3===0)}}},
  heavy(){const s=spd();return{dur:1.05*s,at:[.3*s,.52*s,.74*s],poise:1,arm:t=>[0,t<.28?-.6:.1],k:22,mv:.1,fn(i){sfx.horn();shake(.2);rant(3.2+i*1.5,18+i*6,i)}}}},
 {id:'peel',name:'Slip n Slay',kind:'Banana peels',ranged:1,floor:1,grades:{dex:'C',arc:'B'},status:null,color:0xffd93a,cost:{light:8,heavy:24},icons:['star','dash'],moves:['Slippy: Toss a peel that waits six seconds; whoever steps on it slips, stunned and hurt','Fumble Era: Throw three peels in a spread'],
  light(){const s=spd();return{dur:.4*s,at:[.12*s],cancel:.28*s,arm:t=>[0,t<.1?-1.2:.3],k:28,mv:.6,fn(){sfx.swing();const p=ahead(clamp(dist(P.pos,aim),2.5,8));lay(p.x,p.z)}}},
  heavy(){const s=spd();return{dur:.62*s,at:[.22*s],arm:t=>[0,t<.2?-1.6:.4],k:24,mv:.3,fn(){sfx.swing();for(const o of[-.5,0,.5])lay(P.pos.x+Math.sin(P.yaw+o)*6,P.pos.z+Math.cos(P.yaw+o)*6)}}}},
 {id:'door',name:'Closed Door Policy',kind:'Door shield',floor:2,grades:{str:'A'},status:null,color:0xc08a4a,cost:{light:12,heavy:32},icons:['shield','slam'],moves:['Door Dash: Heavy door bashes with huge shove and stagger','Boundaries: Slam the door down ahead; for three seconds nothing can walk through it'],
  light(){const c=step(2),s=spd();return{dur:.56*s,at:[.22*s],cancel:.4*s,poise:1,arm:t=>SW[c?'b':'h'][t<.2?0:1],k:16,mv:.25,lunge:t=>t<.26?6:0,fn(){sfx.slam();shake(.15);arc(3,2.4,25,{flip:c?1:-1,kb:12,stun:.6,life:.22})}}},
  heavy(){const s=spd();return{dur:.95*s,at:[.42*s],poise:1,arm:t=>SW.v[t<.4?0:1],k:14,mv:.1,fn(){const p=ahead(2.8);slam(p,2.5,34,{stun:.9});wall(p,P.yaw,W)}}}},
 {id:'wheel',name:'Doomscroll Wheel',kind:'Spiked wheel',floor:3,grades:{str:'B',dex:'B'},status:null,color:0xe8dcb4,cost:{light:12,heavy:32},icons:['slam','dash'],moves:['Infinite Scroll: A spiked wheel rolls out and shoves everything ahead','Doomscrolling: Roll forward for a second and a half, grinding through everything'],
  light(){const c=step(2),s=spd();return{dur:.5*s,at:[.18*s],cancel:.34*s,arm:t=>SW[c?'b':'h'][t<.16?0:1],k:24,mv:.3,lunge:t=>t<.3?6:0,fn(){sfx.roll();line(4,1.6,28,{kb:10})}}},
  heavy(){return{dur:1.5,at:[.05],thru:1,arm:()=>[0,0],k:40,mv:0,lean:.4,lunge:t=>t>.1&&t<1.4?10:0,fn(){sfx.dash();P.inv=Math.max(P.inv,.4)},step(){if(P.t<.08||P.t>1.45)return;puff(2,P.pos.x,.4,P.pos.z,W.color,{size:.6,life:.3});mow(P.pos.x,P.pos.z,1.3);for(const e of foes())if(dist(e.pos,P.pos)<e.r+1.5&&G.t-(e.wheelT??-9)>.2){e.wheelT=G.t;strike(e,14,P.yaw+rnd(-.5,.5),{kb:1.5,sk:.4})}for(const q of[...props])if(!q.pillar&&dist(q,P.pos)<1.4)breakProp(q,P.dir)}}}},
 {id:'chicken',name:'Skill Issue',kind:'Rubber chicken',floor:0,grades:{dex:'C',arc:'C'},status:null,color:0xffd93a,cost:{light:6,heavy:22},icons:['fist','star'],moves:['Skill Issue: Fast floppy slaps that squeak; one hit in eight makes them laugh themselves stunned','Emotional Damage: A huge wind-up slap that hits very hard'],
  light(){const c=step(2),s=spd();return{dur:.26*s,at:[.08*s],cancel:.17*s,arm:t=>SW[c?'b':'h'][t<.07?0:1],k:36,mv:.6,lunge:t=>t<.1?3:0,fn(){sfx.slap();flop(2.7,1.6,9,{kb:8,flip:c?1:-1})}}},
  heavy(){const s=spd();return{dur:.85*s,at:[.5*s],poise:1,arm:t=>SW.v[t<.46?0:1],k:20,mv:.15,fn(){sfx.slap();shake(.35);hitstop(.05);flop(3.6,2.6,44,{kb:15,heavy:1,flip:1})}}}},
];
// Loud and Wrong: every third blast is bigger; the rant sends three rings out around you
let blasts=0;
function honk(big){const r=big?7:5,a=big?1.75:1.22,x=P.pos.x,z=P.pos.z,y=P.yaw;arcFx(x,1.2,z,y,r,a,W.color,{flip:1,life:.3});for(let i=0;i<(big?14:7);i++){const o=rnd(-a/2,a/2);puff(1,x+Math.sin(y+o)*1.2,rnd(.8,1.6),z+Math.cos(y+o)*1.2,0xffe9a8,{dir:y+o,cone:.15,spd:r*2.2,size:.5,life:.3})}
  if(big){shake(.3);num(x,2.8,z,'LOUD','#ffb347',26)}sweep({shape:'arc',r,a},y,e=>strike(e,big?30:13,yawTo(P.pos,e.pos),{kb:big?15:9,stun:big?.8:.35,heavy:big?1:0}))}
function rant(r,n,i){ringFx(P.pos.x,P.pos.z,r,W.color,.4);puff(12,P.pos.x,.9,P.pos.z,0xffe9a8,{spd:r*2.2,up:.5,size:.6,life:.3});mow(P.pos.x,P.pos.z,r);sweep({shape:'circle',r},P.yaw,e=>strike(e,n,yawTo(P.pos,e.pos),{kb:11+i*3,stun:.4,heavy:i===2?1:0}))}
// Slip n Slay: a peel lands and waits six seconds; the first ground enemy to walk over it slips. Five at most, the oldest goes first
let peels=[],peelG=null;
function lay(x,z){const w=W,g=peelG||(peelG=WEAPON.peel()),m=mesh(g,rim(toon(0xffffff,{vertexColors:true})),P.pos.x,1.2,P.pos.z,scene);m.add(new THREE.Mesh(g,ink));m.scale.setScalar(1.3);const a={x:P.pos.x,z:P.pos.z};let t=0,age=0;
  const o={gone:false,end(){m.removeFromParent()},u(dt){if(o.gone)return true;t+=dt;const f=Math.min(1,t/.32);m.position.set(a.x+(x-a.x)*f,.14+Math.sin(f*Math.PI)*1.6*(1-f*.3),a.z+(z-a.z)*f);m.rotation.set(1.45,f<1?t*14:t*0+.6,.3);if(f<1)return false;
    age+=dt;if(age>5)m.visible=(age*10|0)%2===0;if(age>6){o.gone=true;return true}
    for(const e of foes())if(!e.f.wing&&dist(e.pos,{x,z})<e.r+.65){o.gone=true;sfx.slip();puff(8,e.pos.x,.4,e.pos.z,0xffd93a,{spd:4,up:3,size:.6,life:.4});num(e.pos.x,2.4*e.f.s,e.pos.z,'SLIPPED','#ffe45a',24);const k=W;W=w;strike(e,24,rnd(TAU),{stun:1.2,kb:3});W=k;return true}return false}};
  peels=peels.filter(p=>!p.gone);peels.push(o);while(peels.length>5)peels.shift().gone=true;L.haz.push(o)}
// Closed Door Policy: a door drops in front of you for three seconds; enemies are shoved out of it and cannot cross.
// (Enemy shots are not tracked anywhere, so it blocks bodies only.)
function wall(p,yaw,w){const m=mesh(new THREE.BoxGeometry(3.4,2.3,.32),rim(toon(0x9a6a38)),p.x,3.4,p.z,scene);m.rotation.y=yaw;m.add(new THREE.Mesh(m.geometry,ink));for(const y of[-.7,.7])mesh(new THREE.BoxGeometry(3.45,.2,.36),toon(0x3a3a46),0,y,0,m);mesh(new THREE.SphereGeometry(.12,10,8),toon(0xd8a640),1.2,0,.24,m);
  const sy=Math.sin(yaw),cy=Math.cos(yaw);let t=0;ringFx(p.x,p.z,2.2,w.color,.4);
  L.haz.push({end(){m.removeFromParent()},u(dt){t+=dt;m.position.y=t<.1?3.4-2.25*(t/.1):t<2.7?1.15:1.15-(t-2.7)*4;
    for(const e of foes()){const dx=e.pos.x-p.x,dz=e.pos.z-p.z,f=dx*sy+dz*cy,q=dx*cy-dz*sy;if(Math.abs(q)<1.7+e.r*.5&&Math.abs(f)<.36+e.r){const d=(f>=0?1:-1)*(.4+e.r)-f;e.pos.x+=sy*d;e.pos.z+=cy*d}}
    return t>3}})}
// Skill Issue: a slap that sometimes makes them laugh themselves stunned
function flop(r,a,n,o){arcFx(P.pos.x,1.1,P.pos.z,P.yaw,r,a,W.color,{flip:o.flip,follow:P.pos,life:.22});let first=1;
  sweep({shape:'arc',r,a},P.yaw,e=>{const l=Math.random()<.12;strike(e,n,P.yaw,{kb:o.kb,heavy:o.heavy,big:o.heavy,...(l?{stun:1}:{})});if(l)num(e.pos.x,2.7*e.f.s,e.pos.z,'LMAO','#ffe45a',28);if(o.heavy&&first){first=0;num(e.pos.x,3.3*e.f.s,e.pos.z,'EMOTIONAL DAMAGE','#ff5a4a',34)}})}
export const TIER=['Normal','Bronze','Gold','Legendary'],TIER_C=['#e8e2d4','#d89a5a','#ffd24a','#ff7ae0'];
// tiers roll 62 / 26 / 10 / 2 in a plain chest; luck and Arcane push the roll up. A weapon only appears at its floor tier or above
export const rollTier=(luck=0)=>{const r=Math.random()+luck*.5+.02*(stat('arc')-10);return r>.98?3:r>.88?2:r>.62?1:0};
export function makeWeapon(round,luck=0,notId,tier){const t=tier??rollTier(luck),w=pickOne(WEAPONS.filter(x=>x.id!==notId&&(x.floor||0)<=t));return dress(w.id,t,t>0?pickOne(Object.keys(AFFIX)):null,Math.floor(round/2))}
export function dress(id,tier,affix,lvl){const w=WEAPONS.find(x=>x.id===id);return{...w,tier,affix,lvl,mult:(1+.13*tier)*(1+.075*lvl),label:`${TIER[tier]}${affix?' '+AFFIX[affix][0].toLowerCase():''}`}}
export const packWeapon=w=>w&&[w.id,w.tier,w.affix,w.lvl];
const g3={};const meshOf=(k)=>{const g=g3[k]||(g3[k]=WEAPON[k]()),m=mesh(g,rim(toon(0xffffff,{vertexColors:true})),0,0,0,P.fig.hand);m.add(new THREE.Mesh(g,ink));return m};
let shown=[];
export function dressHero(){for(const m of shown)m.removeFromParent();shown=[];W=cur();const f=P.fig;if(!f)return;if(f.blade)f.blade.visible=!W;f.stance=W?(W.ranged?STANCE.vesper:STANCE.any):null;if(W){shown.push(meshOf(W.id));if(W.id==='daggers'){const m=meshOf('daggers');f.handB.add(m);shown.push(m)}}}
export function takeWeapon(w){P.found=w;P.using=true;dressHero()}
export function swapWeapon(){if(!P.found||P.act&&P.st!=='idle')return false;P.using=!P.using;dressHero();sfx.latch?.();sfx.click();num(P.pos.x,2.6,P.pos.z,P.using?P.found.name:P.hero.weapon,'#ffe9a8',22);return true}
// how much the current weapon gains from the hero's stats
export const scaling=()=>{const g=W?W.grades:P.hero.grades||{};let m=1;for(const k in g)m+=GRADE[g[k]]*(stat(k)-10);return Math.max(.7,m)};

// The player: movement, roll, parry, flask and running the current hero's attacks
import {THREE,scene,V,TAU,rnd,clamp,damp,angd,dist,yawTo,RED,cam,toon} from './core.js';
import {figure,pose} from './models.js';
import {puff,sparks,arcFx,ringFx,kill,sfx} from './fx.js';
import {G,P,L,S,has,keys,mouse,aim,emit,maxThrows,stat,shake,hitstop,slowmo,levelCost} from './state.js';
import {capsule,G_P,G_S,G_D,grp} from './world.js';
import {hit,damage,heal,flash} from './combat.js';
import {stun} from './enemies.js';
import {num,banner} from './ui.js';
import {pad} from './gamepad.js';
import {note} from './progress.js';
import {ach} from './achievements.js';
import {afflict,tickPlayer,inflictOf} from './status.js';
import {cur,dressHero,swapWeapon,STATS} from './weapons.js';
Object.assign(P,capsule(0,4,.4,.5,G_P,15));
export function setHero(h,fig){P.hero=h;P.fig=fig;G.hero=h.id}
export function resetPlayer(s={}){const h=P.hero;Object.assign(P,{max:s.max||h.hp,hp:s.hp||h.hp,flask:s.flask??3,st:'idle',act:null,t:0,inv:0,parry:0,buf:null,cd:0,combo:0,streak:0,streakT:0,thr:maxThrows()});P.stats={...h.stats,...s.stats};P.points=0;P.aura=s.aura||0;P.lv=s.lv||0;P.staM=100+4*(P.stats.end-h.stats.end);P.sta=P.staM;P.bu={};P.ail={};P.found=s.weapon||null;P.using=!!(s.weapon&&s.using);dressHero();P.hop=0;P.fig.head.visible=true;P.kn.set(0,0,0);P.fig.b.rotation.set(0,0,0);P.fig.g.scale.setScalar(P.fig.s);h.reset?.()}
export function spend(k){const c=levelCost();if((P.aura||0)<c)return false;P.aura-=c;P.lv=(P.lv||0)+1;P.stats[k]++;if(k==='vig'){P.max+=8;P.hp=Math.min(P.max,P.hp+8)}if(k==='end')P.staM+=4;return true}
export function moveDir(){if(pad.mx||pad.mz)return V(pad.mx,0,pad.mz);const m=V((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),0,(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0));return m.lengthSq()?m.normalize():m}
export function act(a){if(a==='swap'){if(G.mode==='play'&&P.st==='idle'&&swapWeapon())G.redraw?.();return}P.buf=a;P.bufT=P.act?.bufT||.22}
export function hurt(n,e,canParry,kn=9){if(P.st==='dead'||G.mode!=='play')return;if(canParry&&P.parry>0)return parried(e);
  if(P.inv>0){if(P.st==='roll'&&!P.perfect){P.perfect=true;note(s=>s.perfects++);slowmo(.35,.28);P.sta=Math.min(P.staM,P.sta+18);num(P.pos.x,2.4,P.pos.z,'Perfect','#ffe9a8',24);ringFx(P.pos.x,P.pos.z,2.2,0xffe9a8,.4);P.hero.perfect?.(e);emit('perfect',e)}return}
  if(!n)return;n=Math.round(n*(G.buff?.taken||1));if(P.hero.absorb?.(n)){P.inv=.25;return}
  const tough=P.act?.poise&&n<24;P.hp-=n;ach.note('hurt');P.streak=0;P.streakT=0;{const q=inflictOf(e);if(q)afflict(q[0],q[1])};P.inv=.5;G.hurtFx=1;shake(.5);hitstop(.07);sfx.hurt();sparks(16,P.pos.x,1.1,P.pos.z,RED,{spd:9});num(P.pos.x,2.3,P.pos.z,n,'#ff7a5a',26);P.fig.fl=.12;P.hero.struck?.();
  if(P.hp<=0&&(P.hero.lastStand?.()||G.revive?.())){P.act?.end?.();P.act=null;P.st='idle';return}
  if(P.hp<=0){P.hp=0;P.st='dead';P.act=null;P.t=0;slowmo(.25,1);G.end=4.4;document.body.classList.add('dying');sfx.toll?.();sfx.beat?.();setTimeout(()=>sfx.beat?.(),1100);flash(P.pos.x,1.4,P.pos.z,0x9a0f1c,160);puff(46,P.pos.x,.9,P.pos.z,0x8a1020,{spd:2.4,up:5,size:.9,life:1.6,power:.9,spread:.5});sparks(30,P.pos.x,1,P.pos.z,0xb01828,{spd:7,up:1.2,life:.9});ringFx(P.pos.x,P.pos.z,5,0x7a0c16,1.4,1.4);sfx.slam();return}
  if(!tough){const y=e?yawTo(e.pos,P.pos):0;P.kn.set(Math.sin(y)*kn,0,Math.cos(y)*kn);P.act?.end?.();P.act=null;P.buf=null;P.st='hurt';P.t=0}}
export function parried(e){ach.note('parry');sfx.parry();shake(.35);hitstop(.09);slowmo(.3,.35);P.sta=Math.min(P.staM,P.sta+30);P.inv=Math.max(P.inv,.35);const x=P.pos.x+Math.sin(P.yaw)*.8,z=P.pos.z+Math.cos(P.yaw)*.8;sparks(50,x,1.3,z,0xffffff,{spd:16});flash(x,1.6,z,0xffffff,150);num(P.pos.x,2.6,P.pos.z,Math.random()<.2?['Nope!','Denied!'][Math.random()*2|0]:'Parry','#ffffff',30);P.st='idle';P.act=null;P.parry=.12;if(e&&!e.dead&&e.f){stun(e,e.boss?1.7:2.4);damage(e,14)}P.hero.parry?.(e&&!e.dead&&e.f?e:null);emit('parry',e)}
const COST={roll:21,parry:13};
function tryAct(){const a=P.buf;if(!a)return;const c=P.act,free=P.st==='idle'||(c&&c.cancel&&P.t>c.cancel)||(a==='roll'&&['light','special'].includes(P.st)&&P.t>.12&&!(c&&c.poise&&P.t<.3));if(!free)return;
  if(a==='drink'){P.buf=null;if(P.flask>0&&!has('hunger')&&!(P.ail.curse>0)&&P.hp<P.max){P.st='drink';P.act=null;P.t=0}return}
  const h=P.hero;if(a==='throw'){if(P.thr<1){P.buf=null;num(P.pos.x,2.4,P.pos.z,'Not ready','#f1ead8',18);return}P.thr--}
  const W=(a==='light'||a==='heavy')?cur():null;if(!W&&h.slots[a]&&h.ready&&!h.ready(a)){if(P.buf===a)P.buf=null;return}
  const cost=(W?W.cost[a]:COST[a]??h.cost[a]??0)*(a==='roll'?1-.3*has('step'):1);if(cost){if(P.sta<=2){P.buf=null;return}P.sta-=cost;P.staD=.55}
  P.act?.end?.();P.buf=null;P.act=null;P.st=a;P.t=0;P.did=0;P.hits.clear();if(a!=='roll')P.yaw=yawTo(P.pos,aim);P.dir=V(Math.sin(P.yaw),0,Math.cos(P.yaw));
  if(W)P.act=W[a]();else if(h.slots[a])P.act=h[a]();
  if(a==='roll'){P.rollAt=G.t;if(G.quest)G.quest.rolled=1;const m=moveDir();if(m.lengthSq())P.dir=m.normalize();P.yaw=Math.atan2(P.dir.x,P.dir.z);P.inv=Math.max(P.inv,.33+(P.mdodge||0));P.perfect=false;sfx.roll();puff(10,P.pos.x,.2,P.pos.z,0xcdb58a,{spd:3,size:.8,power:.4});h.rolled?.()}
  if(a==='parry'){P.parry=.2*(1+.4*has('iron'));arcFx(P.pos.x,1.2,P.pos.z,P.yaw,1.5,1.6,0xffffff,{life:.2})}}
export function stepPlayer(dt){const p=P.body.translation(),h=P.hero,f=P.fig;P.pos.set(p.x,Math.max(0,p.y-.9),p.z);P.t+=dt;P.inv-=dt;P.parry-=dt;P.comboT-=dt;P.bufT-=dt;if(P.streakT>0&&(P.streakT-=dt)<=0)P.streak=0;if(P.cd>0)P.cd-=dt;if(P.thr<maxThrows())P.thr=Math.min(maxThrows(),P.thr+dt/2.3*(1+.4*has('sling')+(P.mhands||0)));if(P.bufT<=0)P.buf=null;P.staD-=dt;if(P.staD<=0)P.sta=Math.min(P.staM,P.sta+44*dt*(1+(P.mreg||0)+.35*has('wind')+.025*(stat('end')-10))*(P.ail.frost>0?.4:1));h.tick?.(dt);tickPlayer(dt);const own=!cur(),rng=own?h.ranged:cur().ranged;
  if(mouse.down&&!P.buf&&P.st==='idle')act('light');let vx=0,vz=0,arm=null,armB=h.id==='kael'&&own?[.2,.55]:null,k=18,spin=0,lean=0,crouch=1,tw=0,hp=0;if(P.st!=='dead'&&G.mode==='play')tryAct();const m=moveDir(),face=yawTo(P.pos,aim),spd=h.spd*1.05*(G.buff?.move||1)*(1+.08*has('swift'))*(P.ail.frost>0?.72:1)*(P.ail.slow>0?.75:1);
  // moving cuts the tail off an attack, so controls never feel stuck
  if(P.act&&P.act.cancel&&P.t>P.act.cancel&&m.lengthSq()&&P.did>=P.act.at.length){P.act.end?.();P.act=null;P.st='idle'}
  if(P.act){const a=P.act;while(P.act===a&&P.did<a.at.length&&P.t>=a.at[P.did])a.fn(P.did++);if(P.act===a){a.step?.(dt);if(rng)P.yaw+=angd(P.yaw,face)*(1-Math.exp(-14*dt));arm=a.arm?.(P.t);armB=a.armB?.(P.t)||armB;k=a.k||20;lean=typeof a.lean==='function'?a.lean(P.t):a.lean||0;crouch=typeof a.crouch==='function'?a.crouch(P.t):a.crouch||1;tw=a.twist?.(P.t)||0;hp=a.hop?.(P.t)||0;const l=a.lunge?.(P.t)||0;const mvv=a.mv?Math.min(1,a.mv+.22):0;vx=Math.sin(P.yaw)*l+m.x*spd*mvv;vz=Math.cos(P.yaw)*l+m.z*spd*mvv;if(P.t>a.dur){a.end?.();if(P.act===a){P.act=null;P.st='idle'}}}}
  else if(P.st==='idle'){P.sprint=P.sprint&&P.holdRoll?.()&&m.lengthSq()&&P.sta>1;const k2=P.sprint?1.42:1;if(P.sprint){P.sta-=13*dt;P.staD=.35}vx=m.x*spd*k2;vz=m.z*spd*k2;P.yaw+=angd(P.yaw,P.sprint?Math.atan2(m.x,m.z):face)*(1-Math.exp(-24*dt))}
  else if(P.st==='roll'){const q=P.t/.34,s=15.5*(1-q*.5);P.sprint=true;vx=P.dir.x*s;vz=P.dir.z*s;spin=Math.min(1,q)*TAU;crouch=.74;h.rollTick?.();if(P.t>.34)P.st='idle'}
  else if(P.st==='parry'){arm=[.2,-1.15];armB=[.4,-.4];k=40;if(P.t>.46)P.st='idle'}
  else if(P.st==='drink'){armB=[.5,-1.1];k=14;vx=m.x*1.8;vz=m.z*1.8;if(P.t>.75){P.flask--;heal(45*(P.mheal||1),1);sfx.heal();puff(30,P.pos.x,.6,P.pos.z,0x9fe07a,{up:4,size:.6});P.st='idle'}}
  else if(P.st==='hurt'){lean=-.3;if(P.t>.2)P.st='idle'}
  else if(P.st==='dead'){crouch=P.t<.35?.6:1;lean=P.t<.3?.35:-1.5*Math.min(1,(P.t-.3)*3)}else P.st='idle';
  const thru=P.st==='roll'||!!P.act?.thru;if(thru!==P.thru){P.thru=thru;P.col.setCollisionGroups(grp(G_P,thru?G_S|G_D:15))}
  P.kn.multiplyScalar(Math.exp(-7*dt));P.vx=vx;P.vz=vz;P.body.setLinvel({x:vx+P.kn.x,y:Math.min(P.body.linvel().y,1.5),z:vz+P.kn.z},true);
  f.g.position.copy(P.pos);f.g.position.y+=(P.hop||0)+hp;f.g.rotation.y=P.yaw;const v=Math.hypot(vx,vz);f.vx=vx;f.vz=vz;f.look=P.st==='dead'?null:yawTo(P.pos,aim);f.trailC=cur()?.color??P.hero.color;f.crouch=crouch;f.tuck=P.st==='roll'?1:0;const pw=f.walk;pose(f,P.act&&P.act.lunge?.(P.t)?1.5:P.st==='roll'?0:v,dt,arm,k,armB);if(v>4&&P.st!=='roll'&&Math.floor(pw/Math.PI)!==Math.floor(f.walk/Math.PI)){puff(P.sprint?5:2,P.pos.x,.12,P.pos.z,0xcdb58a,{spd:1.2,up:.9,size:.42,life:.35,power:.4});sfx.step?.()}f.torso.rotation.y+=tw;f.b.rotation.x=spin||damp(f.b.rotation.x>3?0:f.b.rotation.x,lean,14,dt);if(spin)f.b.position.y=.6*Math.sin(spin/2);
  if(P.st!=='dead')for(let i=L.souls.length-1;i>=0;i--){const s=L.souls[i],d=dist(s.m.position,P.pos);s.t+=dt;s.m.rotation.y+=dt*3;s.m.position.y=.8+Math.sin(s.t*3)*.12;if(d<5.5){const y=yawTo(s.m.position,P.pos);s.m.position.x+=Math.sin(y)*11*dt;s.m.position.z+=Math.cos(y)*11*dt}if(d<.7){if(P.hp<P.max)heal(s.heal,1);else{P.sta=Math.min(P.staM,P.sta+14);P.thr=Math.min(maxThrows(),P.thr+.25);num(P.pos.x,2.2,P.pos.z,'+Stamina','#8fd05a',18)}sfx.heal();kill(s.m);L.souls.splice(i,1)}}}

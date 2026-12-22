/* Status effects. Hits fill a hidden meter; at 100 the effect triggers and the target resists a little more next time.
   Enemies and the player use the same five ideas: bleed, frost, poison, curse (burn belongs to Vesper). */
import {rnd,TAU} from './core.js';
import {puff,sparks,ringFx,sfx} from './fx.js';
import {G,P,L,has,stat} from './state.js';
import {num} from './ui.js';
import {damage,heal,burst,near} from './combat.js';
import {stun} from './enemies.js';
export const STATUS={bleed:{name:'Bleed',color:0xe0283c,css:'#ff5a68',text:'A burst of damage based on the victim’s health'},frost:{name:'Frostbite',color:0xa8e4ff,css:'#a8e4ff',text:'Freezes for a moment, then slows and weakens'},poison:{name:'Poison',color:0x9ccc3a,css:'#b6e04a',text:'Heavy damage over seven seconds'},curse:{name:'Curse',color:0xa468e0,css:'#c89aff',text:'Kills the weak outright, and softens the strong'}};
export function build(e,k,n){if(e.dead||e.st==='spawn'||!STATUS[k])return;e.bu||(e.bu={});e.rs||(e.rs={});const r=e.rs[k]||1;e.bu[k]=(e.bu[k]||0)+n*(e.vuln===k?2:1)*(1+.045*(stat('arc')-10))/(r*(e.boss?1.8:e.type==='warden'||e.type==='brute'?1.25:1));e.buT=3;if(e.bu[k]<100)return;e.bu[k]=0;e.rs[k]=r*1.3;trigger(e,k)}
function trigger(e,k){const{x,z}=e.pos,s=STATUS[k],h=1.2*e.f.s;e.proc=k;e.procT=.9; // proc: what last took hold, for the meter over the bodynum(x,e.pos.y+2.7*e.f.s,z,s.name,s.css,28);
  if(k==='bleed'){sparks(34,x,h,z,s.color,{spd:12});puff(16,x,h,z,s.color,{spd:4,up:3,size:.8,power:.6});sfx.hit();sfx.cut();if(has('hemorrhage'))heal(6,1);damage(e,30+(e.boss?e.max*.045:Math.min(220,e.max*.2)),{raw:1,color:s.css,big:1})}
  if(k==='frost'){puff(26,x,h,z,s.color,{spd:3,up:3,size:1,power:.7});ringFx(x,z,2,s.color,.4);sfx.pick();e.cold=5.5;e.brittle=5.5;if(!e.boss)stun(e,has('deepfreeze')?2.1:1);damage(e,22,{raw:1,color:s.css,big:1})}
  if(k==='poison'){puff(26,x,h,z,s.color,{spd:3,up:4,size:1,power:.6});e.pois=7;e.poisN=5+Math.min(26,e.max*(e.boss?.004:.035))*(has('rot')?1.6:1)}
  if(k==='curse'){puff(30,x,h,z,s.color,{spd:3,up:6,size:1,power:.7});ringFx(x,z,2.4,s.color,.5);sfx.horn();if(!e.boss&&e.hp<e.max*(has('doom')?.6:.4)){num(x,3.4,z,'Taken','#c89aff',30);damage(e,e.hp+1,{raw:1,fatal:1,color:s.css,big:1})}else{e.hex=7;damage(e,45,{raw:1,color:s.css,big:1})}}}
export function tickStatus(e,dt){if(e.procT>0)e.procT-=dt;if(e.brittle>0)e.brittle-=dt;if(e.hex>0){e.hex-=dt;if(Math.random()<dt*9)puff(1,e.pos.x+rnd(-.4,.4),1.7*e.f.s,e.pos.z,STATUS.curse.color,{up:1.5,size:.5,life:.5,power:.6})}
  if(e.pois>0){e.pois-=dt;e.poisT=(e.poisT||0)+dt;if(e.poisT>.5){e.poisT=0;puff(3,e.pos.x,1.2*e.f.s,e.pos.z,STATUS.poison.color,{up:2.5,size:.55,spread:.4,power:.6});damage(e,e.poisN*.5,{raw:1,color:'#b6e04a',tint:1})}}
  if((e.buT-=dt)<0&&e.bu)for(const k in e.bu)e.bu[k]=Math.max(0,e.bu[k]-14*dt)}
// a cursed enemy bursts when it dies
export function cursedDeath(e){if(e.hex>0)L.timers.push({t:.12,f:()=>burst(e.pos.x,e.pos.z,3,40,STATUS.curse.color)})}
/* the player can suffer them too */
export function afflict(k,n){if(!k||P.st==='dead')return;P.bu[k]=(P.bu[k]||0)+n/(1+.03*(stat('vig')-10));P.buT=3;if(P.bu[k]<100)return;P.bu[k]=0;P.proc=k;P.procT=.9;const s=STATUS[k];num(P.pos.x,3,P.pos.z,s.name,s.css,30);puff(24,P.pos.x,1.1,P.pos.z,s.color,{spd:3,up:3,size:.8,power:.6});P.ail[k]={bleed:0,frost:4,poison:6,curse:8}[k];if(k==='bleed'){P.hp=Math.max(1,P.hp-Math.round(P.max*.18));G.hurtFx=1;sfx.hurt()}if(k==='frost')P.sta=0}
export function tickPlayer(dt){if(P.procT>0)P.procT-=dt;if((P.buT-=dt)<0)for(const k in P.bu)P.bu[k]=Math.max(0,P.bu[k]-22*dt);for(const k in P.ail)if(P.ail[k]>0)P.ail[k]-=dt;if(P.ail.poison>0){P.hp=Math.max(1,P.hp-2.6*dt);if(Math.random()<dt*8)puff(1,P.pos.x,1.2,P.pos.z,STATUS.poison.color,{up:2,size:.4,power:.6})}if(P.ail.frost>0&&Math.random()<dt*8)puff(1,P.pos.x,1,P.pos.z,STATUS.frost.color,{size:.4,power:.6})}

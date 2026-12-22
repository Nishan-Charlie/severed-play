// Isolde: slow, unstoppable swings, and damage she can choose to owe
import {rnd,yawTo} from '../core.js';
import {SW} from '../models.js';
import {puff,sparks,arcFx,ringFx,sfx} from '../fx.js';
import {G,P,has,shake,later} from '../state.js';
import {hit,sweep,burst,heal,shoot,thrown} from '../combat.js';
import {num} from '../ui.js';
const GOLD=0xffd05a;
export default{id:'isolde',name:'Isolde',title:'the Oathbreaker',weapon:'Great sword',hp:140,spd:5.7,level:'Easiest to learn',color:GOLD,
 story:'She swore to die for a king and did not. Every wound since has been a debt, and she collects.',
 slots:{light:['slash','Wide swing','Slow, broad and heavy. Weak hits cannot interrupt it.'],heavy:['slam','Verdict','A crushing slam that breaks guards and stuns.'],special:['debt','Debt','For 3 seconds, wounds are owed, not taken. Deal damage to repay them.'],throw:['wave','Sword wave','Sends a cutting arc of light straight ahead through everything.']},
 stats:{vig:14,end:11,str:14,dex:8,int:8,arc:9},grades:{str:'B',vig:'E'},
 cost:{light:15,heavy:30,special:0},badge:{special:()=>P.debtT>0?Math.round(P.debt):P.cd>0?Math.ceil(P.cd)+'s':''},
 ready:a=>a!=='special'||!(P.cd>0||P.debtT>0),reset(){P.debt=0;P.debtT=0;P.paid=0},
 absorb(n){if(!(P.debtT>0))return false;P.debt+=n;num(P.pos.x,2.4,P.pos.z,n+' owed','#ffd05a',22);sparks(14,P.pos.x,1.1,P.pos.z,GOLD,{spd:8});sfx.parry(.25);return true},
 onDamage(e,n){if(P.debtT>0&&P.debt>0){const p=Math.min(P.debt,n*.5);P.debt-=p;P.paid+=p;if(has('mend'))heal(p*.2)}},
 tick(dt){if(P.debtT>0){P.debtT-=dt;if(Math.random()<.5)puff(1,P.pos.x+rnd(-.5,.5),rnd(.2,1.8),P.pos.z+rnd(-.5,.5),GOLD,{up:1.5,size:.4,life:.5,spd:.2});if(P.debtT<=0){P.cd=8;burst(P.pos.x,P.pos.z,5,35+P.paid*(has('interest')?3:1.5),GOLD);if(P.debt>=1){P.hp=Math.max(1,P.hp-P.debt);num(P.pos.x,2.6,P.pos.z,Math.round(P.debt),'#ff7a5a',28);G.hurtFx=1}else num(P.pos.x,2.6,P.pos.z,'Debt cleared','#ffd05a',26);P.debt=P.paid=0}}},
 light(){P.combo=P.comboT>0?(P.combo+1)%3:0;P.comboT=1.1;const spin=P.combo===2&&has('third'),s=spin?SW.s:SW[P.combo%2?'b':'h'],r=(spin?4.4:3.9)*(has('wide')?1.25:1),a=spin?6.28:2.6;
  return{dur:.58,at:[.24],cancel:.46,poise:1,arm:t=>s[t<.22?0:1],k:16,mv:.35,lunge:t=>t>.16&&t<.3?5:0,fn(){sfx.swing();arcFx(P.pos.x,1.05,P.pos.z,P.yaw,r,Math.min(a,6.2),GOLD,{flip:P.combo%2?1:-1,follow:P.pos,life:.3});sweep({shape:spin?'circle':'arc',r,a},P.yaw,e=>hit(e,spin?40:27,P.yaw,{color:GOLD,kb:8,heavy:spin}))}}},
 heavy(){return{dur:1,at:[.6],poise:1,arm:t=>SW.v[t<.52?0:1],k:14,mv:.1,lunge:t=>t>.4&&t<.6?9:0,fn(){const R=3.2*(has('quake')?1.4:1),x=P.pos.x+Math.sin(P.yaw)*2.3,z=P.pos.z+Math.cos(P.yaw)*2.3;sfx.slam();shake(.55);burst(x,z,R,64,GOLD,{heavy:1,stun:1.5});if(has('quake'))later(.3,()=>burst(x+Math.sin(P.yaw)*3,z+Math.cos(P.yaw)*3,2.6,40,GOLD,{heavy:1}))}}},
 special(){sfx.parry(.6);P.debtT=3+(has('long')?2:0);P.debt=P.paid=0;ringFx(P.pos.x,P.pos.z,2.6,GOLD,.6);return{dur:.25,at:[],arm:()=>[0,-1.5],k:20,mv:.3}},
 throw(){sfx.swing();return{dur:.45,at:[.18],cancel:.34,poise:1,arm:t=>SW.h[t<.16?0:1],k:22,mv:.4,fn(){sfx.cut();shoot({x:P.pos.x,z:P.pos.z,yaw:P.yaw,v:20,life:.7,dmg:30,r:1.35,color:GOLD,mesh:thrown('wave',.95),pierce:1,opts:{kb:7}})}}},
 upgrades:[['wide','Long reach','common',1,'Your swings reach 25% further.'],['quake','Aftershock','rare',1,'Verdict is larger and strikes again further ahead.'],['interest','Interest','rare',1,'Repaid debt is returned as twice the burst damage.'],['long','Grace period','common',1,'Debt lasts two seconds longer.'],['mend','Settled','common',1,'Repaying debt also heals you.'],['third','Full circle','rare',1,'Every third swing is a guard-breaking spin.']]};

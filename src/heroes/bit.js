// Bit: a hero from a much older game, who still plays by its rules
import {THREE,scene,rnd,TAU,V,yawTo,dist} from '../core.js';
import {puff,sparks,ringFx,sfx} from '../fx.js';
import {G,P,has,shake,slowmo} from '../state.js';
import {burst,shoot,thrown,heal} from '../combat.js';
import {num} from '../ui.js';
const GR=0x8cf06a;let shots=0,state=null,ghost=null;const clear=()=>{state=null;ghost?.removeFromParent();ghost=null};
export default{id:'bit',name:'Bit',title:'the Eight-Bit Hero',weapon:'Pixel blaster',hp:80,spd:7.2,level:'For experts',color:GR,ranged:1,
 unlock:{text:'Reach wave 10 with any hero',goal:10,value:s=>Math.max(0,...Object.values(s.best))},
 story:'His world was one screen wide. He walked off the right-hand edge to see what would happen.',
 slots:{light:['pixel','Pew','Rapid pixels. Every eighth shot is a big one.'],heavy:['stomp','Ground pound','Leap out of reach, then land on everybody.'],special:['save','Save state','Press once to save. Press again within 6 seconds to go back, health and all.'],throw:['block','Block','Throws a solid block that bounces between enemies.']},
 stats:{vig:9,end:11,str:10,dex:11,int:13,arc:10},grades:{int:'C',dex:'C'},
 cost:{light:3,heavy:24,special:0},badge:{special:()=>state?Math.ceil(state.t)+'s':P.cd>0?Math.ceil(P.cd)+'s':'',light:()=>P.using?'':(has('combo8')?5:8)-shots},ready:a=>a!=='special'||!!state||!(P.cd>0),reset(){clear();shots=0},onWave(){clear()},
 tick(dt){if(!state)return;ghost.rotation.y+=dt*2;if(Math.random()<dt*20)puff(1,ghost.position.x+rnd(-.4,.4),rnd(.2,1.6),ghost.position.z+rnd(-.4,.4),GR,{size:.25,up:1.5,life:.5});if((state.t-=dt)<=0){clear();P.cd=3;num(P.pos.x,2.4,P.pos.z,'Save expired','#c9f5b8',18)}},
 light(){const d=.17*(has('turbo')?.72:1);return{dur:d,at:[.03],arm:()=>[0,.02],k:40,mv:.8,fn(){const n=has('combo8')?5:8,big=++shots>=n;if(big)shots=0;sfx.pew(big);for(const o of has('coop')?[-.5,.5]:[0])shoot({x:P.pos.x+Math.cos(P.yaw)*o,z:P.pos.z-Math.sin(P.yaw)*o,yaw:P.yaw,v:big?24:32,life:.5,dmg:(big?40:9)*(has('coop')?.7:1),r:big?.7:.25,color:GR,mesh:thrown('pixel',big?2.6:1),pierce:big,spin:big?8:0,opts:{big,heavy:big,kb:big?10:2}})}}},
 heavy(){return{dur:.78,at:[.02,.6],mv:.95,arm:()=>[.4,-1.6],k:20,fn(i){if(!i){sfx.jump();P.inv=Math.max(P.inv,.62);return}P.hop=0;sfx.slam();shake(.4);burst(P.pos.x,P.pos.z,3.3,48,GR,{heavy:1,stun:.8})},step(){P.hop=P.t<.6?Math.sin(P.t/.6*Math.PI)*3.4:0},end(){P.hop=0}}},
 special(){if(!state){state={x:P.pos.x,z:P.pos.z,hp:P.hp,sta:P.sta,t:6};ghost=thrown('flag',1.2);ghost.position.set(state.x,0,state.z);scene.add(ghost);sfx.save();num(P.pos.x,2.4,P.pos.z,'Saved','#c9f5b8',24);return{dur:.12,at:[],mv:1}}
  const s=state;clear();P.cd=6;sfx.load();puff(24,P.pos.x,1,P.pos.z,GR,{spd:3,size:.5});P.body.setTranslation({x:s.x,y:.95,z:s.z},true);P.pos.set(s.x,0,s.z);const up=s.hp-P.hp;P.hp=Math.min(P.max,Math.max(P.hp,s.hp)+(has('checkpoint')?20:0));P.sta=P.staM;P.inv=.8;num(s.x,2.6,s.z,up>0?'+'+Math.round(up):'Loaded','#c9f5b8',28);burst(s.x,s.z,3.2,35,GR);slowmo(.4,.25);return{dur:.15,at:[],mv:0}},
 throw(){return{dur:.3,at:[.09],cancel:.2,arm:t=>[0,t<.09?-2:.1],k:30,mv:.6,fn(){sfx.pop();shoot({x:P.pos.x,z:P.pos.z,yaw:P.yaw,v:22,life:1.4,dmg:26,r:.5,color:0xe0a040,mesh:thrown('block',1),spin:9,bounce:2,opts:{kb:10,heavy:1}})}}},
 upgrades:[['turbo','Turbo button','common',1,'Fire 40% faster.'],['combo8','Combo counter','common',1,'Every fifth shot is a big one.'],['coop','Player two','rare',1,'Fire two streams side by side for 40% more damage.'],['checkpoint','Checkpoint','common',1,'Loading a save also restores 20 health.']]};

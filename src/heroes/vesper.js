// Vesper: real spells cost health; shards left by her bolts give it back
import {THREE,scene,rnd,dist,yawTo,TAU,TEAL} from '../core.js';
import {puff,sparks,arcFx,ringFx,sfx} from '../fx.js';
import {G,P,L,has,shake} from '../state.js';
import {hit,sweep,burst,shoot,thrown,bolt,near,foes,flash,heal} from '../combat.js';
import {num} from '../ui.js';
import {solid} from '../world.js';
const VI=0xc58bff,EL=[['fire',0xff7a2a,'Fire'],['frost',0xa8ecff,'Frost'],['storm',0xffe66a,'Storm']];
const geo=new THREE.OctahedronGeometry(.17),mat=new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,.75,1.7)});let shards=[];
function drop(x,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,.5,z);scene.add(m);shards.push(m);if(shards.length>14)shards.shift().removeFromParent()}
function element(e,k){if(e.dead)return;if(e.el&&e.el!==k){const r=has('chainr')?4.8:3.2;num(e.pos.x,3,e.pos.z,'Reaction','#e2b7ff',24);e.el=null;burst(e.pos.x,e.pos.z,r,has('chainr')?70:45,VI)}else{e.el=k;e.elT=6}if(k==='frost')e.chill=3;if(k==='fire')e.fire=3}
export default{id:'vesper',name:'Vesper',title:'the Hollow Mage',weapon:'Crescent staff',hp:80,spd:6.4,level:'Hardest',color:VI,ranged:1,
 unlock:{text:'Reach the second area, the Ashen Vale',goal:6,value:s=>Math.max(0,...Object.values(s.best))},
 story:'The moon lent her its light and asked for blood. She thought it was a figure of speech.',
 slots:{light:['bolt','Moon bolt','A free, weak bolt that leaves a shard where it lands.'],heavy:['flame','Blood spell','Costs health. Fire, frost, then storm. Mixing two causes a reaction.'],special:['recall','Recall','Shards fly back through enemies and heal you.'],throw:['moon','Returning moon','A crescent that flies out, turns, and cuts again on its way back.']},
 stats:{vig:8,end:9,str:7,dex:10,int:16,arc:12},grades:{int:'B'},
 cost:{light:6,heavy:10,special:0},badge:{special:()=>shards.length||'',heavy:()=>EL[(P.elem||0)%3][2]},reset(){shards.forEach(s=>s.removeFromParent());shards=[];P.elem=0},
 ready:a=>a!=='special'||shards.length>0,slow:e=>e.chill>0?.55:1,
 foeTick(e,dt){if(e.chill>0){e.chill-=dt;if(Math.random()<.15)puff(1,e.pos.x,1,e.pos.z,0xdff4ff,{size:.4,spread:.5})}if(e.fire>0){e.fire-=dt;e.burn=(e.burn||0)+dt;if(e.burn>.5){e.burn=0;puff(4,e.pos.x,1,e.pos.z,0xff7a2a,{up:3,size:.6,spread:.4});hit(e,5,0,{kb:0,color:0xff7a2a,pierceGuard:1,dot:1})}}if(e.elT>0&&(e.elT-=dt)<=0)e.el=null},
 tick(){shards.forEach((s,i)=>{s.position.y=.5+Math.sin(G.t*3+i)*.1;s.rotation.y=G.t*2})},
 light(){const tw=has('twin');return{dur:.3,at:[.08],arm:()=>[0,.05],k:30,mv:.7,cancel:.2,fn(){sfx.shot();for(const o of tw?[-.13,.13]:[0])shoot({x:P.pos.x,z:P.pos.z,yaw:P.yaw+o,v:24,life:.62,dmg:tw?8:12,color:VI,size:.19,home:has('seek')?7:0,end:q=>drop(q.x,q.z)})}}},
 heavy(){const c=has('cheap')?4:8;P.hp=Math.max(1,P.hp-c);num(P.pos.x,2.4,P.pos.z,'-'+c,'#ff9a8a',18);const[k,col]=EL[(P.elem||0)%3];P.elem=((P.elem||0)+1)%3;
  return{dur:.5,at:[.2],arm:t=>[0,t<.2?-1.5:0],k:26,mv:.25,fn(){if(k==='fire'){sfx.shot();shoot({x:P.pos.x,z:P.pos.z,yaw:P.yaw,v:18,life:.8,dmg:8,color:col,size:.34,end:q=>{for(const e of near(q.x,q.z,3.2))element(e,k);burst(q.x,q.z,3.2,38,col)}})}
    else if(k==='frost'){sfx.cut();arcFx(P.pos.x,.7,P.pos.z,P.yaw,6.8,1.3,col,{life:.4});for(let i=0;i<46;i++){const a=P.yaw+rnd(-.6,.6),d=rnd(1,6.6);puff(1,P.pos.x+Math.sin(a)*d,rnd(.2,1.2),P.pos.z+Math.cos(a)*d,0xdff4ff,{size:.9,life:.6})}sweep({shape:'arc',r:6.8,a:1.3},P.yaw,e=>{hit(e,30,P.yaw,{color:col,pierceGuard:1});element(e,k)})}
    else{sfx.boom(2);const t=near(P.pos.x,P.pos.z,12).sort((a,b)=>dist(a.pos,P.pos)-dist(b.pos,P.pos)).slice(0,4);let f=P.pos;for(const e of t){bolt(f,e.pos,0xfff0a0);f=e.pos.clone();hit(e,30,P.yaw,{color:col,pierceGuard:1,big:1});element(e,k)}if(!t.length)sparks(20,P.pos.x,1.5,P.pos.z,col)}}}},
 special(){const list=shards;shards=[];sfx.dash();for(const s of list){const q=s.position,seen=new Set();let t=0;L.haz.push({end(){s.removeFromParent()},u(dt){t+=dt;const y=yawTo(q,P.pos),v=8+t*34;q.x+=Math.sin(y)*v*dt;q.z+=Math.cos(y)*v*dt;q.y=1;puff(1,q.x,1,q.z,VI,{size:.45,life:.25,spd:.2});for(const e of foes())if(!seen.has(e)&&dist(e.pos,q)<e.r+.5){seen.add(e);hit(e,has('shards')?24:15,y,{color:VI,kb:3,pierceGuard:1})}if(dist(q,P.pos)<.8){heal(has('shards')?4:2.5);sparks(5,q.x,1,q.z,VI,{spd:5});return true}return t>3}})}
  return{dur:.3,at:[],arm:()=>[.3,-1.7],k:24,mv:.6}},
 throw(){sfx.cut();return{dur:.3,at:[.08],cancel:.2,arm:t=>[t<.08?1:-.6,0],k:30,mv:.6,fn(){const m=thrown('moon',1.25),q=m.position,yaw=P.yaw;q.set(P.pos.x,1,P.pos.z);let t=0,out=true,seen=new Set();L.haz.push({end(){m.removeFromParent()},u(dt){t+=dt;m.rotation.y+=16*dt;const v=out?26*(1-t/.75):8+t*20,y=out?yaw:yawTo(q,P.pos);if(out&&(t>.55||solid(q.x+Math.sin(y)*.6,q.z+Math.cos(y)*.6))){out=false;t=0;seen=new Set();drop(q.x,q.z);return false}q.x+=Math.sin(y)*v*dt;q.z+=Math.cos(y)*v*dt;puff(1,q.x,1,q.z,VI,{size:.4,life:.2,spd:.2});for(const e of foes())if(!seen.has(e)&&dist(e.pos,q)<e.r+.7){seen.add(e);hit(e,17,y,{color:VI,kb:3})}return!out&&dist(q,P.pos)<.8||t>3}})}}},
 upgrades:[['twin','Twin moons','rare',1,'Moon bolt splits in two, leaving twice the shards.'],['cheap','Thin blood','common',1,'Blood spells cost half as much health.'],['seek','Moth light','common',1,'Moon bolts curve toward enemies.'],['shards','Bright shards','common',1,'Shards heal and hurt 60% more.'],['chainr','Wild reaction','rare',1,'Reactions are larger and far stronger.']]};

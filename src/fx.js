import {THREE,scene,V,TAU,rnd,clamp,pickOne,calm,TEAL,RED,mesh,box} from './core.js';
/* ───────── particles: glowing points and velocity-stretched sparks ───────── */
const NP=2600,NS=1100;
const pp={x:new Float32Array(NP*3),v:new Float32Array(NP*3),c:new Float32Array(NP*3),s:new Float32Array(NP),a:new Float32Array(NP),l:new Float32Array(NP),m:new Float32Array(NP).fill(1),g:new Float32Array(NP),z:new Float32Array(NP),i:0};
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp.x,3));pg.setAttribute('col',new THREE.BufferAttribute(pp.c,3));pg.setAttribute('size',new THREE.BufferAttribute(pp.s,1));pg.setAttribute('al',new THREE.BufferAttribute(pp.a,1));
const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:800}},
  vertexShader:'attribute vec3 col;attribute float size,al;varying vec3 c;varying float a;uniform float h;void main(){c=col;a=al;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size*h/-p.z;}',
  fragmentShader:'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),1.8);gl_FragColor=vec4(c*g*a,1.);}'});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);
const sp={x:new Float32Array(NS*6),c:new Float32Array(NS*6),p:new Float32Array(NS*3),v:new Float32Array(NS*3),b:new Float32Array(NS*3),l:new Float32Array(NS),m:new Float32Array(NS).fill(1),i:0};
const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp.x,3));sg.setAttribute('color',new THREE.BufferAttribute(sp.c,3));
const sl=new THREE.LineSegments(sg,new THREE.LineBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));sl.frustumCulled=false;scene.add(sl);
const tc=new THREE.Color();
let ppActive=0,spActive=0;
function puff(n,x,y,z,color,{spd=2,up=1,size=.5,life=.7,grav=0,spread=.2,power=1,dir=null,cone=.3}={}){tc.set(color);ppActive=NP;for(let k=0;k<n;k++){const i=pp.i++%NP,j=i*3,a=dir==null?rnd(TAU):dir+rnd(-cone,cone),s=(dir==null?rnd(.2,1):rnd(.7,1))*spd; // dir: throw the puff that way, as a gust does
  pp.x[j]=x+rnd(-spread,spread);pp.x[j+1]=y+rnd(-spread,spread);pp.x[j+2]=z+rnd(-spread,spread);pp.v[j]=Math.sin(a)*s;pp.v[j+1]=rnd(up);pp.v[j+2]=Math.cos(a)*s;
  pp.c[j]=tc.r*power;pp.c[j+1]=tc.g*power;pp.c[j+2]=tc.b*power;pp.z[i]=size*rnd(.5,1.3);pp.l[i]=pp.m[i]=life*rnd(.5,1.2);pp.g[i]=grav}}
function sparks(n,x,y,z,color,{spd=9,dir=null,cone=1,up=.5,life=.45,power=3}={}){tc.set(color);spActive=NS;for(let k=0;k<n;k++){const i=sp.i++%NS,j=i*3,a=dir===null?rnd(TAU):dir+rnd(-cone,cone),s=rnd(.25,1)*spd;
  sp.p[j]=x;sp.p[j+1]=y;sp.p[j+2]=z;sp.v[j]=Math.sin(a)*s;sp.v[j+1]=rnd(-.2,1)*spd*up;sp.v[j+2]=Math.cos(a)*s;sp.b[j]=tc.r*power;sp.b[j+1]=tc.g*power;sp.b[j+2]=tc.b*power;sp.l[i]=sp.m[i]=life*rnd(.5,1.3)}}
function stepParticles(dt){
  if(ppActive>0){let alive=0;for(let i=0;i<NP;i++){if(pp.l[i]<=0){pp.a[i]=0;continue}alive++;pp.l[i]-=dt;const j=i*3,f=Math.max(0,pp.l[i]/pp.m[i]),d=Math.exp(-2.2*dt);pp.v[j]*=d;pp.v[j+2]*=d;pp.v[j+1]=pp.v[j+1]*d-pp.g[i]*dt;
    pp.x[j]+=pp.v[j]*dt;pp.x[j+1]=Math.max(.04,pp.x[j+1]+pp.v[j+1]*dt);pp.x[j+2]+=pp.v[j+2]*dt;pp.a[i]=f;pp.s[i]=pp.z[i]*(1.4-.4*f)}
    for(const n of['position','col','size','al'])pg.attributes[n].needsUpdate=true;ppActive=alive}
  if(spActive>0){let alive=0;for(let i=0;i<NS;i++){const j=i*3,k=i*6;if(sp.l[i]<=0){for(let q=0;q<6;q++)sp.c[k+q]=0;continue}alive++;sp.l[i]-=dt;sp.v[j+1]-=16*dt;
    for(let q=0;q<3;q++)sp.p[j+q]+=sp.v[j+q]*dt;if(sp.p[j+1]<.03){sp.p[j+1]=.03;sp.v[j+1]*=-.45;sp.v[j]*=.7;sp.v[j+2]*=.7}
    const f=Math.max(0,sp.l[i]/sp.m[i]);for(let q=0;q<3;q++){sp.x[k+q]=sp.p[j+q];sp.x[k+3+q]=sp.p[j+q]-sp.v[j+q]*.045;sp.c[k+q]=sp.b[j+q]*f;sp.c[k+3+q]=0}}
    sg.attributes.position.needsUpdate=sg.attributes.color.needsUpdate=true;spActive=alive}}
// drifting maple leaves, animated on the graphics card
const NL=260,lg=new THREE.BufferGeometry(),lp=new Float32Array(NL*3),ls=new Float32Array(NL);for(let i=0;i<NL;i++){lp[i*3]=rnd(-32,32);lp[i*3+1]=rnd(16);lp[i*3+2]=rnd(-26,26);ls[i]=rnd(TAU)}
lg.setAttribute('position',new THREE.BufferAttribute(lp,3));lg.setAttribute('sd',new THREE.BufferAttribute(ls,1));
const leafM=new THREE.ShaderMaterial({uniforms:{t:{value:0},h:{value:800},o:{value:new THREE.Vector2()},c:{value:new THREE.Color(0xc8472a)}},transparent:true,depthWrite:false,vertexShader:'attribute float sd;uniform vec2 o;uniform float t,h;varying float s;void main(){vec3 p=position;p.xz+=o;p.y=mod(p.y-t*(.6+.3*sin(sd)),16.);p.x=mod(position.x+t*1.1+sin(t+sd*3.)*.9+32.,64.)-32.+o.x;p.z+=cos(t*.8+sd)*1.2;s=sd+t*2.;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(.17*h/-q.z,16.);}',
  fragmentShader:'uniform vec3 c;varying float s;void main(){vec2 p=gl_PointCoord-.5;p=mat2(cos(s),-sin(s),sin(s),cos(s))*p;p.x*=1.2+abs(sin(s*1.3))*3.;if(length(p)>.45)discard;gl_FragColor=vec4(c,.95);}'});
const leafP=new THREE.Points(lg,leafM);leafP.frustumCulled=false;scene.add(leafP);

/* ───────── ground telegraphs and blade arcs ───────── */
const VS='varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const flat=(r,a,seg=48)=>new THREE.CircleGeometry(r,seg,-Math.PI/2-a/2,a).rotateX(-Math.PI/2);
const fx=[];
function shapeGeo(s){return s.shape==='line'?new THREE.PlaneGeometry(s.w,s.len).rotateX(-Math.PI/2).translate(0,0,s.len/2):flat(s.r,s.shape==='arc'?s.a:TAU)}
function telegraph(s,x,z,yaw){const m=new THREE.Mesh(shapeGeo(s),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{p:{value:0},r:{value:s.shape==='line'?s.len:s.r},w:{value:s.shape==='line'?s.w/2:0}},vertexShader:VS,
  fragmentShader:'varying vec3 v;uniform float p,r,w;void main(){float d=w>0.?v.z/r:length(v.xz)/r;float e=w>0.?max(smoothstep(.86,1.,abs(v.x)/w),smoothstep(.97,1.,d)):smoothstep(.95,.98,d);float f=step(d,p);float hot=step(.88,p);vec3 c=mix(vec3(.95,.12,.04),vec3(1.2,.5,.15),hot);gl_FragColor=vec4(c,.2+f*.34+e*.5+hot*.1);}'}));
  m.position.set(x,.045+Math.random()*.02,z);m.rotation.y=yaw;m.renderOrder=2;scene.add(m);return m}
const kill=m=>{scene.remove(m);if(!m.userData.sharedGeo)m.geometry.dispose();m.material.dispose()};
const unitBox=box(1,1,1),unitRing=new THREE.RingGeometry(.86,1,48).rotateX(-Math.PI/2);
function arcFx(x,y,z,yaw,r,a,color,{flip=1,tilt=0,life=.24,power=2.6,follow=null}={}){const c=new THREE.Color(color);const m=new THREE.Mesh(new THREE.RingGeometry(r*.3,r,48,1,-Math.PI/2-a/2,a).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{p:{value:0},r:{value:r},a:{value:a},f:{value:flip},c:{value:c},k:{value:power}},vertexShader:VS,
  fragmentShader:'varying vec3 v;uniform float p,r,a,f,k;uniform vec3 c;void main(){float u=atan(v.x,v.z)/a*f+.5;float d=length(v.xz)/r;float h=min(1.,p*2.6);float q=clamp((h-u)/.85,0.,1.);if(u>h)discard;float th=.42*sin(min(1.,q*1.15+.04)*3.1416)*(1.-p*.75);float e=.97-d;if(e<0.||e>th)discard;vec3 o=e<th*.5?vec3(1.,1.,.96):c;gl_FragColor=vec4(o*1.05,(1.-p*p)*.95);}'}));
  m.position.set(x,y,z);m.rotation.set(0,yaw,tilt,'YXZ');scene.add(m);fx.push({m,t:0,life,follow,u(p){m.material.uniforms.p.value=p;if(follow){m.position.x=follow.x;m.position.z=follow.z}}})}
function cutFx(x,y,z,len=3,color=TEAL,yaw=rnd(TAU),pitch=rnd(-.9,.9),life=.26,delay=0){const m=new THREE.Mesh(unitBox,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(4),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  m.userData.sharedGeo=true;m.position.set(x,y,z);m.rotation.set(pitch,yaw,0,'YXZ');m.visible=false;scene.add(m);fx.push({m,t:-delay,life,u(p){m.visible=true;m.scale.set(.07*(1-p),.07*(1-p),len*(.3+p*1.1));m.material.opacity=1-p}})}
function ringFx(x,z,r,color,life=.5,power=2){const m=new THREE.Mesh(unitRing,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:2}));
  m.userData.sharedGeo=true;m.position.set(x,.1,z);scene.add(m);fx.push({m,t:0,life,u(p){const s=r*(1-(1-p)**3)+.01;m.scale.set(s,1,s);m.material.opacity=1-p}})}
/* Keep one material of each effect alive for the whole session. Otherwise, whenever the last telegraph or slash of a kind fades,
   its shader is thrown away and rebuilt for the next one, which made fights stutter. */
export function warm(render){const n=fx.length,keep=[telegraph({shape:'circle',r:1},0,0,0)];arcFx(0,1,0,0,1,1,0xffffff);cutFx(0,1,0);ringFx(0,0,1,0xffffff);keep.push(...fx.splice(n).map(f=>f.m));
  for(const m of keep){m.visible=true;m.frustumCulled=false}render();for(const m of keep){m.removeFromParent();m.geometry.dispose()}} // drawn through the real pipeline, so the shaders match the ones used in play
function stepFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;if(f.t<0)continue;if(f.t>=f.life){kill(f.m);fx.splice(i,1)}else f.u(f.t/f.life)}}
// wounds hang around each enemy as teal slivers
const slivers=new THREE.InstancedMesh(box(.05,.62,.05),new THREE.MeshBasicMaterial({color:new THREE.Color(TEAL).multiplyScalar(2.4),fog:false}),400);slivers.frustumCulled=false;slivers.count=0;scene.add(slivers);

/* ───────── sound, synthesised ───────── */
let ac,master,tune,nbuf;
export const vol={sfx:.7,music:.5};try{Object.assign(vol,JSON.parse(localStorage.getItem('severed.vol')||'{}'))}catch{}
export function setVol(k,v){vol[k]=v;try{localStorage.setItem('severed.vol',JSON.stringify(vol))}catch{}if(ac)(k==='sfx'?master:tune).gain.value=v*(k==='sfx'?.7:1.2)}
// Recorded effects (CC0, see docs/CREDITS.md). Until they load, or if they cannot, the synthesised versions play.
const buf={},FILES='cut1 cut2 cut3 swing dash roll hit1 hit2 hit3 heavy slam boom boom2 parry hurt break1 break2 click pick card page heal roar horn latch gun chest unlock win lose poof pop coin save load'.split(' ');
function loadSounds(){for(const f of FILES)fetch('assets/sounds/'+f+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>ac.decodeAudioData(b)).then(b=>buf[f]=b).catch(()=>{})}
const lastPlay={};function play(f,g=1,r=1,jit=.06){if(!ac)return true;if(!buf[f])return false;const t=ac.currentTime;if(t-(lastPlay[f]||-1)<.03)return true;lastPlay[f]=t;const s=ac.createBufferSource(),v=ac.createGain();s.buffer=buf[f];s.playbackRate.value=r*(1+(Math.random()-.5)*2*jit);v.gain.value=g;s.connect(v);v.connect(master);s.start();return true}
function audio(){if(ac){ac.resume();return}try{ac=new AudioContext()}catch{return}master=ac.createGain();master.gain.value=vol.sfx*.7;tune=ac.createGain();tune.gain.value=vol.music*1.2;loadSounds();const cmp=ac.createDynamicsCompressor();master.connect(cmp);tune.connect(cmp);cmp.connect(ac.destination);
  nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
function noise(d,f0,f1,g,q=1,type='bandpass',at=0){if(!ac)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=nbuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b);b.connect(v);v.connect(master);s.start(t,Math.random());s.stop(t+d)}
function tone(d,f0,f1,g,type='sine',at=0,out){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v);v.connect(out||master);o.start(t);o.stop(t+d)}
const sfx={cut(){noise(.16,3200,900,.35,1.2)},hit(){noise(.1,1400,300,.5);tone(.09,190,70,.4)},dash(){noise(.3,700,4200,.4,.8)},roll(){noise(.22,500,200,.3)},click(){tone(.12,2600,2300,.25,'triangle');noise(.05,5000,3000,.3)},
  boom(n=1){tone(.5,110,32,.8);noise(.45,1800,120,.55,.6,'lowpass');for(let i=0;i<Math.min(6,n);i++)noise(.12,5200,1600,.28,2,'bandpass',i*.035)},parry(g=1){tone(.6,1760,1720,.4*g,'triangle');tone(.5,2637,2600,.25*g);noise(.08,6000,3000,.5*g)},gun(b){noise(b?.35:.16,b?2600:3400,200,b?.9:.55,.6,'lowpass');tone(b?.3:.12,b?160:260,50,b?.8:.45,'square')},horn(){tone(.5,196,196,.25,'sawtooth');tone(.8,294,294,.2,'sawtooth',.25)},
  hurt(){tone(.25,150,50,.7,'square');noise(.2,900,200,.5)},slam(){tone(.7,80,26,1);noise(.6,900,70,.8,.5,'lowpass')},swing(){noise(.28,300,900,.4,.7)},shot(){tone(.25,520,180,.2,'sawtooth')},heal(){tone(.4,440,880,.2);tone(.5,660,1320,.14,'sine',.1)},break(){noise(.2,2600,700,.45,1.5);tone(.1,320,120,.3)},pick(){tone(.3,392,392,.2,'triangle');tone(.6,587,587,.2,'triangle',.1)},roar(){tone(1.2,95,45,.6,'sawtooth');noise(1.1,500,150,.5,.8)}};


const syn={...sfx},one=(...a)=>a[Math.random()*a.length|0],R={cut:()=>play(one('cut1','cut2','cut3'),.75,1.1,.12),hit:()=>play(one('hit1','hit2','hit3'),.7,1,.12),dash:()=>play('dash',.6),roll:()=>play('roll',.6),click:()=>play('click',.6),boom:n=>play(n>2?'boom':'boom2',.85),parry:(g=1)=>play('parry',.75*g,1.5,.03),hurt:()=>play('hurt',1),slam:()=>play('slam',.85,1.1),swing:()=>play('swing',.6,.95,.1),heal:()=>play('heal',.5),break:()=>play(one('break1','break2'),.8,1,.15),pick:()=>play('pick',.6),roar:()=>play('roar',.9,.8),horn:()=>play('horn',.4,1.4),gun:b=>play('gun',b?1:.8,b?.7:1.25)&&play('hit2',b?1:.55,b?.6:1.5)};
for(const k in R)sfx[k]=(...a)=>{if(!R[k](...a))syn[k](...a)};
Object.assign(sfx,{thunder(){play('boom2',.6,1.5);noise(.3,4200,300,.35,.6)},slip(){tone(.35,900,180,.25,'triangle');play('pop',.6)},slide(){tone(.4,420,760,.12,'triangle');play('dash',.5,.8)},slap(){play('hit3',.6,1.5,.15)||syn.hit()},pop(){play('pop',.7)},chest(){play('chest',.8);play('coin',.7)},unlock(){play('unlock',.8)},lose(){play('lose',.8)},win(){play('win',.8)},card(){play('card',.6)},page(){play('page',.6)},save(){play('save',.7)},load(){play('load',.8)},step(){noise(.045,900,400,.05,.8,'lowpass')},toll(){tone(3.2,98,96,.45,'sine');tone(3,147,144,.2,'triangle',.03);tone(2.6,196,190,.1,'sine',.05);noise(1.8,500,60,.35,.6,'lowpass')},beat(){tone(.2,64,38,.9,'sine');tone(.18,58,34,.65,'sine',.24)},jump(){tone(.22,260,620,.16,'square')},pew(b){tone(b?.22:.09,b?520:980,b?120:420,b?.2:.09,'square')}});
// lets the audio test render the music into an offline context
export function useContext(c){ac=c;tune=c.createGain();tune.gain.value=.35;tune.connect(c.destination);nbuf=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const audioCtx=()=>ac,musicBus=()=>tune,noiseBuf=()=>nbuf;

export {puff,sparks,stepParticles,leafM,pm,telegraph,kill,arcFx,cutFx,ringFx,stepFx,slivers,sfx,audio,tone,noise,fx,audioCtx,musicBus,noiseBuf};

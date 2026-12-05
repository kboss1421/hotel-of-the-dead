// ============================================================================
// GRAVE SUITE+ part 3 : atmosphere and survival
//   FLASHLIGHT   press L: a real torch beam that lights what you point it at
//   WEATHER      rain storms with lightning and thunder on outdoor maps (never indoors),
//                ?weather=rain to force it, ?weather=clear to turn it off
//   LAMP LIGHT   the floor and table lamps in the buildings really light up the room
//   FOOTPRINTS   step in blood and you leave bloody boot prints for a while
//   CAR LIGHTS   headlight beams on the car you are in, Q sounds the horn
//   SUPPLY DROPS Battle Royale: crates fall from the sky with a red smoke flare and
//                hold Legendary loot
// ============================================================================
(function(){
if(/noplus/.test(location.search))return;
if(typeof THREE==='undefined'||!window.PLUS)return;
const X3=window.PLUS3={};
const rr=(a,b)=>a+Math.random()*(b-a);
const UP=new THREE.Vector3(0,1,0);
const vis=f=>f===P.floor||f===P.floor+1;

// ------------------------------------------------------------------ flashlight
const torch=new THREE.SpotLight(0xfff2dc,0,30,.42,.55,1.6);torch.castShadow=false;
const torchT=new THREE.Object3D();scene.add(torch,torchT);torch.target=torchT;
X3.torch={on:false};
addEventListener('keydown',e=>{if(state!=='play'||e.repeat)return;if(e.code==='KeyL'){X3.torch.on=!X3.torch.on;try{sTone(X3.torch.on?2200:1600,.03,'square',.05)}catch(_){}toast(X3.torch.on?'Flashlight on':'Flashlight off')}});
const _v=new THREE.Vector3();
function updTorch(dt){if(window.PLUS2&&PLUS2.RIDE&&PLUS2.RIDE.car&&!PLUS2.RIDE.car.dead)return;const on=X3.torch.on&&!P.mpDead;const k=on?(.94+Math.sin(now*37)*.015+(Math.random()<.004?-.5:0)):0;torch.intensity+=(k*(OPEN?2.4:3.2)-torch.intensity)*Math.min(1,dt*18);
  camera.getWorldDirection(_v);torch.position.copy(camera.position).addScaledVector(_v,.2);torch.position.y-=.12;_v.set(.14,-.1,0).applyQuaternion(camera.quaternion);torch.position.add(_v);
  camera.getWorldDirection(_v);torchT.position.copy(camera.position).addScaledVector(_v,12)}

// ------------------------------------------------------------------ lamps that actually light their room
const LAMPL=[];for(let i=0;i<1;i++){const l=new THREE.PointLight(0xffc77a,0,7.5,2);l.castShadow=false;scene.add(l);LAMPL.push(l)}
function updLamps(dt){const L=PLUS.LAMPS||[];if(!L.length)return;const near=L.map(l=>({l,d:Math.hypot(l.x-P.x,l.z-P.z)})).filter(o=>o.d<16).sort((a,b)=>a.d-b.d).slice(0,1);
  for(let i=0;i<1;i++){const o=near[i],pl=LAMPL[i];if(!o){pl.intensity=Math.max(0,pl.intensity-dt*4);continue}
    pl.position.set(o.l.x,o.l.y,o.l.z);const flick=o.l.bad?(Math.random()<.08?.1:1):1;if(o.l.bad==null)o.l.bad=Math.random()<.18;   // some bulbs are dying
    const tgt=1.6*flick*Math.min(1,(16-o.d)/4);pl.intensity+=(tgt-pl.intensity)*Math.min(1,dt*(o.l.bad?30:6));if(o.l.sh&&o.l.sh.material)o.l.sh.material.emissiveIntensity=.55*flick}}

// ------------------------------------------------------------------ weather: rain, lightning, thunder
const WQ=new URLSearchParams(location.search).get('weather');
const WX={on:false};X3.WX=WX;
// the lightning light exists from the start (adding a light later makes every shader rebuild mid-game)
if(OPEN){WX.flash=new THREE.HemisphereLight(0xdfe8ff,0x404860,0);scene.add(WX.flash)}
function rainy(){if(WQ==='clear')return false;if(WQ==='rain')return true;if(!OPEN||MAP==='frost'||MAP==='refinery'||MAP==='colosseum'||MAP==='skyline')return false;
  if(/^(downtown|temple|manor)$/.test(MAP))return Math.random()<.6;return Math.random()<.3}
// cells that have a roof over them: no rain there
let roofMask=null;
function buildRoof(){roofMask=new Uint8Array(W*D);for(const r of PLUS.ROOFS||[])for(let x=Math.max(0,r[0]);x<=Math.min(W-1,r[2]);x++)for(let z=Math.max(0,r[1]);z<=Math.min(D-1,r[3]);z++)roofMask[x+z*W]=1}
function rainInit(){WX.on=true;buildRoof();const N=HI()?5200:2600,R=26;WX.N=N;WX.R=R;
  const pos=new Float32Array(N*6);WX.pos=pos;WX.v=new Float32Array(N);for(let i=0;i<N;i++){resetDrop(i,true);WX.v[i]=rr(16,22)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  WX.mesh=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaab8c8,transparent:true,opacity:.34,depthWrite:false}));WX.mesh.frustumCulled=false;scene.add(WX.mesh);
  // splashes on the ground
  WX.spl=[];const sg=new THREE.RingGeometry(.02,.05,8);sg.rotateX(-Math.PI/2);WX.splM=new THREE.InstancedMesh(sg,new THREE.MeshBasicMaterial({color:0xcfd8e0,transparent:true,opacity:.45,depthWrite:false}),160);WX.splM.frustumCulled=false;scene.add(WX.splM);
  const o=new THREE.Object3D();o.scale.setScalar(0);o.updateMatrix();for(let i=0;i<160;i++){WX.splM.setMatrixAt(i,o.matrix);WX.spl.push({t:0,x:0,z:0})}WX.si=0;
  // darker sky, wet look
  try{if(scene.fog){scene.fog.color.multiplyScalar(.72);if(scene.fog.near!=null){scene.fog.near*=.6;scene.fog.far*=.7}else if(scene.fog.density)scene.fog.density*=1.6}}catch(e){}
  for(const l of scene.children){if(l.isDirectionalLight)l.intensity*=.45;if(l.isHemisphereLight)l.intensity*=.8}
  WX.nextBolt=now+rr(6,14);rainSound()}
const HI=()=>typeof REALISM!=='undefined'&&REALISM;
function resetDrop(i,anyY){const p=WX.pos,R=WX.R||26;let x,z,k=0;do{x=P.x+rr(-R,R);z=P.z+rr(-R,R);k++}while(k<4&&roofMask&&roofMask[(x|0)+(z|0)*W]);
  const y=surf(0)+(anyY?rr(0,22):rr(18,24));const covered=roofMask&&roofMask[(x|0)+(z|0)*W];
  p[i*6]=x;p[i*6+1]=covered?-999:y;p[i*6+2]=z;p[i*6+3]=x+.04;p[i*6+4]=covered?-999:y+.55;p[i*6+5]=z+.02}
const _o=new THREE.Object3D();
function updRain(dt){if(!WX.on)return;const p=WX.pos,N=WX.N,R=WX.R,S=surf(0);
  for(let i=0;i<N;i++){const k=i*6;if(p[k+1]<-900){if(Math.random()<.02)resetDrop(i,false);continue}const d=WX.v[i]*dt;p[k+1]-=d;p[k+4]-=d;p[k]-=d*.05;p[k+3]-=d*.05;
    if(p[k+1]<S||Math.abs(p[k]-P.x)>R||Math.abs(p[k+2]-P.z)>R){if(p[k+1]<S&&Math.random()<.12&&Math.hypot(p[k]-P.x,p[k+2]-P.z)<12){const s=WX.spl[WX.si];WX.si=(WX.si+1)%160;s.t=.25;s.x=p[k];s.z=p[k+2]}resetDrop(i,false)}}
  WX.mesh.geometry.attributes.position.needsUpdate=true;
  for(let i=0;i<160;i++){const s=WX.spl[i];if(s.t<=0&&!s.d)continue;s.t-=dt;if(s.t<=0){s.d=false;_o.scale.setScalar(0)}else{s.d=true;_o.position.set(s.x,S+.01,s.z);_o.scale.setScalar(1+(.25-s.t)*8)}_o.updateMatrix();WX.splM.setMatrixAt(i,_o.matrix)}WX.splM.instanceMatrix.needsUpdate=true;
  // lightning: two or three quick flashes, thunder a moment later (sound is slower than light)
  if(now>WX.nextBolt){WX.nextBolt=now+rr(9,26);const dist=rr(.3,3);let t=0;for(let i=0;i<2+(Math.random()*2|0);i++){t+=rr(.05,.16);later(t,()=>{WX.flashK=rr(1.6,3)})}later(dist,()=>thunder(dist))}
  WX.flashK=Math.max(0,(WX.flashK||0)-dt*14);WX.flash.intensity=WX.flashK;
  if(WX.gain&&AC)WX.gain.gain.setTargetAtTime(roofMask&&roofMask[(P.x|0)+(P.z|0)*W]?.035:.07,AC.currentTime,.3)}
function rainSound(){try{if(!AC)return;const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=AC.createBufferSource();s.buffer=b;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=2600;f.Q.value=.4;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(typeof master!=='undefined'&&master?master:AC.destination);s.start();WX.gain=g}catch(e){}}
function thunder(dist){try{if(!AC)return;const sr=AC.sampleRate,n=Math.floor(sr*(2.5+dist)),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);let lp=0;for(let i=0;i<n;i++){const t=i/sr;lp+=((Math.random()*2-1)-lp)*(.02/(1+dist*.5));d[i]=lp*8*Math.exp(-t*(1.2/(1+dist*.3)))*(1+.6*Math.sin(t*7))}
  const s=AC.createBufferSource();s.buffer=b;const g=AC.createGain();g.gain.value=.5/(1+dist*.4);s.connect(g);g.connect(typeof master!=='undefined'&&master?master:AC.destination);s.start();shake=Math.min(1,shake+.25/(1+dist))}catch(e){}}

// ------------------------------------------------------------------ bloody footprints
const ftTex=(()=>{const c=document.createElement('canvas');c.width=32;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(80,6,6,.85)';
  g.beginPath();g.ellipse(16,20,9,15,0,0,6.3);g.fill();g.beginPath();g.ellipse(16,50,7,10,0,0,6.3);g.fill();g.fillStyle='rgba(0,0,0,.35)';for(let y=8;y<34;y+=5)g.fillRect(8,y,16,1.5);return new THREE.CanvasTexture(c)})();
const FOOT=PLUS.decalPool?PLUS.decalPool(ftTex,80,.32,{wet:true}):null;
const FT={blood:0,d:0,side:1};
function updFoot(dt){if(!FOOT||P.mpDead||!P.onGround||(window.PLUS2&&PLUS2.RIDE.car))return;const sp=Math.hypot(P.vx,P.vz);
  // stepping into a pool soaks your boots
  if(PLUS.BLOOD)for(const d of PLUS.BLOOD.list){if(!d||d.paint||d.f!==P.floor)continue;if(Math.abs(d.p.x-P.x)<d.s*.4&&Math.abs(d.p.z-P.z)<d.s*.4){FT.blood=Math.max(FT.blood,14);break}}
  const mv=FT.lx==null?0:Math.hypot(P.x-FT.lx,P.z-FT.lz);FT.lx=P.x;FT.lz=P.z;if(FT.blood<=0||sp<1||mv<.005)return;FT.d+=mv;if(FT.d<.75)return;FT.d=0;FT.blood--;FT.side=-FT.side;
  const yaw=Math.atan2(P.vx,P.vz),rx=Math.cos(yaw)*.12*FT.side,rz=-Math.sin(yaw)*.12*FT.side;
  const dd=FOOT.add(new THREE.Vector3(P.x+rx,(P.y||surf(P.floor))+.004,P.z+rz),UP,P.floor,.9);dd.r=-yaw+Math.PI;FOOT.put((FOOT.i+FOOT.n-1)%FOOT.n);FOOT.m.instanceMatrix.needsUpdate=true;
  FOOT.m.material.opacity=1}

// ------------------------------------------------------------------ car headlights and horn
// the headlights reuse the flashlight's spot light: every extra light makes every shader bigger and slower to build
const head=torch,headT=torchT;
function updCarLights(dt){const R=window.PLUS2&&PLUS2.RIDE,c=R&&R.car;if(!c||c.dead)return;
  const f=[Math.cos(c.h),-Math.sin(c.h)],L=(PLUS2.SPEC&&PLUS2.SPEC[c.kind]||{L:4.4}).L;head.intensity=3.2;head.position.set(c.x+f[0]*(L/2+.1),surf(0)+.75,c.z+f[1]*(L/2+.1));headT.position.set(c.x+f[0]*20,surf(0),c.z+f[1]*20)}
let hornOsc=null;
function horn(on){try{if(!AC)return;if(on&&!hornOsc){const o1=AC.createOscillator(),o2=AC.createOscillator(),g=AC.createGain();o1.type=o2.type='square';o1.frequency.value=415;o2.frequency.value=330;g.gain.value=.05;o1.connect(g);o2.connect(g);g.connect(typeof master!=='undefined'&&master?master:AC.destination);o1.start();o2.start();hornOsc={o1,o2,g}}
  else if(!on&&hornOsc){hornOsc.o1.stop();hornOsc.o2.stop();hornOsc=null}}catch(e){}}
addEventListener('keydown',e=>{if(state==='play'&&e.code==='KeyQ'&&window.PLUS2&&PLUS2.RIDE.car&&PLUS2.RIDE.seat===0)horn(true)});
addEventListener('keyup',e=>{if(e.code==='KeyQ')horn(false)});

// ------------------------------------------------------------------ Battle Royale supply drops
const DROPS=[];X3.DROPS=DROPS;
const LEG=['lancet','reaper','goliath','grizzly','tempest','wraith','l115','scarh','aa12','deagle'];
function supplyDrop(){const B=PLUS2.BRS;let x,z,k=0;do{const a=Math.random()*6.283,d=Math.random()*B.r*.6;x=B.cx+Math.cos(a)*d;z=B.cz+Math.sin(a)*d;k++}while(k<30&&(x<3||z<3||x>W-3||z>D-3||grid[0][(x|0)+(z|0)*W]));
  const g=new THREE.Group();const crate=new THREE.Mesh(new THREE.BoxGeometry(1.1,.8,1.1),new THREE.MeshStandardMaterial({color:0x3a4a2a,roughness:.7}));crate.position.y=.4;g.add(crate);
  for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(1.14,.12,.12),new THREE.MeshStandardMaterial({color:0xd8a020,roughness:.5}));b.position.set(0,.4,s*.35);g.add(b)}
  const chute=new THREE.Mesh(new THREE.SphereGeometry(2.2,16,8,0,6.283,0,1.4),new THREE.MeshStandardMaterial({color:0xd84a2a,roughness:.8,side:THREE.DoubleSide}));chute.position.y=4.5;g.add(chute);
  for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,4.4),new THREE.MeshBasicMaterial({color:0x222222}));l.position.set(a*.9,2.6,b*.9);l.rotation.set(b*.4,0,-a*.4);g.add(l)}
  g.position.set(x,surf(0)+70,z);scene.add(g);DROPS.push({g,chute,x,z,landed:false,t:0});
  showMsg('SUPPLY DROP INBOUND','Look for the red smoke',3);try{SFX.powerup()}catch(e){}}
function updDrops(dt){if(!window.PLUS2||!PLUS2.BRS||!PLUS2.BRS.on)return;const B=PLUS2.BRS;
  if(B.phase!==X3.lastPhase){X3.lastPhase=B.phase;if(B.phase>=1&&B.phase<=4)later(rr(4,12),supplyDrop)}
  for(const d of DROPS){d.t+=dt;if(!d.landed){d.g.position.y-=dt*6;d.g.rotation.y+=dt*.3;if(d.g.position.y<=surf(0)){d.g.position.y=surf(0);d.landed=true;d.g.remove(d.chute);
        try{for(let i=0;i<2;i++){const id=LEG[(Math.random()*LEG.length)|0];PLUS2.makeLootExact({kind:'gun',id,rar:4,att:PLUS2.randAtt(id,5),camo:['plasma','galaxy','bloodmoon','lava','gold','diamond'][(Math.random()*6)|0],x:d.x+(i?.9:-.9),z:d.z+.9})}
          PLUS2.makeLootExact({kind:'armor',rar:3,x:d.x,z:d.z-1.1});PLUS2.makeLootExact({kind:'med',rar:2,x:d.x+1.1,z:d.z-1.1})}catch(e){console.warn(e)}try{sNoise(.3,500,.3,'lowpass')}catch(e){}}}
    // red smoke flare
    if(d.t<90&&Math.random()<dt*12)emit(d.x+rr(-.2,.2),d.g.position.y+(d.landed?1:0),d.z+rr(-.2,.2),0xd02a1a,1,.5,.35,3.5,-1.6)}}

// ------------------------------------------------------------------ frame hook
const _update=update;
update=function(dt){_update(dt);if(state!=='play')return;
  try{updTorch(dt)}catch(e){}try{updLamps(dt)}catch(e){}try{updRain(dt)}catch(e){console.warn('rain',e);WX.on=false}try{updFoot(dt)}catch(e){}try{updCarLights(dt)}catch(e){}try{updDrops(dt)}catch(e){console.warn('drops',e)}};
// rain starts with the match (so the audio is unlocked by your click)
const _startGame=startGame;startGame=function(){const r=_startGame.apply(this,arguments);try{if(!WX.on&&rainy())rainInit()}catch(e){console.warn('rain',e)}return r};
const _startMP=startMP;startMP=function(){const r=_startMP.apply(this,arguments);try{if(!WX.on&&rainy())rainInit()}catch(e){console.warn('rain',e)}return r};
console.log('GRAVE SUITE+ part 3 loaded');
})();

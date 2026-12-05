// ============================================================================
// GRAVE SUITE+ part 4
//   MOTORBIKES     fast 2-seat dirt bikes that lean into corners (F to ride)
//   NEW ZOMBIES    Runners (fast, red eyes), Armored (helmet and vest: aim for the head),
//                  Screamers (a shriek that slows you and speeds the horde up),
//                  Toxic (bursts into a poison cloud when killed)
//   DAMAGE NUMBERS floating hit numbers, yellow on headshots
//   SLOW MOTION    the last kill of a round, a boss kill and a Battle Royale win go slow-mo
//   K9 COMPANION   Zombies: press J to call your dog. It follows you and mauls zombies
//   LETHALS        Zombies: press N to switch grenade: Frag, Molotov, Sticky, Throwing Knife
// ============================================================================
(function(){
if(/noplus/.test(location.search))return;
if(typeof THREE==='undefined'||!window.PLUS2)return;
const X4=window.PLUS4={};
const rr=(a,b)=>a+Math.random()*(b-a);
const $$=id=>document.getElementById(id);
const out=()=>typeof master!=='undefined'&&master?master:AC.destination;

// =================================================================== MOTORBIKES
const X2=PLUS2;
X2.meshFor=X2.meshFor||{};
X2.meshFor.bike=function(col){const g=new THREE.Group(),S=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const paint=S(col,.25,.6),black=S(0x151515,.6,.3),chrome=S(0xd8dce0,.12,1),tyre=S(0x101010,.95,0),seat=S(0x1e1a18,.7,0);
  const box=(sx,sy,sz,x,y,z,m,rz=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);b.rotation.z=rz;g.add(b);return b};
  for(const x of[-.72,.74]){const w=new THREE.Mesh(new THREE.TorusGeometry(.3,.08,10,22),tyre);w.position.set(x,.36,0);g.add(w);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.12,12),chrome);hub.rotation.x=Math.PI/2;hub.position.set(x,.36,0);g.add(hub);
    for(let i=0;i<6;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.02,.5,.02),chrome);sp.position.set(x,.36,0);sp.rotation.z=i*Math.PI/6;g.add(sp)}}
  box(.9,.12,.12,0,.62,0,black,-.25);box(.55,.22,.26,.15,.82,0,paint);box(.5,.08,.24,-.32,.86,0,seat);box(.35,.14,.22,-.62,.76,0,paint,.3);
  box(.06,.6,.06,.62,.62,.1,chrome,-.35);box(.06,.6,.06,.62,.62,-.1,chrome,-.35);box(.05,.05,.62,.5,1.02,0,black);box(.24,.16,.2,.36,.48,0,S(0x3a3a3a,.4,.8));
  box(.5,.05,.05,-.25,.42,.14,chrome);const hl=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.06,14),new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0xfff0c0,emissiveIntensity:1.2}));hl.rotation.z=Math.PI/2;hl.position.set(.7,.92,0);g.add(hl);
  const tl=new THREE.MeshStandardMaterial({color:0x400000,emissive:0xff1010,emissiveIntensity:.15});box(.04,.06,.14,-.8,.82,0,tl);g.userData.tail=tl;
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g};
// the bike stats: lighter, faster, quicker steering, leans in corners
try{const SPEC=X2.SPEC;SPEC.bike={L:2.2,W:.8,max:38,acc:15,grip:11,lean:.4};X2.SEATS.bike=[[-.25,0],[-.62,0]];X2.EYE.bike=1.55;X2.REAR_EYE.bike=1.6}catch(e){console.warn(e)}
function spawnBikes(){if(!OPEN||MAP==='colosseum')return;const n=X2.BRM()?8:MPM?2:2;
  for(let i=0;i<n;i++){const sp=X2.parkSpot(3,2,500);if(!sp)continue;const c=X2.spawnCar('bike',sp.x,sp.z,sp.h,[0xd82a1a,0x1a1a1a,0xe8b020,0x2a6ad8,0x30a040][i%5]);c.hp=c.maxHp=90}}

// =================================================================== NEW ZOMBIE TYPES
const tint=(e,col,emis)=>{e.mesh.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const m=o.material.clone();if(m.color)m.color.lerp(new THREE.Color(col),.35);if(emis&&m.emissive){m.emissive.set(emis);m.emissiveIntensity=.12}o.material=m})};
function eyes(e,col){const h=e.parts&&e.parts.head;if(!h)return;const mat=new THREE.MeshBasicMaterial({color:col});for(const s of[-1,1]){const g=new THREE.Mesh(new THREE.SphereGeometry(.028,8,6),mat);g.position.set(s*.065,.08,-.2);h.add(g)}}
function armor(e){const h=e.parts&&e.parts.head;const mt=new THREE.MeshStandardMaterial({color:0x3a3e34,roughness:.5,metalness:.6});
  if(h){const hm=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10,0,6.283,0,1.6),mt);hm.position.y=.1;h.add(hm)}
  const b=e.parts&&e.parts.body;if(b){const v=new THREE.Mesh(new THREE.BoxGeometry(.48,.5,.3),new THREE.MeshStandardMaterial({color:0x2a3022,roughness:.8}));v.position.y=.1;b.add(v)}}
const _spawnZombie=spawnZombie;
spawnZombie=function(type){const e=_spawnZombie.apply(this,arguments);try{if(!e||e.type!=='zombie'||e.variant||MPM)return e;const n=R.n,r=Math.random();
  if(n>=7&&r<.05){e.z2='screamer';e.hp*=1.2;e.maxHp=e.hp;tint(e,0xd8d0e8,0x302040);eyes(e,0xd0a0ff);e.screamT=rr(3,6)}
  else if(n>=5&&r<.13){e.z2='armored';e.hp*=2.2;e.maxHp=e.hp;e.speed*=.9;armor(e)}
  else if(n>=4&&r<.2){e.z2='toxic';tint(e,0x6aa030,0x204a10);eyes(e,0x9aff40)}
  else if(n>=3&&r<.33){e.z2='runner';e.hp*=.65;e.maxHp=e.hp;e.speed=Math.min(7,e.speed*1.65);tint(e,0x8a4a3a);eyes(e,0xff2a10)}}catch(err){}return e};
const CLOUDS=[];
function updZombies2(dt){if(MPM)return;
  for(const e of enemies){if(e.dead||e.z2!=='screamer')continue;e.screamT-=dt;if(e.screamT>0)continue;e.screamT=rr(7,11);const d=Math.hypot(e.x-P.x,e.z-P.z);if(d>14||e.f!==P.floor)continue;
    scream(d);P.slowUntil=Math.max(P.slowUntil||0,now+1.6);shake=Math.min(1,shake+.4);toast('A Screamer shrieks!');
    for(const o of enemies)if(!o.dead&&o.type==='zombie'&&Math.hypot(o.x-e.x,o.z-e.z)<15&&!o._fast){o._fast=1;const sp=o.speed;o.speed=Math.min(7.5,sp*1.35);later(5,()=>{o.speed=sp;o._fast=0})}}
  for(let i=CLOUDS.length-1;i>=0;i--){const c=CLOUDS[i];c.t-=dt;if(c.t<=0){CLOUDS.splice(i,1);continue}if(Math.random()<dt*20)emit(c.x+rr(-1.6,1.6),c.y+rr(.1,1.2),c.z+rr(-1.6,1.6),0x7ad040,1,.4,.32,1.4,-.6);
    c.tick-=dt;if(c.tick<=0){c.tick=.5;if(c.f===P.floor&&Math.hypot(P.x-c.x,P.z-c.z)<2.6)hurt(7)}}}
function scream(d){try{const sr=AC.sampleRate,n=Math.floor(sr*1.1),b=AC.createBuffer(1,n,sr),o=b.getChannelData(0);let ph=0;for(let i=0;i<n;i++){const t=i/sr,f=900+Math.sin(t*30)*200+t*600;ph+=f/sr;o[i]=(Math.sin(ph*6.283)*.6+(Math.random()*2-1)*.4)*Math.min(1,t*20)*Math.exp(-t*2)}
  const s=AC.createBufferSource();s.buffer=b;const g=AC.createGain();g.gain.value=.25/(1+d*.15);s.connect(g);g.connect(out());s.start()}catch(e){}}

// =================================================================== DAMAGE NUMBERS
const DN=[];const dnHost=document.createElement('div');dnHost.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:25;overflow:hidden';document.body.appendChild(dnHost);
for(let i=0;i<36;i++){const d=document.createElement('div');d.style.cssText='position:absolute;font:800 18px system-ui,sans-serif;color:#fff;text-shadow:0 2px 3px #000,0 0 2px #000;white-space:nowrap;display:none;transform:translate(-50%,-50%)';dnHost.appendChild(d);DN.push({el:d,t:0})}
let dni=0;const DNQ=!/nodmg/.test(location.search);X4.dmgNumbers=DNQ;
function dmgNum(x,y,z,v,head,kill){if(!X4.dmgNumbers||v<1)return;const d=DN[dni];dni=(dni+1)%DN.length;Object.assign(d,{x:x+rr(-.25,.25),y,z:z+rr(-.25,.25),t:.9,vy:1.4});
  d.el.textContent=Math.round(v);d.el.style.color=kill?'#ff4a3a':head?'#ffd34a':'#ffffff';d.el.style.fontSize=(kill||head?22:17)+'px';d.el.style.display='block'}
const _pv=new THREE.Vector3();
function updDmg(dt){for(const d of DN){if(d.t<=0)continue;d.t-=dt;d.y+=d.vy*dt;d.vy*=Math.exp(-dt*2);if(d.t<=0){d.el.style.display='none';continue}
  _pv.set(d.x,d.y,d.z).project(camera);if(_pv.z>1){d.el.style.display='none';continue}d.el.style.display='block';d.el.style.left=((_pv.x+1)/2*innerWidth)+'px';d.el.style.top=((1-_pv.y)/2*innerHeight)+'px';d.el.style.opacity=Math.min(1,d.t*2.5)}}
const _damageEnemy=damageEnemy;
damageEnemy=function(e,dmg,head,src){
  // armored zombies shrug off half of every body shot
  if(e&&e.z2==='armored'&&!head&&src!=='explosion'){dmg*=.5;if(Math.random()<.5)emit(e.x,surf(e.f)+1.2,e.z,0xffd080,3,2,.03,.2,8)}
  const hp0=e&&!e.dead?e.hp:null;const r=_damageEnemy.call(this,e,dmg,head,src);
  try{if(hp0!=null&&e.type!=='net'&&e.type!=='bot'){const dealt=Math.max(0,Math.min(hp0,hp0-(e.dead?0:e.hp)));const y=surf(e.f||0)+(e.type==='boss'?2.6:1.9);if(dealt>0)dmgNum(e.x,y,e.z,e.dead&&e.type!=='boss'?Math.min(hp0,dmg*(head?2:1)):dealt,head,e.dead)}}catch(_){}return r};
// bots in multiplayer
const _damageBot=damageBot;
damageBot=function(b,dmg,head,src,attacker,wname){const hp0=b&&!b.dead?b.hp:null;const r=_damageBot.apply(this,arguments);
  try{if(hp0!=null&&!attacker){dmgNum(b.x,surf(0)+1.9,b.z,hp0-Math.max(0,b.hp),head,b.dead)}
    if(window.PLUS2&&PLUS2.BRS&&PLUS2.BRS.on&&b.dead&&MP.bots.every(o=>o.dead||o._out))slowMo(2.2)}catch(_){}return r};

// =================================================================== SLOW MOTION
let TS=1,tsUntil=0;const vig=document.createElement('div');vig.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:24;opacity:0;transition:opacity .3s;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 45%,rgba(0,0,0,.7) 100%)';document.body.appendChild(vig);
function slowMo(sec){tsUntil=performance.now()+sec*1000;TS=.22;vig.style.opacity='1';try{sTone(90,.6,'sine',.12,40)}catch(e){}}
X4.slowMo=slowMo;
const _killEnemy=killEnemy;
killEnemy=function(e,head,src){const r=_killEnemy.apply(this,arguments);try{if(MPM||!e)return r;
  if(e.z2==='toxic'){CLOUDS.push({x:e.x,y:surf(e.f),z:e.z,f:e.f,t:6,tick:0});emit(e.x,surf(e.f)+1,e.z,0x8ae040,18,3,.14,.9,2)}
  if(e.type==='boss')slowMo(2.5);
  else if(R.active&&R.toSpawn===0&&enemies.every(o=>o.dead||o.type==='boss'||o.type==='net'))slowMo(1.6)}catch(_){}return r};

// =================================================================== K9 COMPANION (Zombies)
const DOG={on:false};X4.DOG=DOG;
function makeDog(){const g=new THREE.Group(),fur=new THREE.MeshStandardMaterial({color:0x6a4a2a,roughness:.95}),dark=new THREE.MeshStandardMaterial({color:0x2a1e14,roughness:.95}),vest=new THREE.MeshStandardMaterial({color:0x2a3a5a,roughness:.7});
  const box=(sx,sy,sz,x,y,z,m,p=g)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);b.position.set(x,y,z);p.add(b);b.castShadow=true;return b};
  box(.28,.3,.78,0,.55,0,fur);box(.3,.16,.5,0,.7,-.02,vest);const head=new THREE.Group();head.position.set(0,.78,.46);g.add(head);box(.22,.22,.26,0,0,0,fur,head);box(.13,.12,.2,0,-.04,.2,dark,head);
  for(const s of[-1,1]){const ear=box(.06,.12,.04,s*.08,.15,-.04,dark,head);ear.rotation.z=s*.2}
  const legs=[];for(const[x,z]of[[-.1,.28],[.1,.28],[-.1,-.28],[.1,-.28]]){const p=new THREE.Group();p.position.set(x,.45,z);g.add(p);box(.08,.42,.08,0,-.21,0,fur,p);legs.push(p)}
  const tail=new THREE.Group();tail.position.set(0,.66,-.4);g.add(tail);box(.05,.05,.3,0,.06,-.14,fur,tail).rotation.x=-.5;
  return{g,head,legs,tail}}
function callDog(){if(MPM)return;if(DOG.on){DOG.on=false;scene.remove(DOG.m.g);toast('K9 dismissed');return}
  DOG.m=makeDog();DOG.on=true;DOG.x=P.x-Math.sin(P.yaw)*1.5;DOG.z=P.z-Math.cos(P.yaw)*1.5;DOG.f=P.floor;DOG.yaw=0;DOG.phase=0;DOG.biteT=0;DOG.target=null;scene.add(DOG.m.g);bark();toast('K9 companion: it follows you and attacks zombies (J to dismiss)')}
function bark(){try{const sr=AC.sampleRate,n=Math.floor(sr*.22),b=AC.createBuffer(1,n,sr),o=b.getChannelData(0);let ph=0;for(let i=0;i<n;i++){const t=i/sr,f=380-t*900;ph+=f/sr;o[i]=(Math.sin(ph*6.283)+.4*Math.sin(ph*12.566)+(Math.random()-.5)*.6)*Math.exp(-t*14)*.5}
  const s=AC.createBufferSource();s.buffer=b;const g=AC.createGain();g.gain.value=.18;s.connect(g);g.connect(out());s.start()}catch(e){}}
function updDog(dt){if(!DOG.on)return;const m=DOG.m;
  if(DOG.f!==P.floor||Math.hypot(P.x-DOG.x,P.z-DOG.z)>18){DOG.f=P.floor;DOG.x=P.x-Math.sin(P.yaw)*1.2;DOG.z=P.z-Math.cos(P.yaw)*1.2}
  // pick a zombie close to you
  if(!DOG.target||DOG.target.dead||Math.hypot(DOG.target.x-P.x,DOG.target.z-P.z)>14){DOG.target=null;let bd=11;for(const e of enemies){if(e.dead||e.f!==DOG.f||e.type==='boss'||e.state==='rise')continue;const d=Math.hypot(e.x-DOG.x,e.z-DOG.z);if(d<bd){bd=d;DOG.target=e}}}
  let gx=P.x+Math.sin(P.yaw+2.4)*1.6,gz=P.z+Math.cos(P.yaw+2.4)*1.6,spd=Math.min(7,Math.hypot(P.vx,P.vz)+1.5);const t=DOG.target;
  if(t){gx=t.x;gz=t.z;spd=7.2}
  const dx=gx-DOG.x,dz=gz-DOG.z,d=Math.hypot(dx,dz);let moving=false;
  if(d>(t?.9:.6)){const s=Math.min(d,spd*dt);slideMove(DOG,dx/d*s,dz/d*s,.25,DOG.f,surf(DOG.f),false);moving=true;DOG.yaw=Math.atan2(dx,dz)}
  if(t&&d<1.3){DOG.biteT-=dt;if(DOG.biteT<=0){DOG.biteT=.55;damageEnemy(t,Math.max(120,t.maxHp*.34),false,'dog');emit(t.x,surf(t.f)+.7,t.z,0x8a0a0a,6,2,.06,.4);if(Math.random()<.5)bark();t.stunUntil=now+.4;m.head.rotation.x=-.4;later(.12,()=>{if(m.head)m.head.rotation.x=0})}}
  DOG.phase+=dt*(moving?spd*2.4:0);m.legs.forEach((l,i)=>{l.rotation.x=moving?Math.sin(DOG.phase+(i%2?Math.PI:0)+(i>1?Math.PI/2:0))*.7:0});m.tail.rotation.y=Math.sin(now*(t?18:8))*.5;
  m.g.position.set(DOG.x,surf(DOG.f)+(moving?Math.abs(Math.sin(DOG.phase))*.04:0),DOG.z);m.g.rotation.y=DOG.yaw;m.g.visible=DOG.f===P.floor}
addEventListener('keydown',e=>{if(state!=='play'||e.repeat||P.mpDead)return;if(e.code==='KeyJ')callDog();if(e.code==='KeyN'&&!MPM)cycleLethal()});

// =================================================================== LETHAL CHOICE IN ZOMBIES
const ZL=['frag','molotov','semtex','knife'];let zl=0;X4.lethal=()=>ZL[zl];
function cycleLethal(){zl=(zl+1)%ZL.length;const id=ZL[zl];toast('Lethal: '+((LETHALS[id]||{}).name||id));try{const el=document.querySelector('#hud [id*="nade"],#nades');if(el)el.title=id}catch(e){}}
const _throw=throwGrenade;
throwGrenade=function(){if(MPM||ZL[zl]==='frag')return _throw.apply(this,arguments);const id=ZL[zl],LT=LETHALS[id];if(!LT||P.grenades<=0||P.busyT>0||travel)return _throw.apply(this,arguments);
  if(LT.knife){// one silent throw, through the multiplayer code path
    camera.getWorldDirection(_pv);const o=camera.position.clone(),hs=getHits(o,_pv.clone(),40),wd=wallDist(o,_pv,40);const h=hs.find(x=>x.t<wd);P.grenades--;try{SFX.swish()}catch(e){}
    if(h)later(Math.min(1,h.t/45),()=>{if(!h.e.dead)damageEnemy(h.e,2200+R.n*120,h.head,'knife')});return}
  const n0=grenades.length;_throw.apply(this,arguments);const g=grenades[grenades.length-1];
  if(grenades.length>n0&&g){g.kind=id;g.sticky=!!LT.sticky;g.impact=!!LT.impact;g.t=LT.fire?9:(LT.fuse||1.8);if(LT.c&&g.mesh)g.mesh.material=new THREE.MeshStandardMaterial({color:LT.c,roughness:.5})}};

// =================================================================== frame hook
const _update=update;
update=function(dt){const real=dt;if(TS<1){if(performance.now()>tsUntil){TS=Math.min(1,TS+real*2.5);if(TS>=1){TS=1;vig.style.opacity='0'}}}
  _update(dt*TS);if(state!=='play'){for(const d of DN)if(d.t>0){d.t=0;d.el.style.display='none'}return}
  try{updDmg(real)}catch(e){}try{updZombies2(dt*TS)}catch(e){console.warn('z2',e)}try{updDog(dt*TS)}catch(e){console.warn('dog',e)}};
try{spawnBikes()}catch(e){console.warn('bikes',e)}
console.log('GRAVE SUITE+ part 4 loaded');
})();

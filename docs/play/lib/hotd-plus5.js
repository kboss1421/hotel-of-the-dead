// ============================================================================
// GRAVE SUITE+ part 5
//   HELICOPTER   a flyable 4-seat helicopter on the outdoor maps (2 in Battle Royale).
//                F get in/out, W/S fly forward/back, A/D turn, Space climb, Shift descend,
//                left click fires rockets (pilot), C change seat. Passengers shoot.
//   COMPASS      a heading strip at the top of the screen on outdoor maps
//   PINGS        middle mouse (or P) marks a spot with a beam and the distance to it
//   MINIMAP      shows the storm circle, the next circle, your ping and the vehicles
// ============================================================================
(function(){
if(/noplus/.test(location.search))return;
if(typeof THREE==='undefined'||!window.PLUS2)return;
const X5=window.PLUS5={};
const rr=(a,b)=>a+Math.random()*(b-a);
const out=()=>typeof master!=='undefined'&&master?master:AC.destination;
const S0=()=>surf(0);

// =================================================================== HELICOPTER
const HELIS=[];X5.HELIS=HELIS;
const HSEATS=[[1.0,-.42,1.0],[1.0,.42,1.0],[-.1,-.5,1.0],[-.1,.5,1.0]];   // [forward, right, seat height]
function heliMesh(col){const g=new THREE.Group(),S=(c,r,m,o)=>Object.assign(new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),o||{});
  const paint=S(col,.35,.5),dark=S(0x1a1c1e,.6,.4),glass=S(0x0e1418,.04,.6,{transparent:true,opacity:.45}),metal=S(0x9a9ea2,.3,.9);
  const add=(geo,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);o.castShadow=true;return o};
  add(new THREE.BoxGeometry(3.2,1.5,1.7),paint,0,1.45,0);const nose=add(new THREE.SphereGeometry(.95,16,12),glass,1.55,1.5,0);nose.scale.set(1.1,.85,.95);
  add(new THREE.BoxGeometry(1.4,.25,1.72),paint,-.6,2.28,0);add(new THREE.BoxGeometry(4.2,.32,.32),paint,-3.6,1.85,0);add(new THREE.BoxGeometry(.9,1.2,.1),paint,-5.5,2.3,0);
  add(new THREE.BoxGeometry(.6,.08,1.6),paint,-5.1,1.9,0);for(const s of[-1,1]){add(new THREE.BoxGeometry(3.4,.08,.08),metal,.1,.18,s*.85);for(const x of[-.9,1])add(new THREE.BoxGeometry(.06,.75,.06),metal,x,.55,s*.8,s*.25)}
  for(const s of[-1,1])add(new THREE.BoxGeometry(1.1,.7,.04),glass,.2,1.6,s*.86);
  // interior: seats and a dash so it looks right from inside
  for(const[x,z]of[[1,-.42],[1,.42],[-.1,-.5],[-.1,.5]]){add(new THREE.BoxGeometry(.5,.12,.5),dark,x-.1,1.05,z);add(new THREE.BoxGeometry(.1,.6,.5),dark,x-.35,1.35,z)}
  add(new THREE.BoxGeometry(.3,.16,1.1),dark,1.95,1.02,0);
  const mast=add(new THREE.CylinderGeometry(.08,.1,.45,10),metal,-.2,2.55,0);const rotor=new THREE.Group();rotor.position.set(-.2,2.8,0);g.add(rotor);
  for(let i=0;i<2;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(10,.05,.32),dark);b.rotation.y=i*Math.PI/2;rotor.add(b)}
  const blur=new THREE.Mesh(new THREE.CircleGeometry(5,40),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));blur.rotation.x=-Math.PI/2;rotor.add(blur);
  const tr=new THREE.Group();tr.position.set(-5.5,2.4,.12);g.add(tr);for(let i=0;i<2;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.08,1.3,.04),dark);b.rotation.x=i*Math.PI/2;tr.add(b)}
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xff2020}));beacon.position.set(-.6,2.45,0);g.add(beacon);
  g.userData={rotor,tr,blur,beacon};return g}
function heliSpot(){for(let t=0;t<1500;t++){const x=6+Math.random()*(W-12),z=6+Math.random()*(D-12);let ok=true;for(let a=-5;a<=5&&ok;a++)for(let b=-3;b<=3;b++){const i=Math.floor(x+a)+Math.floor(z+b)*W;if(grid[0][i]){ok=false;break}}
  if(!ok)continue;const inRoom=(PLUS.ROOFS||[]).some(r=>x>r[0]-6&&x<r[2]+6&&z>r[1]-4&&z<r[3]+4)||ZONES.some(zn=>zn.rect&&x>zn.rect[0]-7&&x<zn.rect[2]+7&&z>zn.rect[1]-5&&z<zn.rect[3]+5);if(inRoom)continue;const st=mapStart();if(Math.hypot(x-st[0],z-st[1])<8)continue;if(HELIS.some(h=>Math.hypot(h.x-x,h.z-z)<20))continue;if(PLUS2.CARS.some(c=>Math.hypot(c.x-x,c.z-z)<7))continue;return{x,z}}return null}
function spawnHeli(){const sp=heliSpot();if(!sp)return null;const m=heliMesh(pick([0x2a3a2a,0x1a2a4a,0xc8c8c0,0xb82a1a]));scene.add(m);
  const h={m,x:sp.x,z:sp.z,y:S0(),h:Math.random()*6.283,vx:0,vz:0,vy:0,rpm:0,pitch:0,roll:0,hp:400,maxHp:400,dead:false,seats:[null,null,null,null],rockets:8,rT:0,cd:0,cells:[]};
  HELIS.push(h);hPark(h);place(h);return h}
// a landed helicopter is solid on the ground
function hPark(h){hUnpark(h);const f=[Math.cos(h.h),-Math.sin(h.h)],r=[Math.sin(h.h),Math.cos(h.h)];for(let a=-1.6;a<=1.6;a+=.8)for(let b=-.8;b<=.8;b+=.8){const x=Math.floor(h.x+f[0]*a+r[0]*b),z=Math.floor(h.z+f[1]*a+r[1]*b),i=x+z*W;if(x<0||z<0||x>=W||z>=D)continue;if(grid[0][i]===0){grid[0][i]=T.CAR;setH(0,x,z,1.6);h.cells.push(i)}}}
function hUnpark(h){for(const i of h.cells)if(grid[0][i]===T.CAR){grid[0][i]=0;setH(0,i%W,(i/W)|0,0)}h.cells=[]}
function place(h){h.m.position.set(h.x,h.y,h.z);h.m.rotation.set(0,h.h,0);h.m.rotateZ(h.pitch);h.m.rotateX(h.roll)}
// what you can hit while flying: buildings and trees up to their real height, never the invisible ceiling
function hBlocked(x,z,y){const cx=Math.floor(x),cz=Math.floor(z);if(cx<2||cz<2||cx>=W-2||cz>=D-2)return true;const t=grid[0][cx+cz*W];if(!t||t===T.WATER||t===T.BARRIER)return false;
  const top=t===T.HOUSE||t===T.WALL||t===T.BRICK?7.5:t===T.TREE?6:t===T.CAR?1.8:(cellBH[0]&&cellBH[0][cx+cz*W])||Math.min(3,getH(0,cx,cz,t));return y-S0()<top}
const HR={heli:null,seat:-1,lastH:0};X5.HR=HR;
function hSeat(h,i){const s=HSEATS[i],f=[Math.cos(h.h),-Math.sin(h.h)],r=[Math.sin(h.h),Math.cos(h.h)];return[h.x+f[0]*s[0]+r[0]*s[1],h.y+s[2],h.z+f[1]*s[0]+r[1]*s[1]]}
function nearHeli(){let b=null,bd=4.2;for(const h of HELIS){if(h.dead)continue;const d=Math.hypot(h.x-P.x,h.z-P.z);if(d<bd&&Math.abs(h.y-P.y)<3){bd=d;b=h}}return b}
function enterHeli(h){const s=h.seats.findIndex(x=>x==null);if(s<0){toast('Helicopter is full');return}h.seats[s]='you';HR.heli=h;HR.seat=s;HR.lastH=h.h;hUnpark(h);
  toast(s===0?'Pilot: W/S forward/back, A/D turn, Space climb, Shift descend, left click rockets, C seat, F jump out':'Passenger: shoot out the side. C changes seat, F jumps out')}
function exitHeli(){const h=HR.heli;if(!h)return;h.seats[HR.seat]=null;const r=[Math.sin(h.h),Math.cos(h.h)],side=HSEATS[HR.seat][1]<0?-1:1;P.x=h.x+r[0]*side*1.9;P.z=h.z+r[1]*side*1.9;
  if(blocked(0,P.x,P.z,.3,S0(),false)){P.x=h.x-Math.cos(h.h)*3;P.z=h.z+Math.sin(h.h)*3}P.y=h.y+.2;P.vx=h.vx*.6;P.vz=h.vz*.6;P.vy=h.vy;HR.heli=null;HR.seat=-1;
  if(h.y-S0()>6){if(window.PLUS2&&PLUS2.BRS&&PLUS2.BRS.on){PLUS2.BRS.chute=true;toast('Parachute open')}else{X5.fallFrom=h.y}}}
function hSeatCycle(){const h=HR.heli;for(let k=1;k<=4;k++){const s=(HR.seat+k)%4;if(h.seats[s]==null){h.seats[HR.seat]=null;h.seats[s]='you';HR.seat=s;toast(s===0?'Pilot seat':'Passenger seat '+s);return}}}
const _interact=interact;
interact=function(){if(state!=='play')return _interact.apply(this,arguments);if(HR.heli){exitHeli();return}if(!P.mpDead&&!(PLUS2.RIDE&&PLUS2.RIDE.car)){const h=nearHeli();if(h){enterHeli(h);return}}return _interact.apply(this,arguments)};
addEventListener('keydown',e=>{if(state==='play'&&HR.heli&&e.code==='KeyC'&&!e.repeat){hSeatCycle();e.stopPropagation()}},true);
// rotor sound: chopping noise whose speed follows the rotor
const RS={};function rotorSound(on,rpm){try{if(!AC)return;if(!RS.g){const n=AC.sampleRate,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/n;d[i]=(Math.random()*2-1)*Math.pow(Math.max(0,Math.sin(t*Math.PI*2*16)),6)}
  const s=AC.createBufferSource();s.buffer=b;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=700;const g=AC.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(out());s.start();Object.assign(RS,{s,g})}
  RS.s.playbackRate.setTargetAtTime(.4+rpm*.75,AC.currentTime,.1);RS.g.gain.setTargetAtTime(on?.12*rpm:0,AC.currentTime,.2)}catch(e){}}
// rockets
const ROCKETS=[];
function fireRocket(h){if(h.rockets<=0){toast('Rockets reloading');return}if(h.cd>0)return;h.cd=.45;h.rockets--;h.rT=0;camera.getWorldDirection(_d);
  const side=h.rockets%2?-1:1,r=[Math.sin(h.h),Math.cos(h.h)];const m=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.7,8),new THREE.MeshStandardMaterial({color:0x5a5a52,emissive:0xff6a20,emissiveIntensity:.4}));
  const o={x:h.x+r[0]*side*1.1,y:h.y+1,z:h.z+r[1]*side*1.1,vx:_d.x*70+h.vx,vy:_d.y*70+h.vy,vz:_d.z*70+h.vz,life:3,m};m.position.set(o.x,o.y,o.z);scene.add(m);ROCKETS.push(o);try{sNoise(.4,1200,.25,'lowpass')}catch(e){}}
const _d=new THREE.Vector3(),_q=new THREE.Vector3();
function updRockets(dt){for(let i=ROCKETS.length-1;i>=0;i--){const o=ROCKETS[i];o.life-=dt;let boom=o.life<=0;const steps=4;
  for(let s=0;s<steps&&!boom;s++){o.x+=o.vx*dt/steps;o.y+=o.vy*dt/steps;o.z+=o.vz*dt/steps;if(o.y<=S0()+.1||hBlocked(o.x,o.z,o.y))boom=true;else for(const e of enemies){if(e.dead||e.f!==0)continue;if(Math.hypot(e.x-o.x,e.z-o.z)<1.2&&o.y-S0()<2.6){boom=true;break}}}
  o.m.position.set(o.x,o.y,o.z);_q.set(o.vx,o.vy,o.vz).normalize();o.m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),_q);if(Math.random()<.8)emit(o.x,o.y,o.z,0xa0a0a0,1,.3,.18,.7,-1);
  if(boom){explode(o.x,Math.max(o.y,S0()+.3),o.z,4,MPM?260:1800+R.n*150);scene.remove(o.m);ROCKETS.splice(i,1)}}}
function updHelis(dt){const me=HR.heli;
  for(const h of HELIS){if(h.dead){h.y=Math.max(S0(),h.y-dt*12);place(h);if(Math.random()<dt*10)emit(h.x+rr(-1,1),h.y+1.6,h.z+rr(-1,1),Math.random()<.5?0xff7020:0x2a2a2a,1,.8,.35,1.4,-2.5);continue}
    const pilot=me===h&&HR.seat===0,occupied=h.seats.some(Boolean);h.cd-=dt;h.rT+=dt;if(h.rT>4&&h.rockets<8){h.rockets++;h.rT=3}
    h.rpm+=((occupied?1:0)-h.rpm)*dt*(occupied?1.1:.35);const lift=h.rpm>.85;
    let ax=0,az=0,yaw=0,climb=0;const f=[Math.cos(h.h),-Math.sin(h.h)];
    if(pilot){if(keys.KeyW){ax+=f[0];az+=f[1]}if(keys.KeyS){ax-=f[0]*.5;az-=f[1]*.5}if(keys.KeyA)yaw+=1;if(keys.KeyD)yaw-=1;if(keys.Space)climb+=1;if(keys.ShiftLeft||keys.ShiftRight)climb-=1;
      if(P.trigger){fireRocket(h);P.trigger=false}}
    const airborne=h.y>S0()+.15;
    if(lift){h.vx+=ax*14*dt;h.vz+=az*14*dt;h.vy+=(climb*9-h.vy)*Math.min(1,dt*2.2)}else h.vy-=9.8*dt*(airborne?1:0);
    if(!pilot&&airborne&&lift)h.vy+=(-2.5-h.vy)*dt;   // nobody flying: it settles down slowly
    const drag=Math.exp(-dt*(airborne?.55:4));h.vx*=drag;h.vz*=drag;const sp=Math.hypot(h.vx,h.vz);if(sp>34){h.vx*=34/sp;h.vz*=34/sp}
    if(airborne||climb>0)h.h+=yaw*1.5*dt;
    const nx=h.x+h.vx*dt,nz=h.z+h.vz*dt;let hit=false;for(const[a,b]of[[2.2,0],[-5.4,0],[0,1],[0,-1],[1,.8],[1,-.8]]){const px=nx+f[0]*a+Math.sin(h.h)*b,pz=nz+f[1]*a+Math.cos(h.h)*b;if(hBlocked(px,pz,h.y+.3)){hit=true;break}}
    if(hit){const v=Math.hypot(h.vx,h.vz);if(v>8){h.hp-=v*6;shake=Math.min(1,shake+.5);try{sNoise(.5,700,.4,'lowpass')}catch(e){}if(me===h)hurt(Math.min(40,v*1.5))}h.vx*=-.3;h.vz*=-.3}else{h.x=nx;h.z=nz}
    h.y+=h.vy*dt;const top=S0()+38;if(h.y>top){h.y=top;h.vy=Math.min(0,h.vy)}
    let gnd=S0();try{const g=groundAt(0,h.x,h.z,.8,h.y+.5);if(g>-1e8)gnd=g}catch(e){}
    if(h.y<gnd){if(h.vy<-9){h.hp-=(-h.vy-9)*25;shake=1;if(me===h)hurt(Math.min(60,(-h.vy-9)*5))}h.y=gnd;h.vy=0;h.vx*=.5;h.vz*=.5}
    if(!occupied&&h.y<=gnd+.01&&!h.cells.length)hPark(h);
    // tilt with motion
    const fv=h.vx*f[0]+h.vz*f[1],lv=h.vx*Math.sin(h.h)+h.vz*Math.cos(h.h);h.pitch+=((-fv*.012)-h.pitch)*Math.min(1,dt*3);h.roll+=((lv*.015+yaw*-.05*(airborne?1:0))-h.roll)*Math.min(1,dt*3);
    place(h);const u=h.m.userData;u.rotor.rotation.y+=h.rpm*28*dt;u.tr.rotation.z+=h.rpm*40*dt;u.blur.material.opacity=h.rpm*.28;u.beacon.visible=Math.sin(now*6)>0;
    if(h.rpm>.3&&h.y-gnd<4&&Math.random()<dt*20*h.rpm)emit(h.x+rr(-4,4),gnd+.1,h.z+rr(-4,4),0xb0a890,1,2.5,.25,.8,-.5);   // rotor wash kicks up dust
    if(h.hp<h.maxHp*.3&&Math.random()<dt*10)emit(h.x,h.y+2.2,h.z,0x2a2a2a,1,.5,.3,1.2,-2);
    if(h.hp<=0){h.dead=true;explode(h.x,h.y+1,h.z,5,1500);if(me===h){exitHeli();hurt(60)}for(let i=0;i<4;i++)h.seats[i]=null}}
  rotorSound(!!me,me?me.rpm:0)}
// you inside: seat camera
const _updatePlayer=updatePlayer;
updatePlayer=function(dt){const h=HR.heli;if(!h||P.mpDead)return _updatePlayer.apply(this,arguments);if(h.dead){exitHeli();return _updatePlayer.apply(this,arguments)}
  const dh=h.h-HR.lastH;HR.lastH=h.h;P.yaw+=dh;const[sx,sy,sz]=hSeat(h,HR.seat);P.x=sx;P.z=sz;P.eyeH=.75;P.y=sy;P.vx=P.vz=P.vy=0;P.onGround=true;P.crouched=false;P.slideT=0;P.crouchLock=P.holdCrouch=false;
  if(now-P.lastHit>3.5&&P.hp<P.maxHp)P.hp=Math.min(P.maxHp,P.hp+45*dt);
  camUpdate(dt);if(HR.seat===0){P.trigger=P.trigger}   // rockets read P.trigger in updHelis
};
const _uvm=typeof updateViewModel==='function'?updateViewModel:null;
if(_uvm)updateViewModel=function(dt){const r=_uvm.apply(this,arguments);try{if(HR.heli&&HR.seat===0&&typeof gunScene!=='undefined')gunScene.visible=false}catch(e){}return r};
// your bullets can't stop the rockets from being fired: suppress the pilot's gun
const _fire=fire;fire=function(){if(HR.heli&&HR.seat===0)return;return _fire.apply(this,arguments)};
// explosions damage helicopters
const _explode=explode;explode=function(x,y,z,r,dmg){const o=_explode.apply(this,arguments);try{for(const h of HELIS){if(h.dead)continue;const d=Math.hypot(h.x-x,h.y+1.4-y,h.z-z);if(d<r+2.5&&!(HR.heli===h&&ROCKETS.length&&d>r))h.hp-=(dmg||300)*.15*(1-d/(r+2.5))}}catch(e){}return o};

// =================================================================== PINGS
const PING={on:false};X5.PING=PING;
const pingBeam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,40,10,1,true),new THREE.MeshBasicMaterial({color:0xffd34a,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide}));pingBeam.visible=false;scene.add(pingBeam);
const pingTag=document.createElement('div');pingTag.style.cssText='position:fixed;color:#ffd34a;font:700 14px system-ui,sans-serif;text-shadow:0 2px 3px #000;pointer-events:none;z-index:26;display:none;transform:translate(-50%,-100%)';document.body.appendChild(pingTag);
function ping(){if(state!=='play'||P.mpDead)return;camera.getWorldDirection(_d);const o=camera.position.clone();let t=0;for(;t<160;t+=.5){const x=o.x+_d.x*t,y=o.y+_d.y*t,z=o.z+_d.z*t;if(y<=surf(P.floor)||pointSolid(P.floor,x,y,z))break}
  t=Math.min(t,160);PING.x=o.x+_d.x*t;PING.z=o.z+_d.z*t;PING.y=Math.max(surf(P.floor),o.y+_d.y*t);PING.f=P.floor;PING.t=25;PING.on=true;pingBeam.position.set(PING.x,PING.y+20,PING.z);pingBeam.visible=true;
  try{sTone(1320,.08,'sine',.08);later(.09,()=>sTone(1760,.1,'sine',.07))}catch(e){}}
addEventListener('mousedown',e=>{if(e.button===1){e.preventDefault();ping()}});
addEventListener('keydown',e=>{if(e.code==='KeyP'&&!e.repeat&&state==='play')ping()});
const _pv=new THREE.Vector3();
function updPing(dt){if(!PING.on)return;PING.t-=dt;if(PING.t<=0||PING.f!==P.floor){PING.on=false;pingBeam.visible=false;pingTag.style.display='none';return}
  pingBeam.material.opacity=.25+Math.sin(now*5)*.1;_pv.set(PING.x,PING.y+2.2,PING.z).project(camera);
  if(_pv.z>1){pingTag.style.display='none'}else{pingTag.style.display='block';pingTag.style.left=((_pv.x+1)/2*innerWidth)+'px';pingTag.style.top=((1-_pv.y)/2*innerHeight)+'px';pingTag.textContent='▼ '+Math.round(Math.hypot(PING.x-P.x,PING.z-P.z))+' m'}}

// =================================================================== COMPASS
const comp=document.createElement('div');comp.style.cssText='position:fixed;left:50%;top:48px;transform:translateX(-50%);width:420px;height:24px;overflow:hidden;pointer-events:none;z-index:26;display:none;'+
  '-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)';
const strip=document.createElement('div');strip.style.cssText='position:absolute;top:0;height:24px;white-space:nowrap;font:700 13px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000';comp.appendChild(strip);
const mark=document.createElement('div');mark.style.cssText='position:absolute;left:50%;top:0;width:2px;height:24px;background:#ffd34a;transform:translateX(-50%)';comp.appendChild(mark);
const pingM=document.createElement('div');pingM.style.cssText='position:absolute;top:2px;color:#ffd34a;font:700 12px system-ui;transform:translateX(-50%);display:none';pingM.textContent='▼';comp.appendChild(pingM);
const zoneM=document.createElement('div');zoneM.style.cssText='position:absolute;top:2px;color:#d070ff;font:700 12px system-ui;transform:translateX(-50%);display:none';zoneM.textContent='◆';comp.appendChild(zoneM);
document.body.appendChild(comp);const PX=3;   // pixels per degree
{let h='';for(let d=-360;d<=720;d+=15){const n=((d%360)+360)%360;const lab={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'}[n];h+=`<span style="position:absolute;left:${(d+360)*PX}px;transform:translateX(-50%);${lab?'color:#fff':'color:#aaa;font-size:10px'}">${lab||n}</span>`}strip.innerHTML=h}
// world north is -z; your heading in degrees
const heading=()=>{let a=(-P.yaw)*180/Math.PI;a=((a%360)+360)%360;return a};
const bearing=(x,z)=>{let a=Math.atan2(x-P.x,-(z-P.z))*180/Math.PI;return((a%360)+360)%360};
function placeMark(el,b){let d=b-heading();while(d>180)d-=360;while(d<-180)d+=360;if(Math.abs(d)>70){el.style.display='none';return}el.style.display='block';el.style.left=(210+d*PX)+'px'}
function updCompass(){if(!OPEN||state!=='play'){comp.style.display='none';return}comp.style.display='block';const hd=heading();strip.style.left=(210-(hd+360)*PX)+'px';
  if(PING.on)placeMark(pingM,bearing(PING.x,PING.z));else pingM.style.display='none';const B=PLUS2.BRS;if(B&&B.on){placeMark(zoneM,bearing(B.shrinking?B.tcx:B.cx,B.shrinking?B.tcz:B.cz))}else zoneM.style.display='none'}

// =================================================================== MINIMAP: storm, ping, vehicles
const _dm=drawMinimap;
drawMinimap=function(){_dm.apply(this,arguments);try{const g=mg;const B=PLUS2.BRS;
  if(B&&B.on){g.save();g.lineWidth=2;g.strokeStyle='rgba(200,90,255,.95)';g.beginPath();g.arc(B.cx*MS,B.cz*MS,Math.max(1,B.r*MS),0,6.283);g.stroke();
    g.strokeStyle='rgba(255,255,255,.8)';g.setLineDash([5,4]);g.beginPath();g.arc(B.tcx*MS,B.tcz*MS,Math.max(1,B.r1*MS),0,6.283);g.stroke();g.restore();
    // shade the storm side
    g.save();g.fillStyle='rgba(120,40,200,.22)';g.beginPath();g.rect(0,0,W*MS,D*MS);g.arc(B.cx*MS,B.cz*MS,Math.max(1,B.r*MS),0,6.283,true);g.fill('evenodd');g.restore()}
  for(const c of PLUS2.CARS){if(c.dead)continue;g.fillStyle=c.kind==='bike'?'#ffd34a':'#e8e8e8';g.fillRect(c.x*MS-2.5,c.z*MS-2.5,5,5)}
  for(const h of HELIS){if(h.dead)continue;g.fillStyle='#7af0ff';g.beginPath();g.arc(h.x*MS,h.z*MS,4.5,0,6.283);g.fill()}
  if(PING.on&&PING.f===P.floor){g.fillStyle='#ffd34a';g.beginPath();g.moveTo(PING.x*MS,PING.z*MS+5);g.lineTo(PING.x*MS-4,PING.z*MS-3);g.lineTo(PING.x*MS+4,PING.z*MS-3);g.closePath();g.fill()}}catch(e){}};

// =================================================================== hint + frame hook
const hint=document.createElement('div');hint.style.cssText='position:fixed;left:50%;bottom:26%;transform:translateX(-50%);color:#7af0ff;font:600 15px system-ui,sans-serif;text-shadow:0 2px 4px #000;pointer-events:none;z-index:30;display:none';document.body.appendChild(hint);
const hud=document.createElement('div');hud.style.cssText='position:fixed;right:28px;bottom:150px;color:#fff;font:700 28px system-ui,sans-serif;text-shadow:0 2px 6px #000;pointer-events:none;z-index:30;display:none;text-align:right';document.body.appendChild(hud);
const _update=update;
update=function(dt){_update(dt);if(state!=='play'){comp.style.display='none';return}
  try{updHelis(dt);updRockets(dt)}catch(e){console.warn('heli',e)}try{updPing(dt)}catch(e){}try{updCompass()}catch(e){}
  const h=HR.heli;if(h){hint.style.display='none';hud.style.display='block';hud.innerHTML=`${Math.round(h.y-S0())}<span style="font-size:13px"> m</span> &nbsp;${Math.round(Math.hypot(h.vx,h.vz)*3.6)}<span style="font-size:13px"> km/h</span><br><span style="font-size:13px;opacity:.85">HELI ${Math.max(0,Math.round(h.hp/h.maxHp*100))}% &middot; seat ${HR.seat+1}/4${HR.seat===0?' &middot; rockets '+h.rockets:''}</span>`}
  else{hud.style.display='none';const n=!P.mpDead&&!(PLUS2.RIDE&&PLUS2.RIDE.car)?nearHeli():null;if(n){hint.style.display='block';hint.textContent=`Press F to ${n.seats[0]==null?'fly':'board'} the helicopter (${n.seats.filter(s=>s==null).length} seats free)`}else hint.style.display='none'}};
try{if(OPEN&&MAP!=='colosseum'){const n=PLUS2.BRM()?2:1;for(let i=0;i<n;i++)spawnHeli()}}catch(e){console.warn('heli spawn',e)}
X5.hBlocked=hBlocked;
console.log('GRAVE SUITE+ part 5 loaded',{helis:HELIS.length});
})();

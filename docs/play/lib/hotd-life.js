// ============================================================================
// GRAVE SUITE+ : feel and atmosphere
//   DAMAGE      blood spatters on the screen when you're hit, a red edge that grows as
//               you get weaker, colour drains and your heart pounds at low health
//   WILDLIFE    flocks of crows circle over the outdoor maps and caw now and then
//   AMBIENCE    distant sirens and car horns over Downtown, wind on the open maps,
//               an old building creaking in the hotel
//   ANNOUNCER   a deep voice calls out the rounds, the Broodmother, power-ups and
//               Battle Royale moments (F8 turns it on/off)
//   PHOTO MODE  F9: freeze the game, fly the camera (WASD, mouse, Q/E up/down, scroll
//               to zoom), 1-6 for filters, P saves a picture, F9 or Esc to go back
// ============================================================================
(function(){
if(/noplus/.test(location.search)||typeof THREE==='undefined')return;
const XL=window.PLUSL={};
const rr=(a,b)=>a+Math.random()*(b-a);
const out=()=>typeof master!=='undefined'&&master?master:(AC?AC.destination:null);
const canvas=renderer.domElement;

// =================================================================== DAMAGE
const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:23';document.body.appendChild(ov);
const edge=document.createElement('div');edge.style.cssText='position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,rgba(120,0,0,0) 45%,rgba(120,0,0,.85) 100%)';ov.appendChild(edge);
// a few blood spatter images made once
const SPLATS=[];for(let k=0;k<5;k++){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  const blob=(x,y,r,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(110,0,0,${a})`);gr.addColorStop(.7,`rgba(90,0,0,${a*.85})`);gr.addColorStop(1,'rgba(60,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,6.3);g.fill()};
  blob(128,128,rr(40,70),.9);for(let i=0;i<26;i++){const a=Math.random()*6.3,d=rr(30,120);blob(128+Math.cos(a)*d,128+Math.sin(a)*d,rr(3,14),.85)}
  for(let i=0;i<8;i++){g.strokeStyle='rgba(100,0,0,.8)';g.lineWidth=rr(2,5);g.beginPath();const x=rr(80,180),y=rr(100,160);g.moveTo(x,y);g.lineTo(x+rr(-6,6),y+rr(30,90));g.stroke()}
  SPLATS.push(c.toDataURL())}
const live=[];
function splat(n){for(let i=0;i<n;i++){const d=document.createElement('div');const s=rr(160,340);
  d.style.cssText=`position:absolute;width:${s}px;height:${s}px;left:${rr(-5,85)}%;top:${rr(-5,80)}%;background:url(${SPLATS[(Math.random()*SPLATS.length)|0]}) center/contain no-repeat;opacity:.85;transform:rotate(${rr(0,360)}deg);transition:opacity 1.6s ease-in,transform 3s linear`;
  ov.appendChild(d);live.push(d);requestAnimationFrame(()=>{d.style.transform+=` translateY(${rr(10,40)}px)`});setTimeout(()=>{d.style.opacity='0'},700);setTimeout(()=>{d.remove()},2500)}}
let lastHp=null,beatT=0;
function heartbeat(){try{if(!AC||!out())return;for(const[t,f]of[[0,58],[.16,52]]){const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,AC.currentTime+t);g.gain.linearRampToValueAtTime(.35,AC.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+t+.2);o.connect(g);g.connect(out());o.start(AC.currentTime+t);o.stop(AC.currentTime+t+.25)}}catch(e){}}
function updDamage(dt){if(state!=='play'||P.mpDead){edge.style.opacity='0';canvas.style.filter='';lastHp=null;return}
  const hp=P.hp,mx=P.maxHp||100;if(lastHp!=null&&hp<lastHp-1){const dmg=lastHp-hp;splat(dmg>25?3:dmg>10?2:1)}lastHp=hp;
  const k=Math.max(0,1-hp/mx);edge.style.opacity=String(Math.min(.9,k*k*1.3));
  const low=hp<mx*.35;canvas.style.filter=low?`saturate(${(.35+hp/mx).toFixed(2)})`:'';
  if(low){beatT-=dt;if(beatT<=0){beatT=hp<mx*.18?.62:.9;heartbeat()}}}

// =================================================================== WILDLIFE: crows
const FLOCKS=[];
function makeBird(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x121214,side:THREE.DoubleSide});
  const body=new THREE.Mesh(new THREE.ConeGeometry(.09,.45,5),m);body.rotation.x=Math.PI/2;g.add(body);
  const wing=s=>{const p=new THREE.Group();const w=new THREE.Mesh(new THREE.PlaneGeometry(.55,.2),m);w.position.x=s*.28;w.rotation.x=-Math.PI/2;p.add(w);g.add(p);return p};
  g.userData={l:wing(-1),r:wing(1),ph:Math.random()*6};return g}
function birdsInit(){if(!OPEN)return;const night=scene.fog&&(scene.fog.color.r*.3+scene.fog.color.g*.59+scene.fog.color.b*.11)<.25;
  const nf=night?1:2;for(let f=0;f<nf;f++){const fl={cx:rr(10,W-10),cz:rr(10,D-10),r:rr(18,34),y:surf(0)+rr(24,40),sp:rr(.12,.2)*(Math.random()<.5?-1:1),a:rr(0,6),birds:[],cawT:rr(4,12)};
    for(let i=0;i<9;i++){const b=makeBird();b.userData.off=[rr(-4,4),rr(-1.5,1.5),rr(-4,4),rr(-.3,.3)];scene.add(b);fl.birds.push(b)}FLOCKS.push(fl)}}
const _v=new THREE.Vector3();
function updBirds(dt){for(const fl of FLOCKS){fl.a+=fl.sp*dt;fl.cx+=Math.sin(now*.05+fl.r)*dt*.6;
    for(const b of fl.birds){const u=b.userData,a=fl.a+u.off[3];const x=fl.cx+Math.cos(a)*(fl.r+u.off[0]),z=fl.cz+Math.sin(a)*(fl.r+u.off[2]),y=fl.y+u.off[1]+Math.sin(now*.8+u.ph)*1.2;
      b.position.set(x,y,z);_v.set(-Math.sin(a)*fl.sp,0,Math.cos(a)*fl.sp);b.rotation.set(0,Math.atan2(_v.x,_v.z),Math.sin(now+u.ph)*.2);
      const flap=Math.sin(now*9+u.ph)*(Math.sin(now*.6+u.ph)>-.3?.7:.08);u.l.rotation.z=flap;u.r.rotation.z=-flap}
    fl.cawT-=dt;if(fl.cawT<=0){fl.cawT=rr(6,16);const d=Math.hypot(fl.cx-P.x,fl.cz-P.z);if(d<60)caw(d)}}}
function caw(d){try{if(!AC||!out())return;const sr=AC.sampleRate;for(let n=0;n<2+(Math.random()*2|0);n++){const len=Math.floor(sr*.22),b=AC.createBuffer(1,len,sr),o=b.getChannelData(0);let ph=0;
    for(let i=0;i<len;i++){const t=i/sr,f=520-t*500+Math.sin(t*90)*40;ph+=f/sr;o[i]=(Math.sign(Math.sin(ph*6.283))*.5+(Math.random()-.5)*.6)*Math.min(1,t*40)*Math.exp(-t*7)}
    const s=AC.createBufferSource();s.buffer=b;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1300;bp.Q.value=1.2;const g=AC.createGain();g.gain.value=.09/(1+d*.04);s.connect(bp);bp.connect(g);g.connect(out());s.start(AC.currentTime+n*.32)}}catch(e){}}

// =================================================================== AMBIENCE
let ambT=rr(15,30);
function siren(){try{const o=AC.createOscillator(),lfo=AC.createOscillator(),lg=AC.createGain(),f=AC.createBiquadFilter(),g=AC.createGain();o.type='sawtooth';o.frequency.value=900;lfo.frequency.value=.35;lg.gain.value=320;lfo.connect(lg);lg.connect(o.frequency);
  f.type='lowpass';f.frequency.value=1400;g.gain.setValueAtTime(0,AC.currentTime);g.gain.linearRampToValueAtTime(.018,AC.currentTime+2.5);g.gain.linearRampToValueAtTime(0,AC.currentTime+9);o.connect(f);f.connect(g);g.connect(out());o.start();lfo.start();o.stop(AC.currentTime+9.2);lfo.stop(AC.currentTime+9.2)}catch(e){}}
function horn(){try{for(let i=0;i<(Math.random()<.5?1:2);i++){const o=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o.type=o2.type='square';o.frequency.value=410;o2.frequency.value=330;f.type='lowpass';f.frequency.value=900;
  const t=AC.currentTime+i*.45;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.012,t+.02);g.gain.setValueAtTime(.012,t+.3);g.gain.linearRampToValueAtTime(0,t+.36);o.connect(f);o2.connect(f);f.connect(g);g.connect(out());o.start(t);o2.start(t);o.stop(t+.4);o2.stop(t+.4)}}catch(e){}}
function creak(){try{const sr=AC.sampleRate,len=Math.floor(sr*1.2),b=AC.createBuffer(1,len,sr),o=b.getChannelData(0);let ph=0;for(let i=0;i<len;i++){const t=i/sr,f=90+Math.sin(t*3)*30;ph+=f/sr;o[i]=Math.sin(ph*6.283)*(Math.random()<.3?1:.4)*Math.sin(Math.PI*t/1.2)*.5}
  const s=AC.createBufferSource();s.buffer=b;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=400;const g=AC.createGain();g.gain.value=.05;s.connect(bp);bp.connect(g);g.connect(out());s.start()}catch(e){}}
let wind=null;
function windStart(){if(wind||!AC||!OPEN||!out())return;try{const n=AC.sampleRate*3,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l+=((Math.random()*2-1)-l)*.02;d[i]=l*3}
  const s=AC.createBufferSource();s.buffer=b;s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=.6;const g=AC.createGain();g.gain.value=.03;s.connect(f);f.connect(g);g.connect(out());s.start();wind={f,g}}catch(e){}}
function updAmb(dt){if(!AC||!out())return;windStart();if(wind){wind.f.frequency.setTargetAtTime(300+Math.sin(now*.13)*160+Math.sin(now*.37)*60,AC.currentTime,.5);wind.g.gain.setTargetAtTime(.02+Math.max(0,Math.sin(now*.09))*.03,AC.currentTime,.8)}
  ambT-=dt;if(ambT>0)return;ambT=rr(25,60);if(MAP==='downtown'){Math.random()<.55?siren():horn()}else if(MAP==='hotel')creak();else if(OPEN&&Math.random()<.3)horn()}

// =================================================================== ANNOUNCER
const ANN={on:(()=>{try{return localStorage.getItem('hotd_ann')!=='0'}catch(e){return true}})(),voice:null,last:0};XL.ANN=ANN;
function pickVoice(){if(!('speechSynthesis'in window))return null;const vs=speechSynthesis.getVoices();return vs.find(v=>/en/i.test(v.lang)&&/david|guy|male|daniel|george|mark/i.test(v.name))||vs.find(v=>/en/i.test(v.lang))||vs[0]||null}
function say(text,prio){if(!ANN.on||!('speechSynthesis'in window))return;if(!prio&&performance.now()-ANN.last<2500)return;ANN.last=performance.now();
  try{if(prio)speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);ANN.voice=ANN.voice||pickVoice();if(ANN.voice)u.voice=ANN.voice;u.pitch=.45;u.rate=.88;u.volume=Math.min(1,(settings.sfx==null?1:settings.sfx)*.9);speechSynthesis.speak(u)}catch(e){}}
XL.say=say;
addEventListener('keydown',e=>{if(e.code==='F8'){e.preventDefault();ANN.on=!ANN.on;try{localStorage.setItem('hotd_ann',ANN.on?'1':'0')}catch(_){}toast('Announcer '+(ANN.on?'on':'off'))}});
try{const _sr=startRound;startRound=function(){const r=_sr.apply(this,arguments);try{say(R.special?`Round ${R.n}. Something is in the vents.`:`Round ${R.n}`,true)}catch(e){}return r}}catch(e){}
try{const _sb=spawnBoss;spawnBoss=function(){const r=_sb.apply(this,arguments);say('The Broodmother awakens',true);return r}}catch(e){}
try{const _bd=onBossDeath;onBossDeath=function(){const r=_bd.apply(this,arguments);say('The Broodmother is dead',true);return r}}catch(e){}
const PU_SAY={insta:'Insta kill',double:'Double points',nuke:'Kaboom',ammo:'Max ammo',carpenter:'Carpenter',fire:'Fire sale'};
try{const _dp=dropPowerup;dropPowerup=function(x,z,kind,id,fl){const r=_dp.apply(this,arguments);return r}}catch(e){}
// power-up pick-ups show a message; read it out
try{const _sm=showMsg;showMsg=function(a,b,c){const r=_sm.apply(this,arguments);try{const t=String(a||'');if(/^(INSTA|DOUBLE|MAX AMMO|NUKE|KABOOM|CARPENTER|FIRE SALE|DEATH MACHINE)/i.test(t))say(t.toLowerCase());
    else if(/WINNER|VICTORY/.test(t))say('Victory',true);else if(/THE STORM IS CLOSING/.test(t))say('The storm is closing in');else if(/SUPPLY DROP/.test(t))say('Supply drop inbound')}catch(e){}return r}}catch(e){}
let lastAlive=null;
function updAnn(){const B=window.PLUS2&&PLUS2.BRS;if(!B||!B.on||B.over)return;const n=MP.bots.filter(b=>!b.dead&&!b._out).length+(P.mpDead?0:1);if(lastAlive!=null&&n!==lastAlive&&(n===10||n===5||n===3||n===2))say(n===2?'Final two':`${n} players left`);lastAlive=n}
if('speechSynthesis'in window)speechSynthesis.onvoiceschanged=()=>{ANN.voice=pickVoice()};

// =================================================================== PHOTO MODE
const PH={on:false,yaw:0,pitch:0,fov:0,k:{}};XL.PHOTO=PH;
const FILTERS=['','grayscale(1) contrast(1.15)','sepia(.8) contrast(1.05)','saturate(1.4) contrast(1.1) brightness(1.05)','hue-rotate(185deg) saturate(.6) brightness(1.05)','contrast(1.35) saturate(.75)'];
const phUI=document.createElement('div');phUI.style.cssText='position:fixed;left:50%;bottom:14px;transform:translateX(-50%);color:#fff;font:600 13px system-ui,sans-serif;text-shadow:0 2px 4px #000;z-index:40;display:none;text-align:center;pointer-events:none';
phUI.innerHTML='PHOTO MODE &middot; WASD fly &middot; Q/E down/up &middot; mouse look &middot; scroll zoom &middot; 1-6 filters &middot; P save picture &middot; F9 or Esc to go back';document.body.appendChild(phUI);
let saveState=null,hidden=[];
function photoOn(){if(PH.on||state!=='play')return;PH.on=true;saveState=state;state='photo';const e=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');PH.yaw=e.y;PH.pitch=e.x;PH.fov=camera.fov;PH.pos=camera.position.clone();
  hidden=[...document.querySelectorAll('#hud,#minimap')].filter(el=>el.style.display!=='none');for(const el of document.body.children)if(el!==phUI&&el!==canvas&&getComputedStyle(el).position==='fixed'&&!el.contains(canvas)){if(el.style.display!=='none'){hidden.push(el)}}
  hidden=[...new Set(hidden)];for(const el of hidden){el.dataset.phDisp=el.style.display;el.style.display='none'}phUI.style.display='block';canvas.style.filter='';try{speechSynthesis.pause()}catch(e){}}
function photoOff(){if(!PH.on)return;PH.on=false;state=saveState||'play';for(const el of hidden){el.style.display=el.dataset.phDisp||''}hidden=[];phUI.style.display='none';canvas.style.filter='';camera.fov=PH.fov;camera.updateProjectionMatrix();try{speechSynthesis.resume()}catch(e){}}
function shot(){try{if(composer)composer.render(0);else renderer.render(scene,camera);canvas.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='grave-suite-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'image/png');toast('Picture saved to your Downloads')}catch(e){toast('Could not save the picture')}}
addEventListener('keydown',e=>{if(e.code==='F9'){e.preventDefault();PH.on?photoOff():photoOn();return}if(!PH.on)return;PH.k[e.code]=true;
  if(e.code==='Escape'){photoOff();e.stopImmediatePropagation();return}const n='123456'.indexOf(e.key);if(n>=0)canvas.style.filter=FILTERS[n];if(e.code==='KeyP')shot()},true);
addEventListener('keyup',e=>{PH.k[e.code]=false});
addEventListener('mousemove',e=>{if(!PH.on)return;PH.yaw-=e.movementX*.0022;PH.pitch=Math.max(-1.5,Math.min(1.5,PH.pitch-e.movementY*.0022))});
addEventListener('wheel',e=>{if(!PH.on)return;camera.fov=Math.max(15,Math.min(100,camera.fov+Math.sign(e.deltaY)*4));camera.updateProjectionMatrix()},{passive:true});
let lastT=performance.now();
function photoLoop(){requestAnimationFrame(photoLoop);const t=performance.now(),dt=Math.min(.05,(t-lastT)/1000);lastT=t;if(!PH.on)return;
  const sp=(PH.k.ShiftLeft?14:5)*dt,f=new THREE.Vector3(-Math.sin(PH.yaw)*Math.cos(PH.pitch),Math.sin(PH.pitch),-Math.cos(PH.yaw)*Math.cos(PH.pitch)),r=new THREE.Vector3(Math.cos(PH.yaw),0,-Math.sin(PH.yaw));
  if(PH.k.KeyW)PH.pos.addScaledVector(f,sp);if(PH.k.KeyS)PH.pos.addScaledVector(f,-sp);if(PH.k.KeyD)PH.pos.addScaledVector(r,sp);if(PH.k.KeyA)PH.pos.addScaledVector(r,-sp);if(PH.k.KeyE)PH.pos.y+=sp;if(PH.k.KeyQ)PH.pos.y-=sp;
  camera.position.copy(PH.pos);camera.rotation.set(PH.pitch,PH.yaw,0,'YXZ');try{if(typeof gunScene!=='undefined')gunScene.visible=false}catch(e){}}
requestAnimationFrame(photoLoop);
try{const _uvm=updateViewModel;updateViewModel=function(dt){const r=_uvm.apply(this,arguments);if(PH.on&&typeof gunScene!=='undefined')gunScene.visible=false;return r}}catch(e){}

// =================================================================== hooks
const _update=update;
update=function(dt){_update(dt);if(state!=='play')return;try{updDamage(dt)}catch(e){}try{updBirds(dt)}catch(e){}try{updAmb(dt)}catch(e){}try{updAnn()}catch(e){}};
// the damage overlay also clears when you leave a match
setInterval(()=>{if(state!=='play'&&!PH.on){edge.style.opacity='0';if(canvas.style.filter&&!PH.on)canvas.style.filter=''}},500);
try{birdsInit()}catch(e){console.warn('birds',e)}
console.log('feel & atmosphere on');
})();

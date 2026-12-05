// ============================================================================
// GRAVE SUITE+ : explosions that hit hard
//   SHELL SHOCK   a blast close to you leaves your ears ringing, muffles every sound and
//                 blurs your eyes for a few seconds (the closer, the worse)
//   BODY FLING    zombies and soldiers killed by an explosion are thrown through the air,
//                 tumbling, and land where they fall
//   DEBRIS RAIN   big blasts kick up a column of dirt and smoke that rains back down
//   KILL STREAKS  the announcer calls out streaks in Zombies (25, 50, 100... kills without
//                 being hit) and multi-kills from explosives
// ============================================================================
(function(){
if(/noplus/.test(location.search)||typeof THREE==='undefined')return;
const XI=window.PLUSI={};
const rr=(a,b)=>a+Math.random()*(b-a);

// ---------------------------------------------------------------- shell shock
let lp=null;const SH={k:0};XI.SH=SH;
function lowpass(){if(lp||!AC||typeof master==='undefined'||!master)return lp;try{lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=22000;lp.Q.value=.5;master.disconnect();master.connect(lp);lp.connect(AC.destination)}catch(e){lp=null}return lp}
function ringing(k){try{const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=rr(3000,3600);g.gain.setValueAtTime(.0001,AC.currentTime);g.gain.exponentialRampToValueAtTime(.05*k+.005,AC.currentTime+.08);
  g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+1.5+k*3);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+2+k*3)}catch(e){}}
function shellShock(k){if(!AC)return;k=Math.min(1,k);if(k<.12)return;SH.k=Math.max(SH.k,k);SH.t=0;SH.dur=1.5+k*3.5;const f=lowpass();
  if(f){const t=AC.currentTime;f.frequency.cancelScheduledValues(t);f.frequency.setValueAtTime(Math.max(250,1800*(1-k)),t);f.frequency.exponentialRampToValueAtTime(22000,t+SH.dur)}ringing(k)}
const canvas=renderer.domElement;
function updShock(dt){if(SH.k<=0)return;SH.t+=dt;const left=Math.max(0,1-SH.t/SH.dur);if(left<=0){SH.k=0;canvas.style.filter=canvas.style.filter.replace(/blur\([^)]*\)\s*/g,'');return}
  const b=(SH.k*left*4).toFixed(2);const f=canvas.style.filter.replace(/blur\([^)]*\)\s*/g,'');canvas.style.filter=`blur(${b}px) ${f}`.trim()}

// ---------------------------------------------------------------- body fling
const FLY=[];
function fling(e,x,y,z,r){if(!e.mesh||e.type==='boss'||e._fl)return;const dx=e.x-x,dz=e.z-z,d=Math.hypot(dx,dz)||.1,k=Math.max(.25,1-d/(r*1.6));
  const sp=rr(5,10)*k+2;e._fl={vx:dx/d*sp,vz:dz/d*sp,vy:rr(4,8)*k+2,spin:rr(-9,9),h:.0,base:e.mesh.position.y};FLY.push(e)}
function updFly(dt){for(let i=FLY.length-1;i>=0;i--){const e=FLY[i],f=e._fl,m=e.mesh;if(!m){FLY.splice(i,1);continue}
  f.vy-=18*dt;f.h+=f.vy*dt;const nx=m.position.x+f.vx*dt,nz=m.position.z+f.vz*dt;
  if(!pointSolid(e.f||0,nx,surf(e.f||0)+.8+Math.max(0,f.h),m.position.z))m.position.x=nx;else f.vx*=-.3;
  if(!pointSolid(e.f||0,m.position.x,surf(e.f||0)+.8+Math.max(0,f.h),nz))m.position.z=nz;else f.vz*=-.3;
  e.x=m.position.x;e.z=m.position.z;m.rotation.z+=f.spin*dt;
  // keep the corpse from sinking away while it is still in the air
  if(e.deadT!=null)e.deadT=Math.min(e.deadT,e.type==='bot'?.9:.6);
  if(f.h<=0&&f.vy<0){if(f.vy<-6){f.vy*=-.25;f.vx*=.5;f.vz*=.5;f.spin*=.4;f.h=0;emit(m.position.x,surf(e.f||0)+.2,m.position.z,0x8a7a60,5,2,.12,.6)}else{f.h=0;FLY.splice(i,1);continue}}
  m.position.y=f.base+Math.max(0,f.h)}}

// ---------------------------------------------------------------- debris column
function column(x,y,z,r){const n=Math.round(10+r*5);for(let i=0;i<n;i++){emit(x+rr(-.6,.6),y+rr(0,.6),z+rr(-.6,.6),Math.random()<.5?0x5a4a38:0x3a3632,1,r*1.2,rr(.1,.25),rr(1.2,2.2),9)}
  emit(x,y+1,z,0x2a2a2a,8,r*.6,.4,2.5,-1.2)}

// ---------------------------------------------------------------- explode hook
let multi={t:0,n:0};
const _explode=explode;
explode=function(x,y,z,r,dmg){const before=enemies.filter(e=>!e.dead);const o=_explode.apply(this,arguments);
  try{let killed=0;for(const e of before)if(e.dead){fling(e,x,y,z,r);killed++}
    if(killed>=3&&window.PLUSL){const now2=performance.now();if(now2-multi.t>800){multi.t=now2;PLUSL.say(killed>=6?'Massacre!':killed>=4?'Multi kill':'Triple kill')}}
    if(r>=2.5)column(x,y,z,r);
    if(!P.mpDead&&state==='play'){const d=Math.hypot(P.x-x,(P.y+1)-y,P.z-z);if(d<r*2.4)shellShock(1-d/(r*2.4))}}catch(e){}return o};

// ---------------------------------------------------------------- kill streaks (Zombies)
const ST={n:0};
const _ke=killEnemy;killEnemy=function(e){const was=e&&!e.dead;const r=_ke.apply(this,arguments);try{if(!MPM&&was&&e.dead&&e.type!=='net'){ST.n++;
  const lines={25:'Killing spree',50:'Rampage',100:'Unstoppable',200:'Godlike',350:'Legendary'};if(lines[ST.n]&&window.PLUSL){PLUSL.say(lines[ST.n],true);showMsg(lines[ST.n].toUpperCase(),ST.n+' kills without getting hit',2)}}}catch(_){}return r};
const _hurt=hurt;hurt=function(a){const hp=P.hp;const r=_hurt.apply(this,arguments);if(P.hp<hp)ST.n=0;return r};

const _update=update;update=function(dt){_update(dt);try{updFly(dt);updShock(dt)}catch(e){}};
console.log('impact effects on');
})();

// ============================================================================
// GRAVE SUITE+  :  realism add-on for the original browser game (no engine)
// Loaded after the main game script; it shares the game's globals.
//   1. Bullet holes and scorch marks on walls, floors and furniture
//   2. Breakable window glass (shoot it or blow it up) with flying shards
//   3. Loose physics objects (bottles, cans, mugs, books, boxes, buckets, cones)
//      that fall, bounce, roll, get shot, blown up, kicked by you and zombies
//   4. Blood pools and splatter where zombies are hit and die
//   5. Every enterable building gets extra furniture (wardrobes, lamps, plants,
//      armchairs, TV stands, filing cabinets, side tables, wall clocks, shelves)
//   6. Debris: concrete chips, wood splinters, sparks off metal
// Turn it off with ?noplus in the address.
// ============================================================================
(function(){
if(/noplus/.test(location.search))return;
if(typeof THREE==='undefined'||typeof scene==='undefined'||typeof grid==='undefined')return;
const PLUS=window.PLUS={on:true};
const rr=(a,b)=>a+Math.random()*(b-a);
const tmpO=new THREE.Object3D(),tmpV=new THREE.Vector3(),tmpN=new THREE.Vector3(),tmpQ=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),tmpC=new THREE.Color();
const visF=f=>f===P.floor||f===P.floor+1;
const HI=typeof REALISM!=='undefined'&&REALISM;

// ---------------------------------------------------------------- textures
function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;if(THREE.sRGBEncoding&&renderer.outputEncoding===THREE.sRGBEncoding)t.encoding=THREE.sRGBEncoding;return t}
const holeTex=tex(64,64,(g)=>{
  const gr=g.createRadialGradient(32,32,0,32,32,30);gr.addColorStop(0,'rgba(4,3,3,1)');gr.addColorStop(.3,'rgba(10,8,7,1)');gr.addColorStop(.42,'rgba(35,30,26,.95)');gr.addColorStop(.7,'rgba(60,54,48,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);g.strokeStyle='rgba(20,16,14,.55)';g.lineWidth=1;
  for(let i=0;i<7;i++){const a=Math.random()*6.28,l=rr(9,22);g.beginPath();g.moveTo(32+Math.cos(a)*5,32+Math.sin(a)*5);g.lineTo(32+Math.cos(a+rr(-.3,.3))*l*.6,32+Math.sin(a+rr(-.3,.3))*l*.6);g.lineTo(32+Math.cos(a)*l,32+Math.sin(a)*l);g.stroke()}
  g.fillStyle='rgba(190,180,165,.35)';g.beginPath();g.arc(32,32,16,0,6.28);g.arc(32,32,11,0,6.28,true);g.fill()});
const bloodTex=tex(128,128,(g)=>{
  const blob=(x,y,r,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(70,4,4,${a})`);gr.addColorStop(.7,`rgba(95,8,8,${a*.9})`);gr.addColorStop(1,'rgba(60,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,6.28);g.fill()};
  blob(64,64,34,.95);for(let i=0;i<14;i++){const a=Math.random()*6.28,d=rr(20,52);blob(64+Math.cos(a)*d,64+Math.sin(a)*d,rr(3,11),.9)}
  for(let i=0;i<6;i++){const a=Math.random()*6.28;g.strokeStyle='rgba(80,6,6,.8)';g.lineWidth=rr(1.5,3);g.beginPath();g.moveTo(64+Math.cos(a)*28,64+Math.sin(a)*28);g.lineTo(64+Math.cos(a)*rr(44,60),64+Math.sin(a)*rr(44,60));g.stroke()}});
const scorchTex=tex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,62);gr.addColorStop(0,'rgba(5,5,5,.95)');gr.addColorStop(.45,'rgba(20,18,16,.75)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
  for(let i=0;i<40;i++){const a=Math.random()*6.28,d=rr(20,60);g.fillStyle='rgba(10,10,10,.5)';g.fillRect(64+Math.cos(a)*d,64+Math.sin(a)*d,rr(1,4),rr(1,4))}});

// ---------------------------------------------------------------- decals (instanced quads)
function decalPool(map,n,size,opts){
  // Lambert / Phong on purpose: the game's realism pass rewrites every MeshStandardMaterial
  const base={map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,color:opts.color||0xffffff};
  const mat=opts.wet?new THREE.MeshPhongMaterial(Object.assign(base,{shininess:90,specular:0x553333})):new THREE.MeshLambertMaterial(base);mat.userData.noDust=1;
  const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,n);m.frustumCulled=false;m.renderOrder=2;m.userData.noMerge=1;
  tmpO.scale.setScalar(0);tmpO.updateMatrix();for(let i=0;i<n;i++)m.setMatrixAt(i,tmpO.matrix);scene.add(m);
  return{m,n,i:0,list:new Array(n).fill(null),size,
    add(p,nrm,f,s){const k=this.i;this.i=(this.i+1)%n;const d={p:p.clone(),n:nrm.clone(),f,s:(s||1)*size*rr(.8,1.2),r:Math.random()*6.28,born:now};this.list[k]=d;this.put(k);this.m.instanceMatrix.needsUpdate=true;return d},
    put(k){const d=this.list[k];if(!d||!visF(d.f)){tmpO.scale.setScalar(0)}else{tmpO.position.copy(d.p).addScaledVector(d.n,.004);tmpQ.setFromUnitVectors(new THREE.Vector3(0,0,1),d.n);tmpO.quaternion.copy(tmpQ);tmpO.rotateZ(d.r);tmpO.scale.set(d.s,d.s,1)}tmpO.updateMatrix();this.m.setMatrixAt(k,tmpO.matrix)},
    refresh(){for(let k=0;k<n;k++)if(this.list[k])this.put(k);this.m.instanceMatrix.needsUpdate=true}}}
const HOLES=decalPool(holeTex,220,.12,{});
const BLOOD=decalPool(bloodTex,90,1.1,{wet:true});
const SCORCH=decalPool(scorchTex,24,2.6,{});

// ---------------------------------------------------------------- debris (shards, chips, splinters)
const DEB={n:260,i:0,list:[]};
{const g=new THREE.BoxGeometry(1,1,1);const mat=new THREE.MeshStandardMaterial({roughness:.6,metalness:.1});DEB.m=new THREE.InstancedMesh(g,mat,DEB.n);DEB.m.frustumCulled=false;
 DEB.glass=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0xcfe6f0,transparent:true,opacity:.55,roughness:.03,metalness:.4,depthWrite:false}),120);DEB.glass.frustumCulled=false;DEB.gi=0;DEB.glist=[];
 tmpO.scale.setScalar(0);tmpO.updateMatrix();for(let i=0;i<DEB.n;i++){DEB.m.setMatrixAt(i,tmpO.matrix);DEB.m.setColorAt(i,tmpC.set(0x888888));DEB.list.push({life:0})}
 for(let i=0;i<120;i++){DEB.glass.setMatrixAt(i,tmpO.matrix);DEB.glist.push({life:0})}scene.add(DEB.m,DEB.glass)}
function debris(x,y,z,col,n,sp,sz,f,glass){for(let i=0;i<n;i++){let d;if(glass){d=DEB.glist[DEB.gi];DEB.gi=(DEB.gi+1)%120}else{const k=DEB.i;d=DEB.list[k];DEB.i=(DEB.i+1)%DEB.n;DEB.m.setColorAt(k,tmpC.set(col).offsetHSL(0,0,rr(-.06,.06)))}
  Object.assign(d,{x,y,z,vx:rr(-sp,sp),vy:rr(0,sp*1.2),vz:rr(-sp,sp),rx:rr(0,6),ry:rr(0,6),rz:rr(0,6),sx:rr(-12,12),sz:rr(-12,12),life:glass?rr(2.5,4):rr(1.2,2.4),s:sz*rr(.5,1.4),f:f==null?P.floor:f,glass,flat:glass?rr(.08,.2):rr(.5,1),rest:false})}
  if(!glass&&DEB.m.instanceColor)DEB.m.instanceColor.needsUpdate=true}
function debrisAlong(x,y,z,nrm,col,n,sp,sz,f,glass){const s0=DEB.i,g0=DEB.gi;debris(x,y,z,col,n,sp,sz,f,glass);const L=glass?DEB.glist:DEB.list;
  for(let i=0;i<n;i++){const d=L[((glass?g0:s0)+i)%(glass?120:DEB.n)];d.vx+=nrm.x*sp*1.2;d.vy+=nrm.y*sp;d.vz+=nrm.z*sp*1.2}}
function updDebris(dt){
  for(const[L,M]of[[DEB.list,DEB.m],[DEB.glist,DEB.glass]]){let any=false;
    for(let k=0;k<L.length;k++){const d=L[k];if(d.life<=0){if(d.dirty){tmpO.scale.setScalar(0);tmpO.updateMatrix();M.setMatrixAt(k,tmpO.matrix);d.dirty=false;any=true}continue}
      d.life-=dt;d.dirty=true;any=true;
      if(!d.rest){d.vy-=9.8*dt;const nx=d.x+d.vx*dt,nz=d.z+d.vz*dt,ny=d.y+d.vy*dt;
        if(pointSolid(d.f,nx,d.y,d.z)){d.vx*=-.35}else d.x=nx;if(pointSolid(d.f,d.x,d.y,nz)){d.vz*=-.35}else d.z=nz;
        let gnd=surf(d.f);try{const gg=groundAt(d.f,d.x,d.z,.01,d.y+.05);if(gg>-1e8)gnd=gg}catch(e){}
        if(ny<gnd+.01){d.y=gnd+.01;if(d.vy<-1.2){d.vy*=-.28;d.vx*=.55;d.vz*=.55;if(d.glass&&Math.random()<.25)sndAt(tinkBuf(),d.x,d.z,.03,16,rr(1.6,2.4))}else{d.vy=0;d.vx*=.4;d.vz*=.4;if(Math.abs(d.vx)+Math.abs(d.vz)<.2){d.rest=true;d.rx=Math.PI/2*Math.round(d.rx/(Math.PI/2));d.rz=0}}}else d.y=ny;
        d.rx+=d.sx*dt;d.rz+=d.sz*dt}
      const fade=Math.min(1,d.life/.5);tmpO.position.set(d.x,d.y,d.z);tmpO.rotation.set(d.rx,d.ry,d.rz);
      if(!visF(d.f))tmpO.scale.setScalar(0);else tmpO.scale.set(d.s*fade,d.s*d.flat*fade,d.s*(d.glass?1:.8)*fade);tmpO.updateMatrix();M.setMatrixAt(k,tmpO.matrix)}
    if(any)M.instanceMatrix.needsUpdate=true}}

// ---------------------------------------------------------------- sounds (made on the fly, like the rest of the game)
const SB={};
function mkBuf(key,len,fn){if(SB[key]||!AC)return SB[key];const sr=AC.sampleRate,n=Math.floor(sr*len),b=AC.createBuffer(1,n,sr),o=b.getChannelData(0);fn(o,sr,n);SB[key]=b;return b}
const glassBuf=()=>mkBuf('glass',.9,(o,sr,n)=>{const pings=[];for(let i=0;i<14;i++)pings.push([rr(0,.35)*sr|0,rr(2400,7800),rr(.04,.16)]);
  for(let i=0;i<n;i++){const t=i/sr;let v=(Math.random()*2-1)*Math.exp(-t*14)*.7;for(const[s,f,a]of pings){if(i>s){const tt=(i-s)/sr;v+=Math.sin(tt*f*6.283)*Math.exp(-tt*28)*a}}o[i]=v*.6}
  let p=0;for(let i=0;i<n;i++){const x=o[i];o[i]=x-p*.92;p=x}});
const thudBuf=()=>mkBuf('thud',.25,(o,sr,n)=>{let lp=0;for(let i=0;i<n;i++){const t=i/sr;lp+=((Math.random()*2-1)-lp)*.08;o[i]=(lp*1.8+Math.sin(t*6.283*90)*.5)*Math.exp(-t*24)}});
const canBuf=()=>mkBuf('can',.35,(o,sr,n)=>{for(let i=0;i<n;i++){const t=i/sr;o[i]=(Math.sin(t*6.283*1180)*.4+Math.sin(t*6.283*2730)*.3+Math.sin(t*6.283*620)*.3)*Math.exp(-t*16)+(Math.random()*2-1)*Math.exp(-t*60)*.4}});
const woodBuf=()=>mkBuf('wood',.2,(o,sr,n)=>{for(let i=0;i<n;i++){const t=i/sr;o[i]=(Math.sin(t*6.283*340)*.5+Math.sin(t*6.283*610)*.3)*Math.exp(-t*35)+(Math.random()*2-1)*Math.exp(-t*80)*.5}});
const ricoBuf=()=>mkBuf('rico',.45,(o,sr,n)=>{let ph=0;for(let i=0;i<n;i++){const t=i/sr,f=3400-t*4200;ph+=f/sr;o[i]=Math.sin(ph*6.283)*Math.exp(-t*7)*.35+(Math.random()*2-1)*Math.exp(-t*90)*.5}});
const splatBuf=()=>mkBuf('splat',.22,(o,sr,n)=>{let lp=0;for(let i=0;i<n;i++){const t=i/sr;lp+=((Math.random()*2-1)-lp)*.25;o[i]=lp*Math.exp(-t*20)*1.4}});
const snd=(b,x,z,v,rate)=>{try{sndAt(b,x,z,v,30,rate||rr(.9,1.1))}catch(e){}};

// ---------------------------------------------------------------- what a surface is made of (for chips, sparks and sounds)
function surfKind(f,x,z,y){const t=cellAt(f,Math.floor(x),Math.floor(z));
  if(y<=surf(f)+.02)return MAP==='hotel'?'carpet':OPEN?'ground':'wood';
  if(t===T.METAL||t===T.MACHINE||t===T.CAR||t===T.FENCE||t===T.DOOR)return'metal';
  if(t===T.DESK||t===T.SHELF||t===T.BED||t===T.COUCH||t===T.TREE||t===T.PLAT)return'wood';
  return'stone'}
const CHIP={stone:0x9a948a,metal:0xffc860,wood:0x7a5a38,ground:0x6a5e4c,carpet:0x5a2a2a};

// ---------------------------------------------------------------- loose physics objects
const KINDS={
  bottle:{r:.045,h:.28,mass:.4,geo:()=>{const g=new THREE.CylinderGeometry(.022,.042,.28,SG(8));return g},mat:()=>new THREE.MeshStandardMaterial({color:0x2a6a3a,roughness:.05,metalness:.2,transparent:true,opacity:.82}),breaks:true,snd:'glass',e:.25},
  can:{r:.035,h:.12,mass:.15,geo:()=>new THREE.CylinderGeometry(.033,.033,.12,SG(10)),mat:()=>metalMat?metalMat(0xb83a2a,.25):new THREE.MeshStandardMaterial({color:0xb83a2a,metalness:.8,roughness:.3}),snd:'can',e:.4,colors:[0xb83a2a,0x2a5ab8,0xd8d8d0,0x2a8a3a,0xe8b020]},
  mug:{r:.045,h:.1,mass:.3,geo:()=>new THREE.CylinderGeometry(.042,.038,.1,SG(10)),mat:()=>new THREE.MeshStandardMaterial({color:0xf0ece4,roughness:.25}),breaks:true,snd:'glass',e:.2,colors:[0xf0ece4,0x3a5a8a,0xc83a2a,0x2a2a2a]},
  book:{r:.1,h:.04,box:[.16,.04,.23],mass:.6,geo:()=>new THREE.BoxGeometry(.16,.04,.23),mat:()=>new THREE.MeshStandardMaterial({color:0x8a2a2a,roughness:.8}),snd:'wood',e:.1,colors:[0x8a2a2a,0x2a4a7a,0x3a6a3a,0xc8a040,0x5a3a6a,0x1a1a1a]},
  box:{r:.2,h:.34,box:[.4,.34,.4],mass:1.5,geo:()=>new THREE.BoxGeometry(.4,.34,.4),mat:()=>new THREE.MeshStandardMaterial({color:0xb08a5a,roughness:.95}),snd:'wood',e:.12,colors:[0xb08a5a,0xa07a4a,0xc09a6a]},
  bucket:{r:.14,h:.3,mass:1,geo:()=>new THREE.CylinderGeometry(.15,.12,.3,SG(12),1,true),mat:()=>new THREE.MeshStandardMaterial({color:0x3a6ab8,roughness:.5,side:THREE.DoubleSide}),snd:'can',e:.3,colors:[0x3a6ab8,0xd8a020,0x8a8a8a]},
  cone:{r:.15,h:.5,mass:.8,geo:()=>new THREE.ConeGeometry(.15,.5,SG(10)),mat:()=>new THREE.MeshStandardMaterial({color:0xff6a10,roughness:.6}),snd:'wood',e:.35},
  chair:{r:.24,h:.9,box:[.44,.9,.44],mass:4,geo:()=>{const parts=[[0,.45,0,.44,.05,.42],[-.19,.22,-.18,.04,.45,.04],[.19,.22,-.18,.04,.45,.04],[-.19,.22,.18,.04,.45,.04],[.19,.22,.18,.04,.45,.04],[0,.7,-.2,.44,.48,.04]];
      const gs=parts.map(p=>{const g=new THREE.BoxGeometry(p[3],p[4],p[5]).toNonIndexed();g.translate(p[0],p[1]-.45,p[2]);return g});return mergeGeos(gs)},mat:()=>new THREE.MeshStandardMaterial({color:0x6a4428,roughness:.7}),snd:'wood',e:.15,colors:[0x6a4428,0x8a6a48,0x3a3a3a]},
  plate:{r:.11,h:.02,mass:.3,geo:()=>new THREE.CylinderGeometry(.11,.09,.02,SG(14)),mat:()=>new THREE.MeshStandardMaterial({color:0xf4f2ec,roughness:.2}),breaks:true,snd:'glass',e:.15},
  paint:{r:.09,h:.2,mass:2,geo:()=>new THREE.CylinderGeometry(.09,.09,.2,SG(12)),mat:()=>new THREE.MeshStandardMaterial({color:0xd0d0d0,metalness:.7,roughness:.35}),snd:'can',e:.25}};
function mergeGeos(gs){let n=0;for(const g of gs)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;for(const g of gs){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(pos,3));m.setAttribute('normal',new THREE.BufferAttribute(nor,3));return m}
const PH={bodies:[],inst:{},cap:{bottle:60,can:60,mug:40,book:60,box:40,bucket:20,cone:30,chair:40,plate:40,paint:20}};
for(const k in KINDS){const K=KINDS[k];const mt=K.mat();if(K.colors)mt.color.set(0xffffff);const m=new THREE.InstancedMesh(K.geo(),mt,PH.cap[k]);m.castShadow=HI;m.receiveShadow=true;m.frustumCulled=false;m.userData.noMerge=1;
  m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(PH.cap[k]*3).fill(1),3);
  tmpO.scale.setScalar(0);tmpO.updateMatrix();for(let i=0;i<PH.cap[k];i++)m.setMatrixAt(i,tmpO.matrix);m.count=0;PH.inst[k]={m,n:0};scene.add(m)}
function addBody(kind,x,y,z,f,yaw){const I=PH.inst[kind];if(!I||I.n>=PH.cap[kind])return null;const K=KINDS[kind];
  const b={kind,K,idx:I.n++,x,y,z,f:f||0,vx:0,vy:0,vz:0,q:new THREE.Quaternion().setFromAxisAngle(UP,yaw==null?Math.random()*6.28:yaw),wx:0,wy:0,wz:0,sleep:true,alive:true,hp:K.breaks?1:6,lastSnd:0,upright:true};
  I.m.count=I.n;I.m.setColorAt(b.idx,tmpC.set(K.colors?K.colors[(Math.random()*K.colors.length)|0]:0xffffff));if(I.m.instanceColor)I.m.instanceColor.needsUpdate=true;
  PH.bodies.push(b);putBody(b);I.m.instanceMatrix.needsUpdate=true;return b}
function putBody(b){const I=PH.inst[b.kind];if(!b.alive||!visF(b.f)){tmpO.position.set(0,-999,0);tmpO.scale.setScalar(0)}else{tmpO.position.set(b.x,b.y+b.K.h/2*bodyUpK(b),b.z);tmpO.quaternion.copy(b.q);tmpO.scale.setScalar(1)}tmpO.updateMatrix();I.m.setMatrixAt(b.idx,tmpO.matrix)}
// how tall the object stands right now (lying down = its radius)
function bodyUpK(b){tmpV.set(0,1,0).applyQuaternion(b.q);const up=Math.abs(tmpV.y);const lie=(b.K.box?Math.min(b.K.box[0],b.K.box[2]):b.K.r*2)/b.K.h;return lie+(1-lie)*up}
function wake(b,vx,vy,vz,spin){if(!b.alive)return;b.sleep=false;b.vx+=vx;b.vy+=vy;b.vz+=vz;const s=spin==null?1:spin;b.wx+=rr(-8,8)*s;b.wy+=rr(-6,6)*s;b.wz+=rr(-8,8)*s}
function breakBody(b,dir){if(!b.alive)return;b.alive=false;const col=PH.inst[b.kind].m.instanceColor?(PH.inst[b.kind].m.getColorAt(b.idx,tmpC),tmpC.getHex()):0xffffff;
  if(b.kind==='bottle'||b.kind==='mug'||b.kind==='plate'){debris(b.x,b.y+.08,b.z,col,10,1.6,.035,b.f,b.kind==='bottle');if(b.kind!=='bottle')debris(b.x,b.y+.08,b.z,col,8,1.4,.03,b.f);snd(glassBuf(),b.x,b.z,.16,rr(1.3,1.7))}
  else{debris(b.x,b.y+.1,b.z,col,8,1.5,.05,b.f);snd(woodBuf(),b.x,b.z,.12)}
  putBody(b);PH.inst[b.kind].m.instanceMatrix.needsUpdate=true}
function hitSnd(b,v){if(now-b.lastSnd<.12||v<.8)return;b.lastSnd=now;const vol=Math.min(.14,.02+v*.02),s=b.K.snd;
  snd(s==='glass'?tinkBuf():s==='can'?canBuf():s==='wood'?woodBuf():thudBuf(),b.x,b.z,vol,s==='glass'?rr(1.1,1.5):rr(.85,1.15))}
const wq=new THREE.Quaternion(),we=new THREE.Vector3();
function updBodies(dt){const anyI={};
  // you and the zombies push things out of the way
  const movers=[{x:P.x,z:P.z,y:P.y,f:P.floor,vx:P.vx||0,vz:P.vz||0,r:.38}];
  for(const e of enemies){if(e.dead||e.type==='net')continue;if(Math.abs(e.x-P.x)>25||Math.abs(e.z-P.z)>25)continue;movers.push({x:e.x,z:e.z,y:surf(e.f),f:e.f,vx:Math.sin(e.yaw||0)*1.6,vz:Math.cos(e.yaw||0)*1.6,r:e.type==='boss'?1.4:.4})}
  for(const b of PH.bodies){if(!b.alive)continue;
    for(const m of movers){if(m.f!==b.f)continue;const dx=b.x-m.x,dz=b.z-m.z,d=Math.hypot(dx,dz),rr2=m.r+b.K.r;if(d<rr2&&b.y<m.y+1.2&&b.y+b.K.h>m.y-.1){const sp=Math.hypot(m.vx,m.vz),k=Math.max(.6,sp)*(1.5/Math.max(.3,b.K.mass)),nx=dx/(d||1),nz=dz/(d||1);
      b.x=m.x+nx*rr2;b.z=m.z+nz*rr2;if(sp>.4||b.sleep){wake(b,nx*k*.9+m.vx*.4,k*.25,nz*k*.9+m.vz*.4,.7);hitSnd(b,k)}}}
    if(b.sleep)continue;anyI[b.kind]=1;
    b.vy-=9.8*dt;const sp0=Math.hypot(b.vx,b.vy,b.vz);
    // walls
    const nx=b.x+b.vx*dt,nz=b.z+b.vz*dt,yy=b.y+.03;
    if(pointSolid(b.f,nx+Math.sign(b.vx)*b.K.r,yy,b.z)){b.vx*=-.35;b.wy*=.5;hitSnd(b,Math.abs(b.vx)*2)}else b.x=nx;
    if(pointSolid(b.f,b.x,yy,nz+Math.sign(b.vz)*b.K.r)){b.vz*=-.35;b.wy*=.5;hitSnd(b,Math.abs(b.vz)*2)}else b.z=nz;
    let gnd=surf(b.f);try{const g=groundAt(b.f,b.x,b.z,.02,b.y+.05);if(g>-1e8)gnd=g}catch(e){}
    b.y+=b.vy*dt;
    if(b.y<=gnd){b.y=gnd;if(b.vy<-1.4){const v=-b.vy;hitSnd(b,v);if(b.K.breaks&&v>4.2){breakBody(b);continue}b.vy=v*b.K.e;b.wx*=.6;b.wz*=.6}else b.vy=0;
      const fr=Math.exp(-dt*(b.kind==='can'||b.kind==='bottle'||b.kind==='paint'?2.2:6));b.vx*=fr;b.vz*=fr;b.wx*=Math.exp(-dt*5);b.wy*=Math.exp(-dt*6);b.wz*=Math.exp(-dt*5);
      // round things roll along the ground once they are on their side
      if(!b.K.box&&bodyUpK(b)<.7){const s=Math.hypot(b.vx,b.vz);if(s>.05){we.set(b.vz,0,-b.vx).normalize();wq.setFromAxisAngle(we,s/b.K.r*dt);b.q.premultiply(wq)}}
      // settle: tip over onto the nearest flat side or stand back up
      if(Math.hypot(b.vx,b.vz)<.08&&Math.abs(b.vy)<.05&&Math.hypot(b.wx,b.wy,b.wz)<.6){settle(b);b.sleep=true}}
    if(b.y<surf(b.f)-2){b.alive=false}
    const wl=Math.hypot(b.wx,b.wy,b.wz);if(wl>.001){we.set(b.wx/wl,b.wy/wl,b.wz/wl);wq.setFromAxisAngle(we,wl*dt);b.q.premultiply(wq).normalize()}
    putBody(b)}
  for(const k in anyI)PH.inst[k].m.instanceMatrix.needsUpdate=true}
function settle(b){const up=tmpV.set(0,1,0).applyQuaternion(b.q);b.wx=b.wy=b.wz=0;
  const yaw=Math.atan2(tmpN.set(0,0,1).applyQuaternion(b.q).x,tmpN.z);
  if(Math.abs(up.y)>.6){b.q.setFromAxisAngle(UP,yaw);if(up.y<0)b.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI))}
  else{const flat=new THREE.Vector3(up.x,0,up.z).normalize(),ax=new THREE.Vector3().crossVectors(UP,flat).normalize();const a=Math.atan2(flat.x,flat.z);
    b.q.setFromAxisAngle(UP,a);b.q.premultiply(new THREE.Quaternion().setFromAxisAngle(ax,Math.PI/2))}putBody(b)}
function shootBodies(o,dir,maxT,dmg){let best=null,bt=maxT;
  for(const b of PH.bodies){if(!b.alive||b.f!==P.floor)continue;const h=b.K.h*bodyUpK(b);const t=rayBox(o,dir,b.x-b.K.r,b.y,b.z-b.K.r,b.x+b.K.r,b.y+Math.max(h,.06),b.z+b.K.r);if(t>=0&&t<bt){bt=t;best=b}}
  if(!best)return null;const b=best,k=Math.min(9,(dmg||40)/25)/Math.sqrt(b.K.mass);
  if(b.K.breaks&&Math.random()<.85){breakBody(b);return bt}
  wake(b,dir.x*k*2.2,1.2+Math.abs(dir.y)*k+k*.4,dir.z*k*2.2,1.6);hitSnd(b,6);if(b.kind==='box'||b.kind==='chair'){b.hp--;if(b.hp<=0)breakBody(b);else debris(b.x,b.y+.2,b.z,0x9a7a4a,4,1.2,.04,b.f)}
  if(b.kind==='paint'&&Math.random()<.5){const pt=new THREE.Vector3(b.x,surf(b.f)+.003,b.z);BLOOD.add(pt,UP,b.f,.6).paint=1}
  return bt}
function blastBodies(x,y,z,r,f){for(const b of PH.bodies){if(!b.alive||b.f!==f)continue;const dx=b.x-x,dy=b.y+.1-y,dz=b.z-z,d=Math.hypot(dx,dy,dz),R=r*2.2;if(d>R)continue;
  const k=(1-d/R)*14/Math.sqrt(b.K.mass),n=d||1;if(b.K.breaks&&d<r*1.2){breakBody(b);continue}wake(b,dx/n*k,Math.abs(dy/n)*k+k*.7,dz/n*k,2.5)}}

// ---------------------------------------------------------------- breakable glass
const GLASSES=[];
function scanGlass(){scene.updateMatrixWorld(true);
  scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material))return;const m=o.material;if(!m.transparent||m.map||m.opacity>.36||m.opacity<.05)return;
    if(!m.color||m.color.b<m.color.r*.9)return;   // windows are bluish
    const bb=new THREE.Box3().setFromObject(o),sz=bb.getSize(new THREE.Vector3());const thin=Math.min(sz.x,sz.z),wide=Math.max(sz.x,sz.z);
    if(thin>1.05||wide<.4||wide>14||sz.y<.4||sz.y>6)return;
    let f=0;if(MAP==='hotel'){for(let k=0;k<NF;k++)if(bb.min.y>=surf(k)-.2&&bb.min.y<surf(k)+wallH(k))f=k}
    GLASSES.push({o,bb,f,broken:false,cracks:0,alongX:sz.x>sz.z})})}
function crackGlass(gl,pt){gl.cracks++;if(!gl.crackMat){gl.crackMat=1;gl.o.material=gl.o.material.clone();}
  gl.o.material.opacity=Math.min(.6,gl.o.material.opacity+.12);gl.o.material.color.offsetHSL(0,-.1,.08);
  const n=gl.alongX?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0);HOLES.add(pt,n,gl.f,1.6);HOLES.add(pt,n.clone().negate(),gl.f,1.6);snd(tinkBuf(),pt.x,pt.z,.12,rr(1.8,2.3))}
function breakGlass(gl,pt,dir){if(gl.broken)return;gl.broken=true;gl.o.visible=false;const bb=gl.bb,c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());
  const n=Math.min(40,Math.max(14,Math.round(sz.x*sz.y*14+sz.z*sz.y*14)));
  for(let i=0;i<n;i++){const px=bb.min.x+Math.random()*sz.x,py=bb.min.y+Math.random()*sz.y,pz=bb.min.z+Math.random()*sz.z;debris(px,py,pz,0xffffff,1,.6,rr(.06,.18),gl.f,true);
    const d=DEB.glist[(DEB.gi+119)%120];if(dir){d.vx+=dir.x*rr(1,3.5);d.vz+=dir.z*rr(1,3.5)}d.vy=rr(-.5,1)}
  snd(glassBuf(),c.x,c.z,.35,rr(.9,1.1));shake=Math.min(1,shake+.05)}
function shootGlass(o,dir,maxT){for(const gl of GLASSES){if(gl.broken||gl.f!==P.floor)continue;const b=gl.bb;const t=rayBox(o,dir,b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z);
  if(t>=0&&t<maxT){const pt=o.clone().addScaledVector(dir,t);if(gl.cracks>=1||Math.random()<.55)breakGlass(gl,pt,dir);else crackGlass(gl,pt)}}}
function blastGlass(x,y,z,r,f){for(const gl of GLASSES){if(gl.broken||gl.f!==f)continue;const c=gl.bb.getCenter(tmpV);const d=Math.hypot(c.x-x,c.y-y,c.z-z);if(d<r*2.4)breakGlass(gl,c,new THREE.Vector3(c.x-x,0,c.z-z).normalize())}}

// ---------------------------------------------------------------- bullet impacts on the world
function impact(o,dir,wd,f){if(wd>=79)return;
  // walk back to the exact surface, then work out which way it faces
  let a=Math.max(0,wd-.06),b=wd;for(let i=0;i<7;i++){const m=(a+b)/2;if(pointSolid(f,o.x+dir.x*m,o.y+dir.y*m,o.z+dir.z*m))b=m;else a=m}
  const p=o.clone().addScaledVector(dir,a),q=o.clone().addScaledVector(dir,b+.002);const s=surf(f);const nrm=new THREE.Vector3();
  if(q.y<=s+.003)nrm.set(0,1,0);else if(q.y>=s+wallH(f)-.003)nrm.set(0,-1,0);
  else{const pcx=Math.floor(p.x),pcz=Math.floor(p.z),qcx=Math.floor(q.x),qcz=Math.floor(q.z);
    if(pcx!==qcx&&pcz===qcz)nrm.set(Math.sign(p.x-q.x),0,0);else if(pcz!==qcz&&pcx===qcx)nrm.set(0,0,Math.sign(p.z-q.z));
    else if(pcx===qcx&&pcz===qcz)nrm.set(0,1,0);   // top of a desk, crate or car
    else{const fx=Math.abs(p.x-Math.round(p.x)),fz=Math.abs(p.z-Math.round(p.z));nrm.set(fx<fz?Math.sign(p.x-q.x):0,0,fx<fz?0:Math.sign(p.z-q.z))}}
  // the hole sits on the wall's real face (cells are 1 m, walls are drawn full-cell)
  if(nrm.y===0){if(nrm.x)p.x=Math.round(p.x);else p.z=Math.round(p.z)}else if(nrm.y>0&&q.y>s+.01){const t=getH(f,Math.floor(q.x),Math.floor(q.z),cellAt(f,Math.floor(q.x),Math.floor(q.z)));if(t<=2)p.y=s+t}
  const k=surfKind(f,q.x,q.z,q.y);
  HOLES.add(p,nrm,f,k==='metal'?.8:k==='ground'?1.4:1);
  if(k==='metal'){debrisAlong(p.x,p.y,p.z,nrm,0xffd070,4,1.6,.018,f);emit(p.x,p.y,p.z,0xffe090,3,2.5,.03,.18,8);if(Math.random()<.35)snd(ricoBuf(),p.x,p.z,.08,rr(.8,1.3))}
  else{debrisAlong(p.x,p.y,p.z,nrm,CHIP[k],k==='carpet'?2:4,1.1,k==='wood'?.03:.025,f)}}

// ---------------------------------------------------------------- hooks into the game
let REC=null;
const _getHits=getHits;
getHits=function(o,d,maxT){const hs=_getHits(o,d,maxT);if(REC)REC.push({o:o.clone(),d:d.clone(),wd:maxT,hit:hs.length?hs[0].t:Infinity,f:P.floor});return hs};
const _fire=fire;
fire=function(){const w=curGun&&curGun();const d=w&&def(w);REC=[];let r;try{r=_fire.apply(this,arguments)}finally{const recs=REC;REC=null;
  try{if(recs.length&&d){const dmg=d.dmg||40;for(const s of recs){let end=Math.min(s.wd,s.hit);
    shootGlass(s.o,s.d,end);const bt=shootBodies(s.o,s.d,end,dmg);if(bt!=null)continue;
    if(s.hit>=s.wd||d.pierce)impact(s.o,s.d,s.wd,s.f)}}}catch(e){console.warn('plus',e)}}return r};
const _explode=explode;
explode=function(x,y,z,r,dmg){const out=_explode.apply(this,arguments);try{const f=P.floor;blastBodies(x,y,z,r,f);blastGlass(x,y,z,r,f);
  let gnd=surf(f);try{const g=groundAt(f,x,z,.02,y+.3);if(g>-1e8)gnd=g}catch(e){}if(y-gnd<2.2)SCORCH.add(new THREE.Vector3(x,gnd+.004,z),UP,f,Math.min(1.6,r/2.5));
  debris(x,y,z,0x5a554e,14,4,.06,f)}catch(e){}return out};
const _damageEnemy=damageEnemy;
damageEnemy=function(e,dmg,head,src){const was=e&&!e.dead;const r=_damageEnemy.apply(this,arguments);
  try{if(was&&e.type!=='net'&&e.type!=='bot'&&Math.random()<.35){const gx=e.x+rr(-.5,.5),gz=e.z+rr(-.5,.5);if(!pointSolid(e.f,gx,surf(e.f)+.5,gz)){let gnd=surf(e.f);try{const g=groundAt(e.f,gx,gz,.02,surf(e.f)+.3);if(g>-1e8)gnd=g}catch(_){}BLOOD.add(new THREE.Vector3(gx,gnd+.003,gz),UP,e.f,.35)}}}catch(_){}return r};
const _killEnemy=killEnemy;
killEnemy=function(e,head,src){const r=_killEnemy.apply(this,arguments);
  try{if(e&&e.dead&&e.type!=='net'&&e.type!=='bot'){const big=e.type==='boss'?2.2:1;later(.7,()=>{let gnd=surf(e.f);try{const g=groundAt(e.f,e.x,e.z,.02,surf(e.f)+.3);if(g>-1e8)gnd=g}catch(_){}
    BLOOD.add(new THREE.Vector3(e.x,gnd+.003,e.z),UP,e.f,big*rr(.9,1.3));if(Math.hypot(e.x-P.x,e.z-P.z)<12)snd(splatBuf(),e.x,e.z,.12)})}}catch(_){}return r};
const _update=update;
let lastF=-1;
update=function(dt){_update(dt);try{if(P.floor!==lastF){lastF=P.floor;HOLES.refresh();BLOOD.refresh();SCORCH.refresh();for(const b of PH.bodies)putBody(b);for(const k in PH.inst)PH.inst[k].m.instanceMatrix.needsUpdate=true}
  updBodies(dt);updDebris(dt)}catch(e){console.warn('plus',e)}};
// in the menu the world sits still, but things still settle
PLUS.updBodies=updBodies;

// ---------------------------------------------------------------- populate the world
const rngS=typeof seededRand==='function'?seededRand('plus-'+MAP):Math.random;
const R=()=>rngS();
function cellTop(f,x,z){const t=cellAt(f,x,z);if(!t)return 0;return getH(f,x,z,t)}
function scatterLoose(){const nF=MAP==='hotel'?NF:1;
  for(let f=0;f<nF;f++){const g=grid[f];if(!g)continue;const s=surf(f);let n=0;const maxN=MAP==='hotel'?26:90;
    // things on top of desks, tables, counters
    for(let i=0;i<4000&&n<maxN*.55;i++){const x=(R()*W)|0,z=(R()*D)|0,t=g[x+z*W];if(t!==T.DESK)continue;const h=cellTop(f,x,z);if(h<.6||h>1.15)continue;if(!indoorCell(f,x,z))continue;
      if(crowded(f,x+.5,z+.5,.7))continue;const kind=['bottle','can','mug','book','plate','bottle','mug','can'][(R()*8)|0];addBody(kind,x+.2+R()*.6,s+h,z+.2+R()*.6,f);n++}
    // things on the floor inside rooms
    for(let i=0;i<5000&&n<maxN;i++){const x=(R()*W)|0,z=(R()*D)|0;if(g[x+z*W]!==0||!indoorCell(f,x,z))continue;if(nearItem(f,x,z,1.5)||crowded(f,x+.5,z+.5,2.2))continue;
      const kind=MAP==='hotel'?['box','chair','can','bottle','book','bucket'][(R()*6)|0]:/^(refinery|shipyard|farm)$/.test(MAP)?['box','bucket','paint','can','box','bottle'][(R()*6)|0]:['box','chair','can','bottle','book','bucket','paint'][(R()*7)|0];addBody(kind,x+.25+R()*.5,s,z+.25+R()*.5,f);n++}
    // traffic cones and junk outdoors
    if(OPEN){let c=0;for(let i=0;i<3000&&c<26;i++){const x=(R()*W)|0,z=(R()*D)|0;if(g[x+z*W]!==0||indoorCell(f,x,z)||nearItem(f,x,z,2)||crowded(f,x+.5,z+.5,3))continue;
      const kind=MAP==='downtown'||MAP==='shipyard'||MAP==='refinery'?['cone','cone','box','can','bottle','bucket'][(R()*6)|0]:['box','bucket','can','bottle','box'][(R()*5)|0];addBody(kind,x+.5,s,z+.5,f);c++}}}
  for(const k in PH.inst)PH.inst[k].m.instanceMatrix.needsUpdate=true}
// a cell counts as indoors when there is a wall within a few cells in every direction (or it is the hotel)
const INDOOR=new Map();
function indoorCell(f,x,z){if(MAP==='hotel')return true;const key=f*1e5+x+z*W;if(INDOOR.has(key))return INDOOR.get(key);let ok=true;const g=grid[f];
  for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){let hit=false;for(let k=1;k<=9;k++){const t=g[x+dx*k+(z+dz*k)*W];if(t===T.HOUSE||t===T.WALL||t===T.BRICK){hit=true;break}if(x+dx*k<0||z+dz*k<0||x+dx*k>=W||z+dz*k>=D)break}if(!hit){ok=false;break}}
  if(ok&&ROOFS.length)ok=ROOFS.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]);INDOOR.set(key,ok);return ok}
function crowded(f,x,z,r){for(const b of PH.bodies)if(b.f===f&&Math.abs(b.x-x)<r&&Math.abs(b.z-z)<r)return true;return false}
function nearItem(f,x,z,r){for(const it of items){if((it.f||0)!==f)continue;if(Math.abs(it.x-x)<=r&&Math.abs(it.z-z)<=r)return true}return false}
const ROOFS=[];   // interiors we know about: [x0,z0,x1,z1] walls included
function collectRooms(){if(!OPEN)return;for(const zn of ZONES){if(zn.rect)ROOFS.push([zn.rect[0]-1,zn.rect[1]-1,zn.rect[2]+1,zn.rect[3]+1])}
  if(typeof EXPAND!=='undefined'&&EXPAND.rects)for(const e of EXPAND.rects)ROOFS.push(e.r);
  // also find any other walled rooms the maps build (cottages, shops, houses without a zone)
  const g=grid[0],seen=new Uint8Array(W*D);
  for(let z=1;z<D-1;z++)for(let x=1;x<W-1;x++){const i=x+z*W;if(seen[i]||g[i]!==0)continue;
    // flood the open area; small closed areas bounded by HOUSE walls are rooms
    const q=[i];seen[i]=1;let x0=x,x1=x,z0=z,z1=z,open=false,wallN=0;
    for(let h=0;h<q.length&&q.length<500;h++){const c=q[h],cx=c%W,cz=(c/W)|0;if(cx<x0)x0=cx;if(cx>x1)x1=cx;if(cz<z0)z0=cz;if(cz>z1)z1=cz;
      for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,nz=cz+dz;if(nx<1||nz<1||nx>=W-1||nz>=D-1){open=true;continue}const n=nx+nz*W;const t=g[n];
        if(t===T.HOUSE||t===T.WALL||t===T.BRICK){wallN++;continue}if(seen[n])continue;if(t===0||t===T.DESK||t===T.SHELF||t===T.COUCH||t===T.BED||t===T.PLAT||t===T.PILLAR||t===T.BARRIER){seen[n]=1;q.push(n)}}}
    if(q.length>=500)continue;if(!open&&q.length>=6&&wallN>=q.length*.4&&!ROOFS.some(r=>x0>r[0]&&x1<r[2]&&z0>r[1]&&z1<r[3]))ROOFS.push([x0-1,z0-1,x1+1,z1+1])}}

// ---------------------------------------------------------------- extra furniture in every building
function furnish(){if(!OPEN)return;const g=grid[0],S=surf(0);
  const grp=new THREE.Group();grp.name='plusFurniture';scene.add(grp);
  const MC={};const mat=(c,o)=>{const k=c+'|'+(o?JSON.stringify(o):'');return MC[k]||(MC[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:0,userData:{scan:1}},o||{})))};
  const fb=(cx,cy,cz,sx,sy,sz,c,o)=>{const m=new THREE.Mesh(typeof BEVG==='function'?BEVG(sx,sy,sz):new THREE.BoxGeometry(1,1,1),typeof c==='number'?mat(c,o):c);m.scale.set(sx,sy,sz);m.position.set(cx,cy,cz);grp.add(m);return m};
  const cyl=(x,y,z,r,h,c,r2,seg)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r2==null?r:r2,r,h,SG(seg||10)),typeof c==='number'?mat(c):c);m.position.set(x,y+h/2,z);grp.add(m);return m};
  const glowM=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.2});
  const WOODS=[0x6a4428,0x8a6a48,0x5a3a22,0x7a5a3a],FAB=[0x3a5a8a,0x7a2a2a,0x4a6a3a,0x6a5a4a,0x2a2a32,0x8a6a3a],BOOK=[0x8a2a2a,0x2a4a7a,0x3a6a3a,0xc8a040,0x5a3a6a,0xd8d0c0,0x1a1a1a];
  const pk=a=>a[(R()*a.length)|0];
  const start=mapStart();
  const banned=new Uint8Array(W*D);const ban=(x,z,r)=>{for(let a=x-r;a<=x+r;a++)for(let b=z-r;b<=z+r;b++)if(a>=0&&b>=0&&a<W&&b<D)banned[a+b*W]=1};
  for(const it of items)ban(Math.floor(it.x),Math.floor(it.z),2);for(const zn of ZONES)for(const[x,z]of zn.cells)ban(x,z,2);
  ban(Math.floor(start[0]),Math.floor(start[1]),3);if(typeof BOSS_POS!=='undefined')ban(Math.floor(BOSS_POS[0]),Math.floor(BOSS_POS[1]),4);
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){const t=g[x+z*W];if(t===T.DESK&&cellTop(0,x,z)>=.9&&cellTop(0,x,z)<=1.05){/* windows & counters: keep the cell in front clear */
      for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=g[x+dx+(z+dz)*W];if(n===T.HOUSE){ban(x-dx,z-dz,0);break}}}}
  // doors: any open cell in a wall line
  for(let x=1;x<W-1;x++)for(let z=1;z<D-1;z++){if(g[x+z*W]!==0&&g[x+z*W]!==T.BARRIER)continue;const h=(g[x-1+z*W]===T.HOUSE&&g[x+1+z*W]===T.HOUSE),v=(g[x+(z-1)*W]===T.HOUSE&&g[x+(z+1)*W]===T.HOUSE);if(h||v)ban(x,z,2)}
  let reach=reachSet(g,start);
  const tryPlace=(cells,t)=>{for(const[x,z]of cells)if(g[x+z*W]!==0||banned[x+z*W])return false;
    const keep=cells.map(([x,z])=>g[x+z*W]);for(const[x,z]of cells)g[x+z*W]=t;const after=reachSet(g,start);
    for(let i=0;i<W*D;i++)if(reach[i]&&!after[i]&&!cells.some(([x,z])=>x+z*W===i)){cells.forEach(([x,z],k)=>g[x+z*W]=keep[k]);return false}
    reach=after;for(const[x,z]of cells)ban(x,z,0);return true};
  // which side of a cell is a wall (so furniture backs onto it)
  const wallSide=(x,z)=>{for(const[dx,dz]of[[0,-1],[0,1],[-1,0],[1,0]]){const t=g[x+dx+(z+dz)*W];if(t===T.HOUSE||t===T.WALL||t===T.BRICK)return[dx,dz]}return null};
  const P_={
    wardrobe(x,z,[dx,dz]){if(!tryPlace([[x,z]],T.SHELF))return;setH(0,x,z,99);const wd=pk(WOODS),cx=x+.5+dx*.18,cz=z+.5+dz*.18,along=dx===0;
      fb(cx,S+1,cz,along?.95:.6,2,along?.6:.95,wd);for(const s of[-1,1])fb(cx-dx*.31+(along?s*.23:0),S+1.05,cz-dz*.31+(along?0:s*.23),along?.44:.02,1.75,along?.02:.44,mat(wd).color.clone().offsetHSL(0,0,.04).getHex());
      for(const s of[-1,1])fb(cx-dx*.33+(along?s*.04:0),S+1.1,cz-dz*.33+(along?0:s*.04),.03,.18,.03,0xc8b070,{metalness:.8,roughness:.3});fb(cx,S+2.04,cz,along?1:.64,.06,along?.64:1,wd)},
    lamp(x,z){if(!tryPlace([[x,z]],T.PILLAR))return;cyl(x+.5,S,z+.5,.16,.04,0x2a2a2a,.14);cyl(x+.5,S+.04,z+.5,.018,1.45,0x3a3a3a);
      const sh=new THREE.Mesh(new THREE.CylinderGeometry(.14,.22,.28,SG(12),1,true),new THREE.MeshStandardMaterial({color:0xf0e0c0,emissive:0xffc880,emissiveIntensity:.55,side:THREE.DoubleSide,roughness:.9}));sh.position.set(x+.5,S+1.55,z+.5);grp.add(sh);
      const bulb=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),glowM(0xfff0c0));bulb.position.set(x+.5,S+1.5,z+.5);grp.add(bulb);LAMPS.push({x:x+.5,y:S+1.5,z:z+.5,sh})},
    plant(x,z){if(!tryPlace([[x,z]],T.PILLAR))return;cyl(x+.5,S,z+.5,.17,.38,pk([0xa85a3a,0x8a8a88,0xd8d0c0]),.22);cyl(x+.5,S+.36,z+.5,.2,.03,0x3a2a1a);
      const lm=mat(pk([0x3a6a2a,0x2e5a24,0x4a7a32]));for(let i=0;i<9;i++){const a=i/9*6.28+R(),l=rr(.35,.65),leaf=new THREE.Mesh(new THREE.ConeGeometry(.06,l,4),lm);leaf.position.set(x+.5+Math.cos(a)*.12,S+.4+l/2,z+.5+Math.sin(a)*.12);leaf.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);grp.add(leaf)}},
    armchair(x,z,[dx,dz]){if(!tryPlace([[x,z]],T.COUCH))return;setH(0,x,z,.6);const c=pk(FAB),cx=x+.5,cz=z+.5,along=dx===0;
      fb(cx,S+.25,cz,.82,.34,.82,c);fb(cx+dx*.32,S+.62,cz+dz*.32,along?.82:.18,.62,along?.18:.82,c);for(const s of[-1,1])fb(cx+(along?s*.34:0),S+.48,cz+(along?0:s*.34),along?.14:.82,.3,along?.82:.14,c);
      fb(cx-dx*.04,S+.46,cz-dz*.04,.6,.1,.6,mat(c).color.clone().offsetHSL(0,0,.05).getHex());for(const[a,b]of[[-.35,-.35],[.35,-.35],[-.35,.35],[.35,.35]])fb(cx+a,S+.04,cz+b,.05,.08,.05,0x2a1a10)},
    tv(x,z,[dx,dz]){if(!tryPlace([[x,z]],T.DESK))return;setH(0,x,z,.55);const cx=x+.5+dx*.2,cz=z+.5+dz*.2,along=dx===0;fb(cx,S+.27,cz,along?.95:.42,.54,along?.42:.95,pk(WOODS));
      const scr=fb(cx,S+.88,cz,along?.86:.05,.52,along?.05:.86,0x0a0a0c,{roughness:.15,metalness:.4});fb(cx,S+.58,cz,.16,.06,.12,0x1a1a1a);
      const glowS=fb(cx-dx*.028,S+.88,cz-dz*.028,along?.8:.01,.46,along?.01:.8,new THREE.MeshBasicMaterial({color:0x1a2a3a}));TVS.push(glowS)},
    cabinet(x,z,[dx,dz]){if(!tryPlace([[x,z]],T.SHELF))return;setH(0,x,z,1.3);const cx=x+.5+dx*.22,cz=z+.5+dz*.22,along=dx===0,c=pk([0x6a6e72,0x5a6a5a,0x8a8a84]);fb(cx,S+.66,cz,along?.5:.55,1.32,along?.55:.5,c,{metalness:.5,roughness:.45});
      for(let k=0;k<4;k++){fb(cx-dx*.28,S+.18+k*.32,cz-dz*.28,along?.44:.02,.28,along?.02:.44,mat(c,{metalness:.5,roughness:.45}).color.clone().offsetHSL(0,0,.04).getHex(),{metalness:.5,roughness:.4});fb(cx-dx*.3,S+.24+k*.32,cz-dz*.3,along?.12:.02,.025,along?.02:.12,0xc8c8c8,{metalness:.9,roughness:.2})}},
    sidetable(x,z){if(!tryPlace([[x,z]],T.DESK))return;setH(0,x,z,.62);const wd=pk(WOODS);fb(x+.5,S+.6,z+.5,.55,.04,.55,wd);for(const[a,b]of[[-.22,-.22],[.22,-.22],[-.22,.22],[.22,.22]])fb(x+.5+a,S+.29,z+.5+b,.04,.58,.04,wd);
      cyl(x+.5,S+.62,z+.5,.06,.22,pk([0xd8d0c0,0x3a5a7a,0x8a3a2a]),.08);const sh=new THREE.Mesh(new THREE.CylinderGeometry(.08,.14,.16,SG(10),1,true),new THREE.MeshStandardMaterial({color:0xf0e4c8,emissive:0xffc070,emissiveIntensity:.45,side:THREE.DoubleSide}));sh.position.set(x+.5,S+.92,z+.5);grp.add(sh);
      addBody(pk(['mug','book','bottle']),x+.32,S+.62,z+.68,0)},
    bookcase(x,z,[dx,dz]){if(!tryPlace([[x,z]],T.SHELF))return;setH(0,x,z,99);const wd=pk(WOODS),cx=x+.5+dx*.3,cz=z+.5+dz*.3,along=dx===0;
      fb(cx,S+.95,cz,along?.95:.34,1.9,along?.34:.95,wd);for(let k=0;k<5;k++){const yy=S+.1+k*.38;fb(cx-dx*.02,yy,cz-dz*.02,along?.9:.3,.03,along?.3:.9,mat(wd).color.clone().offsetHSL(0,0,.06).getHex());
        if(k<4){let o=-.42;while(o<.4){const w=rr(.04,.08),h=rr(.22,.32);if(R()<.85)fb(cx-dx*.04+(along?o+w/2:0),yy+.015+h/2,cz-dz*.04+(along?0:o+w/2),along?w:.24,h,along?.24:w,pk(BOOK));o+=w+.005}}}},
    rug(x0,z0,x1,z1){const c=pk([0x8a2a2a,0x2a4a6a,0x6a5a3a,0x4a2a4a,0x5a6a4a]);const m=fb((x0+x1+1)/2,S+.012,(z0+z1+1)/2,(x1-x0+1)*.86,.012,(z1-z0+1)*.86,c,{roughness:1});
      fb(m.position.x,S+.019,m.position.z,m.scale.x*.84,.006,m.scale.z*.84,pk([0xc8a060,0xd8d0b8,0x8a6a40]),{roughness:1})}};
  const wallDeco=(x,z,[dx,dz])=>{const k=(R()*3)|0,px=x+.5+dx*.49,pz=z+.5+dz*.49,along=dx===0;
    if(k===0){// wall clock that keeps real time
      const cl=new THREE.Group();cl.position.set(px-dx*.02,S+2.1,pz-dz*.02);cl.rotation.y=Math.atan2(-dx,-dz);grp.add(cl);
      const face=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.04,SG(16)),mat(0xf4f0e6));face.rotation.x=Math.PI/2;cl.add(face);const rim=new THREE.Mesh(new THREE.TorusGeometry(.17,.02,6,SG(16)),mat(0x2a2a2a));cl.add(rim);
      const hh=new THREE.Mesh(new THREE.BoxGeometry(.016,.09,.01),mat(0x111111));hh.geometry.translate(0,.045,.03);const mh=new THREE.Mesh(new THREE.BoxGeometry(.01,.14,.01),mat(0x111111));mh.geometry.translate(0,.07,.035);cl.add(hh,mh);CLOCKS.push({hh,mh})}
    else if(k===1){// wall shelf with jars and books
      fb(px-dx*.1,S+1.6,pz-dz*.1,along?.9:.22,.04,along?.22:.9,pk(WOODS));for(let i=0;i<3;i++){const o=-.3+i*.3;cyl(px-dx*.1+(along?o:0),S+1.62,pz-dz*.1+(along?0:o),.05,.16,pk([0x8ab0c8,0xd8a040,0x6a8a4a,0xc8c0b0]))}}
    else{// light switch and a notice / poster
      fb(px-dx*.01,S+1.25,pz-dz*.01,along?.08:.02,.12,along?.02:.08,0xe8e4dc);
      const pc=pk(['#c83a3a','#2a4a7a','#3a6a3a','#d8a020','#222']);const t=canvasTex(64,90,gg=>{gg.fillStyle='#e8e0cc';gg.fillRect(0,0,64,90);gg.fillStyle=pc;gg.fillRect(4,4,56,50);gg.fillStyle='#333';for(let l=0;l<4;l++)gg.fillRect(6,60+l*7,40+((l*13)%14),3)});
      const pl=new THREE.Mesh(new THREE.PlaneGeometry(.5,.7),new THREE.MeshStandardMaterial({map:t,roughness:.9}));pl.position.set(px-dx*.012,S+1.7,pz-dz*.012);pl.rotation.y=Math.atan2(-dx,-dz);grp.add(pl)}};
  let placed=0;
  for(const r of ROOFS){const[x0,z0,x1,z1]=r;const ix0=x0+1,iz0=z0+1,ix1=x1-1,iz1=z1-1;if(ix1-ix0<1||iz1-iz0<1)continue;
    const area=(ix1-ix0+1)*(iz1-iz0+1);let want=Math.max(2,Math.min(9,Math.round(area/9)));
    // walls of this room, in random order
    const edge=[];for(let x=ix0;x<=ix1;x++)for(let z=iz0;z<=iz1;z++){if(g[x+z*W]!==0||banned[x+z*W])continue;const ws=wallSide(x,z);if(ws)edge.push([x,z,ws])}
    for(let i=edge.length-1;i>0;i--){const j=(R()*(i+1))|0;[edge[i],edge[j]]=[edge[j],edge[i]]}
    const kinds=['wardrobe','bookcase','lamp','plant','armchair','tv','cabinet','sidetable','armchair','plant','bookcase'];let ki=(R()*kinds.length)|0;
    for(const[x,z,ws]of edge){if(want<=0)break;const k=kinds[ki++%kinds.length];const before=placed;P_[k](x,z,ws);if(banned[x+z*W]&&g[x+z*W]!==0){placed++;want--}}
    // something on the walls
    let deco=0;for(const[x,z,ws]of edge){if(deco>=2)break;if(g[x+z*W]===0&&R()<.5){wallDeco(x,z,ws);deco++}}
    // a rug in the open middle of bigger rooms
    if(area>=20){const cx=Math.round((ix0+ix1)/2),cz=Math.round((iz0+iz1)/2);let ok=true;for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz;z++)if(g[x+z*W]!==0)ok=false;if(ok&&R()<.6)P_.rug(cx-1,cz-1,cx+1,cz)}}
  grp.traverse(o=>{if(o.isMesh){o.castShadow=HI&&!(o.material&&o.material.transparent);o.receiveShadow=true}});
  try{if(typeof spawnPts!=='undefined'&&spawnPts[0])spawnPts[0]=spawnPts[0].filter(([x,z])=>g[x+z*W]===0)}catch(e){}
  try{if(typeof mergeStatic==='function')mergeStatic(grp)}catch(e){}
  if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;PLUS.furniture=placed;PLUS.rooms=ROOFS.length;
  if(typeof computeFlow==='function'&&state==='play')computeFlow(0)}
const LAMPS=[],CLOCKS=[],TVS=[];
function updProps(dt){const d=new Date(),h=d.getHours()%12+d.getMinutes()/60,m=d.getMinutes()+d.getSeconds()/60;for(const c of CLOCKS){c.hh.rotation.z=-h/12*6.283;c.mh.rotation.z=-m/60*6.283}
  for(const t of TVS){if(Math.random()<.2)t.material.color.setRGB(rr(.05,.25),rr(.1,.3),rr(.15,.4))}}
const _update2=update;update=function(dt){_update2(dt);try{updProps(dt)}catch(e){}};

// ---------------------------------------------------------------- go
try{collectRooms()}catch(e){console.warn('plus rooms',e)}
try{furnish()}catch(e){console.warn('plus furnish',e)}
try{scatterLoose()}catch(e){console.warn('plus loose',e)}
try{scanGlass()}catch(e){console.warn('plus glass',e)}
PLUS.stats=()=>({rooms:ROOFS.length,furniture:PLUS.furniture,bodies:PH.bodies.length,glass:GLASSES.length});
PLUS.PH=PH;PLUS.GLASSES=GLASSES;PLUS.HOLES=HOLES;PLUS.BLOOD=BLOOD;PLUS.impact=impact;PLUS.ROOFS=ROOFS;PLUS.LAMPS=LAMPS;PLUS.decalPool=decalPool;PLUS.debris=debris;
console.log('GRAVE SUITE+ loaded',PLUS.stats());
})();

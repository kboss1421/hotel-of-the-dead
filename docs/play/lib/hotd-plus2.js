// ============================================================================
// GRAVE SUITE+ part 2 : new guns, camos, attachments, drivable cars, Battle Royale
// Loaded after the game and lib/hotd-plus.js. Uses the game's globals.
//   GUNS      12 new weapons (zombies Mystery Crate + multiplayer classes)
//   CAMOS     12 new camos, including animated ones
//   ATTACH    13 new attachments with their own stats
//   CARS      drive the cars: F to get in / out, WASD, Space handbrake, C changes seat,
//             H for the chase camera. 4 seats each; passengers can shoot out of the windows.
//             Run zombies and soldiers over, crash, set them on fire, blow them up.
//   BATTLE ROYALE   ?map=farm&mode=mp&br=1 : a map 4x bigger, 19 bots, one life,
//             parachute drop, loot with rarities, armor and medkits, a closing storm.
// ============================================================================
(function(){
if(/noplus/.test(location.search))return;
if(typeof THREE==='undefined'||typeof WEAPONS==='undefined')return;
const X2=window.PLUS2={};
const rr=(a,b)=>a+Math.random()*(b-a);
const $$=id=>document.getElementById(id);

// =================================================================== NEW GUNS
// model: which existing gun body to build on; camo: the factory finish it ships with
const NEWG={
  banshee:{name:'Banshee SMG',dmg:50,rpm:1000,auto:true,mag:32,reserve:256,reload:1.9,spread:.026,pellets:1,cost:0,kind:'smg',papName:'Wailing Banshee',model:'mp7',camo:'carbon',lv:3,slot:'p'},
  nomad:{name:'Nomad 545',dmg:80,rpm:690,auto:true,mag:30,reserve:240,reload:2.2,spread:.017,pellets:1,cost:0,kind:'ar',papName:'Nomad Warlord',model:'hk433',camo:'desertstorm',lv:5,slot:'p'},
  grizzly:{name:'Grizzly .50 BR',dmg:150,rpm:330,auto:false,mag:15,reserve:120,reload:2.6,spread:.009,pellets:1,pierce:2,cost:0,kind:'ar',papName:'Kodiak King',model:'fal',camo:'hazard',lv:9,slot:'p'},
  reaper:{name:'Reaper .408',dmg:720,rpm:40,auto:false,mag:5,reserve:30,reload:3.4,spread:.0015,pellets:1,pierce:5,cost:0,kind:'sniper',papName:'Grim Reaper',papExtra:{explosive:2.4},model:'l115',camo:'arctic',lv:12,slot:'p'},
  hammer:{name:'Hammerhead Slug',dmg:240,rpm:150,auto:false,mag:8,reserve:48,reload:2.8,spread:.012,pellets:1,pierce:2,cost:0,kind:'shotgun',papName:'Sledgehammer',model:'saiga12',camo:'lava',lv:7,slot:'p'},
  tempest:{name:'Tempest Auto-Shotty',dmg:34,rpm:420,auto:true,mag:24,reserve:120,reload:2.9,spread:.09,pellets:7,cost:0,kind:'shotgun',papName:'Hurricane',model:'aa12',camo:'neon',lv:15,slot:'p'},
  wraith:{name:'Wraith DMR',dmg:260,rpm:220,auto:false,mag:12,reserve:72,reload:2.5,spread:.004,pellets:1,pierce:2,cost:0,kind:'sniper',irons:false,papName:'Phantom Wraith',model:'svd',camo:'galaxy',lv:11,slot:'p'},
  mantis:{name:'Mantis PDW',dmg:42,rpm:1200,auto:true,mag:45,reserve:270,reload:2.1,spread:.032,pellets:1,cost:0,kind:'smg',papName:'Praying Mantis',model:'p90',camo:'toxic',lv:6,slot:'p'},
  goliath:{name:'Goliath HMG',dmg:115,rpm:520,auto:true,mag:80,reserve:320,reload:5.2,spread:.03,pellets:1,pierce:2,cost:0,kind:'lmg',papName:'Titanomachy',model:'mg34',camo:'urban',lv:14,slot:'p'},
  hornet2:{name:'Wasp Machine Pistol',dmg:36,rpm:1250,auto:true,mag:22,reserve:176,reload:1.4,spread:.034,pellets:1,cost:0,kind:'pistol',papName:'Killer Wasp',model:'glock18',camo:'neon',lv:4,slot:'s'},
  magnum:{name:'Judge .454',dmg:300,rpm:130,auto:false,mag:5,reserve:40,reload:2.6,spread:.007,pellets:1,pierce:2,cost:0,kind:'revolver',papName:'Executioner',papExtra:{explosive:1.6},model:'deagle',camo:'chrome',lv:8,slot:'s'},
  lancet:{name:'Lancet Railgun',dmg:1100,rpm:55,auto:false,mag:4,reserve:32,reload:3.2,spread:.001,pellets:1,pierce:10,cost:0,kind:'sniper',papName:'Lancet Overload',papExtra:{explosive:2.8,mag:8},model:'l115',camo:'plasma',lv:20,slot:'p',box:1}};
for(const id in NEWG){const g=NEWG[id];WEAPONS[id]=Object.assign({},g);delete WEAPONS[id].slot;delete WEAPONS[id].lv}
try{for(const id in NEWG){const g=NEWG[id];if(typeof BOX_POOL!=='undefined')BOX_POOL.push([id,g.box||2]);if(typeof GUN_LV!=='undefined')GUN_LV[id]=g.lv;
  if(g.slot==='p'&&typeof PRIMARIES!=='undefined')PRIMARIES.push(id);if(g.slot==='s'&&typeof SECONDARIES!=='undefined')SECONDARIES.push(id)}}catch(e){console.warn('plus2 guns',e)}

// the class editor's gun picker: put each new gun in its category
try{if(typeof WCATS!=='undefined'){const cat={ar:'Assault Rifles',smg:'SMGs',lmg:'LMGs',sniper:'Marksman & Snipers',shotgun:'Shotguns'};
  for(const id in NEWG){const g=NEWG[id];if(g.slot!=='p')continue;const row=WCATS.find(r=>r[0]===cat[g.kind]);if(row&&!row[1].includes(id))row[1].push(id)}}}catch(e){}
// =================================================================== NEW ATTACHMENTS
// vis: which existing attachment model to draw for it
const NEWA={
  optic:{prism:{name:'Prism 2.5x',zoom:.6,ret:'holo',adsMul:.95,vis:'hybrid',lv:7},mini:{name:'Mini Red Dot',zoom:.82,ret:'dot',adsMul:1.06,vis:'reddot',lv:3}},
  muzzle:{monolith:{name:'Monolithic Suppressor',quiet:true,rangeMul:1.12,adsMul:.9,vis:'suppressor',lv:20},flashguard:{name:'Flashguard',hideFlash:true,recoilMul:.82,vis:'hider',lv:6}},
  barrel:{heavy:{name:'Heavy Barrel',rangeMul:1.45,spreadMul:.85,mobMul:.92,adsMul:.85,vis:'long',lv:14},carbon:{name:'Carbon Barrel',rangeMul:.95,mobMul:1.1,adsMul:1.1,vis:'short',lv:8}},
  under:{handstop:{name:'Hand Stop',recoilMul:.9,adsMul:1.08,vis:'grip',lv:4}},
  mag:{belt:{name:'Belt Box',magMul:2.5,reloadMul:1.6,mobMul:.9,vis:'drum',lv:17},quad:{name:'Quad Stack Mag',magMul:1.75,reloadMul:1.2,vis:'ext',lv:12}},
  stock:{skeleton:{name:'Skeleton Stock',mobMul:1.05,adsMul:1.1,recoilMul:1.1,lv:7}},
  ammo:{ap:{name:'Armor Piercing',dmgMul:1.1,rangeMul:1.05,lv:10},match:{name:'Match Grade',spreadMul:.72,lv:13},incend:{name:'Incendiary',dmgMul:1.06,burn:1,lv:16}}};
const VIS={};
try{for(const sl in NEWA)for(const k in NEWA[sl]){const a=NEWA[sl][k];if(!ATT[sl])continue;ATT[sl][k]=a;if(a.vis)VIS[sl+':'+k]=a.vis;if(typeof ATT_LV!=='undefined'){ATT_LV[sl]=ATT_LV[sl]||{};ATT_LV[sl][k]=a.lv}}}catch(e){console.warn('plus2 att',e)}

// =================================================================== NEW CAMOS
const ct=(draw)=>camoTex(draw);
const NEWC={
  carbon:{name:'Carbon Fiber',req:{k:15},tex:()=>ct(g=>{for(let y=0;y<64;y+=4)for(let x=0;x<64;x+=4){const a=((x+y)/4)%2;g.fillStyle=a?'#1a1a1c':'#2c2c30';g.fillRect(x,y,4,4);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x,y,a?4:1,a?1:4)}})},
  desertstorm:{name:'Desert Storm',req:{k:20},tex:()=>ct(g=>{g.fillStyle='#c8b080';g.fillRect(0,0,64,64);for(const c of['#a08a5a','#7a6040','#e0d0a8'])for(let i=0;i<14;i++){g.fillStyle=c;g.beginPath();g.ellipse(rnd(0,64),rnd(0,64),rnd(3,9),rnd(2,5),rnd(0,3),0,7);g.fill()}})},
  hazard:{name:'Hazard',req:{k:40},tex:()=>ct(g=>{g.fillStyle='#e8c020';g.fillRect(0,0,64,64);g.fillStyle='#151515';for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+8,0);g.lineTo(i+8-64,64);g.lineTo(i-64,64);g.fill()}})},
  arctic:{name:'Arctic Splinter',req:{k:30},tex:()=>ct(g=>{g.fillStyle='#e4ecf2';g.fillRect(0,0,64,64);for(const c of['#9aa8b4','#5a6874','#c4d0da'])for(let i=0;i<10;i++){g.fillStyle=c;g.beginPath();const x=rnd(0,64),y=rnd(0,64);g.moveTo(x,y);g.lineTo(x+rnd(-14,14),y+rnd(-5,5));g.lineTo(x+rnd(-6,6),y+rnd(6,14));g.fill()}})},
  lava:{name:'Molten Lava',req:{k:60,h:20},animated:1,tex:()=>ct(g=>{g.fillStyle='#1a0a06';g.fillRect(0,0,64,64);g.strokeStyle='#ff5a10';g.lineWidth=2.5;for(let i=0;i<10;i++){g.beginPath();let x=rnd(0,64),y=rnd(0,64);g.moveTo(x,y);for(let k=0;k<4;k++){x+=rnd(-12,12);y+=rnd(-12,12);g.lineTo(x,y)}g.stroke()}g.strokeStyle='#ffd040';g.lineWidth=1;g.stroke()}),emis:0xff5010},
  neon:{name:'Neon Grid',req:{k:75},animated:1,tex:()=>ct(g=>{g.fillStyle='#0a0418';g.fillRect(0,0,64,64);g.strokeStyle='#ff2ad8';g.lineWidth=1.5;for(let i=0;i<=64;i+=8){g.beginPath();g.moveTo(i,0);g.lineTo(i,64);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(64,i);g.stroke()}g.fillStyle='#30f0ff';for(let i=0;i<10;i++)g.fillRect((rnd(0,8)|0)*8-1,(rnd(0,8)|0)*8-1,3,3)}),emis:0xff40e0},
  galaxy:{name:'Galaxy',req:{k:120,h:40},animated:1,tex:()=>ct(g=>{const gr=g.createLinearGradient(0,0,64,64);gr.addColorStop(0,'#120830');gr.addColorStop(.5,'#3a1060');gr.addColorStop(1,'#0a2050');g.fillStyle=gr;g.fillRect(0,0,64,64);for(let i=0;i<60;i++){g.fillStyle=Math.random()<.2?'#ffd0ff':'#ffffff';g.fillRect(rnd(0,64),rnd(0,64),Math.random()<.15?2:1,Math.random()<.15?2:1)}}),emis:0x6a40c0},
  toxic:{name:'Toxic Waste',req:{k:45},tex:()=>ct(g=>{g.fillStyle='#1a2a10';g.fillRect(0,0,64,64);for(let i=0;i<16;i++){g.fillStyle=pick(['#7aff30','#4ac020','#b8ff60']);g.beginPath();g.arc(rnd(0,64),rnd(0,64),rnd(2,8),0,7);g.fill()}}),emis:0x40a010},
  urban:{name:'Urban Digital',req:{k:25},tex:()=>ct(g=>{for(let y=0;y<64;y+=4)for(let x=0;x<64;x+=4){g.fillStyle=pick(['#3a3c40','#6a6c70','#9a9ca0','#2a2a2c']);g.fillRect(x,y,4,4)}})},
  chrome:{name:'Mirror Chrome',req:{k:90},mat:()=>new THREE.MeshStandardMaterial({color:0xeef2f6,roughness:.04,metalness:1})},
  plasma:{name:'Plasma Core',req:{k:150,h:60},animated:1,tex:()=>ct(g=>{g.fillStyle='#04101a';g.fillRect(0,0,64,64);g.strokeStyle='#30c8ff';for(let i=0;i<7;i++){g.lineWidth=rnd(1,3);g.beginPath();let x=0,y=rnd(0,64);g.moveTo(x,y);while(x<64){x+=rnd(4,10);y+=rnd(-8,8);g.lineTo(x,y)}g.stroke()}}),emis:0x30a8ff},
  bloodmoon:{name:'Blood Moon',req:{k:200,h:80},animated:1,tex:()=>ct(g=>{g.fillStyle='#200404';g.fillRect(0,0,64,64);const gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'#ff4020');gr.addColorStop(.4,'#a01010');gr.addColorStop(1,'rgba(40,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);g.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<8;i++){g.beginPath();g.arc(rnd(10,54),rnd(10,54),rnd(2,6),0,7);g.fill()}}),emis:0xc02010}};
const ANIM=[];
try{for(const id in NEWC){const c=NEWC[id];CAMOS[id]=c;if(c.emis&&c.tex){const base=c.tex;c.mat=()=>{const m=new THREE.MeshStandardMaterial({map:base(),roughness:.4,metalness:.3,emissive:c.emis,emissiveIntensity:.35});if(c.animated){m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;ANIM.push(m)}return m}}}}catch(e){console.warn('plus2 camos',e)}

// guns built from another gun's body, with its factory camo and new attachment looks
const _buildGun=buildGun;
buildGun=function(id,pap,arms,att,camo){const n=NEWG[id];let a2=att;
  if(att){a2={};for(const k in att)a2[k]=VIS[k+':'+att[k]]||att[k]}
  if(!n)return _buildGun(id,pap,arms,a2,camo);
  const g=_buildGun(n.model,pap,arms,a2,camo||(CAMOS[n.camo]?n.camo:undefined));g.userData.plusId=id;return g};

// =================================================================== CARS
const CARS=[];X2.CARS=CARS;
const SEATS={sedan:[[-.5,-.4],[-.5,.4],[-1.35,-.4],[-1.35,.4]],pickup:[[-.25,-.45],[-.25,.45],[-1.5,-.5],[-1.5,.5]],van:[[1.05,-.45],[1.05,.45],[-.2,-.45],[-.2,.45]]};
const EYE={sedan:1.24,pickup:1.48,van:1.72},REAR_EYE={sedan:1.18,pickup:1.95,van:1.72};
const SPEC={sedan:{L:4.4,W:1.85,max:31,acc:10,grip:9},pickup:{L:5.4,W:2.05,max:27,acc:8.5,grip:8},van:{L:5.2,W:2.1,max:23,acc:7,grip:7.5}};
const CAR_COL=[0xb81c1c,0x1c3aa8,0xe8e8e8,0x141414,0x2a6a3a,0xd8a020,0x6a6a72,0x3a1a5a,0xe86a10];
const _p=new THREE.Vector3();
function carMesh(kind,col){const s=SPEC[kind];let m;if(X2.meshFor&&X2.meshFor[kind]){m=X2.meshFor[kind](col);m.userData.tail=m.userData.tail||null;return m}
  try{if(typeof realVehicle==='function'&&REALISM)m=realVehicle(kind,col,s.L,s.W)}catch(e){m=null}
  if(!m){m=new THREE.Group();const paint=new THREE.MeshStandardMaterial({color:col,roughness:.25,metalness:.6}),glass=new THREE.MeshStandardMaterial({color:0x10161c,roughness:.05,metalness:.8,transparent:true,opacity:.6}),tyre=new THREE.MeshStandardMaterial({color:0x111111,roughness:.9});
    const bx=(sx,sy,sz,x,y,z,mt)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mt);b.position.set(x,y,z);m.add(b);return b};
    bx(s.L,.62,s.W,0,.62,0,paint);bx(s.L*.5,.5,s.W*.92,-s.L*.08,1.18,0,glass);bx(s.L*.5,.06,s.W*.9,-s.L*.08,1.45,0,paint);
    for(const sx of[-1,1])for(const sz of[-1,1]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.26,16),tyre);w.rotation.x=Math.PI/2;w.position.set(sx*s.L*.32,.36,sz*s.W*.47);m.add(w)}}
  m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  // tail lights that glow when you brake, a headlight beam at night
  const tl=new THREE.MeshStandardMaterial({color:0x400000,emissive:0xff1010,emissiveIntensity:.15});
  for(const sz of[-1,1]){const t=new THREE.Mesh(new THREE.BoxGeometry(.04,.12,.26),tl);t.position.set(-s.L/2-.01,kind==='van'?1.3:.82,sz*(s.W/2-.3));m.add(t)}
  m.userData.tail=tl;return m}
// find a free parking spot: a 6 x 3 block of open ground, never cutting a path off
function parkSpot(len,wid,tries){const g=grid[0],start=mapStart(),reach=reachSet(g,start);
  for(let t=0;t<tries;t++){const ax=Math.random()<.5,w=ax?len:wid,d=ax?wid:len,x0=2+((Math.random()*(W-w-4))|0),z0=2+((Math.random()*(D-d-4))|0);
    let ok=true;for(let x=x0-1;x<=x0+w&&ok;x++)for(let z=z0-1;z<=z0+d;z++){if(g[x+z*W]!==0||!reach[x+z*W]){ok=false;break}}if(!ok)continue;
    if(Math.hypot(x0+w/2-start[0],z0+d/2-start[1])<5)continue;if(CARS.some(c=>Math.hypot(c.x-(x0+w/2),c.z-(z0+d/2))<8))continue;
    if(typeof items!=='undefined'&&items.some(it=>Math.abs(it.x-(x0+w/2))<w&&Math.abs(it.z-(z0+d/2))<d))continue;
    // face the way with the most open road in front, so you never have to reverse out of a wall
    const cx=x0+w/2,cz=z0+d/2,cand=ax?[0,Math.PI]:[Math.PI/2,-Math.PI/2];let bh=cand[0],bf=-1;
    for(const h of cand){const fx=Math.cos(h),fz=-Math.sin(h);let free=0;for(let k=1;k<=8;k++){const px=Math.floor(cx+fx*(len/2+k)),pz=Math.floor(cz+fz*(len/2+k));if(px<0||pz<0||px>=W||pz>=D||g[px+pz*W])break;free++}if(free>bf){bf=free;bh=h}}
    return{x:cx,z:cz,h:bh}}return null}
function spawnCar(kind,x,z,h,col){const s=SPEC[kind];const m=carMesh(kind,col==null?pick(CAR_COL):col);scene.add(m);
  const c={kind,s,m,x,z,h,vx:0,vz:0,steer:0,hp:kind==='van'?260:200,maxHp:kind==='van'?260:200,seats:SEATS[kind].map(()=>null),cells:[],dead:false,fireT:0,smokeT:0,brake:0,bounce:0,roll:0,pitch:0};
  CARS.push(c);placeCar(c);park(c);return c}
function placeCar(c){c.m.position.set(c.x,surf(0)+c.bounce,c.z);c.m.rotation.set(c.roll,c.h,c.pitch,'YXZ')}
const fwd=c=>[Math.cos(c.h),-Math.sin(c.h)],rgt=c=>[Math.sin(c.h),Math.cos(c.h)];
function corners(c,x,z,h,pad=0){const f=[Math.cos(h),-Math.sin(h)],r=[Math.sin(h),Math.cos(h)],hl=c.s.L/2+pad,hw=c.s.W/2+pad,o=[];
  for(const a of[-1,-.33,.33,1])for(const b of[-1,1])o.push([x+f[0]*hl*a+r[0]*hw*b,z+f[1]*hl*a+r[1]*hw*b]);o.push([x+f[0]*hl,z+f[1]*hl],[x-f[0]*hl,z-f[1]*hl]);return o}
// a parked car is solid: you can't walk through it and bullets stop on it
function park(c){unpark(c);const g=grid[0];for(const[px,pz]of corners(c,c.x,c.z,c.h,-.25)){const cx=Math.floor(px),cz=Math.floor(pz),i=cx+cz*W;if(cx<0||cz<0||cx>=W||cz>=D)continue;if(g[i]===0){g[i]=T.CAR;setH(0,cx,cz,1.5);c.cells.push(i)}}}
function unpark(c){const g=grid[0];for(const i of c.cells)if(g[i]===T.CAR){g[i]=0;setH(0,i%W,(i/W)|0,0)}c.cells=[]}
function carBlocked(c,x,z,h){const S=surf(0);for(const[px,pz]of corners(c,x,z,h)){const cx=Math.floor(px),cz=Math.floor(pz);if(cx<1||cz<1||cx>=W-1||cz>=D-1)return true;const t=grid[0][cx+cz*W];
    if(!t||t===T.BARRIER&&false)continue;if(t===T.CAR&&c.cells.includes(cx+cz*W))continue;if(t===T.WATER)continue;if(pointSolid(0,px,S+.45,pz))return true}
  for(const o of CARS)if(o!==c&&!o.gone&&Math.hypot(o.x-x,o.z-z)<(c.s.L+o.s.L)*.42&&Math.hypot(o.x-x,o.z-z)<3.2)return o;return false}
// ---- riding
const RIDE={car:null,seat:-1,chase:false,look:0,lastH:0};X2.RIDE=RIDE;
function seatWorld(c,i){const sp=SEATS[c.kind][i],f=fwd(c),r=rgt(c);return[c.x+f[0]*sp[0]+r[0]*sp[1],c.z+f[1]*sp[0]+r[1]*sp[1]]}
function nearestCar(){let best=null,bd=3.2;for(const c of CARS){if(c.dead||c.gone)continue;const d=Math.hypot(c.x-P.x,c.z-P.z)-c.s.L*.3;if(d<bd){bd=d;best=c}}return best}
function enterCar(c,seat){if(seat==null){seat=c.seats.findIndex(s=>s==null);if(seat<0){toast('This car is full');return}}
  if(c.seats[seat]&&c.seats[seat]!=='you')return;if(RIDE.car)RIDE.car.seats[RIDE.seat]=null;
  RIDE.car=c;RIDE.seat=seat;c.seats[seat]='you';unpark(c);RIDE.lastH=c.h;P.ads=false;P.slideT=0;P.crouchLock=false;
  sfxDoor();showHint();if(seat===0)toast('Driving: W/S gas and brake, A/D steer, Space handbrake, H chase camera, C change seat, F get out');else toast('Passenger: you can shoot out of the window. C change seat, F get out');
  // your squad climbs in with you
  try{if(typeof SQ!=='undefined'&&SQ.on)for(const m of SQ.bots){if(m.dead)continue;const s=c.seats.findIndex(x=>x==null);if(s<0)break;if(Math.hypot(m.x-c.x,m.z-c.z)<14){c.seats[s]=m;m.inCar=c}}}catch(e){}}
function exitCar(){const c=RIDE.car;if(!c)return;const sp=Math.hypot(c.vx,c.vz);c.seats[RIDE.seat]=null;const r=rgt(c),side=SEATS[c.kind][RIDE.seat][1]<0?-1:1;
  let ex=c.x+r[0]*side*(c.s.W/2+.7),ez=c.z+r[1]*side*(c.s.W/2+.7);if(blocked(0,ex,ez,.3,surf(0),false)){ex=c.x-r[0]*side*(c.s.W/2+.7);ez=c.z-r[1]*side*(c.s.W/2+.7)}
  if(blocked(0,ex,ez,.3,surf(0),false)){const f=fwd(c);ex=c.x-f[0]*(c.s.L/2+.8);ez=c.z-f[1]*(c.s.L/2+.8)}
  P.x=ex;P.z=ez;P.y=surf(0);P.vx=c.vx*.5;P.vz=c.vz*.5;P.vy=0;RIDE.car=null;RIDE.seat=-1;sfxDoor();
  if(sp>9)hurt(Math.min(60,(sp-9)*4));
  if(!c.seats.some(s=>s==='you'||s&&s.isBR)){for(let i=0;i<c.seats.length;i++){const m=c.seats[i];if(m&&m!=='you'){m.inCar=null;c.seats[i]=null}}}hideHint()}
function cycleSeat(){const c=RIDE.car;if(!c)return;for(let k=1;k<=c.seats.length;k++){const s=(RIDE.seat+k)%c.seats.length;if(c.seats[s]==null){c.seats[RIDE.seat]=null;c.seats[s]='you';RIDE.seat=s;toast(s===0?'Driver seat':'Passenger seat '+s);return}}toast('No free seat')}
const _interact=interact;
interact=function(){if(state!=='play')return _interact.apply(this,arguments);try{if(RIDE.car){exitCar();return}if(!P.mpDead){const c=nearestCar();if(c&&!nearBuy()){enterCar(c);return}}}catch(e){console.warn(e)}return _interact.apply(this,arguments)};
function nearBuy(){if(typeof items==='undefined')return false;for(const it of items){if((it.f||0)!==P.floor)continue;if(Math.hypot((it.ix||it.x+.5)-P.x,(it.iz||it.z+.5)-P.z)<1.8)return true}return false}
addEventListener('keydown',e=>{if(state!=='play'||!RIDE.car)return;if(e.code==='KeyC'&&!e.repeat){cycleSeat();e.stopPropagation()}if(e.code==='KeyH'&&!e.repeat)RIDE.chase=!RIDE.chase},true);
// ---- sounds: an engine that revs with speed, crashes, doors, horn
const ENG={on:false};
function engInit(){if(ENG.on||!AC)return;try{const o1=AC.createOscillator(),o2=AC.createOscillator(),f=AC.createBiquadFilter(),g=AC.createGain();o1.type='sawtooth';o2.type='square';o1.frequency.value=40;o2.frequency.value=20;f.type='lowpass';f.frequency.value=400;f.Q.value=4;g.gain.value=0;
  const g2=AC.createGain();g2.gain.value=.35;o2.connect(g2);g2.connect(f);o1.connect(f);f.connect(g);g.connect(typeof master!=='undefined'&&master?master:AC.destination);o1.start();o2.start();Object.assign(ENG,{on:true,o1,o2,f,g})}catch(e){}}
function engUpdate(rev,load,on){if(!ENG.on){if(on)engInit();if(!ENG.on)return}const t=AC.currentTime;ENG.g.gain.setTargetAtTime(on?.05+load*.05:0,t,.08);const fq=38+rev*150;ENG.o1.frequency.setTargetAtTime(fq,t,.05);ENG.o2.frequency.setTargetAtTime(fq/2,t,.05);ENG.f.frequency.setTargetAtTime(300+rev*1400+load*600,t,.05)}
function sfxDoor(){try{sNoise(.08,1200,.18,'lowpass');later(.09,()=>sNoise(.06,600,.22,'lowpass'))}catch(e){}}
function sfxCrash(v){try{sNoise(.35+v*.02,900,Math.min(.6,.15+v*.03),'lowpass');sNoise(.15,4000,Math.min(.3,v*.02),'highpass');shake=Math.min(1.2,shake+v*.04)}catch(e){}}
// ---- the hint at the bottom of the screen
const hint=document.createElement('div');hint.style.cssText='position:fixed;left:50%;bottom:22%;transform:translateX(-50%);color:#fff;font:600 15px system-ui,sans-serif;text-shadow:0 2px 4px #000;pointer-events:none;z-index:30;display:none;text-align:center';document.body.appendChild(hint);
const speedo=document.createElement('div');speedo.style.cssText='position:fixed;right:28px;bottom:150px;color:#fff;font:700 34px system-ui,sans-serif;text-shadow:0 2px 6px #000;pointer-events:none;z-index:30;display:none;text-align:right';document.body.appendChild(speedo);
function showHint(){}function hideHint(){hint.style.display='none';speedo.style.display='none'}
// ---- driving physics (a bicycle model with tyre grip, drift on the handbrake, weight that bounces and leans)
function driveCar(c,dt,inp){const s=c.s,f=fwd(c),r=rgt(c);let vF=c.vx*f[0]+c.vz*f[1],vL=c.vx*r[0]+c.vz*r[1];
  const thr=inp.w?1:0,brk=inp.s?1:0,st=(inp.a?1:0)-(inp.d?1:0),hb=inp.space;
  const steerMax=.62*(1-Math.min(.55,Math.abs(vF)/s.max*.6));c.steer+=(st*steerMax-c.steer)*Math.min(1,dt*(st?5:8));
  if(thr)vF+=(vF<-.5?s.acc*2.2:s.acc*(1-Math.max(0,vF)/s.max))*dt;
  if(brk){if(vF>.5)vF-=s.acc*2.4*dt;else vF-=s.acc*.7*dt;if(vF<-9)vF=-9}
  if(!thr&&!brk)vF*=Math.exp(-dt*.35);if(hb)vF*=Math.exp(-dt*1.6);
  const grip=hb?1.4:s.grip*(1-Math.min(.6,Math.abs(vF)/s.max*.4));vL*=Math.exp(-dt*grip);
  const yaw=vF*Math.tan(c.steer)/(s.L*.62)*(hb?1.35:1);c.h+=yaw*dt;
  const nf=fwd(c),nr=rgt(c);c.vx=nf[0]*vF+nr[0]*vL;c.vz=nf[1]*vF+nr[1]*vL;
  c.brake=brk&&vF>.5||hb?1:0;
  // weight shift: nose dips under braking, body rolls in corners
  c.pitch+=(((brk&&vF>1)?-.035:thr?.02:0)-c.pitch)*Math.min(1,dt*5);c.roll+=((-yaw*vF*.004)-c.roll)*Math.min(1,dt*5);c.roll=clamp(c.roll*(s.lean?1:1)+(s.lean?(-yaw*vF*.02-c.roll)*Math.min(1,dt*4):0),-(s.lean||.07),s.lean||.07);
  if(hb&&Math.abs(vL)>4&&Math.random()<.5){const b=[c.x-nf[0]*s.L*.4,c.z-nf[1]*s.L*.4];emit(b[0],surf(0)+.15,b[1],0xb0aaa0,2,1.2,.18,.9,-1)}
  return{vF,vL}}
function moveCar(c,dt){const nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;const hit=carBlocked(c,nx,nz,c.h);const sp=Math.hypot(c.vx,c.vz);
  if(!hit){c.x=nx;c.z=nz;return}
  // try sliding along the wall
  if(!carBlocked(c,nx,c.z,c.h)){c.x=nx;c.vz*=-.2}else if(!carBlocked(c,c.x,nz,c.h)){c.z=nz;c.vx*=-.2}
  else{if(sp>2.5){sfxCrash(sp);if(sp>7)carDamage(c,(sp-6)*6);if(hit&&hit.vx!=null){hit.vx+=c.vx*.6;hit.vz+=c.vz*.6;hit.awake=true}if(RIDE.car===c&&sp>13)hurt((sp-13)*3);c.bounce=.08}c.vx*=-.25;c.vz*=-.25}
  if(carBlocked(c,c.x,c.z,c.h)===true){// turned into a wall: undo the turn
    c.h=c.lastH==null?c.h:c.lastH}}
function carDamage(c,d){if(c.dead)return;c.hp-=d;if(c.hp<=0)carExplode(c)}
function carExplode(c){if(c.dead)return;c.dead=true;const x=c.x,z=c.z,y=surf(0)+1;explode(x,y,z,4.2,1100);try{const dp=Math.hypot(P.x-x,P.z-z);if(dp<5)hurt(Math.round(80*(1-dp/5)))}catch(e){}
  c.m.traverse(o=>{if(o.isMesh&&o.material&&!o.material.transparent){o.material=o.material.clone();o.material.color.multiplyScalar(.12);if(o.material.emissive)o.material.emissive.set(0)}});
  c.vx*=.2;c.vz*=.2;c.bounce=1.2;c.fireT=25;if(RIDE.car===c){exitCar();hurt(45)}for(let i=0;i<c.seats.length;i++){const m=c.seats[i];if(m&&m!=='you'){m.inCar=null;c.seats[i]=null}}park(c)}
// runs everything over: zombies, soldiers, loose props
function carHits(c,dt,driver){const sp=Math.hypot(c.vx,c.vz);if(sp<3)return;const f=fwd(c);
  for(const e of enemies){if(e.dead||e.f!==0||e.inCar)continue;if(e.type==='net')continue;const dx=e.x-c.x,dz=e.z-c.z;const lf=dx*f[0]+dz*f[1],ll=dx*f[1]*-1+dz*f[0];
    const rr2=e.type==='boss'?1.4:.45;if(Math.abs(lf)<c.s.L/2+rr2&&Math.abs(dx*Math.sin(c.h)+dz*Math.cos(c.h))<c.s.W/2+rr2){
      if(e._carHit&&now-e._carHit<.5)continue;e._carHit=now;const dmg=sp*sp*2.2;
      if(e.type==='boss'){damageEnemy(e,dmg*.5,false,'car');c.vx*=.4;c.vz*=.4;carDamage(c,sp*3);sfxCrash(sp);continue}
      // fling them
      const n=Math.hypot(dx,dz)||1;e.x+=dx/n*.8+c.vx*.06;e.z+=dz/n*.8+c.vz*.06;if(blocked(0,e.x,e.z,.3,surf(0),false)){e.x-=dx/n*.8+c.vx*.06;e.z-=dz/n*.8+c.vz*.06}
      if(driver)damageEnemy(e,dmg,false,'car');else if(e.type==='bot')damageBot(e,dmg,false,'car',BR_STORM);else damageEnemy(e,dmg,false,'car');
      emit(e.x,surf(0)+1,e.z,0x8a0a0a,10,3,.08,.6);try{PLUS&&PLUS.BLOOD&&PLUS.BLOOD.add(new THREE.Vector3(e.x,surf(0)+.003,e.z),new THREE.Vector3(0,1,0),0,1)}catch(_){}
      sfxCrash(sp*.5);c.vx*=.93;c.vz*=.93;carDamage(c,1.5)}}
  // loose props get punted
  try{if(PLUS&&PLUS.PH)for(const b of PLUS.PH.bodies){if(!b.alive)continue;const d=Math.hypot(b.x-c.x,b.z-c.z);if(d<c.s.L*.5){b.sleep=false;b.vx+=c.vx*.9+rr(-1,1);b.vz+=c.vz*.9+rr(-1,1);b.vy+=sp*.3;b.wx+=rr(-10,10);b.wz+=rr(-10,10)}}}catch(_){}}
function updCars(dt){const inp={w:keys.KeyW,s:keys.KeyS,a:keys.KeyA,d:keys.KeyD,space:keys.Space};
  for(const c of CARS){if(c.gone)continue;c.lastH=c.h;const driverMe=RIDE.car===c&&RIDE.seat===0;const sp0=Math.hypot(c.vx,c.vz);
    if(c.dead){c.fireT-=dt;if(c.fireT>0&&Math.random()<dt*14)emit(c.x+rr(-1,1),surf(0)+1.2,c.z+rr(-.7,.7),Math.random()<.5?0xff7020:0x2a2a2a,1,.8,.25,1.2,-2.5);
      if(c.bounce>0){c.bounce=Math.max(0,c.bounce-dt*2.5)}placeCar(c);continue}
    let moving=sp0>.05||driverMe||c.awake;
    if(driverMe){driveCar(c,dt,inp)}else if(c.botDriver){driveCar(c,dt,c.botDriver.inp||{})}else{const k=Math.exp(-dt*2.5);c.vx*=k;c.vz*=k;c.steer*=k;c.brake=0;if(sp0<.08){c.vx=c.vz=0;if(c.awake){c.awake=false;park(c)}}}
    if(moving){if(!c.cells.length||driverMe||c.botDriver){}else unpark(c);moveCar(c,dt);carHits(c,dt,driverMe)}
    c.bounce=Math.max(0,c.bounce-dt*.6);const sp=Math.hypot(c.vx,c.vz);const bob=Math.sin(now*14)*.006*Math.min(1,sp/10);
    c.m.position.set(c.x,surf(0)+c.bounce*.3+bob,c.z);c.m.rotation.set(0,c.h,0);c.m.rotateX(c.roll);c.m.rotateZ(c.pitch);
    if(c.m.userData.tail)c.m.userData.tail.emissiveIntensity=c.brake?2.2:.15;
    if(c.hp<c.maxHp*.35&&Math.random()<dt*8){const f=fwd(c);emit(c.x+f[0]*c.s.L*.4,surf(0)+1.1,c.z+f[1]*c.s.L*.4,c.hp<c.maxHp*.15?0xff6020:0x3a3a3a,1,.6,.22,1.1,-2)}
    if(c.hp<c.maxHp*.15){c.burnT=(c.burnT||0)+dt;if(c.burnT>8)carExplode(c)}
    if(driverMe){engUpdate(Math.min(1,sp/c.s.max),inp.w?1:0,true)}
    if(!driverMe&&!c.botDriver&&sp<.08&&!c.cells.length&&!c.dead&&!c.seats.some(Boolean))park(c)}
  if(!RIDE.car||RIDE.seat!==0)engUpdate(0,0,false);
  // carried passengers (your squad) sit in their seats
  for(const c of CARS)for(let i=0;i<c.seats.length;i++){const m=c.seats[i];if(!m||m==='you')continue;if(m.dead){c.seats[i]=null;m.inCar=null;continue}const[sx,sz]=seatWorld(c,i);m.x=sx;m.z=sz;if(m.mesh){m.mesh.position.set(sx,surf(0)+.35,sz);m.mesh.rotation.y=c.h+Math.PI/2}}
  // HUD
  const c=RIDE.car;if(c){speedo.style.display='block';const kmh=Math.round(Math.hypot(c.vx,c.vz)*3.6);speedo.innerHTML=(RIDE.seat===0?`${kmh}<span style="font-size:14px"> km/h</span><br>`:'')+`<span style="font-size:13px;opacity:.8">${c.kind.toUpperCase()} &middot; ${Math.max(0,Math.round(c.hp/c.maxHp*100))}% &middot; seat ${RIDE.seat+1}/${c.seats.length}</span>`;hint.style.display='none'}
  else{speedo.style.display='none';const n=state==='play'&&!P.mpDead?nearestCar():null;if(n&&!nearBuy()){hint.style.display='block';hint.textContent=n.dead?'Wrecked':`Press F to ${n.seats[0]==null?'drive':'ride in'} the ${n.kind}  (${n.seats.filter(s=>s==null).length} seats free)`;if(n.dead)hint.style.display='none'}else hint.style.display='none'}}
// you in the car: the camera sits in your seat (or behind the car)
const _updatePlayer=updatePlayer;
updatePlayer=function(dt){const c=RIDE.car;if(!c||P.mpDead){return _updatePlayer.apply(this,arguments)}
  if(c.dead||c.gone){exitCar();return _updatePlayer.apply(this,arguments)}
  if(RIDE.seat===0)P.trigger=false;
  const dh=c.h-RIDE.lastH;RIDE.lastH=c.h;P.yaw+=dh;   // turning the car turns your view with it
  const[sx,sz]=seatWorld(c,RIDE.seat);const eye=RIDE.seat<2?EYE[c.kind]:REAR_EYE[c.kind];
  P.x=sx;P.z=sz;P.eyeH=eye;P.y=surf(0)+c.bounce*.3;P.vx=0;P.vz=0;P.vy=0;P.onGround=true;P.crouchLock=P.holdCrouch=false;P.slideT=0;P.crouched=false;
  if(now-P.lastHit>3.5&&P.hp<P.maxHp)P.hp=Math.min(P.maxHp,P.hp+45*dt);
  camUpdate(dt);camera.position.y=surf(0)+eye+c.bounce*.3;
  if(RIDE.chase){const b=-Math.sin(P.yaw),d=-Math.cos(P.yaw);_p.set(c.x-b*7.5,surf(0)+3.2,c.z-d*7.5);
    // keep the chase camera out of walls
    const S0=surf(0),clear=(px,py,pz)=>{const n=24;for(let i=1;i<=n;i++){const k=i/n;if(pointSolid(0,c.x+(px-c.x)*k,S0+1.2+(py-S0-1.2)*k,c.z+(pz-c.z)*k))return false}return true};
    for(let t=1;t>.15;t-=.08){const px=c.x-b*7.5*t,pz=c.z-d*7.5*t,py=S0+.9+2.3*t;_p.set(px,py,pz);if(clear(px,py,pz))break}
    camera.position.copy(_p);camera.lookAt(c.x,surf(0)+1.2,c.z)}}
// the gun is hidden while you drive
const _updateViewModel=typeof updateViewModel==='function'?updateViewModel:null;
if(_updateViewModel)updateViewModel=function(dt){const r=_updateViewModel.apply(this,arguments);try{if(typeof gunScene!=='undefined'&&gunScene)gunScene.visible=!(RIDE.car&&(RIDE.seat===0||RIDE.chase))}catch(e){}return r};
// bullets and explosions damage cars
const _explode2=explode;
explode=function(x,y,z,r,dmg){const o=_explode2.apply(this,arguments);try{for(const c of CARS){if(c.dead||c.gone)continue;const d=Math.hypot(c.x-x,c.z-z);if(d<r+2.2){carDamage(c,(dmg||300)*.25*(1-d/(r+2.2)));const n=d||1;if(!c.seats.some(Boolean)){c.vx+=(c.x-x)/n*4;c.vz+=(c.z-z)/n*4;c.awake=true}}}}catch(e){}return o};
const _getHits2=getHits;
getHits=function(o,d,maxT){const hs=_getHits2(o,d,maxT);try{if(X2._rec&&CARS.length){const S=surf(0);for(const c of CARS){if(c.dead||c.gone||RIDE.car===c)continue;const t=rayCar(o,d,c,S);if(t>=0&&t<maxT&&(!hs.length||t<hs[0].t)){X2._rec.push(c)}}}}catch(e){}return hs};
function rayCar(o,d,c,S){// ray against the car's box in the car's own frame
  const f=fwd(c),r=rgt(c);const ox=o.x-c.x,oz=o.z-c.z;const lo={x:ox*f[0]+oz*f[1],y:o.y-S,z:ox*r[0]+oz*r[1]},ld={x:d.x*f[0]+d.z*f[1],y:d.y,z:d.x*r[0]+d.z*r[1]};
  return rayBox(lo,ld,-c.s.L/2,0,-c.s.W/2,c.s.L/2,c.kind==='van'?2.3:1.5,c.s.W/2)}
const _fire2=fire;
fire=function(){X2._rec=[];const r=_fire2.apply(this,arguments);const hit=X2._rec;X2._rec=null;try{const w=curGun(),d=w&&def(w);for(const c of hit){carDamage(c,(d&&d.dmg||40)*.12);if(Math.random()<.4)sNoise(.05,5000,.05,'highpass')}}catch(e){}return r};

// park cars on the open maps (zombies, multiplayer and battle royale)
function spawnCars(){if(!OPEN||MAP==='colosseum')return;const n=BRM()?18:MPM?5:4;
  for(let i=0;i<n;i++){const kind=i%5===4?'van':i%3===2?'pickup':'sedan',s=SPEC[kind];const sp=parkSpot(Math.ceil(s.L)+1,3,700);if(!sp)continue;spawnCar(kind,sp.x,sp.z,sp.h)}}

// =================================================================== BATTLE ROYALE
const BRM=()=>typeof BR!=='undefined'&&BR;X2.BRM=BRM;
const BR_STORM={name:'The Storm',team:'storm',kills:0,score:0,streakPts:0,lifeK:0,x:0,z:0,w:{name:'Storm'},type:'storm',usedStreak:new Proxy({},{get:()=>1})};
const BRS={on:false,alive:0,phase:0,t:0,cx:0,cz:0,r:0,r0:0,r1:0,tcx:0,tcz:0,shrinking:false,loot:[],placed:false,kills:0,over:false};X2.BRS=BRS;
// rarity: gun quality, attachments and camo
const RAR=[{n:'Common',c:'#b8b8b8',hex:0xb8b8b8,att:0},{n:'Uncommon',c:'#4ad04a',hex:0x4ad04a,att:1},{n:'Rare',c:'#3a8aff',hex:0x3a8aff,att:2},{n:'Epic',c:'#b04aff',hex:0xb04aff,att:3},{n:'Legendary',c:'#ffb020',hex:0xffb020,att:5}];
function rollRarity(){const r=Math.random();return r<.42?0:r<.7?1:r<.88?2:r<.97?3:4}
function randAtt(id,n){const att={};const kind=WEAPONS[id].kind;const slots=['optic','muzzle','barrel','laser','under','mag','reargrip','stock','ammo'].sort(()=>Math.random()-.5);
  for(const sl of slots){if(n<=0)break;const opts=Object.keys(ATT[sl]||{}).filter(k=>k!=='none'&&(!ATT[sl][k].sniper||kind==='sniper'));if(!opts.length)continue;att[sl]=pick(opts);n--}return att}
const LOOT_GUNS=['ar','m4a1','hk433','aug','asval','scarh','fal','m16','smg','mp7','vector','p90','ump45','mac10','lmg','pkm','sniper','svd','kar98k','l115','shotgun','m870','aa12','saiga12','revolver','deagle','banshee','nomad','grizzly','reaper','hammer','tempest','wraith','mantis','goliath','magnum','lancet'];
function makeLoot(x,z){const r=Math.random();let it;
  if(r<.62){const id=pick(LOOT_GUNS);const rar=id==='lancet'?4:rollRarity();it={kind:'gun',id,rar,att:RAR[rar].att?randAtt(id,RAR[rar].att):null,camo:rar>=3?pick(Object.keys(NEWC).concat(['gold','diamond','dragon'])):null}}
  else if(r<.8)it={kind:'armor',rar:Math.random()<.3?3:1};else if(r<.93)it={kind:'med',rar:Math.random()<.25?2:0};else it={kind:'ammo',rar:0};
  it.x=x;it.z=z;const g=new THREE.Group();g.position.set(x,surf(0),z);scene.add(g);it.g=g;
  const col=RAR[it.rar].hex;const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.3,3.2,10,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=1.6;g.add(beam);
  const pad=new THREE.Mesh(new THREE.RingGeometry(.32,.45,20),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));pad.rotation.x=-Math.PI/2;pad.position.y=.02;g.add(pad);
  let m;if(it.kind==='gun'){try{m=buildGun(it.id,false,false,it.att,it.camo||undefined);m.scale.setScalar(1.5)}catch(e){m=null}}
  if(!m){m=new THREE.Mesh(new THREE.BoxGeometry(.45,.3,.3),new THREE.MeshStandardMaterial({color:it.kind==='armor'?0x2a4a8a:it.kind==='med'?0xe8e8e8:0x6a6a3a,roughness:.5}));
    if(it.kind==='med'){const cr=new THREE.Mesh(new THREE.BoxGeometry(.46,.08,.08),new THREE.MeshBasicMaterial({color:0xd81a1a}));const cr2=cr.clone();cr2.rotation.y=Math.PI/2;cr2.scale.x=.6;m.add(cr,cr2)}}
  m.position.y=.75;g.add(m);it.m=m;BRS.loot.push(it);return it}
function lootName(it){if(it.kind==='gun')return`${RAR[it.rar].n} ${WEAPONS[it.id].name}`+(it.att?` (+${Object.keys(it.att).length} att)`:'');return it.kind==='armor'?(it.rar>=3?'Heavy Armor (150)':'Armor Plate (+50)'):it.kind==='med'?(it.rar>=2?'Med Kit (full)':'Bandages (+40)'):'Ammo Box'}
function takeLoot(it){if(it.kind==='gun'){const d0=def({id:it.id,pap:0,att:it.att});const w={id:it.id,pap:0,att:it.att?Object.assign({},it.att):null,camo:it.camo||undefined,mag:d0.mag,res:d0.mag*4};
    const has=P.guns.findIndex(g=>g.id===it.id);if(has>=0){P.guns[has]=w;P.cur=has}else if(P.guns.length<2){P.guns.push(w);P.cur=P.guns.length-1}else{// drop what you hold
      const old=P.guns[P.cur];P.guns[P.cur]=w;const dl=makeLoot(P.x+rr(-.5,.5),P.z+rr(-.5,.5));Object.assign(dl,{kind:'gun',id:old.id,att:old.att,camo:old.camo,rar:old._rar||0});rebuildLoot(dl)}
    w._rar=it.rar;try{if(w.camo&&typeof EQUIP!=='undefined'){}}catch(e){}P.reloadT=0;P.swapT=.4;if(typeof refreshGun==='function')refreshGun()}
  else if(it.kind==='armor'){P.armor=Math.min(150,(P.armor||0)+(it.rar>=3?150:50))}
  else if(it.kind==='med'){P.hp=Math.min(P.maxHp,P.hp+(it.rar>=2?100:40))}
  else{for(const g of P.guns){const d=def(g);g.res=Math.min(d.mag*8,(g.res||0)+d.mag*3)}}
  try{SFX.reload()}catch(e){}toast(lootName(it));scene.remove(it.g);BRS.loot.splice(BRS.loot.indexOf(it),1)}
function rebuildLoot(it){scene.remove(it.g);BRS.loot.splice(BRS.loot.indexOf(it),1);const n=makeLoot(it.x,it.z);Object.assign(n,{kind:it.kind,id:it.id,att:it.att,camo:it.camo,rar:it.rar});scene.remove(n.g);BRS.loot.pop();
  const k=makeLootExact(n);return k}
function makeLootExact(src){const x=src.x,z=src.z;const it=Object.assign({},src);const g=new THREE.Group();g.position.set(x,surf(0),z);scene.add(g);it.g=g;const col=RAR[it.rar].hex;
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.3,3.2,10,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=1.6;g.add(beam);
  let m=null;try{m=buildGun(it.id,false,false,it.att,it.camo||undefined);m.scale.setScalar(1.5)}catch(e){}if(!m)m=new THREE.Mesh(new THREE.BoxGeometry(.4,.2,.2),new THREE.MeshStandardMaterial({color:col}));m.position.y=.75;g.add(m);it.m=m;BRS.loot.push(it);return it}
// the storm: a glowing wall that closes in; outside it you lose health
let stormMesh=null,stormGround=null;
function stormInit(){const g=new THREE.CylinderGeometry(1,1,60,96,1,true);const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0}},
  vertexShader:'varying vec2 vU;varying float vY;void main(){vU=uv;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float t;varying vec2 vU;varying float vY;void main(){float s=sin(vU.x*180.+t*2.)*.5+.5,w=sin(vU.x*60.-t*1.3+vY*.2)*.5+.5;float a=(.18+.22*s*w)*smoothstep(30.,-20.,vY);gl_FragColor=vec4(mix(vec3(.45,.1,.9),vec3(.9,.3,1.),w),a);}'});
  stormMesh=new THREE.Mesh(g,mat);stormMesh.frustumCulled=false;stormMesh.renderOrder=5;scene.add(stormMesh);
  // safe-zone circle painted on the ground
  stormGround=new THREE.Mesh(new THREE.RingGeometry(.985,1,128),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));stormGround.rotation.x=-Math.PI/2;scene.add(stormGround)}
const PHASES=[[70,40,.62],[50,35,.55],[40,30,.5],[30,25,.45],[25,20,.35],[20,18,0]];   // [wait s, shrink s, next radius as part of the current one]
function stormStart(){BRS.cx=W/2;BRS.cz=D/2;BRS.r=Math.hypot(W,D)*.55;BRS.phase=0;BRS.t=PHASES[0][0];BRS.shrinking=false;nextCircle()}
function nextCircle(){const ph=PHASES[Math.min(BRS.phase,PHASES.length-1)];BRS.r0=BRS.r;BRS.r1=Math.max(0,BRS.r*ph[2]);const room=Math.max(0,BRS.r-BRS.r1)*.9;
  for(let k=0;k<30;k++){const a=Math.random()*6.283,d=Math.random()*room,x=BRS.cx+Math.cos(a)*d,z=BRS.cz+Math.sin(a)*d;if(x>8&&z>8&&x<W-8&&z<D-8){BRS.tcx=x;BRS.tcz=z;break}BRS.tcx=BRS.cx;BRS.tcz=BRS.cz}BRS.ocx=BRS.cx;BRS.ocz=BRS.cz}
function stormUpdate(dt){BRS.t-=dt;const ph=PHASES[Math.min(BRS.phase,PHASES.length-1)];
  if(!BRS.shrinking&&BRS.t<=0){BRS.shrinking=true;BRS.t=ph[1];showMsg('THE STORM IS CLOSING','Get inside the circle',2.5);try{SFX.roar()}catch(e){}}
  else if(BRS.shrinking){const k=1-Math.max(0,BRS.t)/ph[1];BRS.r=BRS.r0+(BRS.r1-BRS.r0)*k;BRS.cx=BRS.ocx+(BRS.tcx-BRS.ocx)*k;BRS.cz=BRS.ocz+(BRS.tcz-BRS.ocz)*k;
    if(BRS.t<=0){BRS.shrinking=false;BRS.phase++;BRS.r=BRS.r1;BRS.cx=BRS.tcx;BRS.cz=BRS.tcz;if(BRS.phase<PHASES.length){nextCircle();BRS.t=PHASES[BRS.phase][0]}else BRS.t=9999}}
  const r=Math.max(.5,BRS.r);stormMesh.scale.set(r,1,r);stormMesh.position.set(BRS.cx,surf(0)+20,BRS.cz);stormMesh.material.uniforms.t.value=now;
  stormGround.scale.set(BRS.shrinking?BRS.r1:BRS.r1,BRS.shrinking?BRS.r1:BRS.r1,1);stormGround.position.set(BRS.tcx,surf(0)+.04,BRS.tcz);
  // damage outside the storm (grows each phase)
  const dps=[2,4,6,9,13,18,25][Math.min(6,BRS.phase)];BRS.tick=(BRS.tick||0)+dt;
  if(BRS.tick>=1){BRS.tick=0;if(!P.mpDead&&Math.hypot(P.x-BRS.cx,P.z-BRS.cz)>BRS.r){P.lastAttacker=null;hurt(dps)}
    for(const b of MP.bots){if(b.dead)continue;if(Math.hypot(b.x-BRS.cx,b.z-BRS.cz)>BRS.r)damageBot(b,dps,false,'storm',BR_STORM,'Storm')}
    for(const c of CARS)if(!c.dead&&Math.hypot(c.x-BRS.cx,c.z-BRS.cz)>BRS.r)carDamage(c,dps*.5)}}
// bots: stay in the circle, pick up nothing (they spawn armed), never respawn
const _respawnBot=respawnBot;
respawnBot=function(b){if(BRS.on&&b._spawned){b.mesh.visible=false;b.deadT=-1e9;b._out=true;return}b._spawned=true;const r=_respawnBot.apply(this,arguments);
  if(BRS.on){// scatter across the whole map, from the sky
    const c=pick(MP.spawnCells);b.x=c[0]+.5;b.z=c[1]+.5;b.mesh.position.set(b.x,surf(0),b.z);b.isBR=true}return r};
const _damageBot=damageBot;
damageBot=function(b,dmg,head,src,attacker,wname){if(BRS.on&&attacker&&attacker.type==='bot')dmg*=.45;return _damageBot.call(this,b,dmg,head,src,attacker,wname)};
// battle royale bots only notice what is fairly close, and nobody fights for the first 25 seconds of the drop
const _botPerceive=botPerceive;
botPerceive=function(b){_botPerceive.apply(this,arguments);if(!BRS.on||!b.target)return;
  const recent=b.hurtBy&&now-b.hurtBy.t<3;const d=Math.hypot(b.target.x-b.x,b.target.z-b.z);
  if(now-BRS.start<25||(!recent&&d>(26+BRS.phase*4))){b.target=null}};
const _updateBot=updateBot;
updateBot=function(b,dt){if(b._out)return;if(b.inCar)return;return _updateBot.apply(this,arguments)};
const _pickGoal=pickGoal;
pickGoal=function(b){
  // battle royale bots roam and loot most of the time instead of hunting each other straight away
  if(BRS.on&&!(b.lastSeen&&now-b.lastSeen.t<5)&&Math.random()<Math.max(.25,.85-BRS.phase*.12)){const lim=Math.max(2,(BRS.shrinking?BRS.r1:BRS.r)*.85),cx=BRS.shrinking?BRS.tcx:BRS.cx,cz=BRS.shrinking?BRS.tcz:BRS.cz;
    for(let k=0;k<12;k++){const a=Math.random()*6.283,d=Math.random()*lim,x=clamp(b.x+Math.cos(a)*rr(8,30),2,W-2),z=clamp(b.z+Math.sin(a)*rr(8,30),2,D-2);if(Math.hypot(x-cx,z-cz)>lim)continue;if(!grid[0][Math.floor(x)+Math.floor(z)*W]){b.goal={x,z};b.goalT=rr(6,12);botFlow(b,x,z);return}}}
  _pickGoal.apply(this,arguments);if(!BRS.on||!b.goal)return;const lim=Math.max(2,(BRS.shrinking?BRS.r1:BRS.r)*.8),cx=BRS.shrinking?BRS.tcx:BRS.cx,cz=BRS.shrinking?BRS.tcz:BRS.cz;
  if(Math.hypot(b.goal.x-cx,b.goal.z-cz)>lim){for(let k=0;k<12;k++){const a=Math.random()*6.283,d=Math.random()*lim,x=clamp(cx+Math.cos(a)*d,2,W-2),z=clamp(cz+Math.sin(a)*d,2,D-2);if(!grid[0][Math.floor(x)+Math.floor(z)*W]){b.goal={x,z};botFlow(b,x,z);break}}}};
const _checkMatchEnd=checkMatchEnd;
checkMatchEnd=function(){if(!BRS.on)return _checkMatchEnd.apply(this,arguments);brCheck()};
function aliveBots(){return MP.bots.filter(b=>!b.dead&&!b._out).length}
function brCheck(){if(BRS.over)return;const n=aliveBots()+(P.mpDead?0:1);BRS.alive=n;
  if(P.mpDead){BRS.over=true;const place=aliveBots()+1;later(3.2,()=>brEnd(place))}else if(aliveBots()===0){BRS.over=true;later(1.2,()=>brEnd(1))}}
function brEnd(place){try{endMatch()}catch(e){console.warn(e)}brHud.style.display='none';hideHint();const t=place===1?'WINNER WINNER, ZOMBIE DINNER!':`#${place} OF 20`;$$('overTitle').textContent=t;
  const ex=document.createElement('p');ex.style.cssText='font-size:15px;margin:8px 0';ex.textContent=`You finished #${place} with ${P.mp.kills} kills. ${place===1?'Victory Royale!':'Better luck next drop.'}`;$$('overStats').prepend(ex);if(place===1)try{recordWin()}catch(e){}}
const _mpPlayerDeath=mpPlayerDeath;
mpPlayerDeath=function(){const r=_mpPlayerDeath.apply(this,arguments);if(BRS.on){try{$$('deathTimer').textContent='Eliminated. No respawns in Battle Royale.'}catch(e){}brCheck()}if(RIDE.car)exitCar();return r};
const _respawnPlayer=respawnPlayer;
respawnPlayer=function(){if(BRS.on&&BRS.placed&&BRS.over)return;const r=_respawnPlayer.apply(this,arguments);
  if(BRS.on&&!BRS.placed){BRS.placed=true;// drop in from the sky with just a pistol
    const d0=def({id:'pistol',pap:0});P.guns=[{id:'pistol',pap:0,att:null,mag:d0.mag,res:d0.mag*3}];P.cur=0;P.armor=0;P.grenades=1;
    P.y=surf(0)+90;P.vy=0;BRS.chute=true}return r};
const _startMP=startMP;
startMP=function(){if(!BRM())return _startMP.apply(this,arguments);
  const keep={g:MPC.gametype,b:MPC.bots,l:MPC.limit};MPC.gametype='ffa';MPC.bots=10;MPC.limit=999;BRS.on=true;BRS.over=false;BRS.placed=false;
  try{_startMP.apply(this,arguments)}finally{MPC.gametype=keep.g;MPC.bots=keep.b;MPC.limit=keep.l}
  MP.time=3600;MP.limit=9999;stormInit();stormStart();BRS.start=now;
  // loot all over the map, more inside buildings
  let n=0;const cells=MP.spawnCells.slice().sort(()=>Math.random()-.5);for(const c of cells){if(n>=170)break;if(BRS.loot.some(l=>Math.abs(l.x-c[0])<4&&Math.abs(l.z-c[1])<4))continue;makeLoot(c[0]+.5,c[1]+.5);n++}
  for(let i=0;i<6000&&n<260;i++){const x=(Math.random()*W)|0,z=(Math.random()*D)|0;if(grid[0][x+z*W]!==0)continue;let walls=0;for(const[dx,dz]of[[3,0],[-3,0],[0,3],[0,-3]])if(grid[0][x+dx+(z+dz)*W]===T.HOUSE)walls++;if(walls<2)continue;if(BRS.loot.some(l=>Math.abs(l.x-x)<3&&Math.abs(l.z-z)<3))continue;makeLoot(x+.5,z+.5);n++}
  $$('mpTop')&&($$('mpTop').style.display='none');brHud.style.display='block';
  try{const mmc=$$('minimap');if(mmc){mmc.style.width='230px';mmc.style.height='auto'}}catch(e){}
  showMsg('BATTLE ROYALE','Glide down, loot up, stay out of the storm. Last one standing wins.',4.5)};
const brHud=document.createElement('div');brHud.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);color:#fff;font:700 16px system-ui,sans-serif;text-shadow:0 2px 4px #000;pointer-events:none;z-index:30;display:none;text-align:center;background:rgba(0,0,0,.35);padding:6px 14px;border-radius:8px';document.body.appendChild(brHud);
function brUpdate(dt){if(!BRS.on||MP.ended)return;stormUpdate(dt);
  // parachute: fall slowly and steer
  if(BRS.chute){if(P.vy<-6.5)P.vy=-6.5;if(P.onGround&&P.y<surf(0)+.3){BRS.chute=false;toast('Landed!')}}
  for(const l of BRS.loot){l.m.rotation.y+=dt*1.2;l.m.position.y=.75+Math.sin(now*2+l.x)*.06}
  // loot pick up: F or walk over armour/meds/ammo
  let near=null,nd=1.6;for(const l of BRS.loot){const d=Math.hypot(l.x-P.x,l.z-P.z);if(d<nd){nd=d;near=l}}
  if(near&&!P.mpDead&&!RIDE.car){if(near.kind!=='gun'&&!(near.kind==='armor'&&P.armor>=150)&&!(near.kind==='med'&&P.hp>=P.maxHp))takeLoot(near);else if(near.kind==='gun'){hint.style.display='block';hint.innerHTML=`Press F to take <b style="color:${RAR[near.rar].c}">${lootName(near)}</b>`;BRS.near=near}}else BRS.near=null;
  const inside=Math.hypot(P.x-BRS.cx,P.z-BRS.cz)<=BRS.r,tl=Math.max(0,Math.ceil(BRS.t));
  brHud.innerHTML=`<span style="color:#ffd34a">${aliveBots()+(P.mpDead?0:1)} ALIVE</span> &nbsp;&middot;&nbsp; ${P.mp.kills} KILLS &nbsp;&middot;&nbsp; ${BRS.phase>=PHASES.length?'FINAL CIRCLE':BRS.shrinking?'STORM CLOSING '+tl+'s':'STORM IN '+Math.floor(tl/60)+':'+String(tl%60).padStart(2,'0')}`+
    (P.armor>0?` &nbsp;&middot;&nbsp; <span style="color:#7ab8ff">ARMOR ${Math.round(P.armor)}</span>`:'')+(!inside&&!P.mpDead?'<br><span style="color:#d070ff">YOU ARE IN THE STORM! '+dirTo(BRS.cx,BRS.cz)+'</span>':'');
  brCheck()}
function dirTo(x,z){const a=Math.atan2(-(x-P.x),-(z-P.z));let d=a-P.yaw;while(d>Math.PI)d-=6.283;while(d<-Math.PI)d+=6.283;return Math.abs(d)<.4?'Safe zone ahead':d>0?'Safe zone to your left':'Safe zone to your right'}
const _interact2=interact;
interact=function(){if(BRS.on&&BRS.near&&!RIDE.car){takeLoot(BRS.near);BRS.near=null;return}return _interact2.apply(this,arguments)};

// =================================================================== frame hook
const _update=update;
update=function(dt){_update(dt);if(state!=='play')return;try{updCars(dt)}catch(e){console.warn('cars',e)}try{brUpdate(dt)}catch(e){console.warn('br',e)}
  for(const m of ANIM){if(m.map){m.map.offset.x=(now*.05)%1;m.map.offset.y=(now*.03)%1}m.emissiveIntensity=.3+Math.sin(now*3)*.12}};

// =================================================================== menu: a Battle Royale button
// Battle Royale gets its own tab in the top menu, with its own page
const BR_MAPS=[['farm','FARMSTEAD'],['downtown','DOWNTOWN'],['oldtown','OLD TOWN'],['nuketown','MAPLE COURT'],['manor','GRAVEYARD MANOR'],['refinery','DESERT REFINERY'],['temple','JUNGLE TEMPLE'],['shipyard','SHIPYARD']];
let brMap=(()=>{try{return localStorage.getItem('hotd_brmap')||'farm'}catch(e){return'farm'}})();
function addMenu(){if($$('menuBr'))return;const tabs=$$('tabs'),play=tabs&&tabs.querySelector('[data-tab="Play"]');
  // the tab
  if(play){const t=document.createElement('button');t.dataset.tab='Br';t.textContent='BATTLE ROYALE';t.style.cssText='background:#3a1a5a;color:#fff';t.onclick=()=>showMenu('Br');tabs.insertBefore(t,play)}
  try{TAB_OF.Br='Br'}catch(e){}
  // the page
  const ref=$$('menuMp');const m=document.createElement('div');m.id='menuBr';m.className='menu hidden';
  m.innerHTML=`<h2>BATTLE ROYALE <small>(offline, 19 bots)</small></h2>
    <p style="font-size:9px;line-height:1.7;max-width:560px">Parachute onto a map four times the normal size with only a pistol. Loot guns from Common to Legendary, armor, med kits and ammo, grab supply drops, drive cars, bikes and helicopters, and stay inside the closing storm. One life. Last one standing wins.</p>
    <div class="lbl">Map</div><div id="brMapPick"></div>
    <div class="lbl">Controls</div><p style="font-size:8px;line-height:1.8">F loot / get in vehicles &middot; P or middle mouse ping &middot; H chase camera &middot; L flashlight</p>
    <button class="btn red big" id="brStartBtn">DROP IN</button>
    <button class="btn" data-go="Play">BACK</button>`;
  (ref&&ref.parentNode||document.body).insertBefore(m,ref?ref.nextSibling:null);
  m.querySelector('[data-go]').onclick=()=>showMenu('Play');
  const pickHost=m.querySelector('#brMapPick');const draw=()=>{pickHost.innerHTML='';for(const[id,name]of BR_MAPS){const b=document.createElement('button');b.className='btn pill mapBtn'+(id===brMap?' sel':'');b.textContent=name;
    b.onclick=()=>{brMap=id;try{localStorage.setItem('hotd_brmap',id)}catch(e){}draw()};pickHost.appendChild(b)}};draw();
  m.querySelector('#brStartBtn').onclick=()=>goURL({map:brMap,mode:'mp',br:'1',autostart:'mp'});
  // a big button on the Play page too
  const pp=$$('menuPlay');if(pp&&!$$('brPlayBig')){const b=document.createElement('button');b.id='brPlayBig';b.className='btn big';b.style.cssText='background:#3a1a5a';b.innerHTML='BATTLE ROYALE <small>20 players, one life, a huge map</small>';b.onclick=()=>showMenu('Br');
    const on=pp.querySelector('[data-go="On"]');pp.insertBefore(b,on||null)}
  if(new URLSearchParams(location.search).get('menu')==='Br')showMenu('Br')}
try{addMenu()}catch(e){}
if(BRM()){const ag=$$('againBtn');if(ag)ag.onclick=()=>location.reload()}
if(BRM()){const di=()=>{const el=$$('deployInfo');if(el)el.textContent=`Battle Royale on ${MAPS[MAP].name}: 20 players, one life`};di();setTimeout(di,50);setTimeout(di,600)}
// goURL keeps only the keys it knows: make sure br survives
try{const _goURL=goURL;goURL=function(o){if(o&&o.br){const q=new URLSearchParams();for(const k in o)q.set(k,o[k]);location.search=q.toString();return}return _goURL.apply(this,arguments)}}catch(e){}

// =================================================================== go
try{spawnCars()}catch(e){console.warn('plus2 cars',e)}
X2.makeLootExact=makeLootExact;X2.spawnCar=spawnCar;X2.parkSpot=parkSpot;X2.SEATS=SEATS;X2.EYE=EYE;X2.REAR_EYE=REAR_EYE;X2.carDamage=carDamage;X2.RAR=RAR;X2.randAtt=randAtt;X2.SPEC=SPEC;
console.log('GRAVE SUITE+ part 2 loaded',{guns:Object.keys(NEWG).length,camos:Object.keys(NEWC).length,cars:CARS.length,br:BRM()});
})();

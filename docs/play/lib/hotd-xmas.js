// ============================================================================
// GRAVE SUITE+ : WINTER WONDERLAND (Christmas event)
//   Runs automatically from December 1 to January 6.
//   CHRISTMAS TREES  decorated trees on every map: twinkling lights, ornaments, tinsel,
//                    a gold star and presents underneath. A giant tree on outdoor maps,
//                    one in the hotel lobby and on every hotel floor
//   SNOW             snow settles on the ground, roofs, cars and tree branches on every
//                    outdoor map (never under a roof), with snow falling from the sky
//   PRESENTS         wrapped presents appear around the map: walk over one to open it
//                    (points, power-ups, grenades in Zombies; ammo and health in Multiplayer).
//                    Zombies sometimes drop one too
//   SANTA HATS       most zombies wear a Santa hat, and some bots wear the Santa skin
//   EVENT TAB        8 Christmas challenges with rewards: Santa Claus skin, Candy Cane,
//                    Christmas Lights and Ice Crystal camos, Candy Cane and Holly tracers,
//                    the Silent Night banner and BP
//   Decorations can be turned off on the Event tab. ?xmas=1 forces the event on,
//   ?xmas=0 turns it off.
// ============================================================================
(function(){
if(/noplus/.test(location.search))return;
if(typeof THREE==='undefined'||!window.PLUS)return;
const URLX=new URLSearchParams(location.search).get('xmas');
const today=new Date(),M=today.getMonth(),Y=today.getFullYear();
const XEND=M===11?new Date(Y+1,0,7):new Date(Y,0,7);
const inSeason=M===11||(M===0&&today.getDate()<=6);
const XM=window.XMAS={live:URLX==='1'||(URLX!=='0'&&inSeason)};
XM.decor=XM.live&&settings.xmas!==false;
const rr=(a,b)=>a+Math.random()*(b-a);
const HI=typeof REALISM!=='undefined'&&REALISM;

// no rain storms while it's snowing (part 3 reads this when it loads)
if(XM.decor&&OPEN&&!/weather=/.test(location.search)){try{const u=new URL(location.href);u.searchParams.set('weather','clear');history.replaceState(history.state,'',u.href)}catch(e){}}

// ============================================================ rewards
// camos
const stripes=(g,cs,w)=>{for(let i=-16;i<16;i++){g.fillStyle=cs[(i+32)%cs.length];g.beginPath();g.moveTo(i*w,0);g.lineTo(i*w+w,0);g.lineTo(i*w+w+128,128);g.lineTo(i*w+128,128);g.fill()}};
const flake=(g,x,y,r,c)=>{g.strokeStyle=c;g.lineWidth=Math.max(1,r*.18);g.lineCap='round';for(let k=0;k<6;k++){const a=k*Math.PI/3,ex=x+Math.cos(a)*r,ey=y+Math.sin(a)*r;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
  for(const s of[-1,1]){const mx=x+Math.cos(a)*r*.6,my=y+Math.sin(a)*r*.6;g.beginPath();g.moveTo(mx,my);g.lineTo(mx+Math.cos(a+s*.8)*r*.35,my+Math.sin(a+s*.8)*r*.35);g.stroke()}}};
Object.assign(CAMOS,{
  xcandy:{name:'Candy Cane',event:true,xmas:true,sw:'repeating-linear-gradient(45deg,#d8121e 0 6px,#ffffff 6px 12px)',
    mat:()=>zcMat(g=>{stripes(g,['#d8121e','#ffffff','#d8121e','#ffffff','#2a9a4a','#ffffff'],12);g.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<20;i++){g.beginPath();g.arc(rnd(0,128),rnd(0,128),rnd(.6,1.6),0,7);g.fill()}},{emissiveIntensity:.12,roughness:.18,metalness:.1}),
    anim:(m,t)=>{m.map.offset.x=t*.04}},
  xlights:{name:'Christmas Lights',event:true,xmas:true,sw:'radial-gradient(circle at 30% 40%,#ff4040 0 3px,transparent 4px),radial-gradient(circle at 70% 60%,#40c0ff 0 3px,transparent 4px),radial-gradient(circle at 50% 25%,#ffd040 0 3px,transparent 4px),#0c3a1c',
    mat:()=>zcMat(g=>{g.fillStyle='#0a2e16';g.fillRect(0,0,128,128);g.strokeStyle='#06180c';g.lineWidth=2;
      for(let r=0;r<4;r++){g.beginPath();for(let x=0;x<=128;x+=4)g.lineTo(x,r*32+16+Math.sin(x/128*Math.PI*4)*6);g.stroke()}
      const cs=['#ff3030','#ffd030','#30c0ff','#40ff70','#ff60d0','#fff4d0'];
      for(let r=0;r<4;r++)for(let k=0;k<8;k++){const x=k*16+8,y=r*32+16+Math.sin(x/128*Math.PI*4)*6+5;blob(g,x,y,9,cs[(k+r*3)%cs.length]);g.fillStyle=cs[(k+r*3)%cs.length];g.beginPath();g.ellipse(x,y,2.6,3.8,0,0,7);g.fill()}},{emissiveIntensity:.7,roughness:.4}),
    anim:(m,t)=>{m.emissiveIntensity=.45+.35*(Math.sin(t*3.1)*.5+.5)}},
  xfrost:{name:'Ice Crystal',event:true,xmas:true,sw:'linear-gradient(135deg,#e8f8ff,#7ac8f0,#2a6aa8)',
    mat:()=>zcMat(g=>{const gr=g.createLinearGradient(0,0,128,128);gr.addColorStop(0,'#cfefff');gr.addColorStop(.5,'#6ab4e8');gr.addColorStop(1,'#2a5a9a');g.fillStyle=gr;g.fillRect(0,0,128,128);
      for(let i=0;i<10;i++)flake(g,rnd(8,120),rnd(8,120),rnd(5,12),'rgba(255,255,255,.85)');g.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<60;i++)g.fillRect(rnd(0,128),rnd(0,128),1,1)},{emissiveIntensity:.3,roughness:.08,metalness:.55}),
    anim:(m,t)=>{m.emissiveIntensity=.25+Math.sin(t*2)*.08;m.map.offset.y=t*.01}}});
const _camoReq=camoReq;camoReq=function(c){return CAMOS[c]&&CAMOS[c].xmas?'Christmas event reward':_camoReq.apply(this,arguments)};
// tracers
for(const t of[{id:'xmas',name:'Candy Cane',c:[0xff2a2a,0xffffff],ach:true},{id:'holly',name:'Holly',c:[0xff2a2a,0x2aff5a],ach:true}]){if(!TR[t.id]){TRACERS.push(t);TR[t.id]=t}}
// banner
BANNERS.silentnight={name:'Silent Night',bg:['#0e4a26','#02120a'],pat:'stars',fg:'#ff5a50',em:'flake',ach:true};
// Santa Claus skin
SKINS.santa={name:'Santa Claus',price:0,skin:0xe8b896,sleeve:0xc4161c,pants:0xc4161c,head:'santa',xmas:true};
faceTex.santa=()=>canvasTex(8,8,g=>{g.fillStyle='#e8b896';g.fillRect(0,0,8,8);g.fillStyle='#1a1010';g.fillRect(2,3,1,1);g.fillRect(5,3,1,1);g.fillStyle='#e88a80';g.fillRect(1,4,1,1);g.fillRect(6,4,1,1);
  g.fillStyle='#f4f4f4';g.fillRect(1,5,6,1);g.fillRect(0,6,8,2);g.fillRect(0,4,1,2);g.fillRect(7,4,1,2);g.fillStyle='#b04040';g.fillRect(3,6,2,1)});
const _shopSkinVisible=shopSkinVisible;shopSkinVisible=function(k){const s=SKINS[k];if(s&&s.xmas&&!OWNED.includes(k))return false;return _shopSkinVisible.apply(this,arguments)};

// ============================================================ Santa hats
const HAT={red:new THREE.MeshStandardMaterial({color:0xc4161c,roughness:.85}),white:new THREE.MeshStandardMaterial({color:0xf4f4f2,roughness:1})};
HAT.red.userData.noXs=HAT.white.userData.noXs=1;
const HATG={brim:new THREE.CylinderGeometry(.25,.25,.09,SG(12)),cone:new THREE.ConeGeometry(.225,.46,SG(12)),pom:new THREE.SphereGeometry(.068,SG(8),SG(6))};
function santaHat(){const g=new THREE.Group();g.position.y=.19;g.add(new THREE.Mesh(HATG.brim,HAT.white));
  const tip=new THREE.Group();tip.position.y=.04;tip.rotation.set(-.25,0,-.5);const cone=new THREE.Mesh(HATG.cone,HAT.red);cone.position.y=.24;tip.add(cone);
  const pom=new THREE.Mesh(HATG.pom,HAT.white);pom.position.y=.48;tip.add(pom);g.add(tip);return g}
const _dressHead=dressHead;dressHead=function(head,kind){if(kind!=='santa')return _dressHead.apply(this,arguments);
  const hat=santaHat();hat.scale.setScalar(1.25);hat.position.y=.25;head.add(hat);
  const beard=new THREE.Mesh(geoRBox,HAT.white);beard.scale.set(.5,.26,.1);beard.position.set(0,-.2,.29);head.add(beard)};
if(XM.decor){
  let hatNext=false;
  const _rch=rchAttach;rchAttach=function(h,kind,keep){if(hatNext&&kind==='zom'&&h&&h.head&&!h._hat){const hat=santaHat();h.head.add(hat);h._hat=hat;keep=keep||[];keep.push(hat)}return _rch.call(this,h,kind,keep)};
  const _mz=makeZombie;makeZombie=function(variant){hatNext=variant!=='brute'&&Math.random()<.75;const h=_mz.apply(this,arguments);
    if(hatNext&&h&&h.head&&!h._hat){const hat=santaHat();h.head.add(hat);h._hat=hat}hatNext=false;return h};
  const _ms=makeSoldier;makeSoldier=function(team,kind,skinId){if(!skinId&&Math.random()<.25)skinId='santa';return _ms.call(this,team,kind,skinId)};
}

// ============================================================ event challenges
const XEV=Object.assign({zk:0,hs:0,mk:0,wins:0,boss:0,gifts:0,maps:[]},LS('hotd_xmas26',{}));XM.XEV=XEV;
const saveX=()=>LSset('hotd_xmas26',XEV);
const XCH=[
  {id:'x_sleigh',name:'Sleigh the Horde',desc:'Kill 150 zombies',cur:()=>XEV.zk,goal:150,reward:{bp:300}},
  {id:'x_naughty',name:'Naughty List',desc:'Get 50 headshot kills',cur:()=>XEV.hs,goal:50,reward:{tracer:'xmas'}},
  {id:'x_gifts',name:'Present Hunter',desc:'Open 10 presents (walk over them in a match)',cur:()=>XEV.gifts,goal:10,reward:{camo:'xcandy'}},
  {id:'x_home',name:'Home for the Holidays',desc:'Win 3 games (multiplayer win, boss kill or exfil)',cur:()=>XEV.wins,goal:3,reward:{skin:'santa'}},
  {id:'x_silent',name:'Silent Night',desc:'Kill the Broodmother',cur:()=>XEV.boss,goal:1,reward:{camo:'xlights',banner:'silentnight'}},
  {id:'x_snowball',name:'Snowball Fight',desc:'Get 40 multiplayer kills',cur:()=>XEV.mk,goal:40,reward:{tracer:'holly'}},
  {id:'x_deck',name:'Deck the Halls',desc:'Play on 5 different maps',cur:()=>XEV.maps.length,goal:5,reward:{camo:'xfrost'}},
  {id:'x_twelve',name:'12 Days of Christmas',desc:'Open 50 presents',cur:()=>XEV.gifts,goal:50,reward:{bp:1000}}];
XM.XCH=XCH;
if(XM.live){
  EV_CH.splice(0,EV_CH.length,...XCH);
  // the game counts kills, wins and boss kills into its event save: count the new ones for Christmas too
  const KS=['zk','hs','mk','wins','boss'],last={};for(const k of KS)last[k]=EV[k]|0;
  const _saveEV=saveEV;saveEV=function(){for(const k of KS){const d=(EV[k]|0)-last[k];if(d>0)XEV[k]+=d;last[k]=EV[k]|0}saveX();return _saveEV.apply(this,arguments)};
  const _evMap=evMap;evMap=function(){if(!XEV.maps.includes(MAP)){XEV.maps.push(MAP);saveX()}return _evMap.apply(this,arguments)};
  const _claim=claimEV;claimEV=function(id){const c=XCH.find(x=>x.id===id);if(!c)return _claim.apply(this,arguments);
    if(EV.claimed.includes(id)||c.cur()<c.goal)return;EV.claimed.push(id);saveEV();grant(c.reward,c.name);try{jingle(.1)}catch(e){}renderEvent()};
  renderEvent=function(){const days=Math.max(0,Math.ceil((XEND-new Date())/864e5));
    $('evHead').innerHTML=`<b>&#10052; WINTER WONDERLAND</b> &middot; ${days} day${days===1?'':'s'} left &middot; &#127873; ${XEV.gifts} presents opened`;
    $('evList').innerHTML=XCH.map(c=>{const cur=Math.min(c.cur(),c.goal),done=cur>=c.goal,cl=EV.claimed.includes(c.id);
      return`<div class="evRow ${done?'done':''}"><div><b>${c.name}</b><small>${c.desc}</small><div class="evBar"><i style="width:${cur/c.goal*100}%"></i></div><small>${cur}/${c.goal} &middot; Reward: ${rewardLabel(c.reward)}</small></div>${cl?'<span class="evC">CLAIMED</span>':done?`<button class="btn pill red" onclick="claimEV('${c.id}')">CLAIM</button>`:''}</div>`}).join('');
    $('evDecor').textContent=settings.xmas!==false?'DECORATIONS & SNOW: ON':'DECORATIONS & SNOW: OFF'};
  const st=document.createElement('style');st.textContent=`.evRow{border-left-color:#c4161c}.evRow:nth-child(even){border-left-color:#1f8a3a}.evRow.done{border-color:var(--gold)}
.evBar i{background:repeating-linear-gradient(45deg,#d8121e 0 6px,#f4f4f4 6px 12px)}#evHead{color:#8fdcff}
.xmasCard{background:linear-gradient(135deg,#a8101a,#5a0a10 55%,#0f4a24)!important;border-color:#ffd25a!important;position:relative;overflow:hidden}
.xmasCard small{color:#ffe8a8!important}.xmasCard:before{content:'\\2744  \\2745  \\2746  \\2744  \\2745';position:absolute;right:10px;top:8px;font-size:14px;color:rgba(255,255,255,.55);letter-spacing:2px}
#tabs button[data-tab="Event"]{color:#ffd25a}`;document.head.appendChild(st);
  const hook=()=>{const b=$('evDecor');if(b)b.onclick=()=>{settings.xmas=settings.xmas===false;saveSettings();location.reload()};
    const mp=$('menuPlay');if(mp&&!mp.querySelector('.xmasCard')){const days=Math.max(0,Math.ceil((XEND-new Date())/864e5));const c=document.createElement('button');c.className='btn big xmasCard';
      c.innerHTML=`&#10052; WINTER WONDERLAND <small>Christmas event &middot; ${days} days left &middot; presents, Santa skin, new camos</small>`;c.onclick=()=>showMenu('Event');
      const h=mp.querySelector('h2');if(h&&h.nextSibling)mp.insertBefore(c,h.nextSibling);else mp.appendChild(c)}
    const tb=document.querySelector('#tabs button[data-tab="Event"]');if(tb)tb.innerHTML='&#10052; EVENT'};
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',hook);else setTimeout(hook,0);setTimeout(hook,500);
}

// ============================================================ sound: sleigh bells and Jingle Bells (1857, public domain)
function jingle(vol){if(typeof AC==='undefined'||!AC)return;vol=vol||.11;const B=.19;let t=0;
  const tune=[[659,1],[659,1],[659,2],[659,1],[659,1],[659,2],[659,1],[784,1],[523,1.5],[587,.5],[659,4]];
  for(const[f,b]of tune){sTone(f,b*B*.9+.04,'triangle',vol,null,t);sTone(f*2,.22,'sine',vol*.3,null,t);t+=b*B}
  for(let k=0;k<Math.round(t/B);k++)sNoise(.07,7500,vol*.35,'highpass',k*B+(k%2)*.02)}
function chime(){if(typeof AC==='undefined'||!AC)return;[1047,1319,1568,2093].forEach((f,i)=>{sTone(f,.35,'sine',.09,null,i*.07);sTone(f*2,.2,'triangle',.03,null,i*.07)});for(let k=0;k<5;k++)sNoise(.06,8000,.04,'highpass',k*.06)}
XM.jingle=jingle;

if(!XM.decor){console.log('Winter Wonderland',XM.live?'(decorations off)':'(event not running)');return}

// ============================================================ map analysis
let seed=7;for(const ch of 'xmas'+MAP+(typeof BR!=='undefined'&&BR?'br':''))seed=(seed*31+ch.charCodeAt(0))>>>0;
const R=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const ROOF=new Uint8Array(W*D);if(OPEN)for(const r of PLUS.ROOFS||[])for(let x=Math.max(0,r[0]);x<=Math.min(W-1,r[2]);x++)for(let z=Math.max(0,r[1]);z<=Math.min(D-1,r[3]);z++)ROOF[x+z*W]=1;
function distMap(f){const g=grid[f],d=new Int16Array(W*D).fill(999),q=[];
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){const i=x+z*W;if(g[i]!==0||x===0||z===0||x===W-1||z===D-1||(!OPEN&&shaftCell(x,z))){d[i]=0;q.push(i)}}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%W,z=(i/W)|0;for(const[a,b]of N8){const nx=x+a,nz=z+b;if(nx<0||nz<0||nx>=W||nz>=D)continue;const j=nx+nz*W;if(d[j]>d[i]+1){d[j]=d[i]+1;q.push(j)}}}return d}
const BAN=[];
function ban(f,x,z,r){const b=BAN[f];x=Math.floor(x);z=Math.floor(z);for(let a=x-r;a<=x+r;a++)for(let c=z-r;c<=z+r;c++)if(a>=0&&c>=0&&a<W&&c<D)b[a+c*W]=1}
for(let f=0;f<NF;f++){BAN.push(new Uint8Array(W*D));for(const[x,z]of spawnPts[f]||[])ban(f,x,z,1)}
for(const it of items)for(let f=0;f<NF;f++)if(it.f==null||it.f===f)ban(f,it.x,it.z,2);
for(const zn of ZONES)for(const c of zn.cells||[])for(let f=0;f<NF;f++)ban(f,c[0],c[1],1);
try{const s=mapStart();ban(0,s[0],s[1],3)}catch(e){}
if(typeof BOSS_POS!=='undefined')ban(BOSS_F,BOSS_POS[0],BOSS_POS[1],5);
try{for(const c of(window.PLUS2&&PLUS2.CARS)||[]){const p=c.g?c.g.position:c;if(p&&p.x!=null)ban(0,p.x,p.z,4)}}catch(e){}

// ============================================================ Christmas trees
const TREE_MAT=new THREE.MeshStandardMaterial({color:0x1e4a2a,roughness:.9,metalness:0,flatShading:true,side:THREE.DoubleSide});TREE_MAT.userData.xsCfg='tree';TREE_MAT.userData.noDust=1;
const TRUNK_MAT=new THREE.MeshStandardMaterial({color:0x4a3020,roughness:.95});
const SKIRT_MAT=new THREE.MeshStandardMaterial({color:0xa8121a,roughness:1});
const TINSEL_MAT=new THREE.MeshStandardMaterial({color:0xffd060,roughness:.25,metalness:.9,emissive:0x3a2800});TINSEL_MAT.userData.noXs=1;TINSEL_MAT.userData.smooth=1;
const ORN_MAT=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.18,metalness:.55});ORN_MAT.userData.noXs=1;ORN_MAT.userData.smooth=1;
const BULB_MAT=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});BULB_MAT.userData.noXs=1;
const STAR_MAT=new THREE.MeshStandardMaterial({color:0xffd040,emissive:0xffb000,emissiveIntensity:1.6,roughness:.3,metalness:.6});STAR_MAT.userData.noXs=1;
const ORN_COL=[0xd8121e,0xffc830,0x2a6aff,0xdadfe8,0x9a2ad8,0x1aa84a,0xff6a1a].map(c=>new THREE.Color(c));
const BULB_MULTI=[0xff3030,0x30ff60,0x3090ff,0xffd030,0xff60e0,0xfff0c8].map(c=>new THREE.Color(c));
const BULB_WARM=[new THREE.Color(0xffe0a0),new THREE.Color(0xffd080),new THREE.Color(0xfff0d0)];
function tierGeo(r,h,seg){const g=new THREE.ConeGeometry(r,h,seg,4,true),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=(y+h/2)/h;if(t>.999)continue;const a=Math.atan2(x,z),j=Math.round(a/(Math.PI*2)*seg*2);
    const jag=(j&1?1:0)*(1-t)*(1-t),k=1-jag*.22+(R()-.5)*.08*(1-t);p.setXYZ(i,x*k,y+jag*h*.09-(1-t)*(1-t)*h*.05,z*k)}
  g.computeVertexNormals();return g}
const GIFT_BOX=new THREE.BoxGeometry(1,1,1);
const GIFT_COL=[0xc4161c,0x1f7a3a,0x2a5ab8,0xe8e0d0,0x8a2ab8,0xd8a020,0x18a8a0];
const RIB_COL=[0xffd040,0xf4f4f4,0xd8121e,0x2aa84a];
const giftMats={};const gm=(c,em)=>{const k=c+'_'+(em||0);if(!giftMats[k])giftMats[k]=new THREE.MeshStandardMaterial({color:c,roughness:em?.4:.6,metalness:em?.3:0,emissive:em?c:0,emissiveIntensity:em?.35:0});return giftMats[k]};
const BOW=new THREE.TorusGeometry(.18,.06,6,12);
function makeGift(s,rnd_){const r=rnd_||Math.random,g=new THREE.Group(),c=GIFT_COL[(r()*GIFT_COL.length)|0];let rc=RIB_COL[(r()*RIB_COL.length)|0];if(rc===c)rc=0xffd040;
  const w=s*(.8+r()*.5),h=s*(.6+r()*.6),d=s*(.8+r()*.5);
  const box=new THREE.Mesh(GIFT_BOX,gm(c));box.scale.set(w,h,d);box.position.y=h/2;g.add(box);
  const a=new THREE.Mesh(GIFT_BOX,gm(rc,1));a.scale.set(w*1.02,h*1.02,d*.16);a.position.y=h/2;g.add(a);
  const b=new THREE.Mesh(GIFT_BOX,gm(rc,1));b.scale.set(w*.16,h*1.02,d*1.02);b.position.y=h/2;g.add(b);
  for(const sd of[-1,1]){const bw=new THREE.Mesh(BOW,gm(rc,1));bw.scale.setScalar(s*.9);bw.position.set(sd*s*.13,h+s*.1,0);bw.rotation.set(0,Math.PI/2,sd*.6);g.add(bw)}
  return g}
const TREES=[];XM.TREES=TREES;
function buildTree(f,x,z,h,warm){const g=new THREE.Group(),S=surf(f);g.position.set(x,S,z);g.rotation.y=R()*6.28;
  const R0=h*.34,y0=h*.13,yTop=h*.94,n=h>4?7:5,th=h*.3;
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(h*.04,h*.055,y0+.1,SG(8)),TRUNK_MAT);tr.position.y=(y0+.1)/2;g.add(tr);
  const sk=new THREE.Mesh(new THREE.CylinderGeometry(R0*.75,R0*.8,.03,SG(18)),SKIRT_MAT);sk.position.y=.015;g.add(sk);
  const tiers=[];for(let i=0;i<n;i++){const t=i/(n-1),r=R0*(1-t*.8),cy=y0+th/2+(yTop-y0-th)*t;
    const m=new THREE.Mesh(tierGeo(r,th,h>4?18:14),TREE_MAT);m.position.y=cy;m.rotation.y=R()*6.28;m.castShadow=true;m.receiveShadow=true;g.add(m);tiers.push({r,cy})}
  // tinsel: a gold garland spiralling down the tree
  const sil=y=>{const t=Math.min(1,Math.max(0,(y-y0)/(yTop-y0)));return R0*(1-t)*.92+.02};
  const pts=[],turns=h>4?5.5:4;for(let k=0;k<=120;k++){const s=k/120,y=yTop-.12*h-(yTop-.12*h-y0-.08*h)*s,a=s*turns*Math.PI*2;const rr_=sil(y)*.96+.02;pts.push(new THREE.Vector3(Math.sin(a)*rr_,y-Math.abs(Math.sin(a*2))*.03*h,Math.cos(a)*rr_))}
  const tin=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),240,.012+h*.004,5,false),TINSEL_MAT);g.add(tin);
  // ornaments
  const no=Math.round(h*10),ro=.03+h*.014,orn=new THREE.InstancedMesh(new THREE.SphereGeometry(1,SG(10),SG(8)),ORN_MAT,no);const o=new THREE.Object3D();
  for(let i=0;i<no;i++){const tr_=tiers[(R()*(tiers.length-1))|0],u=.12+R()*.7,y=tr_.cy-th/2+u*th,rad=tr_.r*(1-u)*.98+ro*.3,a=R()*6.28;
    o.position.set(Math.sin(a)*rad,y-ro*.5,Math.cos(a)*rad);o.scale.setScalar(ro*(.8+R()*.5));o.updateMatrix();orn.setMatrixAt(i,o.matrix);orn.setColorAt(i,ORN_COL[(R()*ORN_COL.length)|0])}
  orn.instanceColor.needsUpdate=true;g.add(orn);
  // lights: little bulbs on a spiral that twinkle
  const nl=Math.round(h*18),rl=.024+h*.005,bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),BULB_MAT,nl),base=[],ph=[];
  for(let i=0;i<nl;i++){const s=i/nl,y=yTop-.06*h-(yTop-.06*h-y0)*s,a=s*(turns+1.5)*Math.PI*2+R()*.3;const rad=sil(y)+.01;
    o.position.set(Math.sin(a)*rad,y,Math.cos(a)*rad);o.scale.setScalar(rl);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);
    const c=(warm?BULB_WARM:BULB_MULTI)[i%(warm?3:6)].clone();base.push(c);ph.push(R()*6.28);bulbs.setColorAt(i,c)}
  bulbs.instanceColor.needsUpdate=true;bulbs.frustumCulled=false;g.add(bulbs);
  // star on top
  const ss=.1+h*.045,shp=new THREE.Shape();for(let k=0;k<10;k++){const a=k/10*Math.PI*2+Math.PI/2,r=k%2?ss*.42:ss;if(k)shp.lineTo(Math.cos(a)*r,Math.sin(a)*r);else shp.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
  const sg=new THREE.ExtrudeGeometry(shp,{depth:ss*.22,bevelEnabled:true,bevelThickness:ss*.08,bevelSize:ss*.06,bevelSegments:1});sg.center();
  const star=new THREE.Mesh(sg,STAR_MAT);star.position.y=yTop+ss*.75;g.add(star);
  // presents underneath
  const np=h>4?7:3+((R()*3)|0);for(let i=0;i<np;i++){const a=R()*6.28,d=R0*(.45+R()*.5),pg=makeGift(.22+h*.035+R()*.1,R);pg.position.set(Math.sin(a)*d,.03,Math.cos(a)*d);pg.rotation.y=R()*3;g.add(pg)}
  (floorGroups[f]||scene).add(g);
  const T_={f,x,z,h,g,bulbs,base,ph,star,warm};TREES.push(T_);return T_}
// where they go
function placeTrees(){
  const DM=[];for(let f=0;f<NF;f++)DM.push(distMap(f));
  const block=(f,x,z,r)=>{for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){if(r>1&&Math.abs(a)===r&&Math.abs(c)===r)continue;const i=(x+a)+(z+c)*W;if(grid[f][i]===0)grid[f][i]=T.TREE}ban(f,x,z,r+1)};
  const pick_=(f,minD,sep,ok)=>{const d=DM[f],c=[];for(let x=2;x<W-2;x++)for(let z=2;z<D-2;z++){const i=x+z*W;if(d[i]>=minD&&!BAN[f][i]&&(!ok||ok(x,z,i)))c.push(i)}
    for(let i=c.length-1;i>0;i--){const j=(R()*(i+1))|0;const t=c[i];c[i]=c[j];c[j]=t}
    for(const i of c){const x=i%W,z=(i/W)|0;if(TREES.some(t=>t.f===f&&Math.hypot(t.x-x-.5,t.z-z-.5)<sep))continue;return[x,z]}return null};
  if(OPEN){
    // the giant town tree: the most open outdoor spot near the middle of the map
    let best=-1e9,bi=-1;const d=DM[0];for(let x=6;x<W-6;x++)for(let z=6;z<D-6;z++){const i=x+z*W;if(d[i]<5||BAN[0][i]||ROOF[i])continue;const s=Math.min(d[i],9)*2-Math.hypot(x-W/2,z-D/2)*.12;if(s>best){best=s;bi=i}}
    if(bi>=0){const x=bi%W,z=(bi/W)|0;buildTree(0,x+.5,z+.5,d[bi]>=7?8:6.5,true);block(0,x,z,1)}
    const big=typeof BR!=='undefined'&&BR,nOut=big?20:9,nIn=big?8:4;
    for(let k=0;k<nOut;k++){const p=pick_(0,3,big?16:11,(x,z,i)=>!ROOF[i]);if(!p)break;buildTree(0,p[0]+.5,p[1]+.5,rr(3.2,4.6),R()<.3);block(0,p[0],p[1],0)}
    for(let k=0;k<nIn;k++){const p=pick_(0,2,8,(x,z,i)=>ROOF[i]&&DM[0][i]>=2);if(!p)break;buildTree(0,p[0]+.5,p[1]+.5,2.1,R()<.5);block(0,p[0],p[1],0)}
  }else{
    // the hotel: a big tree in the lobby, and one on every floor
    for(let f=0;f<NF;f++){const d=DM[f];let best=-1e9,bi=-1;
      for(let x=2;x<W-2;x++)for(let z=2;z<D-2;z++){const i=x+z*W;if(d[i]<2||BAN[f][i])continue;const s=Math.min(d[i],4)*3-Math.hypot(x-W/2,z-D/2)*.15;if(s>best){best=s;bi=i}}
      if(bi<0)continue;const x=bi%W,z=(bi/W)|0,ceil=wallH(f);buildTree(f,x+.5,z+.5,Math.min(f===0?2.6:2.3,(ceil-.5)/1.08),f%2===0);block(f,x,z,0);
      if(f===0||f===5){const p=pick_(f,2,7);if(p){buildTree(f,p[0]+.5,p[1]+.5,Math.min(2.1,(ceil-.5)/1.08),true);block(f,p[0],p[1],0)}}}
  }
}
try{placeTrees()}catch(e){console.warn('xmas trees',e)}
// one warm light from the nearest tree (the light count stays fixed, so no shaders rebuild mid-game)
const TL=new THREE.PointLight(0xffc888,0,10,2);TL.castShadow=false;scene.add(TL);

// ============================================================ snow on the ground, roofs and trees (outdoor maps)
const XS={on:{value:1},map:{value:new THREE.Vector4(W,D,surf(0),2.6)},mask:{value:null}};
if(OPEN){const data=new Uint8Array(W*D*4);for(let i=0;i<W*D;i++){data[i*4]=ROOF[i]?255:0;data[i*4+1]=grid[0][i]===T.WATER?255:0;data[i*4+3]=255}
  const tx=new THREE.DataTexture(data,W,D,THREE.RGBAFormat);tx.magFilter=tx.minFilter=THREE.LinearFilter;tx.needsUpdate=true;XS.mask.value=tx}
const XS_NOISE=`varying vec3 vXsW;varying vec3 vXsN;uniform sampler2D xsMask;uniform vec4 xsMap;uniform float xsOn;
float xsH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float xsN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(xsH(i),xsH(i+vec3(1,0,0)),f.x),mix(xsH(i+vec3(0,1,0)),xsH(i+vec3(1,1,0)),f.x),f.y),mix(mix(xsH(i+vec3(0,0,1)),xsH(i+vec3(1,0,1)),f.x),mix(xsH(i+vec3(0,1,1)),xsH(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const XS_CFG={ground:[.42,.72,-1],tree:[.5,.92,.5]};
function xsCode(m){const c=XS_CFG[m.userData.xsCfg]||XS_CFG.ground,std=!!m.isMeshStandardMaterial;
  return`{vec3 xn=normalize(vXsN);float xsUp=smoothstep(${c[0].toFixed(2)},${c[1].toFixed(2)},xn.y);
  if(xsUp>0.){vec2 xuv=vXsW.xz/xsMap.xy;float xm=1.;
    if(xuv.x>0.&&xuv.y>0.&&xuv.x<1.&&xuv.y<1.){vec4 mk=texture2D(xsMask,xuv);float yy=vXsW.y-xsMap.z;xm*=1.-mk.r*(1.-step(xsMap.w,yy));xm*=1.-mk.g*(1.-step(.6,yy));}
    float xn1=xsN(vXsW*.8),xn2=xsN(vXsW*3.3),xs=xn1*.65+xn2*.35;
    float k=xsUp*xm*xsOn*${c[2]<0?'(.9+.1*xs)':`smoothstep(${c[2].toFixed(2)},${(c[2]+.18).toFixed(2)},xs+xsUp*.25-.1)`};
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.93)*(.94+.1*xn2),k);
    ${std?'roughnessFactor=mix(roughnessFactor,.6,k);metalnessFactor*=1.-k;':''}
    float xsd=length(vXsW-cameraPosition);totalEmissiveRadiance+=vec3(.85,.92,1.)*k*step(.965,xsH(floor(vXsW*45.)))*.5*(1.-smoothstep(4.,14.,xsd));}}`}
const xsVert=`{vec4 xw=vec4(transformed,1.);vec3 xnn=objectNormal;
#ifdef USE_INSTANCING
xw=instanceMatrix*xw;xnn=mat3(instanceMatrix)*xnn;
#endif
vXsW=(modelMatrix*xw).xyz;vXsN=normalize(mat3(modelMatrix)*xnn);}`;
const DEF_KEY=THREE.Material.prototype.customProgramCacheKey;
function snowPatch(m){if(!m||m.userData.xs||m.userData.noXs||m.transparent||m.userData.glass||m.userData.gun||m.skinning||m.morphTargets)return;
  if(!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return;
  m.userData.xs=1;const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey,cfg=m.userData.xsCfg||'g';
  const baseKey=prevKey===DEF_KEY?()=>String(prev):()=>prevKey.call(m);
  m.onBeforeCompile=function(sh,r){prev.call(this,sh,r);
    if(!sh.vertexShader.includes('#include <fog_vertex>')||!sh.fragmentShader.includes('#include <emissivemap_fragment>'))return;
    sh.uniforms.xsMask=XS.mask;sh.uniforms.xsMap=XS.map;sh.uniforms.xsOn=XS.on;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vXsW;varying vec3 vXsN;').replace('#include <fog_vertex>','#include <fog_vertex>\n'+xsVert);
    let fs=sh.fragmentShader.replace('#include <common>','#include <common>\n'+XS_NOISE);const code=xsCode(this);
    const tag=fs.includes('#include <lights_physical_fragment>')?'#include <lights_physical_fragment>':fs.includes('#include <lights_phong_fragment>')?'#include <lights_phong_fragment>':null;
    sh.fragmentShader=tag?fs.replace(tag,code+'\n'+tag):fs.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+code)};
  m.customProgramCacheKey=function(){return baseKey()+'|xs:'+cfg};m.needsUpdate=true}
function snowWorld(){if(!OPEN||!XS.mask.value)return;const skip=new Set();try{for(const z of lobbyZ)if(z.m&&z.m.g)z.m.g.traverse(o=>skip.add(o))}catch(e){}
  for(const e of(typeof enemies!=='undefined'?enemies:[]))if(e.mesh)e.mesh.traverse(o=>skip.add(o));
  let n=0;scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||skip.has(o))return;let p=o.parent;while(p){if(p===camera)return;p=p.parent}
    for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m&&!m.userData.xs&&!m.userData.noXs){snowPatch(m);if(m.userData.xs)n++}}});XM.snowMats=n}
XM.snowPatch=snowPatch;

// ============================================================ falling snow, winter sky
function snowfall(){if(!OPEN)return;if(MAP==='frost'&&snow)return;if(snow)scene.remove(snow);
  const N=HI?3600:2000,sp=new Float32Array(N*3);for(let i=0;i<N;i++){sp[i*3]=rr(-30,30);sp[i*3+1]=rr(0,25);sp[i*3+2]=rr(-30,30)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const map=canvasTex(32,32,g=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)},true);
  snow=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,map,size:.13,transparent:true,opacity:.9,depthWrite:false}));snow.frustumCulled=false;snow.userData.soft=1;snow.userData.spd=.75;scene.add(snow)}
function winterSky(){if(!OPEN||MAP==='frost'||!scene.fog)return;const c=scene.fog.color,lum=c.r*.3+c.g*.59+c.b*.11;
  if(lum>=.3){c.lerp(new THREE.Color(0xdde5ee),.35);for(const l of scene.children)if(l.isDirectionalLight)l.intensity*=.85}else c.lerp(new THREE.Color(0x2a3448),.3)}

// ============================================================ presents to find
const GIFTS=[];XM.GIFTS=GIFTS;
const BEAM_MAT=new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending});
const BEAM_GEO=new THREE.CylinderGeometry(.18,.32,4.5,10,1,true);BEAM_GEO.translate(0,2.25,0);
const GMAX=MPM?(typeof BR!=='undefined'&&BR?14:7):6;let nextGift=0,reach0=null;
function giftCellOK(f,x,z){const i=x+z*W;if(x<1||z<1||x>=W-1||z>=D-1||grid[f][i]!==0||BAN[f][i])return false;if(!OPEN&&shaftCell(x,z))return false;
  const fl=flowF[f];if(fl&&fl.length===W*D&&fl[i]>=0)return true;if(fl&&!MPM)return false;
  if(OPEN){if(!reach0){try{reach0=reachSet(grid[0],mapStart())}catch(e){reach0=new Uint8Array(W*D).fill(1)}}return!!reach0[i]}return true}
function spawnGift(x,z,f,dropped){const g=new THREE.Group(),box=makeGift(.42);g.add(box);const beam=new THREE.Mesh(BEAM_GEO,BEAM_MAT);g.add(beam);
  g.position.set(x,surf(f),z);g.rotation.y=Math.random()*6;(floorGroups[f]||scene).add(g);GIFTS.push({x,z,f,g,box,t:0,dropped});if(dropped)try{emit(x,surf(f)+.6,z,0xffe08a,10,2.5,.07,.7,4)}catch(e){}}
function trySpawnGift(){const f=P.floor|0;for(let k=0;k<60;k++){const x=1+((Math.random()*(W-2))|0),z=1+((Math.random()*(D-2))|0);const d=Math.hypot(x+.5-P.x,z+.5-P.z);
    if(d<7||d>(OPEN?55:30))continue;if(!giftCellOK(f,x,z))continue;if(GIFTS.some(g=>g.f===f&&Math.hypot(g.x-x,g.z-z)<6))continue;spawnGift(x+.5,z+.5,f,false);return true}return false}
function openGift(gf){gf.g.parent&&gf.g.parent.remove(gf.g);XEV.gifts++;saveX();chime();try{emit(gf.x,surf(gf.f)+.5,gf.z,0xff3040,14,3,.07,.8,6);emit(gf.x,surf(gf.f)+.5,gf.z,0xffe060,14,3,.07,.8,6)}catch(e){}
  let sub='';
  if(!MPM){const r=Math.random();
    if(r<.3){addPoints(500,true);sub='+500 points'}
    else if(r<.52){applyPowerup(pick(['ammo','insta','double']),false);return}
    else if(r<.68){P.grenades=Math.max(P.grenades|0,4);sub='Grenades restocked'}
    else if(r<.88){addPoints(1000,true);sub='+1000 points'}
    else{addPoints(1500,true);sub='A big one! +1500 points'}}
  else{for(const w of P.guns||[])try{w.res=def(w).reserve}catch(e){}if(P.maxHp)P.hp=P.maxHp;P.grenades=Math.max(P.grenades|0,2);sub='Ammo and health restored';
    if(typeof BR!=='undefined'&&BR&&window.PLUS2&&PLUS2.makeLootExact&&Math.random()<.5)try{PLUS2.makeLootExact({kind:'armor',rar:2,x:gf.x+.8,z:gf.z});sub+=' + armor'}catch(e){}}
  showMsg('&#127873; PRESENT!',sub+` &middot; ${XEV.gifts} opened`,2.4)}
function updGifts(dt){if(P.mpDead)return;if(now>nextGift&&GIFTS.length<GMAX){if(trySpawnGift())nextGift=now+rr(6,14);else nextGift=now+2}
  for(let i=GIFTS.length-1;i>=0;i--){const g=GIFTS[i];g.t+=dt;g.box.rotation.y+=dt*.9;g.box.position.y=.08+Math.abs(Math.sin(g.t*2.2))*.12;g.g.visible=OPEN||g.f===P.floor;
    if(g.f===(P.floor|0)&&Math.hypot(P.x-g.x,P.z-g.z)<1.05){GIFTS.splice(i,1);openGift(g);continue}
    if(g.t>(g.dropped?40:150)){g.g.parent&&g.g.parent.remove(g.g);GIFTS.splice(i,1)}}}
if(!MPM){const _ke=killEnemy;killEnemy=function(e){const r=_ke.apply(this,arguments);try{if(state==='play'&&e&&e.type==='zombie'&&Math.random()<.035&&GIFTS.length<GMAX+4)spawnGift(e.x,e.z,e.f|0,true)}catch(_){}return r}}

// ============================================================ every frame
const _c=new THREE.Color();
function twinkle(dt){const cx=camera.position.x,cz=camera.position.z;let best=null,bd=1e9;
  for(const t of TREES){const d=Math.hypot(t.x-cx,t.z-cz);if(!OPEN&&t.f!==P.floor)continue;if(d<bd){bd=d;best=t}
    t.star.rotation.y+=dt*.8;if(d>(t.h>5?120:60))continue;
    for(let i=0;i<t.base.length;i++){const p=t.ph[i],s=t.warm?.75+.25*Math.sin(now*2.2+p):(Math.sin(now*1.7+p)>-.2?1:.15)*(.85+.15*Math.sin(now*9+p));_c.copy(t.base[i]).multiplyScalar(2.2*s);t.bulbs.setColorAt(i,_c)}
    t.bulbs.instanceColor.needsUpdate=true}
  if(best&&bd<(best.h>5?30:16)){TL.position.set(best.x,surf(best.f)+best.h*.55,best.z);TL.distance=best.h*2.4;const k=(best.h>5?2.2:1.3)*(.9+.1*Math.sin(now*3));TL.intensity+=(k-TL.intensity)*Math.min(1,dt*4);TL.color.setHex(best.warm?0xffc888:0xffaacc)}
  else TL.intensity=Math.max(0,TL.intensity-dt*3)}
const _update=update;update=function(dt){_update(dt);try{twinkle(dt)}catch(e){}if(state!=='play')return;try{updGifts(dt)}catch(e){console.warn('gifts',e)}};
let jingled=false;const merry=()=>{if(!jingled){jingled=true;later(.6,()=>{try{jingle()}catch(e){}});later(1.2,()=>showMsg('&#10052; MERRY CHRISTMAS &#10052;','Find the presents hidden around the map',3.2))}nextGift=now+3};
const _startGame=startGame;startGame=function(){const r=_startGame.apply(this,arguments);try{merry()}catch(e){}return r};
const _startMP=startMP;startMP=function(){const r=_startMP.apply(this,arguments);try{merry()}catch(e){}return r};

// after every add-on has built its part of the map (cars, helicopters...): snow everything, then start the snowfall
const finish=()=>{try{snowWorld()}catch(e){console.warn('xmas snow',e)}try{snowfall();winterSky()}catch(e){console.warn('xmas sky',e)}
  if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;console.log('Winter Wonderland loaded',{trees:TREES.length,snowMaterials:XM.snowMats||0})};
if(document.readyState==='loading')addEventListener('DOMContentLoaded',finish);else setTimeout(finish,0);
})();

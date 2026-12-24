// Hotel of the Dead - procedural hotel layout (Zombies, THE GRAND HOTEL).
// Loaded BEFORE the main script. index.html's boot calls HOTD_PROC.apply() right after buildGrids(),
// so the generated grid is what buildWorld / buildItems / buildSpawns / minimaps all see.
// Keeps fixed: outer shell, elevator shaft + doors, the two corridor walls (wall-buys hang on them),
// every item / machine cell and the cell you stand on to use it, the Broodmother's spot on The Nest.
// Randomised from a seed: room sizes, doors, closets, room-to-room doors, furniture, corridor barricades,
// lobby desk and pillars, Nest pillars and ruined walls. A repair pass then guarantees every open cell
// can be walked to from the elevator.
// URL: ?seed=123 replays a layout, ?layout=classic uses the original hotel. Online co-op uses the
// original hotel unless a seed is in the URL (every player must build the same map).
(function(){
  const Q=new URLSearchParams(location.search);
  let pref='random';try{pref=localStorage.getItem('hotd_layout')||'random'}catch(e){}
  const urlSeed=parseInt(Q.get('seed'),10);
  const classic=Q.get('layout')==='classic'||(Q.get('layout')!=='random'&&pref==='classic')||(Q.get('online')==='1'&&!(urlSeed>0));
  const seed=urlSeed>0?urlSeed:1+Math.floor(Math.random()*999999);
  let s=seed>>>0;
  const R=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  const ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const ch=a=>a[Math.floor(R()*a.length)];

  const P={seed,classic,applied:false,rooms:0,decals:0};
  window.HOTD_PROC=P;

  // ---- procedural noise: seeded 2D Perlin gradient noise + fBm (own RNG stream, so it never shifts the layout RNG) ----
  const noiseOff=Q.get('noise')==='0';
  const PERM=(()=>{let ns=(seed^0x9E3779B9)>>>0;const NR=()=>{ns=(ns+0x6D2B79F5)>>>0;let t=ns;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
    const p=new Uint8Array(256);for(let i=0;i<256;i++)p[i]=i;for(let i=255;i>0;i--){const j=Math.floor(NR()*(i+1));const t=p[i];p[i]=p[j];p[j]=t}
    const pp=new Uint8Array(512);for(let i=0;i<512;i++)pp[i]=p[i&255];return pp})();
  const GX=[1,-1,1,-1,1,-1,0,0],GY=[1,1,-1,-1,0,0,1,-1];
  const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+(b-a)*t;
  function noise2(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,X=xi&255,Y=yi&255;
    const g=(h,dx,dy)=>{h&=7;return GX[h]*dx+GY[h]*dy};
    const aa=PERM[PERM[X]+Y],ab=PERM[PERM[X]+Y+1],ba=PERM[PERM[X+1]+Y],bb=PERM[PERM[X+1]+Y+1],u=fade(xf),v=fade(yf);
    return lerp(lerp(g(aa,xf,yf),g(ba,xf-1,yf),u),lerp(g(ab,xf,yf-1),g(bb,xf-1,yf-1),u),v)*1.4}
  function fbm(x,y,oct=4){let a=0,amp=1,f=1,n=0;for(let i=0;i<oct;i++){a+=noise2(x*f,y*f)*amp;n+=amp;amp*=.5;f*=2}return a/n}
  // per-floor "decay" in 0..1: where the hotel is most wrecked, filthy and overgrown
  const decay=(f,x,z)=>Math.max(0,Math.min(1,.5+.85*fbm(x*.13+f*17.3,z*.13-f*9.1,3)));
  P.noise2=noise2;P.fbm=fbm;P.decay=decay;

  // ---- normal mapping: tangent-space normal maps generated from a height field (Sobel, wrapping edges) ----
  // heightAt(x,y) in 0..1 over a w x h grid; strength scales the slopes. Green is +v (OpenGL convention, CanvasTexture flipY).
  function normalCanvas(w,h,heightAt,strength){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;
    const H=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)H[x+y*w]=heightAt(x,y);
    const at=(x,y)=>H[((x+w)%w)+((y+h)%h)*w];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=(at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1))-(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1));
      const dy=(at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1))-(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1));
      let nx=-dx*strength,ny=dy*strength,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const i=(x+y*w)*4;
      d[i]=(nx*.5+.5)*255;d[i+1]=(ny*.5+.5)*255;d[i+2]=(nz*.5+.5)*255;d[i+3]=255}
    g.putImageData(im,0,0);return c}
  // a normal map for one of the game's canvas textures: height from brightness (mortar, grout and seams are darker, so they sink)
  function normalFromTex(t,strength,detail){const img=t&&t.image;if(!img||!img.width)return null;const w=img.width,h=img.height;
    let src;try{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0);src=g.getImageData(0,0,w,h).data}catch(e){return null}
    const nc=normalCanvas(w,h,(x,y)=>{const i=(x+y*w)*4;return(.2126*src[i]+.7152*src[i+1]+.0722*src[i+2])/255+(detail?fbm(x/w*8,y/h*8,3)*detail:0)},strength*Math.max(1,Math.max(w,h)/64));
    const n=new THREE.CanvasTexture(nc);n.wrapS=t.wrapS;n.wrapT=t.wrapT;n.repeat.copy(t.repeat);n.magFilter=t.magFilter;n.minFilter=t.minFilter;n.generateMipmaps=t.generateMipmaps;n.anisotropy=t.anisotropy;return n}
  P.normalCanvas=normalCanvas;P.normalFromTex=normalFromTex;
  // ---- roughness maps: G = roughness (what MeshStandardMaterial.roughnessMap reads), R = 1 - roughness (what Phong's specularMap reads)
  const rmapOff=Q.get('rmap')==='0';
  function roughCanvasTex(w,RT){const c=document.createElement('canvas');c.width=w;c.height=RT.length/w;const g=c.getContext('2d'),im=g.createImageData(c.width,c.height),d=im.data;
    for(let i=0;i<RT.length;i++){const r=RT[i];d[i*4]=(1-r)*255;d[i*4+1]=r*255;d[i*4+2]=0;d[i*4+3]=255}
    g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
  // a roughness map for one of the game's canvas textures: dark grout, seams and pores are rough, raised faces polished,
  // plus fBm scuffing so the shine is uneven (worn paths, smudges)
  function roughFromTex(t,base,contrast,scuff){const img=t&&t.image;if(!img||!img.width)return null;const w=img.width,h=img.height;let src;
    try{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0);src=g.getImageData(0,0,w,h).data}catch(e){return null}
    let mean=0;for(let i=0;i<w*h;i++)mean+=(.2126*src[i*4]+.7152*src[i*4+1]+.0722*src[i*4+2])/255;mean/=w*h;
    const RT=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=x+y*w,l=(.2126*src[i*4]+.7152*src[i*4+1]+.0722*src[i*4+2])/255;
      RT[i]=Math.max(.03,Math.min(1,base-(l-mean)*contrast+fbm(x/w*5+3.3,y/h*5+1.1,4)*scuff))}
    const r=roughCanvasTex(w,RT);r.wrapS=t.wrapS;r.wrapT=t.wrapT;r.repeat.copy(t.repeat);r.magFilter=t.magFilter;r.minFilter=t.minFilter;r.generateMipmaps=t.generateMipmaps;r.anisotropy=t.anisotropy;return r}
  P.roughFromTex=roughFromTex;
  const nmapOff=Q.get('nmap')==='0';
  // Medium / High: the hotel's Lambert tiles (lit per vertex, no normal maps) become per-pixel Phong with generated normal maps.
  // Ultra / Cinematic already use scanned PBR normal maps on these surfaces, and Low stays as fast as it was.
  function normalMapHotel(){
    if(nmapOff||REALISM||settings.quality==='low'||typeof MAT==='undefined'||typeof THEMES==='undefined')return;
    // [normal strength, specular colour, shininess, normal detail, roughness base, roughness contrast, scuff]
    const look=new Map([[MAT.brick,[2.6,0x202020,10,.25,.8,1.2,.2]],[MAT.stone,[2.6,0x1c1c1c,10,.25,.75,1.2,.25]],[MAT.wood,[1.6,0x2a241c,22,.1,.5,1,.3]],[MAT.metal,[1.2,0x707070,45,.05,.35,.8,.35]],
      [MAT.quartz,[.9,0x555555,80,.03,.15,.8,.25]],[MAT.ceiling,[1.1,0x101010,6,.12,.85,.5,.1]],[MAT.bed,[1.2,0x0c0c0c,5,.15,.9,.3,.08]]]);
    THEMES.forEach((th,i)=>{if(!look.has(th.floor))look.set(th.floor,i===0?[.8,0x4a4a4a,70,.03,.12,1,.3]:[1.4,0x0c0c0c,4,.3,.92,.3,.08]);if(!look.has(th.wall))look.set(th.wall,[.9,0x181818,12,.08,.6,.8,.25])});
    const swap=new Map();P.normalMaps=0;
    for(const[m,[str,spec,shin,det,rb,rc,rs]]of look){if(!m||!m.map||m.transparent)continue;const nm=normalFromTex(m.map,str,det);if(!nm)continue;
      const sm=rmapOff?null:roughFromTex(m.map,rb,rc,rs);
      const ph=new THREE.MeshPhongMaterial(Object.assign({map:m.map,color:m.color.clone(),normalMap:nm,normalScale:new THREE.Vector2(1,1),specular:spec,shininess:shin,userData:Object.assign({},m.userData,{nmap:1})},sm?{specularMap:sm}:{}));
      swap.set(m,ph);P.normalMaps++}
    for(const k in MAT)if(swap.has(MAT[k]))MAT[k]=swap.get(MAT[k]);
    for(const th of THEMES){if(swap.has(th.floor))th.floor=swap.get(th.floor);if(swap.has(th.wall))th.wall=swap.get(th.wall)}
  }

  P.apply=function(){
    if(typeof MAP==='undefined'||MAP!=='hotel'||OPEN)return;
    try{normalMapHotel()}catch(e){console.warn('hotd-proc normal maps',e)}
    // noise-painted grime goes on after buildWorld (classic hotel too: it is only decoration)
    if(!noiseOff&&typeof window.buildWorld==='function'){const bw=window.buildWorld;window.buildWorld=function(){bw.apply(this,arguments);try{paintDecay()}catch(e){console.warn('hotd-proc decals',e)}}}
    try{if(window.HOTD_FX)HOTD_FX.boot()}catch(e){console.warn('hotd-fx boot',e)}
    if(classic)return;
    for(let f=0;f<NF;f++)genFloor(f);
    P.applied=true;
    try{console.log('[hotd-proc] hotel layout #'+seed+', '+P.rooms+' rooms')}catch(e){}
  };

  function genFloor(f){
    const g=grid[f],at=(x,z)=>g[x+z*W],set=(x,z,t)=>{if(x>0&&z>0&&x<W-1&&z<D-1)g[x+z*W]=t};
    const inShaftBox=(x,z)=>x>=13&&x<=18&&z>=1&&z<=7;
    // cells that must stay open, and wall cells that must stay walls
    const keepOpen=new Set(),keepWall=new Set(),K=(x,z)=>x+z*W;
    for(const d of ITEM_DEFS){if(d.f!==f)continue;const fc=FACE[d.face];
      keepOpen.add(K(d.x+fc.dx,d.z+fc.dz));
      if(d.kind==='wall'||d.kind==='trap')keepWall.add(K(d.x,d.z));else keepOpen.add(K(d.x,d.z));
      if(d.rect)for(let x=d.rect[0];x<=d.rect[2];x++)for(let z=d.rect[1];z<=d.rect[3];z++)keepOpen.add(K(x,z))}
    for(const x of[14,15,16,17])keepOpen.add(K(x,8)),keepOpen.add(K(x,9));
    if(f===BOSS_F)for(let x=BOSS_POS[0]-3|0;x<=BOSS_POS[0]+3;x++)for(let z=BOSS_POS[1]-3|0;z<=BOSS_POS[1]+3;z++)keepOpen.add(K(x,z));
    const free=(x,z)=>!keepOpen.has(K(x,z))&&!keepWall.has(K(x,z));
    const dec=(x,z)=>noiseOff?.5:decay(f,x,z);

    // wipe the interior (not the shell or the shaft)
    for(let x=1;x<W-1;x++)for(let z=1;z<D-1;z++)if(!inShaftBox(x,z))set(x,z,T.AIR);

    if(f===5){nest();}
    else{
      // corridor walls
      for(let x=1;x<W-1;x++){if(x<13||x>18)set(x,7,T.WALL);if(f>0)set(x,13,T.WALL)}
      const furn=FURN[f];
      strip(1,12,1,6,7,furn);strip(19,W-2,1,6,7,furn);
      if(f>0)strip(1,W-2,14,D-2,13,furn);else lobby();
      corridor();
    }
    repair();

    // a row of rooms between x0..x1, z0..z1, opening onto the corridor wall row cw
    function strip(x0,x1,z0,z1,cw,furn){
      const near=cw<z0?z0:z1,far=cw<z0?z1:z0,dz=cw<z0?1:-1;
      let a=x0;
      while(a<=x1){
        let w=ri(3,6),b=a+w-1;if(x1-b<3)b=x1;
        if(b<x1)for(let z=z0;z<=z1;z++)set(b+1,z,T.WALL);
        room(a,b,z0,z1,cw,near,far,dz,furn);
        if(b<x1&&R()<.4)set(b+1,ri(z0+1,z1-1),T.AIR);   // door to the next room
        a=b+2;
      }
    }
    function room(a,b,z0,z1,cw,near,far,dz,furn){
      P.rooms++;
      // 1-2 doors onto the corridor
      const doors=[];const nd=b-a>=4&&R()<.35?2:1;
      for(let k=0;k<nd;k++){for(let t=0;t<12;t++){const x=ri(a,b);if(!free(x,cw))continue;
        set(x,cw,T.AIR);doors.push(x);if(R()<.4&&x+1<=b&&free(x+1,cw)){set(x+1,cw,T.AIR);doors.push(x+1)}break}}
      const doorSet=new Set(doors);
      // closet / bathroom at the back of wide rooms
      let backZ=null;
      if(b-a>=4&&R()<.35){const zz=far-dz*2;for(let x=a;x<=b;x++)set(x,zz,T.WALL);set(ri(a+1,b-1),zz,T.AIR);backZ=zz}
      // furniture: never on the cell just inside a door, never on kept cells
      const ok=(x,z)=>x>=a&&x<=b&&at(x,z)===T.AIR&&free(x,z)&&!(z===near&&(doorSet.has(x)||doorSet.has(x-1)||doorSet.has(x+1)))&&(backZ===null||Math.abs(z-backZ)>0||false);
      let dsum=0,dn=0;for(let x=a;x<=b;x++)for(let z=Math.min(z0,z1);z<=Math.max(z0,z1);z++){dsum+=dec(x,z);dn++}
      const rd=dsum/dn;   // how wrecked this room is
      let n=ri(1,b-a>=4?3:2);if(rd>.62)n+=ri(1,2);   // wrecked rooms: furniture shoved everywhere
      if(rd<.35&&n>1)n--;                              // tidy rooms stay sparse
      for(let i=0;i<n;i++){const kind=ch(furn);
        for(let t=0;t<10;t++){
          if(kind==='bed'){const x=ri(a,b),z=backZ===null?far:backZ-dz,z2=z-dz;if(ok(x,z)&&ok(x,z2)){set(x,z,T.BED);set(x,z2,T.BED);break}}
          else if(kind==='table'){const z=ri(Math.min(z0,z1)+1,Math.max(z0,z1)-1),xa=ri(a,b),xb=Math.min(b,xa+ri(1,2));let good=true;for(let x=xa;x<=xb;x++)if(!ok(x,z))good=false;if(good){for(let x=xa;x<=xb;x++)set(x,z,T.DESK);break}}
          else{const x=ri(a,b),z=ri(Math.min(z0,z1),Math.max(z0,z1));if(ok(x,z)){set(x,z,kind==='pillar'?T.PILLAR:T.DESK);break}}
        }}
    }
    // corridor barricades (overturned desks) that leave a narrow gap
    function corridor(){
      if(f===0)return;
      const nb=f>=3?ri(1,2):ri(0,1);
      for(let i=0;i<nb;i++){for(let t=0;t<20;t++){
        // barricades go up where the noise says the floor is most wrecked
        let x=3,bx=-1;for(const c of[3,4,5,6,10,11,12,19,20,21,22,23]){const v=dec(c,10)+R()*.3;if(v>bx){bx=v;x=c}}if(t>0)x=ch([3,4,5,6,10,11,12,19,20,21,22,23]);let good=true;for(let z=8;z<=12;z++)if(!free(x,z))good=false;if(!good)continue;
        const gap=ri(8,12);for(let z=8;z<=12;z++)if(Math.abs(z-gap)>(R()<.5?0:1))set(x,z,T.DESK);break}}
      // a couple of loose desks / pillars along the walls
      for(let i=0;i<ri(1,3)+(f>=2?2:0);i++){const x=ri(2,W-3),z=ch([8,12]);if(R()>dec(x,z)+.15)continue;if(at(x,z)===T.AIR&&free(x,z)&&at(x,z===8?7:13)!==T.AIR)set(x,z,ch([T.DESK,T.DESK,T.PILLAR]))}
    }
    // the lobby's south half: reception desk, pillars, seating
    function lobby(){
      const len=ri(6,13),x0=ri(3,W-4-len),z=ri(15,16);
      for(let x=x0;x<x0+len;x++)if(free(x,z))set(x,z,T.DESK);
      if(R()<.6){set(x0,z-1,T.DESK);set(x0+len-1,z-1,T.DESK)}   // wraparound ends
      const np=ri(1,3);for(let i=0;i<np;i++){const px=ri(3,10),pz=ri(10,17);for(const x of[px,W-1-px])if(at(x,pz)===T.AIR&&free(x,pz))set(x,pz,T.PILLAR)}
      for(let i=0;i<ri(2,4);i++){const x=ri(2,W-3),zz=ri(14,18);if(at(x,zz)===T.AIR&&free(x,zz)&&zz!==18)set(x,zz,T.BED)}   // low sofas
    }
    // The Nest: open arena with random pillars and ruined wall stubs
    function nest(){
      const np=ri(6,11);for(let i=0,t=0;i<np&&t<200;t++){const x=ri(2,W-3),z=ri(2,D-3);if(R()>dec(x,z))continue;i++;if(at(x,z)===T.AIR&&free(x,z)&&!inShaftBox(x,z)&&z!==8)set(x,z,T.PILLAR)}
      const nw=ri(2,4);for(let i=0;i<nw;i++){const horiz=R()<.5,L=ri(2,4),x=ri(2,W-6),z=ri(3,D-5);
        for(let k=0;k<L;k++){const cx=horiz?x+k:x,cz=horiz?z:z+k;if(at(cx,cz)===T.AIR&&free(cx,cz)&&!inShaftBox(cx,cz)&&cz>9)set(cx,cz,T.WALL)}}
    }
    // make every open cell reachable from the elevator, by clearing the fewest movable cells
    function repair(){
      const open=t=>t===T.AIR||t===T.WATER;
      const fixed=(x,z)=>{const t=at(x,z);return t===T.BRICK||t===T.METAL||t===T.DOOR||inShaftBox(x,z)||keepWall.has(K(x,z))};
      for(let it=0;it<300;it++){
        const reach=new Uint8Array(W*D),qu=[K(15,8),K(16,8)];for(const k of qu)reach[k]=1;
        for(let i=0;i<qu.length;i++){const k=qu[i],x=k%W,z=(k/W)|0;for(const[dx,dz]of N4){const nx=x+dx,nz=z+dz,nk=K(nx,nz);if(nx<1||nz<1||nx>=W-1||nz>=D-1||reach[nk]||inShaftBox(nx,nz))continue;if(open(at(nx,nz))){reach[nk]=1;qu.push(nk)}}}
        let lost=false;for(let x=1;x<W-1&&!lost;x++)for(let z=1;z<D-1;z++)if(!inShaftBox(x,z)&&open(at(x,z))&&!reach[K(x,z)]){lost=true;break}
        if(!lost)return;
        // BFS out of the reachable area through clearable cells to the nearest unreachable open cell
        const prev=new Int32Array(W*D).fill(-2),q2=[];for(let k=0;k<W*D;k++)if(reach[k]){prev[k]=-1;q2.push(k)}
        let hit=-1;
        for(let i=0;i<q2.length&&hit<0;i++){const k=q2[i],x=k%W,z=(k/W)|0;for(const[dx,dz]of N4){const nx=x+dx,nz=z+dz,nk=K(nx,nz);if(nx<1||nz<1||nx>=W-1||nz>=D-1||prev[nk]!==-2||fixed(nx,nz))continue;prev[nk]=k;
          if(open(at(nx,nz))&&!reach[nk]){hit=nk;break}q2.push(nk)}}
        if(hit<0){for(let x=1;x<W-1;x++)for(let z=1;z<D-1;z++)if(!inShaftBox(x,z)&&open(at(x,z))&&!reach[K(x,z)])g[K(x,z)]=T.WALL;return}
        for(let k=hit;k>=0&&prev[k]!==-1;k=prev[k])if(!open(g[k]))g[k]=T.AIR;
      }
    }
  }
  // ---- noise-painted decay: grime, dried blood, water stains and mold, generated from fBm, placed by the decay field ----
  function paintDecay(){
    if(typeof floorGroups==='undefined'||!floorGroups.length)return;
    const S=128;
    // each stain texture is fBm noise cut by a soft, noisy-edged blob
    let HT=new Float32Array(S*S),RT=new Float32Array(S*S);
    const tex=(rgb,ox,oy,opt={})=>{HT=new Float32Array(S*S);RT=new Float32Array(S*S);const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data;
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S-.5,v=y/S-.5,r=Math.hypot(u,v)*2;
        const n=fbm(u*opt.sc+ox,v*opt.sc+oy,5),edge=fbm(u*3+ox+50,v*3+oy,3)*.35;
        let a=(n*.5+.5)*opt.k-(r+edge)*opt.fall+opt.bias;
        if(opt.ring){const rr=Math.abs(r+edge-.62);a=Math.max(a*.35,(.12-rr)*7)}   // water stain: dark tide line
        a=Math.max(0,Math.min(1,a))*opt.max;const i=(x+y*S)*4,sh=.75+.5*(n*.5+.5);
        // roughness: opt.r0 where the stain is thickest, rising by opt.rE toward its thin, dried edge, broken up by noise
        RT[x+y*S]=Math.max(.02,Math.min(1,(opt.r0==null?.9:opt.r0)+(1-Math.min(1,a/Math.max(.05,opt.max)))*(opt.rE||0)+fbm(u*14+ox+9,v*14+oy,3)*(opt.rN==null?.1:opt.rN)));
        HT[x+y*S]=a*(opt.hb||.6)+(n*.5+.5)*a*(opt.hn||.4)+(opt.ring?Math.max(0,.1-Math.abs(r+edge-.62))*4:0);
        d[i]=rgb[0]*sh;d[i+1]=rgb[1]*sh;d[i+2]=rgb[2]*sh;d[i+3]=a*255}
      g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
      if(!nmapOff&&settings.quality!=='low'){const ht=HT;const n=new THREE.CanvasTexture(normalCanvas(S,S,(x,y)=>ht[x+y*S],opt.bump||3));n.anisotropy=4;t.userData={nmap:n}}
      if(!rmapOff&&settings.quality!=='low'){t.userData=t.userData||{};t.userData.rmap=roughCanvasTex(S,RT)}
      return t};
    // lit, normal-mapped stains (Low keeps the old unlit ones): wet blood is glossy and raised, mold lumpy, grime flat and dull
    const mat=(t,look={})=>{const base={map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:true};
      const nm=t.userData&&t.userData.nmap;if(!nm)return new THREE.MeshBasicMaterial(base);
      Object.assign(base,{normalMap:nm,normalScale:new THREE.Vector2(1,1)});const rm=t.userData.rmap;
      if(REALISM)return new THREE.MeshStandardMaterial(Object.assign(base,rm?{roughnessMap:rm,roughness:1}:{roughness:look.rough==null?.9:look.rough},{metalness:0,envMapIntensity:look.env||1,userData:{noDet:1}}));
      return new THREE.MeshPhongMaterial(Object.assign(base,{specular:look.spec||0x080808,shininess:look.shin||6},rm?{specularMap:rm}:{}))};
    const K={
      grime:mat(tex([34,28,22],1.3,7.7,{sc:5,k:1.4,fall:1.25,bias:.15,max:.85,bump:1.5,r0:.8,rE:.15,rN:.15}),{rough:.95,spec:0x141210,shin:10}),
      grime2:mat(tex([26,24,20],9.1,2.2,{sc:9,k:1.6,fall:1.1,bias:0,max:.8,bump:2,r0:.75,rE:.2,rN:.2}),{rough:.92,spec:0x141210,shin:10}),
      blood:mat(tex([70,8,6],4.4,3.3,{sc:6,k:1.6,fall:1.4,bias:.1,max:.9,bump:5,hb:.8,hn:.3,r0:.1,rE:.75,rN:.18}),{rough:.22,spec:0x4a2828,shin:80}),
      water:mat(tex([60,46,28],7.2,5.5,{sc:4,k:.8,fall:.9,bias:.05,max:.7,ring:1,bump:2.5,r0:.7,rE:.25,rN:.15}),{rough:.8}),
      mold:mat(tex([38,52,22],2.8,8.8,{sc:11,k:1.9,fall:1.2,bias:-.05,max:.85,bump:7,hb:.3,hn:.9,r0:.88,rE:.1,rN:.1}),{rough:.97}),
      // puddles: a faint dark film that is almost a mirror in the middle (low roughness), with a few ripples
      puddle:mat(tex([9,9,11],5.9,1.7,{sc:3,k:1.3,fall:1.7,bias:.3,max:.74,bump:.7,hb:.15,hn:.15,r0:.02,rE:.45,rN:.06}),{rough:.05,spec:0xb0b0b0,shin:160,env:2.6}),
    };
    P.mats=K;P.puddles={};
    const geo=new THREE.PlaneGeometry(1,1),dum=new THREE.Object3D();
    let rs=(seed*7+13)>>>0;const DR=()=>{rs=(rs+0x6D2B79F5)>>>0;let t=rs;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
    for(let f=0;f<NF;f++){const grp=floorGroups[f];if(!grp)continue;const s=surf(f),h=wallH(f),g=grid[f];
      const lists={};const put=(k,px,py,pz,rx,ry,rz,sc)=>{(lists[k]=lists[k]||[]).push([px,py,pz,rx,ry,rz,sc])};
      const air=(x,z)=>x>0&&z>0&&x<W-1&&z<D-1&&g[x+z*W]===0&&!shaftCell(x,z);
      const solid=t=>t===T.WALL||t===T.BRICK||t===T.PILLAR;
      const nest=f===5;
      for(let x=1;x<W-1;x++)for(let z=1;z<D-1;z++){if(shaftCell(x,z))continue;const t=g[x+z*W];if(t!==0&&t!==T.BED&&t!==T.DESK)continue;
        const dv=decay(f,x,z),wet=fbm(x*.21+f*5.1+40,z*.21,3);
        // floor: grime everywhere decay is high, blood in the worst patches, mold where it is also damp
        if(DR()<(dv-.38)*1.6){const k=dv>.72&&DR()<.45?'blood':wet>.18&&dv>.55&&DR()<.5?'mold':DR()<.5?'grime':'grime2';
          put(k,x+.2+DR()*.6,s+.004+DR()*.004,z+.2+DR()*.6,-Math.PI/2,0,DR()*6.3,.8+DR()*1.3+(nest?.6:0))}
        // ceiling: water stains where the damp field is high
        if(!nest&&t===0&&wet>.12&&DR()<(wet-.05)*1.4){put('water',x+.5,s+h-.025,z+.5,Math.PI/2,0,DR()*6.3,1+DR()*1.2);
          // the leak drips into a puddle on the floor below
          if(wet>.2&&DR()<.65)put('puddle',x+.5+(DR()-.5)*.3,s+.009,z+.5+(DR()-.5)*.3,-Math.PI/2,0,DR()*6.3,1.1+DR()*1.4)}
        // walls: streaks and mold on faces next to open cells
        if(t===0)for(const[dx,dz]of N4){const wx=x+dx,wz=z+dz,wt=g[wx+wz*W];if(!solid(wt))continue;if(wt===T.BRICK&&(wx===0||wx===W-1||wz===0||wz===D-1)&&f<5&&DR()<.3)continue;
          if(DR()<(dv-.45)*.9){const k=wet>.15&&DR()<.6?'mold':dv>.75&&DR()<.35?'blood':'grime2';const sc=.7+DR()*1.1;
            put(k,x+.5+dx*.495,s+Math.min(h-.4,sc*.45+DR()*(nest?2.5:.9)),z+.5+dz*.495,0,Math.atan2(-dx,-dz),0,sc)}}
      }
      P.puddles[f]=(lists.puddle||[]).slice(0,260).map(b=>[b[0],b[1],b[2],b[6]]);
      for(const k in lists){const L=lists[k].slice(0,nest?400:260);const im=new THREE.InstancedMesh(geo,K[k],L.length);im.frustumCulled=false;im.renderOrder=1;im.name='procDecay_'+k;
        L.forEach((b,i)=>{dum.position.set(b[0],b[1],b[2]);dum.rotation.set(0,0,0);dum.rotation.order='YXZ';dum.rotation.y=b[4];dum.rotation.x=b[3];dum.rotation.z=b[5];dum.scale.set(b[6],b[6],1);dum.updateMatrix();im.setMatrixAt(i,dum.matrix)});
        grp.add(im);P.decals+=L.length}
    }
  }

  const FURN=[
    ['table','pillar','table'],                 // Lobby north side: offices, shops
    ['bed','bed','table','bed'],                // Guest Rooms
    ['table','table','table','pillar'],         // Conference Level
    ['bed','pillar','table','bed'],             // Spa & Suites (massage tables)
    ['bed','table','pillar','table'],           // Penthouse Hall
  ];

  // Zombies menu: RANDOM / CLASSIC layout pick, layout number, NEW LAYOUT
  window.addEventListener('DOMContentLoaded',()=>{try{
    if(typeof MAP==='undefined'||MAP!=='hotel'||typeof MODE==='undefined'||MODE!=='zm')return;
    const host=document.getElementById('diffPick');if(!host)return;
    const box=document.createElement('div');box.id='layoutPick';box.style.margin='6px 0';host.after(box);
    const go=extra=>{const q=new URLSearchParams();if(typeof DEBUG!=='undefined'&&DEBUG)q.set('debug','1');q.set('map','hotel');q.set('menu','Zm');for(const k in extra)q.set(k,extra[k]);location.search=q.toString()};
    const draw=()=>{box.innerHTML='<div class="lbl">Hotel layout</div><div id="layoutPills"></div><p class="note" id="layoutNote" style="margin:4px 0"></p>';
      pills(document.getElementById('layoutPills'),[['random','RANDOM'],['classic','CLASSIC']],classic?'classic':'random',id=>{try{localStorage.setItem('hotd_layout',id)}catch(e){}go({})});
      const note=document.getElementById('layoutNote');
      if(classic)note.textContent=Q.get('online')==='1'?'Online co-op uses the classic hotel.':'The original hand-built hotel.';
      else{note.innerHTML='Layout #'+seed+' &middot; '+P.rooms+' rooms. A new hotel is built every run. ';
        const b=document.createElement('button');b.className='btn pill';b.textContent='NEW LAYOUT';b.onclick=()=>go({});note.appendChild(b);
        const r=document.createElement('button');r.className='btn pill';r.textContent='KEEP THIS ONE';r.title='Reload with ?seed='+seed+' so this layout comes back';r.onclick=()=>go({seed});note.appendChild(r)}};
    draw();
  }catch(e){console.warn('hotd-proc menu',e)}});
})();

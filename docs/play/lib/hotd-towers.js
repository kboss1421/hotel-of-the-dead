// ============================================================================
// GRAVE SUITE+ : a detailed city skyline around Downtown
// Replaces the plain lit boxes with real-looking towers:
//   - three facade styles (glass curtain wall, brick office, concrete ribbon windows)
//     with mullions, window frames, blinds and random lit offices that glow at dusk
//   - storefronts at street level, setbacks on the tall ones, roof parapets,
//     air-conditioning units, water tanks, and antennas with blinking red lights
// Everything is merged into a handful of draw calls.
// ============================================================================
(function(){
if(/noplus/.test(location.search)||typeof THREE==='undefined'||MAP!=='downtown')return;
const rng=typeof seededRand==='function'?seededRand('towers'):Math.random;const rr=(a,b)=>a+rng()*(b-a);
const S=surf(0);

// ---------------------------------------------------------------- facade textures
// one tile = 8 bays x 12 floors; a bay is 3 m wide, a floor 3.6 m high
const BAY=3,FLOOR=3.6,TB=8,TF=12;
function facade(style){const w=512,h=768,bw=w/TB,fh=h/TF;
  const col=document.createElement('canvas'),emi=document.createElement('canvas');col.width=emi.width=w;col.height=emi.height=h;const g=col.getContext('2d'),e=emi.getContext('2d');
  e.fillStyle='#000';e.fillRect(0,0,w,h);
  const wall={glass:'#2a3a4a',brick:'#6a3a2a',concrete:'#8a8780'}[style];g.fillStyle=wall;g.fillRect(0,0,w,h);
  // texture on the wall itself
  if(style==='brick'){for(let y=0;y<h;y+=6)for(let x=(y/6%2)*7;x<w;x+=14){g.fillStyle=`rgba(${120+rng()*40|0},${60+rng()*25|0},${40+rng()*20|0},.55)`;g.fillRect(x,y,13,5)}}
  if(style==='concrete'){for(let i=0;i<2500;i++){g.fillStyle=`rgba(0,0,0,${rng()*.08})`;g.fillRect(rng()*w,rng()*h,2,2)}}
  for(let f=0;f<TF;f++)for(let b=0;b<TB;b++){const x=b*bw,y=f*fh;
    let wx,wy,ww,wh;if(style==='glass'){wx=x+2;wy=y+3;ww=bw-4;wh=fh-6}else if(style==='brick'){wx=x+bw*.22;wy=y+fh*.2;ww=bw*.56;wh=fh*.58}else{wx=x+3;wy=y+fh*.3;ww=bw-6;wh=fh*.45}
    const lit=rng()<.32,warm=rng()<.75,blind=rng();
    // the glass: dark, a sky reflection gradient, or a lit office
    const gr=g.createLinearGradient(wx,wy,wx+ww,wy+wh);
    if(lit){const c=warm?[255,214,150]:[200,225,255];gr.addColorStop(0,`rgb(${c[0]},${c[1]},${c[2]})`);gr.addColorStop(1,`rgb(${c[0]*.7|0},${c[1]*.7|0},${c[2]*.7|0})`)}
    else{gr.addColorStop(0,'#3a5068');gr.addColorStop(.5,'#1a2430');gr.addColorStop(1,'#26323e')}
    g.fillStyle=gr;g.fillRect(wx,wy,ww,wh);
    if(lit){e.fillStyle=warm?'#ffcf8a':'#bcd8ff';e.fillRect(wx,wy,ww,wh);
      // people's offices: a desk lamp hot spot, a silhouette now and then
      if(rng()<.3){e.fillStyle='rgba(0,0,0,.7)';e.fillRect(wx+ww*rr(.2,.7),wy+wh*.45,ww*.12,wh*.55);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(wx+ww*rr(.2,.7),wy+wh*.45,ww*.12,wh*.55)}}
    // blinds pulled part way down
    if(blind<.35){const bh=wh*rr(.2,.7);g.fillStyle=lit?'rgba(230,220,200,.85)':'rgba(170,170,165,.9)';g.fillRect(wx,wy,ww,bh);e.fillStyle=lit?'rgba(80,60,30,1)':'#000';e.fillRect(wx,wy,ww,bh);
      g.fillStyle='rgba(0,0,0,.15)';for(let k=wy;k<wy+bh;k+=3)g.fillRect(wx,k,ww,1)}
    // frames and mullions
    g.strokeStyle=style==='glass'?'#9aa6b0':'#2a2a2a';g.lineWidth=style==='glass'?2:3;g.strokeRect(wx,wy,ww,wh);g.beginPath();g.moveTo(wx+ww/2,wy);g.lineTo(wx+ww/2,wy+wh);g.stroke();
    if(style!=='glass'){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(wx-2,wy+wh,ww+4,3)}}   // sills
  // floor slabs on the glass tower
  if(style==='glass'){g.fillStyle='#4a5560';for(let f=0;f<TF;f++)g.fillRect(0,f*fh,w,3)}
  const mk=c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t};
  const ct=mk(col);ct.encoding=THREE.sRGBEncoding;const et=mk(emi);et.encoding=THREE.sRGBEncoding;
  const m=new THREE.MeshStandardMaterial({map:ct,emissiveMap:et,emissive:0xffffff,emissiveIntensity:1.15,roughness:style==='glass'?.18:.85,metalness:style==='glass'?.55:0});
  m.userData.noSnow=1;return m}
const MATS={glass:facade('glass'),brick:facade('brick'),concrete:facade('concrete')};
const roofM=new THREE.MeshStandardMaterial({color:0x4a4a4e,roughness:.9}),trimM=new THREE.MeshStandardMaterial({color:0x6a6a6e,roughness:.7,metalness:.3}),
  unitM=new THREE.MeshStandardMaterial({color:0x9a9ea2,roughness:.5,metalness:.6}),tankM=new THREE.MeshStandardMaterial({color:0x5a3a2a,roughness:.85}),
  shopM=new THREE.MeshStandardMaterial({color:0x1a1e22,roughness:.1,metalness:.6,emissive:0xffd8a0,emissiveIntensity:.35});

// ---------------------------------------------------------------- geometry batching (one mesh per material)
const BATCH=new Map();
function addBox(mat,cx,cy,cz,sx,sy,sz,uvScale){const g=new THREE.BoxGeometry(sx,sy,sz).toNonIndexed();
  if(uvScale){// facade UVs in tile units, so every floor and bay is the right size on any tower
    const uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));if(ny>.5){uv.setXY(i,0,0);continue}
      const width=nx>.5?sz:sx;uv.setXY(i,uv.getX(i)*width/(BAY*TB)+uvScale.u,uv.getY(i)*sy/(FLOOR*TF)+uvScale.v)}}
  g.translate(cx,cy,cz);if(!BATCH.has(mat))BATCH.set(mat,[]);BATCH.get(mat).push(g)}
function addCyl(mat,cx,cy,cz,r,h,seg=10){const g=new THREE.CylinderGeometry(r,r,h,seg).toNonIndexed();g.translate(cx,cy,cz);if(!BATCH.has(mat))BATCH.set(mat,[]);BATCH.get(mat).push(g)}
function flush(){for(const[mat,gs]of BATCH){let n=0;for(const g of gs)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const g of gs){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose()}
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(pos,3));bg.setAttribute('normal',new THREE.BufferAttribute(nor,3));bg.setAttribute('uv',new THREE.BufferAttribute(uv,2));bg.computeBoundingSphere();
  const m=new THREE.Mesh(bg,mat);m.receiveShadow=true;m.castShadow=false;m.userData.noMerge=1;m.frustumCulled=false;scene.add(m)}}

// ---------------------------------------------------------------- the towers
const placed=[],antennas=[];
function tower(x,z,w,d,h){const style=['glass','brick','concrete','glass','concrete'][(rng()*5)|0],M=MATS[style],uvo={u:rng(),v:rng()};
  // ground-floor shop windows
  addBox(shopM,x,S+2.2,z,w+.3,4.4,d+.3);addBox(trimM,x,S+4.6,z,w+.5,.4,d+.5);
  // the shaft, with a setback near the top on tall towers
  const setback=h>38&&rng()<.7,h1=setback?h*rr(.65,.8):h;
  addBox(M,x,S+4.8+(h1-4.8)/2,z,w,h1-4.8,d,uvo);addBox(roofM,x,S+h1+.05,z,w,.1,d);
  parapet(x,z,w,d,S+h1);
  let top=h1,tw=w,td=d;
  if(setback){tw=w*rr(.55,.75);td=d*rr(.55,.75);const h2=h-h1;addBox(M,x,S+h1+h2/2,z,tw,h2,td,{u:uvo.u+.37,v:uvo.v});addBox(roofM,x,S+h+.05,z,tw,.1,td);parapet(x,z,tw,td,S+h);top=h}
  // rooftop clutter
  const n=1+(rng()*3|0);for(let i=0;i<n;i++)addBox(unitM,x+rr(-tw/3,tw/3),S+top+.6,z+rr(-td/3,td/3),rr(1.2,2.4),1.2,rr(1,2));
  if(style==='brick'&&rng()<.6){const tx=x+rr(-tw/4,tw/4),tz=z+rr(-td/4,td/4);addCyl(tankM,tx,S+top+3.2,tz,1.3,2.6,12);for(const[a,b]of[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]])addBox(trimM,tx+a,S+top+1,tz+b,.15,2,.15);
    const cone=new THREE.ConeGeometry(1.4,.9,12).toNonIndexed();cone.translate(tx,S+top+4.95,tz);BATCH.get(tankM).push(cone)}
  if(h>45||rng()<.25){const ah=rr(5,12);addCyl(trimM,x,S+top+ah/2,z,.12,ah,6);antennas.push([x,S+top+ah+.15,z])}}
function parapet(x,z,w,d,y){addBox(trimM,x,y+.5,z-d/2+.15,w,1,.3);addBox(trimM,x,y+.5,z+d/2-.15,w,1,.3);addBox(trimM,x-w/2+.15,y+.5,z,.3,1,d);addBox(trimM,x+w/2-.15,y+.5,z,.3,1,d)}
// ring of blocks around the playable map, tallest further out
const inner=14;let tries=0;
while(placed.length<54&&tries++<3000){const x=rr(-80,W+80),z=rr(-70,D+70);if(x>-inner&&x<W+inner&&z>-inner&&z<D+inner)continue;
  const w=rr(10,18),d=rr(10,18);if(placed.some(p=>Math.abs(p[0]-x)<(p[2]+w)/2+3&&Math.abs(p[1]-z)<(p[3]+d)/2+3))continue;
  const far=Math.max(-x,x-W,-z,z-D,0);const h=rr(16,30)+far*rr(.3,.9)+(rng()<.15?rr(20,40):0);placed.push([x,z,w,d]);tower(x,z,w,d,h)}
flush();
// blinking red aircraft lights on the antennas
if(antennas.length){const red=new THREE.InstancedMesh(new THREE.SphereGeometry(.25,8,6),new THREE.MeshBasicMaterial({color:0xff2020,toneMapped:false}),antennas.length);const o=new THREE.Object3D();
  antennas.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.updateMatrix();red.setMatrixAt(i,o.matrix)});red.frustumCulled=false;scene.add(red);
  const _u=update;update=function(dt){_u(dt);red.visible=Math.sin(now*2.4)>.2}}
console.log('city skyline',{towers:placed.length,antennas:antennas.length,batches:BATCH.size});
})();

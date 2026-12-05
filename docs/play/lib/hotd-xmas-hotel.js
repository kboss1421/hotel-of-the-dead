// ============================================================================
// WINTER WONDERLAND add-on for The Grand Hotel: a snowy yard outside the windows
//   snow-covered ground with drifts against the walls, snowy pines and street lamps
//   across the street, moonlight, and snow falling outside (never inside the hotel).
//   Follows the Winter Wonderland switch (window.XMAS.decor from lib/hotd-xmas.js).
// ============================================================================
(function(){
if(/noplus/.test(location.search)||typeof THREE==='undefined'||MAP!=='hotel')return;
if(!window.XMAS||!XMAS.decor)return;
const rng=typeof seededRand==='function'?seededRand('hotel-yard'):Math.random,rr=(a,b)=>a+rng()*(b-a);
const S=surf(0)-.05,grp=new THREE.Group();grp.name='hotelYard';scene.add(grp);
const mat=(c,o)=>Object.assign(new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85},o||{})),{});
const snowM=mat(0xe4eaf2,{emissive:0x1a2232,emissiveIntensity:.7});snowM.userData.noDet=1;snowM.userData.noXs=1;
const needle=mat(0x15361a,{roughness:.95,side:THREE.DoubleSide}),bark=mat(0x4a3020),pole=mat(0x2a2a2e,{metalness:.6,roughness:.4});
// ground all round the building; the hotel's floors sit on top of it inside
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(420,420),snowM);gnd.rotation.x=-Math.PI/2;gnd.position.set(W/2,S,D/2);grp.add(gnd);
// drifts banked against the outside walls
for(let i=0;i<70;i++){const side=i%4,t=rng();const x=side<2?t*W:(side===2?-.7:W+.7),z=side>=2?t*D:(side===0?-.7:D+.7);
  const d=new THREE.Mesh(new THREE.SphereGeometry(rr(.7,1.6),12,6),snowM);d.scale.y=rr(.25,.4);d.position.set(x,S,z);grp.add(d)}
// a fir with jagged branch tips and snow on every layer
function fir(r,h,seg,hs){const g=new THREE.ConeGeometry(r,h,seg,hs,true).toNonIndexed();const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(Math.hypot(x,z)<1e-4)continue;const a=Math.atan2(z,x),rim=(.5-y/h),tip=(Math.sin(a*seg/2)*.5+.5)*rim;
    const k=1+tip*.22+Math.sin(a*7.3+y*9)*.05;p.setX(i,x*k);p.setZ(i,z*k);p.setY(i,y-tip*h*.18*rim)}g.computeVertexNormals();return g}
function pine(x,z,H){const t=new THREE.Group();t.position.set(x,S,z);t.rotation.y=rr(0,6.28);grp.add(t);const R=H*.32;
  const tr=new THREE.Mesh(new THREE.CylinderGeometry(H*.03,H*.045,H*.2,7),bark);tr.position.y=H*.1;t.add(tr);
  for(let i=0;i<5;i++){const k=i/5,r=R*(1-k*.8),h=H*.3,yy=H*.15+k*H*.72;const c=new THREE.Mesh(fir(r,h,18,2),needle);c.position.y=yy+h/2;t.add(c);
    const s=new THREE.Mesh(new THREE.ConeGeometry(r*.8,h*.4,10,1,true),snowM);s.position.y=yy+h*.74;t.add(s)}}
for(let i=0;i<34;i++){const a=i/34*6.283+rr(-.05,.05),R=rr(10,26);const x=W/2+Math.cos(a)*(W/2+R),z=D/2+Math.sin(a)*(D/2+R);pine(x,z,rr(4,8))}
// street lamps along the road in front, with snow caps
for(let i=0;i<10;i++){const x=-4+i*(W+8)/9,z=D+6;const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,4.2,8),pole);p.position.set(x,S+2.1,z);grp.add(p);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),new THREE.MeshBasicMaterial({color:0xffe2a8}));head.position.set(x,S+4.25,z);grp.add(head);
  const cap=new THREE.Mesh(new THREE.SphereGeometry(.22,10,6,0,6.283,0,1.4),snowM);cap.position.set(x,S+4.32,z);grp.add(cap)}
// the road itself, with snow banks along both sides
const road=new THREE.Mesh(new THREE.PlaneGeometry(W+80,7),mat(0x2a2c30,{roughness:.6}));road.rotation.x=-Math.PI/2;road.position.set(W/2,S+.01,D+10);grp.add(road);
for(const dz of[6.4,13.6]){const b=new THREE.Mesh(new THREE.BoxGeometry(W+80,.35,.9),snowM);b.position.set(W/2,S+.17,D+dz);grp.add(b)}
// moonlight on the snow
const moon=new THREE.DirectionalLight(0x9ab0d8,.4);moon.position.set(W/2-30,40,D/2+40);moon.target.position.set(W/2,0,D/2);scene.add(moon,moon.target);
grp.traverse(o=>{if(o.isMesh){o.receiveShadow=true}});
// snow falling outside the hotel (seen through the windows)
const N=1800,R=26,pos=new Float32Array(N*3),v=new Float32Array(N);
function reset(i,any){let x,z;do{x=P.x+rr(-R,R);z=P.z+rr(-R,R)}while(x>-.3&&x<W+.3&&z>-.3&&z<D+.3);pos[i*3]=x;pos[i*3+2]=z;pos[i*3+1]=S+(any?rr(0,26):rr(20,26))}
for(let i=0;i<N;i++){reset(i,true);v[i]=rr(.8,1.7)}
const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
const c=document.createElement('canvas');c.width=c.height=32;const x2=c.getContext('2d'),gr=x2.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#fff');gr.addColorStop(.45,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');x2.fillStyle=gr;x2.fillRect(0,0,32,32);
const flakes=new THREE.Points(geo,new THREE.PointsMaterial({size:.14,map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));flakes.frustumCulled=false;scene.add(flakes);
const _u=update;update=function(dt){_u(dt);if(state!=='play')return;for(let i=0;i<N;i++){const k=i*3;pos[k+1]-=v[i]*dt;pos[k]+=Math.sin(now*.7+i)*.2*dt;
  if(pos[k+1]<S||Math.abs(pos[k]-P.x)>R||Math.abs(pos[k+2]-P.z)>R)reset(i,false)}geo.attributes.position.needsUpdate=true};
console.log('hotel snowy yard on');
})();

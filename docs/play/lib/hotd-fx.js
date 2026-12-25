// Hotel of the Dead - lighting & effects pack for THE GRAND HOTEL (Zombies).
// Loaded BEFORE the main script; HOTD_PROC.apply() (called at boot right after buildGrids) calls HOTD_FX.boot(),
// so the new light, shadow maps and shader patches exist before any shader compiles (hotd-graphics' pbrFix).
// Effects (all off on Low quality; ?fx=0 turns everything off, or one at a time: ?ao=0 ?shadows=0 ?sss=0 ?planar=0
// ?caustics=0 ?rim=0 ?vol=0 ?glow=0):
//   ambient occlusion   baked from the hotel grid: soft darkening along wall bases, ceiling edges, corners, under furniture
//   soft shadows        cool moonlight through the windows, PCF-soft shadow map, walls / furniture / zombies cast
//   subsurface scatter  wrap lighting + back-light glow on skin (zombies, rigged people) and the Nest's egg sacs
//   planar reflection   mirror render of the current floor (Ultra / Cinematic): lobby marble and puddles, Fresnel-weighted
//   water caustics      animated caustic light on the ceiling above each puddle and on the water
//   fresnel rim light   moon-blue rim on zombies so they read against dark halls
//   volumetric fog      raymarched fog lit by the moonlight's shadow map (god rays through windows) and the lamps (Ultra / Cinematic)
//   emissive bloom      lamps, perk tops and machine lights pushed into HDR so the bloom pass catches them (Ultra);
//                       soft additive halos on lamps on Medium / High, which have no bloom pass
//   ACES filmic tone mapping is already the game's tone mapper on every quality (renderer + grade pass)
(function(){
  const Q=new URLSearchParams(location.search);
  const off=k=>Q.get('fx')==='0'||Q.get(k)==='0';
  const FX={on:false,stats:{}};window.HOTD_FX=FX;
  let HI=false,LOW=true,moon=null,moonDir=null,curF=-1,time=0;
  const castersByFloor=[],floorIMs=[],reflectHide=[],causticU={time:{value:0}};
  const V3=(x,y,z)=>new THREE.Vector3(x,y,z);

  FX.boot=function(){
    if(off('fxall')||typeof MAP==='undefined'||MAP!=='hotel'||OPEN)return;
    LOW=settings.quality==='low';if(LOW||Q.get('fx')==='0')return;
    HI=!!REALISM;FX.on=true;
    try{shaderPatches()}catch(e){console.warn('hotd-fx shaders',e)}
    if(!off('shadows')){try{addMoon()}catch(e){console.warn('hotd-fx moon',e)}}
    const bw=window.buildWorld;window.buildWorld=function(){bw.apply(this,arguments);try{afterWorld()}catch(e){console.warn('hotd-fx world',e)}};
    const sc=window.setupComposer;window.setupComposer=function(){sc.apply(this,arguments);try{if(!off('vol'))volumetric()}catch(e){console.warn('hotd-fx volumetric',e)}};
    const up=window.update;window.update=function(dt){up.apply(this,arguments);try{tick(dt)}catch(e){if(!FX._warned){FX._warned=1;console.warn('hotd-fx tick',e)}}};
  };

  // ------------------------------------------------------------------ moonlight + soft shadows
  function addMoon(){
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=true;
    moon=new THREE.DirectionalLight(0x9db4ff,HI?1.4:.8);moon.name='fxMoon';
    moonDir=V3(.28,-.42,-.86).normalize();   // a low moon in the south sky: shallow enough to pass through the 1 m deep window openings and land in the rooms
    moon.castShadow=true;moon.shadow.mapSize.set(SHADOW_RES,SHADOW_RES);
    const c=moon.shadow.camera;c.left=-21;c.right=21;c.top=21;c.bottom=-21;c.near=1;c.far=140;
    moon.shadow.bias=-.0006;moon.shadow.normalBias=.03;
    scene.add(moon,moon.target);placeMoon(0);FX.moon=moon;
  }
  function placeMoon(f){if(!moon)return;const s=surf(f);moon.target.position.set(W/2,s,D/2);moon.position.copy(moon.target.position).addScaledVector(moonDir,-70);   // far back: the game's sunFollow() keeps this offset and centres the box at ground level, so the top floors must still sit in front of the light
    moon.target.updateMatrixWorld();moon.updateMatrixWorld()}
  function setCasters(f){castersByFloor.forEach((list,i)=>{for(const m of list)m.castShadow=i===f})}

  // ------------------------------------------------------------------ shader patches (rim, SSS, planar)
  const RIM_C='vec3(.42,.55,1.)';
  const SSS_LAMB='{float fxw=saturate((dotNL+.55)/1.55);vLightFront += saturate( dotNL ) * directLightColor_Diffuse + FX_SSS_C*max(fxw-saturate(dotNL),0.)*directLightColor_Diffuse;}';
  function sssColor(m){return m.userData.sssC||'vec3(.85,.28,.18)'}
  function shaderPatches(){
    // mark the zombies' materials (code bodies); rigged people are picked up by their skinning flag
    const mark=(m,k)=>{if(!m)return;if(Array.isArray(m))return m.forEach(x=>mark(x,k));if(m.isMaterial){m.userData=m.userData||{};Object.assign(m.userData,k)}};
    const skin={rim:1,sss:1,sssC:'vec3(.75,.3,.2)'},cloth={rim:1};
    try{mark(zSkin,skin);mark(zHeadMats,skin)}catch(e){}
    for(const n of['SHIRTS','PANTS','W_SHIRTS','W_PANTS','shoeMat','bruteArmor','bruteHelm','bomberMat'])try{mark(eval(n),cloth)}catch(e){}
    const wantRim=m=>!off('rim')&&(m.userData.rim||m.skinning),wantSSS=m=>!off('sss')&&(m.userData.sss||m.skinning),wantPl=m=>HI&&!off('planar')&&m.userData.planar;
    if(HI){
      const Std=THREE.MeshStandardMaterial,b0=Std.prototype.onBeforeCompile,k0=Std.prototype.customProgramCacheKey;
      Std.prototype.onBeforeCompile=function(sh,r){b0.call(this,sh,r);const m=this;m.userData=m.userData||{};
        if(wantSSS(m)){const ch=THREE.ShaderChunk.lights_physical_pars_fragment,a='float dotNL = saturate( dot( geometry.normal, directLight.direction ) );';
          if(ch.includes(a))sh.fragmentShader='#define FX_SSS_C '+(m.skinning?'vec3(.9,.32,.22)':sssColor(m))+'\n'+sh.fragmentShader.replace('#include <lights_physical_pars_fragment>',ch.replace(a,a+`
	{float fxnl=dot(geometry.normal,directLight.direction),fxw=saturate((fxnl+.55)/1.55),fxb=pow(saturate(dot(geometry.viewDir,-directLight.direction)),3.)*.3;
	 vec3 fxs=FX_SSS_C*(max(fxw-saturate(fxnl),0.)+fxb)*directLight.color;
	#ifndef PHYSICALLY_CORRECT_LIGHTS
	 fxs*=PI;
	#endif
	 reflectedLight.directDiffuse+=fxs*BRDF_Diffuse_Lambert(material.diffuseColor);}`))}
        if(wantRim(m))sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
	totalEmissiveRadiance+=${RIM_C}*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.32;`);
        if(wantPl(m))planarPatch(sh,m.userData.planar)};
      Std.prototype.customProgramCacheKey=function(){const m=this,u=m.userData||{};return k0.call(m)+'|fx'+(wantRim(m)?'r':'')+(wantSSS(m)?'s'+(m.skinning?'k':sssColor(m)):'')+(wantPl(m)?'p'+u.planar:'')};
    }else{
      // Medium / High: Lambert is lit per vertex, so SSS wraps the vertex lighting and the rim gets its own varyings
      const L=THREE.MeshLambertMaterial;
      L.prototype.onBeforeCompile=function(sh){const m=this,u=m.userData||{};
        if(u.sss&&!off('sss')){const ch=THREE.ShaderChunk.lights_lambert_vertex.split('vLightFront += saturate( dotNL ) * directLightColor_Diffuse;').join(SSS_LAMB);
          sh.vertexShader='#define FX_SSS_C '+sssColor(m)+'\n'+sh.vertexShader.replace('#include <lights_lambert_vertex>',ch)}
        if(u.rim&&!off('rim')){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFxN,vFxV;').replace('#include <project_vertex>','#include <project_vertex>\nvFxN=normalize(transformedNormal);vFxV=-mvPosition.xyz;');
          sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFxN,vFxV;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
	totalEmissiveRadiance+=${RIM_C}*pow(1.-saturate(dot(normalize(vFxN),normalize(vFxV))),3.)*.28;`)}};
      L.prototype.customProgramCacheKey=function(){const u=this.userData||{};return 'lfx'+(u.sss&&!off('sss')?'s'+sssColor(this):'')+(u.rim&&!off('rim')?'r':'')};
    }
  }

  // ------------------------------------------------------------------ planar reflection (Ultra / Cinematic)
  const PL={rt:null,cam:null,texM:new THREE.Matrix4(),u:null,on:false};
  // reflection resolution follows Settings > Resolution: half on AUTO, 3/4 on HIGH, full on NATIVE / supersampling (capped at 1.0 pixel ratio x2)
  function plK(){const m=window.HOTD_RES&&HOTD_RES.mode;return m==='native'||m==='ss15'||m==='ss2'?1:m==='high'?.75:.5}
  function plSize(){const p=Math.min(renderer.getPixelRatio(),2)*plK();return[Math.max(2,innerWidth*p|0),Math.max(2,innerHeight*p|0)]}
  FX.resizeRefl=function(){if(!PL.rt)return;const z=plSize();if(PL.rt.width===z[0]&&PL.rt.height===z[1])return;PL.rt.setSize(z[0],z[1]);FX.stats.refl=z;const r0=renderer.getRenderTarget();renderer.setRenderTarget(PL.rt);renderer.clear();renderer.setRenderTarget(r0)};
  function planarInit(){if(PL.rt)return;const z0=plSize();
    FX.stats.refl=z0;PL.rt=new THREE.WebGLRenderTarget(z0[0],z0[1],{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,type:THREE.HalfFloatType});
    // hotd-graphics raises anisotropy on every texture it finds and flags it for re-upload; a render target must never be re-uploaded
    PL.rt.texture.anisotropy=renderer.capabilities.getMaxAnisotropy();Object.defineProperty(PL.rt.texture,'needsUpdate',{set(){},get(){return false},configurable:true});
    PL.u={fxRefl:{value:PL.rt.texture},fxReflM:{value:PL.texM},fxReflK:{value:0}};PL.cam=camera.clone();
    {const r0=renderer.getRenderTarget();renderer.setRenderTarget(PL.rt);renderer.clear();renderer.setRenderTarget(r0)}   // allocate it now: sampling a never-drawn target makes three try to upload an empty image
    addEventListener('resize',()=>FX.resizeRefl())}
  function planarPatch(sh,k){planarInit();Object.assign(sh.uniforms,PL.u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 fxReflM;varying vec4 vFxR;')
      .replace('#include <project_vertex>','#include <project_vertex>\n{vec4 fw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nfw=instanceMatrix*fw;\n#endif\nvFxR=fxReflM*(modelMatrix*fw);}');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D fxRefl;uniform float fxReflK;varying vec4 vFxR;')
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`{vec2 fxo=normal.xy*.035*vFxR.w;vec3 fxr=texture2DProj(fxRefl,vec4(vFxR.xy+fxo,vFxR.zw)).rgb;
	float fxf=.04+.96*pow(1.-saturate(dot(normal,normalize(vViewPosition))),5.);
	float fxk=fxReflK*${(+k).toFixed(2)}*clamp(fxf+.35*(1.-roughnessFactor),0.,1.)*(1.-roughnessFactor*.8);outgoingLight=mix(outgoingLight,fxr,clamp(fxk,0.,1.));}
	gl_FragColor = vec4( outgoingLight, diffuseColor.a );`)}
  const _n=V3(0,1,0),_p=V3(),_cw=V3(),_v=V3(),_la=V3(),_t=V3(),_rot=new THREE.Matrix4(),_pl=new THREE.Plane(),_clip=new THREE.Vector4(),_q=new THREE.Vector4();
  function planarRender(){
    if(!PL.rt||!PL.u)return;PL.u.fxReflK.value=0;
    const f=P.floor,near=f===0||(FX.puddles&&(FX.puddles[f]||[]).some(p=>Math.hypot(p[0]-camera.position.x,p[2]-camera.position.z)<14));
    if(!near||travel)return;
    const py=surf(f);_p.set(0,py,0);camera.updateMatrixWorld();_cw.setFromMatrixPosition(camera.matrixWorld);_rot.extractRotation(camera.matrixWorld);
    _v.subVectors(_p,_cw);if(_v.dot(_n)>0)return;_v.reflect(_n).negate();_v.add(_p);
    _la.set(0,0,-1).applyMatrix4(_rot).add(_cw);_t.subVectors(_p,_la);_t.reflect(_n).negate();_t.add(_p);
    const vc=PL.cam;vc.position.copy(_v);vc.up.set(0,1,0).applyMatrix4(_rot).reflect(_n);vc.lookAt(_t);vc.far=camera.far;vc.updateMatrixWorld();vc.projectionMatrix.copy(camera.projectionMatrix);
    PL.texM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);PL.texM.multiply(vc.projectionMatrix);PL.texM.multiply(vc.matrixWorldInverse);
    _pl.setFromNormalAndCoplanarPoint(_n,_p);_pl.applyMatrix4(vc.matrixWorldInverse);_clip.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant);
    const pm=vc.projectionMatrix.elements;_q.x=(Math.sign(_clip.x)+pm[8])/pm[0];_q.y=(Math.sign(_clip.y)+pm[9])/pm[5];_q.z=-1;_q.w=(1+pm[10])/pm[14];
    _clip.multiplyScalar(2/_clip.dot(_q));pm[2]=_clip.x;pm[6]=_clip.y;pm[10]=_clip.z+1-.003;pm[14]=_clip.w;vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    const hide=reflectHide.concat(floorIMs[f]||[]).filter(o=>o.visible);for(const o of hide)o.visible=false;
    const au=renderer.shadowMap.autoUpdate,rt0=renderer.getRenderTarget();renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(PL.rt);renderer.clear();renderer.render(scene,vc);renderer.setRenderTarget(rt0);
    renderer.shadowMap.autoUpdate=au;for(const o of hide)o.visible=true;PL.u.fxReflK.value=1}

  // ------------------------------------------------------------------ after buildWorld: AO, casters, caustics, halos
  function afterWorld(){
    const dum=new THREE.Object3D();dum.rotation.order='YXZ';
    const solid=t=>t===T.WALL||t===T.BRICK||t===T.METAL||t===T.PILLAR||t===T.DOOR;
    // shadow casters / receivers per floor
    for(let f=0;f<NF;f++){const grp=floorGroups[f];castersByFloor[f]=[];floorIMs[f]=[];if(!grp)continue;const th=THEMES[f];
      grp.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;const m=o.material;
        if(o.isInstancedMesh&&m===th.floor&&f<5){floorIMs[f].push(o);return}
        if(m&&!m.transparent&&!(m.isMeshBasicMaterial)){castersByFloor[f].push(o)}})}
    if(moon)setCasters(0);
    // reflective materials (Ultra): lobby marble and puddles
    if(HI&&!off('planar')){THEMES[0].floor.userData.planar=.55;if(THEMES[0].floor.roughness!=null)THEMES[0].floor.roughness=.3;   // polished lobby marble
      const pm=window.HOTD_PROC&&HOTD_PROC.mats&&HOTD_PROC.mats.puddle;if(pm)pm.userData.planar=1;
      scene.traverse(o=>{if(o.name&&o.name.startsWith('procDecay'))reflectHide.push(o)});planarInit()}
    FX.puddles=window.HOTD_PROC&&HOTD_PROC.puddles||{};
    // egg sacs on The Nest glow through (SSS): the pale boxes buildWorld scatters there
    if(floorGroups[5])floorGroups[5].traverse(o=>{if(o.isMesh&&o.material&&o.material.color&&o.material.color.getHex()===0xe8e2d0){o.material.userData.sss=1;o.material.userData.sssC='vec3(.95,.65,.3)'}});
    if(!off('ao'))bakeAO(dum,solid);
    if(!off('caustics'))caustics(dum);
    if(!HI&&!off('glow'))halos();
  }

  // baked AO: multiply-blended gradient strips laid along every wall junction + soft blobs under furniture and machines
  function bakeAO(dum,solid){
    const k=HI?.62:.48;   // Ultra already has screen-space AO for the fine contact detail
    const grad=(fn)=>{const c=document.createElement('canvas');c.width=4;c.height=64;const g=c.getContext('2d');for(let y=0;y<64;y++){const v=fn(y/63);const l=Math.round(255*(1-(1-v)*k));g.fillStyle=`rgb(${l},${l},${l})`;g.fillRect(0,y,4,1)}
      const t=new THREE.CanvasTexture(c);t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t};
    const edge=grad(y=>Math.pow(y,.55)),edgeU=grad(y=>Math.pow(1-y,.55));   // dark at row 0 (the plane's +Y side) / at the bottom
    const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,4,32,32,32);
      const l=Math.round(255*(1-k*.9));gr.addColorStop(0,`rgb(${l},${l},${l})`);gr.addColorStop(.55,`rgb(${(l+255)/2|0},${(l+255)/2|0},${(l+255)/2|0})`);gr.addColorStop(1,'#fff');g.fillStyle=gr;g.fillRect(0,0,64,64);
      return new THREE.CanvasTexture(c)})();
    const mat=t=>new THREE.MeshBasicMaterial({map:t,blending:THREE.MultiplyBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
    const M={floor:mat(edge),ceil:mat(edge),wallLo:mat(edgeU),wallHi:mat(edge),blob:mat(blobT)};
    const geo=new THREE.PlaneGeometry(1,1);let n=0;
    for(let f=0;f<NF;f++){const grp=floorGroups[f];if(!grp)continue;const s=surf(f),h=wallH(f),g=grid[f],L={floor:[],ceil:[],wallLo:[],wallHi:[],blob:[]};
      const put=(k2,x,y,z,rx,ry,sx,sy)=>L[k2].push([x,y,z,rx,ry,sx,sy]);
      for(let x=1;x<W-1;x++)for(let z=1;z<D-1;z++){if(shaftCell(x,z))continue;const t=g[x+z*W];
        if(t===T.DESK||t===T.BED){put('blob',x+.5,s+.006,z+.5,-Math.PI/2,0,1.7,1.7);continue}
        if(t!==0)continue;
        for(const[dx,dz]of N4){const wt=g[(x+dx)+(z+dz)*W];if(!solid(wt))continue;
          const fa=Math.atan2(-dx,-dz),ca=Math.atan2(dx,dz),wd=.62;
          put('floor',x+.5+dx*(.5-wd/2),s+.005,z+.5+dz*(.5-wd/2),-Math.PI/2,fa,1.02,wd);
          if(f<5)put('ceil',x+.5+dx*(.5-wd/2),s+h-.006,z+.5+dz*(.5-wd/2),Math.PI/2,ca,1.02,wd);
          put('wallLo',x+.5+dx*.494,s+.32,z+.5+dz*.494,0,fa,1.02,.64);
          if(f<5)put('wallHi',x+.5+dx*.494,s+h-.28,z+.5+dz*.494,0,fa,1.02,.56)}}
      for(const d of ITEM_DEFS)if(d.f===f&&d.kind!=='wall'&&d.kind!=='trap')put('blob',d.x+.5,s+.006,d.z+.5,-Math.PI/2,0,1.9,1.9);
      for(const k2 in L){const list=L[k2];if(!list.length)continue;const im=new THREE.InstancedMesh(geo,M[k2],list.length);im.frustumCulled=false;im.renderOrder=2;im.name='fxAO_'+k2;
        list.forEach((b,i)=>{dum.position.set(b[0],b[1],b[2]);dum.rotation.set(b[3],b[4],0);dum.scale.set(b[5],b[6],1);dum.updateMatrix();im.setMatrixAt(i,dum.matrix)});grp.add(im);n+=list.length;
        if(k2==='floor'||k2==='blob')reflectHide.push(im)}}
    FX.stats.ao=n}

  // caustics: animated light patterns thrown up onto the ceiling above each puddle and dancing on the water
  function caustics(dum){
    const P2=window.HOTD_PROC&&HOTD_PROC.puddles;if(!P2)return;
    const mk=(inten)=>new THREE.ShaderMaterial({uniforms:{time:causticU.time,inten:{value:inten}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
      vertexShader:`varying vec2 vUv;varying vec2 vW;void main(){vUv=uv;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader:`uniform float time,inten;varying vec2 vUv;varying vec2 vW;
float cz(vec2 uv,float t){vec2 p=mod(uv*6.2831,6.2831)-250.;vec2 i=p;float c=1.;const float k=.005;
  for(int n=0;n<4;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1./length(vec2(p.x/(sin(i.x+tt)/k),p.y/(cos(i.y+tt)/k)));}
  c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
void main(){float r=length(vUv-.5);float fall=smoothstep(.5,.12,r);float c=cz(vW*.42,time*.45+vW.x*.3)+cz(vW*.42+.37,time*.38)*.6;
  gl_FragColor=vec4(vec3(.55,.82,1.)*min(c,2.)*fall*inten,1.);}`});
    const ceilM=mk(HI?.42:.3),waterM=mk(HI?.22:.18),geo=new THREE.PlaneGeometry(1,1);let n=0;
    for(let f=0;f<NF;f++){const list=P2[f];const grp=floorGroups[f];if(!list||!list.length||!grp)continue;const s=surf(f),h=wallH(f);
      const ci=new THREE.InstancedMesh(geo,ceilM,list.length),wi=new THREE.InstancedMesh(geo,waterM,list.length);ci.frustumCulled=wi.frustumCulled=false;ci.renderOrder=wi.renderOrder=3;ci.name='fxCaustic_ceil';wi.name='fxCaustic_water';
      list.forEach((p,i)=>{dum.position.set(p[0],s+h-.03,p[2]);dum.rotation.set(Math.PI/2,0,0);dum.scale.set(p[3]*2.1,p[3]*2.1,1);dum.updateMatrix();ci.setMatrixAt(i,dum.matrix);
        dum.position.set(p[0],s+.014,p[2]);dum.rotation.set(-Math.PI/2,0,0);dum.scale.set(p[3]*.85,p[3]*.85,1);dum.updateMatrix();wi.setMatrixAt(i,dum.matrix)});
      grp.add(ci,wi);reflectHide.push(wi);n+=list.length}
    FX.stats.caustics=n}

  // Medium / High have no bloom pass: soft additive halos around the ceiling lamps fake the glow
  function halos(){
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,'rgba(255,230,180,1)');gr.addColorStop(.25,'rgba(255,210,150,.45)');gr.addColorStop(1,'rgba(255,200,140,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
    const mat=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.5,fog:true});let n=0;
    for(let f=0;f<5;f++){const grp=floorGroups[f];if(!grp)continue;const s=surf(f),h=wallH(f);
      for(let x=0;x<W;x++)for(let z=0;z<D;z++){if(grid[f][x+z*W]!==0||shaftCell(x,z))continue;
        const lamp=(z===10&&x%5===2)||((z===4||z===16)&&[4,11,21,27,12,20].includes(x)&&!(f===0&&z===16));if(!lamp)continue;
        const sp=new THREE.Sprite(mat);sp.position.set(x+.5,s+h-.22,z+.5);sp.scale.set(1.5,1.5,1);grp.add(sp);n++}}
    FX.stats.halos=n}

  // ------------------------------------------------------------------ volumetric fog (rides inside the AO pass, which has the depth buffer)
  const VOL={u:null};
  function volumetric(){
    if(!HI||typeof ssaoPass==='undefined'||!ssaoPass||!moon)return;const m=ssaoPass.material;if(!m||!m.fragmentShader.includes('gl_FragColor=vec4(c,col.a);'))return;
    VOL.u={fxShadow:{value:null},fxShadowM:{value:new THREE.Matrix4()},fxMoonC:{value:new THREE.Color(0x9db4ff).multiplyScalar(1.4)},fxMoonD:{value:moonDir.clone()},
      fxLampP:{value:[V3(),V3(),V3(),V3()]},fxLampC:{value:[V3(),V3(),V3(),V3()]},fxVolOn:{value:0},fxTime:{value:0},fxFloorY:{value:1},fxDens:{value:settings.quality==='cinematic'?.05:.042}};
    Object.assign(m.uniforms,VOL.u);
    const steps=settings.quality==='cinematic'?32:22;
    m.fragmentShader=m.fragmentShader.replace('void main(){',`#include <packing>
uniform sampler2D fxShadow;uniform mat4 fxShadowM;uniform vec3 fxMoonC,fxMoonD,fxLampP[4],fxLampC[4];uniform float fxVolOn,fxTime,fxFloorY,fxDens;
float fxH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float fxN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fxH(i),fxH(i+vec3(1.,0.,0.)),f.x),mix(fxH(i+vec3(0.,1.,0.)),fxH(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(fxH(i+vec3(0.,0.,1.)),fxH(i+vec3(1.,0.,1.)),f.x),mix(fxH(i+vec3(0.,1.,1.)),fxH(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
vec3 fxVol(vec3 c,vec3 P,float jit){
  vec3 cp=(camW*vec4(0.,0.,0.,1.)).xyz,wp=(camW*vec4(P,1.)).xyz,rd=wp-cp;float L=length(rd);rd/=max(L,1e-3);float md=min(L,24.),st=md/${steps}.;
  float ph=.55+1.6*pow(max(dot(rd,fxMoonD),0.),6.);vec3 sc=vec3(0.);float tr=1.;
  for(int i=0;i<${steps};i++){vec3 q=cp+rd*((float(i)+jit)*st);float hh=q.y-fxFloorY;
    float d=fxDens*(.45+1.1*fxN(q*.5+vec3(fxTime*.07,fxTime*.02,fxTime*.05)))*(.35+.65*exp(-max(hh,0.)*.5));
    vec4 s=fxShadowM*vec4(q,1.);float lit=0.;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.)lit=step(s.z-.002,unpackRGBAToDepth(texture2D(fxShadow,s.xy)));
    vec3 Li=fxMoonC*lit*ph;for(int k=0;k<4;k++){vec3 dv=fxLampP[k]-q;Li+=fxLampC[k]/(1.+dot(dv,dv)*.8);}
    sc+=tr*d*st*Li;tr*=exp(-d*st*.55);}
  return c*tr+sc;}
void main(){`).replace('gl_FragColor=vec4(c,col.a);}','if(fxVolOn>.5)c=fxVol(c,P,nz);gl_FragColor=vec4(c,col.a);}');
    m.needsUpdate=true;FX.vol=true;
    // the AO pass only fills camW when the outdoor fog is on; the raymarch always needs it
    const r0=ssaoPass.render;ssaoPass.render=function(){camera.updateMatrixWorld();this.uniforms.camW.value.copy(camera.matrixWorld);
      // read the shadow map at draw time: hotd-graphics re-creates it at a bigger size after load, and a disposed map must never be sampled
      const sm=moon.shadow.map,u=VOL.u;if(sm){u.fxShadow.value=sm.texture;u.fxShadowM.value.copy(moon.shadow.matrix);u.fxVolOn.value=1}else{u.fxShadow.value=null;u.fxVolOn.value=0}
      return r0.apply(this,arguments)}}

  // ------------------------------------------------------------------ screen-space reflections (every map, Ultra / Cinematic)
  // Called from the boot line in index.html right after setupComposer(), before anything has rendered.
  // 1) every opaque PBR material writes its final roughness into the colour buffer's alpha (unused by opaque blending),
  // 2) the AO pass (the one pass that sees the depth buffer) marches the reflected view ray through depth and blends in
  //    the hit colour, weighted by gloss, Fresnel, screen-edge and distance fades.
  FX.post=function(){
    if(Q.get('fx')==='0'||off('ssr')||typeof REALISM==='undefined'||!REALISM||typeof ssaoPass==='undefined'||!ssaoPass)return;
    const m=ssaoPass.material;if(!m||!m.fragmentShader.includes('vec3 c=col.rgb*(1.-ao);'))return;
    const Std=THREE.MeshStandardMaterial,b0=Std.prototype.onBeforeCompile,k0=Std.prototype.customProgramCacheKey;
    const gl=mm=>!mm.transparent&&!(mm.userData&&mm.userData.planar)&&!mm.skinning;
    Std.prototype.onBeforeCompile=function(sh,r){b0.call(this,sh,r);if(gl(this))sh.fragmentShader=sh.fragmentShader.replace(/gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);(?![\s\S]*gl_FragColor = vec4\( outgoingLight, diffuseColor\.a \);)/,'gl_FragColor = vec4( outgoingLight, clamp(roughnessFactor,.0,1.) );')};
    Std.prototype.customProgramCacheKey=function(){return k0.call(this)+(gl(this)?'|ssr':'')};
    Object.assign(m.uniforms,{fxProj:{value:camera.projectionMatrix},fxSSROn:{value:1}});
    const steps=settings.quality==='cinematic'?40:24;
    m.fragmentShader=m.fragmentShader.replace('void main(){',`uniform mat4 fxProj;uniform float fxSSROn;
vec2 fxUV(vec3 p){vec4 q=fxProj*vec4(p,1.);return q.xy/q.w*.5+.5;}
vec3 fxSSR(vec3 c,vec3 P,vec3 N,float rough,float jit){
  float g=1.-rough;if(fxSSROn<.5||g<.2)return c;
  vec3 V=normalize(P),R=normalize(reflect(V,N));float away=1.-smoothstep(-.15,.35,R.z);if(away<=0.)return c;   // rays bouncing back at the camera have nothing on screen to hit
  vec3 p=P+N*.03;float st=.1*(1.+jit*.6);vec2 hit=vec2(-1.);
  for(int i=0;i<${steps};i++){p+=R*st;st*=1.1;vec2 uv=fxUV(p);if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.||p.z>-.05)break;
    float dz=vp(uv).z-p.z;
    if(dz>0.&&dz<max(.3,st*1.6)){vec3 lo=p-R*st,hi=p;for(int k=0;k<5;k++){vec3 md=(lo+hi)*.5;if(vp(fxUV(md)).z-md.z>0.)hi=md;else lo=md;}hit=fxUV(hi);break;}}
  if(hit.x<0.)return c;
  vec2 e=smoothstep(0.,.07,hit)*smoothstep(1.,.93,hit);float fr=.04+.96*pow(1.-clamp(dot(N,-V),0.,1.),5.);
  float k=g*g*mix(.3,1.,fr)*e.x*e.y*away*(1.-smoothstep(18.,45.,-P.z));
  return mix(c,texture2D(tDiffuse,hit).rgb,clamp(k*.85,0.,.8));}
void main(){`).replace('vec3 c=col.rgb*(1.-ao);','vec3 c=col.rgb*(1.-ao);c=fxSSR(c,P,N,col.a,nz);');
    m.needsUpdate=true;FX.ssr=true};

  // ------------------------------------------------------------------ per frame
  let glowDone=false;
  function tick(dt){
    time+=dt||0;causticU.time.value=time;
    const f=P&&P.floor!=null?P.floor:0;
    if(f!==curF){curF=f;placeMoon(f);setCasters(f)}
    if(moon&&typeof enemies!=='undefined')for(const e of enemies){const m=e.mesh;if(m&&!m.userData._fxs){m.userData._fxs=1;m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})}}
    if(VOL.u){const u=VOL.u;u.fxTime.value=time;u.fxFloorY.value=surf(f);
      roomLights.forEach((l,i)=>{if(i<4){u.fxLampP.value[i].copy(l.position);u.fxLampC.value[i].set(l.color.r,l.color.g,l.color.b).multiplyScalar(l.intensity*.55)}})}
    if(!glowDone){glowDone=true;if(HI&&!off('glow'))boostEmissive()}
    if(HI&&!off('planar'))planarRender();
  }
  // Ultra: push lamps, perk tops and machine lights above the bloom threshold
  function boostEmissive(){let n=0;const seen=new Set();
    if(MAT.lamp&&MAT.lamp.color){MAT.lamp.color.multiplyScalar(2.6);seen.add(MAT.lamp);n++}
    // only the machines' own lights (perk tops, Arc Forge, ammo-mod cans, armor plates): not decorations
    const boost=m=>{if(!m||seen.has(m)||Array.isArray(m))return;seen.add(m);
      if(m.isMeshBasicMaterial&&!m.map&&m.color){m.color.multiplyScalar(2.2);n++}else if(m.emissive&&m.emissive.getHex()>0x101010){m.emissiveIntensity=(m.emissiveIntensity||1)*3;n++}};
    if(typeof items!=='undefined')for(const it of items){if(it.glow)boost(it.glow.material);if(it.cans)for(const c of it.cans)boost(c.material);
      if(it.kind==='armor'||it.kind==='pap')for(const o of(it.mesh?[it.mesh]:[]))o.traverse(x=>x.material&&x.material.emissive&&boost(x.material))}
    FX.stats.glow=n}
})();

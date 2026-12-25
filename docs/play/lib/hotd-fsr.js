/* hotd-fsr.js — FSR 1-style spatial upscaling for Hotel of the Dead (every map, every quality).
   The whole frame (scene, gun, post-processing) renders at a lower internal resolution into the corner of the
   full-size canvas; it is then copied out, upscaled to full resolution with an edge-adaptive Lanczos filter
   (EASU-style: the kernel stretches along edges and is clamped to the local min/max so it doesn't ring) and
   sharpened with contrast-adaptive sharpening (RCAS-style), modelled on AMD FidelityFX Super Resolution 1 (MIT).
   DLSS is not possible in a browser: it needs NVIDIA's driver library and tensor cores, which WebGL cannot reach.

   Modes: OFF, ULTRA QUALITY 77%, QUALITY 67%, BALANCED 59%, PERFORMANCE 50% (per-axis render scale).
   Picked from Settings > Upscaling (applies at once), saved in localStorage 'hotd_fsr', or ?fsr=off|uq|q|b|p.
   Settings > Sharpening (off/low/med/high, localStorage 'hotd_sharp', ?sharp=0..1) runs the RCAS pass at native res too when FSR is off.
   ?sharp=0..2 sets RCAS sharpening in stops (0 = strongest, default .25).
   Booted from the index.html boot line right after setupComposer(); wraps renderer.setPixelRatio / setSize,
   perfApply (the game's dynamic resolution) and frame (to present after the game has drawn). */
(function(){
  'use strict';
  const Q=new URLSearchParams(location.search);
  const MODES=[{k:'off',s:1,n:'OFF'},{k:'uq',s:.77,n:'FSR ULTRA QUALITY (77%)'},{k:'q',s:.67,n:'FSR QUALITY (67%)'},{k:'b',s:.59,n:'FSR BALANCED (59%)'},{k:'p',s:.5,n:'FSR PERFORMANCE (50%)'}];
  const F=window.HOTD_FSR={modes:MODES,mode:'off',scale:1,full:1,ready:false};
  let stored='off';try{stored=localStorage.getItem('hotd_fsr')||'off'}catch(e){}
  const pick=k=>MODES.find(m=>m.k===k)||MODES[0];
  // sharpening (RCAS) also runs at native resolution when FSR is off: undoes the softening from TAA / FXAA / motion blur
  const SHM=[{k:'off',v:0,n:'OFF'},{k:'low',v:.45,n:'LOW'},{k:'med',v:.7,n:'MEDIUM'},{k:'high',v:.92,n:'HIGH'}];
  let storedSh='med';try{storedSh=localStorage.getItem('hotd_sharp')||'med'}catch(e){}
  const pickSh=k=>SHM.find(m=>m.k===k)||SHM[2];
  F.sharpMode=pickSh(storedSh).k;

  const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  // ---- EASU-style edge-adaptive upscale (12 taps, Lanczos-2 approximation, dering clamp)
  const EASU=`uniform sampler2D src;uniform vec2 inSize;varying vec2 vUv;
vec3 T(vec2 b,float x,float y){return texture2D(src,(b+vec2(x,y)+.5)/inSize).rgb;}
float L(vec3 c){return dot(c,vec3(.5,1.,.5));}
void acc(inout vec3 sum,inout float ws,vec3 c,vec2 off,vec2 dir,vec2 len,float lob,float clp){
  vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len;float d2=min(dot(v,v),clp);
  float wB=.4*d2-1.,wA=lob*d2-1.;wB*=wB;wA*=wA;wB=1.5625*wB-.5625;float w=wB*wA;sum+=c*w;ws+=w;}
void main(){
  vec2 p=vUv*inSize-.5,b=floor(p),f=p-b;
  //      b c
  //    e f g h
  //    i j k l
  //      n o
  vec3 cb=T(b,0.,-1.),cc=T(b,1.,-1.),ce=T(b,-1.,0.),cf=T(b,0.,0.),cg=T(b,1.,0.),ch=T(b,2.,0.),
       ci=T(b,-1.,1.),cj=T(b,0.,1.),ck=T(b,1.,1.),cl=T(b,2.,1.),cn=T(b,0.,2.),co=T(b,1.,2.);
  float lb=L(cb),lc=L(cc),le=L(ce),lf=L(cf),lg=L(cg),lh=L(ch),li=L(ci),lj=L(cj),lk=L(ck),ll=L(cl),ln=L(cn),lo=L(co);
  // gradient + edge strength at the four centre texels, blended bilinearly
  vec4 w4=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
  vec2 g0=vec2(lg-le,lj-lb),g1=vec2(lh-lf,lk-lc),g2=vec2(lk-li,ln-lf),g3=vec2(ll-lj,lo-lg);
  float s0=max(abs(lg-lf),abs(lf-le))+max(abs(lj-lf),abs(lf-lb)),s1=max(abs(lh-lg),abs(lg-lf))+max(abs(lk-lg),abs(lg-lc)),
        s2=max(abs(lk-lj),abs(lj-li))+max(abs(ln-lj),abs(lj-lf)),s3=max(abs(ll-lk),abs(lk-lj))+max(abs(lo-lk),abs(lk-lg));
  vec2 dir=g0*w4.x+g1*w4.y+g2*w4.z+g3*w4.w;
  float len=dot(vec4(length(g0)/(s0+1e-4),length(g1)/(s1+1e-4),length(g2)/(s2+1e-4),length(g3)/(s3+1e-4)),w4);
  len=clamp(len,0.,1.);len*=len;
  float dl=dot(dir,dir);if(dl<1e-7){dir=vec2(1.,0.);}else dir*=inversesqrt(dl);
  float stretch=1./max(abs(dir.x),abs(dir.y));
  vec2 len2=vec2(1.+(stretch-1.)*len,1.-.5*len);
  float lob=.5-.29*len,clp=1./lob;
  vec3 sum=vec3(0.);float ws=0.;
  acc(sum,ws,cb,vec2(0.,-1.)-f,dir,len2,lob,clp);acc(sum,ws,cc,vec2(1.,-1.)-f,dir,len2,lob,clp);
  acc(sum,ws,ce,vec2(-1.,0.)-f,dir,len2,lob,clp);acc(sum,ws,cf,vec2(0.,0.)-f,dir,len2,lob,clp);
  acc(sum,ws,cg,vec2(1.,0.)-f,dir,len2,lob,clp);acc(sum,ws,ch,vec2(2.,0.)-f,dir,len2,lob,clp);
  acc(sum,ws,ci,vec2(-1.,1.)-f,dir,len2,lob,clp);acc(sum,ws,cj,vec2(0.,1.)-f,dir,len2,lob,clp);
  acc(sum,ws,ck,vec2(1.,1.)-f,dir,len2,lob,clp);acc(sum,ws,cl,vec2(2.,1.)-f,dir,len2,lob,clp);
  acc(sum,ws,cn,vec2(0.,2.)-f,dir,len2,lob,clp);acc(sum,ws,co,vec2(1.,2.)-f,dir,len2,lob,clp);
  vec3 mn=min(min(cf,cg),min(cj,ck)),mx=max(max(cf,cg),max(cj,ck));
  gl_FragColor=vec4(clamp(sum/max(ws,1e-4),mn,mx),1.);}`;
  // ---- RCAS-style contrast-adaptive sharpening at output resolution
  const RCAS=`uniform sampler2D src;uniform vec2 outSize;uniform float sharp;varying vec2 vUv;
vec3 T(vec2 o){return texture2D(src,vUv+o/outSize).rgb;}
void main(){
  vec3 b=T(vec2(0.,1.)),d=T(vec2(-1.,0.)),e=T(vec2(0.)),f=T(vec2(1.,0.)),h=T(vec2(0.,-1.));
  vec3 mn=min(min(b,d),min(f,h)),mx=max(max(b,d),max(f,h));
  vec3 hitMin=min(mn,e)/(4.*mx+1e-4),hitMax=(1.-max(mx,e))/(4.*mn-4.-1e-4);
  vec3 lo=max(-hitMin,hitMax);float lobe=max(-.1875,min(max(lo.r,max(lo.g,lo.b)),0.))*sharp;
  gl_FragColor=vec4(clamp((lobe*(b+d+f+h)+e)/(4.*lobe+1.),0.,1.),1.);}`;

  let R,cv,src=null,mid=null,qs,qc,easu,rcas,quad,lw=0,lh=0,fw=0,fh=0;
  const lockNU=t=>Object.defineProperty(t,'needsUpdate',{set(){},get(){return false},configurable:true});

  function sizeTargets(){
    const db=R.getDrawingBufferSize(new THREE.Vector2());lw=db.x|0;lh=db.y|0;fw=cv.width;fh=cv.height;
    if(src){src.dispose();src=null}if(mid){mid.dispose();mid=null}
    if(F.scale>=1&&!sharpV())return;
    src=new THREE.DataTexture(new Uint8Array(lw*lh*3),lw,lh,THREE.RGBFormat);
    src.unpackAlignment=1;src.minFilter=src.magFilter=THREE.NearestFilter;src.generateMipmaps=false;F.copied=false;
    if(F.scale>=1){rcas.uniforms.src.value=src;rcas.uniforms.outSize.value.set(lw,lh);return}
    mid=new THREE.WebGLRenderTarget(fw,fh,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false});
    mid.texture.generateMipmaps=false;lockNU(mid.texture);
    easu.uniforms.src.value=src;easu.uniforms.inSize.value.set(lw,lh);
    rcas.uniforms.src.value=mid.texture;rcas.uniforms.outSize.value.set(fw,fh);
  }
  function fixCanvas(){   // the renderer sized the canvas at the internal resolution: put it back to full size
    if(F.scale>=1)return;const w=Math.floor(innerWidth*F.full),h=Math.floor(innerHeight*F.full);
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
  }
  function apply(){
    const pr=F.full;F._in=true;R.setPixelRatio(pr);F._in=false;
    if(typeof composer!=='undefined'&&composer){composer.setPixelRatio(R.getPixelRatio());composer.setSize(innerWidth,innerHeight);if(typeof sizePost==='function')sizePost()}
    sizeTargets();
  }
  F.set=function(k){const m=pick(k);F.mode=m.k;F.scale=m.s;try{localStorage.setItem('hotd_fsr',m.k)}catch(e){}if(F.ready)apply();label()};

  function sharpV(){return F.sharpQ!=null?F.sharpQ:pickSh(F.sharpMode).v}
  function present(){
    if(F.scale>=1){   // native: sharpen only
      if(!sharpV()){if(src)sizeTargets();return}
      const db=R.getDrawingBufferSize(new THREE.Vector2());if(!src||(db.x|0)!==lw||(db.y|0)!==lh)sizeTargets();if(!src)return;
      rcas.uniforms.sharp.value=sharpV();
      const ac=R.autoClear;R.autoClear=false;R.setRenderTarget(null);R.copyFramebufferToTexture(new THREE.Vector2(0,0),src);if(!F.copied){F.copied=true;lockNU(src)}
      quad.material=rcas;R.render(qs,qc);R.autoClear=ac;return;
    }
    if(!src)return;rcas.uniforms.sharp.value=sharpV();
    const db=R.getDrawingBufferSize(new THREE.Vector2());if((db.x|0)!==lw||(db.y|0)!==lh||cv.width!==fw||cv.height!==fh)sizeTargets();if(!src)return;
    const ac=R.autoClear,tm=R.toneMapping;R.autoClear=false;
    R.setRenderTarget(null);R.copyFramebufferToTexture(new THREE.Vector2(0,0),src);if(!F.copied){F.copied=true;lockNU(src)}
    quad.material=easu;R.setRenderTarget(mid);R.render(qs,qc);
    R.setRenderTarget(null);const k=F.full/R.getPixelRatio();R.setViewport(0,0,innerWidth*k,innerHeight*k);   // full-canvas viewport
    quad.material=rcas;R.render(qs,qc);R.setViewport(0,0,innerWidth,innerHeight);
    R.autoClear=ac;R.toneMapping=tm;
  }

  function label(){const b=document.getElementById('fsrBtn');if(b)b.textContent=pick(F.mode).n;const c=document.getElementById('sharpBtn');if(c)c.textContent=pickSh(F.sharpMode).n}
  F.setSharp=function(k){F.sharpMode=pickSh(k).k;F.sharpQ=null;try{localStorage.setItem('hotd_sharp',F.sharpMode)}catch(e){}if(F.ready)sizeTargets();label()};
  function addButton(){
    const q=document.getElementById('qBtn');if(!q||document.getElementById('fsrBtn'))return;
    const row=document.createElement('div');row.className='row';row.innerHTML='Upscaling <button class="btn" id="fsrBtn" style="font-size:10px;padding:8px 12px"></button>';
    q.parentNode.after(row);const b=row.querySelector('button');
    b.onclick=()=>{const i=MODES.findIndex(m=>m.k===F.mode);F.set(MODES[(i+1)%MODES.length].k)};
    const r2=document.createElement('div');r2.className='row';r2.innerHTML='Sharpening <button class="btn" id="sharpBtn" style="font-size:10px;padding:8px 12px"></button>';
    row.after(r2);r2.querySelector('button').onclick=()=>{const i=SHM.findIndex(m=>m.k===F.sharpMode);F.setSharp(SHM[(i+1)%SHM.length].k)};label();
  }

  F.init=function(){
    if(F.ready||typeof renderer==='undefined')return;R=renderer;cv=R.domElement;
    const m=pick((Q.get('fsr')||stored||'off').toLowerCase());F.mode=m.k;F.scale=m.s;
    F.full=R.getPixelRatio();
    easu=new THREE.ShaderMaterial({uniforms:{src:{value:null},inSize:{value:new THREE.Vector2()}},vertexShader:VS,fragmentShader:EASU,depthTest:false,depthWrite:false,toneMapped:false});
    if(Q.has('sharp'))F.sharpQ=Math.max(0,Math.min(1,+Q.get('sharp')||0));   // ?sharp=0..1 (0 = off)
    rcas=new THREE.ShaderMaterial({uniforms:{src:{value:null},outSize:{value:new THREE.Vector2()},sharp:{value:sharpV()}},vertexShader:VS,fragmentShader:RCAS,depthTest:false,depthWrite:false,toneMapped:false});
    qs=new THREE.Scene();qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),easu);quad.frustumCulled=false;qs.add(quad);
    // the game (and its dynamic-resolution scaler) ask for a pixel ratio: render at that times the FSR scale
    const sp=R.setPixelRatio.bind(R),ss=R.setSize.bind(R);
    R.setPixelRatio=function(p){if(p===undefined)return;if(!F._in)F.full=p;sp(F.full*F.scale);fixCanvas()};
    R.setSize=function(w,h,u){ss(w,h,u);fixCanvas()};
    if(typeof window.perfApply==='function'){
      window.perfApply=function(){const pr=Math.max(.4,PERF.base*PERF.scale);if(Math.abs(pr-F.full)<.01)return;R.setPixelRatio(pr);if(typeof composer!=='undefined'&&composer){composer.setPixelRatio(R.getPixelRatio());if(typeof sizePost==='function')sizePost()}};
    }
    const fr=window.frame;window.frame=function(t){fr(t);try{present()}catch(e){console.warn('fsr off',e);F.scale=1;F.mode='off';apply()}};
    F.present=present;F.ready=true;apply();addButton();
  };
})();

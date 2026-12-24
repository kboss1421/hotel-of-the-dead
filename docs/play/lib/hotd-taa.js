/* hotd-taa.js — temporal anti-aliasing for Hotel of the Dead (Ultra / Cinematic, every map).
   Each frame the camera projection is shifted by a sub-pixel Halton(2,3) offset, so edges and fine texture
   detail are sampled at a different spot every frame. A pass placed right after the AO pass (the only point
   where the scene's depth buffer is available, and before the gun is drawn) reprojects every pixel into the
   previous frame using depth plus last frame's camera matrices, samples the history with a sharp Catmull-Rom
   filter, clips it to the current 3x3 neighbourhood in YCoCg space (variance clipping, so moving zombies and
   newly revealed areas don't ghost) and blends ~10% of the new frame into it, luminance-weighted to stop flicker.
   The view-model gun is drawn after TAA and keeps the existing FXAA.
   Settings > Anti-aliasing (TAA + FXAA / FXAA), localStorage 'hotd_taa', ?taa=0|1.
   Camera motion blur in the same pass: Settings > Motion blur (OFF / LOW / ON), localStorage 'hotd_mblur', ?mblur=0|low|1.
   Depth of field (crosshair autofocus, bokeh): Settings > Depth of field (OFF / WHEN AIMING / ALWAYS), localStorage 'hotd_dof', ?dof=0|aim|1.
   Booted from the index.html boot line after HOTD_FX.post() and before HOTD_FSR.init(). */
(function(){
  'use strict';
  const Q=new URLSearchParams(location.search);
  const T=window.HOTD_TAA={on:false,ready:false,frame:0};
  // camera motion blur rides in the same pass: velocity comes from the same depth reprojection, and it blurs the
  // TAA output on its way down the chain, so the TAA history stays sharp. 'normal' = 180-degree shutter at 60 fps
  const MB=T.mb={modes:[{k:'off',s:0,n:'OFF'},{k:'low',s:.5,n:'LOW'},{k:'on',s:1,n:'ON'}],mode:'on',k:1,frame:0,last:0};
  // depth of field: autofocus on whatever is under the crosshair (smoothed in a 1x1 target, like a lens pulling focus),
  // bokeh gather blur whose size follows the thin-lens circle of confusion; runs between TAA and motion blur
  const DOF=T.dof={modes:[{k:'off',n:'OFF'},{k:'aim',n:'WHEN AIMING'},{k:'on',n:'ALWAYS'}],mode:'aim',amt:0,last:0};
  let dofStored='aim';try{dofStored=localStorage.getItem('hotd_dof')||'aim'}catch(e){}
  const FOCFS=`uniform sampler2D tDepth,tPrev;uniform mat4 projInv;uniform float k;varying vec2 vUv;
float vz(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=projInv*vec4(uv*2.-1.,d*2.-1.,1.);return -p.z/p.w;}
void main(){float z=min(vz(vec2(.5)),min(min(vz(vec2(.49,.5)),vz(vec2(.51,.5))),min(vz(vec2(.5,.485)),vz(vec2(.5,.515)))));   // nearest of 5 taps: focus on the target, not past its edge
  z=clamp(z,.3,150.);float p=texture2D(tPrev,vec2(.5)).x;if(p<=0.)p=z;gl_FragColor=vec4(mix(p,z,k),0.,0.,1.);}`;
  const DOFFS=`uniform sampler2D tCol,tDepth,tFocus;uniform mat4 projInv;uniform vec2 res;uniform float K,maxPx;varying vec2 vUv;
float vz(vec2 uv){float d=texture2D(tDepth,uv).x;vec4 p=projInv*vec4(uv*2.-1.,d*2.-1.,1.);return -p.z/p.w;}
float coc(float z,float f){return clamp(K*abs(1./f-1./z),0.,maxPx);}
void main(){
  float f=texture2D(tFocus,vec2(.5)).x,cz=vz(vUv),cs=coc(cz,f);
  vec4 c0=texture2D(tCol,vUv);if(cs<.5){gl_FragColor=c0;return;}   // in focus: nothing to gather (and it's what you're looking at)
  vec3 col=c0.rgb;float tot=1.;vec2 px=1./res;float rad=.75,ang=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;
  for(int i=0;i<40;i++){if(rad>=maxPx)break;
    vec2 tc=vUv+vec2(cos(ang),sin(ang))*px*rad;float sz=vz(tc),ss=coc(sz,f);
    if(sz>cz)ss=clamp(ss,0.,cs*2.);            // a blurry background never smears over a sharp object in front of it
    float m=smoothstep(rad-.5,rad+.5,ss);col+=mix(col/tot,texture2D(tCol,tc).rgb,m);tot+=1.;
    ang+=2.39996;rad+=3.2/rad;}
  gl_FragColor=vec4(col/tot,c0.a);}`;
  let mbStored='on';try{mbStored=localStorage.getItem('hotd_mblur')||'on'}catch(e){}
  const MBFS=`uniform sampler2D tCol,tDepth;uniform mat4 projInv,camW,curVP,prevVP;uniform vec2 res;uniform float scale,maxPx;varying vec2 vUv;
void main(){
  vec4 c=texture2D(tCol,vUv);
  float d=texture2D(tDepth,vUv).x;vec4 pv=projInv*vec4(vUv*2.-1.,d*2.-1.,1.);vec4 W=camW*vec4(pv.xyz/pv.w,1.);
  vec4 a=curVP*W,b=prevVP*W;vec2 raw=(a.xy/a.w-b.xy/b.w)*.5;
  if(dot(raw,raw)>.0625){gl_FragColor=c;return;}            // a teleport / floor change, not motion
  vec2 vel=raw*scale;float L=length(vel*res);if(L<.6){gl_FragColor=c;return;}
  vel*=min(1.,maxPx/L);
  float nz=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 acc=c.rgb;float n=1.;
  for(int i=0;i<12;i++){float t=(float(i)+nz)/12.-.5;vec2 uv=clamp(vUv-vel*t,vec2(.0005),vec2(.9995));acc+=texture2D(tCol,uv).rgb;n+=1.;}
  gl_FragColor=vec4(acc/n,c.a);}`;
  let stored='1';try{stored=localStorage.getItem('hotd_taa')||'1'}catch(e){}

  const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const FS=`uniform sampler2D tCur,tHist,tDepth;uniform mat4 projInv,camW,curVP,prevVP;uniform vec2 res;uniform float reset,blend;varying vec2 vUv;
vec3 toY(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 toR(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
vec3 hist(vec2 uv){   // 5-tap Catmull-Rom: keeps the accumulated image sharp instead of blurring every frame
  vec2 sp=uv*res,tc=floor(sp-.5)+.5,f=sp-tc;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w12=w1+w2,t0=(tc-1.)/res,t3=(tc+2.)/res,t12=(tc+w2/w12)/res;
  vec3 r=texture2D(tHist,vec2(t12.x,t0.y)).rgb*(w12.x*w0.y)+texture2D(tHist,vec2(t0.x,t12.y)).rgb*(w0.x*w12.y)+texture2D(tHist,t12).rgb*(w12.x*w12.y)
        +texture2D(tHist,vec2(t3.x,t12.y)).rgb*(w3.x*w12.y)+texture2D(tHist,vec2(t12.x,t3.y)).rgb*(w12.x*w3.y);
  float ws=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;return max(r/ws,0.);}
void main(){
  vec4 cur=texture2D(tCur,vUv);
  float d=texture2D(tDepth,vUv).x;vec4 pv=projInv*vec4(vUv*2.-1.,d*2.-1.,1.);vec4 W=camW*vec4(pv.xyz/pv.w,1.);
  vec4 a=curVP*W,b=prevVP*W;vec2 vel=a.xy/a.w*.5-b.xy/b.w*.5;vec2 hu=vUv-vel;
  if(reset>.5||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.){gl_FragColor=cur;return;}
  vec2 px=1./res;vec3 m1=vec3(0.),m2=vec3(0.),cy=toY(cur.rgb);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 s=(x==0&&y==0)?cy:toY(texture2D(tCur,vUv+vec2(float(x),float(y))*px).rgb);m1+=s;m2+=s*s;}
  m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,0.));
  float mv=clamp(length(vel*res)*.08,0.,1.);float g=mix(1.25,.85,mv);   // tighter clip when moving
  vec3 lo=m1-g*sg,hi=m1+g*sg;
  vec3 h=toY(hist(hu));vec3 cn=.5*(hi+lo),ex=.5*(hi-lo)+1e-4,v=h-cn,u=abs(v/ex);float mu=max(u.x,max(u.y,u.z));if(mu>1.)h=cn+v/mu;
  float k=mix(blend,.25,mv);
  float wc=k/(1.+cy.x),wh=(1.-k)/(1.+h.x);
  gl_FragColor=vec4(toR((cy*wc+h*wh)/(wc+wh)),cur.a);}`;

  const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
  const JIT=[];for(let i=1;i<=8;i++)JIT.push([halton(i,2)-.5,halton(i,3)-.5]);

  let R,pass,mat,copyMat,mbMat,dofMat,focMat,foc=[null,null],fi=0,tmp=null,qs,qc,quad,h=[null,null],hi=0,unj=null,prevVP=null,curVP=null,lastW=0,lastH=0;
  const lockNU=t=>Object.defineProperty(t,'needsUpdate',{set(){},get(){return false},configurable:true});
  function mkRT(w,h){const rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false});rt.texture.generateMipmaps=false;lockNU(rt.texture);return rt}
  function size(w,hh){w=Math.max(1,w|0);hh=Math.max(1,hh|0);if(w===lastW&&hh===lastH&&h[0])return;lastW=w;lastH=hh;
    for(const r of h)if(r)r.dispose();h=[mkRT(w,hh),mkRT(w,hh)];if(tmp)tmp.dispose();tmp=mkRT(w,hh);mat.uniforms.res.value.set(w,hh);T.frame=0}

  function makePass(){
    mat=new THREE.ShaderMaterial({uniforms:{tCur:{value:null},tHist:{value:null},tDepth:{value:null},projInv:{value:new THREE.Matrix4()},camW:{value:new THREE.Matrix4()},
      curVP:{value:new THREE.Matrix4()},prevVP:{value:new THREE.Matrix4()},res:{value:new THREE.Vector2(1,1)},reset:{value:1},blend:{value:.1}},vertexShader:VS,fragmentShader:FS,depthTest:false,depthWrite:false,toneMapped:false});
    copyMat=new THREE.ShaderMaterial({uniforms:{t:{value:null}},vertexShader:VS,fragmentShader:'uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=texture2D(t,vUv);}',depthTest:false,depthWrite:false,toneMapped:false});
    mbMat=new THREE.ShaderMaterial({uniforms:{tCol:{value:null},tDepth:{value:null},projInv:{value:new THREE.Matrix4()},camW:{value:new THREE.Matrix4()},curVP:{value:new THREE.Matrix4()},prevVP:{value:new THREE.Matrix4()},
      res:{value:new THREE.Vector2(1,1)},scale:{value:1},maxPx:{value:40}},vertexShader:VS,fragmentShader:MBFS,depthTest:false,depthWrite:false,toneMapped:false});
    dofMat=new THREE.ShaderMaterial({uniforms:{tCol:{value:null},tDepth:{value:null},tFocus:{value:null},projInv:{value:new THREE.Matrix4()},res:{value:new THREE.Vector2(1,1)},K:{value:0},maxPx:{value:12}},
      vertexShader:VS,fragmentShader:DOFFS,depthTest:false,depthWrite:false,toneMapped:false});
    focMat=new THREE.ShaderMaterial({uniforms:{tDepth:{value:null},tPrev:{value:null},projInv:{value:new THREE.Matrix4()},k:{value:1}},vertexShader:VS,fragmentShader:FOCFS,depthTest:false,depthWrite:false,toneMapped:false});
    for(let i=0;i<2;i++){foc[i]=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false,stencilBuffer:false});foc[i].texture.generateMipmaps=false;lockNU(foc[i].texture)}
    qs=new THREE.Scene();qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;qs.add(quad);
    prevVP=new THREE.Matrix4();curVP=new THREE.Matrix4();
    const p=new THREE.ShaderPass({uniforms:{},vertexShader:VS,fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});   // ShaderPass for the composer's bookkeeping; render() is ours
    p.needsSwap=true;
    p.setSize=function(w,hh){size(w,hh)};
    p.render=function(r,w,rb){
      if(!h[0])size(rb.width,rb.height);
      const u=mat.uniforms,dt=ssaoPass.uniforms.tDepth.value;if(!dt){copy(r,rb.texture,w);return}
      camera.updateMatrixWorld();
      curVP.multiplyMatrices(unj||camera.projectionMatrix,camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
      const ac=r.autoClear;r.autoClear=false;let out=rb.texture;
      if(T.on){
        u.tCur.value=rb.texture;u.tHist.value=h[hi].texture;u.tDepth.value=dt;u.projInv.value.copy(camera.projectionMatrixInverse);u.camW.value.copy(camera.matrixWorld);
        u.curVP.value.copy(curVP);u.prevVP.value.copy(T.frame?prevVP:curVP);u.reset.value=T.frame?0:1;
        quad.material=mat;r.setRenderTarget(h[1-hi]);r.render(qs,qc);out=h[1-hi].texture;hi=1-hi;T.frame++;
      }
      const now=performance.now(),fdt=Math.min(1/20,Math.max(1/240,(now-(MB.last||now-16.7))/1000));MB.last=now;
      const free=()=>out===h[1-hi].texture?tmp:h[1-hi];   // scratch targets: never TAA's newest history, never w (depth feedback)
      {const ads=(typeof P!=='undefined'&&P.adsK)||0,want=DOF.mode==='off'?0:DOF.mode==='on'?Math.max(.35,ads):ads;
        DOF.amt+=(want-DOF.amt)*Math.min(1,fdt*10);
        if(DOF.amt>.02){
          const fu=focMat.uniforms;fu.tDepth.value=dt;fu.tPrev.value=foc[fi].texture;fu.projInv.value.copy(camera.projectionMatrixInverse);fu.k.value=DOF.fresh?1-Math.exp(-fdt*9):1;
          quad.material=focMat;r.setRenderTarget(foc[1-fi]);r.render(qs,qc);fi=1-fi;DOF.fresh=true;
          const du=dofMat.uniforms,zoom=camera.projectionMatrix.elements[5]/1.73;   // longer lenses (scopes) blur more
          du.tCol.value=out;du.tDepth.value=dt;du.tFocus.value=foc[fi].texture;du.projInv.value.copy(camera.projectionMatrixInverse);du.res.value.set(rb.width,rb.height);
          du.maxPx.value=Math.max(4,rb.height*.014*DOF.amt*Math.min(2,zoom));du.K.value=rb.height*.045*DOF.amt*zoom;
          const t=free();quad.material=dofMat;r.setRenderTarget(t);r.render(qs,qc);out=t.texture;
        }else DOF.fresh=false;}
      if(MB.k>0&&MB.frame>0){
        const m=mbMat.uniforms;m.tCol.value=out;m.tDepth.value=dt;m.projInv.value.copy(camera.projectionMatrixInverse);m.camW.value.copy(camera.matrixWorld);
        m.curVP.value.copy(curVP);m.prevVP.value.copy(prevVP);m.res.value.set(rb.width,rb.height);m.scale.value=MB.k*(1/120)/fdt;m.maxPx.value=Math.max(16,rb.height*.05);
        const t=free();quad.material=mbMat;r.setRenderTarget(t);r.render(qs,qc);copy(r,t.texture,w);   // never draw into w here: its depth attachment is the depth we sample
      }else copy(r,out,w);
      r.autoClear=ac;prevVP.copy(curVP);MB.frame++};
    return p;
  }
  function copy(r,tex,target){const ac=r.autoClear;r.autoClear=false;copyMat.uniforms.t.value=tex;quad.material=copyMat;r.setRenderTarget(target);r.render(qs,qc);r.autoClear=ac}

  function jitterOn(){   // sub-pixel shift of the projection for this frame (and its inverse, which the AO pass reads)
    const db=R.getDrawingBufferSize(new THREE.Vector2()),j=JIT[T.frame%JIT.length];
    unj=camera.projectionMatrix.clone();const e=camera.projectionMatrix.elements;
    e[8]+=j[0]*2/db.x;e[9]+=j[1]*2/db.y;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  function jitterOff(){if(!unj)return;camera.projectionMatrix.copy(unj);camera.projectionMatrixInverse.copy(unj).invert();unj=null}

  function label(){const b=document.getElementById('taaBtn');if(b)b.textContent=T.on?'TAA + FXAA':'FXAA'}
  T.set=function(on){T.on=!!on;try{localStorage.setItem('hotd_taa',T.on?'1':'0')}catch(e){}if(pass)pass.enabled=T.on||MB.k>0||DOF.mode!=='off';T.frame=0;label()};
  function mbLabel(){const b=document.getElementById('mbBtn');if(b)b.textContent=MB.modes.find(m=>m.k===MB.mode).n}
  MB.set=function(k){const m=MB.modes.find(x=>x.k===k)||MB.modes[2];MB.mode=m.k;MB.k=m.s;MB.frame=0;try{localStorage.setItem('hotd_mblur',m.k)}catch(e){}if(pass)pass.enabled=T.on||MB.k>0||DOF.mode!=='off';mbLabel()};
  function dofLabel(){const b=document.getElementById('dofBtn');if(b)b.textContent=DOF.modes.find(m=>m.k===DOF.mode).n}
  DOF.set=function(k){const m=DOF.modes.find(x=>x.k===k)||DOF.modes[1];DOF.mode=m.k;try{localStorage.setItem('hotd_dof',m.k)}catch(e){}if(pass)pass.enabled=T.on||MB.k>0||DOF.mode!=='off';dofLabel()};
  function addButton(){
    const q=document.getElementById('qBtn');if(!q||document.getElementById('taaBtn'))return;
    const row=document.createElement('div');row.className='row';row.innerHTML='Anti-aliasing <button class="btn" id="taaBtn" style="font-size:10px;padding:8px 12px"></button>';
    q.parentNode.after(row);row.querySelector('button').onclick=()=>T.set(!T.on);label();
    const r2=document.createElement('div');r2.className='row';r2.innerHTML='Motion blur <button class="btn" id="mbBtn" style="font-size:10px;padding:8px 12px"></button>';
    row.after(r2);r2.querySelector('button').onclick=()=>{const i=MB.modes.findIndex(m=>m.k===MB.mode);MB.set(MB.modes[(i+1)%MB.modes.length].k)};mbLabel();
    const r3=document.createElement('div');r3.className='row';r3.innerHTML='Depth of field <button class="btn" id="dofBtn" style="font-size:10px;padding:8px 12px"></button>';
    r2.after(r3);r3.querySelector('button').onclick=()=>{const i=DOF.modes.findIndex(m=>m.k===DOF.mode);DOF.set(DOF.modes[(i+1)%DOF.modes.length].k)};dofLabel();
  }

  T.init=function(){
    if(T.ready||typeof renderer==='undefined'||typeof composer==='undefined'||!composer||typeof ssaoPass==='undefined'||!ssaoPass)return;
    R=renderer;const idx=composer.passes.indexOf(ssaoPass);if(idx<0)return;
    pass=makePass();composer.insertPass(pass,idx+1);
    T.on=(Q.get('taa')||stored)!=='0';
    {const q=Q.get('mblur');const k=q==null?mbStored:(q==='0'||q==='off'?'off':q==='low'?'low':'on');const m=MB.modes.find(x=>x.k===k)||MB.modes[2];MB.mode=m.k;MB.k=m.s}
    {const q=Q.get('dof');const k=q==null?dofStored:(q==='0'||q==='off'?'off':q==='1'||q==='on'||q==='always'?'on':'aim');DOF.mode=(DOF.modes.find(x=>x.k===k)||DOF.modes[1]).k}
    pass.enabled=T.on||MB.k>0||DOF.mode!=='off';
    const cr=composer.render.bind(composer);
    composer.render=function(dt){if(!T.on)return cr(dt);jitterOn();try{cr(dt)}finally{jitterOff()}};
    T.pass=pass;T.ready=true;addButton();
  };
})();

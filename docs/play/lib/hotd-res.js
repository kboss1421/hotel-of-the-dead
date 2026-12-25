/* hotd-res.js - render resolution setting (Settings > Resolution)
   The game renders at min(devicePixelRatio,2) and its dynamic-resolution scaler may drop to 55% when FPS dips.
   Modes:
     auto    game default (scaler down to 55%)
     high    native pixel density up to 3x (sharp on phones), scaler never below 85%   <- default
     native  native pixel density up to 3x, scaler off (always 100%)
     ss15    1.5x supersampling, scaler off
     ss2     2x supersampling, scaler off
   Supersampling is capped at about 4K worth of pixels.  Low quality keeps its own .75 unless a supersampling mode is picked.
   Saved in localStorage 'hotd_res', or ?res=auto|high|native|ss15|ss2.  Booted from the index.html setup line before HOTD_FSR.init.
*/
(function(){
  const MODES=[
    {k:'auto',  n:'AUTO (game default)'},
    {k:'high',  n:'HIGH (sharp, min 85%)'},
    {k:'native',n:'NATIVE (always 100%)'},
    {k:'ss15',  n:'SUPERSAMPLE 1.5x'},
    {k:'ss2',   n:'SUPERSAMPLE 2x'}
  ];
  const Q=new URLSearchParams(location.search);
  let stored='high';try{stored=localStorage.getItem('hotd_res')||'high'}catch(e){}
  const pick=k=>MODES.find(m=>m.k===k)||MODES[1];
  const RES={mode:pick((Q.get('res')||stored).toLowerCase()).k,ready:false,gameBase:1};
  window.HOTD_RES=RES;

  const dpr=()=>window.devicePixelRatio||1;
  function capPixels(pr,maxPix){const px=innerWidth*innerHeight;return Math.min(pr,Math.sqrt(maxPix/Math.max(1,px)))}
  function base(){
    const q=(typeof settings!=='undefined'&&settings.quality)||'high',g=RES.gameBase;
    switch(RES.mode){
      case 'auto':return g;
      case 'high':case 'native':return q==='low'?g:Math.max(g,Math.min(dpr(),3));
      case 'ss15':return Math.max(g,capPixels(Math.min(dpr()*1.5,4),3840*2160*1.05));
      case 'ss2': return Math.max(g,capPixels(Math.min(dpr()*2,4),3840*2160*1.05));
    }return g;
  }
  function floor(){return RES.mode==='auto'?0:RES.mode==='high'?.85:1}
  function apply(){
    if(typeof PERF==='undefined')return;
    PERF.base=base();const f=floor();if(PERF.scale<f)PERF.scale=f;
    if(typeof window.perfApply==='function')window.perfApply();
    if(window.HOTD_FX&&HOTD_FX.resizeRefl)try{HOTD_FX.resizeRefl()}catch(e){}
  }
  RES.set=function(k){RES.mode=pick(k).k;try{localStorage.setItem('hotd_res',RES.mode)}catch(e){}if(RES.ready)apply();label()};
  function label(){const b=document.getElementById('resBtn');if(b)b.textContent=pick(RES.mode).n}
  function addButton(){
    const q=document.getElementById('qBtn');if(!q||document.getElementById('resBtn'))return;
    const row=document.createElement('div');row.className='row';row.innerHTML='Resolution <button class="btn" id="resBtn" style="font-size:10px;padding:8px 12px"></button>';
    q.parentNode.after(row);const b=row.querySelector('button');
    b.onclick=()=>{const i=MODES.findIndex(m=>m.k===RES.mode);RES.set(MODES[(i+1)%MODES.length].k)};label();
  }
  RES.init=function(){
    if(typeof renderer==='undefined'||typeof PERF==='undefined')return;
    if(!RES.ready){
      RES.gameBase=PERF.base;RES.ready=true;
      // keep the dynamic scaler above this mode's floor
      const pf=window.perfFrame;
      if(typeof pf==='function')window.perfFrame=function(ms){pf(ms);const f=floor();if(f&&PERF.scale<f){PERF.scale=f;window.perfApply()}};
      // supersampling caps depend on window size
      addEventListener('resize',()=>{if(RES.mode.startsWith('ss'))apply()});
    }
    apply();addButton();
  };
})();

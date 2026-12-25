/* hotd-ui.js — HUD upgrade for Hotel of the Dead.
   - Square radar minimap (every style, every map): player-centred and heading-up (the map turns as you turn), a
     view cone, a compass N that rides the frame, soft edge fade. It is drawn each frame from the game's own minimap
     canvas (#minimap, now kept off-screen), so every dot the game paints (zombies, bosses, drops, teammates) shows.
   - Modern HUD panels (Modern style only; Classic keeps its pixel look; phones keep their own layout): glass
     floor/zone chip, ROUND label over the round number, points chip, a wider health bar with a number and low-health
     pulse, segmented armour, weapon card with big tabular ammo, a magazine bar that turns red when low, a slimmer
     shock-blast meter, a cleaner interact prompt and crosshair.
   Booted from the index.html setup line (HOTD_UI.init) after the minimaps are built; wraps drawMinimap. */
(function(){
  'use strict';
  const U=window.HOTD_UI={ready:false};
  const CSS_ALL=`
#minimap{position:fixed!important;left:-9999px!important;top:0!important;visibility:hidden}
#radar{position:fixed;right:20px;top:20px;width:196px;height:196px;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.6);pointer-events:none}
body.kc #radar{visibility:hidden}
body:not(.touch) #killfeed{top:232px!important}
body.touch #radar{top:6px;right:6px;width:104px;height:104px;border-radius:7px}
body.touch #killfeed{top:118px!important}`;
  const CSS_MODERN=`
body:not(.touch) #floorInd{left:20px;top:20px;padding:8px 44px 8px 12px;font-size:13px;line-height:1.55;letter-spacing:.06em;border-left:3px solid var(--gold);
  background:linear-gradient(90deg,rgba(10,12,16,.78),rgba(10,12,16,.45) 60%,rgba(10,12,16,0));border-radius:2px}
body:not(.touch) #floorInd b{letter-spacing:.12em}
body:not(.touch) #roundBox{left:26px;bottom:20px}
#roundNum{font-weight:800;font-size:74px!important;line-height:.9;color:#d3141c;letter-spacing:-.02em;text-shadow:0 0 22px rgba(255,0,0,.45),0 3px 0 #3a0003!important}
#roundNum:not(:empty)::before{content:'ROUND';display:block;font-size:11px;font-weight:600;letter-spacing:.42em;color:rgba(255,255,255,.62);text-shadow:0 1px 3px #000!important;margin:0 0 4px 3px}
body:not(.touch) #points{left:26px;bottom:126px;font-size:22px;font-weight:700;color:#ffd76a;letter-spacing:.04em;font-variant-numeric:tabular-nums;
  padding:3px 14px 3px 10px;background:linear-gradient(90deg,rgba(10,12,16,.72),rgba(10,12,16,0));border-left:3px solid #ffd76a;border-radius:2px}
body:not(.touch) #popups{left:150px;bottom:126px}
body:not(.touch) #hpWrap{left:26px;bottom:170px;width:240px;height:8px;border-radius:4px;background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);overflow:hidden}
#hpBar{background:linear-gradient(90deg,#cfd6de,#ffffff)!important;transition:width .15s;border-radius:4px}
#hpWrap.low #hpBar{background:linear-gradient(90deg,#ff2a2a,#ff7a5a)!important;animation:uiPulse .9s ease-in-out infinite}
@keyframes uiPulse{50%{opacity:.55}}
#uiHp{position:fixed;left:274px;bottom:165px;font-size:14px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums;letter-spacing:.04em}
#uiHp.low{color:#ff5a4a}
body:not(.touch) #arWrap{left:26px;bottom:184px;gap:4px}
body:not(.touch) #arWrap i{width:77px;height:4px;border-radius:2px;background:rgba(0,0,0,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
body:not(.touch) #arWrap i.on{background:linear-gradient(90deg,#4aa0ff,#9ad2ff);box-shadow:0 0 8px rgba(90,170,255,.6)}
body:not(.touch) #perks{left:26px;bottom:198px}
.perk{border-radius:5px!important;box-shadow:0 2px 8px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.35)!important;font-weight:700}
body:not(.touch) #weapon{right:20px;bottom:20px;padding:12px 16px 12px 70px;border-right:3px solid rgba(255,255,255,.85);border-radius:2px;
  background:linear-gradient(270deg,rgba(10,12,16,.8),rgba(10,12,16,.5) 55%,rgba(10,12,16,0))}
#wName{font-size:13px!important;letter-spacing:.16em!important;color:rgba(255,255,255,.88);margin-bottom:4px!important}
#ammo{font-size:46px!important;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
#ammo small{font-size:18px!important;color:rgba(255,255,255,.5)!important;font-weight:600}
#weapon.low #ammo{color:#ff5a4a}
#uiMag{margin:7px 0 0 auto;width:170px;height:3px;border-radius:2px;background:rgba(255,255,255,.16);overflow:hidden}
#uiMag i{display:block;height:100%;margin-left:auto;background:#fff;transition:width .08s}
#weapon.low #uiMag i{background:#ff4a3a}
#nades{font-size:11px!important;letter-spacing:.14em;color:#a8e070!important;margin-top:8px!important}
#field{font-size:10px!important;letter-spacing:.14em;margin-bottom:10px!important}
#field div{width:170px!important;height:3px!important;border-radius:2px;background:rgba(255,255,255,.14)!important;margin-top:5px!important}
#field.ready i{box-shadow:0 0 10px #7ac8ff}
#prompt{background:rgba(10,12,16,.72)!important;border:1px solid rgba(255,255,255,.16);border-radius:4px;padding:8px 16px!important;letter-spacing:.06em;backdrop-filter:blur(4px)}
#cross i{box-shadow:0 0 0 1px rgba(0,0,0,.55)!important}`;

  let cv,g,dpr=1;
  function size(){const css=document.body.classList.contains('touch')?104:196;dpr=Math.min(2,window.devicePixelRatio||1);const px=Math.round(css*dpr);if(cv.width!==px){cv.width=cv.height=px}}
  function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  function drawRadar(){
    if(!cv||typeof mm==='undefined'||typeof MS==='undefined')return;size();
    const S=cv.width,r=S/2,rad=10*dpr*(S<150*dpr?.7:1);
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);g.save();rr(0,0,S,S,rad);g.clip();
    g.fillStyle='rgba(7,9,13,.86)';g.fillRect(0,0,S,S);
    const across=(typeof OPEN!=='undefined'&&OPEN)?52:24,z=S/(across*MS);
    g.save();g.translate(r,r);g.rotate(P.yaw);g.scale(z,z);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.globalAlpha=.95;g.drawImage(mm,-P.x*MS,-P.z*MS);g.restore();g.globalAlpha=1;
    // view cone
    const cone=g.createRadialGradient(r,r,0,r,r,r*.95);cone.addColorStop(0,'rgba(255,255,255,.22)');cone.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=cone;g.beginPath();g.moveTo(r,r);g.arc(r,r,r*.95,-Math.PI/2-.55,-Math.PI/2+.55);g.closePath();g.fill();
    // edge fade
    const vg=g.createRadialGradient(r,r,r*.55,r,r,r*1.42);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=vg;g.fillRect(0,0,S,S);
    // player chevron
    const k=dpr*(S<150*dpr?.8:1.1);g.save();g.translate(r,r);g.scale(k,k);g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=1.5;
    g.beginPath();g.moveTo(0,-8);g.lineTo(6,6);g.lineTo(0,3);g.lineTo(-6,6);g.closePath();g.stroke();g.fill();g.restore();
    // compass N riding the frame
    const dx=Math.sin(P.yaw),dy=-Math.cos(P.yaw);   // map north (-z) after the heading-up rotation
    const inset=12*dpr*(S<150*dpr?.75:1),t=(r-inset)/Math.max(Math.abs(dx),Math.abs(dy),1e-3);
    const nx=r+dx*t,ny=r+dy*t;g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.arc(nx,ny,8*dpr*(S<150*dpr?.75:1),0,7);g.fill();
    g.fillStyle='#ffd76a';g.font=`700 ${Math.round(11*dpr*(S<150*dpr?.75:1))}px Bahnschrift,'Segoe UI',Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+.5*dpr);
    g.restore();
    g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1*dpr;rr(.5*dpr,.5*dpr,S-dpr,S-dpr,rad);g.stroke();
  }
  let hpEl,magEl,lastHp=-1,lastMag=-1;
  function hudExtras(){
    if(!hpEl)return;
    const hp=Math.max(0,Math.round(P.hp)),low=P.hp/P.maxHp<.35;
    if(hp!==lastHp){lastHp=hp;hpEl.textContent=hp;hpEl.className=low?'low':'';const w=document.getElementById('hpWrap');if(w)w.classList.toggle('low',low)}
    const w=typeof curGun==='function'&&curGun();if(w&&magEl){const d=def(w),cap=Math.max(1,d.mag||1),f=Math.max(0,Math.min(1,w.mag/cap));const key=w.mag+'/'+cap;
      if(key!==lastMag){lastMag=key;magEl.firstChild.style.width=(f*100)+'%';document.getElementById('weapon').classList.toggle('low',f<=.25&&cap>2)}}
  }
  U.init=function(){
    if(U.ready)return;const hud=document.getElementById('hud'),m=document.getElementById('minimap');if(!hud||!m)return;
    const st=document.createElement('style');st.id='hotdUiCSS';st.textContent=CSS_ALL+(typeof SMOOTH==='function'&&SMOOTH()?CSS_MODERN:'');document.head.appendChild(st);
    cv=document.createElement('canvas');cv.id='radar';m.after(cv);g=cv.getContext('2d');size();
    if(typeof SMOOTH==='function'&&SMOOTH()){
      hpEl=document.createElement('div');hpEl.id='uiHp';document.getElementById('hpWrap').after(hpEl);
      magEl=document.createElement('div');magEl.id='uiMag';magEl.innerHTML='<i></i>';document.getElementById('ammo').after(magEl);
      if(typeof MPM!=='undefined'&&MPM)hpEl.style.display='none';
    }
    const dm=window.drawMinimap;window.drawMinimap=function(){dm.apply(this,arguments);try{drawRadar();hudExtras()}catch(e){console.warn('hotd-ui',e)}};
    U.ready=true;
  };
})();

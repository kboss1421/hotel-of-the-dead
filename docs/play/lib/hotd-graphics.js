// ============================================================================
// GRAVE SUITE+ : graphics that hold up at a distance (Ultra / Cinematic)
//   - sun shadows reach about twice as far (150 m box instead of 80 m), with a bigger
//     shadow map so they stay sharp up close
//   - the photo-scanned textures stay on out to 160 m (they used to fade to flat colour at 35-80 m)
//   - the scanned bumps reach 95 m (were 40 m) and the fine surface detail 45 m (was 18 m)
//   - full anisotropic filtering, so ground and walls at a slant stay sharp instead of smearing
//   - the automatic resolution only drops when you fall under 60 FPS (it used to chase 144 Hz
//     screens and blur the whole picture)
//   - a little less distance haze on clear days
// Turn it off with ?nofar
// ============================================================================
(function(){
if(/noplus|nofar/.test(location.search)||typeof THREE==='undefined'||typeof REALISM==='undefined')return;
const XG=window.PLUSG={};
const MAXA=renderer.capabilities.getMaxAnisotropy();

// ---- dynamic resolution: aim for 60 FPS, not the screen's refresh rate
try{const _pg=perfGoal;perfGoal=function(){const g=_pg.apply(this,arguments);if(!g)return g;const t=settings.fpsTarget==null?'auto':settings.fpsTarget;return t==='auto'?Math.min(g,60):g}}catch(e){}

if(!REALISM){console.log('far graphics: Ultra/Cinematic only');return}

// ---- shaders: textures and bumps carry on into the distance
const Std=THREE.MeshStandardMaterial,prevB=Std.prototype.onBeforeCompile,prevK=Std.prototype.customProgramCacheKey;
Std.prototype.onBeforeCompile=function(sh){if(prevB)prevB.call(this,sh);let f=sh.fragmentShader;
  f=f.replace(/smoothstep\(35\.,80\./g,'smoothstep(90.,170.')            // scanned albedo fade
     .replace(/length\(vViewPosition\)\/18\./g,'length(vViewPosition)/45.');   // fine bump fade
  f=f.replace(/smoothstep\(10\.,40\.,length\(vViewPosition\)/g,'smoothstep(25.,95.,length(vViewPosition)');   // scanned bump (normal map) fade
  sh.fragmentShader=f;
  // the scanned textures arrive in the uniforms: give them full anisotropic filtering
  for(const k in sh.uniforms){const u=sh.uniforms[k];const v=u&&u.value;if(v&&v.isTexture&&v.anisotropy<MAXA){v.anisotropy=MAXA;if(v.image)v.needsUpdate=true}}};
Std.prototype.customProgramCacheKey=function(){return(prevK?prevK.call(this):'')+'|far'};
// every other texture in the scene too (wallpaper, signs, skins)
function aniso(){scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms)for(const k of['map','normalMap','roughnessMap','emissiveMap']){const t=m[k];if(t&&t.isTexture&&t.anisotropy<MAXA){t.anisotropy=MAXA;if(t.image)t.needsUpdate=true}}})}

// ---- shadows that reach further
if(OPEN&&typeof SUNF!=='undefined'){SUNF.R=75;
  const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);if(sun){const res=settings.quality==='cinematic'?8192:4096;const mx=renderer.capabilities.maxTextureSize||4096;sun.shadow.mapSize.set(Math.min(res,mx),Math.min(res,mx));if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
  SUNF.sun=null}   // makes sunFollow set the new, bigger box up again

// ---- a little less haze
try{const _atmo=atmo;atmo=function(){const r=_atmo.apply(this,arguments);if(r&&r.on&&!r._far){r._far=1;const lum=scene.fog?scene.fog.color.r*.3+scene.fog.color.g*.59+scene.fog.color.b*.11:1;if(lum>=.3)r.D*=.6}return r}}catch(e){}

const _sg=startGame;startGame=function(){const r=_sg.apply(this,arguments);try{aniso()}catch(e){}return r};
const _sm=startMP;startMP=function(){const r=_sm.apply(this,arguments);try{aniso()}catch(e){}return r};
// ---- build the realistic materials once, on the title screen, instead of when you press Play
// (the game used to build every shader twice: once for the lobby, then again on Play, freezing the start of the match)
try{if(!scene.userData.pbr&&typeof pbrFix==='function'){const note={remove(){}};
  // runs before the lobby's first frame, so every shader is built once, in its final form
  const t=performance.now();try{pbrFix()}catch(e){console.warn(e)}XG.prepMs=Math.round(performance.now()-t);note.remove()}}catch(e){}
XG.info=()=>({aniso:MAXA,shadowBox:typeof SUNF!=='undefined'?SUNF.R*2:0});
console.log('far graphics on',XG.info());
})();

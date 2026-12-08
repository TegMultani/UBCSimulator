import * as T from './vendor/three.js';
import { addLandscape } from './landscape.js';
import { addLandmarks } from './landmarks.js';
import { makeWalker } from './walker.js';
import { drawMap } from './map.js';
import { setupNavigation } from './navigation-ui.js';
import { createTerrain } from './terrain.js';

const $=id=>document.getElementById(id);
const keyState=new Set();
const play=$('play'), world=$('world'), mapDialog=$('mapDialog'), help=$('helpDialog');
let onResize=()=>{}, redraw=()=>{}, reset=()=>{}, start=()=>{};
function show(dialog){keyState.clear();dialog.showModal();redraw()}
$('help').onclick=()=>show(help);$('mini').onclick=()=>show(mapDialog);
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
for(const dialog of [mapDialog,help]) dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
play.onclick=()=>start();$('overview').onclick=()=>{help.close();reset()};
window.addEventListener('resize',()=>onResize());
window.addEventListener('blur',()=>keyState.clear());
document.addEventListener('visibilitychange',()=>keyState.clear());
window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='m'&&!e.repeat&&!help.open&&!$('mini').disabled){e.preventDefault();if(mapDialog.open)mapDialog.close();else show(mapDialog);return}
  if(mapDialog.open||help.open)return;
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(e.key.toLowerCase())){e.preventDefault();keyState.add(e.key.toLowerCase())}
});
window.addEventListener('keyup',e=>keyState.delete(e.key.toLowerCase()));
document.querySelectorAll('[data-move]').forEach(b=>{
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keyState.add(b.dataset.move)};
  b.onlostpointercapture=()=>keyState.delete(b.dataset.move);
});

async function init(){
  const response=await fetch('./campus.json');if(!response.ok)throw Error('Campus data could not be loaded');
  const campus=await response.json();
  const groundResponse=await fetch('./terrain.json');
  if(!groundResponse.ok)throw Error('Ground elevation data could not be loaded');
  const {heightAt}=createTerrain(await groundResponse.json());
  // Pinned UBC main entrance coordinates (also retained in navigation.json).
  const entrances={KLIB:[-97.06,71.89],IBLC:[94.55,-31.04],CLCK:[1.19,-2.13],HENN:[97.34,82.44]};
  const buildingBase=b=>{
    const ring=b.polygons[0][0],p=entrances[b.code]||[ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length];
    return heightAt(...p);
  };
  const renderer=new T.WebGLRenderer({canvas:world,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=new T.Scene();scene.background=new T.Color(0xbad1d7);scene.fog=new T.FogExp2(0xc6d6d4,.0013);
  const camera=new T.PerspectiveCamera(49,1,.15,5200);
  const sky=new T.HemisphereLight(0xe7f3ff,0x708675,1.55);scene.add(sky);
  const sun=new T.DirectionalLight(0xffefd6,2.05);sun.position.set(-145,220,178);scene.add(sun);
  sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-165,right:165,top:155,bottom:-155,near:3,far:580});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.075;sun.shadow.bias=-.00018;
  const terrain=addLandscape(T,scene,campus,heightAt,buildingBase);addLandmarks(T,scene,campus,buildingBase);
  const walker=makeWalker(T);scene.add(walker.root);
  const initial=new T.Vector3(-68,heightAt(-68,42)+.07,42),pos=walker.root.position;
  let navigation;
  let walking=false,yaw=1.02,pitch=.19,phase=0,lastTime=0,lastMap=-1,drag=null;
  const cameraGoal=new T.Vector3(),focus=new T.Vector3(),overviewPos=new T.Vector3();
  const isBlocked=(x,z)=>terrain?.isBlocked?.(x,z)??false;
  function allowed(x,z){const [l,t,r,b]=campus.bounds;return x>l+7&&x<r-7&&z>t+7&&z<b-7&&!isBlocked(x,z)}
  function controlsMode(active){
    walking=active;walker.root.visible=active;document.body.classList.toggle('walking',active);
    $('intro').hidden=active;$('location').hidden=!active;$('overview').hidden=!active;$('touchPad').hidden=!active;
    pos.copy(initial);yaw=1.02;pitch=.19;walker.root.rotation.y=-yaw;keyState.clear();lastMap=-1;
  }
  function cameraForWalk(){
    const sx=Math.sin(yaw),sz=-Math.cos(yaw);
    let distance=5.5;
    for(let d=.4;d<=distance;d+=.35){if(isBlocked(pos.x-sx*d,pos.z-sz*d)){distance=Math.max(.32,d-.42);break}}
    cameraGoal.set(pos.x-sx*distance*Math.cos(pitch),pos.y+1.7+distance*Math.sin(pitch),pos.z-sz*distance*Math.cos(pitch));
    cameraGoal.y=Math.max(cameraGoal.y,heightAt(cameraGoal.x,cameraGoal.z)+.45);
    focus.set(pos.x+sx*1.6,pos.y+2.16,pos.z+sz*1.6);
  }
  function scenic(){
    const portrait=camera.aspect<1;
    overviewPos.set(-109,portrait?69:52,portrait?97:81);
    camera.position.copy(overviewPos);camera.lookAt(portrait?4:2,10,-12);
  }
  start=()=>{if(!walking){controlsMode(true);cameraForWalk();camera.position.copy(cameraGoal);camera.lookAt(focus);}redraw();play.blur()};
  reset=()=>{controlsMode(false);navigation?.clear();scenic();redraw()};
  redraw=()=>{
    const state=navigation?.state();
    drawMap($('miniMap'),campus,pos,yaw,false,state);
    if(mapDialog.open){const project=drawMap($('fullMap'),campus,pos,yaw,true,state);navigation?.positionMarkers(project);}
  };
  onResize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();if(!walking)scenic();redraw()};
  world.onpointerdown=e=>{if(!walking)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};world.setPointerCapture(e.pointerId)};
  world.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;yaw+=(e.clientX-drag.x)*.006;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag.y)*.004,-.09,.9);drag.x=e.clientX;drag.y=e.clientY};
  world.onlostpointercapture=()=>{drag=null};
  play.textContent='Start walking';play.disabled=false;$('mini').disabled=false;
  reset();onResize();
  navigation=setupNavigation(campus,()=>pos,start,redraw);
  const down=(a,b)=>Number(keyState.has(a)||keyState.has(b));
  function frame(ms){
    const dt=Math.min((ms-lastTime)/1000,.055);lastTime=ms;
    if(walking){
      let side=mapDialog.open||help.open?0:down('d','arrowright')-down('a','arrowleft'),forward=mapDialog.open||help.open?0:down('w','arrowup')-down('s','arrowdown');
      const length=Math.hypot(side,forward),speed=keyState.has('shift')?6.7:3.5;
      if(length){side/=length;forward/=length;
        const dx=(side*Math.cos(yaw)+forward*Math.sin(yaw))*speed*dt,dz=(side*Math.sin(yaw)-forward*Math.cos(yaw))*speed*dt;
        if(allowed(pos.x+dx,pos.z))pos.x+=dx;if(allowed(pos.x,pos.z+dz))pos.z+=dz;
        const target=Math.atan2(-dx,-dz),delta=Math.atan2(Math.sin(target-walker.root.rotation.y),Math.cos(target-walker.root.rotation.y));
        walker.root.rotation.y+=delta*Math.min(1,dt*14);phase+=dt*speed*2.9;
      }
      pos.y=heightAt(pos.x,pos.z)+.07;
      walker.pose(phase,length?1:0);cameraForWalk();camera.position.lerp(cameraGoal,1-Math.exp(-dt*15));camera.lookAt(focus);
      if(ms-lastMap>220||lastMap===-1){navigation?.update();redraw();lastMap=ms;$('compass').textContent=['N','NE','E','SE','S','SW','W','NW'][(Math.round(yaw/(Math.PI/4))%8+8)%8]}
    }
    renderer.render(scene,camera);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
init().catch(error=>{console.error(error);play.textContent='Reload campus';play.disabled=false;play.onclick=()=>location.reload();document.querySelector('.deck').textContent='The campus could not load. Check your connection and WebGL support, then reload.'});

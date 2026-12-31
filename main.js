import {versions} from './versions.js';
import {t,whenLanguageChanges} from './locale.js';
import * as T from 'three';
import {createCity,stops} from './city.js';
import {createRenderer} from './render.js';
import {Ambience} from './ambience.js';
import {navigation} from './navigation.js?v=3';

const $=id=>document.getElementById(id);
const {sin,cos,min,max,hypot,abs}=Math,clamp=(x,a,b)=>min(b,max(a,x));
const audio=new Ambience(),keys=new Set();
const camera=new T.PerspectiveCamera(66,1,.065,310);
const scene=new T.Scene();scene.fog=new T.FogExp2(0x264776,.011);
const touch=matchMedia('(pointer:coarse)').matches,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const state={...stops[0],vx:0,vz:0,speed:0,rain:true,time:0,paused:false};
const stick=$('stick'),knob=stick.querySelector('b'),joy={id:null,x:0,y:0},look={id:null};
let world=$('world'),city,fx,renderer,backend='Software',step=0,last=0,scale=1,dirty=true,ready=false,qualityCooldown=0,frameCount=0,elapsed=0,fps=0,paused=false,noticeTimer,failed=false,resetAngle=true;
const hud=navigation(go);
function notify(text){clearTimeout(noticeTimer);$('notice').textContent=t(text);$('notice').classList.add('visible');noticeTimer=setTimeout(()=>$('notice').classList.remove('visible'),1800)}
function fail(e){
 if(failed)return;failed=true;console.error(e);
 $('boot').hidden=false;$('boot').style.opacity=1;$('loading').textContent=t('The city could not load.');
 $('reload').hidden=false;document.querySelector('.loadbar').hidden=true;
}
$('reload').onclick=()=>location.reload();
function spawn(index){
 const pos=stops[index],portrait=innerWidth/innerHeight<.88&&index===0;
 Object.assign(state,pos,portrait?{x:1,z:22,yaw:-.235,pitch:.18}:null,{speed:0,vx:0,vz:0});
 resetAngle=index===0;dirty=true;
}
function go(i){spawn(i);$('map').close();notify(stops[i].name)}
function updateStats(){
 if(!fx)return;
 const [w,h,W,H]=fx.info;
 const dim=W+' × '+H+(backend==='Software'?t(' scene'):'');
 $('stats').textContent=t(backend)+'  ·  '+dim+(fps?'  ·  '+fps+t(' fps'):'')
}
function resize(){
 if(!fx)return;
 const w=innerWidth||1,h=innerHeight||1,a=w/h,quality=$('quality').value;
 let dpr=Math.min(devicePixelRatio||1,3),budget=touch?2600000:4650000;
 if(quality==='ultra') {
   budget=8294400;
   const target=touch?Math.max(2,dpr):Math.min(3840/Math.max(w,h),2160/Math.min(w,h));
   dpr=Math.max(dpr,target);
 }
 if(quality==='eco') {budget=1250000;dpr=Math.min(1.3,dpr)}
 if(quality==='high')budget=5242880;
 dpr=min(dpr,Math.sqrt(budget/(w*h)),4096/max(w,h));
 camera.aspect=a;
 camera.fov=clamp(66+max(0,1.38-a)*24-max(0,a-1.85)*10,54,89);
 camera.updateProjectionMatrix();
 let renderScale=quality==='auto'?scale:1;
 if(backend==='Software'){
   dpr=min(devicePixelRatio||1,1.5);
   renderScale=quality==='eco'?.38:quality==='ultra'?1.45:quality==='auto'?scale:1;
 }
 fx.resize(w,h,dpr,renderScale,$('style').value,+$('glow').value);
 updateStats();dirty=true;
}
let wasTall=innerWidth/innerHeight<.88;
addEventListener('resize',()=>{
 const tall=innerWidth/innerHeight<.88;if(resetAngle&&wasTall!==tall)spawn(0);
 wasTall=tall;resetStick();resize();
});
function showDialog(id){
 if(!ready||paused)return;
 document.exitPointerLock?.();keys.clear();resetStick();look.id=null;state.vx=state.vz=state.speed=0;
 state.paused=paused=true;audio.update(0,state);updateStats();
 document.body.classList.remove('clear');
 if(id==='map')hud(state,state.time,true);
 $(id).showModal();
}
const editions=versions(2,dialog=>showDialog(dialog.id));
whenLanguageChanges(editions.translate);
for(const d of document.querySelectorAll('dialog')){
 d.querySelectorAll('.close').forEach(button=>button.onclick=()=>d.close());
 d.addEventListener('click',e=>{
   const b=d.getBoundingClientRect();
   if(e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close()
 });
 d.addEventListener('close',()=>{state.paused=paused=false;dirty=true;last=performance.now();world.focus({preventScroll:true});audio.update(0,state)})
}
$('mapButton').onclick=$('keyMap').onclick=()=>showDialog('map');
$('menu').onclick=()=>showDialog('settings');
$('hide').onclick=()=>{$('settings').close();toggleHud()};
function toggleHud(){
 const hide=document.body.classList.toggle('clear');
 if(hide)notify(touch?'Tap to restore the interface':'Press H to restore the interface');
}
function soundStatus(){
 $('sound').setAttribute('aria-pressed',String(audio.enabled));$('effects').checked=audio.enabled;
 $('music').checked=audio.music;
}
async function toggleSound(){
 if(audio.enabled)audio.disable();
 else if(!await audio.enable())notify('Audio could not start');
 soundStatus();audio.update(0,state)
}
$('sound').onclick=$('effects').onchange=toggleSound;
$('music').onchange=()=>{audio.setMusic($('music').checked);if(audio.music&&!audio.enabled)toggleSound()};
const prefs=['style','quality','rain','glow','look','music'];
function save(){try{localStorage.setItem('neon-v1',JSON.stringify(Object.fromEntries(prefs.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value]))))}catch{}}
try{
 const p=JSON.parse(localStorage.getItem('neon-v1')||'{}');
 for(const k of prefs)if(p[k]!==undefined){
   let el=$(k);
   if(el.type==='checkbox')el.checked=!!p[k];
   else if(!el.options||[...el.options].some(o=>o.value===p[k]))el.value=p[k]
 }
}catch{}
function weather(){
 state.rain=$('rain').checked;
 $('forecast').textContent=t(state.rain?'Rain':'Clear');
 document.querySelector('.weather svg').style.display=state.rain?'':'none';
 dirty=true;
}
whenLanguageChanges(()=>{
  weather();
  hud(state,state.time,true);
  updateStats();
  $('notice').classList.remove('visible');
});
weather();audio.setMusic($('music').checked);soundStatus();
$('rain').onchange=weather;
for(const k of prefs)$(k).addEventListener('change',save);
$('quality').onchange=()=>{qualityCooldown=1;scale=1;resize()};
$('style').onchange=resize;
$('glow').oninput=resize;
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{notify('Fullscreen is unavailable')}
}
$('expand').hidden=!document.fullscreenEnabled;$('expand').onclick=full;
document.addEventListener('fullscreenchange',()=>$('expand').setAttribute('aria-pressed',String(!!document.fullscreenElement)));
function resetStick(){
 joy.id=null;joy.x=joy.y=0;stick.classList.remove('active');
 stick.style.left=stick.style.top=stick.style.bottom='';knob.style.transform=''
}
function turn(dx,dy,device){
 const f=+($('look').value)*(device==='touch'?2.48/max(420,min(innerWidth,innerHeight)):.0028);
 state.yaw+=dx*f;state.pitch=clamp(state.pitch-dy*f,-1.25,1.39);resetAngle=false;
}
function stickMove(e){
 let x=e.clientX-joy.ox,y=e.clientY-joy.oy;
 let m=max(1,hypot(x,y)/46);
 joy.x=x/m/46;joy.y=-y/m/46;
 knob.style.transform='translate('+joy.x*34+'px,'+(-joy.y*34)+'px)'
}
function engage(){document.body.classList.add('engaged')}
function inputs(){
 world.addEventListener('contextmenu',e=>e.preventDefault());
 world.addEventListener('pointerdown',e=>{
   if(!ready||paused||e.button!==0||document.pointerLockElement)return;
   world.focus({preventScroll:true});world.setPointerCapture(e.pointerId);engage();
   if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.48&&joy.id===null){
     const rect=stick.getBoundingClientRect();
     const atStick=hypot(e.clientX-rect.x-rect.width/2,e.clientY-rect.y-rect.height/2)<72;
     joy.id=e.pointerId;joy.ox=atStick?rect.x+rect.width/2:e.clientX;joy.oy=atStick?rect.y+rect.height/2:e.clientY;
     joy.down=performance.now();stick.classList.add('active');
     stick.style.left=(joy.ox-rect.width/2)+'px';stick.style.top=(joy.oy-rect.height/2)+'px';stick.style.bottom='auto';stickMove(e);
   }else if(look.id===null){
     look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;look.dist=0;look.down=performance.now();
   }
 });
 world.addEventListener('pointermove',e=>{
   if(paused||document.pointerLockElement)return;
   if(e.pointerId===joy.id)stickMove(e);
   if(e.pointerId===look.id){
     const dx=e.clientX-look.x,dy=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY;look.dist+=hypot(dx,dy);
     turn(dx,dy,e.pointerType)
   }
 });
 function release(e){
   const tap=e.type==='pointerup';
   if(e.pointerId===joy.id){
     if(tap&&performance.now()-joy.down<220&&document.body.classList.contains('clear'))toggleHud();
     resetStick()
   }
   if(e.pointerId===look.id){
     look.id=null;
     if(tap&&look.dist<5&&performance.now()-look.down<380){
       if(document.body.classList.contains('clear'))toggleHud();
       else if(e.pointerType==='mouse'&&world.requestPointerLock){
         try{world.requestPointerLock()?.catch(()=>notify('Drag to look around'))}catch{}
       }
     }
   }
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(k,release);
 document.addEventListener('mousemove',e=>{
   if(document.pointerLockElement===world&&!paused)turn(e.movementX,e.movementY,'mouse')
 });
}
const moveKeys=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE'];
addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||!ready)return;
 if(paused){if(e.code==='KeyM'&&$('map').open)$('map').close();return}
 if(moveKeys.includes(e.code)){keys.add(e.code);e.preventDefault();engage();return}
 if(e.repeat)return;
 switch(e.code){
   case 'Escape':if(!document.pointerLockElement)showDialog('settings');break;
   case 'KeyM':showDialog('map');break;
   case 'KeyH':toggleHud();break;
   case 'KeyV':toggleSound();break;
   case 'KeyF':if(!$('expand').hidden)full();break;
   case 'KeyG':{
     const el=$('style');el.selectedIndex=(el.selectedIndex+1)%el.options.length;
     resize();save();notify(el.selectedOptions[0].textContent);break
   }
 }
});
addEventListener('keyup',e=>keys.delete(e.code));
function releaseAll(){keys.clear();look.id=null;resetStick();state.speed=state.vx=state.vz=0}
addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',()=>{releaseAll();last=performance.now()});
function free(x,z){
 if(abs(x)>101.22||abs(z)>101.22)return false;
 for(let i=0;i<city.colliders.length;i++){
   const b=city.colliders[i];if(x>b[0]-.28&&x<b[2]+.28&&z>b[1]-.28&&z<b[3]+.28)return false;
 }
 return true
}
const key=code=>+keys.has(code);
function advance(dt){
 let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)+joy.y;
 let side=key('KeyD')-key('KeyA')+joy.x;
 const yaw=key('ArrowRight')+key('KeyE')-key('ArrowLeft')-key('KeyQ');
 if(f||side||yaw)resetAngle=false;
 state.yaw+=yaw*dt*1.77;
 const run=keys.has('ShiftLeft')||keys.has('ShiftRight')||hypot(joy.x,joy.y)>.93;
 const speed=(run?6.75:3.32)/max(1,hypot(f,side)),inertia=1-Math.exp(-dt*15);
 const s=sin(state.yaw),c=cos(state.yaw);
 state.vx+=((s*f+c*side)*speed-state.vx)*inertia;state.vz+=((-c*f+s*side)*speed-state.vz)*inertia;
 if(abs(state.vx)<.005)state.vx=0;if(abs(state.vz)<.005)state.vz=0;
 const oldX=state.x,oldZ=state.z;
 const count=Math.max(1,Math.ceil(dt*speed/.158));
 for(let i=0;i<count;i++){
   let x=state.x+state.vx*dt/count,z=state.z+state.vz*dt/count;
   if(free(x,state.z))state.x=x;
   if(free(state.x,z))state.z=z;
 }
 let dist=hypot(state.x-oldX,state.z-oldZ);
 state.speed=dist/max(.001,dt);step+=dist*3.67;
 state.time+=dt;
}
function draw(){
 const bob=reduce?0:sin(step)*.025*min(1,state.speed/3);
 camera.position.set(state.x,1.71+bob,state.z);camera.rotation.set(state.pitch,-state.yaw,0,'YXZ');
 city.update(state.time,camera);fx.draw(state.time,state.rain);hud(state,state.time);
 dirty=false;
}
function frame(now){
 if(failed)return;
 requestAnimationFrame(frame);
 const raw=max(.001,(now-last)/1000);last=now;
 if(document.hidden)return;
 if(paused){if(dirty)draw();return}
 const dt=min(backend==='Software'?.21:.13,raw);
 advance(dt);audio.update(dt,state);draw();
 if(raw>.55)return;
 elapsed+=raw;frameCount++;
 if(elapsed>=1.33){
   fps=Math.round(frameCount/elapsed);frameCount=0;elapsed=0;
   if(qualityCooldown>0)qualityCooldown--;
   else if(backend==='Software'&&$('quality').value==='auto'){
     if(fps<16&&scale>.74){scale=.73;resize()}
   }
   else if($('quality').value==='auto'){
     let next=clamp(scale+(fps<38?-.13:fps>56?.06:0),.56,1);
     if(abs(next-scale)>.025){scale=next;resize();qualityCooldown=1}
   }
 }
}
async function load(){
 const portrait=new T.TextureLoader().loadAsync('./hikari.png');
 const fonts=Promise.all(['Nihon','Orbitron','Plex','Raj'].map(f=>document.fonts.load('22px '+f)));
 let gpu;
 try{gpu=await navigator.gpu?.requestAdapter({powerPreference:'high-performance'})}catch{}
 let useGL=false;
 if(!gpu){
   const gl=world.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
   useGL=!!gl&&(!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float'));
   if(gl&&!useGL){const copy=world.cloneNode();world.replaceWith(copy);world=copy}
 }
 if(gpu||useGL){
   try{
     const device=gpu?await gpu.requestDevice():undefined;
     renderer=new T.WebGPURenderer({canvas:world,alpha:false,forceWebGL:useGL,powerPreference:'high-performance',device});
     renderer.onDeviceLost=()=>fail(new Error('Graphics device lost'));
     await renderer.init();
     backend=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
   }catch(err){
     console.warn('Hardware rendering unavailable',err);renderer=null;let copy=world.cloneNode();world.replaceWith(copy);world=copy
   }
 }
 const image=await portrait;image.colorSpace=T.SRGBColorSpace;
 await fonts;
 $('loading').textContent=t('Preparing street view');
 city=createCity(scene,image,!renderer);
 if(renderer)fx=createRenderer(renderer,scene,camera);
 else {const {software}=await import('./software.js');fx=software(world,scene,camera)}
 spawn(0);inputs();resize();draw();
 last=performance.now();ready=true;editions.ready();
 $('boot').style.opacity=0;$('boot').style.pointerEvents='none';
 setTimeout(()=>$('boot').hidden=true,360);
 requestAnimationFrame(frame)
}
load().catch(fail);

import {t,whenLanguageChanges} from './locale.js';
import {stops,streets} from './city.js';
const $=id=>document.getElementById(id),tau=Math.PI*2;
const mini=$('mini'),big=$('big'),compass=$('compass').querySelector('canvas');
function map(canvas,player,full){
 const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas;
 const k=full?w/224:w/93,ox=full?0:player.x,oz=full?0:player.z;
 const X=x=>w*.5+(x-ox)*k,Y=z=>h*.5+(z-oz)*k;
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle='#0b2034cc';ctx.fillRect(0,0,w,h);
 ctx.lineWidth=1;
 let line=(x,y,X,Y,color,b)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=b;ctx.stroke()};
 for(let i=-180;i<=180;i+=10){
   line(X(i),0,X(i),h,'#32739145',1);
   line(0,Y(i),w,Y(i),'#32739145',1);
 }
 for(let i of streets){
   line(X(i),Y(-102),X(i),Y(102),'#53819d66',k*7);
   line(X(-102),Y(i),X(102),Y(i),'#53819d66',k*7);
   line(X(i),Y(-102),X(i),Y(102),'#5898ae96',1.5);
   line(X(-102),Y(i),X(102),Y(i),'#5898ae96',1.5);
 }
 for(let x=-100;x<=100;x+=40)for(let z=-100;z<=100;z+=40){
   if(Math.abs(X(x)-w*.5)>w*.5+16*k||Math.abs(Y(z)-h*.5)>h*.5+16*k)continue;
   const l=X(x-13),t=Y(z-13);
   ctx.fillStyle='#102036';ctx.fillRect(l,t,26*k,26*k);
   ctx.lineWidth=1.8;ctx.strokeStyle='#4889aa';ctx.strokeRect(l,t,26*k,26*k);
   ctx.fillStyle='#223d55';ctx.fillRect(l+3,t+3,11*k,15*k);ctx.fillRect(l+13*k,t+3,12*k,7*k);
   ctx.fillStyle='#19344f';ctx.fillRect(l+3,t+17*k,11*k,8*k);ctx.fillRect(l+13*k,t+9*k,12*k,16*k);
   line(l,t,l+11*k,t,'#66afcc',2);line(l+26*k,t+8*k,l+26*k,t+16*k,'#5488ba',3);
 }
 line(X(-108),Y(-40),X(108),Y(-40),'#e76ba3',3);
 if(!full)for(const s of stops){
   if(Math.hypot(s.x-player.x,s.z-player.z)<5)continue;
   ctx.save();ctx.translate(X(s.x),Y(s.z));ctx.rotate(.785);ctx.fillStyle='#ff599b';
   ctx.shadowColor='#ff3185';ctx.shadowBlur=11;ctx.fillRect(-6,-6,12,12);ctx.restore();
 }
 ctx.save();ctx.translate(X(player.x),Y(player.z));ctx.rotate(player.yaw);
 const f=full?62:94;
 let fade=ctx.createRadialGradient(0,0,1,0,0,f);
 fade.addColorStop(0,'#48edff82');fade.addColorStop(1,'#39f9ff00');ctx.fillStyle=fade;
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,f,-2.25,-.89);ctx.closePath();ctx.fill();
 ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(14,14);ctx.lineTo(0,8);ctx.lineTo(-14,14);ctx.closePath();
 ctx.shadowColor='#28e1ff';ctx.shadowBlur=15;ctx.fillStyle='#4dfcff';ctx.strokeStyle='#efffff';ctx.lineWidth=2.2;ctx.fill();ctx.stroke();ctx.restore();
}
function bearing(yaw){
 let c=compass.getContext('2d'),w=compass.width;
 c.clearRect(0,0,w,88);c.textAlign='center';c.textBaseline='middle';
 const step=yaw/tau*72,mid=Math.round(step);
 for(let j=mid-13;j<=mid+13;j++){
   const x=Math.round((j-step)*27+w*.5),major=j%9===0,center=Math.abs(j-step)<1;
   c.fillStyle=center?'#65ffff':major?'#edfbff':'#bbd4e5b8';c.fillRect(x,49,major||center?3:2,major?19:j%3===0?14:8);
   if(major){
     c.font='28px Plex,monospace';
     c.fillText(t(['N','NE','E','SE','S','SW','W','NW'][((j/9)%8+8)%8]),x,23)
   }
 }
}
export function navigation(go){
 const buttons=$('stops'),overview=$('overview');
 stops.forEach((s,i)=>{
   const b=document.createElement('button'),icon=document.createElement('button');
   b.innerHTML='<b>'+(i+1)+'</b><span><span></span><small lang="ja">'+s.jp+'</small></span>';
   icon.textContent=i+1;
   const localize=()=>{
     b.querySelector('span span').textContent=t(s.name);
     icon.setAttribute('aria-label',t('Travel to ')+t(s.name));
   };
   localize();whenLanguageChanges(localize);
   icon.style.left=(50+s.x/224*100)+'%';icon.style.top=(50+s.z/224*100)+'%';
   icon.onclick=b.onclick=()=>go(i);buttons.appendChild(b);overview.appendChild(icon)
 });
 let prev='',prevTime='';
 return function update(player,seconds,full=false){
   const key=[player.x.toFixed(1),player.z.toFixed(1),player.yaw.toFixed(3)].join(',');
   if(full){
     map(big,player,true);
     overview.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('here',Math.hypot(stops[i].x-player.x,stops[i].z-player.z)<7));
   }
   if(prev!==key||full){
     map(mini,player,false);bearing(player.yaw);
     let nearest=stops.reduce((best,s)=>Math.hypot(player.x-s.x,player.z-s.z)<Math.hypot(player.x-best.x,player.z-best.z)?s:best);
     $('area').textContent=t(nearest.name);prev=key;
   }
   const minutes=(23*60+47+Math.floor(seconds/12))%1440,clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
   if(prevTime!==clock){$('clock').textContent=clock;prevTime=clock}
 }
}

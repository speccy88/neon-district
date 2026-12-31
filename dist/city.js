import {landmarks} from './landmarks.js';
import * as T from 'three';
import {palette,makeTextures,random} from './textures.js';
import {pedestrians} from './pedestrians.js';
import {transit} from './transit.js';

export const streets=[-80,-40,0,40,80];
export const stops=[
 {name:'Neon Avenue',jp:'ネオン通り',x:0,z:20,yaw:0,pitch:.18},
 {name:'Central Station',jp:'中央駅',x:-3,z:-28,yaw:.94,pitch:.32},
 {name:'Night Market',jp:'夜市',x:-40,z:-3,yaw:-.08,pitch:.173},
 {name:'Arcade Row',jp:'ゲーム街',x:41,z:20,yaw:-.102,pitch:.175},
 {name:'South Junction',jp:'南交差点',x:-18,z:42,yaw:1.57,pitch:.2}
];
const pi=Math.PI,half=pi/2,sin=Math.sin,cos=Math.cos;
const col=new T.Color(),cube=new T.BoxGeometry();
// A little hard-edged shading on the trim and canopies, baked into the shared cube.
let shade=[];
for(let i=0;i<24;i++){
 const f=[.67,.46,1.25,.28,1,.54][~~(i/4)];shade.push(f,f,f);
}
cube.setAttribute('color',new T.Float32BufferAttribute(shade,3));
const basic=new T.MeshBasicMaterial({vertexColors:true});
const temp=new T.Object3D();
class Batch{
 constructor(){this.cards={};this.boxes=[]}
 box(x,y,z,w,h,d,color,ang=0,m=1,roll=0){
   this.boxes.push([x,y,z,w,h,d,color,ang,m,roll]);
 }
 card(key,x,y,z,w,h,angle,id=0,gain=1,flip=false){
   const {pos,uv,colors,idx}=this.cards[key]??={pos:[],uv:[],colors:[],idx:[]};
   let sx=0,sy=0,sw=1,sh=1;
   if(key==='signs'){
     if(id<32){sw=1/16;sh=.25;sx=id%16*sw;sy=~~(id/16)*sh}
     else if(id<48){sw=.25;sh=.0625;sx=id%4*sw;sy=.5+~~((id-32)/4)*sh}
     else {sw=sh=.125;sx=id%8*sw;sy=.75+~~((id-48)/8)*sh}
   }else if(key==='shops'){sw=.5;sh=.25;sx=id%2*sw;sy=~~(id/2)*sh}
   else if(key==='banners'){sh=.25;sy=id*.25}
   else if(key==='towers'){sw=.25;sh=.5;sx=id%4*sw;sy=~~(id/4)*sh}
   const u=sx+.001,v=1-sy-.001,U=sx+sw-.001,V=1-sy-sh+.001;
   const dx=cos(angle)*w*.5,dz=-sin(angle)*w*.5,b=y-h*.5,t=y+h*.5,n=pos.length/3;
   pos.push(x-dx,b,z-dz,x+dx,b,z+dz,x+dx,t,z+dz,x-dx,t,z-dz);
   uv.push(u,V,U,V,U,v,u,v);
   idx.push(n,n+1,n+2,n+2,n+3,n);
   for(let i=0;i<4;i++){let f=gain*(key==='towers'&&i<2?.52:1);colors.push(f,f,f)}
   if(flip)this.card(key,x-.04*sin(angle),y,z-.04*cos(angle),w,h,angle+pi,id,gain);
 }
 build(scene,mats){
   let g=new T.Group();
   if(this.boxes.length){
     let m=new T.InstancedMesh(cube,basic,this.boxes.length);
     this.boxes.forEach(([x,y,z,w,h,d,c,a,f,b],i)=>{
       temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(0,a,b,'YXZ');temp.updateMatrix();
       m.setMatrixAt(i,temp.matrix);m.setColorAt(i,col.set(c).multiplyScalar(f))
     });
     m.computeBoundingSphere();g.add(m);
   }
   for(let key in this.cards){
     const {pos,uv,colors,idx}=this.cards[key],geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
     g.add(new T.Mesh(geo,mats[key]))
   }
   g.children.forEach(m=>m.userData.fixed=true);scene.add(g);return g;
 }
}
export function createCity(scene,portrait,softwareMode=false){
 const r=random(91804),pick=a=>a[Math.floor(r()*a.length)],n=k=>Math.floor(r()*k);
 const mats={},maps={...makeTextures(),portrait};
 for(let k in maps)mats[k]=new T.MeshBasicMaterial({map:maps[k],vertexColors:true});
 const colliders=[],routes=[],near=[],far=new Batch(),core=new Batch();
 const metal=0x17233c,shadow=0x080d1c,edge=0x364466;
 const addBlock=(x,z,w,d)=>colliders.push([x-w/2,z-d/2,x+w/2,z+d/2]);
 function tower(B,x,z,w,d,base,h,k,hero=false){
   let lit=palette[[6,1,3,0,6,5,2,4][k]];
   B.box(x,base+h/2,z,w-.07,h,d-.07,0x0d1123);
   for(let a=0;a<4;a++){
     let A=a*half,W=a%2?d:w,D=a%2?w:d,xx=x+sin(A)*D*.5,zz=z+cos(A)*D*.5;
     let count=Math.ceil(h/(hero?23:35));
     for(let s=0;s<count;s++)B.card('towers',xx,base+h*(s+.5)/count,zz,W,h/count,A,k,(hero?1.4:.58)+r()*.89);
     if(hero||r()<.33){
       const u=W*(hero?.43:.3);
       B.box(xx+u*cos(A),base+h*.5,zz-u*sin(A),hero?.27:.115,h*.96,.12,lit,A,hero?3.4:1.5);
     }
   }
   B.box(x,base+h,z,w+.3,.48,d+.3,metal);
   if(r()<.74||hero)B.box(x,base+h-.4,z,w+.23,hero?.39:.11,d+.23,lit,0,hero?4:1.65);
   if(h>13){
     B.box(x,base+h+1,z,w*.52,2,d*.64,metal);
     let height=hero?10:1+r()*5;
     for(let j=0;j<(hero?3:1);j++){
       let cx=hero?x+(j-1)*w*.31:x;
       B.box(cx,base+h+height*.5,z,.13,height,.13,metal);
       B.box(cx,base+h+height,z,.21,.44,.21,0xff2955,0,4.2);
     }
   }
 }
 // Layered skyline behind the outer blocks.
 for(let a=0;a<4;a++)for(let i=-8;i<=8;i++){
   let A=a*half,dist=119+r()*16;
   tower(far,cos(A)*i*15+sin(A)*dist,cos(A)*dist-sin(A)*i*15,11+r()*10,14,0,26+r()*90,n(8))
 }
 // Central terminal behind the north rail, with a stepped broadcast tower.
 for(const [w,d,y,h,k] of [[17,15,0,27,4],[12,11,27,14,1],[7,7,41,8,0],[3.8,4.5,49,5,3]])tower(core,-.8,-99,w,d,y,h,k,true);
 for(let i=0;i<7;i++)core.box(-.8,30+i*.68,-93.45,10,.19,.19,'#56baff',0,2.8);
 // Beacon antenna and rings above the transit terminus.
 for(let j=0;j<6;j++){
    const y=38+j*2.23;
    core.box(-.8,y,-99,6.1,.12,6.4,0xff3272,0,5);
 }
 core.box(-.8,52,-95.1,.26,32,.24,0xff367c,0,5.2);
 core.box(-.8,64,-95.1,.095,16,.15,0xff8baa,0,8);
 for(let side of [-1,1]) {
    for(let i=0;i<6;i++) {
      core.box(-.8+side*(4.5-i*.36),31+i*3.5,-92.94,.14,3.45,.12,0x43ddff,0,2.46);
    }
 }
 for(let bx of [-100,-60,-20,20,60,100])for(let bz of [-100,-60,-20,20,60,100]){
   let B=new Batch(),D=new Batch(),start=bx===-20&&bz===20,right=bx===20&&bz===20;
   let outer=Math.abs(bx)===100||Math.abs(bz)===100;
   const type=bx<0&&bz<0?0:bx>20?2:bz>20?1:3;
   addBlock(bx,bz,24.12,24.12);
   B.box(bx,2.2,bz,24,4.4,24,shadow);
   let h=start?12:right?16:6+r()*14;
   tower(B,start?bx-2.35:bx,start?bz+4.1:bz,24,24,4.32,h,pick([0,1,2,4,7]));
   // Upper slabs step back from the street, leaving a visible canyon of sky.
   for(let a=-1;a<=1;a+=2)for(let b=-1;b<=1;b+=2){
     let ht=9+(r()**1.7)*53;
     if((start||right)&&b===-1)ht=10;
     let sx=bx+a*5.2,sz=bz+b*5.2;
     tower(B,sx,sz,7.2+r()*3,7.7+r()*3,h+4.3,ht,n(8));
   }
   for(let side=0;side<4;side++){
     let A=side*half,S=sin(A),C=cos(A);
     let X=(u,v=0)=>bx+C*u+S*(12+v),Z=(u,v=0)=>bz-S*u+C*(12+v);
     const box=(u,y,v,w,h,d,color,m=1,a=0)=>D.box(X(u,v),y,Z(u,v),w,h,d,color,A+a,m);
     const sign=(u,y,v,w,h,id,gain=2,angle=0,flip=false)=>D.card('signs',X(u,v),y,Z(u,v),w,h,A+angle,id,gain,flip);
     let leftView=start&&side===1,rightView=right&&side===3;
     const market=type===0;
     // Street shops and details that can be seen only on foot.
     for(let j=-1;j<=1;j++){
       let t=leftView?[4,1,0][j+1]:rightView?[2,3,6][j+1]:r()<.36?type:n(8);
       const u=j*8, color=palette[[2,1,4,6,3,5,0,1][t]];
       B.card('shops',X(u,.04),1.99,Z(u,.04),7.94,3.98,A,t,1.33);
       B.box(X(u,.36),4.12,Z(u,.36),7.96,.3,1.4,metal,A);
       B.box(X(u,1.065),4.14,Z(u,1.065),7.8,.068,.064,color,A,2.45);
       box(u-3.82,1.98,.15,.31,3.96,.34,metal);box(u-3.82,1.88,.34,.105,3.56,.06,color,1.05);
       box(u, .094,.21,7.8,.18,.4,edge);
       box(u, .17,.407,7.33,.023,.014,color,.67);
       if(t===0||t===6||t===4){
         box(u,2.99,.63,6.95,.136,1.34,0x461837);box(u,2.88,1.31,6.95,.2,.1,color,.65);
         for(let l=-2;l<=2;l++){
           let dx=u+l*1.4;
           box(dx,2.64,1.12,.335,.49,.31,t===4?'#ff388b':'#ff5926',2.9);
           box(dx,2.92,1.12,.213,.08,.22,shadow);box(dx,2.365,1.12,.225,.083,.22,shadow);
           box(dx,2.618,1.282,.09,.236,.027,0x5c151f);
         }
       }
       if(r()<.62||market){
         const q=u+2.99;
         box(q,1.02,.572,1,2.04,.87,metal);
         box(q,1.08,1.016,.94,1.83,.05,color,.36);
         sign(q,1.42,1.055,.83,.96,t+56,1.69);
         box(q,.55,1.046,.71,.24,.08,shadow);box(q+.25,.868,1.046,.19,.095,.09,'#afffff',2);
         addBlock(X(q,.57),Z(q,.57),C?1:.87,C?.87:1);
       }
       if((j!==0||r()<.52)&&!(leftView&&j===1)){
         box(u,5.2,.36,5.29,1.54,.42,shadow);
         sign(u,5.2,.584,5.1,1.28,32+t+(r()<.45?0:8),1.5);
       }
       // Exposed mechanical units: main case, louvers, vertical risers.
       if(j!==0&&!start){
         box(u+2.93,6.8,.27,1.57,1.04,.54,edge);
         for(let l=0;l<7;l++)box(u+2.93,6.43+l*.115,.56,1.27,.05,.026,shadow);
         box(u+3.86,7.91,.24,.155,7.5,.17,edge);
       }
       if(r()<.77||leftView||rightView){
         const u0=u+(j<1?2.3:-.7),dy=4+r()*3.1;
         let bottom=4.55+r()*2,tag=n(24);
         if(leftView&&j===1){bottom=3.2;tag=1}
         if(rightView&&j===-1){bottom=3.29;tag=0}
         const hei=rightView&&j===-1?5.78:leftView&&j===1?4.31:dy,wd=hei*.245;
         let face=side===1?-half:half;
         if(side%2===0)face=half;
         const ud=rightView&&j===-1?-8.42:leftView&&j===1?6.3:u0;
         for(let v of [bottom+.48,bottom+hei-.53])box(ud,v,.72,.13,.13,1.81,edge);
         box(ud,bottom+hei/2,1.49,.26,hei+.13,wd+.13,metal);
         for(let ss of [-1,1]){
           sign(ud+ss*.145,bottom+hei/2,1.49,wd,hei,tag,1.73,ss*half);
         }
         box(ud,bottom+hei/2,1.56+wd*.5,.145,hei,.044,palette[tag%8],2.1);
       }
     }
     // Large architectural signs on corners and towers.
     if(!outer&&(r()<.54||leftView||rightView)){
       let tag=n(8),u=leftView?4.05:rightView?-4.4:pick([-8,8]);
       if(rightView)tag=4;if(leftView)tag=2;
       box(u,3.55,1.27,.18,1.85,1.91,shadow);
       for(let s of [-1,1])sign(u+s*.107,3.55,1.27,1.81,1.81,48+tag,2,s*half);
     }
     if(!outer&&r()<.6){
       let tag=n(16);if(!start)B.card('signs',X(0,.23),h+2.14,Z(0,.23),11.6,2.85,A,32+tag,1.7)
     }
     // Pole lights, safety rail, curbside service cabinets.
     let sideLight=leftView?'#54faff':rightView?'#ff4088':pick(palette);
     let u0=leftView?2.73:rightView?-3.15:9.2;
     box(u0,2.755,3.43,.12,5.51,.12,edge);
     box(u0,.49,3.43,.24,.98,.23,metal);box(u0,1.02,3.43,.25,.1,.24,sideLight,1.8);
     box(u0,5.42,4.12,.24,.16,1.65,metal);box(u0,5.32,4.42,.19,.07,1.07,sideLight,4.3);
     addBlock(X(u0,3.43),Z(u0,3.43),.21,.21);
     for(let j=-1;j<=1;j++){
       if(j===0&&r()<.56)continue;
       let u=j*7.5;
       for(let b of [-1,0,1]){
         box(u+b*2.44,.41,3.36,.104,.824,.104,metal);
         box(u+b*2.44,.782,3.36,.115,.071,.115,sideLight,1.48);
       }
       box(u,.876,3.36,5,.093,.106,edge);box(u,.426,3.36,5,.056,.078,metal);
       box(u,.916,3.36,4.88,.025,.066,sideLight,.73);
       addBlock(X(u,3.36),Z(u,3.36),Math.abs(C)>.5?5:.11,Math.abs(C)>.5?.11:5);
     }
     if(!outer||r()<.28)routes.push({x:X(-12,2.06),z:Z(-12,2.06),X:X(12,2.06),Z:Z(12,2.06),seed:leftView?.85:rightView?.22:r()});
     if(market||leftView||rightView)routes.push({x:X(-11,2.7),z:Z(-11,2.7),X:X(11,2.7),Z:Z(11,2.7),seed:leftView?.55:rightView?.484:r(),umbrella:true});
   }
   const fac=B.build(scene,mats),detail=D.build(scene,mats);near.push({x:bx,z:bz,fac,detail});
 }
 // Main advertising display hangs across the corner of the first high-rise.
 function screen(x,y,z,w,a){
   const s=sin(a),c=cos(a);
   core.box(x,y,z,w+.37,w+.37,.45,shadow,a);
   core.card('portrait',x+.24*s,y,z+.24*c,w,w,a,0,1.83);
   for(let u of [-1,1]){
     core.box(x+u*c*(w/2+.08)+.24*s,y,z-u*s*(w/2+.08)+.24*c,.07,w+.27,.08,'#fc459a',a,2);
     core.box(x+.25*s,y+u*(w/2+.07),z+.25*c,w+.18,.075,.08,'#ff459d',a,2.1);
   }
 }
 screen(-9.27,11.58,3.91,9.48,.73);
 for(let x of [-12.09,-8.68]){
    core.box(x,5.5,9.35,.38,3.1,.46,metal);
    core.box(x,7.12,6.61,.38,.49,5.8,metal);
    core.box(x,14.66,8.31,.28,.32,9.1,metal);
 }
 screen(51,9.8,31.6,8.8,-.69);
 screen(-51,10.8,-31.8,8.5,pi-.65);
 // Utility cables have a catenary-like sag between buildings.
 function cable(x,z,X,Z,y,sag,thick){
   let u=x,v=z,k=y;
   for(let j=1;j<=13;j++){
     const t=j/13,a=x+(X-x)*t,b=z+(Z-z)*t,c=y-4*sag*t*(1-t);
     let dd=Math.hypot(u-a,v-b);
     core.box((u+a)/2,(k+c)/2,(v+b)/2,Math.hypot(dd,c-k)+.02,thick,thick,0x090d1e,Math.atan2(v-b,a-u),1,Math.atan2(c-k,dd));u=a;v=b;k=c;
   }
 }
 for(let a of streets)for(let b of [-60,-20,20,60]){
   const zz=b===20?b+4:b-7;
   for(let j=0;j<3;j++)cable(a-8,zz+j*.28,a+8,zz+4,10.2+j*.27,1.91+r(),.038);
   if(b!==20)for(let j=0;j<2;j++)cable(zz,a-8,zz+1,a+8,7.9+j*.55,1+r(),.052)
 }
 // Street boundaries at the outer viaducts.
 for(let a of streets)for(let j=0;j<4;j++){
   let A=j*half,x=102*sin(A)+a*cos(A),z=102*cos(A)-a*sin(A);
   core.box(x,1.26,z,16,2.52,.64,metal,A);
   core.box(x,2.47,z,16,.072,.69,0xff2863,A,1.8);
   for(let i=-7;i<=7;i+=2)core.box(x+cos(A)*i,.89,z-sin(A)*i,.87,.26,.698,0xff9535,A,1.35)
 }
 // Pedestrians crossing at the main junctions.
 for(const a of streets)for(const b of [-40,0,40]){
   routes.push({x:a-5.8,z:b+5.8,X:a+5.8,Z:b+5.8,seed:a===0&&b===0?.247:r(),umbrella:true});
   routes.push({x:a-5.8,z:b-5.7,X:a+5.8,Z:b-5.7,seed:r()});
 }
 const local=new Batch();
 landmarks(local,maps,addBlock,cable);
 mats.banners=new T.MeshBasicMaterial({map:maps.banners,vertexColors:true});
 local.build(scene,mats);
 addBlock(0,-98.75,17.5,15.5);
 far.build(scene,mats);core.build(scene,mats);
 const people=pedestrians(scene,routes,softwareMode),cars=transit(scene);
 return {colliders,update(time,camera){
   let p=camera.position;
   for(let b of near){let d=Math.hypot(p.x-b.x,p.z-b.z);b.detail.visible=d<55;b.fac.visible=d<144}
   people(time,camera);cars(time,camera)
 }};
}

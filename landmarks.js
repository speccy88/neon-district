import {tex,canvas} from './textures.js';

// Site-specific signage and street furniture in the pedestrian districts.
function lettering(){
 const g=canvas(2048,1024);
 const groups=[
   ['夜市','NIGHT MARKET','#ff452a','#ffc87b'],
   ['中央駅','CENTRAL STATION','#1996ff','#7efaff'],
   ['ゲーム','ARCADE','#ff2385','#fb76dd'],
   ['南交差点','SOUTH JUNCTION','#7e4aff','#7fefff']
 ];
 for(let j=0;j<4;j++){
   const [jp,en,p,q]=groups[j];
   g.save();g.translate(0,j*256);
   g.fillStyle='#070922';g.fillRect(0,0,2048,256);
   g.fillStyle=p+'2f';g.fillRect(10,10,2028,236);g.strokeStyle=p;g.lineWidth=7;
   g.shadowBlur=25;g.shadowColor=p;g.strokeRect(12,12,2024,232);
   g.textAlign='center';g.textBaseline='middle';
   g.fillStyle='#fff6ff';g.shadowBlur=21;g.font='188px Nihon';g.fillText(jp,415,108,580);
   g.fillStyle=q;g.fillRect(772,48,5,162);g.font='132px Orbitron';g.fillText(en,1368,129,1024);
   for(let side of [46,1948])for(let i=0;i<5;i++)g.fillRect(side,46+i*36,48,17);
   g.restore()
 }
 return tex(g)
}
export function landmarks(B,maps,addBlock,cable){
 maps.banners=lettering();
 const dark='#11142b',rim='#32456a',magenta='#ff2177',blue='#2ce7ff',orange='#ff7135';
 function banner(id,x,y,z,w,angle=0){
   B.box(x,y,z,w+.23,w*.125+.21,.35,dark,angle);
   for(const s of [1,-1])B.card('banners',x+Math.sin(angle)*.19*s,y,z+Math.cos(angle)*.19*s,w,w*.125,angle+(s<0?Math.PI:0),id,2.22);
 }
 function post(x,z,h,c){
    B.box(x,h*.5,z,.32,h,.32,rim);
    B.box(x,1,z,.51,2,.51,dark);B.box(x,1.85,z,.54,.117,.54,c,0,2.1);
    B.box(x,h*.5+1,z,.11,h-2,.36,c,0,1.68);addBlock(x,z,.51,.51)
 }
 // Lantern market. Draped lights clear the hover lanes.
 for(let i=0;i<5;i++){
   let z=-10-4.75*i,hi=8.6+i%2*.68;
   cable(-48,z,-32,z,hi,1.84,.052);
   for(let j=-5;j<=5;j++){
     let x=j*1.36,y=hi-1.84*(1-(x/8)**2)-.56,c=(i+j)%3===0?'#ff9752':'#ff3125';
     B.box(-40+x,y+.45,z,.065,.32,.06,dark);
     B.box(-40+x,y,z,.49,.54,.49,c,0,2.1);
     B.box(-40+x,y,z,.39,.698,.39,c,0,1.8);
     for(let side of [-1,1]){
       B.box(-40+x,y+.371*side,z,.28,.072,.28,dark);
       B.box(-40+x,y+.173*side,z,.5,.025,.5,c,0,.57)
     }
     B.box(-40+x,y-.48,z,.041,.19,.041,'#f13b29');
   }
 }
 banner(0,-40,6.02,-12.5,8.5);
 for(const side of [-1,1]){
   post(-40+side*4.09,-12.5,6.6,orange);
   for(let j=0;j<3;j++){
     const x=-40+side*3.56,z=-15.14-j*6.38,color=[magenta,orange,blue][(j+(side===1?1:0))%3];
     B.box(x,.45,z,1.21,.9,3.9,dark);
     B.box(x,.94,z,1.47,.135,4.09,rim);
     B.box(x,2.55,z,1.84,.14,4.21,color,0,.49);
     B.box(x-side*.93,2.41,z,.085,.2,4.21,color,0,1.45);
     B.box(x,2.42,z,.087,.1,3.91,'#fff2bd',0,1.8);
     addBlock(x,z,1.45,4.1);
     for(let dir of [-1,1])B.box(x+side*.41,1.74,z+dir*1.81,.085,1.47,.086,rim);
     for(let n=0;n<8;n++){
        B.box(x-side*.125,1.09,z-1.52+n*.42,.44,.17,.325,'#e3ac72');
        B.box(x-side*.125,1.214,z-1.52+n*.42,.3,.109,.277,n%2?'#87bf66':'#fb5837')
     }
     B.card('signs',x-side*.51,1.75,z+1.49,.73,.96,-side*Math.PI/2,56+(j*3)%8,1.17,true)
   }
 }
 // A sheltered track and platform spanning Central Station.
 for(const side of [-1,1]){
   const z=-40+side*2.52;
   B.box(15,9.77,z,31,.53,2.72,dark);B.box(15,10.07,z,31,.1,2.77,blue,0,1.7);
   B.box(15,13.7,z,31,.23,3.22,rim);B.box(15,13.48,z,31,.14,3.14,blue,0,2.55);
   for(let k=0;k<10;k++){
      const x=1.5+3*k;
      B.box(x,11.79,z+side*.77,.19,3.65,.19,rim);
      B.box(x,11.79,z+side*.884,.083,3.65,.09,blue,0,1.35);
   }
 }
 for(let x of [7.8,17.9,27.95]){
   for(let z of [-36.28,-43.72])post(x,z,9.82,blue);
   B.box(x,9.51,-40,.87,.54,8.01,rim);
 }
 B.box(15,13.79,-40,31,.29,8.31,dark);
 banner(1,13,9.43,-35.95,13.42);
 B.card('signs',7.59,6.79,-36.13,2.54,2.54,-1.28,49,2.09,true);
 // East arcade, with a series of lit entrance arches and hanging pixel signs.
 for(let i=0;i<4;i++){
   const z=10-i*5,c=i%2?blue:magenta;
   for(let s of [-1,1]){
     let x=40+s*4.13;
     post(x,z,7.97,c);
     B.box(x-s*.675,7.4,z,2.03,.184,.27,c,0,1.9,-s*.78);
     if(i===0||i===3)B.card('signs',x,5.51,z+.24,1.82,1.82,0,52,1.82,true);
   }
   B.box(40,8.15,z,8.6,.19,.31,dark);
   B.box(40,8.051,z,8.6,.131,.32,c,0,2.98);
 }
 banner(2,40,6.05,9.93,7.45);
 // South interchange with a scaffold supporting three illuminated orbital rings.
 for(let k=0;k<3;k++){
   const r=5.4-k*.64,tilt=[-.29,.45,.08][k],color=[blue,magenta,'#ba55ff'][k];
   for(let i=0;i<56;i++){
     const a=i*Math.PI/28,b=(i+1)*Math.PI/28;
     let X=t=>7+Math.cos(t)*r*Math.cos(tilt),Y=t=>12+Math.cos(t)*r*Math.sin(tilt),Z=t=>40+r*Math.sin(t);
     let dx=X(b)-X(a),dy=Y(b)-Y(a),dz=Z(b)-Z(a);
     B.box((X(a)+X(b))*.5,(Y(a)+Y(b))*.5,(Z(a)+Z(b))*.5,Math.hypot(dx,dy,dz)+.023,.124,.124,color,Math.atan2(-dz,dx),2.42,Math.asin(dy/Math.hypot(dx,dy,dz)))
   }
 }
 for(let v of [-1,1]){
   B.box(7,12.1,40+4.85*v,.33,4.91,.37,rim);
   B.box(7,14.2,40+7*v,.3,.31,4.9,rim)
 }
 banner(3,7,8.3,40,12.72,-Math.PI/2)
}

// A small perspective-correct software rasterizer for devices without a GPU context.
// The simulation, geometry, fonts, street textures and navigation are shared with the GPU path.
import * as T from 'three';
import {street,canvas,random} from './textures.js';
const {min,max,floor,abs,sin,cos,sqrt}=Math;
const lut=Float32Array.from({length:256},(_,i)=>(i/255)**2.18);
const gamma=Uint8ClampedArray.from({length:4096},(_,i)=>255*Math.pow(i/640/(.94+i/640*.59),.463));
const fog=Float32Array.from({length:1024},(_,i)=>1-Math.exp(-((i*.00275)**2)));
const scratch=new T.Matrix4(),mat=new T.Matrix4(),inst=new T.Matrix4();
const ramp=' .:-=+<>i|xn*$#@';
const textures=new WeakMap();
function pix(t){
 if(textures.has(t))return textures.get(t);
 const w=t.image.width,h=t.image.height,c=canvas(w,h);
 c.drawImage(t.image,0,0);const result={w,h,data:c.getImageData(0,0,w,h).data};
 textures.set(t,result);return result;
}
function glyphTable(cw,ch){
 const c=canvas(cw*16,ch);
 c.textAlign='center';c.textBaseline='middle';c.font='bold '+ch+'px monospace';c.fillStyle='white';
 for(let i=0;i<16;i++)c.fillText(ramp[i],(i+.5)*cw,ch*.51,cw);
 const data=c.getImageData(0,0,cw*16,ch).data;
 return Uint8Array.from({length:cw*ch*16},(_,i)=>data[i*4+3]);
}
export function software(canvasEl,scene,camera){
 const ctx=canvasEl.getContext('2d',{alpha:false}),asphalt=pix(street());
 let W,H,sw,sh,N,R,G,B,Z,baseR,baseG,baseB,baseZ,glow,blur,output,cw,ch,chars,effect,amount;
 const cache=new Set();let cached='';
 const rand=random(1222),noise=Float32Array.from({length:65536},()=>rand()-.5);
 let f,cp,sp,sy,cy,ox,oy,oz;
 function resize(w,h,dpr,scale,mode,strength){
   const px=min(dpr,1.45,Math.sqrt((scale<.6?480000:scale<.85?1010000:2260000)/(w*h)));
   sw=canvasEl.width=Math.round(w*px);sh=canvasEl.height=Math.round(h*px);
   const q=min(px,Math.sqrt((mode==='clean'?415000:255000)/(w*h)))*(.4+.6*scale);
   W=Math.ceil(w*q);H=Math.ceil(h*q);N=W*H;
   [R,G,B,Z,baseR,baseG,baseB,baseZ]=Array.from({length:8},()=>new Float32Array(N));
   glow=new Float32Array(N*3);blur=new Float32Array(N*3);output=ctx.createImageData(sw,sh);
   cw=Math.max(4,Math.round((mode==='ascii'?7:5)*px));ch=Math.round(cw*1.56);
   chars=glyphTable(cw,ch);effect=mode==='ascii'?.987:mode==='hybrid'?.475:0;
   amount=strength;cached='';
 }
 let vertices=new Float32Array(120000),map=null,red,green,blue,two;
 function tri(a,b,c){
   const x0=vertices[a],y0=vertices[a+1],x1=vertices[b],y1=vertices[b+1],x2=vertices[c],y2=vertices[c+1];
   const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,area=dx*ey-ex*dy;
   if((!two&&area>=0)||abs(area)<.03)return;
   let xL=max(0,Math.ceil(min(x0,x1,x2))),xR=min(W-1,floor(max(x0,x1,x2)));
   if(xL>xR)return;
   let yL=max(0,Math.ceil(min(y0,y1,y2))),yR=min(H-1,floor(max(y0,y1,y2)));
   if(yL>yR)return;
   const di=1/area,da=ey*di,db=-dy*di,dd=vertices[a+2],dz1=vertices[b+2]-dd,dz2=vertices[c+2]-dd;
   const u=vertices[a+3],du=vertices[b+3]-u,eu=vertices[c+3]-u,v=vertices[a+4],dv=vertices[b+4]-v,ev=vertices[c+4]-v;
   for(let y=yL;y<=yR;y++){
     let l=((xL-x0)*ey-(y-y0)*ex)*di,m=(dx*(y-y0)-dy*(xL-x0))*di,i=y*W+xL;
     for(let x=xL;x<=xR;x++,i++,l+=da,m+=db){
       if(l<-.00001||m<-.00001||l+m>1.00001)continue;
       let z=dd+l*dz1+m*dz2;
       if(z<=Z[i])continue;
       Z[i]=z;
       let d=1/z,rr=red,gg=green,bb=blue;
       if(map){
         const p=(floor((u+l*du+m*eu)*d)+floor((v+l*dv+m*ev)*d)*map.w)*4;
         rr*=lut[map.data[p]];gg*=lut[map.data[p+1]];bb*=lut[map.data[p+2]];
       }
       let k=fog[min(1023,~~(d*4))],t=1-k;
       R[i]=t*rr+.019*k;G[i]=t*gg+.063*k;B[i]=t*bb+.177*k;
     }
   }
 }
 function projected(j,x,y,z,u,v){
    const iz=1/z;
    vertices[j]=W*.5+x*f*iz;vertices[j+1]=H*.5-y*f*iz;vertices[j+2]=iz;
    vertices[j+3]=u*iz;vertices[j+4]=v*iz;
 }
 const temp=new Int32Array(4);
 function clip(a,b,c,end){
   let count=0,prev=c;
   for(let s=0;s<3;s++){
     let i=s===0?a:s===1?b:c,za=vertices[prev+7],zb=vertices[i+7];
     if((za<.065)!==(zb<.065)){
       const t=(.065-za)/(zb-za),j=end;
       let x=vertices[prev+5]*(1-t)+vertices[i+5]*t,y=vertices[prev+6]*(1-t)+vertices[i+6]*t;
       projected(j,x,y,.065,vertices[prev+8]*(1-t)+vertices[i+8]*t,vertices[prev+9]*(1-t)+vertices[i+9]*t);
       end+=10;temp[count++]=j
     }
     if(zb>=.065)temp[count++]=i;
     prev=i;
   }
   if(count>=3)tri(temp[0],temp[1],temp[2]);
   if(count===4)tri(temp[0],temp[2],temp[3]);
 }
 function raster(mesh){
   if(!mesh.isMesh||mesh.material.transparent)return;
   const g=mesh.geometry,attrs=g.attributes,idx=g.index.array;
   let p=attrs.position.array,col=attrs.color?.array,uv=attrs.uv?.array;
   const many=mesh.isInstancedMesh,ic=mesh.instanceColor?.array;
   const top=attrs.position.count*10;
   if(vertices.length<top+40)vertices=new Float32Array(top+40);
   map=mesh.material.map?pix(mesh.material.map):null;two=mesh.material.side===T.DoubleSide;
   if(!g.boundingSphere)g.computeBoundingSphere();
   const rad=g.boundingSphere.radius;
   scratch.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld);
   for(let j=0;j<(many?mesh.count:1);j++){
     if(many){mesh.getMatrixAt(j,inst);mat.multiplyMatrices(scratch,inst)}
     const m=many?mat.elements:scratch.elements;
     if(many){
       const s=inst.elements,d=-m[14],a=rad*sqrt(s[0]**2+s[1]**2+s[2]**2+s[4]**2+s[5]**2+s[6]**2+s[8]**2+s[9]**2+s[10]**2);
       if(d+a<0||abs(m[12])-a>(d+a)*W/(2*f)||abs(m[13])-a>(d+a)*H/(2*f)||a*f<d*.21)continue;
     }
     const rr=ic?ic[j*3]:1,gg=ic?ic[j*3+1]:1,bb=ic?ic[j*3+2]:1;
     for(let i=0,k=0,l=0;i<p.length;i+=3,k+=10,l+=2){
       const x=p[i],y=p[i+1],z=p[i+2];
       const a=m[0]*x+m[4]*y+m[8]*z+m[12],b=m[1]*x+m[5]*y+m[9]*z+m[13],d=-m[2]*x-m[6]*y-m[10]*z-m[14];
       const u=map?uv[l]*map.w:0,v=map?(1-uv[l+1])*map.h:0;
       if(d>=.065)projected(k,a,b,d,u,v);
       vertices[k+5]=a;vertices[k+6]=b;vertices[k+7]=d;vertices[k+8]=u;vertices[k+9]=v;
     }
     for(let i=0;i<idx.length;i+=3){
       let k=idx[i]*3,a=idx[i]*10,b=idx[i+1]*10,c=idx[i+2]*10;
       let za=vertices[a+7],zb=vertices[b+7],zc=vertices[c+7];
       if(za<.065&&zb<.065&&zc<.065)continue;
       red=rr*(col?col[k]:1);green=gg*(col?col[k+1]:1);blue=bb*(col?col[k+2]:1);
       if(za<.065||zb<.065||zc<.065)clip(a,b,c,top);
       else tri(a,b,c);
     }
   }
 }
 function road(rain,time){
   const horizon=H*.5+f*sp/cp;
   for(let y=max(0,Math.ceil(horizon));y<H;y++){
     const k=(y-H*.5)/f,t=oy/(k*cp-sp),d=(cp+sp*k)*t;
     const v=max(0,min(1,1-oy/t));
     if(t>200)continue;
     for(let x=0,i=y*W;x<W;x++,i++){
       if(t*Z[i]>=1)continue;
       const l=(x-W*.5)*t/f,xx=ox+l*cy+d*sy,zz=oz+l*sy-d*cy;
       const u=xx*.025+4.5,w=zz*.025+4.5;
       const p=(floor((u-floor(u))*2048)+floor((w-floor(w))*2048)*2048)*4;
       const n=noise[(floor(xx*37.6)+floor(zz*87.8)*423)&65535],rough=noise[(floor(xx*16.5)+floor(zz*31.1)*489)&65535];
       const pool=min(1,max(0,.42+sin(xx*3.21+zz*.7)*.34+cos(zz*4+xx)*.25+n*.46));
       let scatter=(.94-pool*.53)*min(1,12/d);
       let yy=max(0,min(y-1,~~(2*horizon-y+(n*.101+rough*.059)*H*scatter+H*.001*sin(time*3+xx*2))));
       const q=yy*W+max(0,min(W-1,~~(x+rough*.036*W*scatter))),q2=max(0,q-W*3),q3=max(0,q-W*6);
       const a=(.1+.27*v*v+.27*pool)*(.94+rough*.64)*(rain?1:.36),s=.39+n*.4;
       const air=fog[min(1023,~~(t*4))],dry=1-air;
       R[i]=(lut[asphalt.data[p]]*s+.001+(R[q]*.54+R[q2]*.27+R[q3]*.19)*a)*dry+air*.019;
       G[i]=(lut[asphalt.data[p+1]]*s+.0015+(G[q]*.54+G[q2]*.27+G[q3]*.19)*a)*dry+air*.063;
       B[i]=(lut[asphalt.data[p+2]]*s+.003+(B[q]*.54+B[q2]*.27+B[q3]*.19)*a)*dry+air*.177;
     }
   }
 }
 function smooth(src,dst,radius,vert){
   const s=vert?W*3:3,len=vert?H:W,n=vert?W:H,step=vert?3:W*3,k=1/(2*radius+1);
   for(let y=0;y<n;y++){
     let off=y*step;
     for(let j=0;j<3;j++){
       let p=off+j,u=0;
       for(let i=0;i<radius;i++)u+=src[p+i*s];
       for(let i=0;i<len;i++,p+=s){
         if(i+radius<len)u+=src[p+radius*s];
         if(i>radius)u-=src[p-(radius+1)*s];
         dst[p]=max(0,u*k);
       }
     }
   }
 }
 function print(){
   for(let i=0,p=0;i<N;i++){
     const s=min(1,max(0,(max(R[i],G[i],B[i])-.12)*1.67));
     glow[p++]=R[i]*s;glow[p++]=G[i]*s;glow[p++]=B[i]*s;
   }
   const a=max(1,Math.round(H/120));
   smooth(glow,blur,a,false);smooth(blur,glow,a,true);smooth(glow,blur,a*2,false);smooth(blur,glow,a*2,true);
   const data=output.data,ax=W/sw,ay=H/sh,bloom=amount*.49*(1-effect*.41);
   for(let y=0,p=0;y<sh;y++){
     const row=floor(y*ay)*W,ref=min(H-1,~~((y-y%ch+ch*.5)*ay))*W;
     const offset=y%ch*cw*16,fade=1-.83*(y/sh-.5)**2;
     for(let x=0;x<sw;x+=cw){
       const c=ref+min(W-1,~~((x+cw*.5)*ax)),r=R[c],g=G[c],b=B[c];
       const idx=min(15,~~(sqrt(max(r,g,b)*.61+(r*.23+g*.58+b*.19)*.39)*21.5+.59));
       const s=(fade-.83*(x/sw-.5)**2)*742;
       for(let j=0;j<cw&&x+j<sw;j++){
         const i=row+floor((x+j)*ax),v=(chars[offset+idx*cw+j]*.00478+.023)*effect,aa=1-effect+.66*v,bb=v*1.18;
         data[p++]=2+gamma[min(4095,~~((R[i]*aa+r*bb+glow[i*3]*bloom)*s))];
         data[p++]=2+gamma[min(4095,~~((G[i]*aa+g*bb+glow[i*3+1]*bloom)*s))];
         data[p++]=5+gamma[min(4095,~~((B[i]*aa+b*bb+glow[i*3+2]*bloom)*s))];
         data[p++]=255;
       }
     }
   }
   ctx.putImageData(output,0,0)
 }
 // Static geometry is reused until the viewpoint changes.
 function draw(time,rain){
   camera.updateMatrixWorld();scene.updateMatrixWorld();
   f=H*.5/Math.tan(camera.fov*Math.PI/360);
   cp=cos(camera.rotation.x);sp=sin(camera.rotation.x);sy=-sin(camera.rotation.y);cy=cos(camera.rotation.y);
   ox=camera.position.x;oy=camera.position.y;oz=camera.position.z;
   let hash=[ox,oy,oz,sp,sy,cy,f].join('/');
   if(hash!==cached){
     cached=hash;Z.fill(0);cache.clear();
     for(let y=0,i=0;y<H;y++){
       const t=max(0,min(1,sp+(H*.5-y)/f));
       for(let x=0;x<W;x++,i++){
         R[i]=.022+.078*(1-t);G[i]=.005+.072*(1-t);B[i]=.046+.196*(1-t);
       }
     }
     scene.traverseVisible(o=>{if(o.userData.fixed&&o.isMesh){raster(o);cache.add(o)}});
     baseR.set(R);baseG.set(G);baseB.set(B);baseZ.set(Z);
   }else{R.set(baseR);G.set(baseG);B.set(baseB);Z.set(baseZ)}
   scene.traverseVisible(o=>{if(!o.userData.fixed)raster(o)});
   road(rain,time);print();
   if(rain){
     ctx.lineWidth=Math.max(.6,sw/1700);ctx.strokeStyle='#82c5ff50';
     ctx.beginPath();
     for(let j=0;j<Math.min(560,sw*.38);j++){
       const x=(noise[j]+1.5-time*.057+1e5)%1*sw,y=(noise[j+3000]+.5+time*(.49+noise[j+2000]*.54))%1*sh;
       const size=sh*(.012+noise[j+500]*.02);ctx.moveTo(x,y);ctx.lineTo(x-size*.14,y+size)
     }
     ctx.stroke()
   }

 }
 return {draw,resize,get info(){return [sw,sh,W,H]}}
}

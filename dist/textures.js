import * as T from 'three';
import {shopAtlas} from './shops.js';
export function random(seed) {return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
export function canvas(w,h=w){let c=document.createElement('canvas'); c.width=w;c.height=h;return c.getContext('2d')}
export function tex(c,repeat=false,linear=false){
  let t=new T.CanvasTexture(c.canvas||c);if(!linear)t.colorSpace=T.SRGBColorSpace;
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  t.anisotropy=4;return t;
}
export const palette=['#ff2575','#18f4fb','#ff8345','#ae5eff','#f847bf','#53f6bc','#4395ff','#ff344f']
const shops=['ラーメン','コンビニ','ゲーム','電気','レコード','ランドリー','バー','倉庫']
const roman=['RAMEN','MART','ARCADE','DENKI','RECORDS','LAUNDRY','BAR','DEPOT']
const text=['新宿','電脳街','ホテル','カラオケ','夜市','サウナ','ゲーム','居酒屋','東京','未来','映画館','寿司','ネオン','喫茶','クラブ','中央','電気','焼肉','高速','黒猫','酒場','光','屋台','楽園']
export function signage(){
  const c=canvas(2048),r=random(4422);
  function glow(txt,x,y,font,ink,max,flat=false){
    c.save();c.textAlign='center';c.textBaseline='middle'; c.font=font;
    if(!flat){
      c.shadowColor=ink;c.shadowBlur=19;c.fillStyle=ink;
      c.fillText(txt,x,y,max);c.shadowBlur=7;c.fillText(txt,x,y,max);c.shadowBlur=0;
      c.globalAlpha=0.72;c.fillStyle='#fff7f8';
    }else c.fillStyle=ink;
    c.fillText(txt,x,y,max);c.restore()
  }
  // Vertical blade signs. UV atlas cells are 128 by 512.
  for(let i=0;i<32;i++){
    const col=palette[i%8],word=text[i%text.length],flat=[3,7,12,14,16,19,23,27,30].includes(i);
    c.save();c.translate(i%16*128,Math.floor(i/16)*512);
    c.fillStyle=flat?col:'#0c0b21'; c.fillRect(0,0,128,512);
    c.fillStyle=flat?'#f9feff42':col+'23';c.fillRect(7,10,114,492);
    if(i%3!==1){c.strokeStyle=flat?'#1b132b':col;c.lineWidth=4;c.strokeRect(6,8,116,496);c.lineWidth=1;c.strokeRect(11,13,106,486)}
    const ink=flat?'#160c29':col;
    const n=word.length,dh=382/n;
    for(let j=0;j<n;j++)glow(word[j],64,59+(j+.45)*dh,Math.min(113,dh*1.1)+'px Nihon',ink,101,flat);
    glow(i<8?roman[i]:['TOKYO','CITY','NIGHT','METRO'][i%4],64,463,'bold 22px monospace',ink,100,flat);
    for(let j=0;j<5;j++){c.fillStyle=ink;c.fillRect(20+18*j,29,14,6)}
    c.restore();
  }
  for(let i=0;i<16;i++){
    const col=palette[[2,1,0,6,4,5,7,3][i%8]];
    c.save();c.translate((i%4)*512,1024+Math.floor(i/4)*128)
    c.fillStyle='#080b1c';c.fillRect(0,0,512,128);
    c.fillStyle=col+'27';c.fillRect(5,4,502,120);
    c.fillStyle=col;c.fillRect(8,6,496,3);c.fillRect(8,119,496,3);
    if(i<8)glow(shops[i],256,56,'90px Nihon',col,454);
    else glow(['MIDNIGHT','HOTEL','ARCADE','TEK  04','STEREO','STATION','IZAKAYA','METRO'][i-8],256,66,'86px Orbitron',col,455);
    c.restore();
  }
  // Square symbols for the arcades and corner shops.
  for(let i=0;i<8;i++){
    const col=palette[i];c.save();c.translate(256*(i%8),1536);c.fillStyle='#080c21';c.fillRect(0,0,256,256);
    c.lineWidth=6;c.shadowBlur=16;c.shadowColor=col;c.strokeStyle=col;
    c.beginPath();c.arc(128,128,108,0,Math.PI*2);c.stroke();c.stroke();
    if(i===0||i===2){
      const line=(...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.stroke();c.stroke()};
      line(52,136,204,136,175,183,155,190,101,190,81,180,52,136);
      line(114,132,189,73);line(132,132,202,84);line(76,154,181,154);
      for(let j=0;j<3;j++){let x=75+j*24;line(x,116,x+6,97,x-3,79,x+3,57)}
    }else if(i===4){
      const block=['00100000100','00010001000','00111111100','01101110110','11111111111','10111111101','10100000101','00011011000'];
      c.fillStyle=col;block.forEach((row,y)=>[...row].forEach((b,x)=>{if(+b)c.fillRect(51+x*14,70+y*14,14,14)}));
    }else glow(['夜','駅','麺','猫','遊','薬','電','酒'][i],128,114,'164px Nihon',col,172);
    c.restore();
  }
  for(let i=0;i<8;i++){
    c.save();c.translate(256*i,1792);
    c.fillStyle='#080e22';c.fillRect(0,0,256,256);let col=palette[i];
    c.fillStyle=col;c.fillRect(8,8,240,36);c.fillRect(8,237,240,6);
    glow(roman[i],128,27,'bold 28px monospace','#14172c',208,true);
    glow(shops[i],128,81,'66px Nihon',col,220);
    for(let j=0;j<12;j++){let x=21+j%2*110,y=126+Math.floor(j/2)*17;c.fillStyle=j%3===1?'#f6f8ff':col;c.fillRect(x,y,40+r()*30,4);c.fillRect(x+78,y,18,4)}
    c.restore();
  }
  return tex(c);
}
function highrise(){
 const c=canvas(1024),r=random(872);
 for(let k=0;k<8;k++){
   let x0=k%4*256,y0=~~(k/4)*512,ink=['#3d91cd','#37b5cd','#856bbc','#da567e','#4e63cc','#67bfa7','#e38e58','#8397c1'][k];
   c.fillStyle=['#080f22','#0e2037','#15102c','#1b142a','#0a112b','#0c1729','#191629','#0a1526'][k];
   c.fillRect(x0,y0,256,512);
   for(let j=0;j<24;j++) {
     let on=r()>.25, cols=[8,12,6,9,11,5,10,14][k],w=248/cols,y=y0+5+j*21;
     c.fillStyle='#020618';c.fillRect(x0,y,256,18);
     c.fillStyle='#224366'; c.fillRect(x0,y+18,256,1);
     for(let i=0;i<cols;i++){
       let x=x0+4+w*i;
       c.fillStyle=r()>.95?'#edb47b':ink;
       c.globalAlpha=on&&r()>.52?.3+r()*.7:r()*.18;
       let h=k%2===0?11:14;
       c.fillRect(x,y+1,w-3,h);
       c.globalAlpha*=.6;c.fillRect(x,y+1,w-3,3);
       if(r()>.6){c.fillStyle='#070a1f';c.globalAlpha=.9;c.fillRect(x+w*.37,y+1,2,h)}
       if(r()>.5){c.fillStyle='#040719';c.globalAlpha=.8;c.fillRect(x+1,y+8,w*r()*.6,8)}
       c.globalAlpha=1;
     }
   }
   c.fillStyle='#090b1b';
   for(let i=0;i<5;i++)c.fillRect(x0+i*63,y0,3,512);
   c.fillStyle='#526683'; c.fillRect(x0+1,y0,1,512);
 }
 return tex(c);
}
export function makeTextures(){
 return {signs:signage(), towers:highrise(),shops:tex(shopAtlas())}
}
// RGB stores two scales of surface roughness and the wet pavement mask.
export function asphalt(){
 const c=canvas(512), r=random(87422), pixels=c.createImageData(512,512),d=pixels.data;
 const planes=[8,16,64,128,256,512].map(n=>{
   const a=Float32Array.from({length:n*n},()=>r()-.5);
   return (x,y)=>{let u=x*n/512,v=y*n/512,i=~~u,j=~~v,l=(i+1)%n,k=(j+1)%n;u-=i;v-=j;return (a[i+j*n]*(1-u)+a[l+j*n]*u)*(1-v)+(a[i+k*n]*(1-u)+a[l+k*n]*u)*v}
 });
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++,i+=4){
   let m=planes[0](x,y)+planes[1](x,y)*.51+planes[2](x,y)*.22+planes[4](x,y)*.12;
   d[i]=128+130*planes[3](x,y)+98*planes[5](x,y)+55*planes[1](x,y);
   d[i+1]=128+128*planes[2](x,y)+68*planes[4](x,y)+94*planes[5](x,y);
   d[i+2]=128+m*260; d[i+3]=255;
 }
 c.putImageData(pixels,0,0);return tex(c,true,true)
}
export function street(){
 const c=canvas(2048),r=random(426);
 c.fillStyle='#11172b';c.fillRect(0,0,2048,2048);
 c.translate(1024,1024);c.scale(51.2,51.2);
 for(let a=0;a<4;a++){
   c.rotate(Math.PI/2);
   // curb and tile bands
   c.fillStyle='#242842';c.fillRect(4.43,4.43,15.57,15.57);
   c.fillStyle='#0c1021';
   for(let j=4.5;j<=20;j+=1.1){c.fillRect(j,4.5,.023,16);c.fillRect(4.5,j,16,.023)}
   c.fillStyle='#556184';c.fillRect(4.45,4.46,.15,15.54);c.fillRect(4.45,4.46,15.55,.15);
   c.fillStyle='#020610';c.fillRect(4.22,4.5,.22,15.5);c.fillRect(-4.45,4.5,.22,15.5);
   c.fillStyle='#6a6a86';c.fillRect(-3.95,5.25,.08,14.75);c.fillRect(3.87,5.25,.08,14.75);
   c.fillStyle='#616987';for(let i=0;i<13;i++)c.fillRect(-3.7+i*.58,5,.34,1.96);
   c.fillStyle='#9f6770';c.fillRect(.045,7.6,.08,12.4);c.fillRect(-.125,7.6,.08,12.4);
   c.fillStyle='#737b92';c.fillRect(-3.86,7.5,3.58,.14);
   for(let i=9.6;i<20;i+=3.5){c.fillStyle='#354566';c.fillRect(-3.6,i,.12,1);c.fillRect(3.48,i,.12,1)}
   for(let i=0;i<17;i++){c.fillStyle='#a67b58';c.fillRect(5.18,5+i*.95,.14,.86);c.fillRect(5.4,5+i*.95,.04,.86)}
   c.strokeStyle='#030717';c.lineWidth=.055;c.beginPath();c.arc(2.65,12,.43,0,Math.PI*2);c.stroke();
   for(let j=0;j<8;j++){c.fillStyle='#101224';c.fillRect(4.07,13+j*.061,.27,.034)}
 }
 c.resetTransform();
 for(let i=0;i<64000;i++){c.fillStyle=r()<.6?'#060b1a66':'#48527040';c.fillRect(r()*2048,r()*2048,1+r()*6,r()*3)}
 return tex(c,true);
}

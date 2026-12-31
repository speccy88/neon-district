// The atlas is painted in local 512 × 256 units with 2× sampling for signs.
// Each 7.6 m bay includes its own transom, frame, glazing and threshold.
export function shopAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d', {alpha:false});
  c.scale(2,2);
  c.imageSmoothingEnabled = false;
  let seed = 123215;
  function r(n) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(n*seed/4294967296);
  }
  const black='#030819', frame='#10182e', steel='#253451', white='#edf8fd';
  const cyan='#44ffed', red='#ff3155', lemon='#ffce75', pink='#ff2ba5', blue='#2683ff';
  const pal=[red, '#d9a129', '#32fbe8','#2a69e7', '#af31ab','#e69567','#3770ad','#9bdac8',white];
  function box(x,y,w,h,col){
    c.fillStyle=col;
    c.fillRect(x,y,w,h);
  }
  function grad(x,y,w,h,...stops) {
    const g=c.createLinearGradient(x,y,x,y+h);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    box(x,y,w,h,g);
  }
  function ring(x,y,w,h,col,t=1) {
    box(x,y,w,t,col);box(x,y+h-t,w,t,col);box(x,y,t,h,col);box(x+w-t,y,t,h,col);
  }
  function disk(x,y,d,col) {
    c.beginPath(); c.arc(x,y,d,0,Math.PI*2); c.fillStyle=col; c.fill();
  }
  function poly(col,...pts) {
    c.beginPath();
    for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.fillStyle=col; c.fill();
  }
  function light(x,y,w,h,col,amount=.5){
    c.save(); c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col);g.addColorStop(1,col+'00');
    c.globalCompositeOperation='lighter';c.globalAlpha=amount;
    box(-1,-1,2,2,g); c.restore();
  }
  function text(label,x,y,size,color,width=500,glow=null,font='monospace'){
    c.save();
    c.font=(/[^\x00-\x7f]/.test(label)?size+'px Nihon':'bold '+size+'px '+font);
    c.fillStyle=color;
    c.textAlign='center'; c.textBaseline='middle';
    if(glow){
      c.shadowColor=glow;c.shadowBlur=16;
      c.fillText(label,x,y,width);c.shadowBlur=6;
    }
    c.fillText(label,x,y,width); c.restore();
  }
  function slats(x,y,w,h,col){
    for(let i=0;i<h;i+=4)box(x,y+i,w,1,col);
  }
  function poster(x,y,w,h,i,accent) {
    const alt=pal[(i+4)%9];
    box(x-1,y-1,w+2,h+2,black);
    box(x,y,w,h,accent);
    box(x+2,y+2,w-4,h-4,alt);
    if(i%3===0) {
      disk(x+w/2,y+h*.37,w*.29,black);
      for(let j=0;j<12;j++)box(x+r(w-3),y+2+r(h-5),2,1,accent);
    } else if(i%3===1){
      poly(black,x+1,y+.65*h,x+.32*w,y+.25*h,x+.55*w,y+.55*h,x+.82*w,y+.17*h,x+w-1,y+.65*h);
    } else {
      box(x+2,y+3,.35*w,.54*h,black); box(x+.44*w,y+3,.22*w,.54*h,accent);
    }
    box(x+2,y+h-7,w-4,2,black); box(x+2,y+h-4,w*.45,1,black);
  }
  function post(x,lo=69,hi=236,color='#385071',w=6) {
    box(x,lo,w,hi-lo,black);box(x+1,lo,1,hi-lo,color);box(x+w-2,lo,1,hi-lo,frame);
  }
  function handle(x,y=153) {
    box(x-2,y-2,5,30,black); box(x-1,y,3,25,'#456180'); box(x,y,1,24,'#b7e3ef');
  }
  function glass(x,y,w,h,color){
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    grad(x,y,w,h,'#00051d99','#00203b22','#03062099');
    poly(color+'16',x+.45*w,y,x+.72*w,y,x+.27*w,y+h,x,y+h);
    poly(color+'0d',x+.8*w,y,x+.85*w,y,x+.4*w,y+h,x+.35*w,y+h);
    for(let i=0;i<7;i++) {
      const p=x+r(w); const v=y+r(h);
      box(p,v,1,10+r(28),color+'44');
      box(p,v,1,2,color+'7f');
    }
    box(x,y+20,w,1,color+'55');box(x,y+h-8,w,2,color+'55');
    c.restore();
  }
  function shell(i,color) {
    c.save(); c.translate(i%2*512,Math.floor(i/2)*256);
    c.beginPath(); c.rect(0,0,512,256);c.clip();
    box(0,0,512,256,frame);slats(0,0,512,256,black);
    box(10,8,492,228,black);
    box(8,65,496,4,color+'bb');
    box(12,71,488,2,color+'77');
    for(const x of [1,500]){
      post(x,0,239,steel,11);
      for(const y of [5,22,128,229])box(x+4,y,2,2,steel);
      box(x+3,198,4,13,'#495075');
    }
    grad(0,236,512,20,steel,frame,black);
    box(0,238,512,1,color+'aa');box(0,244,512,3,black);
    for(let x=5;x<512;x+=47)box(x,239,2,14,black);
    box(0,0,512,3,black);box(0,4,512,1,steel);
    box(0,13,512,2,black);
  }
  function end(color) {
    light(256,66,268,28,color,.12);
    box(0,253,512,3,black); c.restore();
  }
  function bottles(x,y,w,color) {
    for(let k=x;k<x+w-6;k+=6+r(5)) {
      const h=7+r(7),a=pal[r(9)];
      box(k,y-h,5,h,'#140e26'); box(k+1,y-h-4,2,5,'#140e26');
      box(k+1,y-h+1,1,h-2,color);box(k,y-h+4,4,3,a);box(k+1,y-h-5,2,1,a);
    }
    box(x-1,y,w+2,3,black);box(x-1,y,w+2,1,color);
  }
  function stool(x,y,col) {
    disk(x,y-2,10,black);box(x-10,y-12,20,12,black);
    box(x-8,y-6,16,5,col);box(x-8,y-4,16,3,'#040924aa');
    box(x-3,y-36,6,31,black); box(x-2,y-35,2,28,'#7e7083');
    box(x+2,y-35,1,28,'#d99789');
    box(x-8,y-13,16,2,steel);box(x-6,y-13,9,1,'#c99599');
    box(x-14,y-39,28,6,black);box(x-13,y-41,26,6,col);box(x-11,y-41,22,1,'#ffbbad');
  }
  function lantern(x,y) {
    box(x-1,70,3,y-90,black);
    box(x-9,y-21,18,42,black);
    box(x-12,y-17,24,34,'#f74a21');
    box(x-14,y-13,28,26,'#ff7330');
    box(x-9,y-17,18,34,'#ffac4a');
    slats(x-13,y-13,26,26,'#8c141c88');
    text('酒',x,y,16,'#350615');
    light(x,y,42,52,'#ff5318',.5);
  }
  // Ramen counter, paper lanterns and noren curtains
  shell(0,red);
  box(16,17,480,47,'#721332'); ring(17,18,478,45,'#ff7466',2);
  for(let x=22;x<490;x+=13) {
    box(x,22,6,1,lemon);box(x,58,6,1,lemon);
  }
  text('夜 市 ラ ー メ ン',255,41,33,'#fff3cd',304,'#ff521e');
  for(const x of [51,461]){
    for(let j=0;j<4;j++)box(x-15+j*3,41+j*3,30-j*6,2,lemon);
    for(let j=-1;j<2;j++)text('~',x+j*7,34,12,lemon,9);
  }
  grad(16,74,480,160,'#39112a','#ff9b52','#994323','#2b1431');
  for(let y=98;y<166;y+=10) {
    box(17,y,479,1,'#71193099');
    for(let x=18+(y%20);x<490;x+=24)box(x,y,1,10,'#71193066');
  }
  for(let j=0;j<14;j++){
    const x=31+j*25, h=33+r(8);
    box(x,92,20,h,'#f6d592');box(x,92,20,2,red);
    text(['麺','酒','餃','子'][j%4],x+10,106,13,black);
    text((300+j*50)+'円',x+10,120,5,'#a12530',18);
  }
  box(162,112,88,48,'#714339'); box(163,113,84,46,'#201834');
  box(166,115,80,2,lemon);
  bottles(32,150,108,lemon);bottles(275,148,97,lemon);
  // Chef seen from behind
  box(176,133,44,38,frame); box(183,130,31,38,'#36203a');
  disk(198,126,12,'#261227');box(190,116,18,13,black);
  box(185,118,26,4,white);box(180,119,7,4,white);box(178,123,5,10,white);
  box(190,136,3,18,'#ca7874');box(205,136,3,18,'#ca7874');
  for(let j=0;j<5;j++) {
    const x=30+j*72;
    box(x,158,22,6,'#431326');box(x+2,159,18,3,lemon);
    box(x+33,149,9,14,black);box(x+34,146,7,4,red);
    box(x+34,154,7,6,'#ffe4af');
  }
  box(16,166,369,69,'#471329');
  for(let x=16;x<384;x+=8) {
    grad(x,170,6,62,'#46122b','#944029','#37132a');
    box(x,179,1,50,'#e4976444');
  }
  box(13,164,375,9,'#bf5930');box(13,164,375,3,'#ffd488');
  box(16,173,370,2,black); box(18,175,366,2,'#ee5610');
  for(let j=0;j<6;j++)stool(47+j*60,232,'#bf1836');
  box(387,74,110,162,black);
  for(let x=392;x<492;x+=13)grad(x,81,9,147,'#f17531','#863028','#2c1830');
  box(387,170,110,6,black); box(387,219,110,6,black); post(439); handle(449);
  for(let j=0;j<5;j++){
    const x=30+69*j,ht=20+r(6);
    box(x,73,66,ht,'#9f1637');box(x,73,5,ht,'#671630');
    box(x,73+ht-3,66,1,'#f28b77');
    text('夜市食堂酒'[j],x+33,84,14,'#ffd8a8');
  }
  lantern(36,103); lantern(362,103);lantern(460,107);
  box(396,136,36,16,black);text('営業中',414,144,10,'#ffce92',33,red);
  post(15);post(379);end('#ff6020');

  // Convenience store with a double sliding door
  shell(1,cyan);
  box(14,16,484,49,'#063848');
  for(const y of [17,58]){box(14,y,484,5,cyan);box(14,y+5,484,1,white);}
  box(19,25,66,30,'#059591');text('24H',52,41,27,white,60,cyan);
  text('MINI MART',238,41,30,white,250,cyan,'sans-serif');
  text('コンビニ',430,42,23,cyan,103);
  grad(13,74,486,161,'#125365','#8bcbc9','#34809a','#09253e');
  for(let j=0;j<5;j++){
    const x=25+j*94;
    box(x,83,79,4,'#c5ffff');light(x+40,86,60,40,'#5adeff',.42);
    box(x+15,94,55,2,'#bafdf7');box(x+22,102,39,1,cyan);
  }
  for(let j=0;j<6;j++) {
    const x=20+j*79;
    box(x,114,78,74,frame);
    for(let row=0;row<4;row++){
      const y=130+17*row;
      for(let k=0;k<10;k++){
        const px=x+k*7+3, h=7+r(6);
        box(px,y-h,6,h,pal[(Math.floor(k/3)+row+j)%9]);box(px+1,y-h,1,h,white+'88');box(px+1,y-6,4,2,white);
      }
      box(x,y,78,3,steel);box(x,y,78,1,'#a0e4df');
    }
  }
  for(const x of [19,364]){
    box(x,160,129,65,'#0e4056');
    bottles(x+3,181,122,'#badfef'); bottles(x+3,203,122,'#badfef');
    box(x,208,129,13,'#268589'); box(x,209,129,2,'#65fff4');
    box(x,224,129,11,frame);
  }
  for(const x of [14,151,253,354,493]){
    if(x<490)glass(x+4,75,x===151||x===253?99:135,158,cyan);
    post(x,70,235,'#91becc');
  }
  box(15,147,480,7,'#0caeaf');box(15,156,480,2,'#d2fff6');
  box(146,74,216,17,steel);box(223,86,63,5,black);box(252,88,4,2,cyan);
  for(const x of [165,310])poster(x,121,25,34,x%3,lemon);
  for(const x of [24,63,402,446])poster(x,96,34,43,x%3,[red,cyan,white][r(3)]);
  text('入口',207,151,8,white);text('入口',305,151,8,white);
  box(118,111,26,17,red);text('弁当',131,120,10,white);
  box(375,158,63,28,black);ring(376,159,61,26,cyan);
  text('OPEN',406,172,16,white,56,cyan);
  light(405,173,60,37,cyan,.22);
  end(cyan);

  // Two-floor game centre
  function catIcon(x,y,s,color) {
    [0b01000000010,0b01100000110,0b01111111110,0b11111111111,0b11001110011,0b11111011111,0b01111111110,0b00111111100].forEach((b,i)=>{
      for(let j=0;j<11;j++)if(b&(1<<j))box(x+(j-5)*s,y+(i-4)*s,s,s,color);
    });
  }
  shell(2,pink);
  grad(15,16,482,49,'#4f1049','#170e32');
  text('ゲームセンター',255,41,34,'#ffd3f6',349,pink);
  for(const x of [54,454]){
    light(x,40,50,36,pink,.44);
    catIcon(x,40,4,'#ff5acf');
  }
  grad(16,75,480,159,'#4e0a48','#1b113c',black);
  for(let j=0;j<7;j++){
    box(32+j*68,78,42,3,j%2?pink:blue);
    box(44+j*68,88,22,2,j%2?pink:blue);
  }
  for(let j=0;j<12;j++)for(let i=0;i<6;i++){
    if((i+j)%2===0)box(16+j*40,198+i*6,40,6,'#441839');
  }
  for(let j=0;j<8;j++){
    const x=28+59*j, color=[cyan,pink,lemon,blue][j%4];
    const y=j===3||j===4?126:109;
    box(x,y,46,105,black);
    box(x+1,y+3,1,101,color);
    box(x+3,y+3,40,10,color);text(['RACE','PULSE','NOVA','VS'][j%4],x+23,y+9,9,black);
    box(x+5,y+16,36,27,'#183473');
    catIcon(x+22,y+29,2,color);light(x+22,y+29,34,28,color,.34);
    box(x-1,y+47,48,8,steel);box(x-1,y+54,48,1,color);
    box(x+6,y+48,9,3,black);disk(x+10,y+46,3,red);
    for(let k=0;k<3;k++)box(x+22+k*5,y+49,3,2,lemon);
    ring(x+7,y+60,32,26,steel);box(x+19,y+63,10,9,frame);box(x+22,y+65,1,3,red);
    if(j!==3&&j!==4)stool(x+22,231,'#651a62');
  }
  for(const x of [14,327])glass(x,72,171,162,pink);
  for(const x of [14,180,324,490]){
    post(x,70,233,pink,8);box(x+2,78,2,149,'#ff58e7');light(x,150,18,120,pink,.3);
  }
  box(186,74,140,27,black);
  text('ARCADE',255,87,21,cyan,123,blue);
  for(let x=20;x<485;x+=8)box(x,67,5,2,x%16===4?white:pink);
  end(pink);

  // Electronics repair shop
  shell(3,blue);
  grad(14,16,484,48,'#064194','#040f37');
  for(let i=0;i<5;i++)box(32,20+i*9,75-i*12,4,cyan);
  text('光電子',191,42,34,'#a8faff',155,blue);
  text('ELECTRONICS',378,37,24,white,205,blue);
  text('部品  /  修理',377,55,11,cyan,139);
  box(14,76,484,157,'#0b1433');
  slats(19,78,473,146,steel);
  for(let j=0;j<6;j++){
    const x=22+j*57;
    for(let row=0;row<3;row++){
      const y=91+41*row;
      const col=[cyan,blue,pink,blue][r(4)];
      box(x,y,55,35,black);grad(x+3,y+3,49,27,'#122753',col);
      for(let k=0;k<9;k++){
        const h=4+r(14);
        box(x+3+k*5,y+30-h,5,h,'#101b48');
        box(x+3+k*5,y+30-h,2,1,col);
      }
      box(x+25,y+33,5,5,black);box(x+14,y+37,27,1,black);box(x-1,y+38,58,3,'#285dc1');
      box(x+5,y+38,13,3,lemon);light(x+28,y+16,34,31,col,.24);
    }
  }
  box(17,214,350,21,'#151c32');slats(19,215,340,20,black);
  for(let j=0;j<5;j++){
    const x=395+j*20;
    bottles(x,136,20,blue);bottles(x,160,20,cyan);
    box(x,165,14,53,black);box(x+2,168,1,45,blue);box(x+6,172,5,2,blue);
  }
  for(const x of [14,127,242,357,486]){
    if(x<486)glass(x+6,75,x===357?127:109,159,blue);
    post(x,71,234,'#3174c7',8);
  }
  box(371,85,105,25,black);text('REPAIR',423,99,21,white,97,blue);
  poster(443,117,32,39,4,cyan);handle(376);
  box(15,75,476,3,cyan);light(250,79,263,16,blue,.9);
  end(blue);

  // Vinyl shop with record sleeves and listening booth
  shell(4,'#ff932b');
  box(16,16,480,48,'#0b1025');
  function vinyl(x,y,size,color) {
    disk(x,y,size,'#030411');
    disk(x,y,size*.86,'#202438');disk(x,y,size*.77,'#070819');
    disk(x,y,size*.55,'#16142a');disk(x,y,size*.38,color);disk(x,y,1.4,black);
  }
  for(let i=0;i<3;i++)vinyl(47+i*26,40,22,[red,lemon,cyan][i]);
  text('VINYL',207,42,38,'#ffca68',143,'#eb5420','sans-serif');
  text('レコード',395,42,31,lemon,187,red);
  grad(14,74,484,161,'#4d2834','#bc723b','#341633');
  for(let j=0;j<13;j++)for(let k=0;k<2;k++){
    const x=25+j*35,y=92+36*k;
    poster(x,y,31,31,r(9),pal[r(9)]);
    if(j%4===2)vinyl(x+16,y+16,13,lemon);
    box(x-2,y+31,35,3,black);
  }
  for(const x of [26,310]){
    box(x,172,176,57,'#411b2c');
    for(let i=0;i<5;i++){
      for(let j=0;j<3;j++)poster(x+i*34+3,153+5*j+r(3),30,29,r(9),pal[r(9)]);
      box(x+34*i,167,4,56,black);
    }
    box(x,188,176,32,'#712d23');box(x,188,176,3,lemon);
    text(x===26?'新 品':'中 古',x+87,204,15,white);
  }
  for(const x of [16,203,300])glass(x,75,x===203?97:187,159,lemon);
  for(const x of [14,200,299,491])post(x);
  handle(283);
  for(let i=0;i<5;i++){
    const x=51+i*101;
    box(x-1,74,3,16,black);poly(black,x-6,87,x+6,87,x+14,98,x-14,98);
    box(x-12,98,24,2,lemon);light(x,101,42,52,'#ffa04e',.65);
  }
  vinyl(251,134,27,red);text('音楽',251,134,11,white,43);end('#df6228');

  // Laundromat
  shell(5,cyan);
  box(15,17,482,48,'#04415d');
  for(let j=0;j<17;j++) {
    const x=(j%2?18:425)+r(62),y=26+r(27),s=3+r(6);
    disk(x,y,s,cyan); disk(x,y,s-1,'#04415d');
  }
  text('コインランドリー',255,41,30,white,333,cyan);
  grad(16,75,480,158,'#134375','#8edee6','#385c89');
  for(let j=0;j<15;j++)box(18+32*j,80,1,150,frame+'44');
  for(let y=93;y<205;y+=18)box(15,y,480,1,frame+'44');
  for(let j=0;j<6;j++){
    const x=24+j*58;
    for(const y of [99,158]){
      box(x,y,57,58,steel);grad(x+1,y,55,56,'#c5ffff','#536989');
      box(x+2,y+2,53,9,frame);
      box(x+5,y+3,10,6,cyan);box(x+40,y+5,4,3,red);
      disk(x+28,y+32,20,'#355478');disk(x+28,y+32,17,'#afe8f4');disk(x+28,y+32,14,'#051936');
      for(let k=0;k<6;k++)disk(x+21+r(14),y+32+r(8),3+r(3),['#3b4aa1','#1967a2','#6db0bf'][r(3)]);
      box(x+21,y+22,11,1,'#dcf5ff');
    }
  }
  box(15,79,478,4,'#c9ffff');light(240,83,262,35,cyan,.48);
  box(382,105,88,35,frame);text('洗濯',426,116,15,white);text('乾燥',426,131,13,cyan);
  box(373,185,104,6,'#db85a3');box(380,191,7,26,frame);box(462,191,7,26,frame);
  for(const x of [16,190,370])glass(x,74,x===370?117:172,159,cyan);
  for(const x of [14,186,365,488])post(x,70,235,'#a1d9e8');
  handle(386);box(16,155,348,3,'#61e9ed');
  end('#1be6ff');

  // Cocktail bar
  shell(6,pink);
  box(14,16,484,49,'#240d32');
  text('BAR   MERCURY',268,41,35,'#ffbce0',323,pink,'sans-serif');
  for(const x of [61,459]){
    poly(cyan,x-19,24,x+19,24,x,46);
    poly('#240d32',x-14,26,x+14,26,x,42);
    box(x-1,45,2,11,cyan);box(x-9,55,18,2,cyan);
    disk(x+5,32,3,red);light(x,35,35,30,cyan,.37);
  }
  grad(17,71,478,163,'#151249','#71206f','#f04c58','#190e31',black);
  for(let i=0;i<3;i++){
    bottles(43,105+24*i,129,cyan);
    bottles(267,105+24*i,83,pink);
  }
  disk(220,124,37,cyan);disk(220,124,35,'#250e38'); text('水星',220,124,25,white,61,pink);
  light(220,124,75,67,pink,.38);
  box(22,167,340,66,black);box(22,165,340,5,pink);box(22,165,340,1,white);
  for(let i=0;i<6;i++) {
    box(31+i*55,176,45,48,'#211230');
    stool(54+i*55,230,'#812455');
  }
  glass(19,74,345,158,pink);
  box(367,73,126,162,black);
  ring(380,81,101,149,'#612073',3);box(388,92,85,89,'#1e1849');
  text('OPEN',430,130,26,white,72,pink);
  for(const x of [17,353,486])post(x,73,235,pink,9);
  handle(394);box(26,75,461,2,'#ff9ae0');end(pink);

  // Freight shutter and narrow service entrance
  shell(7,'#69829c');
  box(15,15,481,50,'#182640');slats(17,17,477,47,black);
  box(28,23,244,34,'#131c30');text('東 京 倉 庫',149,41,25,'#ade9ff');
  box(393,20,90,40,black);text('07',438,41,37,lemon);
  for(let x=277;x<375;x+=7)box(x,23,5,34,steel);
  for(let j=0;j<24;j++){
    const y=77+j*6;
    grad(20,y,349,6,'#385675','#1d304f','#08122c');
    box(20,y,349,1,'#51708a');
    for(let k=0;k<5;k++)box(21+r(325),y+1,2+r(18),1,'#08142c99');
  }
  for(let j=0;j<21;j++) {
    const x=20+j*16;poly('#c99147',x,219,x+8,219,x+15,229,x+7,229);
  }
  for(const x of [16,364,484])post(x,70,234,steel,10);
  box(377,79,106,153,steel);ring(379,81,102,150,frame,3);
  box(388,93,84,43,black);grad(392,97,76,35,'#183655','#4c9ea9');slats(392,97,76,35,black);
  handle(396);box(456,153,16,28,black);box(458,155,11,3,cyan);
  for(let j=0;j<4;j++)box(459,161+j*4,9,2,steel);
  box(393,204,72,19,frame);slats(397,207,63,16,black);
  box(132,134,126,33,black);box(134,136,122,29,lemon);text('搬出専用',195,151,23,black);
  poster(45,143,33,46,2,'#3a82a0');poster(65,169,28,34,3,'#dc3870');
  box(409,143,40,16,'#8c1036');text('駐車禁止',429,152,9,white);
  for(const x of [79,303]){
    box(x-28,74,56,3,'#afffff');light(x,75,79,78,'#02d4ef',.42);
  }
  light(30,196,184,94,pink,.24);light(467,123,107,116,blue,.27);end('#2478c5');

  return canvas;
}

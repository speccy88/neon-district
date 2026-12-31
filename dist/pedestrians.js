import * as THREE from 'three';

// Low-poly clothing and accessories. Vary the fabric hue per instance and bake
// cool overhead light and the two sides of the street into the vertex colours.
const { sin, cos, PI, atan2, hypot, abs, floor, sqrt } = Math;
const tau = 2 * PI;
const paint = (hex, intensity = 1) => new THREE.Color(hex).multiplyScalar(intensity);
const white = paint(0xffffff);
const rim = [0xa099b0,0xc5c8ed,0x76d2ff,0x86fbff,0x9f9aba,0xc67dae,0xff8ad4,0xfecbe3].map(x=>paint(x));

class Model {
  p = []; c = []; indices = [];
  vertex(position, color) {
    this.p.push(...position);
    this.c.push(color.r,color.g,color.b);
  }
  face(points, color, light = 1) {
    const start = this.p.length / 3;
    const c = color.clone().multiplyScalar(light);
    for (let i=0;i<points.length;i++) {
      this.vertex(points[i], c);
      if (i>1) this.indices.push(start,start+i-1,start+i);
    }
  }
  // Sections are [height, width, depth, forward offset, sideways offset].
  shell(rows, color = white, cut = .24) {
    const c = 1 - cut;
    const shape = [[-c,1],[c,1],[1,c],[1,-c],[c,-1],[-c,-1],[-1,-c],[-1,c]];
    let prev;
    for (let k=0;k<rows.length;k++) {
      const [y,w,d,z=0,x=0] = rows[k];
      const next = shape.map(([u,v])=>[x+u*w*.5,y,z+v*d*.5]);
      if (k===0) this.face(next,color,.16);
      else {
        const edge = (rows[k-1][1] > w ? 1.4 : .84);
        for (let i=0;i<8;i++) {
          const j=(i+1)%8;
          this.face([prev[i],prev[j],next[j],next[i]],color.clone().multiply(rim[i]),edge);
        }
      }
      prev = next;
    }
    this.face(prev,color.clone().multiply(paint(0xa3c6ff)),1.17);
  }
  block(x,y,z,w,h,d,c=white) {
    const a=x-w/2, b=x+w/2, l=y-h/2, u=y+h/2, m=z-d/2, n=z+d/2;
    const low=[[a,l,n],[b,l,n],[b,l,m],[a,l,m]];
    const high=low.map(([x,,z])=>[x,u,z]);
    this.face(low,c,.19); this.face(high,c,1.2);
    for (let i=0;i<4;i++) {
      const j=(i+1)%4;
      this.face([low[i],low[j],high[j],high[i]], c, [1,.66,.85,.52][i]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return g;
  }
}

function wardrobe() {
  const sleeve=new Model(), coat=new Model(), boot=new Model(), pack=new Model();
  const head=new Model(), hood=new Model(), canopy=new Model(), trim=new Model();
  const black=paint(0x111025), rubber=paint(0x282544), leather=paint(0x33395d);
  const pink=paint(0xff438c,1.6), aqua=paint(0x78fff9,1.55);
  sleeve.shell([[-.54,.77,.76],[-.4,.85,.85],[.40,1,1],[.56,.78,.81]], white,.36);

  boot.shell([[-.095,.143,.278,.047],[-.065,.15,.28,.046]],leather);
  boot.shell([[-.065,.152,.281,.049],[-.015,.149,.265,.05],[.02,.132,.159],[.125,.126,.147]],black);
  boot.block(0,-.024,-.086,.073,.016,.01,paint(0x3692aa));

  // Coat, pockets, collar, reflective rain seams.
  coat.shell([[-.238,.448,.357,-.016],[.11,.352,.279],[.407,.425,.292,.023],[.486,.405,.244,.033],[.535,.248,.226,.035]]);
  coat.shell([[.466,.303,.289,.039],[.565,.32,.309,.036]],white,.43);
  coat.block(.003,.174,.174,.014,.51,.01,black);
  for (const s of [-1,1]) {
    coat.block(s*.109,.018,.147,.1,.123,.031,paint(0xc7bed5));
    coat.block(s*.109,.08,.153,.111,.025,.038);
    coat.block(s*.14,.368,-.109,.029,.166,.019,paint(0x82719c));
  }
  coat.block(.087,.383,.175,.076,.018,.01,paint(0xffffff,3.75));
  coat.block(0,.375,-.13,.245,.018,.01,paint(0xffffff,3));

  pack.shell([[-.024,.25,.135,-.181],[.052,.31,.179,-.179],[.371,.3,.165,-.173],[.403,.26,.136,-.175]],black);
  pack.block(0,.249,-.265,.243,.178,.028,rubber);
  pack.block(0,.092,-.267,.233,.111,.04,leather);
  pack.block(-.035,.251,-.282,.117,.02,.009,pink);
  pack.block(.054,.251,-.282,.02,.02,.009,aqua);
  for (const s of [-1,1]) {
    pack.block(s*.126,.355,.14,.041,.244,.065,black);
    pack.block(s*.126,.238,.151,.047,.038,.053,leather);
    pack.block(s*.128,.48,.023,.041,.06,.249,black);
  }

  // Separate head and hood allow different materials and glances to the side.
  hood.shell([[-.125,.279,.244,-.039],[-.04,.292,.269,-.041],[.117,.266,.255,-.017],[.174,.196,.19,-.006],[.19,.131,.123]], white,.46);
  hood.block(0,.119,.116,.249,.031,.118);
  head.shell([[-.138,.163,.15,.066],[-.062,.223,.211,.062],[.068,.221,.213,.063],[.113,.19,.171,.054]],rubber,.47);
  head.block(0,.03,.15,.212,.088,.064,black);
  head.block(0,.039,.184,.183,.011,.005,aqua);
  head.block(.052,.058,.185,.037,.011,.006,paint(0x5fcbff));
  for(const s of [-1,1]) {
    head.block(s*.122,.014,.055,.039,.13,.085,black);
    head.block(s*.144,.021,.058,.009,.064,.038,pink);
  }

  // Curved panels with contrasting seams and fine illuminated edging.
  const sectors=10;
  const profile=[[.028,.236],[.307,.198],[.523,.121],[.683,.008]];
  const pt=(i,k,dy=0,dr=0)=>{
    const [radius,h]=profile[k], a=tau*i/sectors;
    const mid=i%1!==0?1:0;
    const r=radius*(1-.027*mid)+dr;
    return [r*cos(a),h+mid*(k===3?.032:.013)+dy,r*sin(a)];
  };
  for(let i=0;i<sectors;i++) {
    for(let k=0;k<profile.length-1;k++) {
      const base = [.97,.81,.54][k]*(i%2?.76:1.05);
      for (const j of [i,i+.5]) {
        const light = base*(j===i?1:.82);
        canopy.face([pt(j,k),pt(j+.5,k),pt(j+.5,k+1),pt(j,k+1)],white,light);
        if (k===2) {
          trim.face([pt(j,3,.018,.001),pt(j+.5,3,.018,.001),pt(j+.5,3,0,.001),pt(j,3,0,.001)],white,1.2);
        }
      }
      trim.face([pt(i-.009,k,-.005),pt(i+.009,k,-.005),pt(i+.009,k+1,-.005),pt(i-.009,k+1,-.005)],white,.44);
      canopy.face([pt(i-.012,k,.003),pt(i+.012,k,.003),pt(i+.012,k+1,.003),pt(i-.012,k+1,.003)],white,1.3);
    }
    trim.face([[0,-.095,0],[0,-.08,0],pt(i,2,-.006),pt(i,2,-.018)],white,.38);
  }
  trim.block(0,-.29,0,.018,1.072,.018,paint(0xb5d2ea));
  trim.block(0,-.756,0,.037,.154,.04,rubber);
  trim.block(0,.245,0,.064,.057,.064);
  return { sleeve,coat,boot,pack,head,hood,canopy,trim };
}

function contactTexture(){
  const n=32;
  const data=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const r2=((i%n+.5)/n*2-1)**2+((floor(i/n)+.5)/n*2-1)**2;
    data[i*4+3]=Math.round(245*Math.max(0,1-r2)**2);
  }
  const t=new THREE.DataTexture(data,n,n);
  t.minFilter=t.magFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  return t;
}

export function pedestrians(scene,routes,softwareMode=false) {
  if(!routes.length) return ()=>{};
  const coats=[0x47517a,0x822157,0x187892,0x433a6c,0xe78630,0x413c67,0x902d73,0x616d88,0x8543bc,0x284066];
  const panels=[0x921853,0x302953,0x274369,0x9a2e87,0x342252,0x117080,0x4a379c,0xb13347];
  const strips=[0xff4084,0x46eafa,0xc487ff,0xffac69,0x93edff];
  const group = new THREE.Group();
  group.name='Pedestrians';
  scene.add(group);
  const batches = [];
  const fabric = new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.DoubleSide, fog:true });
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map:contactTexture(),transparent:true,opacity:.76,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  });
  const models=wardrobe();
  function batch(name,perPerson=1){
    const shadow=name==='shadow';
    const geo=shadow? new THREE.PlaneGeometry(1,1).rotateX(-PI/2): models[name].geometry();
    const mesh=new THREE.InstancedMesh(geo,shadow?shadowMaterial:fabric,routes.length*perPerson);
    mesh.name='Walker '+name;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0,white);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0;
    batches.push(mesh);
    group.add(mesh);
    return mesh;
  }
  const jacket=batch('coat'), sleeves=batch('sleeve',10), boots=batch('boot',2);
  const hats=batch('hood'), faces=batch('head'), bags=batch('pack');
  const fabricTop=batch('canopy'), frame=batch('trim'), shadows=batch('shadow',3);

  const crowd=routes.map(({x,z,X,Z,seed,umbrella},i)=>{
    seed ??= (i*.617+.48)%1;
    const len=hypot(X-x,Z-z);
    let n=(floor(seed*0xffffff) ^ (i*23617))>>>0;
    const rng=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
    const choose=(array)=>paint(array[floor(rng()*array.length)]);
    const scale=.908+rng()*.172;
    const covered=umbrella ?? (rng()<.61);
    const stride=(1.18+rng()*.18)*scale;
    const speed=(.93+rng()*.44)*scale;
    const jacket=choose(coats);
    const side=rng()>.5?1:-1;
    const normalX=len?(Z-z)/len:1,normalZ=len?(x-X)/len:0;
    return {
      x,z,dx:X-x,dz:Z-z,len,seed,normalX,normalZ,yaw:atan2(X-x,Z-z),
      covered,side,jacket,scale,stride,speed,bag:rng()>.42,
      width:.92+rng()*.23, length:.67+rng()*.59, phase:rng()*tau,
      start:(rng()>.5?2-seed:seed)*len, umbrella:choose(panels),trim:choose(strips),
      pants:choose([0x232238,0x232643,0x344360,0x281832]),glove:paint(0x22253b)
    };
  });
  const base=new THREE.Matrix4(), local=new THREE.Matrix4(), world=new THREE.Matrix4();
  const q=new THREE.Quaternion(), e=new THREE.Euler(0,0,0,'YXZ');
  const p=new THREE.Vector3(),s=new THREE.Vector3();
  function put(mesh,color,x,y,z,w=1,h=1,d=1,pitch=0,yaw=0,tilt=0) {
    q.setFromEuler(e.set(pitch,yaw,tilt));
    local.compose(p.set(x,y,z),q,s.set(w,h,d));
    world.multiplyMatrices(base,local);
    mesh.setMatrixAt(mesh.count,world);
    mesh.setColorAt(mesh.count++,color);
  }
  function bone(c,x,y,z,Y,Z,w,d){
    put(sleeves,c,x,(y+Y)/2,(z+Z)/2,w,hypot(y-Y,z-Z),d,atan2(z-Z,y-Y));
  }
  return function update(time,camera) {
    const cam=camera.position;
    const horiz=camera.aspect*Math.tan(camera.fov*Math.PI/360);
    for (const b of batches) b.count=0;
    for (const a of crowd){
      // Ease through each end of the route and rotate in the same interval.
      const t=a.len?(a.start+time*a.speed)/a.len:0;
      const lap=floor(t), frac=t-lap, back=lap%2;
      const halfTurn=Math.min(.2, .39*a.speed/Math.max(.01,a.len));
      const end=Math.min(frac,1-frac);
      const slow=Math.min(end/halfTurn,1);
      const ease=slow*(2-slow);
      const dist=frac+(frac<.5?1:-1)*halfTurn*.333*(1-slow)**3;
      const along=back?1-dist:dist;
      let x=a.x+a.dx*along, z=a.z+a.dz*along;
      const d2=(x-cam.x)**2+(z-cam.z)**2;
      if (d2>(softwareMode?37*37:70*70)) continue;
      const dx=x-cam.x,dz=z-cam.z;
      const lateral=dx*cos(camera.rotation.y)-dz*sin(camera.rotation.y);
      const forward=-dx*sin(camera.rotation.y)-dz*cos(camera.rotation.y);
      if (forward < -2 || Math.abs(lateral)>3+Math.max(0,forward)*horiz) continue;
      if(d2<2.25){
        const side=(cam.x-a.x)*a.normalX+(cam.z-a.z)*a.normalZ;
        const avoid=(side<0?1:-1)*Math.max(0,.73-abs(side))*(1-d2/2.25)**2;
        x+=a.normalX*avoid;
        z+=a.normalZ*avoid;
      }
      const yaw=a.yaw+back*PI+(frac<.5?-1:1)*(1-slow*slow*(3-2*slow))*PI*.5;
      const step=time*a.speed/a.stride+a.phase/tau;
      const swing=sin(step*tau)*ease;
      const hip=.884+.017*cos(step*tau*2+1.16)*ease+.002*sin(time*3+a.phase);
      const sway=.019*swing;
      const torsoTwist=-swing*.079;
      const {scale,width,side}=a;
      base.compose(p.set(x,0,z),q.setFromAxisAngle(s.set(0,1,0),yaw),s.set(scale,scale,scale));
      put(shadows,white,0,.018,0,1.24,1,1.73);
      put(jacket,a.jacket,sway,hip+(1-a.length)*.049,0,width,.91+a.length*.09,1,.026,torsoTwist);
      if(a.bag) put(bags,white,sway,hip,0,width,1,1,.026,torsoTwist);
      const look=.234*sin(time*.82+a.phase)+torsoTwist;
      put(hats,a.jacket,sway,hip+.65,.054,1,1,1,.07,look);
      put(faces,white,sway,hip+.65,.054,1,1,1,.07,look);
      const tilt=side*.072+.019*swing;
      const rodX=sway+side*.214*width-.72*sin(tilt);
      const rodZ=.216+.015*sin(step*tau+.4);
      if(a.covered){
        const y=hip+.922;
        put(fabricTop,a.umbrella,rodX,y,rodZ,1,1,1,-.094,0,tilt);
        put(frame,a.trim,rodX,y,rodZ,1,1,1,-.094,0,tilt);
      }
      for (let dir=-1;dir<=1;dir+=2){
        // During the planted portion of a step the ankle travels backwards in
        // the local frame at the forward speed. Solve both leg bones from it.
        const u=(step+(dir<0?.5:0))%1;
        const lift=Math.max(0,(u-.55)/.45);
        const rise=.106*sin(PI*lift)*ease;
        const travel=(u<=.55?.275-u:(lift*lift*(3-2*lift)-.5)*.55);
        const az=travel*a.stride/scale*ease;
        const ay=.098+rise;
        const lx=dir*.096;
        const length=hypot(hip-ay,az);
        const bend=sqrt(Math.max(0,.437*.437-length*length*.25))/length;
        const ky=(hip+ay)*.5+az*bend, kz=az*.5+(hip-ay)*bend;
        bone(a.pants,lx,hip,0,ky,kz,.164,.179);
        bone(a.pants,lx,ky,kz,ay,az,.125,.149);
        put(boots,white,lx,ay,az,1,1,1,rise*2.65*cos(PI*lift));
        if(d2<28*28) put(shadows,white,lx,.023,az,.405,1,.679);
        // The other arm counterbalances the near leg. The hand gripping an
        // umbrella stays in front of the shoulder.
        const holding=a.covered&&side===dir;
        const armX=sway+dir*.214*width;
        const swingZ=-az*.75;
        const ey=hip+.135+(holding ? .054 : abs(swingZ)*.21);
        const ez=holding ? .007 : swingZ*.63-.036;
        const handY=holding?hip+.219:hip-.114+abs(swingZ)*.29;
        const handZ=holding?rodZ+.046:swingZ+.101;
        bone(a.jacket,armX,hip+.439,.022,ey,ez,.143,.181);
        bone(a.jacket,armX,ey,ez,handY,handZ,.12,.134);
        put(sleeves,a.glove,armX,handY-.017,handZ+.023,.091,.127,.105,.057);
      }
    }
    for (const b of batches){
      b.visible=b.count>0;
      if(b.visible){
        b.instanceMatrix.needsUpdate=true;
        b.instanceColor.needsUpdate=true;
      }
    }
  };
}

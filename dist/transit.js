import * as THREE from 'three';

// Positions and baked colors share one opaque draw per vehicle type. Local +Z is forward.
function model() {
  const positions = [], colors = [], indices = [];
  const rgb = new THREE.Color();
  function quad(a, b, c, d, hex, light = 1, endLight = light) {
    const i = positions.length / 3;
    positions.push(...a, ...b, ...c, ...d);
    rgb.setHex(hex);
    for (const f of [light, light, endLight, endLight]) {
      colors.push(rgb.r * f, rgb.g * f, rgb.b * f);
    }
    indices.push(i, i+1, i+2, i, i+2, i+3);
  }
  // Front, side and underside panels
  function face(x,y,z,w,h,col,p=1,t=p) {
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,p,t);
  }
  function side(x,y,z,w,h,col,p=1,t=p) {
    quad([x,y-h/2,z-w/2],[x,y-h/2,z+w/2],[x,y+h/2,z+w/2],[x,y+h/2,z-w/2],col,p,t);
  }
  function deck(x,y,z,w,d,col,p=1) {
    quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col,p);
  }
  // Loft a body through cross sections [distance, half beam, bottom, top, upper half beam].
  function hull(sections, shell, roof = shell, belly = 0x0b0f21, glass = false) {
    let prev;
    for (const [z,w,b,t,v=w] of sections) {
      const a = [[-w,b,z],[w,b,z],[v,t,z],[-v,t,z]];
      if (!prev) quad(...a, shell, .30, .67);
      else {
        quad(prev[0],prev[1],a[1],a[0], belly);
        quad(prev[1],a[1],a[2],prev[2], shell, .21, glass ? .78 : .49);
        quad(prev[0],a[0],a[3],prev[3], shell, .16, glass ? .65 : .39);
        quad(prev[3],prev[2],a[2],a[3], roof, .6, .82);
      }
      prev = a;
    }
    quad(...prev, shell, .27, .52);
  }
  function box(x,y,z,w,h,d,col,lit=1) {
    deck(x,y-h/2,z,w,d,col,.25*lit);
    deck(x,y+h/2,z,w,d,col,.72*lit);
    for (const s of [-1,1]) {
      face(x,y,z+s*d/2,w,h,col,.37*lit,.64*lit);
      side(x+s*w/2,y,z,d,h,col,.28*lit,.53*lit);
    }
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeBoundingSphere();
    return g;
  }
  return {quad,face,side,deck,hull,box,geometry};
}

function car(style) {
  const {quad,face,side,deck,hull,box,geometry} = model();
  const taxi = style === 1;
  const paint = [0x416698,0xf09636,0x8a4877][style];
  const stripe = [0x28e3ff,0xffb34a,0xff3c8e][style];
  const h = taxi ? .79 : .62;
  const canopy = taxi ? -1.16 : -.81;
  hull([[-2.08,.83,-.20,.15],[-1.76,.98,-.31,.245],[1.41,.98,-.31,.20],[2.09,.82,-.13,.11]], paint);
  hull([[-1.89,.78,-.27,-.19],[-1.25,.87,-.41,-.24],[1.22,.84,-.41,-.24],[1.92,.70,-.24,-.16]],0x172743);
  hull([[-1.53,.863,.18,.25,.83],[canopy,.875,.16,h,.67],[.28,.86,.16,h,.67],
    [1.16,.835,.16,.218,.80]],0x284976,0x203659,0x0b1020,true);
  box(0,h+.005,(canopy+.28)/2,1.355,.035,.28-canopy,paint);
  for (const s of [-1,1]) {
    // Curved glass broken by door pillars, mirror and side moldings
    quad([s*.872,.21,-.38],[s*.872,.21,-.289],[s*.675,h,-.36],[s*.675,h,-.445],0x0c1227);
    box(s*.948,.255,.72,.175,.087,.18,paint);
    side(s*.984,.091,-.15,3.19,.025,stripe,1.4);
    side(s*.985,-.045,-.07,.02,.24,0x0d182b);
    side(s*.985,.035,.135,.16,.027,0x879ac0);
    side(s*.985,-.23,-.15,2.64,.041,0x11172c);
    if (taxi) for (let i=0;i<6;i++) side(s*.986,-.011-(i%2)*.084,-.98+i*.084,.083,.083,0x171133);
    // Headlight strips and wraparound tail clusters
    face(s*.54,-.005,2.092,.53,.14,0x133764);
    face(s*.54,.012,2.098,.49,.058,0xa3f8ff,3.3);
    face(s*.664,-.072,2.098,.24,.024,0x39ceff,2);
    face(s*.49,.018,-2.086,.64,.18,0x6a0e58);
    face(s*.49,.012,-2.092,.62,.081,0xff205a,3.6);
    for(let i=0;i<3;i++) face(s*(.715-i*.096),-.082,-2.093,.045,.066,0xff324e,2);
    box(s*.624,-.20,-1.99,.318,.156,.25,0x384675);
    face(s*.624,-.203,-2.12,.236,.081,0x2da9ff,2.3);
    face(s*.624,-.203,-2.125,.16,.038,0xacf8ff,3.5);
    for (const z of [-1.38,1.25]) {
      // Octagonal lift fans, most visible directly overhead
      const cx=s*.807;
      const point=(a,r,y)=>[cx+Math.cos(a)*r,y,z+Math.sin(a)*r*1.23];
      for (let i=0;i<8;i++) {
        const a=i*Math.PI/4,b=a+Math.PI/4;
        quad(point(a,.305,-.16),point(b,.305,-.16),point(b,.277,-.453),point(a,.277,-.453),0x384575,.85,.28);
        quad(point(a,.277,-.453),point(b,.277,-.453),point(b,.209,-.482),point(a,.209,-.482),0x152948);
        quad(point(a,.209,-.482),point(b,.209,-.482),point(b,.161,-.482),point(a,.161,-.482),0x65f5ff,1.86);
        quad(point(a,.161,-.482),point(b,.161,-.482),point(b,0,-.439),point(a,0,-.439),0x0b559c,.45,2);
      }
    }
  }
  deck(0,-.417,0,.48,2.44,0x1a3656);
  for(let i=0;i<6;i++) deck(0,-.422,-.88+i*.34,.42,.12,0x081227);
  for(const s of [-1,1]) deck(.61*s,-.418,0,.033,1.87,stripe,1.6);
  face(0,-.024,2.093,.446,.067,0x061025);
  face(0,-.105,-2.094,.29,.083,0xffb86b,.85);
  if (taxi) box(0,h+.096,-.43,.52,.168,.256,0xffb332,2.9);
  if (style === 2) {
    for (const s of [-1,1]) box(s*.56,.29,-1.83,.04,.25,.09,0x261436);
    box(0,.414,-1.83,1.97,.057,.234,paint);
    face(0,.414,-1.95,1.89,.03,stripe,1.45);
  }
  return geometry();
}

function railway() {
  const {box,deck,face,geometry} = model();
  box(0,0,0,255,.334,1.28,0x27395f);
  for(const s of [-1,1]) {
    box(0,.187,s*.572,255,.115,.226,0x556284);
    face(0,.032,s*.645,255,.038,0x2cdcff,1.45);
    deck(0,-.169,s*.51,255,.042,0x458ab6);
    for (let i=-124;i<=124;i+=4) {
      face(i,0,s*.65,.115,.348,0x112138);
      if(i%12===0) face(i,-.067,s*.659,.428,.06,0xff9761,1.7);
    }
  }
  return geometry();
}

function carriage(end) {
  const {box,hull,side,face,geometry} = model();
  const shell = 0x7e93b2;
  hull([[-4.89,1.103,-.951,1.012,1.008],[end?3.26:4.89,1.103,-.951,1.012,1.008],
    ...(end?[[4.93,.956,-.951,-.06,.825],[5.23,.75,-.66,-.38,.73]]:[])],shell);
  box(0,-1.044,0,1.62,.23,8.25,0x101939);
  box(0,1.044,0,1.31,.125,6.03,0x435a81);
  if(end) {
    hull([[3.29,1.029,-.037,1.01,1.003],[4.94,.932,-.206,-.037,.837]],0x0d1d3e,0x16315a);
    face(0,-.488,5.237,1.33,.056,0xa5f5ff,2);
  } else box(0,-.055,0,1.83,1.62,10.375,0x0c1124);
  for (const s of [-1,1]) {
    const bezel=(z,y,w,h,c,p=1,t=p)=>side(s*(1.106-.048*(y+.95)+.048*h/2),y,z,w,h,c,p,t);
    const n = end?8:10, start=-4.19;
    bezel(end?-.85:0,.24,end?7.99:9.764,1.05,0x122040);
    for(let i=0;i<n;i++) {
      const z=start+i*.93;
      const door=i===1||i===n-2;
      if (door) side(s*1.134,-.019,z,.853,1.79,0x294165);
      side(s*1.145,.235,z,door?.5:.789,.768,0x8eedff,(i%4===2?.24:.57),i%5===1?.78:1.39);
      if(!door && (i%3!==0)) {
        side(s*1.154,.017,z+.08,.348,.252,0x2a4966);
        side(s*1.156,.195,z+.08,.197,.186,0x2a4966);
      }
    }
    side(s*1.143,-.58,end?-.85:0,end?7.94:9.69,.174,0xfc338e,1.45);
    side(s*1.14,-.733,end?-.85:0,end?7.94:9.69,.029,0xffacd5,2.1);
  }
  return geometry();
}

export function transit(scene) {
  const material = new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const rail = new THREE.Mesh(railway(),material);
  rail.name='Maglev guideway';
  rail.position.set(0,10,-40);
  scene.add(rail);
  const train = new THREE.Group();
  train.name='Maglev';
  const nose=carriage(true), carBody=carriage(false);
  for(let i=-2;i<=2;i++) {
    const coach=new THREE.Mesh(Math.abs(i)===2?nose:carBody,material);
    if (i===-2) coach.rotation.y=Math.PI;
    coach.position.z=10.128*i;
    train.add(coach);
  }
  train.rotation.y=Math.PI/2;
  scene.add(train);
  const fleets=[[],[],[]];
  for (let axis=0;axis<2;axis++) for(let street=-2;street<=2;street++) for (const dir of [-1,1]) {
    const n = street===0?3:2;
    const offset = street*40+(axis?dir:-dir)*2.32;
    const speed = 9.75+street*.762+axis*1.47+dir*.84;
    const start = street===0?(axis?(dir<0?19:-26):dir<0?-12:-30):Math.sin(street*37+dir*7+axis)*103;
    for (let i=0;i<n;i++) {
      const phase = start+i*252/n;
      const yaw = axis?dir*Math.PI/2:dir<0?Math.PI:0;
      fleets[(6+street+axis+i+(dir>0?1:0))%3].push({axis,offset,phase,speed:speed*dir,yaw});
    }
  }
  const meshes = fleets.map((fleet,style)=>{
    const m=new THREE.InstancedMesh(car(style),material,fleet.length);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.name=['Commuters','Taxis','Coupes'][style];
    m.frustumCulled=false;
    scene.add(m);
    return m;
  });
  const pose=new THREE.Object3D();
  function update(time,camera) {
    train.position.set(152*Math.sin(time*.112-.067),11.501,-40);
    for(let j=0;j<fleets.length;j++) {
      const m=meshes[j];
      let count=0;
      for(const lane of fleets[j]) {
        const p=((lane.phase+lane.speed*time+126)%252+252)%252-126;
        const x=lane.axis?p:lane.offset, z=lane.axis?lane.offset:p;
        const dx=x-camera.position.x, dz=z-camera.position.z;
        if(dx*dx+dz*dz>10000) continue;
        const y=(lane.axis?5.915:4.26)+.058*Math.sin(2*time+lane.phase);
        pose.position.set(x,y,z);
        pose.rotation.set(.01*Math.sin(time+lane.phase),lane.yaw,0,'YXZ');
        pose.updateMatrix();
        m.setMatrixAt(count++,pose.matrix);
      }
      m.count=count;
      m.instanceMatrix.needsUpdate=true;
    }
  }
  return update;
}

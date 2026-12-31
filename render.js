import * as T from 'three';
import {vec2,vec3,vec4,float,texture,screenUV,uniform,positionWorld,positionLocal,fract,normalize,mix,smoothstep,max,min,dot,clamp,cameraPosition,sin,sqrt,floor} from 'three/tsl';
import {random,tex,canvas,street,asphalt} from './textures.js';

const screen = screenUV;
const sat=x=>clamp(x,0,1);
const peak=rgb=>max(max(rgb.r,rgb.g),rgb.b);
const target=(depth=false)=>new T.RenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:depth});
function quad(expr){
  const mat=new T.NodeMaterial();
  mat.fragmentNode=vec4(expr,1);mat.depthTest=false;mat.depthWrite=false;
  return new T.QuadMesh(mat);
}
function glyphs(){
 const c=canvas(512,48);
 const chars=' .:-=+<>i|xn*$#@';
 c.fillStyle='#000';c.fillRect(0,0,512,48);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='bold 43px monospace';
 for(let i=0;i<16;i++)c.fillText(chars[i],16+32*i,25,30);
 const t=tex(c,false,true);t.generateMipmaps=false;t.minFilter=T.LinearFilter;
 return t
}
// Colored rain streaks in a volume that follows the player, wrapping in world space.
function showers(scene,clock){
 const r=random(3712),g=new T.BufferGeometry(),p=[],v=[];
 for(let i=0;i<5700;i++){
   let x=36*r(),y=18*r(),z=36*r(),w=.037+r()**3*.28;
   let cr=r()<.24?[.68,.31,.73]:[.34,.64,.95];
   p.push(x,y,z,x+.12*w,y+w,z);
   v.push(...cr.map(a=>a*.09),0,0,0);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(v,3));
 const m=new T.LineBasicNodeMaterial({vertexColors:true,transparent:true,opacity:.63,depthWrite:false,blending:T.AdditiveBlending});
 // Wrap both ends together to avoid a long streak when crossing a boundary.
 const base=positionLocal;
 const low=vec3(cameraPosition.x.sub(18),-.3,cameraPosition.z.sub(18)),span=vec3(36,18,36);
 const d=base.sub(low).sub(vec3(clock.mul(1.35),clock.mul(11),0));
 // Quantized start positions are encoded in a second attribute.
 const src=new Float32Array(p.length);
 for(let i=0;i<p.length;i+=6)for(let j=0;j<3;j++)src[i+j]=src[i+j+3]=p[i+j];
 g.setAttribute('origin',new T.BufferAttribute(src,3));
 const origin=T.TSL.attribute('origin','vec3');
 m.positionNode=d.sub(floor(d.sub(base).add(origin).div(span)).mul(span)).add(low);
 const mesh=new T.LineSegments(g,m);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);return mesh
}
function sky(scene){
 const m=new T.MeshBasicNodeMaterial({side:T.BackSide,depthWrite:false,fog:false});
 const dir=normalize(positionLocal);
 const band=smoothstep(.025,.82,dir.y);
 const halo=smoothstep(.48,1,dot(dir,normalize(vec3(.08,.3,-1))));
 m.colorNode=mix(vec3(.022,.081,.174),vec3(.002,.003,.022),band).add(vec3(.084,.017,.135).mul(halo.mul(band.oneMinus())));
 let dome=new T.Mesh(new T.SphereGeometry(260,32,18),m);dome.renderOrder=-2;scene.add(dome);return dome
}
function pavement(scene,mirror,clock,wet){
  const m=new T.MeshBasicNodeMaterial();
  const roughness=asphalt(),ground=street();
  const q=positionWorld.xz;
  const paint=texture(ground,vec2(q.x,q.y.negate()).div(40).add(.5)).rgb;
  const grain=texture(roughness,q.div(7.3)).rgb;
  const fine=texture(roughness,q.mul(vec2(.32,.52))).rgb;
  const pool=smoothstep(.44,.82,grain.b.add(fine.b.mul(.16)));
  const dist=positionWorld.sub(cameraPosition).length();
  const fresnel=sat(float(1).sub(cameraPosition.y.div(dist))).pow(2);
  const jag=grain.rg.add(fine.rg.mul(.68)).sub(.84);
  const spread=mix(.92,.19,pool).mul(mix(.32,1,sat(float(10).div(dist))));
  const flow=sin(q.x.mul(28).add(q.y.mul(33)).add(clock.mul(3.1))).mul(.00067).mul(wet);
  const refUV=vec2(screen.x,screen.y.oneMinus()).add(jag.mul(vec2(.048,.16)).mul(spread)).add(vec2(0,flow));
  const delta=vec2(0,spread.mul(.021));
  const reflected=texture(mirror.texture,refUV).rgb.mul(.48)
   .add(texture(mirror.texture,refUV.add(delta)).rgb.mul(.26))
   .add(texture(mirror.texture,refUV.sub(delta)).rgb.mul(.26));
  const base=paint.mul(.37).mul(fine.r.add(.63)).add(vec3(.001,.0015,.003));
  const coeff=float(.15).add(fresnel.mul(.26)).add(pool.mul(.23)).mul(fine.g.mul(.78).add(.53)).mul(wet.mul(.62).add(.38));
  m.colorNode=base.add(reflected.mul(coeff)).add(paint.mul(reflected).mul(2.1));
  const floorMesh=new T.Mesh(new T.PlaneGeometry(370,370),m);floorMesh.rotation.x=-Math.PI/2;
  scene.add(floorMesh);return floorMesh
}
function downsample(src,high){
 const px=uniform(new T.Vector2());
 let combined=vec3(0);
 for(let x of [-1,1])for(let y of [-1,1]){
   const tone=texture(src.texture,screen.add(px.mul(vec2(x,y)))).rgb;
   combined=combined.add(high?tone.mul(smoothstep(.16,.82,peak(tone))):tone);
 }
 return {mesh:quad(combined.mul(.25)),px}
}
export function createRenderer(renderer,scene,camera){
 renderer.outputColorSpace=T.LinearSRGBColorSpace;
 const clock=uniform(0),wet=uniform(1),size=uniform(new T.Vector2()),cell=uniform(new T.Vector2()),ascii=uniform(.8),bleed=uniform(.64);
 const reflect=target(true),view=target(true),a=target(),b=target(),c=target(),e=target();
 const reflectionCamera=new T.PerspectiveCamera();
 const dome=sky(scene),floorMesh=pavement(scene,reflect,clock,wet),rain=showers(scene,clock);
 const stages=[a,b,c,e].map((to,i)=>{const from=[view,a,b,c][i];return {to,from,...downsample(from,i===0)}});
 // Preserve both the shape of each printed glyph and the detail underneath.
 const location=screen.mul(size).div(cell);
 const center=floor(location).add(.5).mul(cell).div(size);
 const base=texture(view.texture,screen).rgb,coarse=texture(view.texture,center).rgb;
 const glow=texture(a.texture,screen).rgb.mul(.16).add(texture(b.texture,screen).rgb.mul(.31))
     .add(texture(c.texture,screen).rgb.mul(.39)).add(texture(e.texture,screen).rgb.mul(.47)).mul(bleed);
 const intensity=sqrt(peak(coarse).mul(.61).add(dot(coarse,vec3(.23,.58,.19)).mul(.39)));
 const ix=min(floor(intensity.mul(21.5).add(.59)),15);
 const pos=fract(location);
 const mask=texture(glyphs(),vec2(ix.add(pos.x).div(16),pos.y.oneMinus())).r;
 const ink=coarse.mul(1.18).add(base.mul(.66)).mul(mask.mul(1.22).add(.023));
 const light=mix(base,ink,ascii).add(glow.mul(ascii.mul(-.45).add(1)));
 const v=screen.sub(.5);
 const vig=float(1).sub(dot(v,v).mul(.87));
 const linear=light.mul(vig).mul(1.16);
 // Hue-preserving shoulder and sRGB-like output on both WebGPU and WebGL.
 const mapped=linear.div(linear.mul(.59).add(.94));
 const finalPass=quad(max(mapped,vec3(0)).pow(.463).add(vec3(.007,.006,.022)));
 let w=0,h=0,fw=1,fh=1;
 function resize(W,H,dpr,scale,mode,lights){
   const width=Math.max(2,Math.round(W*dpr)),height=Math.max(2,Math.round(H*dpr));
   const vw=Math.max(2,Math.round(width*scale)),vh=Math.max(2,Math.round(height*scale));
   if(w!==width||h!==height){renderer.setSize(width,height,false);w=width;h=height;size.value.set(w,h)}
   fw=vw;fh=vh;
   view.setSize(vw,vh);reflect.setSize(Math.max(2,~~(vw*.48)),Math.max(2,~~(vh*.48)));
   stages.forEach(({from,to,px},i)=>{
     to.setSize(Math.max(2,from.width>>1),Math.max(2,from.height>>1));
     const dist=[.54,1.32,1.42,1.74][i];px.value.set(dist/from.width,dist/from.height)
   });
   const cw=mode==='ascii'?Math.max(6,Math.round(7*dpr)):Math.max(4,Math.round(5*dpr));
   cell.value.set(cw,Math.round(cw*1.56));ascii.value=mode==='ascii'?.991:mode==='hybrid'?.47:0;
   bleed.value=.49*lights;
 }
 function draw(time,showRain){
   clock.value=time;wet.value=showRain?1:0;
   dome.position.copy(camera.position);
   reflectionCamera.copy(camera,false);reflectionCamera.position.y*=-1;
   reflectionCamera.rotation.x*=-1;reflectionCamera.rotation.z*=-1;
   floorMesh.visible=false;rain.visible=false;
   renderer.setRenderTarget(reflect);renderer.render(scene,reflectionCamera);
   floorMesh.visible=true;rain.visible=showRain;
   renderer.setRenderTarget(view);renderer.render(scene,camera);
   for(let s of stages){renderer.setRenderTarget(s.to);s.mesh.render(renderer)}
   renderer.setRenderTarget(null);finalPass.render(renderer);
 }
 return {resize,draw,get info(){return [w,h,fw,fh]}}
}

// 3D-дом: model.json хранит сетки в миллиметрах, x на восток, y на север, z вверх
import * as T from '../three.module.min.js';
const COL={betonform:'#cbc9c4',bowl:'#9b9994',bush:'#5d8048',gravel:'#aaa59c',stonefloor:'#d9d3c7',green:'#5f7f69',terracotta:'#c0694a',courtgrass:'#7f9a62',polished:'#a9a8a4',kblue:'#4d6a8f',mustard:'#d2a240',brick:'#a9583f',copper:'#b0785a',cw2:'#d3bb98',concrete:'#c4c3be',ash:'#cfc0a8',oakdark:'#a88a6a',cwood:'#d3bb98',deck:'#968d82',tile:'#b0aca4',black:'#1c1c1e',graph:'#6a6f73',stone:'#bdb9b1',kwhite:'#e6e4de',linen:'#d9d2c4',white:'#f0eeea',rug:'#cfc7b8',rust:'#a8674b',throw:'#5a6b60',log:'#ad9070',ink:'#4a525b',leaf:'#4f7a3c',paper:'#e3dccb',cl0:'#cdc6ba',cl1:'#3c4048',cl2:'#75807c',cl3:'#94694c',cl4:'#e0dcd3',cl5:'#56627c',curtain:'#d2ccbf',mirror:'#cfd6d8',zinc:'#4c5054',plaster:'#e4e2dd',paving:'#b4b0a8',joint:'#8a867f',line:'#f2f1ec',carpaint:'#5a6570',carglass:'#20262b',tyre:'#222426',rim:'#a9adb0',tail:'#a83226',plate:'#ecebe6',graphite:'#3a3d40'};
// рисунок по координатам мира: доски и швы бетона, без файлов текстур
const PAT={ash:[2.2,.2,.09],cwood:[.14,3,.12],cw2:[3,.14,.12],deck:[4,.14,.14],oakdark:[0,0,.05],concrete:[-1,0,.05],polished:[-2,0,0]};
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
function material(n){
  if(n==='glass')return new T.MeshStandardMaterial({color:'#bfd6d8',transparent:true,opacity:.16,roughness:.05,side:T.DoubleSide,depthWrite:false});
  if(n==='lamp'||n==='fire')return new T.MeshBasicMaterial({color:n==='lamp'?'#fff1d6':'#ff8a2b'});
  const m=new T.MeshStandardMaterial({color:COL[n]||'#cccccc',roughness:n==='polished'?.38:n==='black'?.5:.85,side:T.DoubleSide,flatShading:true}),p=PAT[n];
  if(p)m.customProgramCacheKey=()=>n;   // иначе three берёт один шейдер на все рисунки
  if(p)m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    const body=p[0]>0?`vec2 q=vec2(vW.x,-vW.z);${p[0]<p[1]?'q=q.yx;':''}float L=${Math.max(p[0],p[1]).toFixed(2)},B=${Math.min(p[0],p[1]).toFixed(2)};float r=floor(q.y/B);float c=floor(q.x/L+.5*mod(r,2.));
      float t=h2(vec2(r,c))-.5+.7*(vn(vec2(q.x*2.,q.y*45.))-.5);diffuseColor.rgb*=1.+t*${(p[2]*2).toFixed(2)};float e=fract(q.y/B)*B;diffuseColor.rgb*=1.-.35*(1.-smoothstep(.0,.008,min(e,B-e)));`
      :p[0]===-2?`vec2 q=vec2(vW.x,-vW.z);float n=vn(q*1.1)*.6+vn(q*3.7+4.)*.3+vn(q*13.)*.1-.5;diffuseColor.rgb*=1.+n*.34;vec2 e=fract((q+31.4)/3.)*3.;e=min(e,3.-e);diffuseColor.rgb*=1.-.4*(1.-smoothstep(.0,.009,min(e.x,e.y)));`
      :p[0]<0?`float a=vW.x-vW.z;float n=vn(vec2(a,vW.y)*1.3)*.6+vn(vec2(a,vW.y+vW.x)*7.)*.4-.5;diffuseColor.rgb*=1.+n*.14;float e=fract(a/1.25)*1.25,z=abs(vW.y-2.8);diffuseColor.rgb*=1.-.28*max(1.-smoothstep(.0,.012,min(e,1.25-e)),1.-smoothstep(.0,.008,z));`
      :`diffuseColor.rgb*=1.+.22*(vn(vec2((vW.x-vW.z)*28.,vW.y*1.6))-.5);`;
    s.fragmentShader='varying vec3 vW;\n'+NOISE+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{'+body+'}');
  };
  return m;
}
export async function start(box,cfg){
  const res=await fetch('model.json?v=13');if(!res.ok)throw new Error('model '+res.status);
  const data=await res.json();
  const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;
  box.append(R.domElement);
  const S=new T.Scene();S.background=new T.Color('#dfe7ec');S.fog=new T.Fog('#dfe7ec',60,160);
  const cam=new T.PerspectiveCamera(50,1,.05,300),G={};
  for(const g in data){G[g]=new T.Group();for(const n in data[g]){
    const d=data[g][n],a=new Float32Array(d.p.length);
    for(let i=0;i<a.length;i+=3){a[i]=d.p[i]/1000;a[i+1]=d.p[i+2]/1000;a[i+2]=-d.p[i+1]/1000}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(a,3));b.setIndex(d.i);b.computeVertexNormals();
    const m=new T.Mesh(b,material(n));m.castShadow=n!=='glass'&&n!=='lamp';m.receiveShadow=n!=='glass';m.name=n;G[g].add(m)}S.add(G[g])}
  const ground=new T.Mesh(new T.CircleGeometry(160,48),new T.MeshStandardMaterial({color:'#8f9a80',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.16;ground.receiveShadow=true;S.add(ground);
  const leaf=new T.MeshStandardMaterial({color:'#72876a',flatShading:true,roughness:1}),bark=new T.MeshStandardMaterial({color:'#6b5140'});
  const tree=(x,y,h,r)=>{const t=new T.Mesh(new T.CylinderGeometry(.05,.08,h*.7,8),bark);t.position.set(x,h*.35-.15,-y);t.castShadow=true;S.add(t);for(const[a,b,c,s]of[[0,0,.82,1],[.5,.2,.68,.7],[-.45,.3,.72,.75],[.1,-.5,.7,.7]]){const k=new T.Mesh(new T.IcosahedronGeometry(r*s,2),leaf);k.position.set(x+a*r,h*c,-y+b*r);k.scale.y=.75;k.castShadow=true;S.add(k)}};
  tree(...cfg.tree);for(const[x,y,h]of[[-9,20,9],[-12,8,8],[27,22,10],[31,10,8],[-7,26,8],[21,24,5],[26,28,8],[-14,30,8]])tree(x,y,h,h*.2);
  const hemi=new T.HemisphereLight('#f6f8fb','#d9d1c5',2.1);S.add(hemi);
  const sun=new T.DirectionalLight('#fff0d8',2.6);sun.position.set(-6,22,14);sun.target.position.set(9,0,-9);S.add(sun,sun.target);
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:60});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  const inner=new T.DirectionalLight('#ffe9cf',.7);inner.position.set(8,5,-3);S.add(inner);
  let mode='orbit',yaw=-.45,pit=.42,dist=34,tgt=new T.Vector3(9.3,1.2,-9),eye=new T.Vector3(),fly=null,need=true;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function place(){
    if(mode==='orbit'){cam.fov=42;cam.position.set(tgt.x+dist*Math.cos(pit)*Math.sin(yaw),tgt.y+dist*Math.sin(pit),tgt.z+dist*Math.cos(pit)*Math.cos(yaw));cam.lookAt(tgt)}
    else{cam.fov=cam.aspect<1?84:68;cam.position.copy(eye);cam.lookAt(eye.x-Math.sin(yaw)*Math.cos(pit),eye.y+Math.sin(pit),eye.z-Math.cos(yaw)*Math.cos(pit))}
    cam.updateProjectionMatrix();need=true}
  function outside(roof,street){mode='orbit';fly=null;G.roof.visible=roof;const q=street?cfg.s:cfg.c;tgt.set(q[0],1.2,q[1]);yaw=street?cfg.sy:-.45;pit=street?.3:roof?.34:.95;dist=(street?24:roof?33:35)*(cam.aspect<1.2?1.35:1);place()}
  function room(p,t){G.roof.visible=true;mode='walk';fly=null;eye.set(p[0],1.6,-p[1]);yaw=Math.atan2(-(t[0]-p[0]),t[1]-p[1]);pit=-.08;place()}
  const size=()=>{const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h);cam.aspect=w/h;place()};new ResizeObserver(size).observe(box);
  const P=new Map;let moved=0,pinch=0;const c=R.domElement,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const zoom=k=>{if(mode==='orbit'){dist=clamp(dist*k,9,60);place()}else step(k<1?.8:-.8)};
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);moved=0;pinch=0});
  c.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];P.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
    if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&mode==='orbit'){dist=clamp(dist*pinch/d,9,60);place()}pinch=d;return}
    fly=null;if(mode==='orbit'){yaw-=dx*.006;pit=clamp(pit+dy*.005,.06,1.45)}else{yaw+=dx*.0045;pit=clamp(pit+dy*.004,-1.1,1.1)}place()});
  const ray=new T.Raycaster();
  const up=e=>{if(!P.delete(e.pointerId))return;if(e.type==='pointerup'&&moved<8&&mode==='walk'){
      const b=c.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
      const h=ray.intersectObjects([...G.house.children,ground])[0];
      if(h&&h.point.y<.06&&h.distance<14&&h.object.name!=='glass')go(h.point.x,h.point.z)}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  function go(x,z){const to=new T.Vector3(x,1.6,z);if(still){eye.copy(to);place()}else fly={from:eye.clone(),to,t:0}}
  function step(d){const v=new T.Vector3(-Math.sin(yaw)*Math.sign(d),0,-Math.cos(yaw)*Math.sign(d));ray.set(new T.Vector3(eye.x,1,eye.z),v);const h=ray.intersectObject(G.house)[0],l=Math.min(Math.abs(d),h?h.distance-.35:9);if(l>.05)go(eye.x+v.x*l,eye.z+v.z*l)}
  c.tabIndex=0;c.setAttribute('aria-label','3D-модель дома. Стрелки поворачивают вид, плюс и минус приближают');
  c.addEventListener('keydown',e=>{const k={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(k){e.preventDefault();if(mode==='walk'&&k[1])step(k[1]*.8);else{yaw+=mode==='walk'?k[0]:-k[0];if(mode==='orbit')pit=clamp(pit+k[1]*.08,.06,1.45);place()}}
    if(e.key==='+'||e.key==='=')zoom(.85);if(e.key==='-')zoom(1.18)});
  R.setAnimationLoop(()=>{if(fly){fly.t=Math.min(1,fly.t+.045);const k=fly.t*fly.t*(3-2*fly.t);eye.lerpVectors(fly.from,fly.to,k);if(fly.t===1)fly=null;place()}if(need){need=false;R.render(S,cam)}});
  size();outside(true);
  return{outside,room,zoom};
}

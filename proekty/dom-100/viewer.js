// 3D-дом: model.json хранит сетки в миллиметрах, x на восток, y на север, z вверх
import * as T from '../three.module.min.js';
import{Reflector}from'./reflector.js?v=21';
const COL={shtora:'#d8cfbf',tvscr:'#0c0d0f',stove:'#1b1b1d',talc:'#6f7674',chamotte:'#6a5c4e',panel:'#2b2c2f',thuja:'#4b6b3a',soil:'#4a3b2d',roofslab:'#a2a8ab',ember:'#7a1f08',barklog:'#4a3a2e',leather:'#b8692f',led:'#fff1d6',blue:'#4a6478',lawngrid:'#a3b08c',sand:'#dccfae',betonform:'#a9afb2',bowl:'#9b9994',bush:'#5d8048',gravel:'#aaa59c',stonefloor:'#d9d3c7',green:'#5f7f69',terracotta:'#c0694a',courtgrass:'#7f9a62',polished:'#a9a8a4',kblue:'#4d6a8f',mustard:'#d2a240',brick:'#a9583f',copper:'#b0785a',cw2:'#d3bb98',concrete:'#9fa5a8',ash:'#cfc0a8',oakdark:'#a88a6a',cwood:'#d3bb98',deck:'#968d82',tile:'#b0aca4',black:'#1c1c1e',graph:'#c7b698',orekh:'#76503a',walt:'#76503a',waltx:'#76503a',keramika:'#eeece7',dark:'#353534',seat:'#d3c4a8',cognac:'#9c5a30',linc:'#bcaa8b',stone:'#bdb9b1',kwhite:'#e6e4de',linen:'#d9d2c4',white:'#f0eeea',rug:'#cfc7b8',rust:'#a8674b',throw:'#5a6b60',log:'#ad9070',ink:'#3a3a3a',leaf:'#4f7a3c',paper:'#e3dccb',cl0:'#cdc6ba',cl1:'#3c4048',cl2:'#75807c',cl3:'#94694c',cl4:'#e0dcd3',cl5:'#56627c',curtain:'#d2ccbf',mirror:'#cfd6d8',zinc:'#4c5054',plaster:'#e4e2dd',paving:'#b4b0a8',joint:'#8a867f',line:'#f2f1ec',carpaint:'#5a6570',carglass:'#20262b',tyre:'#222426',rim:'#a9adb0',tail:'#a83226',plate:'#ecebe6',graphite:'#3a3d40'};
// рисунок по координатам мира: доски и швы бетона, без файлов текстур
const PAT={ash:[2.2,.2,.09],cwood:[.14,3,.12],cw2:[3,.14,.12],deck:[4,.14,.14],oakdark:[0,0,.05],orekh:[0,0,.05],concrete:[-1,0,.05],polished:[-2,0,0]};
const NOISE=`float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
function material(n){
  if(n==='glass')return new T.MeshStandardMaterial({color:'#bfd6d8',transparent:true,opacity:.16,roughness:.05,side:T.DoubleSide,depthWrite:false});
  if(n==='lamp'||n==='led'||n==='ledw'||n==='fire'||n==='flame'||n==='ember')return new T.MeshBasicMaterial({color:{fire:'#f5701a',flame:'#ffd36b',ember:'#c63a0c',ledw:'#ffe3bd'}[n]||'#fff1d6'});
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
  const res=await fetch('model.json?v=21');if(!res.ok)throw new Error('model '+res.status);
  const data=await res.json();
  const R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;
  box.append(R.domElement);
  const S=new T.Scene();S.background=new T.Color('#dfe7ec');S.fog=new T.Fog('#dfe7ec',60,160);
  const cam=new T.PerspectiveCamera(50,1,.05,300),G={};
  for(const g in data){G[g]=new T.Group();for(const n in data[g]){if(n==='mirror')continue;
    const d=data[g][n],a=new Float32Array(d.p.length);
    for(let i=0;i<a.length;i+=3){a[i]=d.p[i]/1000;a[i+1]=d.p[i+2]/1000;a[i+2]=-d.p[i+1]/1000}
    const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(a,3));b.setIndex(d.i);b.computeVertexNormals();
    const m=new T.Mesh(b,material(n));m.castShadow=n!=='glass'&&n!=='lamp';m.receiveShadow=n!=='glass';m.name=n;G[g].add(m)}S.add(G[g])}
  // зеркала в пол: настоящее отражение; пока рисуется одно зеркало, остальные ждут
  const refl=[],flat=[];let busy=false;const small=Math.min(innerWidth,innerHeight)<600;
  for(const[o,c,a,b,s,z0,z1]of cfg.mirrors){const m=new Reflector(new T.PlaneGeometry(b-a,z1-z0),{textureWidth:small?512:1024,textureHeight:small?640:1280,color:'#c9ced0',clipBias:.002});
    const k=(a+b)/2,y=(z0+z1)/2;if(o==='H'){m.position.set(k,y,-c);m.rotation.y=s>0?Math.PI:0}else{m.position.set(c,y,-k);m.rotation.y=s>0?Math.PI/2:-Math.PI/2}
    const f=m.onBeforeRender;m.onBeforeRender=(...q)=>{if(busy||mode!=='walk')return;busy=true;try{f.apply(m,q)}finally{busy=false}};m.name='mirror';refl.push(m);
    const q=new T.Mesh(m.geometry,new T.MeshBasicMaterial({color:'#c3cfd3'}));q.position.copy(m.position);q.rotation.copy(m.rotation);q.name='mirror';flat.push(q);G.house.add(m,q)}   // издали зеркало просто серебристое
  const live=on=>{refl.forEach(m=>m.visible=on);flat.forEach(m=>m.visible=!on)};
  const ground=new T.Mesh(new T.CircleGeometry(160,48),new T.MeshStandardMaterial({color:'#8f9a80',roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.16;ground.receiveShadow=true;S.add(ground);
  const road=new T.Mesh(new T.PlaneGeometry(200,6),new T.MeshStandardMaterial({color:'#8b8d8f',roughness:1}));road.rotation.x=-Math.PI/2;road.position.set(5,-.14,-24);road.receiveShadow=true;S.add(road);
  const leaf=new T.MeshStandardMaterial({color:'#72876a',flatShading:true,roughness:1}),bark=new T.MeshStandardMaterial({color:'#6b5140'});
  const tree=(x,y,h,r)=>{const t=new T.Mesh(new T.CylinderGeometry(.05,.08,h*.7,8),bark);t.position.set(x,h*.35-.15,-y);t.castShadow=true;S.add(t);for(const[a,b,c,s]of[[0,0,.82,1],[.5,.2,.68,.7],[-.45,.3,.72,.75],[.1,-.5,.7,.7]]){const k=new T.Mesh(new T.IcosahedronGeometry(r*s,2),leaf);k.position.set(x+a*r,h*c,-y+b*r);k.scale.y=.75;k.castShadow=true;S.add(k)}};
  for(const[x,y,h,q]of cfg.trees)tree(x,y,h,q);
  const hemi=new T.HemisphereLight('#f6f8fb','#d9d1c5',2.1);S.add(hemi);
  const sun=new T.DirectionalLight('#fff0d8',2.6);sun.position.set(16,22,14);sun.target.position.set(5,0,-7);S.add(sun,sun.target);
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:60});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  const inner=new T.DirectionalLight('#ffe9cf',.7);inner.position.set(2,5,-3);S.add(inner);
  let mode='orbit',yaw=.45,pit=.42,dist=30,tgt=new T.Vector3(5,1.2,-7),eye=new T.Vector3(),fly=null,need=true;
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function place(){
    if(mode==='orbit'){cam.fov=42;cam.position.set(tgt.x+dist*Math.cos(pit)*Math.sin(yaw),tgt.y+dist*Math.sin(pit),tgt.z+dist*Math.cos(pit)*Math.cos(yaw));cam.lookAt(tgt)}
    else{cam.fov=cam.aspect<1?84:68;cam.position.copy(eye);cam.lookAt(eye.x-Math.sin(yaw)*Math.cos(pit),eye.y+Math.sin(pit),eye.z-Math.cos(yaw)*Math.cos(pit))}
    cam.updateProjectionMatrix();need=true}
  function outside(roof,street){live(false);mode='orbit';fly=null;G.roof.visible=roof;const q=street?cfg.s:cfg.c;tgt.set(q[0],1.2,q[1]);yaw=street?cfg.sy:.45;pit=street?.3:roof?.34:.95;dist=(street?21:roof?30:28)*(cam.aspect<1.2?1.35:1);place()}
  function room(p,t,k=-.08){live(true);G.roof.visible=true;mode='walk';fly=null;eye.set(p[0],(p[2]||0)+1.6,-p[1]);yaw=Math.atan2(-(t[0]-p[0]),t[1]-p[1]);pit=k;place()}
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
      const h=ray.intersectObjects([...G.house.children,...G.roof.children,ground]).find(h=>h.object.name!=='glass');
      if(h&&h.distance<14&&h.object.name!=='mirror'&&Math.abs(h.face.normal.y)>.8&&Math.abs(h.point.y-(eye.y-1.6))<2.2)go(h.point.x,h.point.z,h.point.y)}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  function go(x,z,y){const to=new T.Vector3(x,(y===undefined?floor(x,z):y)+1.6,z);if(still){eye.copy(to);place()}else fly={from:eye.clone(),to,t:0}}
  function floor(x,z){ray.set(new T.Vector3(x,eye.y-.6,z),new T.Vector3(0,-1,0));const h=ray.intersectObjects([...G.house.children,...G.roof.children,ground])[0];return h?h.point.y:0}
  function step(d){const v=new T.Vector3(-Math.sin(yaw)*Math.sign(d),0,-Math.cos(yaw)*Math.sign(d));ray.set(new T.Vector3(eye.x,eye.y-.6,eye.z),v);const h=ray.intersectObjects([G.house,G.roof])[0],l=Math.min(Math.abs(d),h?h.distance-.35:9);if(l>.05)go(eye.x+v.x*l,eye.z+v.z*l)}
  c.tabIndex=0;c.setAttribute('aria-label','3D-модель дома. Стрелки поворачивают вид, плюс и минус приближают');
  c.addEventListener('keydown',e=>{const k={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
    if(k){e.preventDefault();if(mode==='walk'&&k[1])step(k[1]*.8);else{yaw+=mode==='walk'?k[0]:-k[0];if(mode==='orbit')pit=clamp(pit+k[1]*.08,.06,1.45);place()}}
    if(e.key==='+'||e.key==='=')zoom(.85);if(e.key==='-')zoom(1.18)});
  R.setAnimationLoop(()=>{if(fly){fly.t=Math.min(1,fly.t+.045);const k=fly.t*fly.t*(3-2*fly.t);eye.lerpVectors(fly.from,fly.to,k);if(fly.t===1)fly=null;place()}if(need){need=false;R.render(S,cam)}});
  size();outside(true);
  return{outside,room,zoom};
}

import * as THREE from './landing-assets/three.module.min.js';

const canvas=document.getElementById('studio-canvas');
const area=document.getElementById('render-area');
const fallback=document.getElementById('fallback');
let renderer, scene, camera, groups, target=0,current=0,visible=true,frameId=0,pointerX=0,pointerY=0,lastTime=0,quality=1;
const lowPower=matchMedia('(max-width: 800px)').matches || (navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4) || (navigator.deviceMemory&&navigator.deviceMemory<=4);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tint='#c6c8ce';
const q=THREE;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
function roundedShape(w,h,r){const s=new q.Shape(),x=-w/2,y=-h/2;r=Math.min(r,w/2,h/2);s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function roundBody(w,h,d,r,material){const bev=Math.min(.025,d*.16,r*.25);const g=new q.ExtrudeGeometry(roundedShape(w-bev*2,h-bev*2,r),{depth:d-2*bev,bevelEnabled:true,bevelSegments:lowPower?1:3,steps:1,bevelSize:bev,bevelThickness:bev,curveSegments:lowPower?3:6});g.translate(0,0,-(d-2*bev)/2);const mesh=new q.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;return mesh;}
function basic(color){return new q.MeshBasicMaterial({color,toneMapped:false});}
function textureFromCanvas(c){const t=new q.CanvasTexture(c);t.colorSpace=q.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return t;}
function createCanvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}
function rrect(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function screenPlane(w,h,map,z){const m=new q.Mesh(new q.PlaneGeometry(w,h),new q.MeshBasicMaterial({map,toneMapped:false}));m.position.z=z;return m;}
function metal(color,roughness=.38){return new q.MeshStandardMaterial({color,metalness:.72,roughness,envMapIntensity:.7});}
const loadImg=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
function cropTexture(image,sx,sy,sw,sh,W=896,H=512){return textureFromCanvas(createCanvas(W,H,(ctx,w,h)=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(image,sx,sy,sw,sh,0,0,w,h);}));}
function display(w,h,tex,{outer='#24252b',frame=.07,thickness=.11,metallic=false}={}){
 const group=new q.Group();const mat=metallic?metal(outer,.33):new q.MeshStandardMaterial({color:outer,metalness:.2,roughness:.5});
 group.add(roundBody(w,h,thickness,Math.min(.11,w/12),mat));
 group.add(screenPlane(w-frame*2,h-frame*2,tex,thickness/2+.005));
 return group;
}
function generateKeyboard(){return textureFromCanvas(createCanvas(1200,680,(ctx,w,h)=>{
 ctx.fillStyle='#b9bbc1';ctx.fillRect(0,0,w,h);
 rrect(ctx,110,42,980,340,20,'#979aa3');
 const cols=15,rows=5,keyw=56,keyh=54, gap=7;
 for(let row=0;row<rows;row++){for(let i=0;i<cols;i++){
  const x=137+i*(keyw+gap), y=62+row*(keyh+gap);
  rrect(ctx,x,y,keyw,keyh,7,'#24262b');
  ctx.fillStyle='#777b84';ctx.font='10px sans-serif';ctx.textAlign='left';ctx.fillText(String.fromCharCode(65+(row*cols+i)%26),x+8,y+13);
 }}
 rrect(ctx,325,402,550,218,14,'#9396a0');rrect(ctx,329,406,542,210,11,'#babdc4');
 }));}
function editorTexture(image){return textureFromCanvas(createCanvas(1440,900,(ctx,w,h)=>{
 ctx.fillStyle='#15161a';ctx.fillRect(0,0,w,h);ctx.fillStyle='#202126';ctx.fillRect(0,0,w,66);
 ctx.font='700 36px Arial';ctx.fillStyle='#f7f7f5';ctx.fillText('demolab.',31,44);
 ctx.font='18px Arial';ctx.fillStyle='#aaabb5';ctx.fillText('Atlas — Product Launch',255,42);
 rrect(ctx,1240,14,174,38,7,'#4169f5');ctx.fillStyle='#fff';ctx.font='600 17px Arial';ctx.fillText('EXPORT',1288,39);
 ctx.fillStyle='#1d1e23';ctx.fillRect(0,66,235,834);ctx.fillRect(1195,66,245,834);
 ctx.fillStyle='#a7a9b5';ctx.font='600 15px Arial';ctx.fillText('SCENES',28,103);ctx.fillText('PROPERTIES',1221,103);
 for(let i=0;i<3;i++){rrect(ctx,23,126+i*101,188,82,6,i===0?'#344777':'#292b32');ctx.drawImage(image,36,137+i*101,102,60);ctx.font='15px Arial';ctx.fillStyle='#dbdde4';ctx.fillText('0'+(i+1),157,170+i*101);}
 ctx.fillStyle='#c9ccd5';ctx.fillRect(271,104,887,509);ctx.drawImage(image,359,161,712,445);
 ctx.font='14px Arial';ctx.fillStyle='#aaabb5';ctx.fillText('16:9    •    PREVIEW',274,638);
 ['Position','Perspective','Scale','Background','Lighting','Rotation'].forEach((label,i)=>{ctx.font='16px Arial';ctx.fillStyle='#b0b3bd';ctx.fillText(label,1221,158+i*74);rrect(ctx,1220,170+i*74,190,33,5,'#2b2c33');ctx.fillStyle='#626774';ctx.fillRect(1235,185+i*74,154,3);ctx.fillStyle='#7798ff';ctx.beginPath();ctx.arc(1280+i*13,186+i*74,6,0,7);ctx.fill();});
 ctx.fillStyle='#1d1f24';ctx.fillRect(235,674,960,226);ctx.font='600 18px Arial';ctx.fillStyle='#dddde4';ctx.fillText('TIMELINE',257,708);
 for(let i=0;i<3;i++){rrect(ctx,263+i*295,737,280,78,6,i===0?'#3f5583':'#313c50');ctx.drawImage(image,272+i*295,747,95,59);ctx.fillStyle='#d5daeb';ctx.font='15px Arial';ctx.fillText('Scene 0'+(i+1),379+i*295,780);}
 ctx.strokeStyle='#8da4ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(449,723);ctx.lineTo(449,870);ctx.stroke();
 }));}
function initEnvironment(){
 // Procedural neutral photographic environment; geometry and textures are all local, no external model.
 const envCanvas=createCanvas(512,256,(ctx,w,h)=>{
  const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#e1e3e7');grad.addColorStop(.52,'#b3b7c0');grad.addColorStop(.8,'#6d717b');grad.addColorStop(1,'#575b65');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#ffffff';ctx.fillRect(35,35,95,72);ctx.fillStyle='#e2e8fa';ctx.fillRect(290,43,130,38);
 });
 const env=new q.CanvasTexture(envCanvas);env.mapping=q.EquirectangularReflectionMapping;env.colorSpace=q.SRGBColorSpace;
 const pmrem=new q.PMREMGenerator(renderer);const renderTarget=pmrem.fromEquirectangular(env);scene.environment=renderTarget.texture;env.dispose();pmrem.dispose();
 const floor=new q.Mesh(new q.PlaneGeometry(200,200),new q.MeshStandardMaterial({color:'#c6c8ce',roughness:.84,metalness:.015}));floor.rotation.x=-Math.PI/2;floor.position.y=-.12;floor.receiveShadow=true;scene.add(floor);
 const shadowTex=textureFromCanvas(createCanvas(256,256,(ctx,w,h)=>{const g=ctx.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'rgba(24,28,40,.35)');g.addColorStop(.42,'rgba(24,28,40,.17)');g.addColorStop(1,'rgba(24,28,40,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}));
 const shadow=new q.Mesh(new q.PlaneGeometry(8,5),new q.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=-.112;scene.add(shadow);
 const ambient=new q.HemisphereLight('#f0f3ff','#8d919b',2.2);scene.add(ambient);
 const key=new q.DirectionalLight('#fff8ed',3.3);key.position.set(-5,8,7);key.castShadow=!lowPower;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=6;key.shadow.camera.bottom=-5;key.shadow.camera.near=.5;key.shadow.camera.far=25;key.shadow.bias=-.00015;key.shadow.normalBias=.025;scene.add(key);
 const fill=new q.DirectionalLight('#b7c9f8',1.25);fill.position.set(6,5,-2);scene.add(fill);
}
function buildScene(image){
 const atlas=cropTexture(image,0,0,image.naturalWidth,image.naturalHeight,1440,900);
 // Floating browser panel. Thick bevel, aluminium edge and glass inset.
 const floating=display(4.60,2.91,atlas,{outer:'#565a63',frame:.065,thickness:.15,metallic:true});
 // A subtle aluminium back, tiny camera dot and browser lip are geometry.
 const back=roundBody(4.61,2.92,.025,.13,metal('#babdc5',.31));back.position.z=-.09;floating.add(back);
 scene.add(floating);
 // Exploded interface components, cropped from the same Atlas screenshot.
 const exploded=new q.Group();
 const menu=display(1.13,2.76,cropTexture(image,0,0,240,900,360,900),{outer:'#8a8e98',frame:.036,thickness:.08,metallic:true});menu.position.set(-2.01,.04,.5);exploded.add(menu);
 const graph=display(2.94,1.70,cropTexture(image,270,376,770,386,900,460),{outer:'#727783',frame:.05,thickness:.11,metallic:true});graph.position.set(.13,-.31,.65);exploded.add(graph);
 const cards=display(2.96,.68,cropTexture(image,275,208,1126,177,1068,220),{outer:'#9296a0',frame:.035,thickness:.075,metallic:true});cards.position.set(.33,1.00,1.0);exploded.add(cards);
 const recent=display(1.35,1.76,cropTexture(image,1030,376,378,390,400,480),{outer:'#9499a2',frame:.04,thickness:.10,metallic:true});recent.position.set(2.18,-.21,.2);exploded.add(recent);scene.add(exploded);
 // Laptop aluminium geometry, black display bezel and textured keyboard/trackpad.
 const laptop=new q.Group();
 const chassis=roundBody(4.78,2.94,.114,.12,metal('#b9bdc7',.32));chassis.rotation.x=-Math.PI/2;chassis.position.set(0,.085,1.13);laptop.add(chassis);
 const underside=roundBody(4.70,2.85,.055,.11,metal('#8f939c',.4));underside.rotation.x=-Math.PI/2;underside.position.set(0,.025,1.13);laptop.add(underside);
 const keyboard=new q.Mesh(new q.PlaneGeometry(4.56,2.74),new q.MeshBasicMaterial({map:generateKeyboard(),toneMapped:false}));keyboard.rotation.x=-Math.PI/2;keyboard.position.set(0,.146,1.13);laptop.add(keyboard);
 const lid=display(4.75,2.99,atlas,{outer:'#24262b',frame:.105,thickness:.115});lid.position.set(0,1.59,-.34);lid.rotation.x=-.06;laptop.add(lid);
 const lidBack=roundBody(4.77,3.01,.035,.13,metal('#a9aeb9',.33));lidBack.position.set(0,1.59,-.416);lidBack.rotation.x=-.06;laptop.add(lidBack);
 const hinge=new q.Mesh(new q.CylinderGeometry(.065,.065,4.35,18),metal('#8b8e99',.25));hinge.rotation.z=Math.PI/2;hinge.position.set(0,.17,-.28);laptop.add(hinge);
 const camDot=new q.Mesh(new q.CircleGeometry(.019,12),basic('#838b9a'));camDot.position.set(0,3.03,-.182);laptop.add(camDot);scene.add(laptop);
 // Formats in separate aspect ratios, each with a genuine pixel crop (no generated fake UI).
 const formats=new q.Group();
 const wide=display(3.12,1.81,cropTexture(image,0,50,1440,810,1200,675),{outer:'#31333a',frame:.07,thickness:.12});wide.position.set(-2.57,.96,.04);wide.rotation.y=.08;formats.add(wide);
 const portrait=display(1.36,2.42,cropTexture(image,263,85,710,800,550,1000),{outer:'#3b3e45',frame:.06,thickness:.12});portrait.position.set(.02,1.23,.38);portrait.rotation.y=-.04;formats.add(portrait);
 const square=display(2.02,2.02,cropTexture(image,240,100,900,800,800,800),{outer:'#42454b',frame:.06,thickness:.10});square.position.set(2.11,1.07,.08);square.rotation.y=-.07;formats.add(square);scene.add(formats);
 const editor=display(4.9,3.12,editorTexture(image),{outer:'#30333b',frame:.075,thickness:.13,metallic:true});scene.add(editor);
 groups={floating,exploded,laptop,formats,editor};
}
const hidden=[.001,0,1.4,0,0,0,0];
// Pose: [scale, x,y,z, rotX,rotY,rotZ]. Camera: [x,y,z, targetX,targetY,targetZ, FOV].
const stages=[
  {floating:[1,0,1.63,0,-.045,.04,-.015],exploded:hidden,laptop:hidden,formats:hidden,editor:hidden,cam:[.15,2.45,7.40,0,1.52,0,33]},
  {floating:[1,0,1.64,.10,-.08,-.42,-.035],exploded:hidden,laptop:hidden,formats:hidden,editor:hidden,cam:[.55,2.8,7.65,0,1.52,0,34]},
  {floating:[.84,-.15,1.5,-.35,-.06,-.18,-.01],exploded:[.92,.15,1.65,.14,-.07,-.12,-.015],laptop:hidden,formats:hidden,editor:hidden,cam:[1.15,2.74,8.2,0,1.57,0,34]},
  {floating:hidden,exploded:hidden,laptop:[1,0,0,0,0,-.15,0],formats:hidden,editor:hidden,cam:[3.35,3.5,7.4,0,1.30,.16,34]},
  {floating:hidden,exploded:hidden,laptop:[1,0,0,-.2,0,-.07,0],formats:hidden,editor:hidden,cam:[.52,2.38,4.85,0,1.75,-.1,34]},
  {floating:hidden,exploded:hidden,laptop:hidden,formats:[.98,.15,.13,0,0,-.06,0],editor:hidden,cam:[.2,2.8,10.05,0,1.30,0,36]},
  {floating:hidden,exploded:hidden,laptop:hidden,formats:hidden,editor:[1,0,1.65,.12,-.04,.05,-.015],cam:[.15,2.55,7.9,0,1.6,0,34]}
];
function interp(arrA,arrB,t){return arrA.map((v,i)=>lerp(v,arrB[i],t));}
function place(progress){
 const i=Math.min(5,Math.floor(progress));const t=smooth(clamp(progress-i,0,1)),a=stages[i],b=stages[i+1];
 Object.keys(groups).forEach(key=>{
  let p=interp(a[key],b[key],t),scale=p[0]; const g=groups[key];
  g.visible=scale>.025;g.position.set(p[1],p[2],p[3]);g.rotation.set(p[4],p[5],p[6]);g.scale.setScalar(Math.max(scale,.001));
  // Bring the exploded siblings out individually, giving the assembly a real two-axis movement.
  if(key==='exploded'){let spread=clamp(scale/.92,0,1);g.children.forEach((card,idx)=>{const poses=[[-2.01,.04,.5],[.13,-.31,.65],[.33,1.00,1.0],[2.18,-.21,.2]];const pose=poses[idx];card.position.set(pose[0]*(.4+.6*spread),pose[1],pose[2]*spread);});}
 });
 const p=interp(a.cam,b.cam,t);const factor=1+Math.max(0,1.58-camera.aspect)*.52;const parallax=reduced.matches?0:1;
 camera.position.set((p[0]+pointerX*.15*parallax)*factor,(p[1]+pointerY*.10*parallax)*factor,p[2]*factor);camera.fov=p[6];camera.lookAt(p[3],p[4],p[5]);camera.updateProjectionMatrix();renderer.render(scene,camera);
}
function schedule(){if(!frameId && visible && renderer)frameId=requestAnimationFrame(draw);}
function draw(time){frameId=0;if(!visible)return;const dt=Math.min(.05,Math.max(.001,(time-(lastTime||time-16))/1000));lastTime=time;
 if(reduced.matches)current=target;else current+=(target-current)*(1-Math.exp(-dt*7));
 if(Math.abs(target-current)<.001)current=target;
 place(current);
 if(Math.abs(current-target)>.0001)schedule();
}
function resize(){if(!renderer)return;const bounds=area.getBoundingClientRect();const w=Math.max(1,Math.floor(bounds.width)),h=Math.max(1,Math.floor(bounds.height));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();schedule();}
async function init(){
 try {
  if(!canvas||!area)throw new Error('Missing canvas.');
  renderer=new q.WebGLRenderer({canvas,antialias:!lowPower,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,lowPower?1:1.55));renderer.outputColorSpace=q.SRGBColorSpace;renderer.toneMapping=q.NeutralToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=!lowPower;renderer.shadowMap.type=q.PCFSoftShadowMap;
  scene=new q.Scene();scene.background=new q.Color(tint);scene.fog=new q.Fog('#c6c8ce',15,45);
  camera=new q.PerspectiveCamera(33,1,.1,80);
  initEnvironment();
  let image=await loadImg('./landing-assets/atlas.svg');buildScene(image);
  current=target=window.DemoLanding?.progress||0;
  canvas.hidden=false;fallback.style.display='none';
  window.DemoLanding?.rendererReady(true);
  resize();
  new ResizeObserver(resize).observe(area);
  new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(visible)schedule();},{rootMargin:'160px'}).observe(area);
  window.addEventListener('demolab-step',event=>{target=clamp(Number(event.detail.value)||0,0,6);if(event.detail.immediate)current=target;schedule();});
  area.addEventListener('pointermove',ev=>{if(reduced.matches||ev.pointerType==='touch'||lowPower)return;const r=area.getBoundingClientRect();pointerX=clamp((ev.clientX-r.left)/r.width*2-1,-1,1);pointerY=clamp((ev.clientY-r.top)/r.height*2-1,-1,1);schedule();},{passive:true});
  area.addEventListener('pointerleave',()=>{pointerX=pointerY=0;schedule();});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();canvas.hidden=true;fallback.style.display='grid';window.DemoLanding?.rendererReady(false);visible=false;});
  schedule();
 }catch(error){console.warn('DemoLab 3D preview unavailable; using 2D fallback.',error?.message||'Unknown error');canvas.hidden=true;fallback.style.display='grid';window.DemoLanding?.rendererReady(false);}
}
init();

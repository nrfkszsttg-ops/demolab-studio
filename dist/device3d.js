import * as THREE from './landing-assets/three.module.min.js';
let renderer,scene,camera,group,lastDevice,screenTex,screenMat,bodyMat,glassMat,keyMat,screenCanvas,token='',imgToken=0,lastVideoFrame=-1,lastVideoElement=null;
function canvasTexture(fn,w=1000,h=620){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;return t;}
function emptyScreen(ctx,w,h,unfilled=false){ctx.fillStyle='#25282e';ctx.fillRect(0,0,w,h);ctx.fillStyle='#969ca6';ctx.font='600 '+Math.max(14,w*.034)+'px system-ui';ctx.textAlign='center';ctx.fillText(unfilled?(document.documentElement.lang==='en'?'Import media':'Importer un média'):(document.documentElement.lang==='en'?'Media pending':'Média en attente'),w/2,h/2);ctx.textAlign='left';}
function init(){renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.setSize(840,690,false);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(33,840/690,.1,100);camera.position.set(0,.5,7.8);camera.lookAt(0,0,0);scene.add(new THREE.HemisphereLight('#f5f7ff','#838d9e',2.2));let key=new THREE.DirectionalLight('#ffffff',3.2);key.position.set(-4,6,6);scene.add(key);let rim=new THREE.DirectionalLight('#c9d6ff',1.8);rim.position.set(4,2,-3);scene.add(rim);let fill=new THREE.DirectionalLight('#f1ece0',.7);fill.position.set(1,-2,8);scene.add(fill);screenCanvas=document.createElement('canvas');screenCanvas.width=1000;screenCanvas.height=620;emptyScreen(screenCanvas.getContext('2d'),1000,620,true);screenTex=new THREE.CanvasTexture(screenCanvas);screenTex.colorSpace=THREE.SRGBColorSpace;screenTex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());screenMat=new THREE.MeshBasicMaterial({map:screenTex});bodyMat=new THREE.MeshStandardMaterial({color:'#b9bdc5',roughness:.36,metalness:.45});glassMat=new THREE.MeshStandardMaterial({color:'#101218',roughness:.2,metalness:.12});keyMat=new THREE.MeshStandardMaterial({color:'#252933',roughness:.78});}
function box(w,h,d,mat,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);group.add(m);return m;}
function plane(w,h,x,y,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),screenMat);m.position.set(x,y,z);group.add(m);return m;}
function build(type){if(group){group.traverse(o=>{if(o.geometry)o.geometry.dispose()});scene.remove(group);}group=new THREE.Group();scene.add(group);let w=3.25,h=2.05,b=.15;if(type==='phone'){w=1.48;h=2.8;b=.12;}if(type==='tablet'){w=2.8;h=2.2;b=.11;}if(type==='window'||type==='floating')b=.026;if(type==='monitor')b=.14;
box(w,h,b,bodyMat,0,type==='laptop'?.32:0,0);const y=type==='laptop'?.32:0;box(w-.025,h-.025,.025,glassMat,0,y,b/2+.011);const border=type==='floating'||type==='window'?.07:type==='phone'?.12:.16;plane(w-border,h-border*1.1,0,y,b/2+.026);
if(type==='laptop'){const baseY=y-h/2-.055;box(w+.1,.085,1.7,bodyMat,0,baseY,.83);for(let r=0;r<4;r++)for(let c=0;c<11;c++)box(.22,.012,.16,keyMat,(c-5)*.255,baseY+.049,.24+r*.21);box(1.04,.014,.42,glassMat,0,baseY+.049,1.38);box(.6,.026,.13,bodyMat,0,baseY+.005,-.05);}
if(type==='monitor'){box(.25,.65,.14,bodyMat,0,-h/2-.32,-.06);box(1.3,.09,.65,bodyMat,0,-h/2-.69,.02);}
if(type==='phone'){box(.36,.055,.025,glassMat,0,h*.46,b/2+.029);}
lastDevice=type;}
function texture(visual,type){
 const video=visual?.kind==='video'?visual.element:null;
 const vertical=type==='phone',w=vertical?540:1000,h=vertical?1000:620;
 const ctx=screenCanvas.getContext('2d');
 if(screenCanvas.width!==w||screenCanvas.height!==h){screenCanvas.width=w;screenCanvas.height=h;token='';lastVideoFrame=-1;}
 if(video&&video.readyState>=2&&!video.seeking){
   const t='video:'+String(visual.id||'')+'|'+type;
   if(t!==token||lastVideoElement!==video||lastVideoFrame!==video.currentTime){
     ++imgToken;token=t;lastVideoElement=video;lastVideoFrame=video.currentTime;
     const r=Math.min(w/video.videoWidth,h/video.videoHeight);
     ctx.fillStyle='#15171a';ctx.fillRect(0,0,w,h);
     ctx.drawImage(video,(w-video.videoWidth*r)/2,(h-video.videoHeight*r)/2,video.videoWidth*r,video.videoHeight*r);
     screenTex.needsUpdate=true;
   }
   return;
 }
 const url=visual?.kind==='image'?visual.url:visual?.posterUrl;
 const missing=!visual||visual.kind==='missing'||(visual?.kind==='video'&&!url);
 const t=(url||((missing?'missing:':'default:')+String(visual?.id||'')))+'|'+type+'|'+!!visual?.unfilled;
 if(t===token)return;token=t;const serial=++imgToken;lastVideoFrame=-1;lastVideoElement=null;
 if(visual?.kind==='image'&&visual.element?.naturalWidth){const im=visual.element,r=Math.min(w/im.naturalWidth,h/im.naturalHeight);ctx.fillStyle='#16171b';ctx.fillRect(0,0,w,h);ctx.drawImage(im,(w-im.naturalWidth*r)/2,(h-im.naturalHeight*r)/2,im.naturalWidth*r,im.naturalHeight*r);screenTex.needsUpdate=true;return;}
 if(!url){emptyScreen(ctx,w,h,!visual||!!visual.unfilled);screenTex.needsUpdate=true;return;}

 ctx.fillStyle='#15171a';ctx.fillRect(0,0,w,h);screenTex.needsUpdate=true;
 const im=new Image();im.onload=()=>{if(serial!==imgToken)return;const r=Math.min(w/im.width,h/im.height);ctx.fillStyle='#16171b';ctx.fillRect(0,0,w,h);ctx.drawImage(im,(w-im.width*r)/2,(h-im.height*r)/2,im.width*r,im.height*r);screenTex.needsUpdate=true;if(window.draw)window.draw()};im.src=url;
}
try{init();window.demolabRenderDevice=function(s,pose,t,visual){if(lastDevice!==s.device)build(s.device);texture(visual===undefined?(s.image?{kind:'image',url:s.image}:null):visual,s.device);bodyMat.color.set(s.deviceColor||'#b9bdc5');group.rotation.set((s.tilt||0)*Math.PI/180*.6,-.23*Math.sin((t/s.duration)*Math.PI)-.12,pose.rot*.78);camera.position.set(0,s.device==='laptop'?1.25:.35,7.5);camera.fov=33+(100-(s.perspective||100))*.08;camera.updateProjectionMatrix();camera.lookAt(0,0,0);renderer.toneMappingExposure=.62+(s.light||75)/100*.8;renderer.render(scene,camera);return renderer.domElement;};document.documentElement.dataset.webgl='true';renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();document.documentElement.dataset.webgl='fallback';window.demolabRenderDevice=null;if(window.draw)window.draw();});if(window.draw)window.draw();}catch(e){document.documentElement.dataset.webgl='fallback';console.warn('DemoLab 3D fallback:',e.message);}

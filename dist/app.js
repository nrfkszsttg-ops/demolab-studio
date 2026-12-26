'use strict';
if(!window.DemoLabCloud?.isAdmitted?.())throw new Error('Authenticated workspace required.');
const $=id=>document.getElementById(id);
const icons={folder:'<path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .6-1 1-1 2m0 3h.01"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 17 6-5 4 4 3-3 5 4"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',ratio:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M8 5v14m8-14v14"/>',expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',skipback:'<path d="M5 5v14m14-14-12 7 12 7z"/>',play:'<path d="m8 4 13 8-13 8z"/>',pause:'<path d="M8 4h3v16H8zm6 0h3v16h-3z"/>',skip:'<path d="M19 5v14M5 5l12 7-12 7z"/>',repeat:'<path d="M4 7h15l-4-4m4 4-4 4M20 17H5l4-4m-4 4 4 4"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16m10-16v16M3 10h4m10 0h4M3 15h4m10 0h4"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',text:'<path d="M4 5h16M12 5v14m-4 0h8M4 5v3m16-3v3"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',copy:'<rect x="7" y="7" width="14" height="14" rx="2"/><path d="M17 7V3H3v14h4"/>',trash:'<path d="M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15M10 10v7m4-7v7"/>',move:'<path d="M12 2v20M2 12h20m-13-7 3-3 3 3M5 9l-3 3 3 3m14-6 3 3-3 3m-13 4 3 3 3-3"/>',palette:'<circle cx="12" cy="12" r="9"/><path d="M7 10h.01m3-4h.01m5 1h.01m3 5h.01M7 15c2-3 6-1 5 2"/>',monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-4 0h8"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',animation:'<path d="m3 20 5-7 5 3 7-11m-5 0h5v5"/>',undo:'<path d="m8 5-5 5 5 5M3 10h10a6 6 0 0 1 6 6v3"/>',redo:'<path d="m16 5 5 5-5 5m5-5H11a6 6 0 0 0-6 6v3"/>',up:'<path d="m6 14 6-6 6 6"/>',down:'<path d="m6 10 6 6 6-6"/>',scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/>',volume:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9a4 4 0 0 1 0 6"/>',settings:'<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>'};
Object.assign(icons,{swap:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',restore:'<path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/>',spark:'<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>'});

const ico=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[n]||icons.layers)+'</svg>';
function iconsIn(el=document){el.querySelectorAll('[data-icon]').forEach(x=>{if(!x.querySelector('svg'))x.insertAdjacentHTML('afterbegin',ico(x.dataset.icon));});}
const EN=localStorage.getItem('demolab-lang')==='en';
const storage=window.DemoLabStorage;if(!storage)throw new Error('Authenticated storage required.');
const tr=(a,b)=>EN?b:a;
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const colors=['#142331','#26272b','#f2f2ef','#1a263e','#353a31','#c5c7cc','#263437','#5e5045'];
const presets=[
 {name:'Product Launch',bg:'#142331',device:'laptop',motion:'orbit'},
 {name:'Cinematic Black',bg:'#16171a',device:'monitor',motion:'push'},
 {name:'Minimal White',bg:'#f2f2ef',device:'window',motion:'slide'},
 {name:'Floating Interface',bg:'#243845',device:'floating',motion:'orbit'},
 {name:'Mobile Showcase',bg:'#c5c7cc',device:'phone',motion:'orbit'},
 {name:'Desktop Experience',bg:'#1a263e',device:'monitor',motion:'push'},
 {name:'Social Vertical',bg:'#343a32',device:'phone',motion:'slide'},
 {name:'Dynamic Zoom',bg:'#20262f',device:'window',motion:'zoom'},
 {name:'Aluminium Studio',bg:'#b5b8bc',device:'laptop',motion:'orbit'},
 {name:'Website Reveal',bg:'#263437',device:'window',motion:'slide'},
 {name:'Feature Highlight',bg:'#2e333d',device:'tablet',motion:'zoom'},
 {name:'Elegant Presentation',bg:'#5e5045',device:'laptop',motion:'push'}
];
const def=(p=presets[0])=>({id:uid(),name:p.name,title:'',subtitle:'',badge:'',duration:6,bg:p.bg,device:p.device,motion:p.motion,scale:100,x:0,y:0,rotation:-5,tilt:9,depth:30,perspective:100,opacity:100,shadow:65,light:75,deviceColor:'#b9bdc5',border:8,curve:'ease',image:null,mediaId:null,mediaKind:null,mediaName:null,mediaDuration:null,cloudAssetId:null,videoStart:0,videoMuted:true,transition:'fade',keyframes:[],audio:false,textOnly:false,brandName:'',brandColor:'',brandSecondary:'',brandLogoId:null,brandEnabled:false});
function defaults(){return [{...def(presets[2]),name:tr('Nouvelle scène','New scene'),bg:'#16171a',device:'window',motion:'orbit'}];}
const STORE='demolab-projects-v1';
let projects;try{projects=JSON.parse(storage.getItem(STORE)||'[]');if(!Array.isArray(projects))projects=[];}catch{projects=[];}
const params=new URLSearchParams(location.search);
let project=projects.find(p=>p.id===(params.get('project')||storage.getItem('demolab-current'))&&!p.trashed);
if(!project){project={id:uid(),name:tr('Nouveau projet','New project'),format:'16:9',scenes:defaults(),updatedAt:Date.now(),favorite:false,trashed:false};projects.push(project);}
if(!Array.isArray(project.scenes)||!project.scenes.length)project.scenes=defaults();
project.scenes=project.scenes.map(s=>({...def(),...s,id:s.id||uid()}));
if(!Array.isArray(project.clipTrash))project.clipTrash=[];
if(!project.brandAssets||typeof project.brandAssets!=='object'||Array.isArray(project.brandAssets))project.brandAssets={};
project.clipTrash=project.clipTrash.filter(x=>x&&x.scene&&typeof x.scene.id==='string'&&typeof x.id==='string');
let selected=0,tab='scenes',panel='design',current=0,playing=false,loop=false,zoom=1,last=0,undoStack=[],redoStack=[],saveTimer=0,media=[],toastTimer=0;
try{media=JSON.parse(storage.getItem('demolab-media-v1')||'[]').map(m=>({...m,url:m.url||m.data,data:m.data||m.url,legacy:true}))}catch{}
if(!Array.isArray(media))media=[];
if(['16:9','9:16','1:1'].includes(params.get('format')))project.format=params.get('format');
if(params.has('template')){const t=params.get('template');const idx=presets.findIndex((p,i)=>String(i+1)===t||p.name.toLowerCase().replaceAll(' ','-')===t||p.name===t);if(idx>=0){project.scenes=[def(presets[idx])];project.name=presets[idx].name;if(idx===4||idx===6)project.format='9:16';if(idx===10)project.format='1:1';if(location.protocol!=='file:')history.replaceState(null,'','editor.html?project='+encodeURIComponent(project.id));}}
/* Media objects are session-only. Scene JSON persists stable IDs, never object URLs. */
let mediaBusy=false,mediaReady=false,cloudAvailable=false,activeVideo=null,activeMediaId=null,videoPlayPending=false,mediaStatus='',currentVisual=null;
const pendingMedia=new Map(),sessionUrls=new Map();
const localAsset=scene=>scene.mediaId?media.find(m=>m.id===scene.mediaId&&!m.legacy):null;
function safeUrl(blob){return blob instanceof Blob?URL.createObjectURL(blob):null;}
function registerMeta(meta){
  const found=media.find(m=>m.id===meta.id&&!m.legacy);
  if(found){if(found.posterUrl)URL.revokeObjectURL(found.posterUrl);Object.assign(found,meta,{posterUrl:safeUrl(meta.poster)});return found;}
  const entry={...meta,posterUrl:safeUrl(meta.poster),legacy:false};media.push(entry);return entry;
}
function revokeMediaSession(){
  stopActiveVideo(true);for(const url of sessionUrls.values())URL.revokeObjectURL(url);
  for(const m of media)if(m.posterUrl)URL.revokeObjectURL(m.posterUrl);
  sessionUrls.clear();
}
window.addEventListener('pagehide',e=>{if(!e.persisted)revokeMediaSession();else stopActiveVideo();});
async function hydrateMedia(){
  try{
    if(!window.DemoLabMedia)throw new Error('Local media module missing');
    const rows=await window.DemoLabMedia.list();rows.forEach(registerMeta);
    if(window.DemoLabCloud?.getSession){try{cloudAvailable=!!(await window.DemoLabCloud.getSession());}catch{cloudAvailable=false;}}
  }catch(error){console.warn('DemoLab local media unavailable:',error?.message);}
  finally{mediaReady=true;renderLeft();renderInspector();renderTimeline();draw();}
}
function getUrl(asset){
  if(sessionUrls.has(asset.id))return sessionUrls.get(asset.id);
  if(pendingMedia.has(asset.id))return null;
  pendingMedia.set(asset.id,window.DemoLabMedia.get(asset.id).then(record=>{
    const blob=record?.blob||record;
    if(!(blob instanceof Blob)){asset.missing=true;return;}
    sessionUrls.set(asset.id,URL.createObjectURL(blob));
  }).catch(()=>{asset.missing=true;}).finally(()=>{pendingMedia.delete(asset.id);draw();}));
  return null;
}
function stopActiveVideo(dispose=false){
  if(activeVideo){activeVideo.pause();if(dispose){activeVideo.removeAttribute('src');activeVideo.load();activeVideo.remove();activeVideo=null;activeMediaId=null;videoPlayPending=false;}}
}
function videoFor(asset,url){
  if(activeVideo&&activeMediaId===asset.id)return activeVideo;
  stopActiveVideo(true);
  const el=document.createElement('video');el.preload='auto';el.muted=true;el.playsInline=true;el.setAttribute('playsinline','');
  el.className='decoder-media';el.setAttribute('aria-hidden','true');el.disablePictureInPicture=true;
  const refresh=()=>{if(activeVideo===el&&!playing)draw();};
  ['loadeddata','seeked','canplay','error'].forEach(event=>el.addEventListener(event,refresh));
  activeVideo=el;activeMediaId=asset.id;document.body.appendChild(el);el.src=url;el.load();return el;
}
function brandLogoSource(s){
 const value=s.brandLogoId&&project.brandAssets?.[s.brandLogoId];
 return typeof value==='string'&&/^data:image\/png;base64,/.test(value)?value:null;
}
function hasVisibleText(s){return [s.title,s.subtitle,s.badge].some(v=>typeof v==='string'&&v.trim());}
function getSceneExportIssue(s){
 if(!s)return tr('Aucune scène sélectionnée.','No scene selected.');
 if(s.brandEnabled&&s.brandLogoId&&!brandLogoSource(s))return tr('Le logo de cette scène manque sur cet appareil. Réappliquez votre identité visuelle.','This scene’s logo is missing on this device. Reapply your brand identity.');
 if(s.textOnly){if(!hasVisibleText(s)&&!(s.brandEnabled&&(String(s.brandName||'').trim()||brandLogoSource(s))))return tr('Ajoutez un texte à la scène textuelle.','Add text to the text-only scene.');return null;}
 if(!s.mediaId&&!s.image)return tr('Importez une image ou vidéo, ou activez « Texte uniquement ».','Import an image or video, or enable “Text only”.');
 return null;
}
function getProjectExportIssue(){
 for(let i=0;i<project.scenes.length;i++){const issue=getSceneExportIssue(project.scenes[i]);if(issue)return tr('Scène ','Scene ')+(i+1)+' · '+issue;}return null;
}
async function prepareBrandAssets(scenes=project.scenes){
 const values=[...new Set(scenes.filter(s=>s.brandEnabled&&s.brandLogoId).map(s=>brandLogoSource(s)))];
 if(values.includes(null))throw new Error(tr('Un logo est introuvable.','A logo is missing.'));
 for(const value of values){let im=images.get(value);if(!im||!im.complete||!im.naturalWidth){im=new Image();im.src=value;await im.decode();if(!im.naturalWidth)throw Error(tr('Logo illisible.','Unreadable logo.'));images.set(value,im);}}
}
function sourceFrame(s,local){
  if(s.textOnly){stopActiveVideo(true);mediaStatus=tr('Texte uniquement','Text only');return getSceneExportIssue(s)?{kind:'missing',unfilled:true,textOnly:true,id:s.id}:{kind:'text-only',id:s.id};}
  if(!s.mediaId){
    stopActiveVideo(true);
    mediaStatus=s.image?'':tr('Importer un média','Import media');
    return s.image?{kind:'image',url:s.image}:{kind:'missing',unfilled:true,id:'empty:'+s.id};
  }
  const asset=localAsset(s);
  if(!asset||asset.missing){
    stopActiveVideo(true);
    mediaStatus=mediaReady?tr('Média non disponible sur cet appareil','Media unavailable on this device'):tr('Chargement du média local','Loading local media');
    return {kind:'missing',id:s.mediaId};
  }
  const url=getUrl(asset);
  if(!url){
    stopActiveVideo(true);
    mediaStatus=tr('Chargement du média local','Loading local media');
    return {kind:'missing',id:asset.id,posterUrl:asset.posterUrl};
  }
  if(asset.kind!=='video'){
    stopActiveVideo(true);mediaStatus=tr('Image locale','Local image');return {kind:'image',url,id:asset.id};
  }
  const v=videoFor(asset,url);
  if(v.error){v.pause();mediaStatus=tr('Image fixe · vidéo non décodable','Still frame · video cannot be decoded');return {kind:'missing',id:asset.id,posterUrl:asset.posterUrl};}
  const duration=isFinite(v.duration)&&v.duration>0?v.duration:Number(asset.duration||s.mediaDuration||0);
  const desired=clamp(Number(s.videoStart||0)+local,0,Math.max(0,duration-.025));
  const shouldPlay=playing&&local<s.duration-.025&&desired<duration-.05;
  v.muted=s.videoMuted!==false;v.playbackRate=1;
  if(v.readyState>=1){
    const drift=Math.abs(v.currentTime-desired);
    // Pause on scrubbing; only seek once a new target is needed. During playback
    // use decoded real-time video, correcting drift against the animation clock.
    if(drift>(shouldPlay?.22:.045)&&!v.seeking){try{v.currentTime=desired;}catch{}}
    if(shouldPlay&&!v.seeking&&v.readyState>=2&&v.paused&&!videoPlayPending){
      videoPlayPending=true;v.play().catch(()=>{if(!v.muted){v.muted=true;s.videoMuted=true;toast(tr('Le navigateur a bloqué le son : aperçu muet.','The browser blocked audio: muted preview.'));}if(activeVideo===v&&playing){try{v.currentTime=desired;}catch{}}}).finally(()=>{videoPlayPending=false;});
    }
    else if(!shouldPlay&&!v.paused)v.pause();
  }
  const frameReady=v.readyState>=2&&!v.seeking&&(shouldPlay||Math.abs(v.currentTime-desired)<.08);
  if(!frameReady){mediaStatus=tr('Image fixe · mise à jour de la vidéo','Still frame · updating video');return {kind:'missing',id:asset.id,posterUrl:asset.posterUrl};}
  mediaStatus=(v.muted?tr('Vidéo locale · muette','Local video · muted'):tr('Vidéo locale · son source','Local video · source audio'));
  return {kind:'video',element:v,id:asset.id,posterUrl:asset.posterUrl,width:v.videoWidth,height:v.videoHeight};
}
function previewThumb(m){return m.posterUrl||m.url||m.data||null;}
function cloudEligible(m){return !!(m?.size&&m.size<=25*1024*1024&&['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'].includes(m.type));}
function seconds(n){return Number(n||0).toFixed(1).replace(/\.0$/,'');}
function mediaCard(m,i){
  const thumbnail=previewThumb(m),video=m.kind==='video';
  const picture=thumbnail?'<img alt="" src="'+escapeHtml(thumbnail)+'">':'<div class="demo-media">'+ico(video?'film':'image')+'</div>';
  const duration=video?' <span class="media-duration">'+clock(Number(m.duration)||0)+'</span>':'';
  const cloud=m.cloudAssetId?'<span class="cloud-ready" title="'+tr('Copie distante confirmée','Cloud copy confirmed')+'">'+tr('Cloud','Cloud')+'</span>':'';
  const upload=!m.legacy&&cloudAvailable&&cloudEligible(m)&&window.DemoLabCloud?.uploadAsset?'<button class="media-action" data-upload-media="'+i+'" title="'+tr('Envoyer une copie vers votre compte','Upload a copy to your account')+'">'+(m.cloudAssetId?tr('Copie cloud','Cloud copy'):tr('Sauvegarder cloud','Cloud backup'))+'</button>':'';
  return '<article class="media-tile"><button class="media-card" data-media="'+i+'" title="'+escapeHtml(m.name)+'"><div class="media-thumb">'+picture+duration+'</div><span class="media-filename">'+escapeHtml(m.name)+'</span><span class="media-kind">'+(video?tr('Vidéo','Video'):tr('Image','Image'))+' · '+formatBytes(m.size)+'</span></button><div class="media-tile-actions">'+cloud+upload+'</div></article>';
}
function formatBytes(n){return !n?'':(n>=1024*1024?(n/(1024*1024)).toFixed(1)+' '+tr('Mo','MB'):Math.ceil(n/1024)+' '+tr('Ko','KB'));}
function clearSceneMedia(s){Object.assign(s,{image:null,mediaId:null,mediaKind:null,mediaName:null,mediaDuration:null,cloudAssetId:null,videoStart:0,videoMuted:true});}
function applyMedia(m,s=currentScene()){
  clearSceneMedia(s);s.textOnly=false;
  if(m.legacy){s.image=m.url||m.data||null;return;}
  s.mediaId=m.id;s.mediaKind=m.kind;s.mediaName=m.name;s.cloudAssetId=m.cloudAssetId||null;
  s.mediaDuration=m.kind==='video'?Number(m.duration)||0:null;
  if(m.kind==='video'){s.duration=Math.max(.1,Number(m.duration)||.1);s.videoStart=0;}
}
function selectMedia(m){
  if(!m)return;stopActiveVideo(true);checkpoint();applyMedia(m);
  current=offset(selected);renderAll();save();
}
function mediaInspector(s){
  if(!s.mediaId)return '';
  const m=localAsset(s),kind=s.mediaKind||m?.kind||'image',missing=!m||m.missing;
  let info='<div class="media-detail"><span>'+ico(kind==='video'?'film':'image')+'</span><div><b>'+escapeHtml(s.mediaName||m?.name||tr('Média','Media'))+'</b><small>'+escapeHtml(missing?tr('Non disponible sur cet appareil','Unavailable on this device'):kind==='video'?tr('Vidéo locale','Local video')+' · '+clock(m.duration):tr('Image locale','Local image'))+'</small></div></div>';
  if(kind==='video'){
    info+='<p class="muted">'+tr('La lecture suit la tête de lecture. Ajustez le début et la durée dans Animation.','Playback follows the timeline. Adjust the start and duration in Motion.')+'</p><label class="source-audio"><input id="videoSound" type="checkbox" '+(s.videoMuted===false?'checked':'')+'>'+tr('Activer le son de la vidéo','Play source audio')+'</label>';
  }
  if(s.cloudAssetId&&missing&&cloudAvailable)info+='<button class="dashed" id="restoreMedia"> '+tr('Restaurer la copie cloud','Restore cloud copy')+'</button>';
  else if(m&&!m.legacy&&cloudAvailable&&cloudEligible(m)&&window.DemoLabCloud?.uploadAsset)info+='<button class="dashed" id="backupMedia" '+(s.cloudAssetId?'disabled':'')+'>'+ (s.cloudAssetId?tr('Copie cloud enregistrée','Cloud copy saved'):tr('Sauvegarder au cloud','Back up to cloud'))+'</button>';
  if(m&&!m.cloudAssetId&&cloudAvailable&&!cloudEligible(m))info+='<p class="muted">'+tr('La sauvegarde cloud accepte certains formats jusqu’à 25 Mo. Le fichier reste enregistré localement.','Cloud backup supports selected formats up to 25 MB. This file remains stored locally.')+'</p>';
  info+='<button class="secondary media-remove" id="detachMedia" data-icon="x">'+tr('Retirer de la scène','Detach from scene')+'</button>';
  return group('image',tr('Média de la scène','Scene media'),info);
}
function getCloudId(answer){
  if(typeof answer==='string')return answer;
  return answer?.assetId||answer?.id||null;
}
async function cloudBackup(m){
  if(!m||m.legacy||m.cloudAssetId||mediaBusy)return;
  if(!cloudAvailable||!cloudEligible(m)){toast(tr('Compte vérifié et fichier compatible de 25 Mo maximum requis.','A verified account and supported file up to 25 MB required.'));return;}
  if(!window.DemoLabCloud?.uploadAsset){toast(tr('Cloud indisponible. Le fichier reste local.','Cloud unavailable. File stays local.'));return;}
  const confirmed=window.confirm(tr('Envoyer « '+m.name+' » vers le stockage de votre compte ? Le fichier restera aussi sur cet appareil.','Upload “'+m.name+'” to your account storage? The file will also remain on this device.'));
  if(!confirmed)return;
  mediaBusy=true;
  try{
    const record=await window.DemoLabMedia.get(m.id);if(!record?.blob)throw new Error('Missing local asset');
    const file=new File([record.blob],m.name,{type:m.type||record.blob.type});
    const result=await window.DemoLabCloud.uploadAsset(file),cloudId=getCloudId(result);if(!cloudId)throw new Error('Upload not confirmed');
    const updated=await window.DemoLabMedia.update(m.id,{cloudAssetId:cloudId});
    m.cloudAssetId=cloudId;if(updated)Object.assign(m,updated);
    projects.forEach(p=>{p.scenes?.forEach(s=>{if(s.mediaId===m.id)s.cloudAssetId=cloudId;});p.clipTrash?.forEach(x=>{if(x.scene?.mediaId===m.id)x.scene.cloudAssetId=cloudId;});});
    save();renderAll();toast(tr('Copie cloud confirmée.','Cloud copy confirmed.'));
  }catch(error){console.warn('Media upload failed:',error?.message);toast(tr('Impossible d’envoyer la copie. Le fichier local est conservé.','Cloud upload failed. Local file retained.'));}
  finally{mediaBusy=false;}
}
async function cloudRestore(s){
  if(!s.cloudAssetId||mediaBusy||!window.DemoLabCloud?.downloadAsset||!cloudAvailable){toast(tr('Restauration cloud indisponible.','Cloud restore unavailable.'));return;}
  mediaBusy=true;
  try{
    const response=await window.DemoLabCloud.downloadAsset(s.cloudAssetId);
    const blob=response instanceof Blob?response:response instanceof Response?await response.blob():response?.blob;
    if(!(blob instanceof Blob))throw new Error('Cloud asset not returned');
    const f=new File([blob],s.mediaName||'Media',{type:blob.type});
    const meta=await inspectAsset(f,s.mediaKind);
    const row=await window.DemoLabMedia.put(f,{...meta,id:s.mediaId,cloudAssetId:s.cloudAssetId});
    registerMeta(row);renderAll();toast(tr('Média restauré sur cet appareil.','Media restored to this device.'));
  }catch(error){console.warn('Media restore failed:',error?.message);toast(tr('Impossible de restaurer le média.','Could not restore the media.'));}
  finally{mediaBusy=false;}
}
function decodeKind(file,hint){
  const name=String(file.name||'').toLowerCase(),type=String(file.type||'').toLowerCase();
  if(hint==='video'||type.startsWith('video/')||/\.(mp4|webm|mov)$/.test(name))return 'video';
  if(hint==='image'||type.startsWith('image/')||/\.(jpe?g|png|gif|webp|svg|bmp|avif|heic|heif)$/.test(name))return 'image';
  return null;
}
function mimeOf(file,kind){
  if(file.type&&file.type!=='application/octet-stream')return file.type;
  const name=String(file.name||'').toLowerCase();
  if(kind==='video'){if(name.endsWith('.webm'))return 'video/webm';if(name.endsWith('.mov'))return 'video/quicktime';return 'video/mp4';}
  return file.type||'image/jpeg';
}
function waitMedia(el,event,timeout=14000){
  return new Promise((resolve,reject)=>{
    const done=()=>{clearTimeout(timer);el.removeEventListener(event,ok);el.removeEventListener('error',bad);};
    const ok=()=>{done();resolve();},bad=()=>{done();reject(new Error('Decode failed'));};
    const timer=setTimeout(()=>{done();reject(new Error('Decode timeout'));},timeout);
    el.addEventListener(event,ok,{once:true});el.addEventListener('error',bad,{once:true});
  });
}
async function posterFor(source,width,height){
  const c=document.createElement('canvas'),scale=Math.min(1,420/Math.max(width,height));
  c.width=Math.max(1,Math.round(width*scale));c.height=Math.max(1,Math.round(height*scale));
  const context=c.getContext('2d');context.fillStyle='#15171a';context.fillRect(0,0,c.width,c.height);context.drawImage(source,0,0,c.width,c.height);
  return new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.78));
}
async function inspectAsset(file,hint){
  const kind=decodeKind(file,hint);
  if(!kind)throw new Error('Unsupported file');
  const max=(kind==='video'?100:20)*1024*1024;
  if(file.size>max||file.size<1)throw new Error('File limit');
  const type=mimeOf(file,kind),url=URL.createObjectURL(file.type===type?file:file.slice(0,file.size,type));
  let el;
  try{
    if(kind==='video'){
      el=document.createElement('video');el.preload='auto';el.muted=true;el.playsInline=true;el.className='decoder-media';el.setAttribute('aria-hidden','true');document.body.appendChild(el);
      const loaded=waitMedia(el,'loadeddata');el.src=url;el.load();await loaded;
      if(!(el.videoWidth>0&&el.videoHeight>0&&Number.isFinite(el.duration)&&el.duration>0))throw new Error('Unsupported or streaming video');
      return {name:file.name||'Video',type,kind,width:el.videoWidth,height:el.videoHeight,duration:el.duration,poster:await posterFor(el,el.videoWidth,el.videoHeight)};
    }
    el=new Image();const loaded=waitMedia(el,'load');el.src=url;await loaded;
    if(!el.naturalWidth||!el.naturalHeight)throw new Error('Unreadable image');
    return {name:file.name||'Image',type,kind,width:el.naturalWidth,height:el.naturalHeight,poster:await posterFor(el,el.naturalWidth,el.naturalHeight)};
  }finally{if(el instanceof HTMLVideoElement){el.pause();el.removeAttribute('src');el.load();el.remove();}URL.revokeObjectURL(url);}
}

const currentScene=()=>project.scenes[selected]||project.scenes[0];
const length=()=>project.scenes.reduce((n,s)=>n+Number(s.duration||6),0);
const offset=i=>project.scenes.slice(0,i).reduce((n,s)=>n+Number(s.duration||6),0);
function snap(){return JSON.stringify(project);}
function checkpoint(){undoStack.push(snap());if(undoStack.length>40)undoStack.shift();redoStack=[];}
function restore(data){const old=project.id,saved=JSON.parse(data);Object.assign(project,saved);project.id=old;project.clipTrash=Array.isArray(saved.clipTrash)?saved.clipTrash:[];project.brandAssets=saved.brandAssets&&typeof saved.brandAssets==='object'?saved.brandAssets:{};selected=clamp(selected,0,project.scenes.length-1);current=clamp(current,0,length());renderAll();save();}
function save(){try{project.updatedAt=Date.now();storage.setItem(STORE,JSON.stringify(projects));storage.setItem('demolab-current',project.id);storage.setItem('demolab-media-v1',JSON.stringify(media.filter(m=>m.legacy).map(({url,data,legacy,...m})=>({...m,data:url||data}))));document.querySelector('.local-status').innerHTML='<i></i>'+tr(' Enregistré localement',' Saved locally');}catch{document.querySelector('.local-status').textContent=tr('Stockage local saturé','Local storage full');toast(tr('Sauvegarde locale impossible : exportez le projet JSON.','Local storage full: export your project JSON.'));}}
function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(save,400);}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800);}
function clock(t){t=Math.floor(t);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
function modal(title,body){$('modalContent').innerHTML='<h2>'+escapeHtml(title)+'</h2>'+body;iconsIn($('modalContent'));$('modal').showModal();}
$('modalClose').onclick=()=>$('modal').close();
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').close()});
function selectScene(i,seek=true){selected=clamp(i,0,project.scenes.length-1);if(seek)current=offset(selected);renderAll();}
function addScene(){checkpoint();project.scenes.push({...def(presets[2]),name:tr('Nouvelle scène','New scene')});selectScene(project.scenes.length-1);save();toast(tr('Scène ajoutée','Scene added'));}
const cloneScene=s=>JSON.parse(JSON.stringify(s));
function duplicate(){checkpoint();project.scenes.splice(selected+1,0,{...cloneScene(currentScene()),id:uid(),name:currentScene().name+' · '+tr('Copie','Copy')});selectScene(selected+1);save();}
function stopEditingPlayback(){if(playing){playing=false;updatePlay()}stopActiveVideo(true);}
function remove(){trashScene(selected);}
function trashScene(index){
 if(index<0||index>=project.scenes.length)return;
 if(project.scenes.length<2){toast(tr('Gardez au moins une scène. Ajoutez-en une avant de retirer celle-ci.','Keep at least one scene. Add another before removing this one.'));return;}
 if(project.clipTrash.length>=80){toast(tr('La corbeille contient 80 scènes. Restaurez-en avant d’en retirer davantage.','Trash contains 80 scenes. Restore some before removing more.'));return;}
 stopEditingPlayback();checkpoint();const s=project.scenes[index],entry={id:uid(),scene:cloneScene(s),index,previousId:project.scenes[index-1]?.id||null,nextId:project.scenes[index+1]?.id||null,deletedAt:Date.now()};
 project.clipTrash.push(entry);project.scenes.splice(index,1);
 selectScene(Math.min(index,project.scenes.length-1));save();
 toast(tr('Séquence placée dans la corbeille du montage.','Sequence moved to timeline trash.'));
}
function restoreTrashEntry(entry){
 if(project.scenes.some(s=>s.id===entry.scene.id))return null;
 const next=entry.nextId?project.scenes.findIndex(s=>s.id===entry.nextId):-1;
 const prev=entry.previousId?project.scenes.findIndex(s=>s.id===entry.previousId):-1;
 let index=next>=0?next:prev>=0?prev+1:clamp(Number(entry.index)||0,0,project.scenes.length);
 project.scenes.splice(index,0,cloneScene(entry.scene));
 project.clipTrash=project.clipTrash.filter(x=>x.id!==entry.id);
 return index;
}
function restoreTrash(id){
 const entry=project.clipTrash.find(x=>x.id===id);if(!entry)return;
 if(project.scenes.some(s=>s.id===entry.scene.id)){toast(tr('Cette séquence est déjà présente.','This sequence already exists.'));return;}
 stopEditingPlayback();checkpoint();const index=restoreTrashEntry(entry);selectScene(index);save();
 if($('modal').open)$('modal').close();toast(tr('Séquence restaurée près de sa position d’origine.','Sequence restored near its original position.'));
}
function restoreAllTrash(){
 const entries=project.clipTrash.slice().reverse().filter(e=>!project.scenes.some(s=>s.id===e.scene.id));if(!entries.length)return;
 stopEditingPlayback();checkpoint();let count=0,lastId=null;for(const entry of entries){if(restoreTrashEntry(entry)!==null){count++;lastId=entry.scene.id}}
 selectScene(Math.max(0,project.scenes.findIndex(s=>s.id===lastId)));save();
 if($('modal').open)$('modal').close();toast(count+' '+tr('séquence(s) restaurée(s).','sequence(s) restored.'));
}
function trashModal(){
 const entries=project.clipTrash.slice().reverse();
 const rows=entries.map(e=>'<article class="clip-recovery-row">'+thumb(e.scene)+'<div class="clip-recovery-info"><b>'+escapeHtml(e.scene.name||tr('Séquence','Sequence'))+'</b><small>'+tr('Position d’origine','Original position')+' '+(Number(e.index)+1)+' · '+seconds(e.scene.duration)+' s'+(e.scene.mediaName?' · '+escapeHtml(e.scene.mediaName):'')+'</small></div><button class="secondary" data-restore-clip="'+escapeHtml(e.id)+'" data-icon="restore">'+tr('Restaurer','Restore')+'</button></article>').join('');
 modal(tr('Corbeille du montage','Timeline trash'),'<p>'+tr('Retirez des séquences sans perdre leur composition. Les fichiers sources et leurs copies cloud ne sont jamais supprimés ici.','Remove sequences without losing their compositions. Source files and cloud copies are never deleted here.')+'</p><div class="trash-summary"><span>'+entries.length+' '+tr('séquence(s) récupérable(s)','recoverable sequence(s)')+'</span>'+(entries.length?'<button class="secondary" id="restoreAllClips" data-icon="restore">'+tr('Tout restaurer','Restore all')+'</button>':'')+'</div><div class="clip-recovery-list">'+(rows||'<div class="trash-empty">'+ico('trash')+'<b>'+tr('La corbeille est vide','Trash is empty')+'</b><small>'+tr('Les séquences retirées du montage apparaîtront ici.','Removed timeline sequences appear here.')+'</small></div>')+'</div>');
 document.querySelectorAll('[data-restore-clip]').forEach(b=>b.onclick=()=>restoreTrash(b.dataset.restoreClip));if($('restoreAllClips'))$('restoreAllClips').onclick=restoreAllTrash;
}
const MEDIA_KEYS=['image','mediaId','mediaKind','mediaName','mediaDuration','cloudAssetId','videoStart','videoMuted'];
function mediaSnapshot(scene){return Object.fromEntries(MEDIA_KEYS.map(key=>[key,scene[key]]));}
function fitSwappedMedia(scene){
 if(!scene.textOnly&&scene.mediaKind==='video'){
  const mediaLength=Number(scene.mediaDuration)||Number(localAsset(scene)?.duration)||0;
  if(mediaLength>0){scene.videoStart=clamp(Number(scene.videoStart)||0,0,Math.max(0,mediaLength-.1));scene.duration=Math.max(.1,Math.min(Number(scene.duration)||.1,mediaLength-scene.videoStart));}
 }
 if(Array.isArray(scene.keyframes))scene.keyframes=scene.keyframes.filter(k=>Number(k.t)<=Number(scene.duration));
}
function swapScenes(a,b,mode='order'){
 if(!Number.isInteger(a)||!Number.isInteger(b)||a===b||!project.scenes[a]||!project.scenes[b])return;
 stopEditingPlayback();checkpoint();
 if(mode==='media'){
  const left=project.scenes[a],right=project.scenes[b],prior=mediaSnapshot(left);
  Object.assign(left,mediaSnapshot(right));Object.assign(right,prior);
  fitSwappedMedia(left);fitSwappedMedia(right);
  selectScene(a);
 }else{
  [project.scenes[a],project.scenes[b]]=[project.scenes[b],project.scenes[a]];selectScene(b);
 }
 save();if($('modal').open)$('modal').close();
 toast(mode==='media'?tr('Médias échangés. Durées ajustées si nécessaire.','Media swapped. Durations adjusted if needed.'):tr('Les deux séquences ont échangé leurs positions.','The two sequences exchanged positions.'));
}
function swapModal(){
 const source=currentScene(),rows=project.scenes.map((s,i)=>i===selected?'':'<article class="clip-recovery-row">'+thumb(s)+'<div class="clip-recovery-info"><b>'+String(i+1).padStart(2,'0')+' · '+escapeHtml(s.name)+'</b><small>'+seconds(s.duration)+' s · '+escapeHtml(s.mediaName||tr('Composition / démo','Composition / demo'))+'</small></div><div class="swap-row-actions"><button class="secondary" data-swap-order="'+i+'">'+tr('Ordre','Order')+'</button><button class="secondary" data-swap-media="'+i+'">'+tr('Médias','Media')+'</button></div></article>').join('');
 modal(tr('Échanger deux séquences','Swap two sequences'),'<p>'+tr('Séquence sélectionnée : ','Selected sequence: ')+'<b>'+escapeHtml(source.name)+'</b></p><div class="exchange-help"><b>'+tr('Ordre','Order')+'</b><span>'+tr('Échange les positions complètes des deux séquences.','Exchanges the full positions of the two sequences.')+'</span><b>'+tr('Médias','Media')+'</b><span>'+tr('Échange uniquement leurs images ou vidéos. Textes, style et mouvement sont conservés ; la durée s’ajuste si la vidéo est trop courte.','Exchanges only their images or videos. Text, style and motion are retained; duration adjusts if a video is too short.')+'</span></div><div class="clip-recovery-list">'+(rows||'<div class="trash-empty">'+tr('Ajoutez une deuxième séquence.','Add a second sequence.')+'</div>')+'</div>');
 document.querySelectorAll('[data-swap-order]').forEach(b=>b.onclick=()=>swapScenes(selected,Number(b.dataset.swapOrder),'order'));document.querySelectorAll('[data-swap-media]').forEach(b=>b.onclick=()=>swapScenes(selected,Number(b.dataset.swapMedia),'media'));
}
function moveScene(d){const to=selected+d;if(to<0||to>=project.scenes.length)return;checkpoint();const [s]=project.scenes.splice(selected,1);project.scenes.splice(to,0,s);selectScene(to);save();}
function split(){let s=currentScene(),n=current-offset(selected);if(n<.1||s.duration-n<.1){toast(tr('Placez la tête de lecture dans la scène.','Place the playhead inside the scene.'));return;}checkpoint();const a=Math.min(s.duration-.1,Math.max(.1,Number(n.toFixed(1))));const second={...cloneScene(s),id:uid(),name:s.name+' II',duration:Number((s.duration-a).toFixed(1)),videoStart:s.mediaKind==='video'?Number(s.videoStart||0)+a:0};second.keyframes=(second.keyframes||[]).filter(k=>Number(k.t)>=a).map(k=>({...k,t:Number(k.t)-a}));s.keyframes=(s.keyframes||[]).filter(k=>Number(k.t)<=a);project.scenes.splice(selected+1,0,second);s.duration=a;selectScene(selected+1);save();}
function thumb(s){const m=localAsset(s),src=s.textOnly?null:(previewThumb(m||{})||s.image);
 return '<div class="thumb" style="--thumb-bg:'+escapeHtml(s.bg)+'">'+(src?'<img alt="" src="'+escapeHtml(src)+'">':s.mediaId&&!s.textOnly?'<span class="media-missing-icon">'+ico(s.mediaKind==='video'?'film':'image')+'</span>':'<span class="media-missing-icon">'+ico(s.textOnly?'text':'image')+'</span>')+(s.mediaKind==='video'?'<span class="thumb-video">'+ico('play')+'</span>':'')+'</div>'}
function renderLeft(){
 const root=$('leftContent');
 if(tab==='scenes'){root.innerHTML='<div class="section-title"><h2>'+tr('Séquences','Sequences')+'</h2><span class="count">'+project.scenes.length+' '+tr('scènes','scenes')+'</span></div><div class="scene-list">'+project.scenes.map((s,i)=>'<button class="scene-card '+(i===selected?'active':'')+'" data-index="'+i+'">'+thumb(s)+'<div class="scene-text"><strong>'+String(i+1).padStart(2,'0')+'</strong><b>'+escapeHtml(s.name)+'</b><small>'+seconds(s.duration)+' s</small></div></button>').join('')+'</div><div class="scene-actions"><button class="secondary" id="dup" data-icon="copy" title="'+tr('Dupliquer','Duplicate')+'"></button><button class="secondary" id="up" data-icon="up" title="'+tr('Monter','Move up')+'"></button><button class="secondary" id="down" data-icon="down" title="'+tr('Descendre','Move down')+'"></button><button class="secondary" id="delete" data-icon="trash" title="'+tr('Mettre à la corbeille','Move to trash')+'"></button></div><div class="clip-tools-left"><button class="secondary" id="swapLeft" data-icon="swap">'+tr('Échanger','Swap')+'</button><button class="secondary" id="trashLeft" data-icon="trash">'+tr('Corbeille','Trash')+(project.clipTrash.length?' <span class="trash-count">'+project.clipTrash.length+'</span>':'')+'</button></div><button class="dashed" id="addSceneLeft" data-icon="plus">'+tr('Ajouter une scène','Add scene')+'</button><div class="tip-card" style="margin-top:16px"><b>'+tr('Travaillez à votre rythme','Work at your own pace')+'</b>'+tr('Importez une capture dans Médias, puis choisissez votre composition et mouvement.','Import a screenshot in Media, then choose a composition and motion.')+'</div>';
 root.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>selectScene(Number(b.dataset.index)));$('dup').onclick=duplicate;$('delete').onclick=remove;$('up').onclick=()=>moveScene(-1);$('down').onclick=()=>moveScene(1);$('addSceneLeft').onclick=addScene;$('swapLeft').onclick=swapModal;$('trashLeft').onclick=trashModal;
 }else if(tab==='media'){root.innerHTML='<div class="section-title"><h2>'+tr('Bibliothèque','Library')+'</h2><span class="count">'+media.length+'</span></div><button class="dashed" id="importMedia" data-icon="plus">'+tr('Importer image ou vidéo','Import image or video')+'</button><p class="empty">'+tr('MP4, WebM, MOV selon le navigateur · 100 Mo. Images · 20 Mo. Les fichiers restent locaux.','MP4, WebM, MOV if supported · 100 MB. Images · 20 MB. Files stay local.')+'</p><div class="media-grid">'+(media.length?media.map(mediaCard).join(''):'<p class="empty">'+tr('Aucun fichier importé.','No file imported.')+'</p>')+'</div>';
 $('importMedia').onclick=()=>$('fileInput').click();root.querySelectorAll('[data-media]').forEach(b=>b.onclick=()=>selectMedia(media[Number(b.dataset.media)]));root.querySelectorAll('[data-upload-media]').forEach(b=>b.onclick=()=>cloudBackup(media[Number(b.dataset.uploadMedia)]));
 }else{root.innerHTML='<div class="section-title"><h2>'+tr('Modèles','Templates')+'</h2><span class="count">12</span></div>'+presets.map((p,i)=>'<button class="template-card" data-preset="'+i+'" title="'+tr('Appliquer le modèle','Apply template')+'"><div class="template-art" style="--tbg:'+p.bg+'">'+escapeHtml(p.name)+'</div><div><b>'+escapeHtml(p.name)+'</b><span class="muted">'+escapeHtml(p.device)+' · '+escapeHtml(p.motion)+'</span></div></button>').join('');
 root.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{checkpoint();const s=currentScene(),p=def(presets[Number(b.dataset.preset)]);Object.assign(s,p,{id:s.id,title:s.title,subtitle:s.subtitle,badge:s.badge,image:s.image,duration:s.duration,mediaId:s.mediaId,mediaKind:s.mediaKind,mediaName:s.mediaName,mediaDuration:s.mediaDuration,cloudAssetId:s.cloudAssetId,videoStart:s.videoStart,videoMuted:s.videoMuted,textOnly:s.textOnly,brandEnabled:s.brandEnabled,brandName:s.brandName,brandColor:s.brandColor,brandSecondary:s.brandSecondary,brandLogoId:s.brandLogoId});renderAll();save();toast(tr('Modèle appliqué','Template applied'))});
 }iconsIn(root);
}
function range(key,label,min,max,unit=''){const s=currentScene();return '<div class="field"><label for="field-'+key+'">'+label+' <span class="val" id="value-'+key+'">'+s[key]+unit+'</span></label><input id="field-'+key+'" data-key="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+((key==='duration'||key==='videoStart')?.1:1)+'" value="'+s[key]+'" data-unit="'+unit+'"></div>';}
function field(key,label,kind='input'){const s=currentScene();return '<div class="field"><label for="field-'+key+'">'+label+'</label><'+kind+' id="field-'+key+'" data-key="'+key+'" '+(kind==='input'?'value="'+escapeHtml(s[key])+'" maxlength="100"':'')+'>'+(kind==='textarea'?escapeHtml(s[key])+'</textarea>':'')+'</div>';}
const deviceOptions={laptop:tr('Portable','Laptop'),phone:tr('Téléphone','Phone'),monitor:tr('Écran','Monitor'),tablet:tr('Tablette','Tablet'),window:tr('Navigateur','Browser'),floating:tr('Flottant','Floating')};
function selectField(key,label,opts){return '<div class="field"><label for="field-'+key+'">'+label+'</label><select data-key="'+key+'" id="field-'+key+'">'+Object.entries(opts).map(([v,n])=>'<option value="'+v+'" '+(currentScene()[key]===v?'selected':'')+'>'+n+'</option>').join('')+'</select></div>'}
function group(icoName,label,body){return '<section class="prop-group"><h3>'+ico(icoName)+label+'</h3>'+body+'</section>'}
function renderInspector(){let s=currentScene();$('inspectorTitle').textContent=tr('Scène ','Scene ')+String(selected+1).padStart(2,'0')+' · '+s.name;$('inspectorSubtitle').textContent=tr('Personnalisez votre composition.','Customize your composition.');
 const root=$('inspector');root.innerHTML=panel==='design'?
 group('layers',tr('Mode de composition','Composition mode'),'<label class="source-audio composition-mode"><input type="checkbox" id="textOnly" '+(s.textOnly?'checked':'')+'> '+tr('Texte uniquement (sans appareil)','Text only (no device)')+'</label>'+(s.textOnly?'<p class="muted">'+tr('Scène textuelle volontaire. Le média associé reste conservé mais masqué.','Intentional text-only scene. Associated media is kept but hidden.')+'</p>':!s.mediaId&&!s.image?'<p class="muted">'+tr('Cette scène est vide. Importez un visuel pour l’exporter.','This scene is empty. Import a visual to export it.')+'</p><button class="dashed" id="inspectImport" data-icon="plus">'+tr('Importer un média','Import media')+'</button>':''))+(!s.textOnly?mediaInspector(s):'')+group('text',tr('Textes & composition','Text & composition'),field('name',tr('Nom de scène','Scene name'))+field('title',tr('Titre','Title'))+field('subtitle',tr('Sous-titre','Subtitle'),'textarea')+field('badge',tr('Surtitre (facultatif)','Eyebrow (optional)'))) +
 group('palette',tr('Arrière-plan','Background'),'<div class="swatches">'+colors.map(c=>'<button class="swatch '+(s.bg===c?'selected':'')+'" data-color="'+c+'" style="background:'+c+'" aria-label="'+c+'"></button>').join('')+'<input class="color-custom" type="color" value="'+s.bg+'" data-key="bg" aria-label="'+tr('Couleur personnalisée','Custom color')+'"></div>')+
 group('monitor',tr('Support','Device'),selectField('device',tr('Type de support','Device type'),deviceOptions)+'<div class="field"><label>'+tr('Finition','Finish')+'</label><input type="color" data-key="deviceColor" class="color-custom" value="'+s.deviceColor+'"></div>'+range('scale',tr('Taille','Scale'),50,140,'%')+range('x',tr('Position X','Position X'),-35,35,'%')+range('y',tr('Position Y','Position Y'),-30,30,'%')+range('rotation',tr('Rotation Z','Rotation Z'),-30,30,'°')+range('tilt',tr('Inclinaison','Tilt'),-30,30,'°'))+
 group('settings',tr('Aspect','Appearance'),range('opacity',tr('Opacité','Opacity'),20,100,'%')+range('depth',tr('Profondeur','Depth'),0,70)+range('perspective',tr('Perspective','Perspective'),0,150,'%')+range('shadow',tr('Ombre','Shadow'),0,100,'%')+range('light',tr('Éclairage','Lighting'),0,100,'%')+range('border',tr('Bordure','Border'),0,20,' px')):
 group('animation',tr('Mouvement','Motion'),selectField('motion',tr('Caméra','Camera'),{orbit:tr('Orbiter doucement','Gentle orbit'),push:tr('Travelling avant','Push in'),slide:tr('Déplacement latéral','Side slide'),zoom:tr('Zoom dynamique','Dynamic zoom'),still:tr('Fixe','Static')})+selectField('curve',tr('Interpolation','Easing'),{ease:tr('Progressive','Ease in/out'),linear:tr('Linéaire','Linear')})+selectField('transition',tr('Transition','Transition'),{fade:tr('Fondu','Fade'),cut:tr('Coupe','Cut')})+range('duration',tr('Durée','Duration'),s.mediaKind==='video'?.1:2,Math.max(s.duration,s.mediaKind==='video'?Math.max(.1,(s.mediaDuration||s.duration)-(s.videoStart||0)):15),' s')+(s.mediaKind==='video'?range('videoStart',tr('Début de la vidéo','Video in-point'),0,Math.max(0,(s.mediaDuration||s.duration)-.1),' s'):''))+
 group('clock',tr('Images clés','Keyframes'),'<button class="dashed" id="keyframe" data-icon="plus">'+tr('Ajouter une image clé','Add keyframe')+'</button><p class="muted">'+tr('Enregistre la position et la taille à la tête de lecture.','Records position and scale at the playhead.')+'</p><div id="keyList">'+s.keyframes.map((k,i)=>'<div class="modal-row"><span>'+k.t.toFixed(1)+' s</span><button class="icon-btn" data-deletekey="'+i+'" data-icon="trash"></button></div>').join('')+'</div>')+
 group('volume','Audio','<p class="muted">'+tr('Le son de la vidéo source peut être activé dans Design. Pistes supplémentaires et voix : prévues ultérieurement.','Source video audio can be enabled in Design. Additional tracks and voiceovers are planned.')+'</p>');
 root.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{checkpoint();s.bg=b.dataset.color;renderInspector();renderLeft();draw();save()});
 root.querySelectorAll('[data-key]').forEach(el=>{el.addEventListener('focus',()=>checkpoint());el.addEventListener('input',()=>{let v=el.value;if(el.type==='range'){v=Number(v);const val=$('value-'+el.dataset.key);if(val)val.textContent=v+(el.dataset.unit||'');}s[el.dataset.key]=v;if(el.dataset.key==='duration'||el.dataset.key==='videoStart'){if(s.mediaKind==='video'){s.duration=Math.max(.1,Math.min(s.duration,(s.mediaDuration||s.duration)-(s.videoStart||0)));if($('field-duration')){$('field-duration').value=s.duration;$('field-duration').max=Math.max(.1,(s.mediaDuration||s.duration)-(s.videoStart||0));$('value-duration').textContent=s.duration.toFixed(1)+' s';}}current=clamp(current,0,Math.max(0,length()-.001));renderTimeline();}draw();scheduleSave();});el.addEventListener('change',()=>{renderLeft();renderTimeline();$('inspectorTitle').textContent=tr('Scène ','Scene ')+String(selected+1).padStart(2,'0')+' · '+s.name;save()})});
 if($('textOnly'))$('textOnly').onchange=e=>{checkpoint();s.textOnly=!!e.target.checked;stopActiveVideo(true);renderAll();save();};if($('inspectImport'))$('inspectImport').onclick=()=>$('fileInput').click();if($('videoSound'))$('videoSound').onchange=e=>{checkpoint();s.videoMuted=!e.target.checked;draw();save()};if($('backupMedia'))$('backupMedia').onclick=()=>cloudBackup(localAsset(s));if($('restoreMedia'))$('restoreMedia').onclick=()=>cloudRestore(s);if($('detachMedia'))$('detachMedia').onclick=()=>{checkpoint();clearSceneMedia(s);stopActiveVideo(true);renderAll();save()};
 if($('keyframe'))$('keyframe').onclick=()=>{checkpoint();s.keyframes.push({t:clamp(current-offset(selected),0,s.duration),x:s.x,y:s.y,scale:s.scale,rotation:s.rotation});s.keyframes.sort((a,b)=>a.t-b.t);renderInspector();renderTimeline();save()};root.querySelectorAll('[data-deletekey]').forEach(b=>b.onclick=()=>{checkpoint();s.keyframes.splice(Number(b.dataset.deletekey),1);renderInspector();renderTimeline();save()});iconsIn(root);
}
let px=0;
function renderTimeline(){const width=Math.max(300,($('timelineScroll').clientWidth-77))*zoom;px=width/length();$('timelineInner').style.width=(width+77)+'px';let total=length();const stride=Math.max(1,Math.ceil(total/72));$('ruler').innerHTML=Array.from({length:Math.floor(total/stride)+1},(_,i)=>'<span class="tick" style="left:'+(i*stride*px)+'px">'+clock(i*stride)+'</span>').join('');
 $('videoTrack').innerHTML=project.scenes.map((s,i)=>'<button draggable="true" class="clip '+(i===selected?'active':'')+'" data-clip="'+i+'" style="width:'+Math.max(1,s.duration*px-3)+'px"><span class="clip-thumb">'+ico(s.mediaKind==='video'?'film':'monitor')+'</span><span class="clip-label"><b>'+escapeHtml(s.name)+'</b><span>'+seconds(s.duration)+' s</span></span>'+s.keyframes.map(k=>'<i style="position:absolute;bottom:2px;left:'+clamp(k.t/s.duration*100,3,95)+'%;width:6px;height:6px;background:#a9bcff;transform:rotate(45deg)"></i>').join('')+'</button>').join('');
 $('textTrack').innerHTML=project.scenes.map(s=>'<div class="text-chip" style="width:'+Math.max(1,s.duration*px-3)+'px">'+ico('text')+'&nbsp; '+escapeHtml(s.title)+'</div>').join('');$('durationLabel').textContent=tr(total.toFixed(1)+' s',total.toFixed(1)+' s');
 $('videoTrack').querySelectorAll('[data-clip]').forEach(b=>{b.onclick=()=>selectScene(Number(b.dataset.clip));b.ondragstart=e=>e.dataTransfer.setData('text/demolab-scene',b.dataset.clip);b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();const raw=e.dataTransfer.getData('text/demolab-scene');if(raw==='')return;let from=Number(raw),to=Number(b.dataset.clip);if(!Number.isInteger(from)||from===to||from<0||from>=project.scenes.length)return;if(e.altKey){swapScenes(from,to,'order');return;}checkpoint();const [s]=project.scenes.splice(from,1);project.scenes.splice(to,0,s);selectScene(to);save();}});
 updateTrashIndicator();updateTime();}
function updateTrashIndicator(){const b=$('timelineTrash');if(!b)return;const n=project.clipTrash.length;b.innerHTML=ico('trash')+(n?'<span class="timeline-trash-count">'+n+'</span>':'');b.setAttribute('aria-label',tr('Corbeille du montage','Timeline trash')+' ('+n+')');}
function updateTime(){$('ruler').setAttribute('aria-valuenow',current.toFixed(2));$('ruler').setAttribute('aria-valuemax',length().toFixed(2));$('ruler').setAttribute('aria-valuetext',clock(current)+' / '+clock(length()));$('time').innerHTML=clock(current)+' <span>/ '+clock(length())+'</span>';$('playhead').style.left=(77+current*px)+'px';$('previewScene').textContent=String(selected+1).padStart(2,'0')+' / '+currentScene().name;}
function seekTime(value){current=clamp(value,0,Math.max(0,length()-.001));const newSel=indexAt(current);if(newSel!==selected){selected=newSel;renderLeft();renderInspector();renderTimeline();}draw();updateTime();}
const ruler=$('ruler');ruler.tabIndex=0;ruler.setAttribute('role','slider');ruler.setAttribute('aria-valuemin','0');ruler.setAttribute('aria-label',tr('Tête de lecture','Timeline playhead'));
let scrubPointer=null;
function seekPointer(e){const b=ruler.getBoundingClientRect();seekTime((e.clientX-b.left)/Math.max(px,.0001));}
ruler.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType!=='touch')return;if(playing){playing=false;stopActiveVideo();updatePlay();}scrubPointer=e.pointerId;ruler.setPointerCapture?.(e.pointerId);seekPointer(e);e.preventDefault();});
ruler.addEventListener('pointermove',e=>{if(scrubPointer===e.pointerId)seekPointer(e);});
ruler.addEventListener('pointerup',e=>{if(scrubPointer===e.pointerId){seekPointer(e);scrubPointer=null;}});
ruler.addEventListener('pointercancel',()=>{scrubPointer=null;});
ruler.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();if(playing){playing=false;stopActiveVideo();updatePlay();}seekTime(e.key==='Home'?0:e.key==='End'?length()-.001:current+(e.key==='ArrowRight'?.25:-.25));}});

function indexAt(t){let p=0;for(let i=0;i<project.scenes.length;i++){p+=project.scenes[i].duration;if(t<p)return i;}return project.scenes.length-1}
function renderAll(){renderLeft();renderInspector();renderTimeline();updateTime();draw();}
const canvas=$('canvas'),ctx=canvas.getContext('2d');const images=new Map();
function dims(){const fmt=project.format;return fmt==='9:16'?[900,1600]:fmt==='1:1'?[1200,1200]:[1600,900];}
function resize(){if(window.DemoLabExportActive)return;const [w,h]=dims();if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}const stage=$('stage'),r=w/h;const width=Math.min(stage.clientWidth-48,(stage.clientHeight-52)*r);$('canvasWrap').style.width=Math.max(90,width)+'px';$('canvasSize').textContent=fmtLabel();draw();}
function fmtLabel(){return canvas.width+' × '+canvas.height+' · '+tr('aperçu','preview')}
function rounded(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function txt(text,x,y,size,color,weight=500,align='left'){ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.textAlign=align;ctx.fillText(String(text||''),x,y);}
function wrapText(str,x,y,sz,width,spacing,color,weight=700,align='left',maxlines=2){ctx.font=weight+' '+sz+'px system-ui';let lines=[],words=String(str||'').split(/\s+/),line='';for(const word of words){let probe=line?line+' '+word:word;if(ctx.measureText(probe).width>width&&line){lines.push(line);line=word;}else line=probe;}if(line)lines.push(line);if(lines.length>maxlines){lines=lines.slice(0,maxlines);lines[maxlines-1]=lines[maxlines-1].slice(0,40)+'…';}lines.forEach((v,i)=>txt(v,x,y+i*spacing,sz,color,weight,align));return lines.length;}
function fittedSource(source,x,y,w,h){const iw=source.videoWidth||source.naturalWidth||source.width,ih=source.videoHeight||source.naturalHeight||source.height;if(!iw||!ih)return false;const r=Math.min(w/iw,h/ih);ctx.fillStyle='#15171a';ctx.fillRect(x,y,w,h);ctx.drawImage(source,x+(w-iw*r)/2,y+(h-ih*r)/2,iw*r,ih*r);return true;}
function previewImage(url){let im=images.get(url);if(!im){im=new Image();im.onload=()=>{if(!playing)draw();};im.src=url;images.set(url,im);}return im.complete&&im.naturalWidth?im:null;}
function renderImage(s,x,y,w,h,corner,visual=currentVisual){ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,corner);ctx.clip();let rendered=false;if(visual?.kind==='video'&&visual.element){try{rendered=fittedSource(visual.element,x,y,w,h);}catch{}}
 const url=visual?.kind==='image'?visual.url:visual?.posterUrl;
 if(!rendered&&url){const im=previewImage(url);if(im)rendered=fittedSource(im,x,y,w,h);}
 if(!rendered){ctx.fillStyle='#22252b';ctx.fillRect(x,y,w,h);const msg=visual?.unfilled?tr('Importer un média','Import media'):tr('Média en attente','Media pending');txt(msg,x+w/2,y+h/2,Math.max(12,w*.04),'#a6abb6',600,'center');}
 ctx.restore();}
function validBrandColor(value,fallback){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:fallback;}
function drawBrand(s,W,H,fg,muted){
 if(!s.brandEnabled)return;
 const name=String(s.brandName||'').trim().slice(0,70),src=brandLogoSource(s),margin=W*.055,lineY=H*.125;
 let x=margin;
 if(src){const im=previewImage(src);if(im){const maxW=W*.115,maxH=H*.055,r=Math.min(maxW/im.naturalWidth,maxH/im.naturalHeight);const w=im.naturalWidth*r,h=im.naturalHeight*r;ctx.drawImage(im,x,H*.082-h/2,w,h);x+=w+W*.012;}}
 if(name){const size=Math.max(15,W*.015);txt(name,x,H*.091,size,fg,700);}
 if(name||src){const primary=validBrandColor(s.brandColor,'#4169f5'),secondary=validBrandColor(s.brandSecondary,'#a5a9b5');ctx.fillStyle=primary;ctx.fillRect(margin,lineY,W*.05,Math.max(3,H*.0035));ctx.fillStyle=secondary;ctx.fillRect(margin+W*.052,lineY,W*.018,Math.max(3,H*.0035));}
}
function drawFade(s,local,W,H){if(s.transition==='fade'&&(playing||window.DemoLabExportActive)&&local<.25){ctx.fillStyle='rgba(0,0,0,'+(1-local/.25)*.5+')';ctx.fillRect(0,0,W,H);}}
function lightBG(hex){const n=parseInt(String(hex).slice(1),16);return (.2126*((n>>16)&255)+.7152*((n>>8)&255)+.0722*(n&255))>150;}
function pose(s,t){let p=clamp(t/s.duration,0,1);if(s.curve==='ease')p=p*p*(3-2*p);let dx=0,dy=0,k=1,rot=0;if(s.motion==='orbit'){rot=Math.sin(p*Math.PI)*.11;dx=(p-.5)*.045;k=.98+Math.sin(p*Math.PI)*.04;}if(s.motion==='push')k=.91+.16*p;if(s.motion==='zoom')k=.95+.26*p;if(s.motion==='slide')dx=(p-.5)*.13;if(s.keyframes.length){let a=s.keyframes[0],b=s.keyframes[s.keyframes.length-1];for(let i=0;i<s.keyframes.length-1;i++){if(t>=s.keyframes[i].t&&t<=s.keyframes[i+1].t){a=s.keyframes[i];b=s.keyframes[i+1];break;}}let f=a===b?0:clamp((t-a.t)/(b.t-a.t),0,1);return {dx:dx+(a.x+(b.x-a.x)*f)/100,dy:dy+(a.y+(b.y-a.y)*f)/100,k:k*(a.scale+(b.scale-a.scale)*f)/100,rot:rot+(a.rotation+(b.rotation-a.rotation)*f)*Math.PI/180};}return{dx:dx+s.x/100,dy:dy+s.y/100,k:k*s.scale/100,rot:rot+s.rotation*Math.PI/180};}
function draw(){const mode=document.documentElement.dataset.webgl;const cap=document.querySelector('.canvas-caption span:first-child');const s=currentScene(),W=canvas.width,H=canvas.height,vertical=H>W*1.25,square=H===W,local=clamp(current-offset(selected),0,s.duration),p=pose(s,local),bright=lightBG(s.bg),fg=bright?'#151922':'#f6f7fa',muted=bright?'#4b5360':'#b8c2cd';currentVisual=s.textOnly?sourceFrame(s,local):(window.DemoLabExportFrame?window.DemoLabExportFrame(s,local):sourceFrame(s,local));if(cap){const caption='<i></i>'+((mode==='true'&&window.demolabRenderDevice&&localStorage.getItem('demolab-low-motion')!=='true')?tr('APERÇU 3D','3D PREVIEW'):tr('APERÇU 2D COMPATIBLE','COMPATIBLE 2D PREVIEW'))+(mediaStatus?'<span class="media-preview-status">'+escapeHtml(mediaStatus)+'</span>':'');if(cap.dataset.currentCaption!==caption){cap.innerHTML=caption;cap.dataset.currentCaption=caption;}}ctx.clearRect(0,0,W,H);ctx.fillStyle=s.bg;ctx.fillRect(0,0,W,H);
 const lighting=ctx.createRadialGradient(W*.56,H*.42,0,W*.56,H*.42,Math.max(W,H)*.75);lighting.addColorStop(0,'rgba(255,255,255,'+(s.light/100*.14)+')');lighting.addColorStop(1,'rgba(0,0,0,'+(bright?.07:.32)+')');ctx.fillStyle=lighting;ctx.fillRect(0,0,W,H);
 const M=W*.055,hasText=hasVisibleText(s),accent=s.brandEnabled?validBrandColor(s.brandColor,bright?'#2d4dcd':'#9db3ff'):(bright?'#2d4dcd':'#9db3ff');
 drawBrand(s,W,H,fg,muted);
 if(!window.DemoLabExportActive)txt(String(selected+1).padStart(2,'0')+' / '+String(project.scenes.length).padStart(2,'0'),W-M,H*.085,W*.0095,muted,600,'right');
 if(s.textOnly){
  const txtSize=(vertical?W*.09:W*.055),center=H*.45;
  if(s.badge)txt(s.badge,W/2,center-txtSize*.95,Math.max(15,W*.014),accent,750,'center');
  const count=wrapText(s.title,W/2,center,txtSize,W*.84,txtSize*1.17,fg,790,'center',3);
  wrapText(s.subtitle,W/2,center+Math.max(1,count)*txtSize*1.18+txtSize*.18,txtSize*.48,W*.78,txtSize*.67,muted,480,'center',3);
  if(getSceneExportIssue(s)&&!window.DemoLabExportActive)txt(tr('Ajoutez le texte de la scène','Add scene text'),W/2,H*.76,Math.max(16,W*.021),muted,500,'center');
  if(window.DemoLabExportActive)txt('DEMOLAB',M,H-M*.66,W*.0095,muted,550);
  drawFade(s,local,W,H);return;
 }
 let xx=vertical||square?W*.5:W*.075,ty=vertical?H*.2:square?H*.18:H*.35,align=vertical||square?'center':'left',font=vertical?W*.087:square?W*.053:W*.037,textW=vertical?W*.85:square?W*.85:W*.31;
 if(s.badge)txt(s.badge,xx,ty-font*.85,Math.max(12,W*.010),accent,750,align);
 const n=wrapText(s.title,xx,ty+font*.25,font,textW,font*1.2,fg,790,align,3);
 wrapText(s.subtitle,xx,ty+font*.25+n*font*1.2+font*.15,font*.38,textW,font*.57,muted,480,align,2);
 const cx=(!hasText||vertical||square?W*.5:W*.71)+p.dx*W,cy=(!hasText?H*.53:vertical?H*.62:square?H*.62:H*.53)+p.dy*H;
 let dw=(!hasText?(vertical?W*.8:W*.57):vertical?W*.74:square?W*.64:W*.40)*p.k;if(s.device==='phone')dw*=.53;if(s.device==='tablet')dw*=.82;
 let dh=dw*(s.device==='phone'?1.72:s.device==='tablet'?.75:.62);
 const render3d=window.demolabRenderDevice;let rendered=false;if(render3d&&localStorage.getItem('demolab-low-motion')!=='true'){try{const dev=render3d(s,p,local,currentVisual);const size=(!hasText?(vertical?W*.98:W*.78):vertical?W*.94:square?W*.84:W*.56)*p.k;const height=size*dev.height/dev.width;ctx.save();ctx.globalAlpha=s.opacity/100;ctx.shadowColor='rgba(0,0,0,'+(s.shadow/100*.5)+')';ctx.shadowBlur=size*.035;ctx.shadowOffsetY=size*.025;ctx.drawImage(dev,cx-size/2,cy-height/2,size,height);ctx.restore();rendered=true;}catch(e){console.warn('3D preview fallback',e.message);document.documentElement.dataset.webgl='fallback';}}if(!rendered){ctx.save();ctx.translate(cx,cy);ctx.rotate(p.rot);ctx.transform(1,Math.sin(s.tilt*Math.PI/180)*.12,Math.sin(s.tilt*Math.PI/180)*s.perspective/100*.22,1,0,0);ctx.globalAlpha=s.opacity/100;
 ctx.shadowColor='rgba(0,0,0,'+(s.shadow/100*.65)+')';ctx.shadowBlur=dw*.075;ctx.shadowOffsetY=dw*.054;rounded(-dw*.52,-dh*.52,dw*1.04,dh*1.04,Math.min(dw*.05,24),s.device==='floating'?'#ffffff':s.deviceColor);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 let frame=Math.max(6,dw*(s.device==='phone'?.045:.023)+s.border*.6);rounded(-dw*.51,-dh*.51,dw*1.02,dh*1.02,Math.min(dw*.045,23),'#13151a');if(s.device==='floating')frame=Math.max(3,frame*.35);if(s.device==='window')frame=Math.max(3,frame*.3);renderImage(s,-dw*.5+frame,-dh*.5+frame,dw-frame*2,dh-frame*2,Math.max(3,frame*.4));
 if(s.device==='laptop'){let h=dw*.036+s.depth*.15;const g=ctx.createLinearGradient(0,dh*.52,0,dh*.52+h);g.addColorStop(0,'#e3e5e9');g.addColorStop(.55,s.deviceColor);g.addColorStop(1,'#686d77');ctx.beginPath();ctx.moveTo(-dw*.52,dh*.52);ctx.lineTo(-dw*.66,dh*.52+h*.73);ctx.quadraticCurveTo(-dw*.66,dh*.52+h,-dw*.62,dh*.52+h);ctx.lineTo(dw*.62,dh*.52+h);ctx.quadraticCurveTo(dw*.66,dh*.52+h,dw*.66,dh*.52+h*.73);ctx.lineTo(dw*.52,dh*.52);ctx.closePath();ctx.fillStyle=g;ctx.fill();rounded(-dw*.09,dh*.52,dw*.18,h*.16,3,'#777e8a');}
 if(s.device==='monitor'){rounded(-dw*.045,dh*.52,dw*.09,dw*.12,5,s.deviceColor);rounded(-dw*.19,dh*.52+dw*.12,dw*.38,dw*.023,5,s.deviceColor);}
 if(s.device==='phone'){rounded(-dw*.13,-dh*.48,dw*.26,dw*.045,dw*.022,'#111');}ctx.restore();}if(window.DemoLabExportActive)txt('DEMOLAB',M,H-M*.66,W*.0095,muted,550);
 drawFade(s,local,W,H);
}
function tick(t){if(!playing)return;const dt=Math.min(.1,(t-last)/1000);last=t;current+=dt;if(current>=length()){if(loop)current=0;else{current=length()-.001;playing=false;updatePlay();}}const idx=indexAt(current);if(idx!==selected){selected=idx;renderLeft();renderInspector();renderTimeline();}updateTime();draw();if(playing)requestAnimationFrame(tick);}
function updatePlay(){$('play').innerHTML=ico(playing?'pause':'play');$('play').setAttribute('aria-label',playing?tr('Pause','Pause'):tr('Lire','Play'));}
function toggle(){playing=!playing;if(!playing)stopActiveVideo();if(playing){if(current>=length()-.02)current=0;selected=indexAt(current);last=performance.now();requestAnimationFrame(tick);}updatePlay();draw();}
$('play').onclick=toggle;$('rewind').onclick=()=>{current=0;selectScene(0,false)};$('nextScene').onclick=()=>selectScene((selected+1)%project.scenes.length);$('loop').onclick=()=>{loop=!loop;$('loop').setAttribute('aria-pressed',loop)};
$('format').value=project.format;$('format').onchange=()=>{checkpoint();project.format=$('format').value;resize();save()};$('formatButton').onclick=()=>$('format').focus();$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if($('stage').requestFullscreen)$('stage').requestFullscreen();else toast(tr('Plein écran non pris en charge.','Fullscreen not supported.'));};
$('timelineZoom').oninput=e=>{zoom=Number(e.target.value);renderTimeline()};$('minusZoom').onclick=()=>{$('timelineZoom').value=Math.max(.7,zoom-.2);zoom=Number($('timelineZoom').value);renderTimeline()};$('plusZoom').onclick=()=>{$('timelineZoom').value=Math.min(2,zoom+.2);zoom=Number($('timelineZoom').value);renderTimeline()};
$('addTimeline').onclick=addScene;const trashButton=$('timelineTrash');if(trashButton){trashButton.onclick=trashModal;trashButton.title=tr('Corbeille du montage · glissez une séquence ici','Timeline trash · drop a sequence here');trashButton.ondragover=e=>{if(Array.from(e.dataTransfer.types||[]).includes('text/demolab-scene')){e.preventDefault();trashButton.classList.add('drop-hover');}};trashButton.ondragleave=()=>trashButton.classList.remove('drop-hover');trashButton.ondrop=e=>{e.preventDefault();trashButton.classList.remove('drop-hover');const raw=e.dataTransfer.getData('text/demolab-scene');if(raw!==''&&Number.isInteger(Number(raw)))trashScene(Number(raw));};}const swapButton=$('timelineSwap');if(swapButton){swapButton.title=tr('Échanger deux séquences ou leurs médias','Swap two sequences or their media');swapButton.setAttribute('aria-label',swapButton.title);swapButton.onclick=swapModal;}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));renderLeft()});document.querySelectorAll('.prop-tab').forEach(b=>b.onclick=()=>{panel=b.dataset.panel;document.querySelectorAll('.prop-tab').forEach(x=>x.classList.toggle('active',x===b));renderInspector()});
$('projectName').value=project.name;$('projectName').addEventListener('change',()=>{checkpoint();project.name=$('projectName').value.trim()||'DemoLab';save()});$('projectMenu').onclick=()=>location.href='dashboard.html';$('homeButton').onclick=()=>location.href='index.html';
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
$('exportBtn').disabled=true;$('exportBtn').title=tr('Chargement du moteur d’export','Loading export engine');
$('helpBtn').onclick=()=>modal(tr('Les raccourcis du studio','Studio shortcuts'),'<p>Espace / Space : '+tr('Lecture, pause','Play, pause')+'<br>Ctrl / Cmd + Z : '+tr('Annuler','Undo')+'<br>Ctrl / Cmd + Shift + Z : '+tr('Rétablir','Redo')+'<br>Suppr / Delete : '+tr('Placer la séquence dans la corbeille','Move sequence to trash')+'<br>Alt + glisser / drag : '+tr('Échanger les positions','Swap positions')+'<br>Flèches / Arrow keys : '+tr('Scène précédente ou suivante','Previous or next scene')+'</p><p>'+tr('Les médias importés restent sur cet appareil ; une copie cloud peut être envoyée explicitement depuis Médias. Les vidéos sont lues localement.','Imported media stays on this device; a cloud copy can be uploaded explicitly from Media. Videos play locally.')+'</p><button class="secondary" onclick="location.href=\'dashboard.html\'">'+tr('Retour à mes projets','Back to projects')+'</button>');
function undo(){if(!undoStack.length)return;redoStack.push(snap());restore(undoStack.pop());}
function redo(){if(!redoStack.length)return;undoStack.push(snap());restore(redoStack.pop());}
const bar=document.createElement('div');bar.className='toolbar-extra';bar.innerHTML='<button class="icon-btn" id="undo" data-icon="undo" title="'+tr('Annuler','Undo')+'"></button><button class="icon-btn" id="redo" data-icon="redo" title="'+tr('Rétablir','Redo')+'"></button>';document.querySelector('.top-actions').prepend(bar);$('undo').onclick=undo;$('redo').onclick=redo;
const splitBtn=document.createElement('button');splitBtn.className='icon-btn';splitBtn.dataset.icon='scissors';splitBtn.title=tr('Découper à la tête de lecture','Split at playhead');document.querySelector('.timeline-tools').prepend(splitBtn);splitBtn.onclick=split;
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||$('modal').open)return;if(e.code==='Space'){e.preventDefault();toggle()}if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove();}if(e.key==='ArrowRight'){e.preventDefault();selectScene(Math.min(selected+1,project.scenes.length-1))}if(e.key==='ArrowLeft'){e.preventDefault();selectScene(Math.max(selected-1,0))}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo()}});
async function importFiles(files){if(mediaBusy)return;mediaBusy=true;let ok=0,bad=0;let lastAsset=null;const list=Array.from(files||[]);toast(tr('Analyse des fichiers…','Reading files…'));
 try{
   for(const f of list){try{const meta=await inspectAsset(f);const row=await window.DemoLabMedia.put(f,meta);lastAsset=registerMeta(row);ok++;}catch(error){console.warn('Media import rejected:',f?.name,error?.message);bad++;}}
   if(ok){checkpoint();applyMedia(lastAsset);current=offset(selected);tab='media';document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab==='media'));renderAll();save();toast(ok+' '+tr('média(s) importé(s)','media imported')+(bad?' · '+bad+' '+tr('non compatible(s)','unsupported'):'') );}
   else toast(tr('Fichier illisible ou trop volumineux. MP4/WebM/MOV selon navigateur : 100 Mo ; images : 20 Mo.','Unreadable or oversized file. MP4/WebM/MOV if supported: 100 MB; images: 20 MB.'));
 }finally{mediaBusy=false;}
}
$('fileInput').onchange=e=>{importFiles(e.target.files);e.target.value=''};$('stage').ondragover=e=>e.preventDefault();$('stage').ondrop=e=>{e.preventDefault();importFiles(e.dataTransfer.files)};$('leftContent').ondragover=e=>e.preventDefault();$('leftContent').ondrop=e=>{e.preventDefault();importFiles(e.dataTransfer.files)};
let drag=null;canvas.addEventListener('pointerdown',e=>{if(playing)return;checkpoint();drag={x:e.clientX,y:e.clientY,sx:currentScene().x,sy:currentScene().y};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag)return;const b=canvas.getBoundingClientRect(),s=currentScene();s.x=Math.round(clamp(drag.sx+(e.clientX-drag.x)/b.width*100,-35,35));s.y=Math.round(clamp(drag.sy+(e.clientY-drag.y)/b.height*100,-30,30));draw()});canvas.addEventListener('pointerup',()=>{if(drag){drag=null;renderInspector();save()}});canvas.addEventListener('pointercancel',()=>{drag=null;save()});
if(EN){document.documentElement.lang='en';document.querySelector('[data-tab=scenes]').textContent='Scenes';document.querySelector('[data-tab=media]').textContent='Media';document.querySelector('[data-tab=templates]').textContent='Templates';document.querySelector('.preview-toolbar .eyebrow').textContent='PROJECT PREVIEW';document.querySelector('.inspector-head .eyebrow').textContent='PROPERTIES';document.querySelector('[data-panel=animation]').textContent='Motion';document.querySelector('.timeline-name b').textContent='Timeline';document.querySelector('.stage-pill').textContent='Local studio';document.querySelector('.left-footer b').textContent='Your creative workspace';document.querySelector('.left-footer div span').textContent='Private project · stored on this device';document.querySelector('.inspector-footer').innerHTML='<span class=badge-dot></span> Changes visible live';document.querySelector('.bottom span:nth-child(2)').textContent='Local HD export · 4K planned';document.querySelector('.bottom-key').innerHTML='SPACE <span>Play / pause</span>';document.querySelector('.track-label').innerHTML=ico('film')+' Video';document.querySelector('.audio-row .track-label').innerHTML=ico('text')+' Text';$('addTimeline').innerHTML='Scene';$('format').options[0].text='16:9 · Landscape';$('format').options[1].text='9:16 · Portrait';$('format').options[2].text='1:1 · Square';$('exportBtn').textContent='Export';$('helpBtn').textContent='Help';}
if(localStorage.getItem('demolab-theme')==='light')document.body.classList.add('light');
iconsIn();renderAll();resize();save();hydrateMedia();new ResizeObserver(()=>{resize();renderTimeline()}).observe($('stage'));

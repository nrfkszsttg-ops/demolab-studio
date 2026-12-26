/* Portable local project archive: magic + manifest length + JSON + original media bytes.
 * No cloud credentials, access tokens, or remote media IDs are exported.
 * Import always generates a new project and media IDs; originals are not overwritten.
 */
(() => {
 'use strict';
 const MAGIC='DEMO-LAB-PACK\n', enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
 const header=enc.encode(MAGIC),LIMIT=300*1024*1024,MAX_JSON=8*1024*1024;
 const TYPES=new Set(['image/png','image/jpeg','image/webp','image/gif','image/bmp','image/avif','video/mp4','video/webm','video/quicktime']);
 const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const store=()=>{if(!window.DemoLabCloud?.isAdmitted?.()||!window.DemoLabStorage)throw new Error('Authenticated workspace required.');return window.DemoLabStorage;};
 const lang=()=>localStorage.getItem('demolab-lang')==='en';
 const t=(a,b)=>lang()?b:a;
 function fail(a,b){throw new Error(t(a,b));}
 const string=(v,max=200)=>String(v??'').slice(0,max);
 const n=(v,lo,hi,d)=>Number.isFinite(Number(v))?Math.max(lo,Math.min(hi,Number(v))):d;
 const hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(String(v))?String(v):d;
 const choice=(v,vals,d)=>vals.includes(v)?v:d;
 const safeRaster=(v)=>typeof v==='string'&&v.length<=2_800_000&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(v)?v:null;
 const cleanBrand=v=>v&&typeof v==='object'?{name:string(v.name,80),color:hex(v.color,'#4169F5'),accent:hex(v.accent||v.color,'#4169F5'),background:hex(v.background||v.bg,'#14171c'),font:choice(v.font,['Inter','System','Arial','Georgia','system-ui'], 'Inter'),logo:safeRaster(v.logo),logoData:safeRaster(v.logoData),logoDataUrl:safeRaster(v.logoDataUrl)}:undefined;
 function scene(s){
  if(!s||typeof s!=='object'||typeof s.id!=='string'||s.id.length>120)fail('Séquence non valide.','Invalid sequence.');
  return {id:s.id,name:string(s.name,150),title:string(s.title,200),subtitle:string(s.subtitle,600),badge:string(s.badge,80),
   duration:n(s.duration,.1,120,6),bg:hex(s.bg,'#142331'),device:choice(s.device,['laptop','phone','monitor','tablet','window','floating'],'laptop'),
   motion:choice(s.motion,['orbit','push','zoom','slide','static','still','none'],'orbit'),scale:n(s.scale,10,250,100),x:n(s.x,-100,100,0),y:n(s.y,-100,100,0),
   rotation:n(s.rotation,-180,180,0),tilt:n(s.tilt,-60,60,9),depth:n(s.depth,0,100,30),perspective:n(s.perspective,0,200,100),opacity:n(s.opacity,0,100,100),shadow:n(s.shadow,0,100,65),light:n(s.light,0,100,75),deviceColor:hex(s.deviceColor,'#b9bdc5'),border:n(s.border,0,40,8),curve:choice(s.curve,['ease','linear'],'ease'),transition:choice(s.transition,['fade','cut','none'],'fade'),
   keyframes:Array.isArray(s.keyframes)?s.keyframes.slice(0,100).map(k=>({t:n(k?.t,0,120,0),x:n(k?.x,-100,100,0),y:n(k?.y,-100,100,0),scale:n(k?.scale,10,250,100),rotation:n(k?.rotation,-180,180,0)})).sort((a,b)=>a.t-b.t):[],
   image:safeRaster(s.image),mediaId:typeof s.mediaId==='string'&&s.mediaId.length<=180?s.mediaId:null,mediaKind:choice(s.mediaKind,['image','video'],null),mediaName:string(s.mediaName,200)||null,mediaDuration:n(s.mediaDuration,0,36000,0)||null,cloudAssetId:null,videoStart:n(s.videoStart,0,36000,0),videoMuted:s.videoMuted!==false,audio:false,
   brand:cleanBrand(s.brand),brandName:string(s.brandName,80),brandLogo:safeRaster(s.brandLogo),brandAccent:hex(s.brandAccent,'#4169F5'),brandColor:hex(s.brandColor,'#4169F5'),brandLogoData:safeRaster(s.brandLogoData),brandLogoDataUrl:safeRaster(s.brandLogoDataUrl),brandEnabled:!!s.brandEnabled,brandSecondary:hex(s.brandSecondary,'#a5a9b5'),brandLogoId:typeof s.brandLogoId==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(s.brandLogoId)?s.brandLogoId:null,textOnly:!!s.textOnly};
 }
 function normalize(p){
   if(!p||typeof p!=='object'||!Array.isArray(p.scenes)||p.scenes.length<1||p.scenes.length>100)fail('Chronologie invalide.','Invalid timeline.');
   const scenes=p.scenes.map(scene),clipTrash=Array.isArray(p.clipTrash)?p.clipTrash.slice(0,80).map(x=>({id:string(x?.id,120)||uid(),scene:scene(x?.scene),index:n(x?.index,0,100,0),previousId:typeof x?.previousId==='string'?x.previousId.slice(0,120):null,nextId:typeof x?.nextId==='string'?x.nextId.slice(0,120):null,deletedAt:n(x?.deletedAt,0,Date.now(),Date.now())})):[];
   const all=[...scenes,...clipTrash.map(x=>x.scene)];
   if(new Set(all.map(s=>s.id)).size!==all.length)fail('Séquences en double dans le fichier.','Duplicate scenes in file.');
   const brandAssets={}; for(const [key,value] of Object.entries(p.brandAssets||{}).slice(0,100)){if(/^[A-Za-z0-9_-]{1,120}$/.test(key)&&safeRaster(value)&&value.startsWith('data:image/png;base64,'))brandAssets[key]=value;}for(const s of all){if(s.brandLogoId&&!brandAssets[s.brandLogoId]&&s.brandEnabled)fail('Logo du projet introuvable. Réappliquez votre identité visuelle.','Project logo missing. Reapply your brand identity.');}
   return {id:string(p.id,120),name:string(p.name,100)||t('Projet importé','Imported project'),format:choice(p.format,['16:9','9:16','1:1'],'16:9'),scenes,clipTrash,brandAssets,brand:cleanBrand(p.brand),favorite:false,trashed:false,updatedAt:Date.now()};
 }
 const allScenes=p=>[...p.scenes,...p.clipTrash.map(x=>x.scene)];
 async function pack(project,progress=()=>{}){
   for(const s of [...(project.scenes||[]),...(project.clipTrash||[]).map(x=>x.scene).filter(Boolean)]){if(s.image&&!s.mediaId&&!safeRaster(s.image))fail('Une ancienne image doit être réimportée avant la sauvegarde.','An older image must be reimported before backup.');}
   const p=normalize(project),assets=[],blobs=[],ids=[...new Set(allScenes(p).map(s=>s.mediaId).filter(Boolean))];
   let size=0;
   for(const [index,id] of ids.entries()){
      progress(index,ids.length);
      const record=await window.DemoLabMedia.get(id),blob=record?.blob,meta=record?.metadata||{};
      if(!(blob instanceof Blob)||!blob.size||!TYPES.has(blob.type))fail('Média manquant ou incompatible : '+(allScenes(p).find(s=>s.mediaId===id)?.mediaName||id)+'. Restaurez le fichier avant de sauvegarder.','Missing or incompatible media: '+(allScenes(p).find(s=>s.mediaId===id)?.mediaName||id)+'. Restore it before backup.');
      if(blob.size>(blob.type.startsWith('video/')?100:20)*1024*1024)fail('Média trop volumineux.','Media exceeds limit.');
      size+=blob.size;if(size>LIMIT)fail('Le projet dépasse 300 Mo.','Project exceeds 300 MB.');
      assets.push({id,name:string(meta.name||allScenes(p).find(s=>s.mediaId===id)?.mediaName||'Media',200),type:blob.type,size:blob.size});blobs.push(blob);
   }
   const manifest=enc.encode(JSON.stringify({version:1,project:p,assets}));
   if(manifest.byteLength>MAX_JSON||size+manifest.byteLength>LIMIT)fail('Archive trop volumineuse.','Archive too large.');
   const len=new Uint8Array(4);new DataView(len.buffer).setUint32(0,manifest.length);
   progress(ids.length,ids.length);
   return new Blob([header,len,manifest,...blobs],{type:'application/octet-stream'});
 }
 async function unpack(file,progress=()=>{}){
    if(!(file instanceof Blob)||file.size<header.length+4||file.size>LIMIT+header.length+4)fail('Archive invalide ou trop volumineuse (300 Mo max).','Invalid or oversized archive (300 MB max).');
    const start=new Uint8Array(await file.slice(0,header.length+4).arrayBuffer());
    if(!header.every((v,i)=>start[i]===v))fail('Ce fichier n’est pas une archive DemoLab.','This is not a DemoLab project file.');
    const len=new DataView(start.buffer).getUint32(header.length);
    let pos=header.length+4+len;
    if(len<2||len>MAX_JSON||pos>file.size)fail('En-tête de projet invalide.','Invalid project header.');
    let m;try{m=JSON.parse(dec.decode(await file.slice(header.length+4,pos).arrayBuffer()));}catch{fail('Projet illisible.','Unreadable project.');}
    if(m?.version!==1||!Array.isArray(m.assets)||m.assets.length>180)fail('Format de projet non pris en charge.','Unsupported project format.');
    const p=normalize(m.project),oldIds=new Set(),rows=[];
    for(const a of m.assets){
      if(!a||typeof a.id!=='string'||a.id.length>180||oldIds.has(a.id)||!TYPES.has(a.type)||!Number.isInteger(a.size)||a.size<1||a.size>(a.type.startsWith('video/')?100:20)*1024*1024||pos+a.size>file.size)fail('Média d’archive invalide.','Invalid archived media.');
      oldIds.add(a.id);rows.push({...a,blob:file.slice(pos,pos+a.size,a.type)});pos+=a.size;
    }
    const used=new Set(allScenes(p).map(s=>s.mediaId).filter(Boolean));if(pos!==file.size||used.size!==oldIds.size||[...used].some(id=>!oldIds.has(id)))fail('Archive incomplète ou incohérente.','Incomplete or inconsistent archive.');
    const scope=window.DemoLabStorage?.scope?.()||'locked',added=[],map=new Map();
    const remain=()=>{if((window.DemoLabStorage?.scope?.()||'locked')!==scope)fail('Le compte a changé pendant l’import.','Account changed during import.');};
    try{
      for(const [index,a] of rows.entries()){
        remain();progress(index,rows.length);
        const fileObj=new File([a.blob],string(a.name,200)||'Media',{type:a.type}),id=uid();
        const meta=await window.DemoLabMedia.put(fileObj,{id});added.push(id);map.set(a.id,meta);
      }
      remain();
      const scenes=allScenes(p),sceneMap=new Map(scenes.map(s=>[s.id,uid()]));
      for(const s of scenes){
        s.id=sceneMap.get(s.id);
        if(s.mediaId){const a=map.get(s.mediaId);s.mediaId=a.id;s.mediaKind=a.kind;s.mediaName=a.name;s.mediaDuration=a.duration;s.cloudAssetId=null;s.image=null;if(a.kind==='video'){s.videoStart=n(s.videoStart,0,Math.max(0,a.duration-.1),0);s.duration=Math.max(.1,Math.min(s.duration,a.duration-s.videoStart));}}
      }
      for(const e of p.clipTrash){e.id=uid();e.previousId=sceneMap.get(e.previousId)||null;e.nextId=sceneMap.get(e.nextId)||null;}
      p.id=uid();p.updatedAt=Date.now();const list=JSON.parse(store().getItem('demolab-projects-v1')||'[]');if(!Array.isArray(list))fail('Bibliothèque invalide.','Invalid library.');
      store().setItem('demolab-projects-v1',JSON.stringify([...list,p]));
      progress(rows.length,rows.length);return p;
    }catch(error){if((window.DemoLabStorage?.scope?.()||'locked')===scope)for(const id of added){try{await window.DemoLabMedia.remove(id)}catch{}}throw error;}
 }
 window.DemoLabPack={pack,unpack};
})();

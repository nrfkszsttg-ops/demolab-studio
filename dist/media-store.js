/*
 * DemoLab local media repository, version 1.
 * Durable Blobs in IndexedDB; metadata scoped to the currently signed-in account.
 * No cloud operations happen here. Callers must explicitly initiate uploads/downloads.
 */
(() => {
  'use strict';
  const DB='demolab-media-binary-v1', TABLE='assets', VERSION=1;
  const MAX_VIDEO=100*1024*1024, MAX_IMAGE=20*1024*1024;
  const scope=()=>{const ns=String(window.DemoLabStorage?.scope?.()||'');if(!window.DemoLabCloud?.isAdmitted?.()||!ns.startsWith('acct:'))throw new Error('Authenticated media scope required');return ns;};
  const newId=()=>window.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const requestResult=request=>new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error('IndexedDB request failed'));});
  const ready=new Promise((resolve,reject)=>{
    if(!window.indexedDB){reject(new Error('IndexedDB unavailable'));return;}
    let req;
    try{req=indexedDB.open(DB,VERSION);}catch(error){reject(error);return;}
    req.onupgradeneeded=()=>{
      const db=req.result;
      const store=db.objectStoreNames.contains(TABLE)?req.transaction.objectStore(TABLE):db.createObjectStore(TABLE,{keyPath:['scope','id']});
      if(!store.indexNames.contains('byScope'))store.createIndex('byScope','scope',{unique:false});
    };
    req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
    req.onerror=()=>reject(req.error||new Error('IndexedDB unavailable'));
    req.onblocked=()=>reject(new Error('IndexedDB upgrade blocked'));
  });
  // Consumers can await this promise. The internal catch prevents an unhandled rejection
  // if the current browser disables storage and nobody opens the media library.
  ready.catch(()=>{});
  async function operation(mode,callback){
    const db=await ready;
    const tx=db.transaction(TABLE,mode),store=tx.objectStore(TABLE);
    const completion=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('IndexedDB transaction failed'));tx.onabort=()=>reject(tx.error||new Error('IndexedDB transaction aborted'));});
    try{
      const answer=await callback(store);
      await completion;
      return answer;
    }catch(error){try{tx.abort();}catch{}await completion.catch(()=>{});throw error;}
  }
  const metadata=record=>{
    if(!record)return null;
    const {blob,scope:_,...info}=record;
    return info;
  };
  const cleanNumber=(v)=>Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
  function cleanOpts(file,opts={}){
    const type=String(opts.type||file.type||'application/octet-stream').slice(0,120);
    const kind=opts.kind==='video'||type.startsWith('video/')?'video':'image';
    if(kind==='video'&&file.size>MAX_VIDEO)throw new Error('Video exceeds 100 MB');
    if(kind==='image'&&file.size>MAX_IMAGE)throw new Error('Image exceeds 20 MB');
    if(!(file.size>0))throw new Error('Empty media');
    return {
      id:String(opts.id||newId()).slice(0,180),
      name:String(opts.name||file.name||'Media').slice(0,200),
      type,kind,size:file.size,
      width:cleanNumber(opts.width),height:cleanNumber(opts.height),duration:cleanNumber(opts.duration),
      poster:opts.poster instanceof Blob&&opts.poster.size<=1024*1024?opts.poster:null,
      cloudAssetId:opts.cloudAssetId?String(opts.cloudAssetId).slice(0,300):null,
      createdAt:cleanNumber(opts.createdAt)||Date.now(),
      updatedAt:Date.now()
    };
  }
  function infer(file,opts={}){
    const name=String(opts.name||file.name||'').toLowerCase();
    let type=String(opts.type||file.type||'').toLowerCase(),kind=opts.kind;
    if(!kind){if(type.startsWith('video/')||/\.(mp4|webm|mov)$/.test(name))kind='video';else if(type.startsWith('image/')||/\.(png|jpe?g|gif|webp|svg|bmp|avif|heic|heif)$/.test(name))kind='image';}
    if(!kind)throw new Error('Unsupported media type');
    if(!type||type==='application/octet-stream')type=kind==='video'?(name.endsWith('.webm')?'video/webm':name.endsWith('.mov')?'video/quicktime':'video/mp4'):(name.endsWith('.png')?'image/png':'image/jpeg');
    return {...opts,kind,type};
  }
  async function inspect(file,opts={}){
    const info=infer(file,opts),max=info.kind==='video'?MAX_VIDEO:MAX_IMAGE;
    if(!file.size||file.size>max)throw new Error('Media exceeds file limit');
    if(info.width>0&&info.height>0&&(info.kind!=='video'||info.duration>0))return info;
    const url=URL.createObjectURL(file.type===info.type?file:file.slice(0,file.size,info.type));
    const el=info.kind==='video'?document.createElement('video'):new Image();
    try{
      if(info.kind==='video'){el.preload='auto';el.muted=true;el.playsInline=true;el.style.cssText='position:fixed;left:-10000px;top:-10000px;width:2px;height:2px;opacity:0;pointer-events:none';el.setAttribute('aria-hidden','true');document.body.appendChild(el);}
      await new Promise((resolve,reject)=>{
        const event=info.kind==='video'?'loadeddata':'load';
        const clean=()=>{clearTimeout(timer);el.removeEventListener(event,onload);el.removeEventListener('error',onerror);};
        const onload=()=>{clean();resolve();},onerror=()=>{clean();reject(new Error('Media decode failed'));},timer=setTimeout(()=>{clean();reject(new Error('Media decode timed out'));},14000);
        el.addEventListener(event,onload,{once:true});el.addEventListener('error',onerror,{once:true});el.src=url;if(info.kind==='video')el.load();
      });
      const width=info.kind==='video'?el.videoWidth:el.naturalWidth,height=info.kind==='video'?el.videoHeight:el.naturalHeight,duration=info.kind==='video'?el.duration:null;
      if(!(width>0&&height>0)||(info.kind==='video'&&!(Number.isFinite(duration)&&duration>0)))throw new Error('No decodable visual');
      const c=document.createElement('canvas'),scale=Math.min(1,420/Math.max(width,height));c.width=Math.max(1,Math.round(width*scale));c.height=Math.max(1,Math.round(height*scale));const ctx=c.getContext('2d');ctx.fillStyle='#15171a';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(el,0,0,c.width,c.height);
      const poster=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.78));
      return {...info,width,height,duration,poster};
    }finally{if(info.kind==='video'){el.pause();el.removeAttribute('src');el.load();el.remove();}URL.revokeObjectURL(url);}
  }
  async function put(file,opts={}){
    if(!(file instanceof Blob))throw new TypeError('Expected Blob or File');
    const ns=scope();const verified=await inspect(file,opts),info=cleanOpts(file,verified);if(scope()!==ns)throw new Error('Account changed while importing');
    const blob=file.type===info.type?file:file.slice(0,file.size,info.type);
    await operation('readwrite',store=>requestResult(store.put({...info,scope:ns,blob})));
    if(scope()!==ns)throw new Error('Account changed while importing');return info;
  }
  async function get(id){
    const ns=scope(),record=await operation('readonly',store=>requestResult(store.get([ns,String(id)])));
    if(scope()!==ns)throw new Error('Account changed');return record?{blob:record.blob,metadata:metadata(record)}:null;
  }
  async function list(){
    const ns=scope(),records=await operation('readonly',store=>requestResult(store.index('byScope').getAll(IDBKeyRange.only(ns))));
    if(scope()!==ns)throw new Error('Account changed');return records.map(metadata).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  }
  async function remove(id){
    const ns=scope();await operation('readwrite',store=>requestResult(store.delete([ns,String(id)])));if(scope()!==ns)throw new Error('Account changed');
  }
  async function update(id,patch={}){
    const ns=scope();
    return operation('readwrite',async store=>{
      const record=await requestResult(store.get([ns,String(id)]));
      if(!record)return null;if(scope()!==ns)throw new Error('Account changed');
      if(Object.hasOwn(patch,'cloudAssetId'))record.cloudAssetId=patch.cloudAssetId?String(patch.cloudAssetId).slice(0,300):null;
      if(Object.hasOwn(patch,'name')&&patch.name)record.name=String(patch.name).slice(0,200);
      record.updatedAt=Date.now();await requestResult(store.put(record));return metadata(record);
    });
  }
  window.DemoLabMedia={ready,put,add:put,get,list,remove,update};
})();

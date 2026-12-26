/* DemoLab: local, silent real-time composition export with browser codecs. */
(() => {
  'use strict';
  const formats=()=>{
    if(!window.MediaRecorder||!canvas.captureStream)return [];
    return [
      {mime:'video/mp4;codecs=avc1.42001f',name:'MP4 · H.264',ext:'mp4'},
      {mime:'video/mp4',name:'MP4',ext:'mp4'},
      {mime:'video/webm;codecs=vp9',name:'WebM · VP9',ext:'webm'},
      {mime:'video/webm;codecs=vp8',name:'WebM · VP8',ext:'webm'},
      {mime:'video/webm',name:'WebM',ext:'webm'}
    ].filter(x=>MediaRecorder.isTypeSupported(x.mime)).filter((x,i,a)=>a.findIndex(y=>y.ext===x.ext)===i);
  };
  const qualityDimensions=(format,quality)=>{const vertical=format==='9:16',square=format==='1:1';const h=quality===1080?1080:720,w=quality===1080?1920:1280;return square?[h,h]:vertical?[h,w]:[w,h];};
  const delay=ms=>new Promise(r=>setTimeout(r,ms));
  function once(el,event,timeout=10000){return new Promise((ok,bad)=>{const clean=()=>{clearTimeout(timer);el.removeEventListener(event,on);el.removeEventListener('error',fail)};const on=()=>{clean();ok()};const fail=()=>{clean();bad(new Error(tr('Le média ne peut pas être décodé.','Media cannot be decoded.')))};const timer=setTimeout(()=>{clean();bad(new Error(tr('Le média met trop de temps à charger.','Media loading timed out.')))},timeout);el.addEventListener(event,on,{once:true});el.addEventListener('error',fail,{once:true});});}
  let busy=false,cancelled=false;
  async function render(opt,onProgress){
    if(busy)return;
    const total=length();
    if(!(total>0&&total<=60))throw new Error(tr('L’export de cette version est limité à 60 secondes de montage.','This version exports timelines up to 60 seconds.'));
    if(project.scenes.length>24)throw new Error(tr('Limite technique : 24 scènes par export.','Technical limit: 24 scenes per export.'));
    if(document.hidden)throw new Error(tr('Gardez cet onglet ouvert au premier plan.','Keep this tab visible and active.'));
    const issue=typeof getProjectExportIssue==='function'?getProjectExportIssue():null;if(issue)throw new Error(issue);
    if(mediaBusy)throw new Error(tr('Attendez la fin de l’import.','Wait for the import to finish.'));
    busy=true;cancelled=false;
    const original={current,selected,loop,playing};
    const prepared=new Map(),urls=[],elements=[],chunks=[];
    let stream=null,recorder=null,hidden=false,active=null;
    const visibility=()=>{if(document.hidden)hidden=true;};
    document.addEventListener('visibilitychange',visibility);
    const check=()=>{if(cancelled)throw new Error(tr('Export annulé.','Export cancelled.'));if(hidden)throw new Error(tr('Export interrompu : l’onglet doit rester visible.','Export stopped: the tab must stay visible.'));};
    try{
      playing=false;loop=false;stopActiveVideo(true);updatePlay();
      onProgress(0,tr('Préparation des médias…','Preparing media…'));
      if(typeof prepareBrandAssets==='function')await prepareBrandAssets();
      for(const s of project.scenes){
        check();if(s.textOnly){prepared.set(s.id,{kind:'text-only'});continue;}let url=null,kind='image';
        if(s.mediaId){
          const record=await window.DemoLabMedia?.get(s.mediaId);
          if(!record?.blob)throw new Error(tr('Média introuvable : ','Missing media: ')+(s.mediaName||s.name));
          url=URL.createObjectURL(record.blob);urls.push(url);kind=record.kind||s.mediaKind||'image';
        }else if(s.image){url=s.image;}else{prepared.set(s.id,null);continue;}
        if(kind==='video'){
          const el=document.createElement('video');el.preload='auto';el.muted=true;el.playsInline=true;el.className='decoder-media';el.setAttribute('aria-hidden','true');document.body.appendChild(el);elements.push(el);
          const loaded=once(el,'loadeddata');el.src=url;el.load();await loaded;check();
          if(!Number.isFinite(el.duration)||!el.videoWidth)throw new Error(tr('Vidéo non compatible : ','Unsupported video: ')+s.name);
          const start=clamp(Number(s.videoStart||0),0,Math.max(0,el.duration-.03));
          if(Math.abs(el.currentTime-start)>.015){const seeked=once(el,'seeked');el.currentTime=start;await seeked;}
          prepared.set(s.id,{kind:'video',element:el,id:s.mediaId,width:el.videoWidth,height:el.videoHeight,start});
        }else{
          const el=new Image();el.src=url;await el.decode();check();
          if(!el.naturalWidth)throw new Error(tr('Image non compatible : ','Unsupported image: ')+s.name);
          // Register decoded image for the 2D and 3D rendering paths.
          images.set(url,el);prepared.set(s.id,{kind:'image',url,id:s.mediaId,element:el});
        }
      }
      check();
      window.DemoLabExportFrame=(s,local)=>prepared.get(s.id)||null;
      window.DemoLabExportActive=true;
      const [w,h]=qualityDimensions(project.format,opt.quality);canvas.width=w;canvas.height=h;
      selected=0;current=0;draw();
      stream=canvas.captureStream(30);
      if(!stream.getVideoTracks().length)throw new Error(tr('Capture indisponible.','Canvas capture unavailable.'));
      recorder=new MediaRecorder(stream,{mimeType:opt.mime,videoBitsPerSecond:opt.quality===1080?8000000:4000000});
      let recorderError=null;
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onerror=e=>{recorderError=e.error||new Error('Codec error')};
      const stopped=new Promise(resolve=>recorder.addEventListener('stop',resolve,{once:true}));
      active=prepared.get(project.scenes[0].id);
      if(active?.kind==='video')await active.element.play();
      recorder.start(500);
      const startTime=performance.now();
      let previous=0;
      // Wall-clock timeline, 30 fps target. Slow devices may skip frames.
      await new Promise((resolve,reject)=>{
        const step=()=>{
          try{
            check();if(recorderError)throw recorderError;
            const elapsed=(performance.now()-startTime)/1000;
            current=Math.min(total-.001,elapsed);
            selected=indexAt(current);
            if(selected!==previous){
              active?.element?.pause();active=prepared.get(project.scenes[selected].id);previous=selected;
              if(active?.kind==='video')active.element.play().catch(e=>{recorderError=e;});
            }
            if(active?.kind==='video'&&active.element.error)throw new Error(tr('Erreur de lecture vidéo.','Video playback failed.'));
            draw();onProgress(Math.min(1,elapsed/total),tr('Encodage local…','Local encoding…'));
            if(elapsed>=total){resolve();return;}
            requestAnimationFrame(step);
          }catch(e){reject(e);}
        };requestAnimationFrame(step);
      });
      if(recorder.state!=='inactive')recorder.stop();
      await stopped;check();if(recorderError)throw recorderError;
      const type=recorder.mimeType||opt.mime,blob=new Blob(chunks,{type});
      if(!blob.size)throw new Error(tr('Aucune image encodée.','No encoded frames.'));
      const ext=type.includes('mp4')?'mp4':'webm';
      return {blob,ext,w,h,seconds:total};
    }finally{
      if(recorder&&recorder.state!=='inactive'){try{recorder.stop()}catch{}}
      stream?.getTracks().forEach(t=>t.stop());
      for(const el of elements){el.pause();el.removeAttribute('src');el.load();el.remove();}
      for(const url of urls){images.delete(url);URL.revokeObjectURL(url);}
      delete window.DemoLabExportFrame;delete window.DemoLabExportActive;
      document.removeEventListener('visibilitychange',visibility);
      current=original.current;selected=original.selected;loop=original.loop;playing=false;updatePlay();
      busy=false;resize();renderAll();
    }
  }
  window.DemoLabVideoExport={formats,qualityDimensions,render,cancel:()=>{cancelled=true;},busy:()=>busy};
  $('exportBtn').disabled=false;$('exportBtn').title=tr('Exporter le montage','Export timeline');
  $('exportBtn').onclick=()=>{
    const available=formats();
    modal(tr('Exporter le montage','Export timeline'),
      '<p>'+tr('Créez une vraie vidéo à partir de la chronologie. Encodage local, sans transfert de vos médias.','Create a real video from the timeline. Local encoding, no upload of your media.')+'</p>'+
      '<div class="modal-row"><div><b>'+tr('Vidéo HD','HD video')+'</b><span>'+tr('720p / 1080p · cible 30 i/s · sans son · 60 s max.','720p / 1080p · target 30 fps · silent · 60 s max.')+'</span></div></div>'+
      '<div class="modal-row"><label for="videoQuality">'+tr('Qualité','Quality')+'</label><select id="videoQuality" class="secondary"><option value="720">720p HD</option><option value="1080" selected>1080p Full HD</option></select></div>'+
      '<div class="modal-row"><label for="videoCodec">'+tr('Format disponible','Available format')+'</label><select id="videoCodec" class="secondary">'+available.map(x=>'<option value="'+escapeHtml(x.mime)+'">'+escapeHtml(x.name)+'</option>').join('')+'</select></div>'+
      '<p id="exportStatus" role="status">'+(available.length?tr('Laissez cet onglet au premier plan pendant le rendu. Le son source n’est pas inclus dans cet export.','Keep this tab visible during rendering. Source audio is not included in this export.'):tr('Aucun encodeur vidéo compatible détecté. Essayez Edge ou Chrome.','No compatible video encoder detected. Try Edge or Chrome.'))+'</p>'+
      '<progress id="videoProgress" max="1" value="0" style="width:100%;display:none" hidden></progress><div class="modal-row"><button id="videoGo" class="primary" '+(!available.length?'disabled':'')+'>'+tr('Générer la vidéo','Render video')+'</button><button id="videoCancel" class="secondary" style="display:none" hidden>'+tr('Annuler','Cancel')+'</button></div><div id="videoFile"></div>'+
      '<div class="modal-row"><div><b>PNG</b><span>'+tr('Image de la composition actuelle','Current composition still')+'</span></div><button class="secondary" id="pngExport">'+tr('Télécharger','Download')+'</button></div><div class="modal-row"><div><b>JSON</b><span>'+tr('Projet éditable · références locales','Editable project · local references')+'</span></div><button class="secondary" id="jsonExport">'+tr('Télécharger','Download')+'</button></div>');
    let outputUrl=null;
    const dlg=$('modal'),status=$('exportStatus'),progress=$('videoProgress'),go=$('videoGo'),cancel=$('videoCancel'),file=$('videoFile');
    const cleanup=()=>{if(busy)cancelled=true;if(outputUrl)URL.revokeObjectURL(outputUrl);dlg.removeEventListener('close',cleanup);};dlg.addEventListener('close',cleanup);
    $('pngExport').onclick=async()=>{if(busy)return;const issue=typeof getSceneExportIssue==='function'?getSceneExportIssue(currentScene()):null;if(issue){toast(issue);return;}try{if(typeof prepareBrandAssets==='function')await prepareBrandAssets([currentScene()]);draw();if(currentVisual?.kind==='missing'){toast(tr('Attendez le chargement du média.','Wait for media to load.'));return;}canvas.toBlob(b=>{if(b)download(b,'demolab-scene.png')},'image/png')}catch(e){toast(e.message)}};
    $('jsonExport').onclick=()=>{if(!busy)download(new Blob([JSON.stringify({version:3,project},null,2)],{type:'application/json'}),'demolab-project.json')};
    cancel.onclick=()=>{cancelled=true;};
    go.onclick=async()=>{
      if(busy)return;
      if(outputUrl)URL.revokeObjectURL(outputUrl);file.replaceChildren();
      progress.hidden=false;progress.style.display='block';cancel.hidden=false;cancel.style.display='';
      for(const id of ['videoGo','videoQuality','videoCodec','pngExport','jsonExport'])$(id).disabled=true;
      try{
        const result=await render({quality:Number($('videoQuality').value),mime:$('videoCodec').value},(n,msg)=>{progress.value=n;status.textContent=msg+' '+Math.round(n*100)+' %'});
        if(!dlg.open||!result)return;
        outputUrl=URL.createObjectURL(result.blob);status.textContent=tr('Vidéo prête : ','Video ready: ')+result.w+' × '+result.h+' · '+Math.round(result.seconds)+' s · '+(result.blob.size/1048576).toFixed(1)+' Mo';
        const link=document.createElement('a');link.className='primary';link.textContent=tr('Télécharger la vidéo','Download video');link.href=outputUrl;link.download='demolab-'+project.name.replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,60)+'.'+result.ext;link.style.display='inline-block';file.append(link);
        const preview=document.createElement('video');preview.controls=true;preview.muted=true;preview.playsInline=true;preview.src=outputUrl;preview.style.cssText='width:100%;max-height:180px;margin-top:12px;border-radius:8px';file.append(preview);
      }catch(e){status.textContent=String(e?.message||e);}
      finally{cancel.hidden=true;cancel.style.display='none';for(const id of ['videoGo','videoQuality','videoCodec','pngExport','jsonExport']){const el=$(id);if(el)el.disabled=false;}}
    };
  };
})();

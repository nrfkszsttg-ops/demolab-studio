/* DemoLab reusable brand identity: local, account scoped, no external upload. */
(() => {
 'use strict';
 if(typeof modal!=='function'||typeof project==='undefined')return;
 const KEY='demolab-brand-v1',MAX=5*1024*1024;
 const validColor=(v,f)=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:f;
 const validLogo=v=>typeof v==='string'&&v.length<=350000&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v);
 function getKit(){let raw={};try{raw=JSON.parse(storage.getItem(KEY)||'{}')||{};}catch{}return {name:typeof raw.name==='string'?raw.name.slice(0,70):'',color:validColor(raw.color,'#4169f5'),secondary:validColor(raw.secondary,'#111113'),font:typeof raw.font==='string'?raw.font:'Inter',logoId:typeof raw.logoId==='string'?raw.logoId:null,logoData:validLogo(raw.logoData)?raw.logoData:null};}
 function saveKit(kit){try{const prior=JSON.parse(storage.getItem(KEY)||'{}')||{};const answer=storage.setItem(KEY,JSON.stringify({...prior,...kit}));if(answer===false)throw Error('Storage unavailable');return true;}catch{toast(tr('Impossible d’enregistrer votre identité locale.','Unable to save your local brand kit.'));return false}}
 function gcBrandAssets(){const ids=new Set([...project.scenes,...(project.clipTrash||[]).map(x=>x.scene)].filter(s=>s&&s.brandLogoId).map(s=>s.brandLogoId));for(const key of Object.keys(project.brandAssets||{}))if(!ids.has(key))delete project.brandAssets[key];}
 function applyKit(kit,all=false,background=false){
  if(!project.scenes.length)return false;
  stopEditingPlayback();checkpoint();
  const logoId=kit.logoData?(kit.logoId||uid()):null;
  if(logoId)project.brandAssets={...(project.brandAssets||{}),[logoId]:kit.logoData};
  const scenes=all?project.scenes:[currentScene()];
  scenes.forEach(s=>{Object.assign(s,{brandEnabled:true,brandName:kit.name,brandColor:kit.color,brandSecondary:kit.secondary,brandLogoId:logoId});if(background)s.bg=kit.secondary;});
  gcBrandAssets();renderAll();save();return true;
 }
 function removeCurrent(){stopEditingPlayback();checkpoint();Object.assign(currentScene(),{brandEnabled:false,brandName:'',brandColor:'',brandSecondary:'',brandLogoId:null});gcBrandAssets();renderAll();save();toast(tr('Identité retirée de cette scène. La configuration enregistrée est conservée.','Brand removed from this scene. Saved kit retained.'));}
 async function normalizeLogo(file){
  if(!(file instanceof Blob)||!file.size||file.size>MAX||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error(tr('Choisissez un logo PNG, JPEG ou WebP de 5 Mo maximum.','Choose a PNG, JPEG or WebP logo up to 5 MB.'));
  const head=new Uint8Array(await file.slice(0,12).arrayBuffer()),png=head[0]===137&&head[1]===80&&head[2]===78&&head[3]===71,
        jpg=head[0]===255&&head[1]===216&&head[2]===255,webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP';
  if(!((file.type==='image/png'&&png)||(file.type==='image/jpeg'&&jpg)||(file.type==='image/webp'&&webp)))throw Error(tr('Format réel du fichier incompatible.','Actual file format is unsupported.'));
  const url=URL.createObjectURL(file);try{
   const img=new Image();img.src=url;await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>36e6)throw Error(tr('Dimensions de l’image incompatibles.','Unsupported image dimensions.'));
   const c=document.createElement('canvas'),context=c.getContext('2d');for(const maxDimension of [512,400,320,256,192]){
    const ratio=Math.min(1,maxDimension/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));context.clearRect(0,0,c.width,c.height);context.drawImage(img,0,0,c.width,c.height);
    const data=c.toDataURL('image/png');if(validLogo(data))return {logoData:data,logoId:uid()};
   }
   throw Error(tr('Le logo reste trop volumineux après optimisation.','Logo remains too large after optimization.'));
  }finally{URL.revokeObjectURL(url)}
 }
 const button=document.createElement('button');button.id='brandKitBtn';button.className='secondary brand-tool';button.dataset.icon='palette';button.textContent=tr('Identité','Brand');button.title=tr('Identité visuelle réutilisable','Reusable brand identity');document.querySelector('.top-actions').insertBefore(button,document.getElementById('helpBtn'));iconsIn(document.querySelector('.top-actions'));
 let openEpoch=0;
 function open(){
  const epoch=++openEpoch,kit=getKit();let editing=kit,loading=false;
  modal(tr('Identité visuelle','Brand identity'),'<p>'+tr('Créez une identité réutilisable pour votre espace de travail. Elle est enregistrée sur cet appareil dans votre espace de compte. Appliquez-la à une scène ou au montage entier.','Create reusable branding for your workspace. It is stored on this device in your account scope. Apply it to one scene or the whole edit.')+'</p><div class="brand-kit-preview" id="brandKitPreview"><div class="brand-kit-logo" id="brandKitLogo"></div><div class="brand-kit-copy"><b id="brandKitPreviewName"></b><span>'+tr('Votre identité · aperçu','Your brand · preview')+'</span><div class="brand-kit-swatches"><i id="brandChipPrimary"></i><i id="brandChipSecondary"></i></div></div></div><div class="field"><label for="brandKitName">'+tr('Nom de marque','Brand name')+'</label><input id="brandKitName" maxlength="70" value="'+escapeHtml(kit.name)+'" placeholder="'+tr('Votre organisation','Your organization')+'"></div><div class="brand-kit-colors"><label for="brandKitPrimary">'+tr('Couleur principale','Primary color')+'<input type="color" id="brandKitPrimary" value="'+kit.color+'"></label><label for="brandKitSecondary">'+tr('Couleur secondaire','Secondary color')+'<input type="color" id="brandKitSecondary" value="'+kit.secondary+'"></label></div><div class="brand-kit-upload"><input type="file" id="brandKitFile" accept="image/png,image/jpeg,image/webp"><button class="secondary" id="brandKitDeleteLogo">'+tr('Retirer le logo','Remove logo')+'</button></div><p class="muted">'+tr('PNG, JPEG ou WebP · 5 Mo maximum. Logo optimisé sans envoi réseau. Les copies cloud de projet ne contiennent pas le fichier logo.','PNG, JPEG or WebP · up to 5 MB. Logo optimized without a network upload. Cloud project copies do not contain the logo file.')+'</p><label class="source-audio"><input type="checkbox" id="brandKitBackground"> '+tr('Appliquer aussi la couleur secondaire au fond des scènes','Also apply the secondary color to scene backgrounds')+'</label><p class="muted" id="brandKitStatus" role="status"></p><div class="brand-kit-actions"><button class="secondary" id="brandKitSave">'+tr('Enregistrer le kit','Save kit')+'</button><button class="primary" id="brandKitApply">'+tr('Appliquer à la scène','Apply to scene')+'</button><button class="primary" id="brandKitApplyAll">'+tr('Appliquer à toutes','Apply to all')+'</button></div><button class="secondary" id="brandKitClear" style="margin-top:9px" '+(!currentScene().brandEnabled?'disabled':'')+'>'+tr('Retirer de la scène sélectionnée','Remove from selected scene')+'</button>');
  const get=id=>document.getElementById(id);const alive=()=>epoch===openEpoch&&document.getElementById('modal').open&&!!get('brandKitName');
  const refresh=()=>{
   editing.name=get('brandKitName').value.trim().slice(0,70);editing.color=validColor(get('brandKitPrimary').value,kit.color);editing.secondary=validColor(get('brandKitSecondary').value,kit.secondary);
   get('brandKitPreviewName').textContent=editing.name||tr('Nom de votre marque','Your brand name');
   get('brandChipPrimary').style.background=editing.color;get('brandChipSecondary').style.background=editing.secondary;
   const box=get('brandKitLogo');box.replaceChildren();if(editing.logoData){const img=document.createElement('img');img.src=editing.logoData;img.alt=tr('Logo importé','Imported logo');box.appendChild(img);}else{box.innerHTML=ico('image');}
   get('brandKitDeleteLogo').disabled=!editing.logoData||loading;
  };
  const status=msg=>{const el=get('brandKitStatus');if(el)el.textContent=msg;};
  for(const id of ['brandKitName','brandKitPrimary','brandKitSecondary'])get(id).oninput=refresh;
  get('brandKitFile').onchange=async e=>{const f=e.target.files?.[0];if(!f||loading)return;loading=true;['brandKitApply','brandKitApplyAll','brandKitSave'].forEach(id=>get(id).disabled=true);status(tr('Optimisation du logo…','Optimizing logo…'));try{const normalized=await normalizeLogo(f);if(!alive())return;Object.assign(editing,normalized);status(tr('Logo chargé localement.','Logo loaded locally.'));}catch(err){if(alive())status(String(err?.message||err));}finally{loading=false;if(alive()){['brandKitApply','brandKitApplyAll','brandKitSave'].forEach(id=>get(id).disabled=false);refresh();}}};
  get('brandKitDeleteLogo').onclick=()=>{editing.logoId=null;editing.logoData=null;get('brandKitFile').value='';refresh();status(tr('Le logo sera retiré du kit enregistré après enregistrement.','The logo will be removed from the saved kit after saving.'));};
  get('brandKitSave').onclick=()=>{refresh();if(!loading&&saveKit(editing)){status(tr('Identité enregistrée localement.','Brand kit saved locally.'));}};
  const apply=all=>{refresh();if(loading||!saveKit(editing))return;const useBackground=get('brandKitBackground').checked;if(applyKit(editing,all,useBackground)){get('modal').close();toast(all?tr('Identité appliquée à toutes les scènes. Annulable.','Brand applied to all scenes. Undo available.'):tr('Identité appliquée à la scène. Annulable.','Brand applied to scene. Undo available.'));}};
  get('brandKitApply').onclick=()=>apply(false);get('brandKitApplyAll').onclick=()=>apply(true);get('brandKitClear').onclick=()=>{removeCurrent();get('modal').close();};
  refresh();
 }
 button.onclick=open;
 window.DemoLabBrand={open,getKit};
 if(new URLSearchParams(location.search).get('brand')==='1')open();
})();

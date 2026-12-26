// Startup gate. No workspace, IndexedDB, local project JSON or 3D application
// module is loaded until Supabase getUser and same-origin server admission pass.
(async()=>{
 'use strict';
 const html=document.documentElement;
 const screen=document.getElementById('authScreen');
 const protectedContent=document.getElementById('protectedContent');
 let english=false;
 try{english=localStorage.getItem('demolab-lang')==='en';}catch{}
 const label=(fr,en)=>english?en:fr;
 if(screen){screen.querySelector('b').textContent=label('Accès privé à DemoLab','Private access to DemoLab');screen.querySelector('p').textContent=label('Vérification de votre compte et de la session sécurisée…','Verifying your account and secure session…');screen.querySelector('a').textContent=label('Retour à la connexion','Back to sign in');}
 const cloud=window.DemoLabCloud;
 const reject=(reason='verification')=>{
   html.dataset.authState='locked';
   if(protectedContent)protectedContent.hidden=true;
   location.replace('login.html?reason='+encodeURIComponent(reason));
 };
 function load(src,module=false){
   return new Promise((resolve,reject)=>{
     // Prevent stale bootstrap from loading code after a concurrent logout.
     if(!cloud?.isAdmitted?.()){reject(new Error('Session no longer verified'));return;}
     const script=document.createElement('script');script.src=src;if(module)script.type='module';
     script.onload=resolve;script.onerror=()=>reject(new Error('Failed to load '+src));
     document.body.appendChild(script);
   });
 }
 try{
   if(!cloud)throw new Error('Authentication unavailable');
   await cloud.ready;
   const session=await cloud.getSession();
   if(!session?.user?.id||!cloud.isAdmitted())return reject(cloud.getBootError?.()==='bridge-unavailable'?'server-unavailable':'verification');
   const page=location.pathname.split('/').pop()||'index.html';
   if(page==='index.html'){
     // Landing is account-only but does not touch project storage.
     await load('landing.js');
     await load('landing-scene.js',true);
   }else{
     await load('media-store.js');
     try{await window.DemoLabMedia?.ready;}catch{}
     await load('project-pack.js');
     if(page==='editor.html'){
       // Layout-dependent canvas sizing happens after content is visible.
       if(!cloud.isAdmitted())return reject('session-expired');
       html.dataset.authState='granted';if(protectedContent)protectedContent.hidden=false;
       await load('app.js');
       await load('ai-panel.js');
       await load('video-export.js');
       await load('brand-kit.js');
       // Three.js failure may still leave the intentional compatible 2D preview.
       try{await load('device3d.js',true);}catch{}
     }else{
       if(!cloud.isAdmitted())return reject('session-expired');
       html.dataset.authState='granted';if(protectedContent)protectedContent.hidden=false;
       await load('dashboard.js');
     }
   }
   if(!cloud.isAdmitted())return reject('session-expired');
   html.dataset.authState='granted';if(protectedContent)protectedContent.hidden=false;
   // Re-measure layout after the content gate opens (especially the landing canvas).
   window.dispatchEvent(new Event('resize'));
 }catch(error){
   html.dataset.authState='locked';if(protectedContent)protectedContent.hidden=true;
   // Auth and resource failures are fail-closed; do not reveal a partially loaded app.
   if(cloud?.isAdmitted?.()&&screen){
     screen.querySelector('p').textContent=label('Le studio n’a pas pu être chargé. Retournez à la connexion et réessayez.','The studio could not load. Return to sign in and try again.');
     screen.querySelector('.authSpinner').hidden=true;
   }else reject('verification');
 }
})();

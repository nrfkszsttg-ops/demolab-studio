(() => {
  'use strict';
  const cfg=window.DEMOLAB_CONFIG||{};
  const scopedKeys=new Set(['demolab-projects-v1','demolab-current','demolab-media-v1','demolab-brand-v1','demolab-cloud-media-v1']);
  const protectedPage=document.documentElement.dataset.protected==='true';
  const COOKIE_TTL=15*60*1000,RENEW_EVERY=3*60*1000;
  let verified=null,scope='locked',bootError=null,client=null,expiresAt=0,refreshAt=0,verification=null,authEpoch=0,signingOut=false;
  function isAdmitted(){return !!verified&&!signingOut&&Date.now()<expiresAt;}
  function keyFor(k){
    if(!scopedKeys.has(k))return k;
    if(!isAdmitted())throw new Error('Authenticated workspace required.');
    return 'demolab-account:'+scope.slice(5)+':'+k;
  }
  const store={scope:()=>isAdmitted()?scope:'locked',key:keyFor,getItem(k){try{return localStorage.getItem(keyFor(k))}catch{return null}},setItem(k,v){localStorage.setItem(keyFor(k),String(v))},removeItem(k){localStorage.removeItem(keyFor(k))}};
  window.DemoLabStorage=store;
  if(window.supabase&&cfg.url&&cfg.publishableKey&&/^https?:$/.test(location.protocol)){
    client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'demolab-auth-session-v2'}});
  }
  const safeSession=()=>isAdmitted()?{user:{...verified.user},expires_at:verified.expires_at}:null;
  function invalidate(reason='verification',redirect=false){
    verified=null;scope='locked';expiresAt=0;refreshAt=0;
    const wasOpen=document.documentElement.dataset.authState==='granted'||document.documentElement.dataset.accountVerified==='true';
    if(protectedPage||wasOpen)document.documentElement.dataset.authState='locked';
    if(wasOpen&&redirect){
      window.dispatchEvent(new CustomEvent('demolab-auth-lost',{detail:{reason}}));
      location.replace('login.html?reason='+encodeURIComponent(reason));
    }
  }
  async function bridge(path,body){
    // Token goes directly from SDK to a same-origin API. No URL, log, storage key,
    // DOM property or globally exposed function contains it.
    if(!/^https?:$/.test(location.protocol))throw new Error('DemoLab server required.');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(path,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
      if(response.status!==204){const err=new Error('DemoLab session server refused access.');err.code='bridge';throw err;}
    }catch(error){const err=new Error('DemoLab session server unavailable.');err.code='bridge';throw err;}
    finally{clearTimeout(timer);}
  }
  const clearBridge=()=>bridge('/api/logout',{});
  async function verifyAdmission(){
    const epoch=authEpoch,prior=verified?.user?.id;
    if(!client||signingOut){invalidate('verification',false);return null;}
    try{
      const {data,error}=await client.auth.getSession();if(error)throw error;
      const session=data?.session;
      if(!session?.access_token){
        const wasOpen=!!verified||document.documentElement.dataset.authState==='granted';
        invalidate('session-expired',wasOpen);
        await clearBridge().catch(()=>{});
        return null;
      }
      const token=session.access_token;
      const {data:actual,error:e}=await client.auth.getUser(token);
      const user=actual?.user;
      if(e||!user?.id||!user.email_confirmed_at){const err=e||new Error('Confirmed account required.');err.code=err.code||'unverified';throw err;}
      // Open workspace never changes its account scope underneath loaded local state.
      if(prior&&prior!==user.id&&(protectedPage||document.documentElement.dataset.accountVerified==='true')){
        invalidate('account-changed',true);return null;
      }
      const sdkExpiry=Number(session.expires_at)*1000;
      if(!Number.isFinite(sdkExpiry)||sdkExpiry<=Date.now())throw new Error('Supabase session expired.');
      if(epoch!==authEpoch||signingOut)return null;
      await bridge('/api/session',{access_token:token});
      // Logout or a changed session may have raced the HTTP response; do not unlock.
      if(epoch!==authEpoch||signingOut){await clearBridge().catch(()=>{});return null;}
      const now=Date.now();
      verified={user:{id:user.id,email:user.email},expires_at:session.expires_at};
      scope='acct:'+user.id;expiresAt=Math.min(sdkExpiry,now+COOKIE_TTL);
      refreshAt=Math.min(now+RENEW_EVERY,Math.max(now+10000,expiresAt-60000));bootError=null;
      return safeSession();
    }catch(error){
      bootError=error?.code==='bridge'?'bridge-unavailable':'verification-failed';
      const wasOpen=!!verified||document.documentElement.dataset.authState==='granted'||document.documentElement.dataset.accountVerified==='true';
      invalidate(error?.code==='bridge'?'server-unavailable':'session-expired',wasOpen);
      // A stale same-origin session cookie must not survive a failed verified login.
      await clearBridge().catch(()=>{});
      return null;
    }
  }
  function refreshAccess(force=false){
    if(signingOut)return Promise.resolve(null);
    if(!force&&isAdmitted()&&Date.now()<refreshAt)return Promise.resolve(safeSession());
    if(verification)return verification;
    verification=verifyAdmission().finally(()=>{verification=null;});return verification;
  }
  const ready=refreshAccess(true);
  async function check(){await ready;if(!client)throw new Error('Démarrez DemoLab via son serveur local HTTP.');if(!isAdmitted()||Date.now()>=refreshAt)await refreshAccess(true);if(!isAdmitted())throw new Error('Connexion vérifiée requise.');return verified;}
  const redirect=()=>location.origin+'/account.html';
  function validEmail(email){return typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)}
  function admissionError(){return bootError==='bridge-unavailable'?new Error('Le serveur de session DemoLab est indisponible.'):new Error('Confirmez votre adresse avant de vous connecter.');}
  async function signUp(email,password){
    await ready;if(!client)throw new Error('Serveur local requis.');
    if(!validEmail(email)||typeof password!=='string'||password.length<12)throw new Error('Adresse valide et mot de passe de 12 caractères minimum.');
    const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect()}});
    if(error)throw error;
    if(data?.session){await refreshAccess(true);if(!isAdmitted())throw admissionError();return {confirmed:true};}
    return {confirmed:false};
  }
  async function signIn(email,password){
    await ready;if(!client)throw new Error('Serveur local requis.');
    if(!validEmail(email)||!password)throw new Error('Adresse et mot de passe requis.');
    const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;
    await refreshAccess(true);if(!isAdmitted())throw admissionError();return safeSession();
  }
  async function signOut(){
    await ready;signingOut=true;authEpoch++;
    // Mask loaded workspace immediately; preserve local data in its per-account namespace.
    invalidate('signed-out',false);
    let serverError=null,sdkError=null;
    try{if(verification)await verification.catch(()=>{});await clearBridge();}catch(e){serverError=e;}
    try{if(client){const {error}=await client.auth.signOut({scope:'local'});if(error)sdkError=error;}}catch(e){sdkError=e;}
    finally{signingOut=false;invalidate('signed-out',false);}
    if(serverError||sdkError){
      // Never restore access unless a fresh SDK+server verification succeeds.
      location.replace('login.html?reason=logout-unconfirmed');throw new Error('Déconnexion non confirmée. Accès verrouillé.');
    }
    location.replace('login.html?reason=signed-out');return true;
  }
  if(client?.auth?.onAuthStateChange)client.auth.onAuthStateChange((event,session)=>{
    // Supabase auth event callbacks must remain synchronous to avoid SDK deadlock.
    if(event==='SIGNED_OUT'&&!signingOut){authEpoch++;invalidate('signed-out',true);setTimeout(()=>clearBridge().catch(()=>{}),0);return;}
    if(session&&(event==='TOKEN_REFRESHED'||event==='SIGNED_IN'||event==='USER_UPDATED')){
      setTimeout(()=>{if(!signingOut)refreshAccess(true);},0);
    }
  });
  const heartbeat=()=>{
    if(!verified||signingOut)return;
    if(!isAdmitted()){
      // Background tabs can outlive the session TTL. Hide before a new verification.
      const wasOpen=document.documentElement.dataset.authState==='granted'||document.documentElement.dataset.accountVerified==='true';
      invalidate('session-expired',wasOpen);return;
    }
    if(Date.now()>=refreshAt)refreshAccess(true);
  };
  setInterval(heartbeat,30000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')heartbeat();});
  window.addEventListener('focus',heartbeat);
  window.addEventListener('pageshow',event=>{if(event.persisted){if(!isAdmitted())invalidate('session-expired',true);else refreshAccess(true);}});
  async function forgotPassword(email){await ready;if(!client||!validEmail(email))throw new Error('Adresse e-mail requise.');const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect()+'?recovery=1'});if(error)throw error;return true;}
  async function updatePassword(password){await check();if(password.length<12)throw new Error('12 caractères minimum.');const {error}=await client.auth.updateUser({password});if(error)throw error;return true;}
  async function getEntitlements(){const s=await check();const {data,error}=await client.from('studio_entitlements').select('plan,credits_remaining,created_at').eq('user_id',s.user.id).maybeSingle();if(error||!data)throw error||new Error('Droits du compte indisponibles.');return {...data,payments_enabled:false};}
  function clean(value,depth=0){if(depth>14)return null;if(typeof value==='string'){if(/^data:|^blob:|^file:/i.test(value))return null;return value.slice(0,20000)}if(Array.isArray(value))return value.slice(0,250).map(x=>clean(x,depth+1));if(value&&typeof value==='object'){const out={};for(const [k,v] of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(k))continue;out[k]=clean(v,depth+1);}return out;}return value;}
  async function syncProjects(projects){const s=await check();if(!Array.isArray(projects)||projects.length>30)throw new Error('Synchronisez 30 projets au maximum.');const rows=projects.map(p=>{if(typeof p.id!=='string'||!p.id.length||p.id.length>120)throw new Error('Identifiant de projet invalide.');const safe=clean(p);if(JSON.stringify(safe).length>250000)throw new Error('Projet trop volumineux.');return {user_id:s.user.id,project_key:p.id,data:safe,updated_at:new Date().toISOString()}});if(!rows.length)return {synced:0};const {error}=await client.from('studio_projects').upsert(rows,{onConflict:'user_id,project_key'});if(error)throw error;return {synced:rows.length};}
  async function loadProjects(){await check();const {data,error}=await client.from('studio_projects').select('data').order('updated_at',{ascending:false}).limit(30);if(error)throw error;return (data||[]).map(r=>r.data);}
  async function edge(action,input={}){await check();if(location.protocol==='https:'){const r=await fetch('/api/cloud',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...input})});const j=await r.json();if(!r.ok)throw new Error(j.error||'Service indisponible.');return j;}const {data,error}=await client.functions.invoke(cfg.edge,{body:{action,...input}});if(error){let payload;try{payload=await error.context?.json()}catch{}throw new Error(payload?.error||error.message||'Service indisponible.');}return data;}
  async function status(){return await edge('status')}
  async function uploadAsset(file){await check();if(!(file instanceof Blob)||file.size<1||file.size>25*1024*1024)throw new Error('Stockage cloud : fichier de 25 Mo maximum.');const mime=file.type||'';const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'];if(!allowed.includes(mime))throw new Error('Format cloud non pris en charge.');const slot=await edge('reserveAsset',{name:(file.name||'media').slice(0,180),mime,size:file.size});try{const {error}=await client.storage.from('demolab-media').upload(slot.path,file,{contentType:mime,upsert:false,cacheControl:'0'});if(error)throw error;return {id:slot.id,assetId:slot.id,name:slot.name,size:file.size,type:mime};}catch(e){try{await edge('deleteAsset',{assetId:slot.id})}catch{}throw e;}}
  async function listAssets(){await check();const {data,error}=await client.from('studio_assets').select('id,original_name,mime_type,bytes_declared,created_at').order('created_at',{ascending:false});if(error)throw error;return (data||[]).map(r=>({id:r.id,name:r.original_name,type:r.mime_type,size:r.bytes_declared,createdAt:r.created_at}));}
  async function downloadAsset(id){await check();const {data,error}=await client.from('studio_assets').select('object_path').eq('id',id).maybeSingle();if(error||!data)throw error||new Error('Média introuvable.');const result=await client.storage.from('demolab-media').download(data.object_path);if(result.error)throw result.error;return result.data;}
  async function deleteAsset(assetId){return edge('deleteAsset',{assetId});}
  async function generate(brief,requestId,consent){return edge('ai',{brief,requestId,consent:consent===true});}
  window.DemoLabCloud={ready,configured:!!client,getSession:async()=>{await ready;if(isAdmitted()&&Date.now()>=refreshAt)await refreshAccess(true);return safeSession()},isAdmitted,refreshAccess:()=>refreshAccess(true),getBootError:()=>bootError,signUp,signIn,signOut,forgotPassword,updatePassword,getEntitlements,syncProjects,loadProjects,uploadAsset,listAssets,downloadAsset,deleteAsset,status,generate};
})();

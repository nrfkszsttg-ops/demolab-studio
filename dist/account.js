(() => {
 'use strict';
 const cloud=window.DemoLabCloud;
 const page=document.body.dataset.page||'account';
 const initialQuery=new URLSearchParams(location.search);
 const callbackIntent=initialQuery.has('code')||initialQuery.has('error')||initialQuery.has('error_description')||/(?:access_token|error)=/.test(location.hash);
 const recoveryRequested=initialQuery.get('recovery')==='1';
 const reason=initialQuery.get('reason')||'';
 const $=id=>document.getElementById(id);
 const root=$('account');
 let en=false,busy=false,currentSession=null,renderVersion=0,rememberedEmail='';
 try{en=localStorage.getItem('demolab-lang')==='en';if(localStorage.getItem('demolab-theme')==='light')document.body.classList.add('light');}catch{}
 const t=(fr,english)=>en?english:fr;
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const resetPage=page==='login'&&initialQuery.get('reset')==='1';
 const icons={
  eye:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 5.2A9.9 9.9 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3.1 3.8M6.3 6.3C3.6 8.4 2 12 2 12s4 7 10 7a10.7 10.7 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  mail:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>',
  check:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>',
  shield:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 3v5c0 4-3 8-8 10-5-2-8-6-8-10V6Z"/><path d="m9 12 2 2 4-5"/></svg>'
 };
 function staticText(){
   document.documentElement.lang=en?'en':'fr';
   const pageTitle=page==='signup'?t('Créer un compte','Create an account'):page==='login'?resetPage?t('Récupération du compte','Account recovery'):t('Connexion','Sign in'):t('Mon compte','My account');
   document.title=pageTitle+' — DemoLab';
   $('lang').textContent=en?'FR':'EN';$('lang').ariaLabel=t('Switch to English','Passer en français');$('skip').textContent=t('Aller au formulaire','Skip to form');
   if($('authBrand'))$('authBrand').href=currentSession?'index.html':'login.html';
   const head=$('headLink');
   if(currentSession&&page==='account'){head.href='dashboard.html';head.textContent=t('Mes projets','My projects');}
   else if(page==='signup'){head.href='login.html';head.textContent=t('Se connecter','Sign in');}
   else{head.href='signup.html';head.textContent=t('Créer un compte','Create account');}
   if($('backHome')){$('backHome').href=currentSession?'dashboard.html':'login.html';$('backHome').querySelector('span').textContent=currentSession?t('Retour au studio','Back to studio'):t('Retour à la connexion','Back to sign in');}
   $('overline').textContent=page==='login'?t('VOTRE STUDIO VOUS ATTEND','YOUR STUDIO AWAITS'):page==='signup'?t('UN NOUVEL ESPACE DE CRÉATION','A NEW CREATIVE WORKSPACE'):t('VOTRE ESPACE PERSONNEL','YOUR PERSONAL WORKSPACE');
   $('story-title').innerHTML=page==='login'?t('Retrouvez votre studio.','Back to your studio.'):page==='signup'?t('Vos idées prennent forme.','Give your ideas shape.'):t('Vos créations.<br>Votre espace.','Your creations.<br>Your workspace.');
   $('subtitle').textContent=page==='login'?t('Reprenez vos projets et retrouvez vos compositions dans un espace privé, sur votre navigateur.','Return to your projects and compositions in a private browser workspace.'):page==='signup'?t('Un outil pensé pour transformer vos captures d’écran en présentations, une scène à la fois.','A workspace built to turn screenshots into presentations, one scene at a time.'):t('Enregistrez vos projets, organisez vos médias et gardez le contrôle de vos données.','Save projects, organize media, and control your data.');
   $('b1').textContent=t('Compte vérifié','Email-verified account');$('b2').textContent=t('Stockage privé','Private storage');$('b3').textContent=t('Aucun paiement actif','No active payments');
   $('previewLabel').textContent=t('APERÇU','PREVIEW');$('previewScenes').textContent=t('SCÈNES','SCENES');$('figcaption').textContent=t('Illustration originale de l’expérience de montage DemoLab.','Original illustration of the DemoLab editing experience.');
   $('footnote').textContent=t('Préversion privée. Les e-mails de confirmation et de récupération sont actuellement limités aux membres autorisés du projet de test.','Private preview. Confirmation and recovery emails are currently limited to authorized members of the test project.');
   $('privatePreview').textContent=t('· Prototype privé','· Private prototype');$('foot').textContent=t('Les médias ne sont pas envoyés sans action explicite.','Media is not uploaded without explicit action.');
 }
 function status(text,kind='info'){const el=$('status');if(el){el.textContent=text;el.dataset.kind=kind;}}
 function message(err){
   const str=String(err?.message||err||'');
   if(/invalid login credentials|invalid credentials/i.test(str))return t('Identifiants incorrects ou adresse non confirmée.','Incorrect credentials or unconfirmed email.');
   if(/email not confirmed|confirmez votre adresse/i.test(str))return t('Confirmez votre adresse e-mail avant de vous connecter.','Confirm your email address before signing in.');
   if(/rate limit|too many|over_email/i.test(str))return t('Trop de tentatives. Réessayez plus tard.','Too many attempts. Try later.');
   if(/not authorized|email address not authorized|not allowed|unauthorized email/i.test(str))return t('Cette adresse ne fait pas partie des membres autorisés du projet de test Supabase.','This email is not an authorized member of the Supabase test project.');
   if(/already registered|already exists/i.test(str))return t('Ce compte existe peut-être déjà. Essayez de vous connecter ou de récupérer le mot de passe.','This account may already exist. Try signing in or resetting the password.');
   if(/password.*12|12 caractères|weak password/i.test(str))return t('Choisissez un mot de passe de 12 caractères minimum.','Choose a password with at least 12 characters.');
   if(/session DemoLab|session server|serveur de session/i.test(str))return t('Le serveur de session DemoLab est indisponible. Relancez le serveur de l’application et réessayez.','The DemoLab session server is unavailable. Restart the application server and try again.');
   if(/network|failed to fetch|serveur local|local HTTP|connection/i.test(str))return t('Connexion indisponible. Vérifiez votre accès au serveur et réessayez.','Connection unavailable. Check your access to the server and try again.');
   return t('Impossible de terminer cette action. Réessayez dans quelques instants.','Unable to complete this action. Please try again in a moment.');
 }
 function setBusy(flag,button,label){
   busy=flag;$('lang').disabled=flag;
   if(button){button.disabled=flag||!cloud?.configured;button.textContent=flag?t('Veuillez patienter…','Please wait…'):label;}
 }
 function heading(kicker,title,lead){return '<p class="form-eyebrow">'+h(kicker)+'</p><h1>'+h(title)+'</h1><p class="form-lead">'+h(lead)+'</p>';}
 function emailField(){return '<div class="field"><label for="email">'+t('Adresse e-mail','Email address')+'</label><input id="email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="nom@exemple.fr" maxlength="254" required value="'+h(rememberedEmail)+'"></div>';}
 function passwordField(id,label,autocomplete,minlength=0,forgot=false){
   return '<div class="field"><div class="field-top"><label for="'+id+'">'+h(label)+'</label>'+(forgot?'<a class="text-link" href="login.html?reset=1">'+t('Mot de passe oublié ?','Forgot password?')+'</a>':'')+'</div><div class="password-wrap"><input id="'+id+'" name="'+id+'" type="password" autocomplete="'+autocomplete+'" '+(minlength?'minlength="'+minlength+'"':'')+' required maxlength="200" placeholder="'+t('Saisir votre mot de passe','Enter your password')+'"><button type="button" class="reveal" data-reveal="'+id+'" aria-label="'+t('Afficher le mot de passe','Show password')+'" aria-pressed="false">'+icons.eye+'</button></div>'+(id==='password'&&minlength?'<div class="password-length" aria-hidden="true"><i></i><i></i><i></i><i></i></div><small id="pwHint">'+t('12 caractères minimum. Utilisez un mot de passe unique.','At least 12 characters. Use a unique password.')+'</small>':'')+'</div>';
 }
 function bindPassword(){
   root.querySelectorAll('[data-reveal]').forEach(button=>button.onclick=()=>{
     const input=$(button.dataset.reveal),visible=input.type==='password';input.type=visible?'text':'password';button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',visible?t('Masquer le mot de passe','Hide password'):t('Afficher le mot de passe','Show password'));button.innerHTML=visible?icons.eyeOff:icons.eye;
   });
   const pw=$('password');
   if(pw&&$('pwHint'))pw.oninput=()=>{
     root.querySelectorAll('.password-length i').forEach((el,i)=>el.classList.toggle('done',pw.value.length>=(i+1)*3));
     $('pwHint').textContent=pw.value.length>=12?t('Longueur minimale atteinte. Utilisez un mot de passe unique.','Minimum length reached. Use a unique password.'):t((12-pw.value.length)+' caractère(s) restant(s).',''+(12-pw.value.length)+' more character(s) needed.');
     if($('confirmPassword'))$('confirmPassword').setCustomValidity('');
   };
   if($('confirmPassword'))$('confirmPassword').oninput=e=>e.target.setCustomValidity('');
 }
 function matchingPassword(){
   if($('confirmPassword')?.value!==$('password')?.value){const field=$('confirmPassword');field.setCustomValidity(t('Les mots de passe doivent être identiques.','Passwords must match.'));field.reportValidity();return false;}return true;
 }
 function signedInNotice(){
   document.documentElement.dataset.accountVerified='true';
   root.innerHTML=heading(t('SESSION ACTIVE','ACTIVE SESSION'),t('Vous êtes déjà connecté.','You are already signed in.'),t('Retrouvez votre espace privé ou gérez votre compte actuel.','Return to your private workspace or manage your current account.'))+
     '<div class="sent-card"><b>'+h(currentSession.user.email)+'</b><p>'+t('Votre identité a été vérifiée.','Your identity is verified.')+'</p></div><a class="primary" href="dashboard.html">'+t('Ouvrir mon espace','Open my workspace')+'</a><a class="secondary" href="account.html">'+t('Gérer mon compte','Manage account')+'</a>';
 }
 function sentNotice(mode,email){
   const signup=mode==='signup';
   root.innerHTML='<div class="checkmark">'+icons.mail+'</div>'+heading(t('VÉRIFICATION PAR E-MAIL','EMAIL VERIFICATION'),signup?t('Vérifiez votre boîte e-mail.','Check your inbox.'):t('Vérifiez votre boîte e-mail.','Check your inbox.'),signup?t('Une demande de confirmation a été acceptée.','A confirmation request was accepted.'):t('Votre demande a été acceptée.','Your request was accepted.'))+
     '<div class="sent-card"><b>'+h(email)+'</b><p>'+ (signup?t('Si vous êtes autorisé à utiliser la préversion, vous recevrez un lien de confirmation. Ouvrez-le dans le même navigateur pour valider votre adresse.','If you are authorized to use the preview, you will receive a confirmation link. Open it in the same browser to verify your email.'):t('Si cette adresse est autorisée, un lien de récupération vous permettra de créer un nouveau mot de passe.','If this email is authorized, a recovery link will let you create a new password.'))+'</p></div><a class="primary" href="login.html">'+t('Aller à la connexion','Go to sign in')+'</a><a class="ghost" href="'+(signup?'signup.html':'login.html?reset=1')+'">'+t('Utiliser une autre adresse','Use another email')+'</a>';
 }
 function authForm(){
   document.documentElement.dataset.accountVerified='false';
   if(currentSession){signedInNotice();return;}
   const signup=page==='signup',reset=resetPage;
   const title=reset?t('Réinitialiser le mot de passe','Reset your password'):signup?t('Créer votre compte','Create your account'):t('Bon retour.','Welcome back.');
   const lead=reset?t('Indiquez votre adresse et nous vous aiderons à retrouver votre accès.','Enter your email and we will help you regain access.'):signup?t('Commencez gratuitement. Aucun abonnement ni moyen de paiement requis.','Start for free. No subscription or payment method required.'):t('Connectez-vous pour retrouver votre espace de création.','Sign in to return to your creative workspace.');
   const buttonLabel=reset?t('Envoyer le lien','Send recovery link'):signup?t('Créer mon compte','Create account'):t('Se connecter','Sign in');
   root.innerHTML=heading(reset?t('RÉCUPÉRATION','RECOVERY'):signup?t('INSCRIPTION','SIGN UP'):t('CONNEXION','SIGN IN'),title,lead)+
   '<form id="authForm" class="auth-form">'+emailField()+(reset?'':passwordField('password',t('Mot de passe','Password'),signup?'new-password':'current-password',signup?12:0,!signup))+
   (signup?passwordField('confirmPassword',t('Confirmer le mot de passe','Confirm password'),'new-password',0,false):'')+
   '<button class="primary" id="submit" type="submit" '+(!cloud?.configured?'disabled':'')+'>'+buttonLabel+'</button><p class="status" id="status" role="status" aria-live="polite"></p></form>'+
   '<p class="split-note">'+(reset?'<a class="text-link" href="login.html">'+t('Retour à la connexion','Back to sign in')+'</a>':signup?t('Déjà un compte ?','Already have an account?')+' <a class="text-link" href="login.html">'+t('Se connecter','Sign in')+'</a>':t('Pas encore de compte ?','New to DemoLab?')+' <a class="text-link" href="signup.html">'+t('Créer un compte','Create an account')+'</a>')+'</p>';
   bindPassword();
   if(!cloud?.configured)status(t('Démarrez DemoLab via son serveur local HTTP sécurisé pour activer la connexion.','Open DemoLab via its configured secure HTTP server to enable sign-in.'),'error');
   else if(cloud.getBootError?.()==='bridge-unavailable'||reason==='server-unavailable')status(t('Le serveur DemoLab n’a pas confirmé votre session. Relancez l’application ou réessayez la connexion.','The DemoLab server did not confirm your session. Restart the application or try signing in again.'),'error');
   else if(reason==='session-expired'||reason==='verification'||reason==='account-changed')status(t('Connectez-vous avec un compte vérifié pour accéder au studio.','Sign in with a verified account to access the studio.'));
   else if(reason==='logout-unconfirmed')status(t('L’accès est verrouillé. La fermeture de la session serveur n’a pas été confirmée ; reconnectez-vous seulement si vous le souhaitez.','Access is locked. Server sign-out was not confirmed; sign in again only if you wish.'),'error');
   $('authForm').onsubmit=async e=>{
     e.preventDefault();if(busy||!cloud?.configured)return;
     if(signup&&!matchingPassword())return;
     const button=$('submit'),email=$('email').value.trim(),password=$('password')?.value||'';
     if(email.length>254)return;
     rememberedEmail=email;
     status('');setBusy(true,button,buttonLabel);
     try{
       if(signup){
         const result=await cloud.signUp(email,password);
         if(result?.confirmed){location.assign('dashboard.html');return;}
         sentNotice('signup',email);
       }else if(reset){
         await cloud.forgotPassword(email);sentNotice('reset',email);
       }else{
         const session=await cloud.signIn(email,password);
         if(!session?.user?.id)throw new Error('Unverified session');
         location.assign('dashboard.html');
       }
     }catch(error){status(message(error),'error');}
     finally{
       busy=false;$('lang').disabled=false;
       if($('submit'))setBusy(false,$('submit'),buttonLabel);
       if($('password'))$('password').value='';
       if($('confirmPassword'))$('confirmPassword').value='';
       root.querySelectorAll('.password-length i').forEach(el=>el.classList.remove('done'));
     }
   };
 }
 function callbackFailure(){
   if(cloud?.getBootError?.()==='bridge-unavailable'){root.innerHTML=heading(t('SESSION NON ÉTABLIE','SESSION NOT ESTABLISHED'),t('Connexion au serveur requise.','Server connection required.'),t('Le serveur DemoLab n’a pas confirmé votre session. Ouvrez l’application via son serveur local, puis réessayez la connexion.','The DemoLab server did not confirm your session. Open the application through its local server, then try signing in again.'))+'<a class="primary" href="login.html">'+t('Retour à la connexion','Back to sign in')+'</a>';return;}
   root.innerHTML=heading(t('LIEN DE CONNEXION','SIGN-IN LINK'),t('Le lien n’a pas pu être vérifié.','We could not verify the link.'),t('Le lien peut avoir expiré ou avoir été ouvert dans un autre navigateur. Utilisez le navigateur qui a demandé le lien.','The link may have expired or been opened in a different browser. Use the same browser that requested the link.'))+
   '<a class="primary" href="'+(recoveryRequested?'login.html?reset=1':'login.html')+'">'+(recoveryRequested?t('Demander un nouveau lien','Request a new link'):t('Retour à la connexion','Back to sign in'))+'</a>';
 }
 function recoveryForm(session){
   document.documentElement.dataset.accountVerified='true';
   const label=t('Enregistrer le mot de passe','Save new password');
   root.innerHTML=heading(t('RÉCUPÉRATION','RECOVERY'),t('Nouveau mot de passe','New password'),t('Choisissez un mot de passe unique pour votre compte vérifié.','Choose a unique password for your verified account.'))+
     '<form id="pwForm" class="auth-form">'+passwordField('password',t('Nouveau mot de passe','New password'),'new-password',12)+passwordField('confirmPassword',t('Confirmer le mot de passe','Confirm password'),'new-password')+'<button class="primary" id="submit" type="submit">'+label+'</button><p class="status" id="status" role="status" aria-live="polite"></p></form>';
   bindPassword();
   $('pwForm').onsubmit=async e=>{
     e.preventDefault();if(busy||!matchingPassword())return;
     const button=$('submit');setBusy(true,button,label);try{
       await cloud.updatePassword($('password').value);
       history.replaceState(null,'','account.html');await accountView(session);
       status(t('Mot de passe modifié avec succès.','Password updated successfully.'),'success');
     }catch(err){status(message(err),'error');if($('password'))$('password').value='';if($('confirmPassword'))$('confirmPassword').value='';}
     finally{busy=false;$('lang').disabled=false;if($('submit'))setBusy(false,$('submit'),label);}
   };
 }
 function formatBytes(n){return n>=1024*1024?(n/(1024*1024)).toFixed(1)+' '+t('Mo','MB'):Math.ceil(n/1024)+' '+t('Ko','KB');}
 async function showRemote(){
   const target=$('remoteList'),control=$('remoteMedia');if(!target)return;
   if(control)control.disabled=true;target.innerHTML='<p class="remote-empty">'+t('Chargement…','Loading…')+'</p>';
   try{
     const items=await cloud.listAssets();
     if(!target.isConnected)return;
     target.innerHTML='<p class="muted">'+items.length+'/4 '+t('fichiers · 25 Mo maximum par fichier','files · 25 MB per file')+'</p>'+
       items.map(x=>'<div class="remote-row"><div><b>'+h(x.name)+'</b><small>'+h(x.type)+' · '+h(formatBytes(x.size))+'</small></div><div><button data-dl="'+h(x.id)+'" class="mini-button" type="button">'+t('Télécharger','Download')+'</button><button data-del="'+h(x.id)+'" class="mini-button danger" type="button">'+t('Supprimer','Delete')+'</button></div></div>').join('');
     if(!items.length)target.innerHTML+='<p class="remote-empty">'+t('Aucun fichier distant.','No remote files.')+'</p>';
     target.querySelectorAll('[data-dl]').forEach(button=>button.onclick=async()=>{
       const item=items.find(x=>x.id===button.dataset.dl);if(!item)return;button.disabled=true;
       try{const blob=await cloud.downloadAsset(item.id),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=item.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
       catch(error){status(message(error),'error');}finally{button.disabled=false;}
     });
     target.querySelectorAll('[data-del]').forEach(button=>button.onclick=async()=>{
       const item=items.find(x=>x.id===button.dataset.del);if(!item)return;
       if(!confirm(t('Supprimer définitivement la copie cloud de « '+item.name+' » ? Les originaux locaux ne seront pas supprimés.','Permanently delete the cloud copy of “'+item.name+'”? Local originals will not be deleted.')))return;
       button.disabled=true;try{await cloud.deleteAsset(item.id);await showRemote();status(t('Copie distante supprimée.','Remote copy deleted.'),'success');}
       catch(error){status(message(error),'error');button.disabled=false;}
     });
   }catch(error){if(target.isConnected)target.textContent=message(error);}
   finally{if(control?.isConnected)control.disabled=false;}
 }
 async function accountView(session){
   document.documentElement.dataset.accountVerified='true';
   document.querySelector('.form-area').classList.add('account-area');
   root.innerHTML='<div class="account-heading"><p class="form-eyebrow">'+t('MON ESPACE','MY WORKSPACE')+'</p><span class="verified">'+icons.shield+t('Compte vérifié','Verified account')+'</span></div><h1>'+t('Votre compte','Your account')+'</h1><p class="form-lead">'+t('Identité et droits récupérés auprès du serveur.','Identity and entitlements verified by the server.')+'</p>'+
   '<div class="account-card"><div class="info"><span>'+t('Rôle du compte','Account role')+'</span><b id="accountRole">—</b></div><div class="info"><span>'+t('Adresse e-mail','Email address')+'</span><b>'+h(session.user.email)+'</b></div><div class="info"><span>'+t('Identifiant de compte','Account ID')+'</span><b>'+h(String(session.user.id||'').slice(0,8))+'…</b></div><div class="info"><span>'+t('Formule active','Current plan')+'</span><b id="plan">—</b></div><div class="info"><span>'+t('Crédits IA disponibles','Available AI credits')+'</span><strong id="credits">—</strong></div><div class="info"><span>'+t('Facturation','Billing')+'</span><b>'+t('Inactive','Inactive')+'</b></div></div>'+
   '<p class="status" id="status" role="status" aria-live="polite"></p><div class="account-actions"><a class="primary" href="dashboard.html">'+t('Ouvrir mon espace','Open my workspace')+'</a><a class="secondary" href="pricing.html">'+t('Voir les offres','View plans')+'</a><button type="button" class="ghost" id="logout">'+t('Se déconnecter','Sign out')+'</button></div>'+
   '<section class="remote-area"><h2>'+t('Stockage cloud','Cloud storage')+'</h2><p>'+t('Consultez et récupérez les fichiers explicitement envoyés vers votre compte.','Review and retrieve files explicitly uploaded to your account.')+'</p><button class="secondary" type="button" id="remoteMedia">'+t('Gérer les médias cloud','Manage cloud media')+'</button><div id="remoteList"></div></section>';
   $('remoteMedia').onclick=showRemote;
   $('logout').onclick=async()=>{if(busy)return;busy=true;$('logout').disabled=true;try{await cloud.signOut();}catch(error){status(message(error),'error');$('logout').disabled=false;}finally{busy=false;}};
   const plan=$('plan'),credits=$('credits');
   try{const response=await fetch('/api/capabilities',{credentials:'same-origin',cache:'no-store'});if(response.ok){const role=await response.json();if($('accountRole'))$('accountRole').textContent=role.beta?t('Développeur · accès bêta','Developer · beta access'):t('Membre','Member');if(role.beta&&$('accountRole')){const a=document.createElement('a');a.className='secondary';a.href='developer.html';a.textContent='Developer Lab ↗';root.querySelector('.account-actions').append(a);}}}catch{}
   try{
     const data=await cloud.getEntitlements();
     if(!plan.isConnected)return;
     plan.textContent=data.plan==='free'?t('Gratuit','Free'):data.plan==='pro'?'Pro':t('Inconnue','Unknown');
     credits.textContent=Number.isFinite(Number(data.credits_remaining))?String(data.credits_remaining):'—';
     const state=await cloud.status();
     if(plan.isConnected&&!state.ai_enabled)status(t('Crédits enregistrés côté serveur. Le fournisseur IA cloud est désactivé : aucun crédit ne sera consommé.','Credits are tracked on the server. Cloud AI is disabled; no credit is consumed.'));
   }catch{if(plan.isConnected)status(t('Impossible de lire les droits du compte pour le moment.','Unable to read account entitlements right now.'),'error');}
 }
 async function render(){
   const v=++renderVersion;staticText();
   try{await cloud?.ready;currentSession=await cloud?.getSession?.()||null;}catch{currentSession=null;}
   if(renderVersion!==v)return;
   staticText();
   if(page==='account'){
     if(currentSession){if(recoveryRequested&&new URLSearchParams(location.search).get('recovery')==='1')recoveryForm(currentSession);else await accountView(currentSession);}
     else if(callbackIntent||recoveryRequested)callbackFailure();
     else location.replace('login.html');
   }else authForm();
 }
 $('lang').onclick=()=>{
   if(busy)return;
   if($('email'))rememberedEmail=$('email').value;
   en=!en;try{localStorage.setItem('demolab-lang',en?'en':'fr');}catch{}
   render();
 };
 render();
})();

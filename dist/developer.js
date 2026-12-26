(async()=>{
'use strict';
const $=id=>document.getElementById(id);
const en=localStorage.getItem('demolab-lang')==='en',t=(fr,enText)=>en?enText:fr;
const cloud=window.DemoLabCloud;
document.documentElement.lang=en?'en':'fr';
if(en){for(const [id,value] of Object.entries({back:'Back to studio ↗',headline:'Your laboratory. Early access.',description:'Experimental features are reserved for your verified developer account. Try them before general availability.',campaignTitle:'Campaign assistant',campaignText:'AI proposes a hook, an angle, three shots and a call to action.',campaignLink:'Open AI Studio ↗',voiceTitle:'Voiceover script',voiceText:'Build a timed narration with visual cues. Review the text; no audio synthesis.',voiceLink:'Open AI Studio ↗',runtimeTitle:'AI runtime diagnostics',modelLabel:'MODEL',statusLabel:'STATE',refresh:'Refresh',footer:'Private preview · no active billing · access verified on the server.'}))$(id).textContent=value}
async function request(path){const response=await fetch(path,{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error('Access unavailable');return response.json()}
async function authorize(){await cloud.ready;const session=await cloud.getSession();if(!session?.user?.id||!cloud.isAdmitted())throw Error('Sign in');const rights=await request('/api/capabilities');if(rights.role!=='developer'||rights.beta!==true)throw Error('Developer access required');return rights}
async function refresh(){const button=$('refresh');button.disabled=true;$('status').textContent=t('Vérification…','Checking…');try{const rights=await authorize();$('role').textContent=t('Développeur vérifié','Verified developer');$('version').textContent='Studio V'+rights.version;$('billing').textContent=t('Facturation inactive','Billing inactive');const result=await request('/api/ai/status');$('model').textContent=result.model||'—';$('status').textContent=result.available?t('Disponible','Ready'):t('Non disponible','Unavailable');$('runtimeNote').textContent=result.reason||t('Inférence locale, aucun appel IA payant.','On-device inference, no paid AI calls.');}catch{$('lab').hidden=true;document.documentElement.dataset.authState='locked';location.replace('dashboard.html')}finally{button.disabled=false}}
try{await authorize();document.documentElement.dataset.authState='granted';$('lab').hidden=false;$('refresh').onclick=refresh;await refresh()}catch{location.replace('dashboard.html')}
window.addEventListener('demolab-auth-lost',()=>{$('lab').hidden=true;document.documentElement.dataset.authState='locked'});
})();

(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const chapters = [...document.querySelectorAll('.chapter')];
  let lang = 'fr';
  try { lang = localStorage.getItem('demolab-lang') === 'en' ? 'en' : 'fr'; } catch {}
  let step = 0, progress = 0, timer = null, lastManualScroll = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 800px)');
  const captions = {
    fr: [
      ['Le point de départ.', 'Une interface, prête à prendre vie.'],
      ['Une nouvelle perspective.', 'Un mouvement de caméra révèle le relief.'],
      ['Une composition éclatée.', 'Les éléments prennent leur place dans l’espace.'],
      ['Un objet, une matière.', 'Aluminium satiné, verre et ombres douces.'],
      ['Entrez dans le produit.', 'La caméra se rapproche de votre interface.'],
      ['Un message, trois formats.', 'Paysage, vertical et carré.'],
      ['À vous de créer.', 'L’éditeur DemoLab est à portée de clic.']
    ],
    en: [
      ['The starting point.', 'An interface, ready to come to life.'],
      ['A fresh perspective.', 'A camera motion reveals the depth.'],
      ['An exploded composition.', 'The elements take their place in space.'],
      ['Form and material.', 'Satin aluminium, glass and soft shadows.'],
      ['Zoom into your product.', 'The camera gets closer to your interface.'],
      ['One message, three formats.', 'Landscape, vertical and square.'],
      ['Time to create.', 'The DemoLab editor is a click away.']
    ]
  };
  const labels = {
    fr: { previous:'Scène précédente', next:'Scène suivante', play:'Lire', pause:'Pause', fallback:'APERÇU 2D', ready:'APERÇU 3D', scene:'Scène', keyboard:'Démonstration interactive, utilisez les flèches pour changer de scène' },
    en: { previous:'Previous scene', next:'Next scene', play:'Play', pause:'Pause', fallback:'2D PREVIEW', ready:'3D PREVIEW', scene:'Scene', keyboard:'Interactive demo, use the arrows to change scenes' }
  };
  const renderArea = byId('render-area');
  const progressBar = byId('scene-progress');
  const buttons = [];
  chapters.forEach((chapter, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => select(i, true));
    progressBar.appendChild(b);
    buttons.push(b);
    chapter.addEventListener('click', event => { if (!event.target.closest('a')) select(i, true); });
  });
  const scenePrev=byId('prev-scene'), sceneNext=byId('next-scene'), motion=byId('motion-toggle');
  let rendererReady = false;
  function refreshLang() {
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'DemoLab — Your product, in motion.' : 'DemoLab — Votre produit, en mouvement.';
    document.querySelectorAll('[data-fr][data-en]').forEach(el => { el.textContent = el.dataset[lang]; });
    byId('lang-value').textContent = lang.toUpperCase();
    byId('lang-switch').title = lang === 'fr' ? 'Switch to English' : 'Passer en français';
    scenePrev.title=scenePrev.ariaLabel=labels[lang].previous;
    sceneNext.title=sceneNext.ariaLabel=labels[lang].next;
    renderArea.ariaLabel=labels[lang].keyboard;
    byId('render-status').textContent=rendererReady?labels[lang].ready:labels[lang].fallback;
    byId('compare-range').ariaLabel=lang==='fr'?'Comparer avant et après':'Compare before and after';
    byId('site-nav').ariaLabel=lang==='fr'?'Navigation principale':'Main navigation';
    updateUi();
  }
  function updateUi(){
    const c=captions[lang][step];
    byId('stage-caption').textContent=c[0];
    byId('stage-subtitle').textContent=c[1];
    byId('scene-index').textContent=String(step+1).padStart(2,'0')+' / 07';
    byId('view-meta').textContent=(step+1)+' / 7';
    scenePrev.disabled=step===0;
    sceneNext.disabled=step===6;
    buttons.forEach((b,i)=>{
      b.classList.toggle('current', i===step);
      b.classList.toggle('complete', i<step);
      b.setAttribute('aria-label', labels[lang].scene+' '+(i+1)+' : '+captions[lang][i][0]);
      b.title=captions[lang][i][0];
      if(i===step)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
    chapters.forEach((c,i)=>c.classList.toggle('active',i===step));
    renderArea.dataset.scene=String(step);
    motion.setAttribute('aria-pressed',String(timer!==null));
    motion.querySelector('span').textContent=timer ? labels[lang].pause : labels[lang].play;
    motion.querySelector('path').setAttribute('d',timer?'M8 5v14m8-14v14':'M8 5v14l11-7z');
  }
  function select(index, manual=false, continuous=false){
    index=Math.max(0,Math.min(6,index));
    if(manual){ stop();lastManualScroll=window.scrollY;}
    progress=index;
    const round=Math.round(index);
    if(step!==round || !continuous){ step=round; updateUi(); }
    window.dispatchEvent(new CustomEvent('demolab-step',{detail:{value:progress,immediate:reduced.matches}}));
  }
  function stop(){
    if(timer){clearInterval(timer); timer=null;updateUi();}
  }
  function play(){
    if(timer){stop();return;}
    lastManualScroll=window.scrollY;
    if(step===6)select(0);
    timer=setInterval(()=>{if(step>=6){stop();return;}select(step+1);},2700);
    updateUi();
  }
  scenePrev.addEventListener('click',()=>select(step-1,true));
  sceneNext.addEventListener('click',()=>select(step+1,true));
  motion.addEventListener('click',play);
  renderArea.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(step+(e.key==='ArrowRight'?1:-1),true);}if(e.key===' '){e.preventDefault();play();}});
  function scrollUpdate(){
    if(mobile.matches||timer)return;
    if(lastManualScroll!==null&&Math.abs(window.scrollY-lastManualScroll)<30)return;
    lastManualScroll=null;
    const line=window.innerHeight*.46;
    const centers=chapters.map(c=>{const r=c.getBoundingClientRect();return r.top+r.height*.30;});
    if(line<=centers[0]){select(0,false,true);return;}
    if(line>=centers[6]){select(6,false,true);return;}
    for(let i=0;i<6;i++)if(line>=centers[i]&&line<centers[i+1]){
      const t=(line-centers[i])/(centers[i+1]-centers[i]);
      select(reduced.matches?Math.round(i+t):i+t,false,true);break;
    }
  }
  let pending=false;
  window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;scrollUpdate();});}},{passive:true});
  window.addEventListener('resize',()=>{if(!mobile.matches)scrollUpdate();},{passive:true});
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();select(step);});
  byId('lang-switch').addEventListener('click',()=>{lang=lang==='fr'?'en':'fr';try{localStorage.setItem('demolab-lang',lang);}catch{}refreshLang();});
  const menu=byId('menu-toggle');
  menu.addEventListener('click',()=>{const open=byId('site-nav').classList.toggle('open'); menu.setAttribute('aria-expanded',String(open));});
  byId('site-nav').addEventListener('click',()=>{byId('site-nav').classList.remove('open');menu.setAttribute('aria-expanded','false');});
  const slider=byId('compare-range');
  const compare=byId('compare');
  slider.addEventListener('input',()=>{compare.style.setProperty('--split',slider.value+'%'); byId('compare-percent').textContent=slider.value+' %';});
  const wf=byId('workflow-canvas');
  const wfImg=wf.querySelector('img');
  function workflowUpdate(){wfImg.style.transform='rotateY('+byId('workflow-rotate').value+'deg) scale('+Number(byId('workflow-scale').value)/100+')';}
  byId('workflow-rotate').addEventListener('input',workflowUpdate);
  byId('workflow-scale').addEventListener('input',workflowUpdate);
  document.querySelectorAll('[data-background]').forEach(b=>b.addEventListener('click',()=>{wf.style.background=b.dataset.background; document.querySelectorAll('[data-background]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));}));
  document.querySelectorAll('[data-format]').forEach(b=>b.addEventListener('click',()=>{window.location.href='editor.html?format='+encodeURIComponent(b.dataset.format);}));
  window.DemoLanding={get progress(){return progress;},get reduced(){return reduced.matches;},rendererReady(ok){rendererReady=ok; byId('render-status').textContent=ok?labels[lang].ready:labels[lang].fallback;},select};
  refreshLang(); select(0); workflowUpdate();
  window.addEventListener('pagehide',stop);
})();

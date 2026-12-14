/* Presentation only: no recording, account changes, network or AI calls. */
(()=>{
 const toggle=document.getElementById('motionToggle');
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let paused=!!reduced?.matches;
 const labels={en:['Pause decorative motion','Resume decorative motion'],hi:['सजावटी गति रोकें','सजावटी गति फिर चलाएँ'],as:['সজ্জাৰ গতি ৰখাওক','সজ্জাৰ গতি পুনৰ চলাওক'],te:['అలంకార కదలికను ఆపండి','అలంకార కదలికను కొనసాగించండి']};
 function render(){
  document.body.classList.toggle('motion-still',paused||!!reduced?.matches);
  document.body.classList.toggle('page-inactive',document.hidden);
  if(toggle){const stopped=paused||!!reduced?.matches;toggle.setAttribute('aria-pressed',String(stopped));toggle.setAttribute('aria-label',(labels[document.documentElement.lang]||labels.en)[stopped?1:0]);toggle.disabled=!!reduced?.matches;}
 }
 toggle?.addEventListener('click',()=>{paused=!paused;render();});
 reduced?.addEventListener('change',()=>{paused=!!reduced.matches;render();});
 document.addEventListener('visibilitychange',render);
 for(const id of ['accountLanguage','accessLanguage','startLanguage','voiceLanguage'])document.getElementById(id)?.addEventListener('change',()=>queueMicrotask(render));
 document.getElementById('heroSpeak')?.addEventListener('click',()=>document.getElementById('voiceMode')?.click());
 // Animate once on entry. Content stays visible and accessible without JS.
 if(typeof IntersectionObserver!=='undefined'){
  const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('craft-arrived');observer.unobserve(entry.target);}},{threshold:.08});
  document.querySelectorAll('.studio-banner,.studio-task,.craft-chapter,.photo-coach').forEach(node=>observer.observe(node));
 }
 render();
})();

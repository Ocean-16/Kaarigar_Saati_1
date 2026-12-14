'use strict';
(()=>{
 const hero=document.getElementById('marketHero'),thumbs=[...document.querySelectorAll('[data-image]')];
 const select=button=>{if(!hero)return;hero.src=button.dataset.image;for(const thumb of thumbs){const active=thumb===button;thumb.classList.toggle('selected',active);thumb.setAttribute('aria-pressed',String(active));}};
 thumbs.forEach((button,index)=>{button.addEventListener('click',()=>select(button));button.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();const next=thumbs[(index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+thumbs.length)%thumbs.length];next.focus();select(next);});});
 const copy=document.getElementById('copyProductId'),input=document.getElementById('productId'),status=document.getElementById('copyStatus');
 copy?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(input.value);status.textContent=copy.dataset.copied;}catch(_){input.focus();input.select();}});
 // These are regular GET forms as well, so search/filter/language changes work without JS.
 for(const id of ['shopSort','marketLanguage'])document.getElementById(id)?.addEventListener('change',event=>event.target.form.requestSubmit());
 document.addEventListener('visibilitychange',()=>{for(const image of document.querySelectorAll('.shop-hero-gallery img'))image.style.animationPlayState=document.hidden?'paused':'running';});
})();

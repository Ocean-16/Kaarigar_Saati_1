'use strict';
(()=>{
 const hero=document.getElementById('listingHero'),label=document.getElementById('listingPhotoLabel');
 const thumbs=[...document.querySelectorAll('[data-gallery-src]')];
 function select(button){
  if(!hero)return;hero.src=button.dataset.gallerySrc;hero.alt=button.dataset.galleryLabel;
  if(label)label.textContent=button.dataset.galleryLabel;
  for(const thumb of thumbs){const active=thumb===button;thumb.classList.toggle('selected',active);thumb.setAttribute('aria-pressed',String(active));}
 }
 thumbs.forEach((button,index)=>{
  button.onclick=()=>select(button);
  button.onkeydown=event=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
   event.preventDefault();const next=thumbs[(index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+thumbs.length)%thumbs.length];next.focus();select(next);
  };
 });
 const ask=document.getElementById('listingAsk');if(ask)ask.onclick=()=>window.saatiReady.then(()=>goHome('chat'));
})();

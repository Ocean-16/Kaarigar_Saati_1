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

// Shopping stays in the browser; only an explicit click runs the static Amazon sandbox test.
(()=>{
 const $=id=>document.getElementById(id),units=$('units'),amazon=$('testAmazon');
 if(units){
  let count=0,fromCart=false;
  const total=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number($('total').dataset.paise)*n/100);
  const valid=()=>units.reportValidity()&&Number.isInteger(units.valueAsNumber)&&units.valueAsNumber>=1&&units.valueAsNumber<=Number(units.max);
  function cart(){ $('viewCart').hidden=count===0;$('viewCart').textContent='Review demo cart · '+count+' · '+total(count); }
  units.oninput=()=>{$('total').textContent=units.validity.valid?total(units.valueAsNumber):'—';$('cartResult').textContent='';};
  $('cart').onclick=()=>{if(!valid())return;if(count+units.valueAsNumber>Number(units.max)){$('cartResult').textContent='Your cart would exceed the listed quantity.';return;}count+=units.valueAsNumber;cart();$('cartResult').textContent='Added to demo cart.';};
  function review(inCart){if(!inCart&&!valid())return;fromCart=inCart;$('orderDetails').textContent=(inCart?count:units.valueAsNumber)+' item(s) · '+total(inCart?count:units.valueAsNumber);$('clearCart').hidden=!inCart;$('orderModal').showModal();}
  $('buy').onclick=()=>review(false);$('viewCart').onclick=()=>review(true);
  $('clearCart').onclick=()=>{count=0;cart();$('cartResult').textContent='Demo cart cleared.';};
  $('finishOrder').onclick=()=>{if(fromCart){count=0;cart();}$('cartResult').textContent='Simulation complete. No order or payment was made.';};
 }
 if(amazon)amazon.onclick=async()=>{
  if(amazon.disabled)return;amazon.disabled=true;$('amazonResult').textContent='Checking the static Amazon sandbox sample…';
  try{const response=await fetch('/api/amazon-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:amazon.dataset.listingId}),signal:AbortSignal.timeout(30000)});const result=await response.json();if(!response.ok)throw Error();$('amazonStatus').textContent=result.ok?'Sample accepted':'Test unsuccessful';$('amazonResult').textContent=result.message;$('reference').textContent=result.submission_id||'';}
  catch(_){$('amazonResult').textContent='The test could not finish. Your local demo listing is unchanged.';}finally{amazon.disabled=false;}
 };
})();

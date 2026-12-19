'use strict';
(()=>{
 const form=document.getElementById('checkoutForm'),printButton=document.getElementById('printLabel');
 if(printButton)printButton.onclick=()=>window.print();
 if(!form)return;
 const requestId=crypto.randomUUID().replaceAll('-','');
 const submit=document.getElementById('placeOrder'),message=document.getElementById('checkoutStatus');
 form.onsubmit=async e=>{
  e.preventDefault();submit.disabled=true;message.textContent='…';
  try{
   const response=await fetch('/api/checkout/'+form.dataset.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    request_id:requestId,customer:document.getElementById('customer').value,address:document.getElementById('address').value,
    quantity:document.getElementById('quantity').valueAsNumber,payment:document.getElementById('payment').value})});
   const data=await response.json();if(!response.ok)throw Error(data.error);
   form.hidden=true;message.textContent=form.dataset.success+' ✓ · '+data.order_code;
  }catch(error){message.textContent=error.message;submit.disabled=false}
 };
})();

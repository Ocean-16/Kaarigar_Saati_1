const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const nodes=new Map(),calls=[];
const $=id=>{if(!nodes.has(id))nodes.set(id,{textContent:'',hidden:false,dataset:{},valueAsNumber:1,max:'3',validity:{valid:true},reportValidity(){return this.validity.valid},showModal(){this.open=true}});return nodes.get(id)};
$('total').dataset.paise='25000';$('testAmazon').dataset.listingId='a'.repeat(32);
const context={document:{getElementById:$,querySelectorAll:()=>[]},window:{saatiReady:Promise.resolve()},Intl,AbortSignal,fetch:async(path,request)=>{calls.push({path,body:JSON.parse(request.body)});return{ok:true,json:async()=>({ok:true,message:'Fixture accepted',submission_id:'sample'})}}};
vm.runInNewContext(fs.readFileSync('static/listing.js','utf8'),context);
(async()=>{
 assert.equal(calls.length,0,'loading the listing never calls Amazon');
 $('cart').onclick();assert.equal($('viewCart').hidden,false);assert.match($('viewCart').textContent,/1/);
 $('units').valueAsNumber=3;$('cart').onclick();assert.match($('cartResult').textContent,/exceed/);
 $('viewCart').onclick();assert.equal($('orderModal').open,true);assert.match($('orderDetails').textContent,/1 item/);
 $('finishOrder').onclick();assert.equal($('viewCart').hidden,true);assert.match($('cartResult').textContent,/No order or payment/);assert.equal(calls.length,0);
 $('units').validity.valid=false;$('orderModal').open=false;$('buy').onclick();assert.equal($('orderModal').open,false);
 await $('testAmazon').onclick();assert.equal(calls.length,1);assert.equal(calls[0].path,'/api/amazon-test');assert.deepEqual(Object.keys(calls[0].body),['id']);assert.equal($('amazonStatus').textContent,'Sample accepted');assert.equal($('testAmazon').disabled,false);
 console.log('PASS: merged shopping/cart validation, stock limit and simulated order create no network/payment; only an explicit click invokes the Amazon sandbox endpoint');
})().catch(error=>{console.error(error);process.exitCode=1});

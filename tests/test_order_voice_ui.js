const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
class Node{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attrs={};this.textContent='';this.hidden=false;}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(name,value){this.attrs[name]=value;}
 querySelector(tag){return this.children.find(node=>node.tag===tag);}
 showModal(){this.open=true;}
 close(){this.open=false;this.onclose?.();}
 addEventListener(){}
}
const nodes=new Map();
for(const id of ['ordersDialog','openOrders','ordersHear','ordersTitle','ordersPackaging','orderBadge','orderOverview','ordersList','orderNotice','ordersStatus','ordersClose','startLanguage','welcome'])nodes.set(id,new Node());
nodes.get('openOrders').append(new Node('span'));
const all=node=>[node,...node.children.flatMap(all)];
const get=id=>nodes.get(id)||[...nodes.values()].flatMap(all).find(node=>node.id===id);
const id='a'.repeat(32);
let locale='en-IN',order={id,code:'KS-AAAA',status:'New',quantity:1,customer:'Customer',address:'Address',payment:'paid',product:{name:'Pot',price_paise:10000}},requests=[],complete;
const window={saatiReady:new Promise(()=>{}),addEventListener(){},saatiOrderGuide:async()=>true,bookData:{assameseNumber:String}};
const context=vm.createContext({
 window,document:{getElementById:get,createElement:tag=>new Node(tag),hidden:false},selected:()=>locale,
 ready:true,busy:false,voiceOn:false,voiceTranscribing:false,recognition:null,
 pauseVoice(){context.recognition=null;context.voiceOn=false;window.saatiOrders?.status('Paused');},
 listen(callback,orderContext){
  assert.equal(orderContext.id,id);assert.equal(orderContext.status,order.status);
  context.recognition={bookCallback:callback,recorder:{state:'recording'}};
  window.saatiOrders.status('Recording');
  complete=text=>{context.recognition=null;context.voiceOn=false;window.saatiOrders.status('');callback(text);};
 },
 submitRecording(){},
 call:async(path,body)=>{
  if(path==='/api/orders')return {orders:[order],examples:[]};
  requests.push(body);
  order={...order,status:body.status};return {order};
 }
});
vm.runInContext(fs.readFileSync('static/orders.js','utf8'),context);
const status=window.saatiOrders.parseStatus;
for(const [phrase,expected] of [
 ['I have packed the order.','Packed'],['I have fact the order.','Packed'],['Facking complete.','Packed'],['Please mark this order as dispatched','Dispatched'],['The customer has received the parcel','Delivered'],
 ['पैक हो गया है','Packed'],['ऑर्डर पैक कर दिया','Packed'],['मैंने भेज दिया है','Dispatched'],['ग्राहक को मिल गया','Delivered'],
 ['অৰ্ডাৰ পেক কৰা হৈছে','Packed'],['অৰ্ডাৰ টেক কৰা হ ল','Packed'],['অর্ডাৰ পে কৰা হৈছে','Packed'],['বৰ্ডাৰ ডেলিভাৰী হৈছে','Delivered'],['পঠাই দিলোঁ','Dispatched'],['গ্ৰাহকে পালে','Delivered'],
 ['ఆర్డర్ ప్యాక్ అయింది','Packed'],['పంపించాను','Dispatched'],['ఆర్డర్ చేరింది','Delivered'],
 ['pack','Packed'],['I have not packed the order',null],['Packed and dispatched',null],['What happens when packed?',null],['पैक नहीं हुआ',null],['ప్యాక్ చేయలేదు',null],['nothing relevant',null]
])assert.equal(status(phrase),expected,phrase);
locale='te-IN';assert.equal(status('चेरीदी'),'Delivered');locale='en-IN';
(async()=>{
 await get('openOrders').onclick();
 await flush();
 get('orderMic-'+id).onclick();
 assert.equal(get('orderMic-'+id).textContent,'Finish recording');
 assert.equal(get('orderVoice-'+id).dataset.phase,'recording');
 complete('I have not packed it');await flush();
 assert.equal(requests.length,0);assert.match(get('orderVoice-'+id).textContent,/I heard/);
 get('orderMic-'+id).onclick();complete('Delivered');await flush();assert.equal(requests.length,0);
 get('orderMic-'+id).onclick();complete('I have packed the order');await flush();
 assert.equal(requests.length,1);assert.equal(requests[0].status,'Packed');
 assert.match(get('orderVoice-'+id).textContent,/Order updated/);
 get('orderMic-'+id).onclick();complete('The order has been shipped');await flush();
 assert.equal(requests[1].status,'Dispatched');
 get('orderMic-'+id).onclick();complete('The order has been delivered');await flush();
 assert.equal(requests[2].status,'Delivered');assert.equal(get('orderMic-'+id),undefined);
 console.log('PASS: order voice commands in EN/HI/AS/TE, per-order feedback and safe sequential updates.');
})().catch(error=>{console.error(error);process.exitCode=1;});

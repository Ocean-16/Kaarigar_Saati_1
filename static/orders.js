'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const dialog=$('ordersDialog'), stages=['New','Packed','Dispatched','Delivered'];
 const packs={
  'en-IN':{
   title:'Orders & Dispatch',hear:'Hear orders',stop:'Stop reading',empty:'There are no orders yet.',market:'Open marketplace',payment:'Payment',paid:'Paid (simulated)',cod:'Cash on delivery (simulated)',address:'Deliver to',quantity:'Quantity',tracking:'Simulated tracking',label:'Download label',print:'Print label',pack:'How to pack',voice:'Say status',next:['Mark packed','Mark dispatched','Mark delivered'],stages:['New','Packed','Dispatched','Delivered'],new:'New orders',pending:'Pending',complete:'Delivered',notice:n=>n+' new order'+(n===1?'':'s')+' received',overview:(n,p)=>'You have '+n+' new orders and '+p+' pending orders in total.',item:(qty,product,status)=>qty+' of '+product+'. Current status: '+status+'.',packIntro:(qty,product)=>'Pack '+qty+' of '+product+'. Check the delivery address shown on the order. Print its shipping label and attach it securely.',unknown:'this product',receiver:'the customer shown here',commands:'Say packed, dispatched or delivered.',saved:'Order updated',failed:'Please say packed, dispatched or delivered.',count:n=>String(n)
  },
  'hi-IN':{
   title:'ऑर्डर और डिलीवरी',hear:'ऑर्डर सुनें',stop:'सुनाना रोकें',empty:'अभी कोई ऑर्डर नहीं है।',market:'बाज़ार खोलें',payment:'भुगतान',paid:'भुगतान हुआ (नमूना)',cod:'डिलीवरी पर भुगतान (नमूना)',address:'यहाँ भेजें',quantity:'मात्रा',tracking:'नमूना ट्रैकिंग',label:'लेबल डाउनलोड करें',print:'लेबल प्रिंट करें',pack:'पैक कैसे करें',voice:'स्थिति बोलें',next:['पैक हो गया','भेज दिया','पहुँच गया'],stages:['नया','पैक हो गया','भेज दिया','पहुँच गया'],new:'नए ऑर्डर',pending:'बाकी',complete:'पहुँच गए',notice:n=>n+' नए ऑर्डर आए',overview:(n,p)=>'आपके '+n+' नए ऑर्डर हैं और कुल '+p+' ऑर्डर बाकी हैं।',item:(qty,product,status)=>qty+' '+product+' का ऑर्डर है। अभी स्थिति है '+status+'।',packIntro:(qty,product)=>qty+' '+product+' को पैक करें। स्क्रीन पर पता देखें। शिपिंग लेबल छापकर डिब्बे पर लगाएँ।',unknown:'यह सामान',receiver:'दिखाए गए ग्राहक',commands:'पैक हो गया, भेज दिया या पहुँच गया बोलें।',saved:'ऑर्डर अपडेट हुआ',failed:'पैक हो गया, भेज दिया या पहुँच गया बोलें।',count:n=>String(n)
  },
  'as-IN':{
   title:'অৰ্ডাৰ আৰু প্ৰেৰণ',hear:'অৰ্ডাৰ শুনক',stop:'কোৱা বন্ধ কৰক',empty:'এতিয়াও অৰ্ডাৰ নাই।',market:'বজাৰ খোলক',payment:'ধন পৰিশোধ',paid:'পৰিশোধ কৰা হৈছে (নমুনা)',cod:'ডেলিভাৰীৰ সময়ত পৰিশোধ',address:'ইয়ালৈ পঠাওক',quantity:'পৰিমাণ',tracking:'নমুনা অনুসৰণ',label:'লেবেল ডাউনলোড কৰক',print:'লেবেল ছপা কৰক',pack:'কেনেকৈ পেক কৰিব',voice:'অৱস্থা কওক',next:['পেক কৰা হল','পঠোৱা হল','পালে'],stages:['নতুন','পেক কৰা হল','পঠোৱা হল','পালে'],new:'নতুন অৰ্ডাৰ',pending:'বাকী',complete:'পালে',notice:n=>n+' টা নতুন অৰ্ডাৰ আহিল',overview:(n,p)=>'আপোনাৰ '+n+'টা নতুন অৰ্ডাৰ আৰু মুঠ '+p+'টা অৰ্ডাৰ বাকী আছে।',item:(qty,product,status)=>qty+'টা '+product+'। অৱস্থা '+status+'।',packIntro:(qty,product)=>qty+'টা '+product+' পেক কৰক। দেখুওৱা ঠিকনা পৰীক্ষা কৰি লেবেল ছপা কৰি বাকচত লগাওক।',unknown:'এই সামগ্ৰী',receiver:'দেখুওৱা গ্ৰাহক',commands:'পেক কৰা হল, পঠোৱা হল বা পালে বুলি কওক।',saved:'অৰ্ডাৰ সলনি হল',failed:'পেক কৰা হল, পঠোৱা হল বা পালে বুলি কওক।',count:n=>window.bookData.assameseNumber(n)
  },
  'te-IN':{
   title:'ఆర్డర్లు, పంపిణీ',hear:'ఆర్డర్లు వినండి',stop:'చెప్పడం ఆపండి',empty:'ఇంకా ఆర్డర్లు లేవు.',market:'మార్కెట్ తెరవండి',payment:'చెల్లింపు',paid:'చెల్లించారు (నమూనా)',cod:'డెలివరీ సమయంలో చెల్లింపు',address:'చేరవేయాల్సిన చిరునామా',quantity:'పరిమాణం',tracking:'నమూనా ట్రాకింగ్',label:'లేబుల్ డౌన్‌లోడ్',print:'లేబుల్ ప్రింట్',pack:'ఎలా ప్యాక్ చేయాలి',voice:'స్థితి చెప్పండి',next:['ప్యాక్ అయింది','పంపించాను','చేరింది'],stages:['కొత్తది','ప్యాక్ అయింది','పంపించారు','చేరింది'],new:'కొత్త ఆర్డర్లు',pending:'మిగిలినవి',complete:'చేరినవి',notice:n=>n+' కొత్త ఆర్డర్లు వచ్చాయి',overview:(n,p)=>'మీకు '+n+' కొత్త ఆర్డర్లు, మొత్తం '+p+' ఆర్డర్లు మిగిలి ఉన్నాయి.',item:(qty,product,status)=>qty+' '+product+' ఆర్డర్. ప్రస్తుతం '+status+'.',packIntro:(qty,product)=>qty+' '+product+' ను ప్యాక్ చేయండి. తెరపై చిరునామా చూడండి. లేబుల్ ముద్రించి పెట్టెపై అతికించండి.',unknown:'ఈ వస్తువు',receiver:'చూపిన కస్టమర్',commands:'ప్యాక్ అయింది, పంపించాను లేదా చేరింది అని చెప్పండి.',saved:'ఆర్డర్ నవీకరించబడింది',failed:'ప్యాక్ అయింది, పంపించాను లేదా చేరింది అని చెప్పండి.',count:n=>String(n)
  }
 };
 const options={
  'en-IN':['Practice order','Choose How to pack to see illustrated packaging, protective materials and nearby suppliers.','Download the shipping label or choose Print label. Check the address and attach it to the box.','Update the order with Mark packed, Mark dispatched, or Mark delivered. Use Say status to speak the next step. Tracking appears after dispatch.','Packaging help'],
  'hi-IN':['अभ्यास ऑर्डर','पैक कैसे करें चुनकर तस्वीरों में पैकिंग, सुरक्षा सामग्री और पास की दुकानें देखें।','लेबल डाउनलोड करें या प्रिंट करें। पता देखकर डिब्बे पर लगाएँ।','पैक हो गया, भेज दिया या पहुँच गया चुनें। स्थिति बोलें दबाकर अगला कदम बोल सकते हैं। भेजने के बाद ट्रैकिंग दिखेगी।','पैकिंग की मदद'],
  'as-IN':['অনুশীলনৰ অৰ্ডাৰ','কেনেকৈ পেক কৰিব বাছি ছবি, সুৰক্ষাৰ সামগ্ৰী আৰু ওচৰৰ দোকান চাওক।','লেবেল ডাউনলোড বা ছপা কৰক। ঠিকনা চাই বাকচত লগাওক।','পেক কৰা হল, পঠোৱা হল বা পালে বাছক। অৱস্থা কওক টিপি আগৰ পদক্ষেপ কওক। পঠোৱাৰ পাছত অনুসৰণ দেখা যাব।','পেকিং সহায়'],
  'te-IN':['అభ్యాస ఆర్డర్','ఎలా ప్యాక్ చేయాలి ఎంచుకొని చిత్రాలు, రక్షణ పదార్థాలు, దగ్గరి దుకాణాలు చూడండి.','షిప్పింగ్ లేబుల్ డౌన్‌లోడ్ లేదా ప్రింట్ చేయండి. చిరునామా చూసి పెట్టెపై అతికించండి.','ప్యాక్ అయింది, పంపించాను లేదా చేరింది ఎంచుకోండి. స్థితి చెప్పండి నొక్కి తదుపరి దశ చెప్పండి. పంపిన తర్వాత ట్రాకింగ్ కనిపిస్తుంది.','ప్యాకింగ్ సహాయం']
 };
 const words=()=>packs[selected()]||packs['en-IN'];
 const helpWords=()=>options[selected()]||options['en-IN'];
 const voiceLabels={
  'en-IN':{opening:'Opening mic…',finish:'Finish recording',processing:'Recognizing…',listen:s=>'Listening… Say “'+s+'”. Tap Finish recording when done.',say:s=>'Say “'+s+'” to update this order.',heard:t=>'I heard “'+t+'”.',already:s=>'This order is already '+s.toLowerCase()+'.',saving:'Updating order…',wait:'Please wait a moment and try again.'},
  'hi-IN':{opening:'माइक खुल रहा है…',finish:'रिकॉर्डिंग पूरी करें',processing:'समझ रही हूँ…',listen:s=>'सुन रही हूँ। “'+s+'” बोलें। फिर रिकॉर्डिंग पूरी करें।',say:s=>'इस ऑर्डर की स्थिति बदलने के लिए “'+s+'” बोलें।',heard:t=>'मैंने सुना “'+t+'”।',already:s=>'इस ऑर्डर की स्थिति पहले से '+s+' है।',saving:'ऑर्डर अपडेट हो रहा है…',wait:'एक पल रुककर फिर कोशिश करें।'},
  'as-IN':{opening:'মাইক খুলি আছে…',finish:'কোৱা শেষ কৰক',processing:'বুজিবলৈ চেষ্টা কৰি আছোঁ…',listen:s=>'শুনি আছোঁ। “'+s+'” বুলি কওক। তাৰ পাছত কোৱা শেষ কৰক।',say:s=>'এই অৰ্ডাৰৰ অৱস্থা সলাবলৈ “'+s+'” বুলি কওক।',heard:t=>'মই শুনিলোঁ “'+t+'”।',already:s=>'এই অৰ্ডাৰৰ অৱস্থা ইতিমধ্যে '+s+'।',saving:'অৰ্ডাৰ সলনি হৈ আছে…',wait:'অলপ ৰৈ আকৌ চেষ্টা কৰক।'},
  'te-IN':{opening:'మైక్ తెరుస్తున్నాం…',finish:'రికార్డింగ్ పూర్తి చేయండి',processing:'మాటలు గుర్తిస్తున్నాం…',listen:s=>'వింటున్నాను. “'+s+'” అని చెప్పండి. తర్వాత రికార్డింగ్ పూర్తి చేయండి.',say:s=>'ఈ ఆర్డర్ స్థితిని మార్చడానికి “'+s+'” అని చెప్పండి.',heard:t=>'నేను విన్నది “'+t+'”.',already:s=>'ఈ ఆర్డర్ స్థితి ఇప్పటికే '+s+'.',saving:'ఆర్డర్ నవీకరిస్తున్నాం…',wait:'కొద్దిసేపు ఆగి మళ్లీ ప్రయత్నించండి.'}
 };
 const voiceWords=()=>voiceLabels[selected()]||voiceLabels['en-IN'];
 const statusCommands={
  'en-IN':['Packing complete','Order dispatched','Order delivered'],
  'hi-IN':['ऑर्डर पैक हो गया','ऑर्डर भेज दिया','ऑर्डर पहुँच गया'],
  'as-IN':['অৰ্ডাৰ পেক কৰা হৈছে','অৰ্ডাৰ পঠাই দিলোঁ','অৰ্ডাৰ ডেলিভাৰী হৈছে'],
  'te-IN':['ఆర్డర్ ప్యాక్ అయింది','ఆర్డర్ పంపించాను','ఆర్డర్ డెలివరీ అయింది']
 };
 const commandFor=status=>(statusCommands[selected()]||statusCommands['en-IN'])[stages.indexOf(status)-1];
 let orders=[],known=null,reading=false,run=0,recordId=null,packId=null,writing=false,loading=false,noticeTimer,refreshVersion=0,packingSegments=[];
 let feedbackId=null,feedbackText='',feedbackPhase='idle';
 const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el};
 const button=(label,action,cls='')=>{const el=make('button',cls,label);el.type='button';el.onclick=action;return el};
 const counts=()=>[orders.filter(o=>o.status==='New').length,orders.filter(o=>o.status!=='Delivered').length,orders.filter(o=>o.status==='Delivered').length];
 const title=o=>o.product.names?.[selected()]||o.product.name;
 // The local Assamese model cannot read arbitrary Latin product names or addresses.
 const speakable=(text,fallback)=>selected()==='as-IN'&&!/^[\u0980-\u09ff\s.,।]+$/.test(text)?fallback:text;
 function control(){
  $('ordersHear').textContent=words()[reading?'stop':'hear'];
  $('ordersHear').setAttribute('aria-pressed',String(reading));
 }
 function stop(){run++;if(reading)window.saatiStopGuidance?.();reading=false;control()}
 async function narrate(segments,returnToTop=false){
  stop();clearVoice();pauseVoice();reading=true;control();
  const version=++run;
  try{await window.saatiOrderGuide?.(segments,selected())}
  finally{if(version===run){reading=false;control();if(returnToTop&&dialog.open)dialog.scrollTop=0}}
 }
 function summary(){
  if(!dialog.open)return;
  dialog.scrollTop=0;
  const w=words(),[n,p]=counts();
  const segments=[[w.overview(w.count(n),w.count(p)),'orderOverview']];
  const first=orders.find(o=>o.status!=='Delivered')||orders[0],help=helpWords();
  if(first){
   segments.push([help[1],'orderPack-'+first.id],[help[2],'orderLabel-'+first.id],[help[3],'orderActions-'+first.id]);
  }
  for(const o of orders.slice(0,8)){
   const status=w.stages[stages.indexOf(o.status)];
   segments.push([w.item(w.count(o.quantity),speakable(title(o),w.unknown),status),'order-'+o.id]);
  }
  narrate(segments,true);
 }
 function updateBadge(){
  const n=orders.filter(o=>o.status==='New'&&!o.practice).length;
  $('openOrders').querySelector('span').textContent=words().title;
  $('ordersTitle').textContent=words().title;
  $('ordersPackaging').textContent=helpWords()[4];
  $('orderBadge').hidden=!n;$('orderBadge').textContent=n?String(n):'';
  control();
 }
 function labelLink(o,print=false){
  const el=make('a','order-link',words()[print?'print':'label']);
  el.href='/orders/'+o.id+'/label';
  if(print){el.target='_blank';el.rel='noopener'}else el.download=o.code+'-label.html';
  return el;
 }
 function details(o){
  const w=words(),card=make('article','order-card');card.id='order-'+o.id;
  const head=make('div','order-product');
  const img=make('img','order-photo');img.src=o.product.image||'/assets/sample-box.jpg';img.alt=title(o);
  const description=make('div','order-product-copy');
  description.append(make('small','order-code',o.code+(o.practice?' · '+helpWords()[0]:'')),make('h3','',title(o)),make('strong','',w.quantity+' · '+o.quantity+' · ₹'+(o.product.price_paise*o.quantity/100).toLocaleString('en-IN',{maximumFractionDigits:2})));
  head.append(img,description,make('span','order-chip status-'+o.status.toLowerCase(),w.stages[stages.indexOf(o.status)]));
  card.append(head);
  const delivery=make('div','order-delivery');delivery.id='orderAddress-'+o.id;
  delivery.append(make('strong','',w.address+' · '+o.customer),make('p','order-address',o.address));
  const pay=make('div','order-payment');pay.append(make('small','',w.payment),make('strong','',w[o.payment==='paid'?'paid':'cod']));
  card.append(delivery,pay);
  const timeline=make('ol','order-timeline');
  stages.forEach((s,i)=>{
   const step=make('li',i<=stages.indexOf(o.status)?'done':'',w.stages[i]);
   if(s===o.status)step.setAttribute('aria-current','step');
   timeline.append(step);
  });
  card.append(timeline);
  if(o.tracking)card.append(make('p','order-tracking',w.tracking+' · '+o.tracking));
  const actions=make('div','order-actions');actions.id='orderActions-'+o.id;
  const packButton=button(w.pack,()=>showPacking(o),'subtle');packButton.id='orderPack-'+o.id;
  const label=labelLink(o);label.id='orderLabel-'+o.id;
  actions.append(packButton,label,labelLink(o,true));
  if(o.status!=='Delivered'){
   const next=stages.indexOf(o.status)+1;
   actions.append(button(w.next[next-1],()=>change(o,stages[next]),'order-primary'));
   const mic=button(w.voice,()=>voice(o),'order-mic');mic.id='orderMic-'+o.id;actions.append(mic);
  }
  card.append(actions);
  const note=make('p','order-voice-feedback');note.id='orderVoice-'+o.id;note.hidden=true;note.setAttribute('role','status');note.setAttribute('aria-live','polite');card.append(note);
  if(packId===o.id){
   const panel=make('div','order-packing-panel');
   const pieces=make('p','',w.packIntro(w.count(o.quantity),speakable(title(o),w.unknown)));
   panel.append(pieces);
   packingSegments=window.saatiPacking?.orderAdvice(o,panel,selected())||[];
   card.append(panel);
  }
  return card;
 }
 function render(){
  updateBadge();
  if(!dialog.open)return;
  const w=words();
  $('orderOverview').replaceChildren();
  counts().forEach((value,i)=>{
   const tile=make('div','order-count');tile.append(make('strong','',String(value)),make('span','',[w.new,w.pending,w.complete][i]));$('orderOverview').append(tile);
  });
  const list=$('ordersList');list.replaceChildren();
  if(!orders.length){
   const link=make('a','order-link',w.market+' →');link.href='/marketplace';
   list.append(make('p','order-empty',w.empty),link);
  }else for(const o of orders)list.append(details(o));
  paintVoice();
 }
 function notify(n){
  if(!n)return;
  const el=$('orderNotice');el.replaceChildren(make('span','',words().notice(n)),button(words().title+' ↗',()=>open()));
  el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.hidden=true,14000);
  if(!document.hidden&&!$('welcome').hidden&&!document.querySelector('dialog[open]')&&
     !voiceOn&&!speaking&&!recognition&&!busy&&!window.saatiGuidanceActive?.()){
   const w=words();window.saatiOrderNotice?.([[w.overview(w.count(n),w.count(orders.filter(o=>!o.practice&&o.status!=='Delivered').length)),'openOrders']],selected());
  }
 }
 async function refresh(announce=true,force=false){
  if(writing||(loading&&!force))return;
  loading=true;const version=++refreshVersion;
  try{
   const result=await call('/api/orders');
   if(version!==refreshVersion)return;
   const fresh=[...result.orders,...(result.examples||[])].sort((a,b)=>stages.indexOf(a.status)-stages.indexOf(b.status));
   const newOrders=result.orders.filter(o=>o.status==='New');
   const newCount=known===null?newOrders.length:newOrders.filter(o=>!known.has(o.id)).length;
   const changed=JSON.stringify(orders)!==JSON.stringify(fresh);
   known=new Set(fresh.map(o=>o.id));orders=fresh;
   if(changed||force)render();else updateBadge();
   if(announce&&newCount&&!dialog.open)notify(newCount);
  }catch(error){if(dialog.open)$('ordersStatus').textContent=error.message}
  finally{if(version===refreshVersion)loading=false}
 }
 async function open(){
  if(!ready||dialog.open)return;
  window.saatiStopGuidance?.();pauseVoice();$('orderNotice').hidden=true;
  clearVoice();feedbackId=null;feedbackText='';packId=null;dialog.showModal();dialog.scrollTop=0;$('ordersStatus').textContent='';await refresh(false,true);
  if(dialog.open)summary();
 }
 function showPacking(o){
  stop();clearVoice();pauseVoice();
  packId=packId===o.id?null:o.id;render();
  if(!packId)return;
  const w=words();
  const segments=[[w.packIntro(w.count(o.quantity),speakable(title(o),w.unknown)),'order-'+o.id]];
  narrate([...segments,...packingSegments]);
 }
 async function change(o,status,fromVoice=false){
  if(writing)return;
  stop();clearVoice();pauseVoice();writing=true;refreshVersion++;loading=false;
  try{
   const {order}=await call('/api/orders/status',{id:o.id,status});
   orders=orders.map(row=>row.id===o.id?order:row).sort((a,b)=>stages.indexOf(a.status)-stages.indexOf(b.status));recordId=null;packId=null;render();
   const saved=words().saved+' ✓ · '+words().stages[stages.indexOf(order.status)];
   if(fromVoice)feedback(o.id,saved);else $('ordersStatus').textContent=saved+' · '+order.code;
   window.saatiFlower?.bloom();
   narrate([[words().saved+'. '+words().stages[stages.indexOf(order.status)],'order-'+o.id]]);
  }catch(error){if(fromVoice)feedback(o.id,error.message);else $('ordersStatus').textContent=error.message}
  finally{writing=false}
 }
 function parseStatus(text){
  // Require an affirmative status command, not a question, negation or ambiguous list.
  const raw=String(text||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").trim();
  if(/[?？]/.test(raw)||/\b(?:not|no|never|don'?t|didn'?t|haven'?t|hasn'?t|isn'?t|aren'?t|will|going to|what|when|why|how|whether|yet)\b|नहीं|नही|मत |क्या|कब|कैसे|নহয়|নহয়|নাই|নকৰ|নহ'ল|কেতিয়া|কেনেকৈ|কিবা|కాదు|లేదు|వద్దు|ఎప్పుడు|ఎలా|చేయలేదు/.test(raw))return null;
  const value=raw.replace(/['’]/g,'').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim();
  const packed=[
   /\bpacked\b|\b(?:packing|facking) (?:is )?(?:done|complete|completed|finished)\b|\b(?:i|we) (?:have )?(?:pact|fact) (?:the |this )?order\b|^(?:pack|packing|mark (?:as )?pack)$/u,
   /(?:पैक|पेक|पैकिंग)\s*(?:हो|कर|किय|की|गय|दी|पूर्ण|पूर)|पैक्ड|\bpack (?:ho gaya|kar diya|kiya|chesanu|chesaanu|ayindi)\b/u,
   /(?:পেক|প্যাক|পেকিং|প্যাকিং)\s*(?:কৰ|হল|হ ল|হৈ|হয়|সম্পূৰ্ণ)|(?:অৰ্ডাৰ|অর্ডাৰ|বৰ্ডাৰ)\s+(?:টেক|পে)\s+কৰ/u,
   /(?:ప్యాక్|పేక్|ప్యాకింగ్)\s*(?:అయి|చేశ|చేస|పూర్తి|చెయ్య)|ప్యాక్డ్/u
  ];
  const dispatched=[
   /\b(?:dispatched|shipped|sent out)\b|\b(?:dispatch|shipping) (?:is )?(?:done|complete|completed)\b|^(?:dispatch|ship|sent|mark (?:as )?dispatch)$|\b(?:i |we )?(?:have )?sent (?:it|the order|the parcel)\b/u,
   /भेज(?: दिया| दी| दिए|ा|ी|े| चुका| चुकी)|डिस्पैच\s*(?:हो|कर|किय)|शिप\s*(?:हो|कर|किय)|रवाना\s*(?:हो|कर|किय)|\bbhej (?:diya|di|chuka)\b/u,
   /পঠ(?:োৱা|াই|ালো|ালোঁ|াইছো)|প্ৰেৰণ\s*(?:কৰ|হৈ)|ডিস্পেচ\s*(?:কৰ|হৈ)/u,
   /\b(?:pampinchanu|pampaanu|pampanu)\b|పంప(?:ి|ా)|పంపించ|(?:డిస్పాచ్|డిస్పేచ్|షిప్)\s*(?:అయి|చేశ|చేస|పూర్తి)/u
  ];
  const delivered=[
   /\bdelivered\b|\bdelivery (?:is )?(?:done|complete|completed|finished)\b|^(?:deliver|received|mark (?:as )?deliver)$|\b(?:customer|buyer) (?:has )?received\b/u,
   /(?:पहुँच|पहुंच|पहुच|पहुंच|पहोंच)\s*(?:गय|चुक|ा|ी|े)|(?:डिलीवर|डिलिवर|डिलीवरी|डिलिवरी)\s*(?:हो|कर|किय|पूर)|(?:ग्राहक|कस्टमर)\s*को\s*(?:मिल|प्राप्त)|\b(?:pahunch gaya|pahuch gaya)\b/u,
   /পালে|পাইছে|পাই গ ল|পালেহি|(?:ডেলিভাৰী|ডেলিভারি)\s*(?:হৈ|হল|হ ল|কৰ)/u,
   /\b(?:cherindi|andindi)\b|చేర(?:ి|ు)|అంది(?:ంది|ం)|అందుకు(?:న్నారు|ంది)|(?:డెలివరీ|డెలివర్)\s*(?:అయి|చేశ|చేస|పూర్తి)/u
  ];
  // The regional model occasionally emits these Telugu sounds in Devanagari.
  if(selected()==='te-IN'&&/^(?:चेरीदी|चेरिंदी|चेरिंदि)$/.test(value))return 'Delivered';
  const matches=[packed,dispatched,delivered].map((group,i)=>group.some(pattern=>pattern.test(value))?stages[i+1]:null).filter(Boolean);
  return matches.length===1?matches[0]:null;
 }
 function paintVoice(){
  if(!feedbackId)return;
  const note=$('orderVoice-'+feedbackId), mic=$('orderMic-'+feedbackId);
  if(note){note.textContent=feedbackText;note.hidden=!feedbackText;note.dataset.phase=feedbackPhase;}
  if(mic){
   const labels=voiceWords(),active=recordId===feedbackId;
   mic.textContent=active?(feedbackPhase==='recording'?labels.finish:feedbackPhase==='processing'?labels.processing:labels.opening):words().voice;
   mic.disabled=(active&&feedbackPhase==='opening')||feedbackPhase==='processing';
   mic.setAttribute('aria-pressed',String(active&&feedbackPhase==='recording'));
  }
 }
 function feedback(id,text,phase='idle'){
  if(feedbackId&&feedbackId!==id){feedbackText='';feedbackPhase='idle';paintVoice();}
  feedbackId=id;feedbackText=text;feedbackPhase=phase;paintVoice();
 }
 function clearVoice(){
  const previous=recordId;
  recordId=null;
  if(previous&&feedbackId===previous){feedbackText='';feedbackPhase='idle';paintVoice();}
 }
 function voice(o){
  if(writing)return;
  if(recordId===o.id&&recognition?.bookCallback){
   if(recognition.browser)recognition.browser.stop();
   else if(!recognition.preparing&&!recognition.submitted)submitRecording(recognition);
   return;
  }
  if(voiceTranscribing&&recordId){feedback(recordId,voiceWords().processing,'processing');return;}
  if(busy||document.hidden){feedback(o.id,voiceWords().wait);return;}
  stop();clearVoice();pauseVoice();recordId=o.id;voiceOn=true;
  const expected=stages[stages.indexOf(o.status)+1],phrase=commandFor(expected);
  feedback(o.id,voiceWords().say(phrase),'opening');
  listen(text=>{
   if(!dialog.open||recordId!==o.id)return;
   recordId=null;
   const current=orders.find(row=>row.id===o.id),status=parseStatus(text),labels=voiceWords();
   const next=current&&stages[stages.indexOf(current.status)+1];
   const message=labels.heard(text);
   if(!status){feedback(o.id,message+' '+labels.say(phrase));return;}
   if(current?.status===status){feedback(o.id,message+' '+labels.already(words().stages[stages.indexOf(status)]));return;}
   if(!next||status!==next){
    feedback(o.id,message+' '+(next?labels.say(commandFor(next)):labels.already(words().stages[3])));
    return;
   }
   feedback(o.id,message+' '+labels.saving,'processing');
   change(current,status,true);
  },{id:o.id,status:o.status});
 }
 function status(text){
  if(!dialog.open||!recordId||!text)return;
  const id=recordId,order=orders.find(o=>o.id===id);
  const next=order&&commandFor(stages[stages.indexOf(order.status)+1]);
  if(recognition?.bookCallback){
   const phase=recognition.preparing?'opening':voiceTranscribing||recognition.submitted?'processing':'recording';
   feedback(id,phase==='recording'?voiceWords().listen(next):text,phase);
  }else if(!voiceOn){
   recordId=null;feedback(id,text);
  }
 }
 function close(){stop();clearVoice();pauseVoice();if(dialog.open)dialog.close()}
 $('openOrders').onclick=open;
 $('ordersPackaging').onclick=()=>{close();syncLang($('startLanguage').value);selectTaskContext('packaging help');choose('chat');send('packaging help')};$('ordersHear').onclick=()=>reading?stop():summary();$('ordersClose').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};dialog.onclose=()=>{stop();if(recordId){clearVoice();pauseVoice()}};
 $('startLanguage').addEventListener('change',()=>{updateBadge();if(dialog.open){stop();render();summary()}});
 window.saatiReady.then(()=>{refresh();setInterval(()=>{if(!document.hidden)refresh()},8000)});
 window.addEventListener('focus',()=>{if(ready)refresh()});
 window.saatiOrders={status,parseStatus,accept(text){
  if(/^(?:(?:open|show|check)(?: my)? )?(?:orders|orders and dispatch|pending orders|new orders|dispatch|ऑर्डर|अর্ডাৰ|অৰ্ডাৰ|ఆర్డర్లు)[.!?।]*$/i.test(text.trim())){open();return true}
  return false;
 }};
})();

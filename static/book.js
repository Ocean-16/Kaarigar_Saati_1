'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const book=$('dayBook'),editor=$('bookEditor'),owner=$('bookOwner'),date=$('bookDay');
 const {totals,shift,pottery,parse,summarySegments}=window.bookData;
 const copy={
  en:['My daybook','My book','Today','Daily balance','Sale','Expense','Orders','Sales','Expenses','Profit','Loss','Daily profit target','7-day profit','Record by voice','Save','Cancel','Total amount (₹)','Description','My listings','No entries yet','Saved','Target met','remaining','Set a target','Stop','Say “save”','Remove','Try “Spent 350 on clay” or “3 orders for 1,800 rupees total”.','New entries go into My book.','From this date until changed','Sales minus recorded expenses','Say one sale, expense or target with the amount.'],
  hi:['मेरा बहीखाता','मेरा खाता','आज','दिन का हिसाब','बिक्री','खर्च','ऑर्डर','कुल बिक्री','कुल खर्च','मुनाफ़ा','नुकसान','रोज़ का मुनाफ़ा लक्ष्य','7 दिन का मुनाफ़ा','बोलकर लिखें','सहेजें','रद्द करें','कुल रकम (₹)','विवरण','मेरे सामान','अभी कोई हिसाब नहीं','सहेजा गया','लक्ष्य पूरा','बाकी','लक्ष्य तय करें','रोकें','“सहेजें” बोलें','हटाएँ','बोलें “मिट्टी पर 350 रुपये खर्च किए” या “3 ऑर्डर कुल 1800 रुपये के”।','नई रकम मेरे खाते में दर्ज होगी।','इस दिन से बदलने तक','बिक्री में से खर्च घटाकर','रकम के साथ एक बिक्री, खर्च या लक्ष्य बताइए।'],
  as:['মোৰ হিচাপ বহী','মোৰ বহী','আজি','দিনৰ হিচাপ','বিক্ৰী','খৰচ','অৰ্ডাৰ','মুঠ বিক্ৰী','মুঠ খৰচ','লাভ','লোকচান','দৈনিক লাভৰ লক্ষ্য','৭ দিনৰ লাভ','কৈ লিখক','ৰাখক','বাতিল','মুঠ টকা (₹)','বিৱৰণ','মোৰ সামগ্ৰী','এতিয়াও হিচাপ নাই','ৰখা হ’ল','লক্ষ্য পূৰণ','বাকী','লক্ষ্য ঠিক কৰক','ৰওক','“ৰাখক” কওক','আঁতৰাওক','কওক “মাটিত ৩৫০ টকা খৰচ”','নতুন হিচাপ মোৰ বহীত যাব।','এই দিনৰ পৰা সলনি কৰালৈকে','বিক্ৰীৰ পৰা খৰচ বাদ দি','বিক্ৰী বা খৰচৰ পৰিমাণ কওক।'],
  te:['నా లెక్కల పుస్తకం','నా పుస్తకం','ఈరోజు','రోజు లెక్క','అమ్మకం','ఖర్చు','ఆర్డర్లు','అమ్మకాలు','ఖర్చులు','లాభం','నష్టం','రోజువారీ లాభ లక్ష్యం','7 రోజుల లాభం','మాట్లాడి నమోదు చేయండి','సేవ్','రద్దు','మొత్తం (₹)','వివరణ','నా ఉత్పత్తులు','ఇంకా వివరాలు లేవు','సేవ్ అయింది','లక్ష్యం చేరారు','మిగిలింది','లక్ష్యం పెట్టండి','ఆపండి','“సేవ్” అనండి','తొలగించండి','“మట్టి కోసం 350 రూపాయలు ఖర్చు” అని చెప్పండి','కొత్త లెక్కలు నా పుస్తకంలో చేరుతాయి.','ఈ తేదీ నుంచి మార్చే వరకు','అమ్మకాలు నుండి ఖర్చులు తీసివేసి','అమ్మకం లేదా ఖర్చు మొత్తం చెప్పండి.']
 };
 const spokenCopy={
  en:['Hear summary','Stop summary','Could not play the summary. Tap Hear summary to try again.'],
  hi:['हिसाब सुनें','सुनाना रोकें','हिसाब सुनाने में दिक्कत हुई। फिर से हिसाब सुनें दबाएँ।'],
  as:['হিচাপ শুনক','কোৱা বন্ধ কৰক','হিচাপ শুনাব পৰা নগ’ল। আকৌ হিচাপ শুনক টিপক।'],
  te:['లెక్క వినండి','చెప్పడం ఆపండి','లెక్క వినిపించలేదు. మళ్లీ లెక్క వినండి నొక్కండి.']
 };
 let data,example,words,day,entry,saving=false,version=0;
 let summaryRun=0,summaryActive=false;
 const summaryWords=()=>spokenCopy[selected().slice(0,2)]||spokenCopy.en;
 function showSummaryControl(){
  $('bookHear').textContent=summaryWords()[summaryActive?1:0];
  $('bookHear').setAttribute('aria-pressed',String(summaryActive));
 }
 function stopSummary(){
  ++summaryRun;
  if(summaryActive)window.saatiStopGuidance?.();
  summaryActive=false;
  showSummaryControl();
 }
 async function explain(){
  if(!book.open||editor.open||!data||saving)return;
  stopSummary();
  pauseVoice();
  const locale=selected(),segments=summarySegments(mine()?data:example,day,locale,mine());
  summaryActive=true;
  showSummaryControl();
  const run=++summaryRun;
  try{await window.saatiBookGuide(segments,locale)}
  finally{
   if(run===summaryRun){
    summaryActive=false;
    showSummaryControl();
   }
  }
 }
 const mine=()=>owner.value==='mine';
 const money=value=>'₹'+(value/100).toLocaleString('en-IN',{minimumFractionDigits:value%100?2:0,maximumFractionDigits:2});
 const signed=value=>(value<0?'−':'')+money(Math.abs(value));
 const stamp=(key,options={day:'numeric',month:'short',year:'numeric'})=>new Date(key+'T12:00:00Z').toLocaleDateString(selected(),{...options,timeZone:'UTC'});
 const node=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el};
 const message=text=>$(editor.open?'entryStatus':'bookStatus').textContent=text;
 function translate(){
  words=copy[selected().slice(0,2)]||copy.en;
  for(const [id,n] of Object.entries({bookTitle:0,bookToday:2,bookSummary:3,bookWeek:12,entrySave:14,entryCancel:15,labelAmount:16,labelNote:17,labelOrders:6,entryVoice:25}))$(id).textContent=words[n];
  if($('openBook'))$('openBook').querySelector('span').textContent=words[0];
  owner.options[0].textContent=words[1];
  $('bookListings').textContent=(({'en-IN':'Previous products','hi-IN':'पुराने सामान','as-IN':'আগৰ সামগ্ৰী','te-IN':'పాత వస్తువులు'})[selected()]||'Previous products')+' ↗';
  $('bookSale').textContent='+ '+words[4];$('bookExpense').textContent='+ '+words[5];
  showSummaryControl();
 }
 function draw(){
  const source=mine()?data:example;
  const {entries,sale,expense,profit,orders,target}=totals(source,day);
  date.max=data.today;date.value=day;
  $('bookNext').disabled=$('bookToday').disabled=day===data.today;
  $('bookDate').textContent=stamp(day,{weekday:'short',month:'short',day:'numeric'});
  $('bookOrderCount').textContent=words[6]+' · '+orders;
  $('bookGlance').textContent=words[profit<0?10:9]+'  '+money(Math.abs(profit))+
    (target?'  ·  '+(profit>=target?words[21]+' ✓':money(target-profit)+' '+words[22]):'');
  $('bookRows').replaceChildren();$('bookRows').scrollTop=0;
  for(const row of entries){
   const line=node('div','',row.kind);
   const desc=node('div',row.note);
   desc.append(node('small',row.kind==='sale'?words[6]+' · '+row.orders:words[5]));
   line.append(desc,node('strong',(row.kind==='sale'?'+ ':'− ')+money(row.paise)));
   if(mine()){
    const remove=node('button','×');remove.setAttribute('aria-label',words[26]+' '+row.note);
    remove.onclick=()=>{if(confirm(words[26]+' · '+row.note+' · '+money(row.paise)+'?'))persist({kind:'remove',id:row.id})};
    line.append(remove);
   }
   $('bookRows').append(line);
  }
  if(!entries.length)$('bookRows').append(node('p',words[19]));
  const dl=$('bookTotals');dl.replaceChildren();
  for(const [label,amount] of [[words[7],sale],[words[8],expense],[words[profit<0?10:9],Math.abs(profit)]]){
   const value=node('dd',money(amount));
   if(label===words[9]||label===words[10])value.id='bookProfit';
   dl.append(node('dt',label),value);
  }
  dl.className=profit<0?'loss':'';
  const ratio=target?Math.max(0,Math.floor(100*profit/target)):0;
  $('bookTarget').textContent=target?words[11]+' · '+money(target):'+ '+words[23];
  $('bookFormula').textContent=words[30];
  $('bookPercent').textContent=target?ratio+'%':'';
  $('bookMeter').value=Math.min(ratio,100);
  $('bookGap').textContent=target?(profit>=target?words[21]+' ✓':money(target-profit)+' '+words[22]):'';
  const week=Array.from({length:7},(_,i)=>shift(day,i-6));
  const series=week.map(d=>totals(source,d).profit);
  $('weekNet').textContent=signed(series.reduce((a,b)=>a+b,0));
  const peak=Math.max(1,...series.map(Math.abs));
  $('bookChart').replaceChildren();
  week.forEach((d,i)=>{
   const el=node('button','',series[i]<0?'loss':'');
   const label=stamp(d)+' · '+signed(series[i]);el.title=label;el.setAttribute('aria-label',label);
   const bar=node('i','');bar.style.height=100*Math.abs(series[i])/peak+'%';
   const track=node('span','');track.append(bar);
   el.append(track,node('small',(series[i]<0?'− ':'')+stamp(d,{weekday:'short'})));el.onclick=()=>turn(d);
   $('bookChart').append(el);
  });
  $('bookTip').textContent=(mine()?'':words[28]+' ')+words[27];
  status('');
 }
 function turn(next){
  if(!next||next>data.today||next<'0001-01-07'){date.value=day;return}
  stopSummary();pauseVoice();day=next;draw();
  explain();
  if(!document.body.classList.contains('motion-still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   $('binding').animate([{opacity:.65,transform:'perspective(1200px) rotateY(-3deg)'},{opacity:1,transform:'none'}],{duration:280});
 }
 function edit(kind,details={}){
  stopSummary();pauseVoice();
  entry={kind,day,id:crypto.randomUUID().replaceAll('-','')};
  $('entryTitle').textContent=words[kind==='sale'?4:kind==='expense'?5:11];
  $('entryContext').textContent=words[1]+' · '+stamp(day)+(kind==='target'?' · '+words[29]:'');
  $('entryAmount').value=details.paise?details.paise/100:'';
  $('orderField').hidden=$('entryOrders').disabled=kind!=='sale';
  $('noteField').hidden=$('entryNote').disabled=kind==='target';
  $('entryOrders').value=details.orders||1;
  $('entryNote').value=details.note||'';
  $('entryStatus').textContent='';editor.showModal();status('');
 }
 async function persist(payload){
  if(saving)return;
  saving=true;stopSummary();pauseVoice();$('binding').inert=true;$('bookForm').inert=true;
  try{
   data=await call('/api/book',payload);
   if(editor.open)editor.close('saved');
   owner.value='mine';draw();message(words[20]+' ✓');
   window.saatiFlower?.bloom();
  }catch(err){message(err.message)}
  finally{saving=false;$('binding').inert=false;$('bookForm').inert=false}
 }
 $('bookForm').onsubmit=e=>{
  e.preventDefault();
  persist({...entry,paise:Math.round($('entryAmount').valueAsNumber*100),orders:entry.kind==='sale'?$('entryOrders').valueAsNumber:0,note:$('entryNote').value.trim()});
 };
 function status(text){
  if(!book.open)return;
  const active=!!recognition?.bookCallback;
  $('bookSpeak').querySelector('span').textContent=words[active?24:13];
  $('entryVoice').textContent=words[active?24:25];
  $('bookSpeak').classList.toggle('recording',active);
  message(text);
 }
 function voice(){
  if(saving)return;
  stopSummary();
  if(recognition?.bookCallback){if(recognition.browser)recognition.browser.stop();else if(!recognition.preparing)submitRecording(recognition);return}
  pauseVoice();voiceOn=true;
  listen(text=>{
   if(editor.open){
    const command=text.trim().toLowerCase().replace(/[.!।]+$/,'');
    if(['save','save it','सहेजें','सेव','रखो','ৰাখক','সেৱ','సేవ్'].includes(command))$('bookForm').requestSubmit();
    else if(['cancel','no','रद्द','नहीं','বাতিল','రద్దు'].includes(command))editor.close();
    else message(words[25]+' / '+words[15]);
    return;
   }
   const details=parse(text);
   if(details)edit(details.kind,details);
   else message('“'+text+'” — '+words[31]);
  });
 }
 async function open(details){
  if(!ready||busy||saving||book.open)return;
  window.saatiStopGuidance?.();pauseVoice();translate();
  const id=++version;
  book.scrollTop=0;
  book.showModal();$('bookProducts').hidden=true;$('binding').hidden=true;$('bookTools').hidden=true;
  book.querySelector('.book-nav').hidden=true;message('…');
  try{
   const result=await call('/api/book');
   const history=await call('/api/history').catch(()=>({listings:[]}));
   if(id!==version||!book.open)return;
   data=result;example=pottery(data.today);day=data.today;
   owner.value=data.entries.length||data.targets.length||details?'mine':'pottery';
   $('binding').hidden=$('bookTools').hidden=book.querySelector('.book-nav').hidden=false;
   const products=$('bookProducts');
   products.replaceChildren();
   for(const item of (history.listings||[]).slice(0,4)){
    if(!item.product?.name)continue;
    const link=node('a',item.product.name,'book-product');
    link.href='/listing/'+item.id;
    if(item.product.photo){const img=document.createElement('img');img.src='/photo/'+item.product.photo;img.alt='';link.prepend(img)}
    products.append(link);
   }
   products.hidden=!products.children.length;
   draw();book.scrollTop=0;
   if(details)edit(details.kind,details);else explain();
  }catch(err){message(err.message)}
 }
 $('bookPrev').onclick=()=>turn(shift(day,-1));$('bookNext').onclick=()=>turn(shift(day,1));
 $('bookToday').onclick=()=>turn(data.today);date.onchange=()=>turn(date.value);
 owner.onchange=()=>turn(day);
 $('bookSpeak').onclick=$('entryVoice').onclick=voice;
 $('bookHear').onclick=()=>summaryActive?stopSummary():explain();
 $('bookSale').onclick=()=>edit('sale');$('bookExpense').onclick=()=>edit('expense');
 $('bookTarget').onclick=()=>edit('target');
 $('entryCancel').onclick=()=>editor.close();
 $('bookClose').onclick=()=>{if(!saving){stopSummary();book.close()}};
 for(const modal of [book,editor]){
  modal.oncancel=e=>{if(saving)e.preventDefault();else if(modal===book)stopSummary()};
  modal.onclose=()=>{
   if(voiceOn||recognition?.bookCallback)pauseVoice();
   if(modal===book){
    stopSummary();
    version++;data=example=null;
    $('bookRows').replaceChildren();
   }else{
    if(editor.returnValue!=='saved')status('');
    editor.returnValue='';
    $('bookForm').reset();
   }
  };
 }
 if($('openBook'))$('openBook').onclick=()=>open();
 $('startLanguage').addEventListener('change',()=>{translate();if(book.open&&data&&!editor.open){stopSummary();draw();explain()}});
 window.saatiReady.then(translate);
 window.saatiBook={open,status,speechError:()=>summaryWords()[2],accept(text){
  if(/^(?:check product stats|previous products and sales)$/i.test(text.trim())){open();return true}
  if(/^(?:(?:open|show)(?: me)? )?(?:my )?(?:day ?book|ledger|profit and loss|daily expenses|बहीखाता|हिसाब किताब)[.!?।]*$/i.test(text.trim())){open();return true}
  if(state.stage!=='chat'||busy||book.open)return false;
  const details=parse(text);
  if(!details||/\?|\b(should|would|could|if|how|what|can|price of)\b/i.test(text))return false;
  open(details);return true;
 }};
})();

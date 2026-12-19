'use strict';
// A view of saved workflow facts. This component never changes stages or approves a listing.
(()=>{
 const packs={
  'en-IN':{title:'Your product, taking shape.',eyebrow:'ONE STEP AT A TIME',steps:['Your product','Cost & quantity','Product photo','Selling price','Approve & publish'],done:'Done',now:'Now',next:'Next',ready:'Ready',hear:'Hear my progress',progress:'{done} of 5 steps completed.',intro:'We’ll get your product ready in five small steps.',review:'Let’s review this step again.',paused:'Your draft is saved while we talk.',published:'Your demo listing is ready.',publishedHint:'All five steps are finished. You can find this product in the demo marketplace.',hints:['Tell Saathi what you make, what it is made of and its story.','Tell Saathi your making cost, quantity and product type.','Take or choose a clear photo, then check and accept the picture.','Choose a selling price and confirm it. You can still change your mind.','Review the whole product and explicitly approve publishing the demo listing.'],photoReview:'Your photos are prepared. Check them and choose which one to keep.',priceReview:'This price is waiting for your confirmation.'},
  'hi-IN':{title:'आपका सामान, कदम दर कदम।',eyebrow:'एक समय में एक कदम',steps:['आपका सामान','लागत और संख्या','सामान की फोटो','बिक्री की कीमत','जाँचें और प्रकाशित करें'],done:'पूरा',now:'अभी',next:'आगे',ready:'तैयार',hear:'मेरी प्रगति सुनें',progress:'पाँच में से {done} कदम पूरे हैं।',intro:'पाँच छोटे कदमों में आपका सामान तैयार करेंगे।',review:'इस कदम को फिर से जाँच लेते हैं।',paused:'बात करते समय आपका ड्राफ्ट सुरक्षित है।',published:'आपकी डेमो लिस्टिंग तैयार है।',publishedHint:'पाँचों कदम पूरे हैं। यह सामान डेमो बाज़ार में मिल जाएगा।',hints:['साथी को सामान, उसकी सामग्री और कहानी बताइए।','बनाने की लागत, उपलब्ध संख्या और सामान का प्रकार बताइए।','साफ़ फोटो लें या चुनें। फिर तस्वीर जाँचकर स्वीकार करें।','बिक्री की कीमत चुनकर पक्की करें। इसे अभी बदल भी सकते हैं।','पूरी जानकारी जाँचें और डेमो लिस्टिंग प्रकाशित करने की साफ़ अनुमति दें।'],photoReview:'फोटो तैयार हैं। देखकर चुनें कि कौन सी रखनी है।',priceReview:'इस कीमत को पक्का करना बाकी है।'},
  'as-IN':{title:'আপোনাৰ সামগ্ৰী, খোজে খোজে।',eyebrow:'এবাৰত এটা খোজ',steps:['আপোনাৰ সামগ্ৰী','খৰচ আৰু সংখ্যা','সামগ্ৰীৰ ফটো','বিক্ৰীৰ দাম','চাই প্ৰকাশ কৰক'],done:'সম্পূৰ্ণ',now:'এতিয়া',next:'পৰৱৰ্তী',ready:'সাজু',hear:'মোৰ অগ্ৰগতি শুনক',progress:'পাঁচটাৰ ভিতৰত {done}টা খোজ সম্পূৰ্ণ।',intro:'পাঁচটা সৰু খোজত আপোনাৰ সামগ্ৰী সাজু কৰোঁ আহক।',review:'এই খোজটো আকৌ চাই লওঁ আহক।',paused:'কথা পাতোঁতে আপোনাৰ খচৰা সুৰক্ষিত আছে।',published:'আপোনাৰ নমুনা তালিকা সাজু।',publishedHint:'পাঁচোটা খোজ সম্পূৰ্ণ। এই সামগ্ৰী নমুনা বজাৰত পাব।',hints:['সাথীক আপোনাৰ সামগ্ৰী, উপকৰণ আৰু কাহিনী কওক।','তৈয়াৰ কৰাৰ খৰচ, সংখ্যা আৰু সামগ্ৰীৰ প্ৰকাৰ কওক।','স্পষ্ট ফটো তোলক বা বাছক। তাৰ পাছত চাই গ্ৰহণ কৰক।','বিক্ৰীৰ দাম বাছি নিশ্চিত কৰক। এতিয়াও সলনি কৰিব পাৰে।','সকলো তথ্য চাই নমুনা তালিকা প্ৰকাশৰ স্পষ্ট অনুমতি দিয়ক।'],photoReview:'ফটো সাজু। চাই কোনখন ৰাখিব বাছক।',priceReview:'এই দাম নিশ্চিত কৰা বাকী আছে।'},
  'te-IN':{title:'మీ వస్తువు, ఒక్కో అడుగుగా.',eyebrow:'ఒక్కో అడుగు ముందుకు',steps:['మీ వస్తువు','ఖర్చు, సంఖ్య','వస్తువు ఫోటో','అమ్మకపు ధర','చూసి ప్రచురించండి'],done:'పూర్తి',now:'ఇప్పుడు',next:'తరువాత',ready:'సిద్ధం',hear:'నా పురోగతి వినండి',progress:'ఐదు అడుగుల్లో {done} పూర్తయ్యాయి.',intro:'ఐదు చిన్న అడుగుల్లో మీ వస్తువును సిద్ధం చేద్దాం.',review:'ఈ అడుగును మళ్లీ పరిశీలిద్దాం.',paused:'మనం మాట్లాడుతుండగా మీ డ్రాఫ్ట్ భద్రంగా ఉంది.',published:'మీ నమూనా లిస్టింగ్ సిద్ధమైంది.',publishedHint:'ఐదు అడుగులూ పూర్తయ్యాయి. ఈ వస్తువు నమూనా మార్కెట్లో కనిపిస్తుంది.',hints:['మీ వస్తువు, ముడి పదార్థాలు, దాని కథ సాథీకి చెప్పండి.','తయారీ ఖర్చు, అందుబాటులో ఉన్న సంఖ్య, వస్తువు రకం చెప్పండి.','స్పష్టమైన ఫోటో తీయండి లేదా ఎంచుకోండి. చూసి అంగీకరించండి.','అమ్మకపు ధర ఎంచుకుని నిర్ధారించండి. ఇంకా మార్చుకోవచ్చు.','అన్ని వివరాలు చూసి నమూనా లిస్టింగ్ ప్రచురించడానికి స్పష్టంగా అంగీకరించండి.'],photoReview:'ఫోటోలు సిద్ధంగా ఉన్నాయి. చూసి ఏది ఉంచాలో ఎంచుకోండి.',priceReview:'ఈ ధరను నిర్ధారించాల్సి ఉంది.'}
 };
 const editHints={'en-IN':'Tell Saathi which detail you want to change. The updated product will need a fresh review.','hi-IN':'साथी को बताइए कौन सी जानकारी बदलनी है। बदले हुए सामान को फिर से जाँचना होगा।','as-IN':'সাথীক কোনটো তথ্য সলনি কৰিব বিচাৰে কওক। সলনি কৰা সামগ্ৰী আকৌ চাব লাগিব।','te-IN':'ఏ వివరాన్ని మార్చాలో సాథీకి చెప్పండి. మార్చిన వస్తువును మళ్లీ పరిశీలించాలి.'};
 const words=locale=>packs[locale]||packs['en-IN'];
 const isProductContext=s=>s.conversation_mode!=='questions'&&(!s.active_task||s.active_task==='product');
 const positive=value=>typeof value==='number'&&Number.isFinite(value)&&value>0;
 const text=value=>typeof value==='string'&&value.trim().length>0;
 const photo=value=>typeof value==='string'&&/^[a-f0-9]{32}\.(jpg|png)$/.test(value);
 function derive(s={},publishedId,{starting=false}={}){
  const published=typeof publishedId==='string'&&/^[a-f0-9]{32}$/.test(publishedId);
  const stage=s.stage||'chat',p=s.product||{};
  const active=published||(starting&&stage==='chat')||/^(collect:(name|material|story|cost|quantity|category)|photo|price|price_confirm|final_confirm|edit)$/.test(stage);
  if(!active)return{active:false,completed:0,current:null,done:[false,false,false,false,false],published:false,paused:false};
  const details=text(p.name)&&text(p.material)&&typeof p.story==='string';
  const making=positive(p.cost)&&positive(p.quantity)&&Number.isInteger(p.quantity)&&text(p.category);
  const acceptedPhoto=photo(p.photo);
  // Selecting a price is not confirmation; photo previews are not accepted photos.
  const priceConfirmed=positive(p.price)&&acceptedPhoto&&stage==='final_confirm';
  const done=published?[true,true,true,true,true]:[details,making,acceptedPhoto,priceConfirmed,false];
  let current=published?null:stage==='photo'?2:stage==='price'||stage==='price_confirm'?3:stage==='final_confirm'?4:stage==='edit'?4:['collect:cost','collect:quantity','collect:category'].includes(stage)?1:0;
  if(current!==null){
   // A correction may remove earlier facts. Never show them as already finished.
   const missing=done.slice(0,current).indexOf(false);if(missing!==-1)current=missing;
   done[current]=false;
  }
  return{active,completed:done.filter(Boolean).length,current,done,published,paused:!published&&s.conversation_mode==='questions',editing:stage==='edit'};
 }
 function hintKey(s,view){
  if(view.published)return 'published';
  if(view.paused)return 'paused';
  if(view.editing)return 'edit';
  if(s.stage==='photo'&&s.photo_preview)return 'photo-review';
  if(s.stage==='price_confirm'&&view.current===3)return 'price-review';
  return 'step-'+view.current;
 }
 const clipNumbers={
  'en-IN':['Zero','One','Two','Three','Four','Five'],
  'hi-IN':['शून्य','एक','दो','तीन','चार','पाँच'],
  'as-IN':['শূন্য','এটা','দুটা','তিনিটা','চাৰিটা','পাঁচটা'],
  'te-IN':['సున్నా','ఒకటి','రెండు','మూడు','నాలుగు','ఐదు']
 };
 function clips(locale){
  const w=words(locale),numbers=clipNumbers[locale]||clipNumbers['en-IN'];
  return Object.fromEntries([
   ...numbers.map((number,i)=>['progress-'+i,locale==='as-IN'?w.progress.replace('{done}টা',number):w.progress.replace('{done}',number)]),
   ...w.hints.map((text,i)=>['step-'+i,text]),
   ['published',w.publishedHint],['paused',w.paused],['edit',editHints[locale]||editHints['en-IN']],
   ['photo-review',w.photoReview],['price-review',w.priceReview]
  ]);
 }
 function change(before,after,locale){
  const a=derive(before),b=derive(after),w=words(locale);
  if(!b.active||!isProductContext(after)||b.editing)return '';
  if(!a.active)return w.intro;
  if(b.completed>a.completed)return w.progress.replace('{done}',b.completed);
  if(b.completed<a.completed)return w.review;
  return '';
 }
 const drawings=[
  '<path d="M25 14h30v8l-5 7c11 7 16 14 14 24-2 12-13 18-24 18S18 65 16 53c-2-10 3-17 14-24l-5-7Z" fill="#c77a56"/><path d="M28 38c8 4 16 4 24 0M24 49c11 5 21 5 32 0M29 59c7 3 15 3 22 0" stroke="#efc997"/><path d="M24 14h32" stroke="#85523e" stroke-width="5" stroke-linecap="round"/>',
  '<rect x="12" y="15" width="52" height="36" rx="5" fill="#e6c57a" transform="rotate(-8 38 33)"/><circle cx="38" cy="33" r="11" fill="#fff0c4"/><path d="M33 28h10m-10 5h10m-10-5c10 0 10 9 0 9l9 8" fill="none" stroke="#91703c" stroke-width="2.5"/><ellipse cx="54" cy="60" rx="15" ry="5" fill="#be9145"/><path d="M39 50v10c0 7 30 7 30 0V50" fill="#dbb568"/><ellipse cx="54" cy="50" rx="15" ry="5" fill="#f5d78c"/>',
  '<rect x="17" y="18" width="46" height="52" rx="8" fill="#879eac"/><rect x="23" y="28" width="34" height="31" rx="3" fill="#f8f3e4"/><path d="M35 34h10v5l-2 3c8 9 3 14-3 14s-11-5-3-14l-2-3Z" fill="#c77a56"/><path d="M33 23h14M36 64h8" stroke="#e9eeee" stroke-width="3" stroke-linecap="round"/><path d="m11 20-5-5m60 4 7-5M9 32H3" stroke="#c8ab6e" stroke-width="2"/>',
  '<path d="m13 34 27-19h23l6 22-27 29Z" fill="#94a77d" transform="rotate(5 40 40)"/><circle cx="55" cy="25" r="4" fill="#f8f5e8"/><path d="M51 11c-5 4-4 12 4 14" fill="none" stroke="#8d7354" stroke-width="2"/><path d="M30 35h15m-15 6h15m-15-6c13 0 13 12 0 12l14 10" fill="none" stroke="#f9f6e7" stroke-width="3" stroke-linecap="round"/>',
  '<rect x="20" y="12" width="42" height="57" rx="5" fill="#f7f1df" stroke="#b5bea4" stroke-width="2"/><path d="M29 23h23M29 31h17M29 39h10" stroke="#a1ae8f" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="56" r="16" fill="#799374"/><path d="m43 56 6 6 11-13" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
 ];
 const $=id=>document.getElementById(id);let signature='',lastDescription=[],mounted=false;
 function mount(){
  if(mounted)return;const list=$('journeySteps');if(!list)return;
  drawings.forEach((drawing,i)=>{
   const li=document.createElement('li');li.id='journeyStep'+i;li.className='journey-step';
   const art=document.createElement('span');art.className='journey-art';art.setAttribute('aria-hidden','true');
   art.innerHTML='<svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">'+drawing+'</svg>';
   const check=document.createElement('span');check.className='journey-check';check.textContent='✓';art.append(check);
   const label=document.createElement('strong');label.id='journeyLabel'+i;
   const status=document.createElement('span');status.id='journeyState'+i;status.className='journey-state';
   li.append(art,label,status);list.append(li);
  });
  $('journeyHear').onclick=()=>{
   const details=$('journeyDisclosure');
   if(details)details.open=true;
   window.saatiJourneyGuide?.();
  };
  mounted=true;
 }
 function render(s,options={}){
  const host=$('productJourney'),slot=$('journeySlot');if(!host||!slot)return;
  const view=derive(s,options.publishedId,options),visible=!!options.visible&&view.active&&(view.published||isProductContext(s));
  host.hidden=!visible;slot.hidden=!visible||view.published;
  const parent=view.published?$('listingPage'):slot;
  if(parent&&host.parentElement!==parent)parent.prepend(host);
  if(!visible){lastDescription=[];signature='';return;}
  mount();const locale=packs[options.locale]?options.locale:'en-IN',w=words(locale),summary=w.progress.replace('{done}',view.completed),clip=hintKey(s,view),instruction=clips(locale)[clip];
  const next=JSON.stringify([locale,view,instruction]);
  $('journeyHearLabel').textContent=w.hear;$('journeyHear').setAttribute('aria-label',w.hear);$('journeyHear').disabled=!!options.busy;
  if(next===signature)return;signature=next;
  host.dataset.paused=String(view.paused);host.dataset.complete=String(view.published);
  $('journeyEyebrow').textContent=w.eyebrow;$('journeyTitle').textContent=view.published?w.published:w.title;
  $('journeyProgress').textContent=summary;$('journeyHint').textContent=instruction;
  $('journeyNumber').textContent=view.published?'✓':String(view.current+1);
  const current=view.published?w.published:view.paused?w.paused:w.steps[view.current];
  $('journeyCurrent').textContent=current;
  if($('journeySummaryStep'))$('journeySummaryStep').textContent=current;
  if($('journeySummaryProgress'))$('journeySummaryProgress').textContent=summary;
  const target=view.published?'journeyStep4':'journeyStep'+view.current;
  lastDescription=[[summary,'journeyProgress','progress-'+view.completed],[instruction,target,clip]];
  for(let i=0;i<5;i++){
   const node=$('journeyStep'+i),active=i===view.current,status=view.done[i]?'done':active?'current':'upcoming';
   node.className='journey-step is-'+status;
   node.dataset.status=status;
   if(active)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
   $('journeyLabel'+i).textContent=w.steps[i];$('journeyState'+i).textContent=view.done[i]?w.done:active?w.now:w.next;
   node.setAttribute('aria-label',w.steps[i]+': '+$('journeyState'+i).textContent);
  }
 }
 window.saatiJourney={derive,change,render,words,clips,isProductContext,description:()=>lastDescription.map(x=>[...x])};
})();

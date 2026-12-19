'use strict';
(() => {
 const copy={
  'en-IN': {
   product:['What are you packing?','Pottery & ceramics','Textiles & clothing','Baskets & bamboo','Wooden crafts','My current product','Something else'],
   answers:['Clay pot or pottery','Handloom textile','Bamboo basket','Wooden craft'],
   size:['How big is your product?','Small','Medium','Large'],
   fragile:['Can it break easily?','Yes, fragile','No, sturdy'],
   budget:['Packaging budget per item','Low budget','₹30','₹50','₹100'],
   result:['Packaging ideas for','Your budget','Choose an option that protects your craft.','Read the full advice','Start again'],
   options:[['Protective box','Sturdy carton with paper cushioning'],['Reuse a carton','Clean box and crumpled paper'],['Gift-ready box','Protective insert, twine and tag'],['Paper mailer','Tissue and moisture-resistant lining'],['Reusable pouch','Fabric bag inside protective outer packing'],['Kraft gift mailer','Folded textile, paper and a thank-you tag'],['Basket box','Cushion the rim and support the base'],['Strong shipping box','Reinforced cardboard and corner protection'],['Nearby packaging shops','Find boxes, paper, tape and cushioning']],
   supplier:'Find nearby suppliers', next:'Search local shops', other:'Type or say your product below.'
  },
  'hi-IN': {
   product:['आप क्या पैक करना चाहते हैं?','मिट्टी के बर्तन','कपड़े और साड़ी','टोकरी और बाँस','लकड़ी का सामान','मेरा मौजूदा सामान','कुछ और'],
   answers:['मिट्टी के बर्तन','कपड़े और साड़ी','बाँस की टोकरी','लकड़ी का सामान'],
   size:['सामान कितना बड़ा है?','छोटा','मध्यम','बड़ा'],fragile:['क्या आसानी से टूट सकता है?','हाँ, नाज़ुक','नहीं, मज़बूत'],
   budget:['हर सामान की पैकिंग का बजट','कम बजट','₹30','₹50','₹100'],
   result:['पैकिंग के सुझाव','आपका बजट','सामान की सुरक्षा के हिसाब से चुनें।','पूरा सुझाव पढ़ें','फिर शुरू करें'],
   options:[['सुरक्षित डिब्बा','मज़बूत गत्ता और कागज़ की गद्दी'],['पुराना डिब्बा','साफ़ डिब्बा और कटा कागज़'],['उपहार का डिब्बा','सुरक्षा, धागा और नाम का टैग'],['कागज़ का लिफाफा','टिशू और नमी से सुरक्षा'],['कपड़े की थैली','बाहर से सुरक्षित पैकिंग'],['उपहार का लिफाफा','कपड़ा, कागज़ और धन्यवाद कार्ड'],['टोकरी का डिब्बा','किनारों और नीचे की सुरक्षा'],['मज़बूत डिब्बा','मोटा गत्ता और कोनों की सुरक्षा'],['पास की दुकानें','डिब्बे, कागज़, टेप और गद्दी']],
   supplier:'पास की दुकानें खोजें',next:'दुकानें देखें',other:'नीचे अपना सामान लिखें या बोलें।'
  },
  'as-IN': {
   product:['আপুনি কি পেক কৰিব বিচাৰে?','মাটিৰ পাত্ৰ','কাপোৰ','বাঁহৰ পাচি','কাঠৰ সামগ্ৰী','মোৰ সামগ্ৰী','অন্য সামগ্ৰী'],
   answers:['মাটিৰ পাত্ৰ','কাপোৰ','বাঁহৰ পাচি','কাঠৰ সামগ্ৰী'],
   size:['সামগ্ৰীৰ আকাৰ কিমান?','সৰু','মজলীয়া','ডাঙৰ'],fragile:['সহজে ভাঙিব পাৰে নেকি?','হয়, ভংগুৰ','নহয়, মজবুত'],
   budget:['প্ৰতিটো সামগ্ৰীৰ পেকিং বাজেট','কম বাজেট','₹30','₹50','₹100'],
   result:['পেকিংৰ উপায়','আপোনাৰ বাজেট','সামগ্ৰীৰ সুৰক্ষা অনুযায়ী বাছক।','সম্পূৰ্ণ পৰামৰ্শ পঢ়ক','আকৌ আৰম্ভ কৰক'],
   options:[['সুৰক্ষিত বাকচ','মজবুত কাৰ্টন আৰু কাগজ'],['পুৰণি বাকচ','পৰিষ্কাৰ বাকচ আৰু কটা কাগজ'],['উপহাৰৰ বাকচ','সুৰক্ষা আৰু নামৰ লেবেল'],['কাগজৰ পেকেট','কাগজ আৰু সেমেকাৰ পৰা সুৰক্ষা'],['কাপোৰৰ মোনা','বাহিৰত সুৰক্ষিত পেকিং'],['উপহাৰৰ পেকেট','কাপোৰ, কাগজ আৰু ধন্যবাদ কাৰ্ড'],['পাচিৰ বাকচ','কাষ আৰু তলৰ সুৰক্ষা'],['মজবুত বাকচ','ডাঠ কাৰ্টন আৰু চুকৰ সুৰক্ষা'],['ওচৰৰ দোকান','বাকচ, কাগজ আৰু টেপ']],
   supplier:'ওচৰৰ দোকান বিচাৰক',next:'দোকান চাওক',other:'তলত সামগ্ৰীৰ নাম লিখক বা কওক।'
  },
  'te-IN': {
   product:['ఏ వస్తువును ప్యాక్ చేయాలి?','మట్టి పాత్రలు','బట్టలు, చీరలు','వెదురు బుట్టలు','చెక్క వస్తువులు','నా వస్తువు','ఇతర వస్తువు'],
   answers:['మట్టి పాత్రలు','చీర బట్ట','వెదురు బుట్ట','చెక్క వస్తువు'],
   size:['వస్తువు పరిమాణం ఎంత?','చిన్నది','మధ్యస్థం','పెద్దది'],fragile:['సులభంగా విరిగిపోతుందా?','అవును','కాదు'],
   budget:['ఒక్క వస్తువు ప్యాకింగ్ బడ్జెట్','తక్కువ బడ్జెట్','₹30','₹50','₹100'],
   result:['ప్యాకింగ్ సూచనలు','మీ బడ్జెట్','వస్తువుకు రక్షణ ఇచ్చే పద్ధతి ఎంచుకోండి.','పూర్తి సూచనలు చదవండి','మళ్లీ మొదలుపెట్టండి'],
   options:[['రక్షణ పెట్టె','బలమైన అట్ట పెట్టె, కాగితం కుషన్'],['పాత పెట్టె','శుభ్రమైన పెట్టె, కాగితం'],['బహుమతి పెట్టె','రక్షణ, దారం, పేరు ట్యాగ్'],['కాగితపు కవరు','తేమ నుండి రక్షణ'],['బట్ట సంచి','బయట రక్షణ ప్యాకింగ్'],['బహుమతి కవరు','బట్ట, కాగితం, కృతజ్ఞత కార్డు'],['బుట్ట పెట్టె','అంచులు, అడుగు భాగం రక్షణ'],['బలమైన పెట్టె','మందమైన అట్ట, మూలల రక్షణ'],['దగ్గరి దుకాణాలు','పెట్టెలు, కాగితం, టేపు']],
   supplier:'దగ్గరి దుకాణాలు వెతకండి',next:'దుకాణాలు చూడండి',other:'కింద వస్తువు పేరు టైప్ చేయండి లేదా చెప్పండి.'
  }
 };
 const detailedTips={
  'en-IN':[
   'Wrap each fragile item separately in honeycomb paper or cushioning. Put padding underneath and on every side. Fill gaps before closing the carton.',
   'Reuse a clean, dry, strong box for a low-cost option. Add plenty of crumpled paper inside, then seal every seam with tape.',
   'A gift box makes the product feel special. Use a fitted insert to hold it in place and put the gift box inside a strong shipping carton.',
   'Fold the textile neatly, cover it with tissue paper and place it in a moisture-resistant lined mailer. Seal the opening.',
   'A cloth drawstring pouch looks handmade and can be reused. Put the pouch inside a protective outer mailer or box for shipping.',
   'Line a flat kraft gift box with clean tissue. Fold the item, tie it with natural twine and add your thank-you card.',
   'Protect the rim and handles with paper. Put the basket in a carton with padding below and around it. Do not crush the weave.',
   'For a large or heavy item, use a strong double-wall carton with corner protectors. Support the base and tape the seams firmly.',
   'Tap the supplier card to open a nearby shop search. Ask for the right box dimensions and the cost of a small quantity before buying.'
  ],
  'hi-IN':[
   'हर नाज़ुक सामान को अलग से कुशन वाले कागज़ में लपेटें। नीचे और चारों तरफ गद्दी लगाएँ। डिब्बे की खाली जगह भरकर बंद करें।',
   'कम खर्च के लिए साफ़ और मज़बूत पुराना डिब्बा लें। अंदर मुड़ा हुआ कागज़ भरें और सभी जोड़ टेप से बंद करें।',
   'उपहार के डिब्बे में सामान को पकड़ने वाली गद्दी रखें। भेजने के लिए उसके बाहर मज़बूत गत्ते का डिब्बा भी लगाएँ।',
   'कपड़े को ठीक से मोड़ें और टिशू पेपर में लपेटें। नमी से बचाने वाले लिफाफे में रखकर बंद करें।',
   'कपड़े की थैली सुंदर दिखती है और दोबारा इस्तेमाल हो सकती है। भेजने के लिए बाहर सुरक्षात्मक लिफाफा या डिब्बा लगाएँ।',
   'चपटे क्राफ्ट डिब्बे में साफ़ कागज़ बिछाएँ। कपड़ा मोड़ें, धागा बाँधें और धन्यवाद कार्ड रखें।',
   'टोकरी के किनारों और हैंडल को कागज़ से बचाएँ। नीचे और चारों ओर गद्दी लगाकर डिब्बे में रखें। बुनाई दबने न दें।',
   'बड़े या भारी सामान के लिए दोहरी परत वाला मज़बूत गत्ता लें। कोनों और नीचे सहारा दें, सभी जोड़ टेप से बंद करें।',
   'पास की दुकान के कार्ड पर दबाएँ। खरीदने से पहले सही नाप और थोड़ी मात्रा का भाव पूछें।'
  ],
  'as-IN':[
   'ভংগুৰ সামগ্ৰী বেলেগকৈ কাগজ বা কুশ্বনেৰে মেৰিয়াওক। তলত আৰু চাৰিওফালে গাদী দি খালী ঠাই পূৰাওক।',
   'কম খৰচত পৰিষ্কাৰ শুকান মজবুত পুৰণি বাকচ লওক। ভিতৰত কাগজ ভৰাই টেপেৰে বন্ধ কৰক।',
   'উপহাৰৰ বাকচত সামগ্ৰীটো নলৰিবলৈ গাদী দিয়ক। পঠোৱাৰ বাবে বাহিৰত মজবুত কাৰ্টন লওক।',
   'কাপোৰ ভাঁজ কৰি পৰিষ্কাৰ কাগজেৰে মেৰিয়াওক। সেমেকাৰ পৰা সুৰক্ষিত পেকেটত ৰাখি বন্ধ কৰক।',
   'কাপোৰৰ মোনা পুনৰ ব্যৱহাৰ কৰিব পাৰি। পঠোৱাৰ বাবে বাহিৰত সুৰক্ষিত পেকেট বা বাকচ দিয়ক।',
   'চেপেটা কাগজৰ বাকচত পৰিষ্কাৰ কাগজ দিয়ক। কাপোৰ ভাঁজ কৰি সূতা বান্ধি ধন্যবাদ কাৰ্ড ৰাখক।',
   'পাচিৰ কাষ আৰু হাতল কাগজেৰে সুৰক্ষিত কৰক। তলত আৰু চাৰিওফালে গাদী দি বাকচত ৰাখক।',
   'ডাঙৰ বা গধুৰ সামগ্ৰীৰ বাবে মজবুত ডাঠ কাৰ্টন লওক। চুক আৰু তলত সুৰক্ষা দি টেপ লগাওক।',
   'ওচৰৰ দোকানৰ কাৰ্ড টিপক। কিনাৰ আগতে বাকচৰ জোখ আৰু কম পৰিমাণৰ দাম সোধক।'
  ],
  'te-IN':[
   'పగిలే వస్తువులను విడిగా కుషన్ కాగితంతో చుట్టండి. అడుగున, అన్ని వైపులా గద్దీ పెట్టి ఖాళీలు నింపి పెట్టె మూసివేయండి.',
   'తక్కువ ఖర్చుకు శుభ్రమైన పొడి బలమైన పాత పెట్టె వాడండి. లోపల కాగితం నింపి అన్ని అంచులకు టేపు పెట్టండి.',
   'బహుమతి పెట్టెలో వస్తువు కదలకుండా గద్దీ పెట్టండి. పంపేటప్పుడు బయట బలమైన అట్ట పెట్టె వాడండి.',
   'బట్టను మడిచి శుభ్రమైన టిష్యూ కాగితంతో చుట్టండి. తేమ నుండి రక్షించే కవరులో పెట్టి మూసివేయండి.',
   'బట్ట సంచి మళ్లీ ఉపయోగించవచ్చు. పంపేటప్పుడు దాని చుట్టూ రక్షణ కవరు లేదా పెట్టె పెట్టండి.',
   'చిన్న క్రాఫ్ట్ పెట్టెలో శుభ్రమైన కాగితం వేయండి. బట్ట మడిచి సహజమైన దారం కట్టి కృతజ్ఞత కార్డు పెట్టండి.',
   'బుట్ట అంచును, హ్యాండిల్ ని కాగితంతో రక్షించండి. అడుగున, చుట్టూ గద్దీ పెట్టి పెట్టెలో ఉంచండి.',
   'పెద్ద లేదా బరువైన వస్తువుకు మందమైన బలమైన అట్ట వాడండి. మూలలు, అడుగున రక్షణ పెట్టి టేపు వేయండి.',
   'దగ్గరి దుకాణం కార్డు నొక్కండి. కొనేముందు సరైన పెట్టె పరిమాణం, తక్కువ సంఖ్యలో కొంటే ధర ఎంత అని అడగండి.'
  ]
 };
 const tips=locale=>detailedTips[locale]||detailedTips['en-IN'];
 function choices(result){
  const low=result.budget<=30;
  let ids=result.category==='fragile'?(low?[0,1]:[0,2]):result.category==='textile'?(low?[3,5]:[3,4,5]):result.category==='basket'?(low?[6,1]:[6,7]):(low?[1,7]:[7,2]);
  if(result.size==='large')ids=[7,...ids.filter(id=>id!==7&&id!==2&&id!==5)];
  return ids.slice(0,3);
 }
 const branding={
  'en-IN':['Make it yours','Add your name to a paper tag, use paper tape and a simple handwritten thank-you card.'],
  'hi-IN':['अपनी पहचान दें','कागज़ के टैग पर अपना नाम, पेपर टेप और हाथ से लिखा धन्यवाद कार्ड लगाएँ।'],
  'as-IN':['নিজৰ পৰিচয় দিয়ক','কাগজৰ লেবেলত নিজৰ নাম, কাগজৰ টেপ আৰু হাতে লিখা ধন্যবাদ কাৰ্ড দিয়ক।'],
  'te-IN':['మీ గుర్తింపు జోడించండి','కాగితపు ట్యాగ్ పై మీ పేరు, పేపర్ టేపు, చేతితో రాసిన కృతజ్ఞత కార్డు పెట్టండి.']
 };
 const products=['sample-vase.jpg','sample-stole.jpg','sample-basket.jpg','sample-box.jpg'];
 const make=(tag,cls,content)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(content)node.textContent=content;return node};
 function picture(asset){
  if(typeof asset==='number'){
   const img=make('span','packing-picture packing-tile');
   const positions=[2.2,50,97.8];
   img.style.backgroundPosition=positions[asset%3]+'% '+positions[Math.floor(asset/3)]+'%';
   img.setAttribute('aria-hidden','true');
   return img;
  }
  const img=make('img','packing-picture');img.src='/assets/'+asset;img.alt='';return img;
 }
 function answerCard(grid,label,answer,asset){
  const button=make('button','packing-card packing-choice');
  button.type='button';
  if(asset!==undefined)button.append(picture(asset));
  button.append(make('strong','',label));
  button.onclick=()=>send(answer);
  grid.append(button);
 }
 function resultCard(grid,words,id,locale,prefix='packingIdea-'){
  const card=make('article','packing-card packing-result');
  card.id=prefix+id;
  card.append(picture(id),make('strong','',words.options[id][0]),make('small','',tips(locale)[id]));
  grid.append(card);
 }
 function render(state){
  if(state.active_task!=='packaging'||(!state.packaging_request&&!state.packaging_result))return false;
  const words=copy[selected()]||copy['en-IN'];
  const host=make('section','packing-guide');
  const grid=make('div','packing-grid');grid.id='packingOptions';
  const latest=(state.history||[]).filter(row=>row.role==='assistant').at(-1);
  const field=state.packaging_request?.awaiting;
  if(field){
   const labels=words[field];
   host.append(make('h2','',labels[0]));
   if(field==='product'){
    products.forEach((asset,i)=>answerCard(grid,labels[i+1],words.answers[i],asset));
    if(state.product?.name)answerCard(grid,labels[5]+' · '+state.product.name,'my current product');
    const custom=make('button','packing-custom',labels[6]);
    custom.type='button';custom.onclick=()=>{
     const input=document.getElementById('message');
     input.placeholder=words.other;input.focus();
    };
    host.append(grid,custom);
   }else{
    const assets=field==='size'?[1,0,7]:field==='fragile'?['sample-vase.jpg','sample-basket.jpg']:[];
    labels.slice(1).forEach((label,i)=>answerCard(grid,label,field==='budget'?(i?label:words.budget[1]):label,assets[i]));
    host.append(grid);
   }
  }else{
   const result=state.packaging_result;
   if(result.product){
    host.append(make('h2','',words.result[0]+' '+result.product));
    const budget=result.budget?('₹'+Number(result.budget).toLocaleString('en-IN')):words.budget[1];
    host.append(make('p','packing-budget',words.result[1]+' · '+budget));
    choices(result).forEach(id=>resultCard(grid,words,id,selected()));
    host.append(grid);
    const brand=make('aside','packing-brand');brand.id='packingBrand';
    const brandWords=branding[selected()]||branding['en-IN'];
    const brandLabel=make('span','');
    brandLabel.append(make('strong','',brandWords[0]),make('small','',brandWords[1]));
    brand.append(picture('packing-brand.jpg'),brandLabel);
    host.append(brand);
   }
   if(result.supplier_url){
    const link=make('a','packing-supplier');link.id='packingSupplier';
    link.href=result.supplier_url;link.target='_blank';link.rel='noopener noreferrer';
    const label=make('span','');label.append(make('strong','',words.options[8][0]),make('small','',words.options[8][1]),make('b','',words.next+' ↗'));
    link.append(picture(8),label);host.append(link);
   }
   if(latest){
    const details=make('details','packing-advice');
    details.append(make('summary','',words.result[3]),make('p','',latest.text.replace(/https:\/\/[^\s]+/g,'').trim()));
    host.append(details);
   }
   const restart=make('button','packing-custom',words.result[4]);
   restart.type='button';restart.onclick=()=>send('packaging help');host.append(restart);
  }
  const hear=make('button','packing-custom',({'hi-IN':'सुझाव सुनें','as-IN':'পৰামৰ্শ শুনক','te-IN':'సూచనలు వినండి'})[selected()]||'Hear advice');
  hear.type='button';hear.onclick=()=>window.saatiGuidanceActive?.()?window.saatiStopGuidance():explain(state);
  host.append(hear);
  document.getElementById('messages').append(host);
  return true;
 }
 async function explain(response,continueVoice=false){
  if(document.getElementById('conversation').hidden)return;
  const latest=response.reply||(response.history||[]).filter(row=>row.role==='assistant').at(-1)?.text;
  if(!latest)return;
  const paragraphs=latest.replace(/https:\/\/[^\s]+/g,'').trim().split(/\n\s*\n/);
  const targets=response.packaging_request?['packingOptions']:response.packaging_result?.product?['packingOptions','packingOptions','packingBrand','packingSupplier']:['packingSupplier'];
  let segments=paragraphs.filter(Boolean).map((text,i)=>[text,targets[i]||targets.at(-1)]);
  if(response.packaging_result?.product){
   const locale=response.speech_language||selected(),words=copy[locale]||copy['en-IN'];
   segments=choices(response.packaging_result).map(id=>[words.options[id][0]+'. '+tips(locale)[id],'packingIdea-'+id]);
   if(paragraphs[1])segments.push([paragraphs[1],'packingOptions']);
   segments.push([(branding[locale]||branding['en-IN'])[1],'packingBrand'],[tips(locale)[8],'packingSupplier']);
  }
  pauseVoice();
  const finished=await window.saatiPackingGuide?.(segments,response.speech_language||selected());
  if(finished&&continueVoice&&mode==='voice'&&!document.getElementById('conversation').hidden&&state.revision===response.revision)resume();
  return finished;
 }
 function orderAdvice(order,host,locale){
  const words=copy[locale]||copy['en-IN'];
  const ids=order.packaging_type==='fragile'?[0,7]:order.packaging_type==='textile'?[3,5]:order.packaging_type==='basket'?[6,7]:[7,1];
  const grid=make('div','packing-grid');grid.id='orderPackingOptions';
  ids.forEach(id=>resultCard(grid,words,id,locale,'orderPackingIdea-'));host.append(grid);
  const brand=branding[locale]||branding['en-IN'];
  const brandingCard=make('aside','packing-brand');brandingCard.id='orderPackingBrand';
  const label=make('span','');label.append(make('strong','',brand[0]),make('small','',brand[1]));
  brandingCard.append(picture('packing-brand.jpg'),label);host.append(brandingCard);
  const supplier=make('a','packing-supplier');supplier.id='orderPackingSupplier';
  const materials=order.packaging_type==='textile'?'paper mailers tissue paper':order.packaging_type==='fragile'?'corrugated boxes protective cushioning':'corrugated boxes kraft paper';
  supplier.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(materials+' suppliers near me');
  supplier.target='_blank';supplier.rel='noopener noreferrer';
  const supplierLabel=make('span','');
  supplierLabel.append(make('strong','',words.options[8][0]),make('small','',words.options[8][1]),make('b','',words.next+' ↗'));
  supplier.append(picture(8),supplierLabel);host.append(supplier);
  return [...ids.map(id=>[words.options[id][0]+'. '+tips(locale)[id],'orderPackingIdea-'+id]),[brand[1],'orderPackingBrand'],[tips(locale)[8],'orderPackingSupplier']];
 }
 window.saatiPacking={render,explain,orderAdvice};
})();

'use strict';
(()=>{
 const $=id=>document.getElementById(id),notice='voice-signin-prototype-v1';
 const packs={
 'en-IN':{notice:'Voice sign-in for this prototype. First enroll your voice from your PIN account → My voice profile. A correct code alone cannot sign you in. Imitation, replay or synthetic speech may pass the prototype comparison.',consent:'I agree to process this recording for prototype voice sign-in. It will be compared with my enrolled voice and then discarded.',account:'Account number',start:'Get a spoken code',hear:'Hear code',record:'Record code',stop:'Stop and check',instructions:'Say the four digits slowly and clearly over 3–10 seconds. Pause when finished. Never say your PIN.',attempts:'Attempts remaining: ',working:'Checking your voice and code…',listening:'Listening. Say each digit, then pause or press Stop and check.',failed:'Voice sign-in was not verified. Try a fresh recording or choose PIN.',unavailable:'Voice processing is unavailable. Try again later or choose PIN.',permission:'Allow microphone access to use voice sign-in, or choose PIN.',account_error:'Enter your eight-digit account number.',consent_error:'Please agree to prototype voice processing first.',ready:'Listen to the code, then record your voice.',locked:'Voice sign-in is paused. Wait fifteen minutes or choose PIN.',cancelled:'Recording stopped. Start again when ready.'},
 'hi-IN':{notice:'केवल आवाज़ से प्रवेश प्रयोगात्मक है। पहले पिन वाले खाते → मेरी आवाज़ की प्रोफ़ाइल में आवाज़ दर्ज करें। सिर्फ सही कोड बोलना काफ़ी नहीं है। नकल, पुरानी रिकॉर्डिंग या नकली आवाज़ स्वीकार हो सकती है।',consent:'मैं इस रिकॉर्डिंग से प्रयोगात्मक आवाज़ प्रवेश की अनुमति देती या देता हूँ। दर्ज आवाज़ से तुलना के बाद रिकॉर्डिंग हटा दी जाएगी।',account:'खाता संख्या',start:'नया बोलने वाला कोड लें',hear:'कोड सुनें',record:'कोड रिकॉर्ड करें',stop:'रोकें और जाँचें',instructions:'चार अंक धीरे और साफ़, तीन से दस सेकंड में बोलें। पूरा होने पर रुकें। अपना पिन कभी न बोलें।',attempts:'बचे प्रयास: ',working:'आवाज़ और कोड जाँच रही हूँ…',listening:'सुन रही हूँ। हर अंक बोलें, फिर रुकें या रोकें और जाँचें दबाएँ।',failed:'आवाज़ से प्रवेश की पुष्टि नहीं हुई। नई रिकॉर्डिंग करें या पिन चुनें।',unavailable:'अभी आवाज़ की जाँच उपलब्ध नहीं है। बाद में कोशिश करें या पिन चुनें।',permission:'आवाज़ प्रवेश के लिए माइक्रोफ़ोन की अनुमति दें या पिन चुनें।',account_error:'आठ अंकों की खाता संख्या भरें।',consent_error:'पहले प्रयोगात्मक आवाज़ जाँच की अनुमति दें।',ready:'कोड सुनकर अपनी आवाज़ रिकॉर्ड करें।',locked:'आवाज़ से प्रवेश रुका है। पंद्रह मिनट बाद कोशिश करें या पिन चुनें।',cancelled:'रिकॉर्डिंग रुक गई। तैयार होने पर फिर शुरू करें।'},
 'as-IN':{notice:'কেৱল মাতেৰে প্ৰৱেশ পৰীক্ষামূলক। প্ৰথমে পিন একাউণ্টৰ মোৰ মাতৰ প্ৰফাইলত মাত পঞ্জীয়ন কৰক। শুদ্ধ কোড কোৱাই যথেষ্ট নহয়। নকল, পুনৰ বজোৱা বা কৃত্ৰিম মাতো গ্ৰহণ হ’ব পাৰে।',consent:'এই ৰেকৰ্ডিংৰে পৰীক্ষামূলক প্ৰৱেশৰ সন্মতি দিছোঁ। পঞ্জীয়িত মাতৰ সৈতে মিলাই ৰেকৰ্ডিং আঁতৰোৱা হ’ব।',account:'একাউণ্ট নম্বৰ',start:'ক’বলৈ নতুন কোড লওক',hear:'কোড শুনক',record:'কোড ৰেকৰ্ড কৰক',stop:'বন্ধ কৰি পৰীক্ষা কৰক',instructions:'চাৰিটা অংক লাহে স্পষ্টকৈ তিনিৰ পৰা দহ ছেকেণ্ডত কওক। শেষত ৰ’ব। পিন কেতিয়াও নক’ব।',attempts:'বাকী চেষ্টা: ',working:'মাত আৰু কোড পৰীক্ষা কৰি আছোঁ…',listening:'শুনি আছোঁ। অংকবোৰ কওক, তাৰ পাছত ৰ’ব বা বন্ধ কৰি পৰীক্ষা কৰক।',failed:'মাতেৰে প্ৰৱেশ নিশ্চিত নহ’ল। নতুন ৰেকৰ্ডিং কৰক বা পিন বাছক।',unavailable:'এতিয়া মাত পৰীক্ষা উপলব্ধ নহয়। পাছত চেষ্টা কৰক বা পিন বাছক।',permission:'মাইক্ৰ’ফোনৰ অনুমতি দিয়ক বা পিন বাছক।',account_error:'আঠ অংকৰ একাউণ্ট নম্বৰ দিয়ক।',consent_error:'প্ৰথমে পৰীক্ষামূলক মাত পৰীক্ষাৰ সন্মতি দিয়ক।',ready:'কোড শুনি নিজৰ মাত ৰেকৰ্ড কৰক।',locked:'মাতেৰে প্ৰৱেশ বন্ধ। পোন্ধৰ মিনিট পাছত চেষ্টা কৰক বা পিন বাছক।',cancelled:'ৰেকৰ্ডিং বন্ধ। সাজু হ’লে আকৌ আৰম্ভ কৰক।'},
 'te-IN':{notice:'వాయిస్ మాత్రమే ప్రవేశం ప్రయోగాత్మకం. మొదట పిన్ ఖాతా → నా వాయిస్ ప్రొఫైల్‌లో నమోదు చేయండి. సరైన కోడ్ చెప్పడం మాత్రమే సరిపోదు. అనుకరణ, పాత రికార్డింగ్ లేదా కృత్రిమ వాయిస్ అంగీకరించవచ్చు.',consent:'ప్రయోగాత్మక వాయిస్ ప్రవేశం కోసం ఈ రికార్డింగ్ ప్రాసెస్ చేయడానికి అంగీకరిస్తున్నాను. నమోదైన వాయిస్‌తో పోల్చి రికార్డింగ్ తొలగిస్తారు.',account:'ఖాతా సంఖ్య',start:'కొత్త మాట్లాడే కోడ్ పొందండి',hear:'కోడ్ వినండి',record:'కోడ్ రికార్డ్ చేయండి',stop:'ఆపి తనిఖీ చేయండి',instructions:'నాలుగు అంకెలు మూడు నుంచి పది సెకన్లలో నెమ్మదిగా స్పష్టంగా చెప్పండి. తరువాత ఆగండి. మీ పిన్ ఎప్పుడూ చెప్పవద్దు.',attempts:'మిగిలిన ప్రయత్నాలు: ',working:'వాయిస్, కోడ్ తనిఖీ చేస్తున్నాను…',listening:'వింటున్నాను. ప్రతి అంకె చెప్పి ఆగండి లేదా ఆపి తనిఖీ చేయండి నొక్కండి.',failed:'వాయిస్ ప్రవేశం నిర్ధారించలేదు. కొత్త రికార్డింగ్ చేయండి లేదా పిన్ ఎంచుకోండి.',unavailable:'ప్రస్తుతం వాయిస్ తనిఖీ అందుబాటులో లేదు. తరువాత ప్రయత్నించండి లేదా పిన్ ఎంచుకోండి.',permission:'మైక్రోఫోన్ అనుమతి ఇవ్వండి లేదా పిన్ ఎంచుకోండి.',account_error:'ఎనిమిది అంకెల ఖాతా సంఖ్య ఇవ్వండి.',consent_error:'మొదట ప్రయోగాత్మక వాయిస్ తనిఖీకి అంగీకరించండి.',ready:'కోడ్ విని మీ వాయిస్ రికార్డ్ చేయండి.',locked:'వాయిస్ ప్రవేశం ఆగింది. పదిహేను నిమిషాల తరువాత ప్రయత్నించండి లేదా పిన్ ఎంచుకోండి.',cancelled:'రికార్డింగ్ ఆగింది. సిద్ధంగా ఉన్నప్పుడు మళ్లీ మొదలుపెట్టండి。'}
 };
 const feedback={
 'en-IN':{digits:['zero','one','two','three','four','five','six','seven','eight','nine'],prefix:'Please repeat this code: ',speaking:'Listen to the code…',audio_error:'The code could not play. Tap Hear code to retry, then repeat the four digits shown.',ready:'Tap Record code and say each digit slowly, then pause.',setup:'Check your account number. Sign in with PIN → My voice profile, give permission and record three new samples to enable voice sign-in. Old research profiles cannot be used for login. No trial was used.',heard:'Digits heard: ',voice_failed:'The code was heard correctly, but the voice comparison was not verified. Record again slowly, or use PIN.',code_failed:'Those digits did not match the code. Listen again and record each digit slowly.',unclear:'I could not check clear speech. Speak slowly for 3–10 seconds and retry. No trial was used.'},
 'hi-IN':{digits:['शून्य','एक','दो','तीन','चार','पाँच','छह','सात','आठ','नौ'],prefix:'कृपया यह कोड दोहराइए: ',speaking:'कोड ध्यान से सुनिए…',audio_error:'कोड की आवाज़ नहीं चली। कोड सुनें दबाकर फिर सुनें, फिर दिखाए गए चार अंक बोलें।',ready:'कोड रिकॉर्ड करें दबाएँ, हर अंक धीरे बोलें, फिर रुकें।',setup:'खाता संख्या जाँचें। पिन से प्रवेश करके मेरी आवाज़ की प्रोफ़ाइल खोलें। अनुमति देकर तीन नए नमूने दर्ज करें। पुराने शोध वाले नमूने प्रवेश के लिए इस्तेमाल नहीं होंगे। कोई प्रयास नहीं लगा।',heard:'ये अंक सुने: ',voice_failed:'कोड सही सुनाई दिया, लेकिन आवाज़ की तुलना की पुष्टि नहीं हुई। धीरे फिर रिकॉर्ड करें या पिन चुनें।',code_failed:'सुने गए अंक कोड से नहीं मिले। कोड फिर सुनकर हर अंक धीरे रिकॉर्ड करें।',unclear:'साफ़ आवाज़ की जाँच नहीं हो पाई। तीन से दस सेकंड धीरे बोलकर फिर कोशिश करें। कोई प्रयास नहीं लगा।'},
 'as-IN':{digits:['শূন্য','এক','দুই','তিনি','চাৰি','পাঁচ','ছয়','সাত','আঠ','ন'],prefix:'এই কোডটো আকৌ কওক: ',speaking:'কোডটো শুনক…',audio_error:'কোডৰ মাত নচলিল। কোড শুনক টিপি আকৌ শুনক, তাৰ পাছত চাৰিটা অংক কওক।',ready:'কোড ৰেকৰ্ড কৰক টিপি প্ৰতিটো অংক লাহে কওক, তাৰ পাছত ৰ’ব।',setup:'একাউণ্ট নম্বৰ পৰীক্ষা কৰক। পিনৰে প্ৰৱেশ কৰি মোৰ মাতৰ প্ৰফাইল খোলক। সন্মতি দি তিনিটা নতুন নমুনা দিয়ক। পুৰণি গৱেষণাৰ প্ৰফাইলৰে প্ৰৱেশ নহ’ব। কোনো চেষ্টা খৰচ হোৱা নাই।',heard:'শুনা অংক: ',voice_failed:'কোড শুদ্ধকৈ শুনা গ’ল, কিন্তু মাতৰ তুলনা নিশ্চিত নহ’ল। লাহে আকৌ ৰেকৰ্ড কৰক বা পিন বাছক।',code_failed:'শুনা অংক কোডৰ সৈতে নিমিলিল। আকৌ শুনি প্ৰতিটো অংক লাহে ৰেকৰ্ড কৰক।',unclear:'স্পষ্ট মাত পৰীক্ষা কৰিব পৰা নগ’ল। তিনিৰ পৰা দহ ছেকেণ্ড লাহে কওক। কোনো চেষ্টা খৰচ হোৱা নাই।'},
 'te-IN':{digits:['సున్నా','ఒకటి','రెండు','మూడు','నాలుగు','ఐదు','ఆరు','ఏడు','ఎనిమిది','తొమ్మిది'],prefix:'దయచేసి ఈ కోడ్ మళ్లీ చెప్పండి: ',speaking:'కోడ్ వినండి…',audio_error:'కోడ్ వినిపించలేదు. కోడ్ వినండి నొక్కి మళ్లీ వినండి, తరువాత నాలుగు అంకెలు చెప్పండి.',ready:'కోడ్ రికార్డ్ చేయండి నొక్కి ఒక్కో అంకె నెమ్మదిగా చెప్పి ఆగండి.',setup:'ఖాతా సంఖ్య సరిచూడండి. పిన్‌తో ప్రవేశించి నా వాయిస్ ప్రొఫైల్ తెరవండి. అనుమతించి మూడు కొత్త నమూనాలు ఇవ్వండి. పాత పరిశోధన ప్రొఫైల్‌తో ప్రవేశం సాధ్యం కాదు. ప్రయత్నం ఖర్చు కాలేదు.',heard:'విన్న అంకెలు: ',voice_failed:'కోడ్ సరిగ్గా వినిపించింది, కానీ వాయిస్ పోలిక నిర్ధారించలేదు. నెమ్మదిగా మళ్లీ రికార్డ్ చేయండి లేదా పిన్ ఎంచుకోండి.',code_failed:'విన్న అంకెలు కోడ్‌తో సరిపోలలేదు. మళ్లీ విని ఒక్కో అంకె నెమ్మదిగా రికార్డ్ చేయండి.',unclear:'స్పష్టమైన మాటలను తనిఖీ చేయలేకపోయాను. మూడు నుంచి పది సెకన్లు నెమ్మదిగా మాట్లాడండి. ప్రయత్నం ఖర్చు కాలేదు.'}
 };
 for(const [language,copy] of Object.entries(feedback))Object.assign(packs[language],copy);
 const simple={
  'en-IN':{notice:'For an enrolled voice, listen to the temporary code and repeat it, or choose PIN sign-in. By choosing Repeat code, you allow your recording to be compared with your enrolled voice and discarded afterward.',start:'Listen to spoken code',record:'Repeat code',instructions:'Repeat the four digits you heard. Never speak your secret PIN.',ready:'Repeat the code, or choose PIN sign-in.',alternate:' Now tap Repeat code and say the digits, or choose PIN sign-in.'},
  'hi-IN':{notice:'नया कोड सुनकर दोहराएँ या पिन से प्रवेश चुनें। कोड दोहराने पर आवाज़ दर्ज आवाज़ से मिलाकर रिकॉर्डिंग हटा दी जाएगी।',start:'बोला गया कोड सुनें',record:'कोड दोहराएँ',instructions:'सुने हुए चार अंक दोहराएँ। अपना गुप्त पिन कभी न बोलें।',ready:'कोड दोहराएँ या पिन से प्रवेश चुनें।',alternate:' अब कोड दोहराएँ दबाकर अंक बोलें या पिन से प्रवेश चुनें।'},
  'as-IN':{notice:'নতুন কোড শুনি আকৌ কওক বা পিনৰে প্ৰৱেশ বাছক। কোড আকৌ ক’বলৈ বাছিলে মাত পঞ্জীয়িত মাতৰ সৈতে মিলাই ৰেকৰ্ডিং আঁতৰোৱা হ’ব।',start:'কোড শুনক',record:'কোড আকৌ কওক',instructions:'শুনা চাৰিটা অংক কওক। নিজৰ গোপন পিন নকব।',ready:'কোড আকৌ কওক বা পিনৰে প্ৰৱেশ বাছক।',alternate:' এতিয়া কোড আকৌ কওক টিপি অংক কওক বা পিনৰে প্ৰৱেশ বাছক।'},
  'te-IN':{notice:'తాత్కాలిక కోడ్ విని మళ్లీ చెప్పండి లేదా పిన్ ప్రవేశం ఎంచుకోండి. కోడ్ మళ్లీ చెప్పడం ఎంచుకుంటే, రికార్డింగ్ నమోదైన వాయిస్ తో పోల్చి తొలగిస్తాము.',start:'కోడ్ వినండి',record:'కోడ్ మళ్లీ చెప్పండి',instructions:'విన్న నాలుగు అంకెలు చెప్పండి. మీ రహస్య పిన్ చెప్పవద్దు.',ready:'కోడ్ మళ్లీ చెప్పండి లేదా పిన్ ప్రవేశం ఎంచుకోండి.',alternate:' ఇప్పుడు కోడ్ మళ్లీ చెప్పండి నొక్కి అంకెలు చెప్పండి లేదా పిన్ ప్రవేశం ఎంచుకోండి.'}
 };
 for(const [language,labels] of Object.entries(simple))Object.assign(packs[language],labels);
 const expiredCopy={
  'en-IN':'This code expired or changed. Tap New code, then repeat it. No trial was used.',
  'hi-IN':'यह कोड समाप्त हो गया या बदल गया। नया बोलने वाला कोड लें दबाएँ, नया कोड सुनें और फिर रिकॉर्ड करें। कोई प्रयास नहीं लगा।',
  'as-IN':'এই কোডৰ সময় শেষ হ’ল বা কোড সলনি হ’ল। ক’বলৈ নতুন কোড লওক টিপক, নতুন কোড শুনি ৰেকৰ্ড কৰক। কোনো চেষ্টা খৰচ হোৱা নাই।',
  'te-IN':'ఈ కోడ్ గడువు ముగిసింది లేదా మారింది. కొత్త మాట్లాడే కోడ్ పొందండి నొక్కి, కొత్త కోడ్ విని రికార్డ్ చేయండి. ప్రయత్నం ఖర్చు కాలేదు.'
 };
 let challenge,job=0,busy=false,agreed=false,requestingCode=false,retryCode=false,inputTimer,capture,stream,chunks=[],timer,expiryTimer,watch,controller,audioController,player,audioURL,speechTimer,cancelPlayback;
 const locale=()=>packs[$('accountLanguage').value]?$('accountLanguage').value:'en-IN',w=()=>packs[locale()];
 const message=text=>$('voiceLoginStatus').textContent=text;
 function render(){
  const x=w(),active=capture?.state==='recording';
  for(const [id,key] of Object.entries({voiceLoginNotice:'notice',voiceAccountLabel:'account',voiceLoginStart:'start',voiceLoginHear:'hear',voiceLoginInstructions:'instructions'}))$(id).textContent=x[key];
  $('voiceLoginRecord').textContent=active?x.stop:x.record;
  $('voiceLoginChallenge').hidden=!challenge&&!requestingCode;$('voiceLoginCode').textContent=challenge?.code?.split('').join('  ')||(requestingCode?'•  •  •  •':'');
  $('voiceLoginAttempts').textContent=challenge?x.attempts+challenge.attempts_remaining:'';
  $('voiceLoginStart').hidden=!retryCode;
  $('voiceLoginStart').textContent=({'hi-IN':'नया कोड','as-IN':'নতুন কোড','te-IN':'కొత్త కోడ్'})[locale()]||'New code';
  $('voiceLoginStart').disabled=Boolean(busy||active);
  $('voiceLoginRecord').disabled=Boolean(busy||!challenge||!agreed||challenge.locked);
  $('voiceLoginHear').disabled=Boolean(busy||active||!challenge);
  $('voiceAccountNumber').disabled=Boolean(busy||active);
 }
 function stopAudio(){clearTimeout(speechTimer);cancelPlayback?.();cancelPlayback=undefined;audioController?.abort();audioController=undefined;player?.pause();player=undefined;if(audioURL)URL.revokeObjectURL(audioURL);audioURL=undefined;}
 function cancel(){agreed=false;requestingCode=false;retryCode=false;clearTimeout(inputTimer);job++;controller?.abort();controller=undefined;clearTimeout(timer);clearTimeout(expiryTimer);watch?.();watch=undefined;stopAudio();
  if(capture){capture.ondataavailable=capture.onstop=null;if(capture.state==='recording')capture.stop();capture=undefined;}
  stream?.getTracks().forEach(t=>t.stop());stream=undefined;chunks=[];busy=false;challenge=undefined;$('voiceLoginHeard').textContent='';render();
 }
 function expire(){cancel();retryCode=true;render();message(expiredCopy[locale()]);}
 function expired(){return challenge&&Number.isFinite(challenge.expires_at)&&Date.now()>=challenge.expires_at*1000;}
 async function post(path,data){const c=new AbortController();controller=c;const deadline=setTimeout(()=>c.abort(),90000);
  try{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:agreed,notice,...data}),signal:c.signal});const result=await r.json();if(!r.ok){const e=new Error('Voice request failed');e.status=r.status;throw e;}return result;}finally{clearTimeout(deadline);if(controller===c)controller=undefined;}
 }
 async function hear(){
  if(expired()){expire();return;}
  if(!challenge||busy||capture?.state==='recording')return;
  stopAudio();const current=job;audioController=new AbortController();busy=true;render();message(w().speaking);
  const prompt=w().prefix+challenge.code.split('').map(d=>w().digits[Number(d)]).join(', ')+'.'+w().alternate;
  speechTimer=setTimeout(()=>audioController?.abort(),30000);
  try{
   const r=await fetch('/api/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:prompt,language:locale()}),signal:audioController.signal});
   if(!r.ok)throw Error('speech');const blob=await r.blob();if(current!==job)return;
   clearTimeout(speechTimer);audioURL=URL.createObjectURL(blob);player=new Audio(audioURL);
   window.saatiFlower?.track(player,blob);
   await new Promise((resolve,reject)=>{
    cancelPlayback=()=>reject(new DOMException('Cancelled','AbortError'));
    player.onended=resolve;player.onerror=()=>reject(Error('playback'));
    speechTimer=setTimeout(()=>reject(Error('playback timeout')),30000);
    player.play().catch(reject);
   });
   if(current===job)message(w().ready);
  }catch(_){
   if(current===job&&audioController){
    const synth=window.speechSynthesis;
    const voices=synth?.getVoices()||[];
    const matching=voices.filter(v=>v.lang.split(/[-_]/)[0]===locale().split('-')[0]);
    if(document.body?.dataset?.hosted&&synth&&window.SpeechSynthesisUtterance&&(!voices.length||matching.length)){
     clearTimeout(speechTimer);
     try{
      await new Promise((resolve,reject)=>{
       const line=new SpeechSynthesisUtterance(prompt);
       line.lang=locale();line.rate=.85;
       const voice=matching.find(v=>/^(Tara|Lekha|Geeta)\b|female/i.test(v.name))||matching[0];
       if(voice)line.voice=voice;
       cancelPlayback=()=>{synth.cancel();reject(new DOMException('Cancelled','AbortError'));};
       line.onend=resolve;line.onerror=reject;
       speechTimer=setTimeout(()=>{synth.cancel();reject(Error('playback timeout'));},30000);
       synth.speak(line);
      });
      if(current===job)message(w().ready);
     }catch(_){if(current===job)message(w().audio_error);}
    }else message(w().audio_error);
   }
  }
  finally{if(current===job){cancelPlayback=undefined;stopAudio();busy=false;render();}}
 }
 async function start(){
  if(busy)return;
  const number=$('voiceAccountNumber').value.trim().replace(/[०-९০-৯౦-౯]/g,c=>String(c.charCodeAt(0)-(c>='౦'?'౦':c>='০'?'০':'०').charCodeAt(0)));
  if(!/^\d{8}$/.test(number)){message(w().account_error);return;}
  window.saatiStopGuidance?.();cancel();agreed=true;requestingCode=true;busy=true;render();const current=job;
  try{const result=await post('/api/voice-login/start',{account_number:number});if(current!==job)return;challenge=result;requestingCode=false;
   if(Number.isFinite(challenge.expires_at))expiryTimer=setTimeout(()=>{if(current===job)expire();},Math.max(0,challenge.expires_at*1000-Date.now()));
   busy=false;render();message(w().ready);await hear();}
  catch(e){if(current===job){busy=false;requestingCode=false;retryCode=true;render();message(e.status===429?w().locked:w().unavailable);}}
 }
 async function submit(parts,type,current){
  if(expired()){expire();return;}
  busy=true;render();message(w().working);
  try{
   const blob=new Blob(parts,{type});if(!blob.size||blob.size>3*1024*1024)throw Error('audio');
   const recording=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
   if(current!==job||!agreed)return;
   if(expired()){expire();return;}
   const result=await post('/api/voice-login/verify',{challenge_id:challenge.challenge_id,recording,language:locale()});
   if(current!==job)return;
   if(result.authenticated&&result.account?.signed_in){cancel();window.saatiAcceptVoiceLogin(result.account);return;}
   if(result.reason==='setup_required'){cancel();message(w().setup);return;}
   $('voiceLoginHeard').textContent=/^[0-9]{4}$/.test(result.heard_digits||'')?w().heard+result.heard_digits.split('').join(' '):'';
   challenge={...challenge,...result};busy=false;render();message(result.locked?w().locked:result.reason==='voice_not_verified'?w().voice_failed:result.reason==='code_mismatch'?w().code_failed:w().failed);
  }catch(e){if(current===job){if(e.status===409){expire();return;}busy=false;if(e.status===429&&challenge)challenge.locked=true;render();message(e.status===429?w().locked:e.status===422?w().unclear:w().unavailable);}}
 }
 async function record(){
  if(expired()){expire();return;}
  if(capture?.state==='recording'){capture.stop();return;}
  if(busy||!challenge||challenge.locked||!agreed)return;
  stopAudio();$('voiceLoginHeard').textContent='';busy=true;render();const current=job;
  try{
   const acquired=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
   if(current!==job||!agreed){acquired.getTracks().forEach(t=>t.stop());return;}
   stream=acquired;const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
   capture=new MediaRecorder(stream,mimeType?{mimeType}:{});const local=capture;chunks=[];
   capture.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   capture.onstop=()=>{if(current!==job||capture!==local)return;clearTimeout(timer);watch?.();watch=undefined;const parts=chunks,mime=capture.mimeType;capture=undefined;stream?.getTracks().forEach(t=>t.stop());stream=undefined;chunks=[];if(current===job)submit(parts,mime,current);};
   capture.onerror=()=>{cancel();message(w().failed);};
   capture.start();busy=false;render();message(w().listening);
   watch=window.saatiWatchSpeechEnd?.(stream,()=>{if(current===job&&capture?.state==='recording')capture.stop();});
   timer=setTimeout(()=>{if(current===job&&capture?.state==='recording')capture.stop();},15000);
  }catch(_){if(current===job){stream?.getTracks().forEach(t=>t.stop());stream=undefined;capture=undefined;busy=false;render();message(w().permission);}}
 }
 $('voiceLoginStart').onclick=start;$('voiceLoginRecord').onclick=record;$('voiceLoginHear').onclick=hear;

 function open(){
  if($('voiceLogin').hidden||$('accountGate').hidden||document.hidden||busy||challenge)return;
  if(/^[0-9०-९০-৯౦-౯]{8}$/.test($('voiceAccountNumber').value.trim()))start();
 }
 function scheduleCode(){
  clearTimeout(inputTimer);
  inputTimer=setTimeout(open,350);
 }
 $('voiceAccountNumber').oninput=()=>{if(challenge||busy)cancel();scheduleCode();};
 $('accountLanguage').addEventListener('change',()=>{cancel();render();scheduleCode();});
 if(window.saatiAccountChecked)Promise.all([window.saatiAccountChecked,window.saatiOpeningDone]).then(open);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();message(w().cancelled);}else scheduleCode()});
 window.addEventListener('pagehide',cancel);
 window.saatiVoiceLogin={cancel,render,open,toggleCode(){
  if(player){stopAudio();message(w().ready);}
  else hear();
 }};render();
})();

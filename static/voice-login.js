'use strict';
(()=>{
 const $=id=>document.getElementById(id),notice='voice-signin-prototype-v1';
 const packs={
 'en-IN':{account:'Account number',start:'Get a spoken code',hear:'Hear code',record:'Record code',stop:'Stop and check',instructions:'Say the four digits slowly and clearly over 3–10 seconds. Pause when finished. Never say your PIN.',attempts:'Attempts remaining: ',working:'Checking your voice and code…',listening:'Listening. Say each digit, then pause or press Stop and check.',failed:'Voice sign-in was not verified. Try a fresh recording or choose PIN.',unavailable:'Voice processing is unavailable. Try again later or choose PIN.',permission:'Allow microphone access to use voice sign-in, or choose PIN.',account_error:'Enter your eight-digit account number.',consent_error:'Allow voice recording to continue.',ready:'Listen to the code, then repeat it.',locked:'Voice sign-in is paused. Wait fifteen minutes or choose PIN.',cancelled:'Recording stopped. Start again when ready.'},
 'hi-IN':{account:'खाता संख्या',start:'नया बोलने वाला कोड लें',hear:'कोड सुनें',record:'कोड रिकॉर्ड करें',stop:'रोकें और जाँचें',instructions:'चार अंक धीरे और साफ़, तीन से दस सेकंड में बोलें। पूरा होने पर रुकें। अपना पिन कभी न बोलें।',attempts:'बचे प्रयास: ',working:'आवाज़ और कोड जाँच रही हूँ…',listening:'सुन रही हूँ। हर अंक बोलें, फिर रुकें या रोकें और जाँचें दबाएँ।',failed:'आवाज़ से प्रवेश की पुष्टि नहीं हुई। नई रिकॉर्डिंग करें या पिन चुनें।',unavailable:'अभी आवाज़ की जाँच उपलब्ध नहीं है। बाद में कोशिश करें या पिन चुनें।',permission:'आवाज़ प्रवेश के लिए माइक्रोफ़ोन की अनुमति दें या पिन चुनें।',account_error:'आठ अंकों की खाता संख्या भरें।',consent_error:'पहले प्रयोगात्मक आवाज़ जाँच की अनुमति दें।',ready:'कोड सुनकर अपनी आवाज़ रिकॉर्ड करें।',locked:'आवाज़ से प्रवेश रुका है। पंद्रह मिनट बाद कोशिश करें या पिन चुनें।',cancelled:'रिकॉर्डिंग रुक गई। तैयार होने पर फिर शुरू करें।'},
 'as-IN':{account:'একাউণ্ট নম্বৰ',start:'ক’বলৈ নতুন কোড লওক',hear:'কোড শুনক',record:'কোড ৰেকৰ্ড কৰক',stop:'বন্ধ কৰি পৰীক্ষা কৰক',instructions:'চাৰিটা অংক লাহে স্পষ্টকৈ তিনিৰ পৰা দহ ছেকেণ্ডত কওক। শেষত ৰ’ব। পিন কেতিয়াও নক’ব।',attempts:'বাকী চেষ্টা: ',working:'মাত আৰু কোড পৰীক্ষা কৰি আছোঁ…',listening:'শুনি আছোঁ। অংকবোৰ কওক, তাৰ পাছত ৰ’ব বা বন্ধ কৰি পৰীক্ষা কৰক।',failed:'মাতেৰে প্ৰৱেশ নিশ্চিত নহ’ল। নতুন ৰেকৰ্ডিং কৰক বা পিন বাছক।',unavailable:'এতিয়া মাত পৰীক্ষা উপলব্ধ নহয়। পাছত চেষ্টা কৰক বা পিন বাছক।',permission:'মাইক্ৰ’ফোনৰ অনুমতি দিয়ক বা পিন বাছক।',account_error:'আঠ অংকৰ একাউণ্ট নম্বৰ দিয়ক।',consent_error:'প্ৰথমে পৰীক্ষামূলক মাত পৰীক্ষাৰ সন্মতি দিয়ক।',ready:'কোড শুনি নিজৰ মাত ৰেকৰ্ড কৰক।',locked:'মাতেৰে প্ৰৱেশ বন্ধ। পোন্ধৰ মিনিট পাছত চেষ্টা কৰক বা পিন বাছক।',cancelled:'ৰেকৰ্ডিং বন্ধ। সাজু হ’লে আকৌ আৰম্ভ কৰক।'},
 'te-IN':{account:'ఖాతా సంఖ్య',start:'కొత్త మాట్లాడే కోడ్ పొందండి',hear:'కోడ్ వినండి',record:'కోడ్ రికార్డ్ చేయండి',stop:'ఆపి తనిఖీ చేయండి',instructions:'నాలుగు అంకెలు మూడు నుంచి పది సెకన్లలో నెమ్మదిగా స్పష్టంగా చెప్పండి. తరువాత ఆగండి. మీ పిన్ ఎప్పుడూ చెప్పవద్దు.',attempts:'మిగిలిన ప్రయత్నాలు: ',working:'వాయిస్, కోడ్ తనిఖీ చేస్తున్నాను…',listening:'వింటున్నాను. ప్రతి అంకె చెప్పి ఆగండి లేదా ఆపి తనిఖీ చేయండి నొక్కండి.',failed:'వాయిస్ ప్రవేశం నిర్ధారించలేదు. కొత్త రికార్డింగ్ చేయండి లేదా పిన్ ఎంచుకోండి.',unavailable:'ప్రస్తుతం వాయిస్ తనిఖీ అందుబాటులో లేదు. తరువాత ప్రయత్నించండి లేదా పిన్ ఎంచుకోండి.',permission:'మైక్రోఫోన్ అనుమతి ఇవ్వండి లేదా పిన్ ఎంచుకోండి.',account_error:'ఎనిమిది అంకెల ఖాతా సంఖ్య ఇవ్వండి.',consent_error:'మొదట ప్రయోగాత్మక వాయిస్ తనిఖీకి అంగీకరించండి.',ready:'కోడ్ విని మీ వాయిస్ రికార్డ్ చేయండి.',locked:'వాయిస్ ప్రవేశం ఆగింది. పదిహేను నిమిషాల తరువాత ప్రయత్నించండి లేదా పిన్ ఎంచుకోండి.',cancelled:'రికార్డింగ్ ఆగింది. సిద్ధంగా ఉన్నప్పుడు మళ్లీ మొదలుపెట్టండి。'}
 };
 let challenge,job=0,busy=false,capture,stream,chunks=[],timer,watch,controller,audioController,player,audioURL;
 const locale=()=>packs[$('accountLanguage').value]?$('accountLanguage').value:'en-IN',w=()=>packs[locale()];
 const message=text=>$('voiceLoginStatus').textContent=text;
 function offerPin(){
  $('choosePin').setAttribute?.('data-voice-fallback','true');
 }
 function render(){
  const x=w(),active=capture?.state==='recording';
  for(const [id,key] of Object.entries({voiceAccountLabel:'account',voiceLoginInstructions:'instructions'}))$(id).textContent=x[key];
  const [heading,voice,pin,,privacy]=voiceLabels[locale()];
  $('voiceLoginQuestion').textContent=heading;
  $('chooseVoice').textContent=voice;
  $('choosePin').textContent=pin;
  const voiceMode=!$('voiceLogin').hidden;
  const speakerLabel=active?x.stop:challenge?x.hear:x.start;
  const speaker=$('askSignInMethod');
  speaker.setAttribute?.('aria-label',speakerLabel);
  speaker.setAttribute?.('aria-pressed',String(active));
  speaker.hidden=!voiceMode;
  speaker.title=speakerLabel;
  speaker.disabled=busy||playing||!consent()||Boolean(voiceMode&&challenge?.locked);
  $('voiceLoginConsentText').textContent=checkCopy[locale()][0];
  $('voiceLoginStart').textContent=x.start;
  $('voiceLoginHear').textContent=x.hear;
  $('voiceLoginRecord').textContent=active?x.stop:x.record;
  $('voiceLoginStart').disabled=!consent()||busy||playing||active;
  $('voiceLoginHear').disabled=!consent()||busy||playing||active||Boolean(challenge?.locked);
  $('voiceLoginRecord').disabled=!consent()||busy||playing||Boolean(challenge?.locked);
  $('signInVoiceNotice').textContent=voiceMode?privacy:'';
  $('voiceLoginChallenge').hidden=!challenge;$('voiceLoginCode').textContent=challenge?.code?.split('').join('  ')||'';
  $('voiceLoginAttempts').textContent=challenge?x.attempts+challenge.attempts_remaining:'';
  $('voiceAccountNumber').disabled=Boolean(busy||active);
 }
 const spokenCode={
  'en-IN':['To sign in to Saathi, please repeat these numbers.', 'zero one two three four five six seven eight nine', 'Could not play the code. Tap the speaker to try again.'],
  'hi-IN':['साथी में प्रवेश करने के लिए ये अंक दोहराएँ।', 'शून्य एक दो तीन चार पाँच छह सात आठ नौ', 'कोड सुनने के लिए फिर दबाएँ या स्क्रीन पर दिए अंक पढ़ें।'],
  'as-IN':['সাথীত প্ৰৱেশ কৰিবলৈ এই অংকবোৰ কওক।', 'শূন্য এক দুই তিনি চাৰি পাঁচ ছয় সাত আঠ ন', 'কোড শুনিবলৈ আকৌ টিপক বা পৰ্দাত দেখুওৱা অংকবোৰ পঢ়ক।'],
  'te-IN':['సాథిలో ప్రవేశించడానికి ఈ అంకెలను చెప్పండి.', 'సున్నా ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది', 'కోడ్ వినడానికి మళ్లీ నొక్కండి లేదా తెరపై ఉన్న అంకెలను చదవండి.']
 };
 const voiceLabels={
  'en-IN':['Voice sign-in','Voice sign-in','Type my PIN','', 'Set up My voice profile after PIN sign-in. Saathi compares your recording locally, then discards it.'],
  'hi-IN':['आवाज़ से प्रवेश','आवाज़ से प्रवेश','पिन लिखें','चार सेकंड में कोड सुनाई देगा।','साथी आपकी रिकॉर्डिंग की आवाज़ से तुलना करके उसे हटा देती है।'],
  'as-IN':['মাতেৰে প্ৰৱেশ','মাতেৰে প্ৰৱেশ','পিন লিখক','চাৰি ছেকেণ্ডত কোড শুনিব।','সাথীয়ে পঞ্জীয়িত মাতৰ সৈতে তুলনা কৰি ৰেকৰ্ডিং আঁতৰায়।'],
  'te-IN':['వాయిస్‌తో ప్రవేశం','వాయిస్‌తో ప్రవేశం','పిన్ టైప్ చేయండి','నాలుగు సెకన్లలో కోడ్ వినిపిస్తుంది.','సాథి మీ రికార్డింగ్‌ను నమోదైన స్వరంతో పోల్చి తొలగిస్తుంది.']
 };
 let expiryTimer, playbackTimer, playing=false;
 const consent=()=>$('voiceLoginConsent').checked;
 const accountNumber=()=>window.saatiDigits?.($('voiceAccountNumber').value) ?? $('voiceAccountNumber').value.trim();
 const expired=()=>challenge?.expires_at*1000<=Date.now();
 function clearExpired(){
  cancel();
  message(checkCopy[locale()][2]);
 }
 const checkCopy={
  'en-IN':['I agree to record and compare my voice for sign-in. The recording will be discarded.', 'Sorry, the code did not match. Hear it again and repeat all four digits.', 'That code expired. Get a new spoken code. No trial was used.', 'The digits matched, but your voice did not match this time. You can try again or use your PIN.', 'Digits heard: '],
  'hi-IN':['मैं प्रवेश के लिए अपनी आवाज़ रिकॉर्ड करने और मिलाने की अनुमति देती या देता हूँ। रिकॉर्डिंग हटा दी जाएगी।', 'कोड नहीं मिला। फिर सुनें और चारों अंक दोहराएँ।', 'कोड का समय खत्म हो गया। नया कोड लें। कोई प्रयास नहीं लगा।', 'अंक सही थे, लेकिन आवाज़ नहीं मिली। फिर कोशिश करें या पिन से प्रवेश करें।', 'सुने गए अंक: '],
  'as-IN':['প্ৰৱেশৰ বাবে মোৰ মাত ৰেকৰ্ড আৰু তুলনা কৰিবলৈ সন্মতি দিছোঁ। ৰেকৰ্ডিং আঁতৰোৱা হ’ব।', 'কোড মিল নাখালে। আকৌ শুনি চাৰিওটা অংক কওক।', 'কোডৰ সময় শেষ হ’ল। নতুন কোড লওক। কোনো চেষ্টা গণনা হোৱা নাই।', 'অংক মিলিছে, কিন্তু মাত মিলা নাই। আকৌ চেষ্টা কৰক বা পিন ব্যৱহাৰ কৰক।', 'শুনা অংক: '],
  'te-IN':['ప్రవేశం కోసం నా వాయిస్ రికార్డు చేసి పోల్చడానికి అంగీకరిస్తున్నాను. రికార్డింగ్ తొలగిస్తారు.', 'కోడ్ సరిపోలలేదు. మళ్లీ విని నాలుగు అంకెలూ చెప్పండి.', 'కోడ్ గడువు ముగిసింది. కొత్త కోడ్ తీసుకోండి. ప్రయత్నం లెక్కించలేదు.', 'అంకెలు సరిపోయాయి, కానీ వాయిస్ సరిపోలలేదు. మళ్లీ ప్రయత్నించండి లేదా పిన్ వాడండి.', 'విన్న అంకెలు: ']
 };
 function encodeRecording(parts,type){
  const blob=new Blob(parts,{type});
  if(!blob.size||blob.size>3*1024*1024)return Promise.reject(new Error('Invalid recording size'));
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result.split(',')[1]);
   reader.onerror=reject;
   reader.readAsDataURL(blob);
  });
 }
 function makeRecorder(source){
  const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
  return new MediaRecorder(source,type?{mimeType:type}:{});
 }
 let browserSpeech;
 function stopAudio(){
  clearTimeout(playbackTimer);playing=false;
  audioController?.abort();audioController=undefined;
  if(player){player.onerror=player.onended=null;player.pause();player=undefined;}
  if(audioURL){URL.revokeObjectURL(audioURL);audioURL=undefined;}
  if(browserSpeech){
   browserSpeech.onerror=browserSpeech.onend=null;
   browserSpeech=undefined;
   window.speechSynthesis.cancel();
  }
 }
 function cancel(){clearTimeout(expiryTimer);message('');$('voiceLoginHeard').textContent='';$('choosePin').removeAttribute?.('data-voice-fallback');job++;controller?.abort();controller=undefined;clearTimeout(timer);watch?.();watch=undefined;stopAudio();
  if(capture){capture.ondataavailable=capture.onstop=null;if(capture.state==='recording')capture.stop();capture=undefined;}
  stream?.getTracks().forEach(t=>t.stop());stream=undefined;chunks=[];busy=false;challenge=undefined;render();
 }
 async function post(path,data){const c=new AbortController();controller=c;const deadline=setTimeout(()=>c.abort(),90000);
  try{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:consent(),notice,...data}),signal:c.signal});const result=await r.json();if(!r.ok){const e=new Error('Voice request failed');e.status=r.status;e.reason=result.reason;throw e;}return result;}finally{clearTimeout(deadline);if(controller===c)controller=undefined;}
 }
 async function hear(){
  if(expired()){clearExpired();return;}
  if(!challenge||busy||playing||capture||!consent())return;
  const language=locale();
  const [intro,digits,playbackFailed]=spokenCode[language];
  const names=digits.split(' ');
  const text=intro+' '+[...challenge.code].map(digit=>names[Number(digit)]).join(', ')+'.';
  const hostedPrompt=document.body?.dataset?.hosted?{
   consent:consent(),notice,challenge_id:challenge.challenge_id,language
  }:null;
  return playPrompt(text,language,playbackFailed,true,record,hostedPrompt);
 }
 async function playPrompt(text,language,playbackFailed,allowBrowser=true,afterPlayback,hostedPrompt){
  stopAudio();playing=true;render();
  const request=audioController=new AbortController();
  const current=()=>audioController===request&&!request.signal.aborted;
  let triedBrowser=false;
  const playFailed=()=>{if(current()){stopAudio();render();message(playbackFailed);}};
  const played=()=>{if(current()){stopAudio();render();afterPlayback?.();}};
  playbackTimer=setTimeout(playFailed,20000);
  function fallback(){
   if(!current()||triedBrowser)return;
   triedBrowser=true;
   if(player){player.onerror=player.onended=null;player.pause();player=undefined;}
   if(audioURL){URL.revokeObjectURL(audioURL);audioURL=undefined;}
   const engine=window.speechSynthesis,Utterance=window.SpeechSynthesisUtterance;
   if(!allowBrowser||!engine||!Utterance){playFailed();return;}
   try{
    const voices=engine.getVoices();
    const voice=voices.find(item=>item.lang.toLowerCase()===language.toLowerCase())||
     voices.find(item=>item.lang.split(/[-_]/)[0]===language.split('-')[0]);
    if(voices.length&&!voice){playFailed();return;}
    const utterance=browserSpeech=new Utterance(text);
    utterance.lang=language;
    utterance.rate=.85;
    if(voice)utterance.voice=voice;
    utterance.onerror=playFailed;
    utterance.onend=()=>{
     if(!current()||browserSpeech!==utterance)return;
     browserSpeech=undefined;
     played();
    };
    engine.speak(utterance);
   }catch(_){playFailed();}
  }
  const deadline=setTimeout(fallback,6500);
  try{
   const response=await fetch(hostedPrompt?'/api/voice-login/prompt':'/api/speech',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(hostedPrompt||{text,language}),signal:request.signal
   });
   if(!response.ok)throw Error('speech');
   const blob=await response.blob();
   if(!current()||triedBrowser)return;
   audioURL=URL.createObjectURL(blob);
   player=new Audio(audioURL);
   player.onerror=fallback;
   player.onended=played;
   await player.play();
  }catch(_){fallback();}
  finally{clearTimeout(deadline);}
 }
 function beginChoice(){
  if(busy||playing||$('voiceLogin').hidden||!consent())return;
  if(capture?.state==='recording')return record();
  if(challenge)return hear();
  return start();
 }
 async function start(){
  if(busy||playing||capture||!consent()||$('voiceLogin').hidden||document.body?.dataset?.voiceSignin==='unavailable')return;
  const number=accountNumber();
  if(!/^\d{8}$/.test(number)){message(w().account_error);$('voiceAccountNumber').focus?.();return;}
  cancel();busy=true;render();const current=job;
  try{const result=await post('/api/voice-login/start',{account_number:number});if(current!==job)return;challenge=result;
   if(Number.isFinite(result.expires_at)){
    expiryTimer=setTimeout(()=>{if(current===job&&!busy)clearExpired();},Math.max(0,result.expires_at*1000-Date.now()));
   }
   busy=false;render();message(w().ready);hear();}
  catch(e){if(current===job){busy=false;render();message(e.status===429?w().locked:w().unavailable);}}
 }
 const recordingFeedback={
  'en-IN':{unclear_digits:'I couldn’t recognize all four digits. Tap the speaker and say each digit at a normal volume. No attempt used.',too_short:'I heard too little speech to compare voices. Tap the speaker and say each digit slowly. No attempt used.'},
  'hi-IN':{unclear_digits:'चारों अंक समझ नहीं आए। स्पीकर दबाकर हर अंक सामान्य आवाज़ में बोलें। कोशिश नहीं गिनी गई।',too_short:'आवाज़ की तुलना के लिए रिकॉर्डिंग छोटी थी। स्पीकर दबाकर हर अंक धीरे-धीरे बोलें। कोशिश नहीं गिनी गई।'},
  'as-IN':{unclear_digits:'চাৰিওটা অংক বুজিব পৰা নগ’ল। স্পীকাৰ টিপি স্বাভাৱিক মাতেৰে প্ৰতিটো অংক কওক। চেষ্টা গণনা হোৱা নাই।',too_short:'মাত মিলাবলৈ ৰেকৰ্ডিং চুটি আছিল। স্পীকাৰ টিপি প্ৰতিটো অংক লাহে কওক। চেষ্টা গণনা হোৱা নাই।'},
  'te-IN':{unclear_digits:'నాలుగు అంకెలూ అర్థం కాలేదు. స్పీకర్ నొక్కి ప్రతి అంకెను సాధారణ స్వరంతో చెప్పండి. ప్రయత్నం లెక్కించలేదు.',too_short:'స్వరాన్ని పోల్చడానికి రికార్డింగ్ చాలా చిన్నది. స్పీకర్ నొక్కి ప్రతి అంకెను నెమ్మదిగా చెప్పండి. ప్రయత్నం లెక్కించలేదు.'}
 };
 async function submit(parts,type,current){
  if(expired()){clearExpired();return;}
  busy=true;render();message(w().working);
  try{
   const recording=await encodeRecording(parts,type);
   if(current!==job||!consent())return;
   const result=await post('/api/voice-login/verify',{challenge_id:challenge.challenge_id,recording,language:locale()});
   if(current!==job)return;
   if(result.authenticated&&result.account?.signed_in){
    const language=locale();
    cancel();
    window.saatiSelectLanguage?.(language);
    window.saatiAcceptVoiceLogin(result.account);
    return;
   }
   const copy=checkCopy[locale()];
   $('voiceLoginHeard').textContent=/^[0-9]{4}$/.test(result.heard_digits||'')?copy[4]+[...result.heard_digits].join(' '):'';
   challenge={...challenge,...result};busy=false;render();
   message(result.locked?w().locked:result.reason==='code_mismatch'?copy[1]:result.reason==='voice_not_verified'?copy[3]:w().failed);
   offerPin();
  }catch(e){if(current===job){busy=false;if(e.reason==='expired_challenge'){clearExpired();return;}if(e.status===409)challenge=undefined;if(e.status===429&&challenge)challenge.locked=true;render();message(recordingFeedback[locale()][e.reason]||(e.status===429?w().locked:e.status===422?w().failed:w().unavailable));offerPin();}}
 }
 async function record(){
  if(expired()){clearExpired();return;}
  if(capture?.state==='recording'){capture.stop();return;}
  if(busy||playing||!consent()||!challenge||challenge.locked)return;
  stopAudio();$('voiceLoginHeard').textContent='';busy=true;render();const current=job;
  try{
   const acquired=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
   if(current!==job||!consent()||expired()){acquired.getTracks().forEach(t=>t.stop());if(current===job)clearExpired();return;}
   stream=acquired;
   capture=makeRecorder(stream);const local=capture;chunks=[];
   let measuredAudio=false,heardSpeech=false;
   const playbackCopy={
    'en-IN':['I hear you. Finish the four digits, then pause.','I didn’t detect speech. Check your microphone and tap the speaker to try again.'],
    'hi-IN':['आपकी आवाज़ आ रही है। चार अंक बोलकर रुकें।','आवाज़ नहीं मिली। माइक्रोफ़ोन जाँचें और स्पीकर दबाकर फिर कोशिश करें।'],
    'as-IN':['আপোনাৰ মাত শুনিছোঁ। চাৰিটা অংক কৈ ৰওক।','মাত শুনা নগ’ল। মাইক্ৰ’ফোন পৰীক্ষা কৰি আকৌ চেষ্টা কৰক।'],
    'te-IN':['మీ మాటలు వినిపిస్తున్నాయి. నాలుగు అంకెలు చెప్పి ఆగండి.','మీ మాటలు వినిపించలేదు. మైక్రోఫోన్‌ను తనిఖీ చేసి స్పీకర్‌ను మళ్లీ నొక్కండి.']
   }[locale()];

   capture.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   capture.onstop=()=>{
    if(current!==job||capture!==local)return;
    clearTimeout(timer);watch?.();watch=undefined;
    const parts=chunks,mime=local.mimeType;
    capture=undefined;stream?.getTracks().forEach(track=>track.stop());stream=undefined;chunks=[];
    if(measuredAudio&&!heardSpeech){
     render();
     message(playbackCopy[1]);
     return;
    }
    submit(parts,mime,current);
   };
   capture.onerror=()=>{cancel();message(w().failed);};
   capture.start();busy=false;render();message(w().listening);
   watch=window.saatiWatchSpeechEnd?.(stream,()=>{
    if(current===job&&capture?.state==='recording')capture.stop();
   },{minDuration:3000,quietFor:2000,onActivity:active=>{
    if(current!==job||capture!==local)return;
    measuredAudio=true;
    if(active&&!heardSpeech){
     heardSpeech=true;
     message(playbackCopy[0]);
    }
   }});
   timer=setTimeout(()=>{if(current===job&&capture?.state==='recording')capture.stop();},15000);
  }catch(_){if(current===job){stream?.getTracks().forEach(t=>t.stop());stream=undefined;capture=undefined;busy=false;render();message(w().permission);}}
 }
 $('voiceAccountNumber').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();start();}};
 $('voiceLoginStart').onclick=start;
 $('voiceLoginHear').onclick=hear;
 $('voiceLoginRecord').onclick=record;
 $('voiceLoginConsent').onchange=()=>{if(!consent())cancel();else render();};
 $('voiceAccountNumber').oninput=cancel;
 $('accountLanguage').addEventListener('change',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();message(w().cancelled);}});
 window.addEventListener('pagehide',cancel);
 window.saatiVoiceLogin={cancel,render,beginChoice};render();
})();

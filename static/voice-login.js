'use strict';
(()=>{
 const $=id=>document.getElementById(id),notice='voice-signin-prototype-v1';
 const packs={
 'en-IN':{notice:'Experimental voice-only sign-in. First enroll your voice from your PIN account → My voice profile. A correct code alone cannot sign you in. Imitation, replay or synthetic speech may pass the experimental comparison.',consent:'I agree to process this recording for experimental voice sign-in. It will be compared with my enrolled voice and then discarded.',account:'Account number',start:'Get a spoken code',hear:'Hear code',record:'Record code',stop:'Stop and check',instructions:'Say the four digits slowly and clearly over 3–10 seconds. Pause when finished. Never say your PIN.',attempts:'Attempts remaining: ',working:'Checking your voice and code…',listening:'Listening. Say each digit, then pause or press Stop and check.',failed:'Voice sign-in was not verified. Try a fresh recording or choose PIN.',unavailable:'Voice processing is unavailable. Try again later or choose PIN.',permission:'Allow microphone access to use voice sign-in, or choose PIN.',account_error:'Enter your eight-digit account number.',consent_error:'Please agree to experimental voice processing first.',ready:'Listen to the code, then record your voice.',locked:'Voice sign-in is paused. Wait fifteen minutes or choose PIN.',cancelled:'Recording stopped. Start again when ready.'},
 'hi-IN':{notice:'केवल आवाज़ से प्रवेश प्रयोगात्मक है। पहले पिन वाले खाते → मेरी आवाज़ की प्रोफ़ाइल में आवाज़ दर्ज करें। सिर्फ सही कोड बोलना काफ़ी नहीं है। नकल, पुरानी रिकॉर्डिंग या नकली आवाज़ स्वीकार हो सकती है।',consent:'मैं इस रिकॉर्डिंग से प्रयोगात्मक आवाज़ प्रवेश की अनुमति देती या देता हूँ। दर्ज आवाज़ से तुलना के बाद रिकॉर्डिंग हटा दी जाएगी।',account:'खाता संख्या',start:'नया बोलने वाला कोड लें',hear:'कोड सुनें',record:'कोड रिकॉर्ड करें',stop:'रोकें और जाँचें',instructions:'चार अंक धीरे और साफ़, तीन से दस सेकंड में बोलें। पूरा होने पर रुकें। अपना पिन कभी न बोलें।',attempts:'बचे प्रयास: ',working:'आवाज़ और कोड जाँच रही हूँ…',listening:'सुन रही हूँ। हर अंक बोलें, फिर रुकें या रोकें और जाँचें दबाएँ।',failed:'आवाज़ से प्रवेश की पुष्टि नहीं हुई। नई रिकॉर्डिंग करें या पिन चुनें।',unavailable:'अभी आवाज़ की जाँच उपलब्ध नहीं है। बाद में कोशिश करें या पिन चुनें।',permission:'आवाज़ प्रवेश के लिए माइक्रोफ़ोन की अनुमति दें या पिन चुनें।',account_error:'आठ अंकों की खाता संख्या भरें।',consent_error:'पहले प्रयोगात्मक आवाज़ जाँच की अनुमति दें।',ready:'कोड सुनकर अपनी आवाज़ रिकॉर्ड करें।',locked:'आवाज़ से प्रवेश रुका है। पंद्रह मिनट बाद कोशिश करें या पिन चुनें।',cancelled:'रिकॉर्डिंग रुक गई। तैयार होने पर फिर शुरू करें।'},
 'as-IN':{notice:'কেৱল মাতেৰে প্ৰৱেশ পৰীক্ষামূলক। প্ৰথমে পিন একাউণ্টৰ মোৰ মাতৰ প্ৰফাইলত মাত পঞ্জীয়ন কৰক। শুদ্ধ কোড কোৱাই যথেষ্ট নহয়। নকল, পুনৰ বজোৱা বা কৃত্ৰিম মাতো গ্ৰহণ হ’ব পাৰে।',consent:'এই ৰেকৰ্ডিংৰে পৰীক্ষামূলক প্ৰৱেশৰ সন্মতি দিছোঁ। পঞ্জীয়িত মাতৰ সৈতে মিলাই ৰেকৰ্ডিং আঁতৰোৱা হ’ব।',account:'একাউণ্ট নম্বৰ',start:'ক’বলৈ নতুন কোড লওক',hear:'কোড শুনক',record:'কোড ৰেকৰ্ড কৰক',stop:'বন্ধ কৰি পৰীক্ষা কৰক',instructions:'চাৰিটা অংক লাহে স্পষ্টকৈ তিনিৰ পৰা দহ ছেকেণ্ডত কওক। শেষত ৰ’ব। পিন কেতিয়াও নক’ব।',attempts:'বাকী চেষ্টা: ',working:'মাত আৰু কোড পৰীক্ষা কৰি আছোঁ…',listening:'শুনি আছোঁ। অংকবোৰ কওক, তাৰ পাছত ৰ’ব বা বন্ধ কৰি পৰীক্ষা কৰক।',failed:'মাতেৰে প্ৰৱেশ নিশ্চিত নহ’ল। নতুন ৰেকৰ্ডিং কৰক বা পিন বাছক।',unavailable:'এতিয়া মাত পৰীক্ষা উপলব্ধ নহয়। পাছত চেষ্টা কৰক বা পিন বাছক।',permission:'মাইক্ৰ’ফোনৰ অনুমতি দিয়ক বা পিন বাছক।',account_error:'আঠ অংকৰ একাউণ্ট নম্বৰ দিয়ক।',consent_error:'প্ৰথমে পৰীক্ষামূলক মাত পৰীক্ষাৰ সন্মতি দিয়ক।',ready:'কোড শুনি নিজৰ মাত ৰেকৰ্ড কৰক।',locked:'মাতেৰে প্ৰৱেশ বন্ধ। পোন্ধৰ মিনিট পাছত চেষ্টা কৰক বা পিন বাছক।',cancelled:'ৰেকৰ্ডিং বন্ধ। সাজু হ’লে আকৌ আৰম্ভ কৰক।'},
 'te-IN':{notice:'వాయిస్ మాత్రమే ప్రవేశం ప్రయోగాత్మకం. మొదట పిన్ ఖాతా → నా వాయిస్ ప్రొఫైల్‌లో నమోదు చేయండి. సరైన కోడ్ చెప్పడం మాత్రమే సరిపోదు. అనుకరణ, పాత రికార్డింగ్ లేదా కృత్రిమ వాయిస్ అంగీకరించవచ్చు.',consent:'ప్రయోగాత్మక వాయిస్ ప్రవేశం కోసం ఈ రికార్డింగ్ ప్రాసెస్ చేయడానికి అంగీకరిస్తున్నాను. నమోదైన వాయిస్‌తో పోల్చి రికార్డింగ్ తొలగిస్తారు.',account:'ఖాతా సంఖ్య',start:'కొత్త మాట్లాడే కోడ్ పొందండి',hear:'కోడ్ వినండి',record:'కోడ్ రికార్డ్ చేయండి',stop:'ఆపి తనిఖీ చేయండి',instructions:'నాలుగు అంకెలు మూడు నుంచి పది సెకన్లలో నెమ్మదిగా స్పష్టంగా చెప్పండి. తరువాత ఆగండి. మీ పిన్ ఎప్పుడూ చెప్పవద్దు.',attempts:'మిగిలిన ప్రయత్నాలు: ',working:'వాయిస్, కోడ్ తనిఖీ చేస్తున్నాను…',listening:'వింటున్నాను. ప్రతి అంకె చెప్పి ఆగండి లేదా ఆపి తనిఖీ చేయండి నొక్కండి.',failed:'వాయిస్ ప్రవేశం నిర్ధారించలేదు. కొత్త రికార్డింగ్ చేయండి లేదా పిన్ ఎంచుకోండి.',unavailable:'ప్రస్తుతం వాయిస్ తనిఖీ అందుబాటులో లేదు. తరువాత ప్రయత్నించండి లేదా పిన్ ఎంచుకోండి.',permission:'మైక్రోఫోన్ అనుమతి ఇవ్వండి లేదా పిన్ ఎంచుకోండి.',account_error:'ఎనిమిది అంకెల ఖాతా సంఖ్య ఇవ్వండి.',consent_error:'మొదట ప్రయోగాత్మక వాయిస్ తనిఖీకి అంగీకరించండి.',ready:'కోడ్ విని మీ వాయిస్ రికార్డ్ చేయండి.',locked:'వాయిస్ ప్రవేశం ఆగింది. పదిహేను నిమిషాల తరువాత ప్రయత్నించండి లేదా పిన్ ఎంచుకోండి.',cancelled:'రికార్డింగ్ ఆగింది. సిద్ధంగా ఉన్నప్పుడు మళ్లీ మొదలుపెట్టండి。'}
 };
 let challenge,job=0,busy=false,capture,stream,chunks=[],timer,watch,controller,audioController,player,audioURL;
 const locale=()=>packs[$('accountLanguage').value]?$('accountLanguage').value:'en-IN',w=()=>packs[locale()];
 const message=text=>$('voiceLoginStatus').textContent=text;
 function render(){
  const x=w(),active=capture?.state==='recording';
  for(const [id,key] of Object.entries({voiceLoginNotice:'notice',voiceLoginConsentText:'consent',voiceAccountLabel:'account',voiceLoginStart:'start',voiceLoginHear:'hear',voiceLoginInstructions:'instructions'}))$(id).textContent=x[key];
  $('voiceLoginRecord').textContent=active?x.stop:x.record;
  $('voiceLoginChallenge').hidden=!challenge;$('voiceLoginCode').textContent=challenge?.code?.split('').join('  ')||'';
  $('voiceLoginAttempts').textContent=challenge?x.attempts+challenge.attempts_remaining:'';
  $('voiceLoginStart').disabled=Boolean(busy||active||!$('voiceLoginConsent').checked);
  $('voiceLoginRecord').disabled=Boolean(busy||!challenge||!$('voiceLoginConsent').checked||challenge.locked);
  $('voiceLoginHear').disabled=Boolean(busy||active||!challenge);
  $('voiceAccountNumber').disabled=Boolean(busy||active);
 }
 function stopAudio(){audioController?.abort();audioController=undefined;player?.pause();player=undefined;if(audioURL)URL.revokeObjectURL(audioURL);audioURL=undefined;}
 function cancel(){job++;controller?.abort();controller=undefined;clearTimeout(timer);watch?.();watch=undefined;stopAudio();
  if(capture){capture.ondataavailable=capture.onstop=null;if(capture.state==='recording')capture.stop();capture=undefined;}
  stream?.getTracks().forEach(t=>t.stop());stream=undefined;chunks=[];busy=false;challenge=undefined;render();
 }
 async function post(path,data){const c=new AbortController();controller=c;const deadline=setTimeout(()=>c.abort(),90000);
  try{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({consent:$('voiceLoginConsent').checked,notice,...data}),signal:c.signal});const result=await r.json();if(!r.ok){const e=new Error('Voice request failed');e.status=r.status;throw e;}return result;}finally{clearTimeout(deadline);if(controller===c)controller=undefined;}
 }
 async function hear(){
  if(!challenge||busy)return;stopAudio();const current=job;audioController=new AbortController();
  try{const r=await fetch('/api/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:challenge.code.split('').join(', '),language:locale()}),signal:audioController.signal});if(!r.ok)throw Error('speech');const blob=await r.blob();if(current!==job)return;audioURL=URL.createObjectURL(blob);player=new Audio(audioURL);await player.play();}catch(_){if(current===job)message(w().ready);}
 }
 async function start(){
  if(busy)return;
  if(!$('voiceLoginConsent').checked){message(w().consent_error);return;}
  const number=$('voiceAccountNumber').value.trim().replace(/[०-९০-৯౦-౯]/g,c=>String(c.charCodeAt(0)-(c>='౦'?'౦':c>='০'?'০':'०').charCodeAt(0)));
  if(!/^\d{8}$/.test(number)){message(w().account_error);return;}
  cancel();busy=true;render();const current=job;
  try{const result=await post('/api/voice-login/start',{account_number:number});if(current!==job)return;challenge=result;busy=false;render();message(w().ready);hear();}
  catch(e){if(current===job){busy=false;render();message(e.status===429?w().locked:w().unavailable);}}
 }
 async function submit(parts,type,current){
  busy=true;render();message(w().working);
  try{
   const blob=new Blob(parts,{type});if(!blob.size||blob.size>3*1024*1024)throw Error('audio');
   const recording=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
   if(current!==job||!$('voiceLoginConsent').checked)return;
   const result=await post('/api/voice-login/verify',{challenge_id:challenge.challenge_id,recording,language:locale()});
   if(current!==job)return;
   if(result.authenticated&&result.account?.signed_in){cancel();window.saatiAcceptVoiceLogin(result.account);return;}
   challenge={...challenge,...result};busy=false;render();message(result.locked?w().locked:w().failed);
  }catch(e){if(current===job){busy=false;if(e.status===409)challenge=undefined;if(e.status===429&&challenge)challenge.locked=true;render();message(e.status===429?w().locked:e.status===422?w().failed:w().unavailable);}}
 }
 async function record(){
  if(capture?.state==='recording'){capture.stop();return;}
  if(busy||!challenge||challenge.locked||!$('voiceLoginConsent').checked)return;
  stopAudio();busy=true;render();const current=job;
  try{
   const acquired=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
   if(current!==job||!$('voiceLoginConsent').checked){acquired.getTracks().forEach(t=>t.stop());return;}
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
 $('voiceLoginConsent').onchange=()=>{if(!$('voiceLoginConsent').checked)cancel();render();};
 $('voiceAccountNumber').oninput=()=>{if(challenge)cancel();};
 $('accountLanguage').addEventListener('change',()=>{cancel();render();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();message(w().cancelled);}});
 window.addEventListener('pagehide',cancel);
 window.saatiVoiceLogin={cancel,render};render();
})();

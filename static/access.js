'use strict';
// Spoken content check only: no claim of biometric identity or secure account login.
window.saatiAccess = new Promise(resolve => {
  const $ = id => document.getElementById(id);
  const copy = {
    'en-IN': {
      title:'First, repeat a short code', intro:'Hello, I’m Saathi. Listen to the four digits, then say each digit back.',
      hear:'Hear the code', mic:'Repeat the code', waiting:'Listen to the code, then tap the microphone.',
      listening:'Listening. Say each digit once.', left:'Attempts remaining: ',
      mismatch:'That did not match. Please listen and try again.', unclear:'I could not understand four digits. Please try again.',
      locked:'Three attempts were unsuccessful. Access is paused for 15 minutes. Refresh after the wait to try again.',
      expired:'That code expired. Listen to the new code.', failed:'Could not connect. Please try again.',
      permission:'Please allow microphone access, then try again. This did not use an attempt.',
      unsupported:'Speech recognition is unavailable in this browser or language. Please try a supported Chrome or Edge browser.',
      retry:'Try again', privacy:'Tap the microphone to repeat the code. Your browser’s speech service may process audio online.',
      note:'This checks the repeated code. It does not establish your identity.',
      success:'The code matched. You can continue.', prefix:'Repeat these digits: '
    },
    'hi-IN': {
      title:'पहले एक छोटा कोड दोहराएँ', intro:'नमस्ते, मैं साथी हूँ। चार अंक सुनें, फिर एक एक अंक दोहराएँ।',
      hear:'कोड सुनें', mic:'कोड दोहराएँ', waiting:'कोड सुनें, फिर माइक्रोफ़ोन दबाएँ।',
      listening:'अब एक एक अंक बोलें।', left:'बचे हुए प्रयास: ',
      mismatch:'अंक मेल नहीं खाते। सुनें और फिर कोशिश करें।', unclear:'चार अंक समझ नहीं आए। फिर कोशिश करें।',
      locked:'तीनों प्रयास सफल नहीं हुए। पंद्रह मिनट तक आगे नहीं बढ़ सकते। उसके बाद पेज फिर खोलें।',
      expired:'कोड का समय खत्म हुआ। नया कोड सुनें।', failed:'कनेक्शन नहीं हुआ। फिर कोशिश करें।',
      permission:'माइक्रोफ़ोन की अनुमति दें। इससे कोई प्रयास कम नहीं हुआ।',
      unsupported:'इस ब्राउज़र या भाषा में आवाज़ पहचान उपलब्ध नहीं है। क्रोम या एज में कोशिश करें।',
      retry:'फिर कोशिश करें', privacy:'कोड बोलने के लिए माइक्रोफ़ोन दबाएँ। ब्राउज़र की सेवा आवाज़ को ऑनलाइन संसाधित कर सकती है।',
      note:'इससे बोले गए कोड की जाँच होती है। आपकी पहचान की पुष्टि नहीं होती।',
      success:'कोड सही है। अब आगे बढ़ें।', prefix:'ये अंक दोहराएँ: '
    },
    'as-IN': {
      title:'প্ৰথমে এটা সৰু কোড পুনৰ কওক', intro:'নমস্কাৰ, মই সাথী। চাৰিটা অংক শুনক, তাৰ পাছত এটা এটা অংক পুনৰ কওক।',
      hear:'কোড শুনক', mic:'কোড পুনৰ কওক', waiting:'কোড শুনক, তাৰ পাছত মাইক্ৰ’ফোন টিপক।',
      listening:'এতিয়া এটা এটা অংক কওক।', left:'বাকী চেষ্টা: ',
      mismatch:'অংক মিলা নাই। শুনি আকৌ চেষ্টা কৰক।', unclear:'চাৰিটা অংক বুজিব পৰা নগ’ল। আকৌ চেষ্টা কৰক।',
      locked:'তিনিওটা চেষ্টা সফল নহ’ল। পোন্ধৰ মিনিট আগবাঢ়িব নোৱাৰিব। তাৰ পাছত পৃষ্ঠা আকৌ খোলক।',
      expired:'কোডৰ সময় শেষ হ’ল। নতুন কোড শুনক।', failed:'সংযোগ নহ’ল। আকৌ চেষ্টা কৰক।',
      permission:'মাইক্ৰ’ফোনৰ অনুমতি দিয়ক। এইবাৰ চেষ্টা কমোৱা হোৱা নাই।',
      unsupported:'এই ব্ৰাউজাৰ বা ভাষাত মাত চিনাক্তকৰণ উপলব্ধ নহয়। ক্ৰোম বা এজ ব্যৱহাৰ কৰক।',
      retry:'আকৌ চেষ্টা কৰক', privacy:'কোড ক’বলৈ মাইক্ৰ’ফোন টিপক। ব্ৰাউজাৰৰ সেৱাই মাত অনলাইনত প্ৰক্ৰিয়া কৰিব পাৰে।',
      note:'ইয়াত পুনৰ কোৱা কোড পৰীক্ষা কৰা হয়। পৰিচয় নিশ্চিত কৰা নহয়।',
      success:'কোড মিলিছে। এতিয়া আগবাঢ়িব পাৰে।', prefix:'এই অংকবোৰ পুনৰ কওক: '
    },
    'te-IN': {
      title:'ముందుగా చిన్న కోడ్ మళ్లీ చెప్పండి', intro:'నమస్కారం, నేను సాథి. నాలుగు అంకెలు వినండి. తర్వాత ఒక్కో అంకెను మళ్లీ చెప్పండి.',
      hear:'కోడ్ వినండి', mic:'కోడ్ మళ్లీ చెప్పండి', waiting:'కోడ్ విని మైక్రోఫోన్ నొక్కండి.',
      listening:'ఇప్పుడు ఒక్కో అంకెను చెప్పండి.', left:'మిగిలిన ప్రయత్నాలు: ',
      mismatch:'అంకెలు సరిపోలేదు. విని మళ్లీ ప్రయత్నించండి.', unclear:'నాలుగు అంకెలు అర్థం కాలేదు. మళ్లీ ప్రయత్నించండి.',
      locked:'మూడు ప్రయత్నాలు విఫలమయ్యాయి. పదిహేను నిమిషాల పాటు ముందుకు వెళ్లలేరు. తర్వాత పేజీని మళ్లీ తెరవండి.',
      expired:'కోడ్ గడువు ముగిసింది. కొత్త కోడ్ వినండి.', failed:'కనెక్ట్ కాలేదు. మళ్లీ ప్రయత్నించండి.',
      permission:'మైక్రోఫోన్ అనుమతి ఇవ్వండి. ఈసారి ప్రయత్నం తగ్గలేదు.',
      unsupported:'ఈ బ్రౌజర్ లేదా భాషలో మాటల గుర్తింపు అందుబాటులో లేదు. క్రోమ్ లేదా ఎడ్జ్‌లో ప్రయత్నించండి.',
      retry:'మళ్లీ ప్రయత్నించండి', privacy:'కోడ్ చెప్పడానికి మైక్రోఫోన్ నొక్కండి. బ్రౌజర్ సేవ మీ మాటలను ఆన్‌లైన్‌లో ప్రాసెస్ చేయవచ్చు.',
      note:'ఇది మళ్లీ చెప్పిన కోడ్‌ను తనిఖీ చేస్తుంది. మీ గుర్తింపును నిర్ధారించదు.',
      success:'కోడ్ సరిపోయింది. ఇప్పుడు ముందుకు వెళ్లవచ్చు.', prefix:'ఈ అంకెలను మళ్లీ చెప్పండి: '
    }
  };
  const recordingCopy={
    'en-IN':{stop:'Stop and check',checking:'Checking your recording…',heard:'Saathi heard: ',short:'Please record for at least two seconds and say each digit clearly.',preparing:'Allow microphone access to record the code.',unavailable:'Microphone recording is unavailable in this browser. Please check microphone permission or try Chrome or Safari.'},
    'hi-IN':{stop:'रोकें और जाँचें',checking:'आपकी रिकॉर्डिंग की जाँच हो रही है…',heard:'साथी ने सुना: ',short:'कम से कम दो सेकंड रिकॉर्ड करें और हर अंक साफ बोलें।',preparing:'कोड रिकॉर्ड करने के लिए माइक्रोफ़ोन की अनुमति दें।',unavailable:'इस ब्राउज़र में रिकॉर्डिंग उपलब्ध नहीं है। माइक्रोफ़ोन की अनुमति जाँचें या क्रोम या सफारी में खोलें।'},
    'as-IN':{stop:'বন্ধ কৰি পৰীক্ষা কৰক',checking:'আপোনাৰ ৰেকৰ্ডিং পৰীক্ষা কৰা হৈছে…',heard:'সাথীয়ে শুনিলে: ',short:'অন্ততঃ দুই ছেকেণ্ড ৰেকৰ্ড কৰি প্ৰতিটো অংক স্পষ্টকৈ কওক।',preparing:'কোড ৰেকৰ্ড কৰিবলৈ মাইক্ৰ’ফোনৰ অনুমতি দিয়ক।',unavailable:'এই ব্ৰাউজাৰত ৰেকৰ্ডিং উপলব্ধ নহয়। মাইক্ৰ’ফোনৰ অনুমতি পৰীক্ষা কৰক বা ক্ৰোম বা ছাফাৰী ব্যৱহাৰ কৰক।'},
    'te-IN':{stop:'ఆపి తనిఖీ చేయండి',checking:'మీ రికార్డింగ్‌ను తనిఖీ చేస్తున్నాము…',heard:'సాథి విన్నది: ',short:'కనీసం రెండు సెకన్లు రికార్డ్ చేసి ఒక్కో అంకెను స్పష్టంగా చెప్పండి.',preparing:'కోడ్ రికార్డ్ చేయడానికి మైక్రోఫోన్ అనుమతి ఇవ్వండి.',unavailable:'ఈ బ్రౌజర్‌లో రికార్డింగ్ అందుబాటులో లేదు. మైక్రోఫోన్ అనుమతి తనిఖీ చేయండి లేదా క్రోమ్ లేదా సఫారీలో తెరవండి.'}
  };
  for(const [language,labels] of Object.entries(recordingCopy))Object.assign(copy[language],labels);
  copy['hi-IN'].intro='चार अंक सुनिए। फिर मेरा कोड है कहकर हर अंक अलग और साफ़ बोलिए।';
  const recordingErrors={
    'en-IN':'That recording could not be checked. No attempt was used. Tap Repeat the code to make a fresh recording.',
    'hi-IN':'रिकॉर्डिंग की जाँच नहीं हो पाई। कोई प्रयास कम नहीं हुआ। नई रिकॉर्डिंग के लिए कोड दोहराएँ दबाएँ।',
    'as-IN':'ৰেকৰ্ডিং পৰীক্ষা কৰিব পৰা নগ’ল। চেষ্টা কমোৱা নাই। নতুনকৈ ৰেকৰ্ড কৰিবলৈ কোড পুনৰ কওক টিপক।',
    'te-IN':'రికార్డింగ్‌ను తనిఖీ చేయలేకపోయాను. ప్రయత్నం తగ్గలేదు. కొత్తగా రికార్డ్ చేయడానికి కోడ్ మళ్లీ చెప్పండి నొక్కండి.'
  };
  copy['en-IN'].privacy='Tap the microphone and say the four digits. Checking starts automatically after a short pause; Stop and check is also available. The recording is processed on this server and discarded afterward.';
  copy['hi-IN'].privacy='माइक्रोफ़ोन दबाकर चार अंक बोलें। थोड़ा रुकने पर जाँच अपने आप शुरू होगी। ज़रूरत हो तो रोकें और जाँचें दबाएँ। रिकॉर्डिंग इसी सर्वर पर जाँच के बाद हटा दी जाती है।';
  copy['as-IN'].privacy='মাইক্ৰ’ফোন টিপি চাৰিটা অংক কওক। অলপ ৰ’লে নিজে পৰীক্ষা আৰম্ভ হ’ব। প্ৰয়োজন হ’লে বন্ধ কৰি পৰীক্ষা কৰক টিপক। ৰেকৰ্ডিং পৰীক্ষাৰ পাছত আঁতৰোৱা হয়।';
  copy['te-IN'].privacy='మైక్రోఫోన్ నొక్కి నాలుగు అంకెలు చెప్పండి. కొద్దిసేపు ఆగితే తనిఖీ స్వయంగా మొదలవుతుంది. అవసరమైతే ఆపి తనిఖీ చేయండి నొక్కండి. తనిఖీ తర్వాత రికార్డింగ్ తొలగిస్తారు.';
  const optionalCopy={
    'en-IN':{choiceTitle:'How would you like to continue?',choiceIntro:'Your PIN is verified. You can use Saathi without speaking. The spoken code is optional.',skip:'Continue with PIN only',voice:'Try the optional spoken code',continuing:'Opening your workspace…',choiceFailed:'Could not continue. Please try again.',voiceLocked:'The optional voice check is paused for 15 minutes. You can still continue with your PIN.'},
    'hi-IN':{choiceTitle:'कैसे आगे बढ़ना चाहेंगे?',choiceIntro:'आपके पिन की पुष्टि हो गई है। बिना बोले भी साथी इस्तेमाल कर सकते हैं। कोड बोलना वैकल्पिक है।',skip:'केवल पिन से आगे बढ़ें',voice:'वैकल्पिक कोड बोलकर देखें',continuing:'आपका काम का पेज खोल रही हूँ…',choiceFailed:'आगे नहीं बढ़ पाए। फिर कोशिश करें।',voiceLocked:'आवाज़ की वैकल्पिक जाँच पंद्रह मिनट के लिए रुकी है। पिन से आगे बढ़ सकते हैं।'},
    'as-IN':{choiceTitle:'কেনেকৈ আগবাঢ়িব বিচাৰে?',choiceIntro:'আপোনাৰ পিন নিশ্চিত হৈছে। কথা নোকোৱাকৈও সাথী ব্যৱহাৰ কৰিব পাৰে। কোড কোৱা ঐচ্ছিক।',skip:'কেৱল পিনৰে আগবাঢ়ক',voice:'ঐচ্ছিক কোড কৈ চাওক',continuing:'আপোনাৰ কৰ্মস্থান খুলি আছোঁ…',choiceFailed:'আগবাঢ়িব পৰা নগ’ল। আকৌ চেষ্টা কৰক।',voiceLocked:'ঐচ্ছিক মাতৰ পৰীক্ষা পোন্ধৰ মিনিটৰ বাবে বন্ধ। পিনৰে আগবাঢ়িব পাৰে।'},
    'te-IN':{choiceTitle:'ఎలా కొనసాగాలనుకుంటున్నారు?',choiceIntro:'మీ పిన్ నిర్ధారించబడింది. మాట్లాడకుండానే సాథీని ఉపయోగించవచ్చు. కోడ్ చెప్పడం ఐచ్ఛికం.',skip:'పిన్‌తో మాత్రమే కొనసాగండి',voice:'ఐచ్ఛిక వాయిస్ కోడ్ ప్రయత్నించండి',continuing:'మీ కార్యస్థలం తెరుస్తున్నాను…',choiceFailed:'కొనసాగలేకపోయాము. మళ్లీ ప్రయత్నించండి.',voiceLocked:'ఐచ్ఛిక వాయిస్ తనిఖీ పదిహేను నిమిషాలు ఆగింది. పిన్‌తో కొనసాగవచ్చు.'}
  };
  for(const [locale,labels] of Object.entries(optionalCopy))Object.assign(copy[locale],labels,{locked:labels.voiceLocked});
  const digits = {
    'en-IN':['zero','one','two','three','four','five','six','seven','eight','nine'],
    'hi-IN':['जीरो','एक','दो','तीन','चार','पाँच','छह','सात','आठ','नौ'],
    'as-IN':['শূন্য','এক','দুই','তিনি','চাৰি','পাঁচ','ছয়','সাত','আঠ','ন'],
    'te-IN':['సున్నా','ఒకటి','రెండు','మూడు','నాలుగు','ఐదు','ఆరు','ఏడు','ఎనిమిది','తొమ్మిది']
  };
  let current, busy=false, audio, audioURL, version=0, timer, pending, requestController, cancelSpeech;
  let researchVoice=false, capture, captureStream, captureChunks=[], captureStarted=0, cancelCapture, submitting=false, checking=false, checkJob=0, checkController;
  let stopSpeechWatch,voiceChosen=false,continuing=false,voiceDevice=false;
  const selectedLocale = () => $('accessLanguage').value;
  const language = () => copy[selectedLocale()] ? selectedLocale() : 'en-IN';
  const words = () => copy[language()];
  const nonce = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const blobText=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
  async function finishCapture(){
    stopSpeechWatch?.();stopSpeechWatch=undefined;
    const recorder=capture, stream=captureStream;capture=undefined;captureStream=undefined;
    if(!recorder){stream?.getTracks().forEach(x=>x.stop());throw new Error('No recording');}
    const parts=captureChunks;captureChunks=[];let deadline;
    try{
      const blob=await new Promise((resolve,reject)=>{
        cancelCapture=()=>reject(new DOMException('Cancelled','AbortError'));
        deadline=setTimeout(()=>reject(new Error('Recording did not finish')),5000);
        recorder.onstop=()=>resolve(new Blob(parts,{type:recorder.mimeType}));
        recorder.onerror=()=>reject(new Error('Recording failed'));
        if(recorder.state==='recording')recorder.stop();else resolve(new Blob(parts,{type:recorder.mimeType}));
      });
      if(!blob.size||blob.size>3*1024*1024)throw new Error('Invalid recording');
      return await blobText(blob);
    }finally{clearTimeout(deadline);cancelCapture=undefined;stream?.getTracks().forEach(x=>x.stop());}
  }
  function stop() {
    continuing=false;
    stopSpeechWatch?.();stopSpeechWatch=undefined;
    checkJob++;checking=false;checkController?.abort();checkController=undefined;
    version++; cancelCapture?.();cancelCapture=undefined;submitting=false; clearTimeout(timer); requestController?.abort(); requestController=undefined;
    cancelSpeech?.(); cancelSpeech=undefined;
    if(capture){capture.ondataavailable=capture.onstop=null;if(capture.state==='recording')capture.stop();capture=undefined;}
    captureStream?.getTracks().forEach(x=>x.stop());captureStream=undefined;captureChunks=[];
    audio?.pause(); audio=undefined;
    if(audioURL) URL.revokeObjectURL(audioURL); audioURL=undefined;
    $('accessMic').classList.remove('spoken-highlight'); busy=false;
  }
  function render(message='') {
    const w=words();
    $('accessTitle').textContent=voiceChosen?w.title:w.choiceTitle; $('accessIntro').textContent=voiceChosen?w.intro:w.choiceIntro;
    $('accessVoicePanel').hidden=!voiceChosen;$('accessSkip').textContent=w.skip;$('accessSkip').disabled=continuing;
    if(voiceDevice){$('accessSkip').textContent=({'hi-IN':'पिन से प्रवेश करें','as-IN':'পিনৰে প্ৰৱেশ কৰক','te-IN':'పిన్‌తో ప్రవేశించండి'})[language()]||'Use PIN sign-in instead';}
    $('accessVoice').textContent=w.voice;$('accessVoice').hidden=voiceChosen;$('accessVoice').disabled=continuing;
    const recording=capture?.state==='recording';
    $('accessHear').textContent='🔊 '+w.hear; $('accessMic').textContent=recording?'⏹ '+w.stop:'🎤 '+w.mic;
    $('status').textContent=voiceChosen?(current?.locked?'Saathi · optional voice paused':'Saathi · optional code'):'Saathi · PIN verified';
    $('accessPrivacy').textContent=w.privacy; $('accessNote').textContent=w.note;
    $('accessCode').textContent=current?.code ? [...current.code].join('  ') : '';
    $('accessAttempts').textContent=w.left+(current?.attempts_remaining??3);
    $('accessMessage').textContent=current?.locked ? w.locked : message;
    $('accessHear').disabled=busy||!current?.code||current?.locked;
    $('accessMic').disabled=(busy&&!recording)||!current?.code||current?.locked||!!pending;
    $('accessLanguage').disabled=busy||!!pending||continuing;
    $('accessRetry').hidden=!pending&&!(!current&&!busy);
    $('accessRetry').disabled=busy||checking;
    $('accessRetry').textContent=w.retry;
  }
  async function post(path, body, controller=new AbortController()) {
    const deadline=setTimeout(()=>controller.abort(),90000);
    try {
      const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
      if(!response.ok){
        const error=new Error('Code request failed');error.status=response.status;
        try{error.reason=(await response.json()).reason;}catch(_){}
        throw error;
      }
      return await response.json();
    } finally { clearTimeout(deadline); }
  }
  async function say(text) {
    if(current?.locked && !text) return;
    const v=version; busy=true; render($('accessMessage').textContent);
    try {
      requestController=new AbortController();
      timer=setTimeout(()=>requestController?.abort(),20000);
      const response=await fetch('/api/speech',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({text,language:language()}),signal:requestController.signal});
      if(!response.ok) throw new Error('Speech failed');
      const clip=await response.blob(); if(v!==version)return;
      clearTimeout(timer);
      audioURL=URL.createObjectURL(clip); audio=new Audio(audioURL);
      window.saatiFlower?.track(audio,clip);
      await new Promise((done,fail)=>{
        cancelSpeech=()=>fail(new DOMException('Cancelled','AbortError'));
        timer=setTimeout(()=>fail(new Error('Audio timed out')),30000);
        audio.onended=done; audio.onerror=fail; audio.play().catch(fail);
      });
    } catch(error) { if(v===version) $('accessMessage').textContent=words().waiting; }
    finally { if(v===version){clearTimeout(timer);cancelSpeech=undefined;busy=false; render($('accessMessage').textContent);} }
  }
  const prompt = () => words().prefix+[...current.code].map(d=>digits[language()][Number(d)]).join(', ');
  async function start(message='') {
    stop(); voiceChosen=true;current=undefined; busy=true; $('accessHeard').textContent=''; render(message);const v=version;
    try {
      requestController=new AbortController();const result=await post('/api/access/start',{},requestController);if(v!==version)return;current=result;busy=false;
      if(current.verified) return unlock();
      render(message||words().waiting);
      if(current.locked) await say(words().locked);
      else await say((message?message+' ':'')+words().intro+' '+prompt());
    } catch(error) { if(v===version){busy=false;render(words().failed);} }
  }
  function unlock() {
    stop(); $('accessGate').hidden=true; document.body.classList.remove('access-pending');
    if(current.access_expires_at) setTimeout(()=>window.location.reload(),Math.max(0,current.access_expires_at*1000-Date.now()));
    resolve(selectedLocale());
  }
  async function check() {
    if(checking||!pending)return;
    checking=true;
    const v=version, job=++checkJob;
    busy=true; render(words().checking);
    try {
      const recording=pending.recording;
      checkController=new AbortController();
      const result=await post('/api/access/recording',pending,checkController);
      if(v!==version)return;
      if(result.heard_text)$('accessHeard').textContent=words().heard+result.heard_text;
      pending=undefined; current={...current,...result};
      if(result.verified){
        if(researchVoice){
          try{
            if(!recording)throw new Error('No local recording');
            const assessment=await post('/api/speaker/check',{recording});if(v!==version)return;
            $('speakerAssessment').textContent='Voice similarity: '+assessment.similarity.toFixed(3)+'. No validated match threshold. Your account PIN provides sign-in.';
          }catch(error){if(v!==version)return;$('speakerAssessment').textContent='Voice comparison was unavailable. Your PIN was verified; no voice match is claimed.';}
        }
        if(v!==version)return;return unlock();
      }
      busy=false;
      if(result.reason==='expired'||result.reason==='stale_challenge') return start(words().expired);
      const message=result.locked?words().locked:words()[result.reason==='unclear'?'unclear':'mismatch'];
      render(message);
      await say(message+(result.locked?'':' '+prompt()));
    } catch(error) {
      if(v!==version)return;
      busy=false;
      // A rejected/undecodable clip cannot be repaired by resending its bytes.
      // Network uncertainty keeps the same request ID for an idempotent retry.
      if(error.status===422||error.status===503){
        pending=undefined;
        render(recordingErrors[language()]);
        await say(recordingErrors[language()]);
      }else render(words().failed);
    }finally{
      if(job===checkJob){
        checking=false;checkController=undefined;
        if(v===version)render($('accessMessage').textContent);
      }
    }
  }
  async function submitRecording(){
    if(submitting||!capture)return;
    submitting=true;clearTimeout(timer);const v=version;
    const challenge_id=current.challenge_id;
    try{
      const duration=Date.now()-captureStarted;
      const promise=finishCapture();render(words().checking);
      const recording=await promise;
      if(v!==version)return;
      stop();
      if(duration<1200){render(words().short);return;}
      pending={challenge_id,recording,language:language(),request_id:nonce()};
      check();
    }catch(error){if(v===version){stop();render(words().failed);}}
  }
  async function listen(){
    if(capture?.state==='recording')return submitRecording();
    if(busy||current?.locked||!current?.code)return;
    if(pending)return check();
    if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia){render(words().unavailable);return;}
    stop();busy=true;const v=version;render(words().preparing);$('accessHeard').textContent='';
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
      if(v!==version){stream.getTracks().forEach(x=>x.stop());return;}
      captureStream=stream;captureChunks=[];const chunks=captureChunks;
      const types=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
      const mimeType=types.find(type=>MediaRecorder.isTypeSupported(type));
      capture=new MediaRecorder(stream,mimeType?{mimeType}:{});
      capture.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
      capture.onerror=()=>{if(v===version){stop();render(words().failed);}};
      capture.onstop=()=>{if(v===version&&!submitting)submitRecording();};
      captureStarted=Date.now();capture.start();render(words().listening);
      stopSpeechWatch=window.saatiWatchSpeechEnd?.(stream,()=>{
        if(v===version&&capture?.state==='recording'&&!submitting)submitRecording();
      });
      $('accessMic').classList.add('spoken-highlight');timer=setTimeout(submitRecording,10000);
    }catch(error){if(v===version){stop();render(words().permission);}}
  }
  async function continueWithPin(){
    if(continuing)return;
    if(voiceDevice){stop();await post('/api/account/logout',{});window.location.assign('/');return;}
    stop();pending=undefined;continuing=true;render();$('accessChoiceMessage').textContent=words().continuing;
    const v=version;
    try{
      requestController=new AbortController();
      const result=await post('/api/access/continue',{},requestController);
      if(v!==version)return;
      if(!result.verified)throw new Error('No access grant');
      current=result;$('speakerAssessment').textContent='';unlock();
    }catch(error){if(v===version){continuing=false;render();$('accessChoiceMessage').textContent=words().choiceFailed;}}
  }
  $('accessSkip').onclick=continueWithPin;
  $('accessVoice').onclick=()=>{if(!continuing)start();};
  window.saatiAccessGuide=()=>{
    if(cancelSpeech){stop();render();return;}
    if(!busy&&!continuing)say(voiceChosen&&current?.code&&!current.locked?prompt():$('accessTitle').textContent+' '+$('accessIntro').textContent);
  };
  $('accessHear').onclick=()=>{stop();say(prompt());};
  $('accessMic').onclick=listen;
  $('accessRetry').onclick=()=>pending?check():start();
  $('accessLanguage').onchange=()=>{window.saatiSelectLanguage?.(selectedLocale());stop();render(voiceChosen?words().waiting:'');if(voiceChosen&&current?.code&&!current.locked)say(words().intro+' '+prompt());};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render(words().waiting);}});
  window.addEventListener('pagehide',stop);
  (window.saatiAccountReady||Promise.resolve()).then(async info=>{
    if(window.saatiOpeningDone)await window.saatiOpeningDone;
    researchVoice=!!info?.voice_enrolled;voiceDevice=info?.entry_path==='voice_device';
    // Read an existing grant; do not start a challenge, play audio or request a microphone.
    try{const response=await fetch('/api/access');if(!response.ok)throw new Error('Sign in first');current=await response.json();if(current.verified)return unlock();if(info?.entry_path==='voice_experimental'){await post('/api/account/logout',{});window.location.assign('/');return;}if(voiceDevice)return start();render();}
    catch(_){render();}
  });
});

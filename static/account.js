'use strict';
window.saatiAccountReady = new Promise(resolve => {
  const $=id=>document.getElementById(id);
  const labels={
    'en-IN':{register:'Create account with a PIN',login:'Sign in with a PIN',record:'Record a voice sample',stop:'Stop recording',save:'Enroll three samples',clear:'Clear samples',compare:'Compare one fresh sample',remove:'Remove my voice profile',next:'Continue with my PIN',hear:'Hear account guidance',enrollHear:'Hear enrollment information',consent:'I agree to local experimental voice comparison. Three recordings will be processed on this server and discarded after processing. With an enrolled profile, later code recordings are also compared locally. An encrypted voice profile is kept for up to 30 days. I can remove it here at any time. No recordings are sent to an AI service or used to train a model.'},
    'hi-IN':{register:'पिन से नया खाता बनाएं',login:'पिन से साइन इन करें',record:'आवाज़ का नमूना रिकॉर्ड करें',stop:'रिकॉर्डिंग रोकें',save:'तीन नमूने दर्ज करें',clear:'नमूने हटाएं',compare:'नए नमूने की तुलना करें',remove:'मेरी आवाज़ की प्रोफ़ाइल हटाएं',next:'पिन के साथ आगे बढ़ें',hear:'खाते के निर्देश सुनें',enrollHear:'आवाज़ दर्ज करने की जानकारी सुनें',consent:'मैं स्थानीय प्रयोगात्मक आवाज़ तुलना की अनुमति देती या देता हूँ। तीन रिकॉर्डिंग इस सर्वर पर संसाधित होंगी और बाद में हटा दी जाएंगी। प्रोफ़ाइल होने पर आगे बोले गए कोड की रिकॉर्डिंग की भी स्थानीय तुलना होगी। सुरक्षित एन्क्रिप्टेड आवाज़ प्रोफ़ाइल अधिकतम तीस दिन रहेगी। मैं इसे यहाँ कभी भी हटा सकती या सकता हूँ। रिकॉर्डिंग किसी एआई सेवा को नहीं भेजी जाएगी और मॉडल प्रशिक्षण में इस्तेमाल नहीं होगी।'},
    'as-IN':{register:'পিনৰে নতুন একাউণ্ট খোলক',login:'পিনৰে প্ৰৱেশ কৰক',record:'মাতৰ নমুনা ৰেকৰ্ড কৰক',stop:'ৰেকৰ্ডিং বন্ধ কৰক',save:'তিনিটা নমুনা পঞ্জীয়ন কৰক',clear:'নমুনা আঁতৰাওক',compare:'নতুন নমুনা তুলনা কৰক',remove:'মোৰ মাতৰ প্ৰফাইল আঁতৰাওক',next:'পিনৰে আগবাঢ়ক',hear:'একাউণ্টৰ নিৰ্দেশনা শুনক',enrollHear:'মাত পঞ্জীয়নৰ তথ্য শুনক',consent:'মই স্থানীয় পৰীক্ষামূলক মাতৰ তুলনাত সন্মতি দিছোঁ। তিনিটা ৰেকৰ্ডিং এই চাৰ্ভাৰত প্ৰক্ৰিয়া কৰি তাৰ পাছত আঁতৰোৱা হ’ব। প্ৰফাইল থাকিলে পাছৰ কোডৰ ৰেকৰ্ডিং স্থানীয়ভাৱে তুলনা কৰা হ’ব। সুৰক্ষিত এনক্ৰিপ্টেড মাতৰ প্ৰফাইল সৰ্বাধিক ত্ৰিশ দিন ৰখা হ’ব। মই ইয়াত যিকোনো সময়তে ইয়াক আঁতৰাব পাৰিম। ৰেকৰ্ডিং কোনো এআই সেৱালৈ পঠোৱা বা মডেল প্ৰশিক্ষণত ব্যৱহাৰ কৰা নহ’ব।'},
    'te-IN':{register:'పిన్తో కొత్త ఖాతా సృష్టించండి',login:'పిన్తో సైన్ ఇన్ చేయండి',record:'వాయిస్ నమూనా రికార్డ్ చేయండి',stop:'రికార్డింగ్ ఆపండి',save:'మూడు నమూనాలు నమోదు చేయండి',clear:'నమూనాలు తొలగించండి',compare:'కొత్త నమూనాతో పోల్చండి',remove:'నా వాయిస్ ప్రొఫైల్ తొలగించండి',next:'పిన్తో కొనసాగండి',hear:'ఖాతా సూచనలు వినండి',enrollHear:'వాయిస్ నమోదు సమాచారం వినండి',consent:'స్థానిక ప్రయోగాత్మక వాయిస్ పోలికకు నేను అంగీకరిస్తున్నాను. మూడు రికార్డింగ్‌లు ఈ సర్వర్‌లో ప్రాసెస్ చేసి తర్వాత తొలగిస్తారు. ప్రొఫైల్ ఉంటే తర్వాత చెప్పే కోడ్ రికార్డింగ్‌లను కూడా స్థానికంగా పోలుస్తారు. ఎన్‌క్రిప్ట్ చేసిన వాయిస్ ప్రొఫైల్ గరిష్ఠంగా ముప్పై రోజులు ఉంటుంది. నేను ఇక్కడ ఎప్పుడైనా తొలగించవచ్చు. రికార్డింగ్‌లు ఏఐ సేవకు పంపరు లేదా మోడల్ శిక్షణకు వాడరు.'}
  };
  // Main account fields are independent of the smaller set of recorded-code languages.
  const fields={
    en:['Welcome to Saathi','Your name (optional)','Account number','Your secret PIN','Repeat your PIN'],
    hi:['साथी में आपका स्वागत है','नाम (वैकल्पिक)','खाता संख्या','आपका गुप्त पिन','पिन दोबारा लिखें'],
    as:['সাথীলৈ স্বাগতম','নাম (ঐচ্ছিক)','একাউণ্ট নম্বৰ','আপোনাৰ গোপন পিন','পিন আকৌ লিখক'],
    te:['సాథీకి స్వాగతం','పేరు (ఐచ్ఛికం)','ఖాతా సంఖ్య','మీ రహస్య పిన్','పిన్ మళ్లీ నమోదు చేయండి'],
    ta:['சாத்திக்கு வரவேற்கிறோம்','பெயர் (விருப்பம்)','கணக்கு எண்','ரகசிய பின்','பின்னை மீண்டும் உள்ளிடவும்','கணக்கை உருவாக்கு','உள்நுழை','தொடரவும்'],
    kn:['ಸಾಥಿಗೆ ಸ್ವಾಗತ','ಹೆಸರು (ಐಚ್ಛಿಕ)','ಖಾತೆ ಸಂಖ್ಯೆ','ನಿಮ್ಮ ರಹಸ್ಯ ಪಿನ್','ಮತ್ತೆ ಪಿನ್ ನಮೂದಿಸಿ','ಖಾತೆ ತೆರೆಯಿರಿ','ಲಾಗಿನ್ ಮಾಡಿ','ಮುಂದುವರಿಸಿ'],
    ml:['സാഥിയിലേക്ക് സ്വാഗതം','പേര് (നിർബന്ധമില്ല)','അക്കൗണ്ട് നമ്പർ','രഹസ്യ പിൻ','പിൻ വീണ്ടും നൽകുക','അക്കൗണ്ട് തുടങ്ങുക','ലോഗിൻ ചെയ്യുക','തുടരുക'],
    mr:['साथीमध्ये स्वागत आहे','नाव (ऐच्छिक)','खाते क्रमांक','तुमचा गुप्त पिन','पिन पुन्हा लिहा','खाते तयार करा','साइन इन करा','पुढे जा'],
    bn:['সাথীতে স্বাগতম','নাম (ঐচ্ছিক)','অ্যাকাউন্ট নম্বর','আপনার গোপন পিন','পিন আবার লিখুন','অ্যাকাউন্ট খুলুন','সাইন ইন করুন','এগিয়ে যান'],
    gu:['સાથીમાં સ્વાગત છે','નામ (વૈકલ્પિક)','ખાતા નંબર','તમારો ગુપ્ત પિન','પિન ફરી લખો','ખાતું બનાવો','સાઇન ઇન કરો','આગળ વધો'],
    pa:['ਸਾਥੀ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ','ਨਾਮ (ਵਿਕਲਪਿਕ)','ਖਾਤਾ ਨੰਬਰ','ਤੁਹਾਡਾ ਗੁਪਤ ਪਿੰਨ','ਪਿੰਨ ਦੁਬਾਰਾ ਲਿਖੋ','ਖਾਤਾ ਬਣਾਓ','ਸਾਈਨ ਇਨ ਕਰੋ','ਅੱਗੇ ਵਧੋ'],
    ur:['ساتھی میں خوش آمدید','نام (اختیاری)','اکاؤنٹ نمبر','آپ کا خفیہ پن','پن دوبارہ لکھیں','اکاؤنٹ بنائیں','سائن ان کریں','آگے بڑھیں'],
    or:['ସାଥୀକୁ ସ୍ୱାଗତ','ନାମ (ଇଚ୍ଛାଧୀନ)','ଖାତା ନମ୍ବର','ଆପଣଙ୍କ ଗୁପ୍ତ ପିନ୍','ପୁଣି ପିନ୍ ଲେଖନ୍ତୁ','ଖାତା ଖୋଲନ୍ତୁ','ସାଇନ୍ ଇନ୍ କରନ୍ତୁ','ଆଗକୁ ଯାଆନ୍ତୁ'],
    ne:['साथीमा स्वागत छ','नाम (ऐच्छिक)','खाता नम्बर','तपाईंको गोप्य पिन','पिन फेरि लेख्नुहोस्','खाता खोल्नुहोस्','साइन इन गर्नुहोस्','अगाडि बढ्नुहोस्']
  };
  let who, busy=false, stream, recorder, chunks=[], clips=[], recordingTimer, requestingMic=false, sessionTimer;
  const message=text=>{$('accountMessage').textContent=text;};
  function controls(){
    const locale=$('accountLanguage').value;
    const [title,name,number,pin,repeat,register,login,next]=fields[locale.split('-')[0]]||fields.en;
    const w=labels[locale]||{...labels['en-IN'],register:register||labels['en-IN'].register,
      login:login||labels['en-IN'].login,next:next||labels['en-IN'].next,
      hear:'Hear guidance in English',enrollHear:'Hear enrollment information in English'};
    if(!who?.signed_in)$('accountTitle').textContent=title;
    for(const [id,text] of Object.entries({nameLabel:name,numberLabel:number,pinLabel:pin,repeatLabel:repeat})){
      $(id).textContent=text;
      $(id).dir='auto';
    }
    $('status').textContent=who?.signed_in?'Saathi · PIN verified':'Saathi · sign in';
    for(const [id,key] of Object.entries({pinRegister:'register',pinLogin:'login',voiceSave:'save',voiceClear:'clear',voiceCompare:'compare',voiceRevoke:'remove',accountContinue:'next'}))$(id).textContent=w[key];
    $('voiceConsentText').textContent=w.consent;$('accountHear').textContent=$('pinForm').hidden?w.enrollHear:w.hear;
    const recording=recorder?.state==='recording';
    for(const node of document.querySelectorAll('#accountGate button, #accountGate input'))node.disabled=busy||recording||requestingMic;
    $('voiceRecord').textContent=recorder?.state==='recording'?w.stop:w.record;
    $('voiceRecord').disabled=busy||requestingMic||!$('voiceConsent').checked||clips.length>=3;
    $('voiceSave').disabled=busy||recording||requestingMic||clips.length!==3||!$('voiceConsent').checked;
    $('voiceProgress').textContent=clips.length+' of 3 separate recordings ready.';

  }
  async function post(path,body={}){
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
    const result=await response.json();if(!response.ok)throw new Error(result.error||'Please try again.');return result;
  }
  let remembered='';
  try{remembered=window.localStorage.getItem('saati-account-number')||'';}catch(_){}
  let authMode=remembered?'login':'register';
  const zeros=Array.from('०০౦೦௦൦૦੦୦۰٠᱐꯰',ch=>ch.codePointAt(0));
  const digits=window.saatiDigits=value=>Array.from(value.trim(),ch=>{
    const n=ch.codePointAt(0);
    const zero=zeros.find(start=>n>=start&&n<start+10);
    return zero===undefined?ch:String(n-zero);
  }).join('');
  function setMode(kind){
    authMode=kind;$('pinNumberRow').hidden=kind==='register';$('pinConfirmRow').hidden=kind==='login';
    $('accountNameRow').hidden=kind==='login';$('accountPin').autocomplete=kind==='register'?'new-password':'current-password';
    $('accountAuthHint').textContent=kind==='register'?'Choose four secret digits. Enter them twice to create your account.':'Enter your account number and your four-digit PIN. This device remembers only your account number.';
    controls();
  }
  async function pinAuth(kind){
    if(busy)return;
    if(kind!==authMode){setMode(kind);return;}
    const pin=digits($('accountPin').value),confirmation=digits($('accountPinConfirm').value),number=digits($('accountNumber').value);
    if(!/^[0-9]{4}$/.test(pin)){message('Enter exactly four digits for your PIN.');return;}
    if(kind==='register'&&confirmation!==pin){message('The two PIN entries do not match.');return;}
    if(kind==='login'&&!/^[0-9]{8}$/.test(number)){message('Enter the eight-digit account number given when you registered.');return;}
    busy=true;controls();message('Checking your account…');
    $('accountPin').value='';$('accountPinConfirm').value='';
    try{
      who=await post('/api/account/pin',{kind,pin,confirmation,number,name:$('accountName').value});
      try{window.localStorage.setItem('saati-account-number',who.account_number);}catch(_){}
      $('accountNumber').value=who.account_number||'';signedIn();
    }catch(error){message(error.message);}
    finally{busy=false;controls();}
  }
  function signedIn(){
    clearTimeout(sessionTimer);
    if(who.session_expires_at)sessionTimer=setTimeout(()=>window.location.assign('/'),Math.max(0,who.session_expires_at*1000-Date.now()));
    $('pinForm').hidden=true;$('speakerSetup').hidden=false;
    $('accountHear').hidden=false;
    $('accountTitle').textContent='Welcome, '+who.name;
    $('accountNumberDisplay').textContent='Your account number: '+(who.account_number||'');
    $('voiceEnrolled').textContent=who.voice_enrolled?'A voice research profile is enrolled. You can compare a new sample or remove it.':'You can enroll your voice for an experimental comparison, or continue using your PIN.';
    $('voiceRevoke').hidden=!who.voice_enrolled;
    $('voiceCompare').hidden=!who.voice_enrolled;
    message('Your PIN was verified. Voice comparison is experimental. Keep your account number for use on another device.');
    if(document.body.dataset?.hosted){
      $('localSpeaker').hidden=$('accountSettings').hidden=$('accountHear').hidden=true;
      $('voiceEnrolled').textContent='Keep this number to sign in again.';
      message('');
    }
    controls();
  }
  function stopMic(){clearTimeout(recordingTimer);stream?.getTracks().forEach(x=>x.stop());stream=undefined;}
  function forgetClips(){clips=[];chunks=[];controls();}
  async function record(){
    if(recorder?.state==='recording'){recorder.stop();return;}
    if(busy||requestingMic||!$('voiceConsent').checked||clips.length>=3)return;
    requestingMic=true;controls();
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
      if(document.hidden||!$('voiceConsent').checked){stopMic();return;}
      const types=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
      const mimeType=types.find(x=>MediaRecorder.isTypeSupported(x));
      recorder=new MediaRecorder(stream,mimeType?{mimeType}:{});chunks=[];
      const start=Date.now();
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{
        stopMic();const audio=new Blob(chunks,{type:recorder.mimeType});recorder=undefined;chunks=[];
        if(Date.now()-start<3000||audio.size===0||audio.size>3*1024*1024)message('Please record 3–15 seconds of clear speech.');
        else if(!$('voiceConsent').checked||document.hidden)message('Recording discarded.');
        else{clips.push(audio);message('Sample ready. Record a different sentence for the next sample.');}
        controls();
      };
      recorder.onerror=()=>{stopMic();recorder=undefined;message('Recording failed. Please try again.');controls();};
      recorder.start();recordingTimer=setTimeout(()=>recorder?.state==='recording'&&recorder.stop(),15000);
      message('Speak alone for 3–15 seconds. Describe your craft in your chosen language, then press Stop recording.');
      controls();
    }catch(error){stopMic();message('Microphone access is needed to enroll. You can continue with your PIN.');}
    finally{requestingMic=false;controls();}
  }
  const encoded=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
  async function saveVoice(){
    if(busy||clips.length!==3||!$('voiceConsent').checked)return;
    busy=true;controls();message('Building your local voice profile…');
    try{await post('/api/speaker/enroll',{consent:true,notice:'speaker-research-v1',recordings:await Promise.all(clips.map(encoded))});who.voice_enrolled=true;forgetClips();signedIn();message('Voice profile enrolled. It expires in 30 days and can be removed at any time.');}
    catch(error){message(error.message);}
    finally{busy=false;controls();}
  }
  async function compareVoice(){
    if(busy||!$('voiceConsent').checked||clips.length!==1){message('With permission checked, record one fresh sample to compare. Clear the samples first if needed.');return;}
    busy=true;controls();message('Comparing the voice sample locally…');
    try{const result=await post('/api/speaker/check',{recording:await encoded(clips[0])});forgetClips();message('Experimental similarity score: '+result.similarity.toFixed(3)+'. This is not a probability or an approval. No validated match threshold is configured. Your PIN protects account access.');}
    catch(error){message(error.message);}
    finally{busy=false;controls();}
  }
  async function revoke(){
    busy=true;controls();
    try{await post('/api/speaker/revoke');who.voice_enrolled=false;forgetClips();signedIn();message('Your enrolled voice profile was removed.');}catch(error){message(error.message);}finally{busy=false;controls();}
  }
  function continueApp(){
    if(busy||recorder?.state==='recording')return;
    stopMic();forgetClips();$('accountGate').hidden=true;document.body.classList.remove('account-pending');
    $('accountTools').hidden=false;resolve({voice_enrolled:who.voice_enrolled});
  }
  $('pinRegister').onclick=()=>pinAuth('register');$('pinLogin').onclick=()=>pinAuth('login');
  $('voiceRecord').onclick=record;$('voiceSave').onclick=saveVoice;$('voiceClear').onclick=forgetClips;
  $('voiceCompare').onclick=compareVoice;$('voiceRevoke').onclick=revoke;$('accountContinue').onclick=continueApp;
  $('voiceConsent').onchange=()=>{if(!$('voiceConsent').checked){if(recorder?.state==='recording')recorder.stop();stopMic();forgetClips();}controls();};
  $('accountLanguage').onchange=()=>{
    $('accessLanguage').value=$('accountLanguage').value;
    controls();
  };
  $('accountSettings').onclick=()=>{window.saatiStopGuidance?.();pauseVoice();$('accountGate').hidden=false;signedIn();};
  $('accountLogout').onclick=async()=>{try{await post('/api/account/logout');window.location.assign('/');}catch(error){message(error.message);}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(recorder?.state==='recording')recorder.stop();stopMic();}});
  window.addEventListener('pagehide',stopMic);
  $('accountNumber').value=remembered;setMode(authMode);
  $('accountPin').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();pinAuth(authMode);}};
  $('accountPinConfirm').onkeydown=$('accountPin').onkeydown;
  fetch('/api/account').then(r=>r.json()).then(info=>{if(info.signed_in){who=info;signedIn();if(info.access_verified)continueApp();}}).catch(()=>message('Could not connect. Please refresh.'));
});

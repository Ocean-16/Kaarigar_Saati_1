'use strict';
window.saatiAccountReady = new Promise(resolve => {
  const $=id=>document.getElementById(id);
  const voiceAvailable=document.body?.dataset?.voiceSignin!=='unavailable';
  const labels={
    'en-IN':{register:'Create account with a PIN',login:'Sign in with a PIN',record:'Record a voice sample',stop:'Stop recording',save:'Enroll three samples',clear:'Clear samples',compare:'Compare one fresh sample',remove:'Remove my voice profile',next:'Continue',hear:'Hear account guidance',enrollHear:'Hear enrollment information',consent:'I agree to local prototype voice comparison. Three recordings will be processed on this server and discarded after processing. With an enrolled profile, later code recordings are also compared locally. An encrypted voice profile is kept for up to 30 days. I can remove it here at any time. No recordings are sent to an AI service or used to train a model.'},
    'hi-IN':{register:'पिन से नया खाता बनाएं',login:'पिन से साइन इन करें',record:'आवाज़ का नमूना रिकॉर्ड करें',stop:'रिकॉर्डिंग रोकें',save:'तीन नमूने दर्ज करें',clear:'नमूने हटाएं',compare:'नए नमूने की तुलना करें',remove:'मेरी आवाज़ की प्रोफ़ाइल हटाएं',next:'आगे बढ़ें',hear:'खाते के निर्देश सुनें',enrollHear:'आवाज़ दर्ज करने की जानकारी सुनें',consent:'मैं स्थानीय प्रयोगात्मक आवाज़ तुलना की अनुमति देती या देता हूँ। तीन रिकॉर्डिंग इस सर्वर पर संसाधित होंगी और बाद में हटा दी जाएंगी। प्रोफ़ाइल होने पर आगे बोले गए कोड की रिकॉर्डिंग की भी स्थानीय तुलना होगी। सुरक्षित एन्क्रिप्टेड आवाज़ प्रोफ़ाइल अधिकतम तीस दिन रहेगी। मैं इसे यहाँ कभी भी हटा सकती या सकता हूँ। रिकॉर्डिंग किसी एआई सेवा को नहीं भेजी जाएगी और मॉडल प्रशिक्षण में इस्तेमाल नहीं होगी।'},
    'as-IN':{register:'পিনৰে নতুন একাউণ্ট খোলক',login:'পিনৰে প্ৰৱেশ কৰক',record:'মাতৰ নমুনা ৰেকৰ্ড কৰক',stop:'ৰেকৰ্ডিং বন্ধ কৰক',save:'তিনিটা নমুনা পঞ্জীয়ন কৰক',clear:'নমুনা আঁতৰাওক',compare:'নতুন নমুনা তুলনা কৰক',remove:'মোৰ মাতৰ প্ৰফাইল আঁতৰাওক',next:'আগবাঢ়ক',hear:'একাউণ্টৰ নিৰ্দেশনা শুনক',enrollHear:'মাত পঞ্জীয়নৰ তথ্য শুনক',consent:'মই স্থানীয় পৰীক্ষামূলক মাতৰ তুলনাত সন্মতি দিছোঁ। তিনিটা ৰেকৰ্ডিং এই চাৰ্ভাৰত প্ৰক্ৰিয়া কৰি তাৰ পাছত আঁতৰোৱা হ’ব। প্ৰফাইল থাকিলে পাছৰ কোডৰ ৰেকৰ্ডিং স্থানীয়ভাৱে তুলনা কৰা হ’ব। সুৰক্ষিত এনক্ৰিপ্টেড মাতৰ প্ৰফাইল সৰ্বাধিক ত্ৰিশ দিন ৰখা হ’ব। মই ইয়াত যিকোনো সময়তে ইয়াক আঁতৰাব পাৰিম। ৰেকৰ্ডিং কোনো এআই সেৱালৈ পঠোৱা বা মডেল প্ৰশিক্ষণত ব্যৱহাৰ কৰা নহ’ব।'},
    'te-IN':{register:'పిన్తో కొత్త ఖాతా సృష్టించండి',login:'పిన్తో సైన్ ఇన్ చేయండి',record:'వాయిస్ నమూనా రికార్డ్ చేయండి',stop:'రికార్డింగ్ ఆపండి',save:'మూడు నమూనాలు నమోదు చేయండి',clear:'నమూనాలు తొలగించండి',compare:'కొత్త నమూనాతో పోల్చండి',remove:'నా వాయిస్ ప్రొఫైల్ తొలగించండి',next:'కొనసాగండి',hear:'ఖాతా సూచనలు వినండి',enrollHear:'వాయిస్ నమోదు సమాచారం వినండి',consent:'స్థానిక ప్రయోగాత్మక వాయిస్ పోలికకు నేను అంగీకరిస్తున్నాను. మూడు రికార్డింగ్‌లు ఈ సర్వర్‌లో ప్రాసెస్ చేసి తర్వాత తొలగిస్తారు. ప్రొఫైల్ ఉంటే తర్వాత చెప్పే కోడ్ రికార్డింగ్‌లను కూడా స్థానికంగా పోలుస్తారు. ఎన్‌క్రిప్ట్ చేసిన వాయిస్ ప్రొఫైల్ గరిష్ఠంగా ముప్పై రోజులు ఉంటుంది. నేను ఇక్కడ ఎప్పుడైనా తొలగించవచ్చు. రికార్డింగ్‌లు ఏఐ సేవకు పంపరు లేదా మోడల్ శిక్షణకు వాడరు.'}
  };
  const voiceLabels={
 'en-IN':{pinChoice:'PIN sign-in',voiceChoice:'Voice sign-in',ready:'Voice sign-in is enabled. It expires in 30 days and can be removed here.',needs:'To enable prototype voice sign-in, agree below and record three new samples. Old research-only profiles need fresh consent.',consent:'I agree to prototype voice-only sign-in. My three recordings will create an encrypted voice profile for up to 30 days. Later sign-in recordings will be compared with it and checked against a random spoken code. This may accept imitation, replay or synthetic speech; it is not production security. I can remove my profile here. Audio is processed on this server and discarded; it is not used to train a model.'},
 'hi-IN':{pinChoice:'पिन से प्रवेश',voiceChoice:'आवाज़ से प्रवेश',ready:'आवाज़ से प्रवेश चालू है। प्रोफ़ाइल तीस दिन में समाप्त होगी; इसे यहाँ हटा सकते हैं।',needs:'प्रयोगात्मक आवाज़ प्रवेश के लिए अनुमति देकर तीन नए नमूने रिकॉर्ड करें। पुराने शोध वाले नमूनों के लिए नई अनुमति चाहिए।',consent:'मैं प्रयोगात्मक आवाज़ से प्रवेश की अनुमति देती या देता हूँ। तीन रिकॉर्डिंग से तीस दिन तक एन्क्रिप्टेड प्रोफ़ाइल रहेगी। आगे आवाज़ की तुलना और नए कोड की जाँच होगी। नकल, पुरानी रिकॉर्डिंग या नकली आवाज़ स्वीकार हो सकती है; यह पक्की सुरक्षा नहीं है। प्रोफ़ाइल यहाँ हटा सकते हैं। आवाज़ इसी सर्वर पर संसाधित होकर हटती है, मॉडल प्रशिक्षण में नहीं जाती।'},
 'as-IN':{pinChoice:'পিনৰে প্ৰৱেশ',voiceChoice:'মাতেৰে প্ৰৱেশ',ready:'মাতেৰে প্ৰৱেশ সক্ৰিয়। প্ৰফাইল ত্ৰিশ দিনত শেষ হ’ব; ইয়াত আঁতৰাব পাৰে।',needs:'মাতেৰে প্ৰৱেশৰ বাবে সন্মতি দি তিনিটা নতুন নমুনা ৰেকৰ্ড কৰক। পুৰণি গৱেষণাৰ নমুনাৰ বাবে নতুন সন্মতি লাগে।',consent:'পৰীক্ষামূলক মাতেৰে প্ৰৱেশৰ সন্মতি দিছোঁ। তিনিটা ৰেকৰ্ডিংৰ পৰা এনক্ৰিপ্টেড প্ৰফাইল ত্ৰিশ দিনলৈ থাকিব। পাছত মাত মিলোৱা আৰু নতুন কোড পৰীক্ষা কৰা হ’ব। নকল, পুনৰ বজোৱা বা কৃত্ৰিম মাতো গ্ৰহণ হ’ব পাৰে; ই নিশ্চিত সুৰক্ষা নহয়। ইয়াত প্ৰফাইল আঁতৰাব পাৰোঁ। অডিঅ’ এই চাৰ্ভাৰত প্ৰক্ৰিয়া কৰি আঁতৰোৱা হ’ব, মডেল প্ৰশিক্ষণত নহয়।'},
 'te-IN':{pinChoice:'పిన్‌తో ప్రవేశం',voiceChoice:'వాయిస్ ప్రవేశం',ready:'వాయిస్ ప్రవేశం ప్రారంభమైంది. ప్రొఫైల్ ముప్పై రోజుల్లో ముగుస్తుంది; ఇక్కడ తొలగించవచ్చు.',needs:'వాయిస్ ప్రవేశానికి అంగీకరించి మూడు కొత్త నమూనాలు రికార్డ్ చేయండి. పాత పరిశోధన ప్రొఫైల్‌కు కొత్త అనుమతి కావాలి.',consent:'ప్రయోగాత్మక వాయిస్ ప్రవేశానికి అంగీకరిస్తున్నాను. మూడు రికార్డింగ్‌లతో ముప్పై రోజుల వరకు ఎన్‌క్రిప్ట్ చేసిన ప్రొఫైల్ ఉంటుంది. తరువాత వాయిస్ పోలిక, కొత్త కోడ్ తనిఖీ జరుగుతుంది. అనుకరణ, పాత రికార్డింగ్ లేదా కృత్రిమ వాయిస్ కూడా అంగీకరించవచ్చు; ఇది నిర్ధారిత భద్రత కాదు. ఇక్కడ తొలగించవచ్చు. ఆడియో ఈ సర్వర్‌లో ప్రాసెస్ చేసి తొలగిస్తారు; మోడల్ శిక్షణకు వాడరు.'}
  };
  for(const [lang,copy] of Object.entries(voiceLabels))Object.assign(labels[lang],copy);
  const wording=()=>labels[$('accountLanguage').value]||labels['en-IN'];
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
  let who, entryChoice='pin',busy=false, stream, recorder, chunks=[], clips=[], recordingTimer, requestingMic=false, sessionTimer;
  const message=text=>{$('accountMessage').textContent=text;};
  const pinMessage=text=>{$('pinMessage').textContent=text;};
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
    w.pinChoice=w.pinChoice||labels['en-IN'].pinChoice;w.voiceChoice=w.voiceChoice||labels['en-IN'].voiceChoice;
    $('status').textContent=who?.signed_in?'Saathi · signed in':'Saathi · sign in';
    $('choosePin').textContent=w.pinChoice;$('chooseVoice').textContent=w.voiceChoice;
    for(const [id,key] of Object.entries({pinRegister:'register',pinLogin:'login',voiceSave:'save',voiceClear:'clear',voiceCompare:'compare',voiceRevoke:'remove',accountContinue:'next'}))$(id).textContent=w[key];
    $('voiceConsentText').textContent=w.consent;$('accountHear').textContent=!$('speakerSetup').hidden?w.enrollHear:w.hear;
    if(!who?.signed_in&&entryChoice==='voice')$('accountTitle').textContent=w.voiceChoice;
    const recording=recorder?.state==='recording';
    for(const node of document.querySelectorAll('#accountGate button, #accountGate input'))node.disabled=busy||recording||requestingMic;
    $('voiceRecord').textContent=recorder?.state==='recording'?w.stop:w.record;
    $('voiceRecord').disabled=busy||requestingMic||!$('voiceConsent').checked||clips.length>=3;
    $('voiceSave').disabled=busy||recording||requestingMic||clips.length!==3||!$('voiceConsent').checked;
    $('voiceProgress').textContent=clips.length+' of 3 separate recordings ready.';

  }
  async function post(path,body={},fallback='This request could not be completed. Please try again.'){
    const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
    const result=await response.json().catch(()=>null);
    if(!response.ok||!result)throw new Error(result?.error||fallback);
    return result;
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
    pinMessage('');
    authMode=kind;$('pinNumberRow').hidden=kind==='register';$('pinConfirmRow').hidden=kind==='login';
    $('accountNameRow').hidden=kind==='login';$('accountPin').autocomplete=kind==='register'?'new-password':'current-password';
    $('accountAuthHint').textContent=kind==='register'?'Choose four secret digits. Enter them twice to create your account.':'Enter your account number and your four-digit PIN. This browser remembers your account number and language.';
    controls();
  }
  async function pinAuth(kind){
    if(busy)return;
    if(kind!==authMode){setMode(kind);return;}
    const pin=digits($('accountPin').value),confirmation=digits($('accountPinConfirm').value),number=digits($('accountNumber').value);
    if(!/^[0-9]{4}$/.test(pin)){pinMessage('Enter exactly four digits for your PIN.');return;}
    if(kind==='register'&&confirmation!==pin){pinMessage('The two PIN entries do not match.');return;}
    if(kind==='login'&&!/^[0-9]{8}$/.test(number)){pinMessage('Enter the eight-digit account number given when you registered.');return;}
    const fallback=kind==='register'?'Saathi could not confirm that your account was created. Please try again in a moment.':'Saathi could not sign you in. Please try again in a moment.';
    busy=true;controls();pinMessage(kind==='register'?'Creating your account…':'Signing in…');
    $('accountPin').value='';$('accountPinConfirm').value='';
    try{
      const account=await post('/api/account/pin',{kind,pin,confirmation,number,name:$('accountName').value},fallback);
      if(!account.signed_in||!account.account_number)throw new Error(fallback);
      who=account;
      pinMessage('');
      try{window.localStorage.setItem('saati-account-number',who.account_number);}catch(_){}
      $('accountNumber').value=who.account_number||'';signedIn();
    }catch(error){pinMessage(error.name==='TypeError'||error.name==='TimeoutError'?fallback:error.message);}
    finally{busy=false;controls();}
  }
  function signedIn(showProfile=false){
    window.saatiDisplayName=/^Artisan [a-f0-9]{4,6}$/i.test(who.name)?'':who.name;
    clearTimeout(sessionTimer);
    if(who.session_expires_at)sessionTimer=setTimeout(()=>window.location.assign('/'),Math.max(0,who.session_expires_at*1000-Date.now()));
    if(!showProfile){leaveAccount();return;}
    $('pinForm').hidden=true;$('voiceLogin').hidden=true;$('authMethods').hidden=true;$('speakerSetup').hidden=false;

    $('voiceEnrollment').hidden=!voiceAvailable;
    $('accountHear').hidden=!voiceAvailable;
    $('accountTitle').textContent='Welcome, '+who.name;
    $('accountNumberDisplay').textContent='Your account number: '+(who.account_number||'');
    $('voiceEnrolled').textContent=voiceAvailable?(who.voice_signin_enabled?wording().ready:wording().needs):({
      'hi-IN':'इस वेबसाइट पर आवाज़ से साइन-इन अभी उपलब्ध नहीं है। अपने पिन से जारी रखें।',
      'as-IN':'এই ৱেবছাইটত মাতেৰে প্ৰৱেশ এতিয়া উপলব্ধ নহয়। পিন দি আগবাঢ়ক।',
      'te-IN':'ఈ వెబ్‌సైట్‌లో వాయిస్ సైన్-ఇన్ ప్రస్తుతం అందుబాటులో లేదు. పిన్‌తో కొనసాగండి।',
    })[$('accountLanguage').value]||'Voice sign-in is unavailable on this website right now. Continue with your PIN.';
    $('voiceRevoke').hidden=!who.voice_enrolled;
    $('voiceCompare').hidden=!who.voice_enrolled;
    message('');
    controls();
  }
  let releaseMeter;
  function stopMic(){releaseMeter?.();releaseMeter=null;clearTimeout(recordingTimer);stream?.getTracks().forEach(x=>x.stop());stream=undefined;}
  function forgetClips(){clips=[];chunks=[];controls();}
  async function record(){
    if(recorder?.state==='recording'){recorder.stop();return;}
    if(!voiceAvailable||busy||requestingMic||!$('voiceConsent').checked||clips.length>=3)return;
    requestingMic=true;controls();
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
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
      recorder.start();releaseMeter=window.saatiWatchSpeechEnd?.(stream);recordingTimer=setTimeout(()=>recorder?.state==='recording'&&recorder.stop(),15000);
      message('Speak alone for 3–15 seconds. Describe your craft in your chosen language, then press Stop recording.');
      controls();
    }catch(error){stopMic();message('Microphone access is needed to enroll. You can continue with your PIN.');}
    finally{requestingMic=false;controls();}
  }
  const encoded=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
  async function saveVoice(){
    if(!voiceAvailable||busy||clips.length!==3||!$('voiceConsent').checked)return;
    busy=true;controls();message('Creating your voice profile…');
    try{await post('/api/speaker/enroll',{consent:true,notice:'voice-signin-prototype-v1',recordings:await Promise.all(clips.map(encoded))});window.saatiFlower?.bloom();who.voice_enrolled=true;who.voice_signin_enabled=true;forgetClips();signedIn(true);message('Voice profile enrolled. It expires in 30 days and can be removed at any time.');}
    catch(error){message(error.message);}
    finally{busy=false;controls();}
  }
  async function compareVoice(){
    if(busy||!$('voiceConsent').checked||clips.length!==1){message('With permission checked, record one fresh sample to compare. Clear the samples first if needed.');return;}
    busy=true;controls();message('Comparing the voice sample locally…');
    try{const result=await post('/api/speaker/check',{recording:await encoded(clips[0])});forgetClips();message('Prototype similarity score: '+result.similarity.toFixed(3)+'. This is not a probability or an approval. No validated match threshold is configured. Your account sign-in protects access.');}
    catch(error){message(error.message);}
    finally{busy=false;controls();}
  }
  async function revoke(){
    busy=true;controls();
    try{await post('/api/speaker/revoke');who.voice_enrolled=false;who.voice_signin_enabled=false;forgetClips();signedIn(true);message('Your enrolled voice profile was removed.');}catch(error){message(error.message);}finally{busy=false;controls();}
  }
  function continueApp(){
    if(busy||recorder?.state==='recording')return;
    leaveAccount();
  }
  function leaveAccount(){
    window.saatiStopGuidance?.();stopMic();forgetClips();$('speakerSetup').hidden=true;$('accountGate').hidden=true;document.body.classList.remove('account-pending');
    $('accountTools').hidden=false;resolve({voice_enrolled:who.voice_enrolled,entry_path:who.entry_path});
  }
  function chooseEntry(choice){
    if(busy)return;
    if(choice==='voice'&&!voiceAvailable){
      message(({
        'hi-IN':'आवाज़ से प्रवेश के लिए इस वेबसाइट पर आवाज़ मॉडल चालू करना होगा। अभी पिन से प्रवेश करें।',
        'as-IN':'এই ৱেবছাইটত মাতেৰে প্ৰৱেশৰ বাবে মাতৰ মডেল চালু কৰিব লাগিব। এতিয়া পিনৰে প্ৰৱেশ কৰক।',
        'te-IN':'ఈ వెబ్‌సైట్‌లో వాయిస్ సైన్-ఇన్ కోసం వాయిస్ మోడల్‌ను ప్రారంభించాలి. ఇప్పటికి పిన్‌తో ప్రవేశించండి.'
      })[$('accountLanguage').value]||'Voice sign-in needs the hosted voice service enabled. Please continue with your PIN for now.');
      return;
    }
    const fromVoice=entryChoice==='voice'&&choice==='pin';
    const voiceNumber=fromVoice?digits($('voiceAccountNumber').value):'';
    entryChoice=choice;window.saatiStopGuidance?.();window.saatiVoiceLogin?.cancel();
    $('pinForm').hidden=choice!=='pin';$('voiceLogin').hidden=choice!=='voice';
    $('choosePin').setAttribute('aria-pressed',String(choice==='pin'));$('chooseVoice').setAttribute('aria-pressed',String(choice==='voice'));
    $('accountPin').value='';$('accountPinConfirm').value='';
    if(choice==='voice')$('voiceAccountNumber').value=$('accountNumber').value||remembered;
    if(fromVoice&&/^\d{8}$/.test(voiceNumber)){
      $('accountNumber').value=voiceNumber;
      setMode('login');
      $('accountPin').focus?.();
    }
    message('');controls();window.saatiVoiceLogin?.render();if(choice==='voice')window.saatiVoiceLogin?.open?.();
  }
  window.saatiAcceptVoiceLogin=info=>{who=info;$('accountNumber').value=who.account_number||'';try{window.localStorage.setItem('saati-account-number',who.account_number);}catch(_){}signedIn();};
  $('choosePin').onclick=()=>chooseEntry('pin');$('chooseVoice').onclick=()=>chooseEntry('voice');
  if($('askSignInMethod'))$('askSignInMethod').onclick=()=>{
    window.saatiStopGuidance?.();
    window.saatiVoiceLogin?.open();
  };
  $('pinRegister').onclick=()=>pinAuth('register');$('pinLogin').onclick=()=>pinAuth('login');
  $('voiceRecord').onclick=record;$('voiceSave').onclick=saveVoice;$('voiceClear').onclick=forgetClips;
  $('voiceCompare').onclick=compareVoice;$('voiceRevoke').onclick=revoke;$('accountContinue').onclick=continueApp;
  $('voiceConsent').onchange=()=>{if(!$('voiceConsent').checked){if(recorder?.state==='recording')recorder.stop();stopMic();forgetClips();}controls();};
  window.saatiRefreshAccountLanguage=controls;
  $('accountLanguage').onchange=()=>{
    const lang=$('accountLanguage').value;
    $('accessLanguage').value=lang;
    window.saatiSelectLanguage?.(lang);
    try{window.localStorage?.setItem('saathi.language',lang)}catch(_){}
    controls();
  };
  $('accountSettings').onclick=()=>{window.saatiStopGuidance?.();pauseVoice();$('accountGate').hidden=false;signedIn(true);};
  $('accountLogout').onclick=async()=>{try{await post('/api/account/logout');window.location.assign('/');}catch(error){message(error.message);}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(recorder?.state==='recording')recorder.stop();stopMic();}});
  window.addEventListener('pagehide',stopMic);
  // Only remember the language, never a PIN or a spoken response.
  let preferred;
  try { preferred=window.localStorage.getItem('saathi.language'); } catch {}
  const browserLocale=(window.navigator?.language||'').split('-')[0]+'-IN';
  const initial=[preferred,browserLocale].find(code=>Object.hasOwn(labels,code));
  if(initial){for(const id of ['accountLanguage','accessLanguage','startLanguage','voiceLanguage'])$(id).value=initial;}
  $('accountNumber').value=remembered;setMode(authMode);
  $('accountPin').onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();pinAuth(authMode);}};
  $('accountPinConfirm').onkeydown=$('accountPin').onkeydown;
  $('chooseVoice').hidden=false;
  if(!voiceAvailable)$('chooseVoice').title='Voice sign-in requires the hosted voice service';
  if(remembered&&voiceAvailable)chooseEntry('voice');
  window.saatiAccountChecked=fetch('/api/account').then(r=>r.json()).then(info=>{
    if(info.error){
      $('pinForm').hidden=true;
      $('authMethods').hidden=true;
      $('accountHear').hidden=true;
      message(info.error);
      return;
    }
    if(info.signed_in){who=info;signedIn();return;}
  }).catch(()=>message('Could not connect. Please refresh.'));
});

// The language picker owns just one short clip. It never starts a chat,
// creates an account, or passes a recording to voice sign-in.
(() => {
  const $ = id => document.getElementById(id);
  const dialog = $('languageChoice'), mic = $('languageMic');
  const copy = {
    'en-IN': {
      question:'Which language would you like to use?',
      hint:'Say English, Hindi, Assamese, Telugu, or Kannada.',
      prompt:'Say your language after the prompt, or tap below.',
      ask:'Allow microphone access to speak.',
      listen:'Listening… Say one language name.',
      wait:'One moment…', retry:'Tap the mic to try again, or choose below.',
      denied:'Microphone unavailable. Choose a language below.',
      tap:'Tap the microphone to speak, or choose below.',
      privacy:'Up to 6 seconds of audio. Processed locally and discarded.',
      skip:'Skip', more:'More languages', stop:'Finish speaking', speak:'Say your language'
    },
    'hi-IN': {
      question:'आप किस भाषा में बात करना चाहेंगे?',
      hint:'अंग्रेज़ी, हिन्दी, असमिया या तेलुगु बोलिए।',
      prompt:'सवाल के बाद भाषा बोलें या नीचे चुनें।',
      ask:'बोलने के लिए माइक की अनुमति दें।',
      listen:'सुन रही हूँ… एक भाषा का नाम बोलें।',
      wait:'एक पल…', retry:'दोबारा बोलने के लिए माइक दबाएँ या नीचे चुनें।',
      denied:'माइक उपलब्ध नहीं है। नीचे भाषा चुनें।',
      tap:'बोलने के लिए माइक दबाएँ या नीचे चुनें।',
      privacy:'अधिकतम ६ सेकंड की आवाज़ यहीं जाँची और मिटा दी जाती है।',
      skip:'छोड़ें', more:'और भाषाएँ', stop:'बोलना पूरा हुआ', speak:'अपनी भाषा बोलें'
    },
    'as-IN': {
      question:'আপুনি কোন ভাষাত কথা পাতিব বিচাৰে?',
      hint:'ইংৰাজী, হিন্দী, অসমীয়া বা তেলুগু কওক।',
      prompt:'প্ৰশ্নৰ পিছত ভাষাৰ নাম কওক বা তলত বাছক।',
      ask:'কথা ক’বলৈ মাইক ব্যৱহাৰৰ অনুমতি দিয়ক।',
      listen:'শুনি আছোঁ… এটা ভাষাৰ নাম কওক।',
      wait:'এক মুহূৰ্ত…', retry:'আকৌ ক’বলৈ মাইক টিপক বা তলত বাছক।',
      denied:'মাইক উপলব্ধ নহয়। তলত ভাষা বাছক।',
      tap:'কথা ক’বলৈ মাইক টিপক বা তলত বাছক।',
      privacy:'সৰ্বাধিক ছয় ছেকেণ্ডৰ মাত ইয়াতে পৰীক্ষা কৰি মচি পেলোৱা হয়।',
      skip:'এৰক', more:'অধিক ভাষা', stop:'কোৱা হ’ল', speak:'ভাষাৰ নাম কওক'
    },
    'te-IN': {
      question:'మీరు ఏ భాషలో మాట్లాడాలనుకుంటున్నారు?',
      hint:'ఇంగ్లీష్, హిందీ, అస్సామీ లేదా తెలుగు అని చెప్పండి.',
      prompt:'ప్రశ్న తర్వాత భాష పేరు చెప్పండి లేదా కింద ఎంచుకోండి.',
      ask:'మాట్లాడటానికి మైక్ అనుమతి ఇవ్వండి.',
      listen:'వింటున్నాను… ఒక భాష పేరు చెప్పండి.',
      wait:'ఒక్క క్షణం…', retry:'మళ్లీ చెప్పడానికి మైక్ నొక్కండి లేదా కింద ఎంచుకోండి.',
      denied:'మైక్ అందుబాటులో లేదు. కింద భాష ఎంచుకోండి.',
      tap:'మాట్లాడటానికి మైక్ నొక్కండి లేదా కింద ఎంచుకోండి.',
      privacy:'ఆరు సెకన్ల వరకు ఆడియోను ఇక్కడే పరిశీలించి తొలగిస్తాము.',
      skip:'దాటవేయి', more:'మరిన్ని భాషలు', stop:'మాట్లాడటం ముగించండి', speak:'మీ భాష చెప్పండి'
    },
    'kn-IN': {
      question:'ನೀವು ಯಾವ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಲು ಬಯಸುತ್ತೀರಿ?',
      hint:'ನಿಮ್ಮ ಭಾಷೆಯ ಹೆಸರನ್ನು ಹೇಳಿ.',
      prompt:'ಭಾಷೆಯ ಹೆಸರನ್ನು ಹೇಳಿ ಅಥವಾ ಕೆಳಗೆ ಆಯ್ಕೆ ಮಾಡಿ.',
      ask:'ಮಾತನಾಡಲು ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನೀಡಿ.',
      listen:'ಕೇಳುತ್ತಿದ್ದೇನೆ… ಒಂದು ಭಾಷೆಯ ಹೆಸರನ್ನು ಹೇಳಿ.',
      wait:'ಒಂದು ಕ್ಷಣ…', retry:'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಲು ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಅಥವಾ ಕೆಳಗೆ ಆಯ್ಕೆ ಮಾಡಿ.',
      denied:'ಮೈಕ್ರೊಫೋನ್ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ.',
      tap:'ಮಾತನಾಡಲು ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಅಥವಾ ಕೆಳಗೆ ಆಯ್ಕೆ ಮಾಡಿ.',
      privacy:'ಆರು ಸೆಕೆಂಡುಗಳವರೆಗಿನ ಧ್ವನಿಯನ್ನು ಇಲ್ಲಿಯೇ ಸಂಸ್ಕರಿಸಿ ಅಳಿಸಲಾಗುತ್ತದೆ.',
      skip:'ಬಿಟ್ಟುಬಿಡಿ', more:'ಇನ್ನಷ್ಟು ಭಾಷೆಗಳು', stop:'ಮಾತು ಮುಗಿಸಿ', speak:'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಹೇಳಿ'
    }
  };
  const allLanguages={'en-IN':'English','as-IN':'অসমীয়া','bn-IN':'বাংলা','brx-IN':'बड़ो','doi-IN':'डोगरी','gu-IN':'ગુજરાતી','hi-IN':'हिन्दी','kn-IN':'ಕನ್ನಡ','ks-IN':'کٲشُر','kok-IN':'कोंकणी','mai-IN':'मैथिली','ml-IN':'മലയാളം','mni-IN':'Manipuri','mr-IN':'मराठी','ne-IN':'नेपाली','or-IN':'ଓଡ଼ିଆ','pa-IN':'ਪੰਜਾਬੀ','sa-IN':'संस्कृतम्','sat-IN':'Santali','sd-IN':'سنڌي','ta-IN':'தமிழ்','te-IN':'తెలుగు','ur-IN':'اردو'};
  const availability={
   'en-IN':'Live voice is available in English, Hindi, Assamese, Telugu, and Kannada.',
   'hi-IN':'आवाज़ अंग्रेज़ी, हिन्दी, असमिया, तेलुगु और कन्नड़ में उपलब्ध है।',
   'as-IN':'মাত ইংৰাজী, হিন্দী, অসমীয়া, তেলুগু আৰু কানাড়াত উপলব্ধ।',
   'te-IN':'ఇంగ్లీష్, హిందీ, అస్సామీ, తెలుగు, కన్నడ భాషల్లో వాయిస్ అందుబాటులో ఉంది.',
   'kn-IN':'ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ, ಅಸ್ಸಾಮಿ, ತೆಲುಗು ಮತ್ತು ಕನ್ನಡದಲ್ಲಿ ಧ್ವನಿ ಸಂಭಾಷಣೆ ಲಭ್ಯವಿದೆ.'
  };
  const unavailable={
   'en-IN':'Choose a language with live voice to continue.',
   'hi-IN':'जारी रखने के लिए आवाज़ वाली भाषा चुनें।',
   'as-IN':'আগবাঢ়িবলৈ মাত উপলব্ধ থকা ভাষা বাছক।',
   'te-IN':'కొనసాగించడానికి వాయిస్ అందుబాటులో ఉన్న భాషను ఎంచుకోండి.',
   'kn-IN':'ಮುಂದುವರಿಯಲು ಧ್ವನಿ ಲಭ್ಯವಿರುವ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.'
  };
  const more=$('moreLanguages');
  for(const [code,label] of Object.entries(allLanguages)){
   if(copy[code])continue;
   const button=document.createElement('button');button.type='button';button.textContent=label;
   button.dataset.locale=code;button.lang=code.split('-')[0];more.append(button);
  }
  let version=0, audio, input, recorder, timer, controller, unwatch, resolveChoice, words;
  function status(key) {
    dialog.dataset.phase=key;
    $('languageStatus').textContent=words[key];
    mic.disabled=key==='ask'||key==='wait';
    mic.setAttribute('aria-label',key==='listen'?words.stop:words.speak);
  }
  let browserSpeech;
  function release() {
    if(browserSpeech){browserSpeech.onresult=browserSpeech.onerror=browserSpeech.onend=null;try{browserSpeech.abort()}catch{}browserSpeech=null;}
    clearTimeout(timer);
    unwatch?.(); unwatch=null;
    if(recorder?.state==='recording') recorder.stop();
    recorder=null;
    input?.getTracks().forEach(track=>track.stop());
    input=null;
  }
  function cancel() {
    version++;
    controller?.abort();
    audio?.pause(); audio=null;
    release();
  }
  function choose(locale) {
    if(!dialog.open)return;
    cancel();
    if(locale&&allLanguages[locale]&&!copy[locale]){
      try{localStorage.setItem('saathi.requestedLanguage',locale)}catch{}
      dialog.dataset.phase='tap';mic.disabled=false;
      $('languageStatus').textContent=allLanguages[locale]+' · '+(unavailable[dialog.lang]||unavailable['en-IN']);
      $('spokenOptions').scrollIntoView?.({block:'nearest'});
      return;
    }
    if(Object.hasOwn(copy,locale)){
      try{localStorage.setItem('saathi.language',locale)}catch{}
      for(const id of ['accountLanguage','accessLanguage','startLanguage','voiceLanguage'])$(id).value=locale;
      // Update copy without firing the dropdown's separate narration handler.
      $('accountLanguage').onchange?.();
      $('startLanguage').onchange?.();
      window.saatiDecorate?.();
    }
    dialog.close();
    resolveChoice(locale);
  }
  async function recognize(blob,token) {
    if(token!==version)return;
    release();
    status('wait');
    controller=new AbortController();
    timer=setTimeout(()=>controller.abort(),18000);
    try{
      if(!blob.size||blob.size>750000)throw Error();
      const recording=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.onerror=reject;
        reader.readAsDataURL(blob);
      });
      if(token!==version)return;
      const response=await fetch('/api/language-choice',{method:'POST',signal:controller.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({recording})});
      const answer=await response.json();
      if(token!==version)return;
      if(!response.ok||!Object.hasOwn(allLanguages,answer.language))throw Error();
      choose(answer.language);
    }catch{
      if(token===version){cancel();status('retry')}
    }
  }
  function browserLanguage(text){
    const value=text.normalize('NFKC').toLowerCase().trim().replace(/[.!?।]+$/g,'');
    const aliases={'en-IN':['english','angrezi','अंग्रेज़ी'],'hi-IN':['hindi','hindee','हिंदी','हिन्दी'],'as-IN':['assamese','asamese','asomiya','assam','অসমীয়া'],'te-IN':['telugu','telegu','telgu','తెలుగు']};
    for(const [code,name] of Object.entries(allLanguages)){
      const choices=[name.toLowerCase(),...(aliases[code]||[]),...({'bn-IN':['bengali','bangla'],'kn-IN':['kannada'],'ta-IN':['tamil'],'ml-IN':['malayalam'],'gu-IN':['gujarati'],'mr-IN':['marathi'],'pa-IN':['punjabi'],'ur-IN':['urdu'],'or-IN':['odia','oriya'],'ne-IN':['nepali'],'sa-IN':['sanskrit'],'brx-IN':['bodo'],'doi-IN':['dogri'],'ks-IN':['kashmiri'],'kok-IN':['konkani'],'mai-IN':['maithili'],'mni-IN':['manipuri'],'sat-IN':['santali'],'sd-IN':['sindhi']}[code]||[])];
      if(choices.some(word=>value===word||value==='i want '+word||value==='in '+word||value===word+' please'))return code;
    }
  }
  function listenInBrowser(){
    cancel();
    const token=version,Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!Speech){status('denied');return;}
    try{
      const recognition=browserSpeech=new Speech();
      recognition.lang='en-IN';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
      recognition.onresult=event=>{
        if(token!==version)return;
        const result=event.results[event.resultIndex||0];
        if(result.isFinal===false)return;
        const code=browserLanguage(result[0]?.transcript||'');
        if(code)choose(code);else{cancel();status('retry');}
      };
      recognition.onerror=()=>{if(token===version){cancel();status('denied');}};
      recognition.onend=()=>{if(token===version){cancel();status('retry');}};
      recognition.start();status('listen');
      timer=setTimeout(()=>{if(token===version){try{recognition.stop()}catch{cancel();status('retry');}}},8000);
    }catch{cancel();status('denied');}
  }
  async function listen(){
    if(document.body.dataset.hosted)return listenInBrowser();

    cancel();
    const token=version;
    status('ask');
    try{
      if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)throw Error();
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
      if(token!==version){stream.getTracks().forEach(t=>t.stop());return}
      input=stream;
      const chunks=[];
      const capture=recorder=new MediaRecorder(stream);
      capture.ondataavailable=e=>{if(e.data.size&&token===version)chunks.push(e.data)};
      capture.onstop=()=>recognize(new Blob(chunks,{type:capture.mimeType}),token);
      capture.onerror=()=>{if(token===version){cancel();status('retry')}};
      capture.start();
      status('listen');
      const finish=()=>{if(capture.state==='recording')capture.stop()};
      unwatch=window.saatiWatchSpeechEnd?.(stream,finish);
      timer=setTimeout(finish,6000);
    }catch{
      if(token===version){cancel();status('denied')}
    }
  }
  async function prompt(locale){
    if(locale==='kn-IN'){status('tap');return;}
    const token=version;
    try{
      audio=new Audio('/assets/ask-all-'+locale.slice(0,2)+'.wav');
      window.saatiFlower?.track(audio);
      audio.volume=.8;
      audio.onended=()=>{if(token===version)listen()};
      audio.onerror=()=>{if(token===version){cancel();status('tap')}};
      await audio.play();
    }catch{
      if(token===version){cancel();status('tap')}
    }
  }
  mic.onclick=()=>{if(dialog.dataset.phase==='listen'){if(browserSpeech)browserSpeech.stop();else release();}else listen();};
  for(const button of dialog.querySelectorAll('[data-locale]'))button.onclick=()=>choose(button.dataset.locale);
  $('skipLanguage').onclick=()=>choose();
  dialog.addEventListener('cancel',e=>{e.preventDefault();choose()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open){cancel();status('tap')}});
  window.addEventListener('pagehide',()=>choose());
  window.saatiChooseLanguage=()=>new Promise(resolve=>{
    resolveChoice=resolve;
    const selected=$('accountLanguage').value;
    const locale=Object.hasOwn(copy,selected)?selected:'en-IN';
    words=copy[locale];
    dialog.lang=locale;
    $('languageQuestion').textContent=words.question;
    $('languageQuestion').setAttribute('aria-description',availability[locale]);
    $('languageSupport').textContent=availability[locale];
    $('languagePrivacy').textContent=words.privacy;
    $('skipLanguage').textContent=words.skip;
    $('moreLanguagesLabel').textContent=words.more;
    status('prompt');
    dialog.showModal();
    if(document.body.dataset.hosted){$('languagePrivacy').textContent=({'hi-IN':'ब्राउज़र आवाज़ को ऑनलाइन संसाधित कर सकता है।','as-IN':'ব্ৰাউজাৰে মাত অনলাইনত প্ৰক্ৰিয়া কৰিব পাৰে।','te-IN':'బ్రౌజర్ వాయిస్‌ను ఆన్‌లైన్‌లో ప్రాసెస్ చేయవచ్చు.'})[locale]||'Your browser may process the spoken language name online.';}
    prompt(locale);
  });
})();

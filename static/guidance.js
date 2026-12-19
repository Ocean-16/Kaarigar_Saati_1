'use strict';
// Purposeful spoken instructions, independent of the conversation/listening loop.
(() => {
  const scripts = {
    'en-IN': {
      enroll: [['Your account is signed in. Voice comparison is optional and still being tested.'], ['With your permission, record three different short sentences. Recordings are discarded after processing. An encrypted voice profile stays for up to thirty days and you can remove it here.', 'voiceConsent'], ['You can also continue using your PIN without enrolling your voice.', 'accountContinue']],
      account: [['Keep your four digit PIN private. Never say it aloud.'], ['If this is your first visit, choose Create account with a four digit PIN.', 'pinRegister'], ['If you already have an account, choose Sign in with a four digit PIN.', 'pinLogin']],
      home: [["Welcome. How can I help you today?"], ["Choose this to check your previous products and recorded sales.", "taskStats"], ["Choose this to sell a new product. I will ask for its details one at a time.", "taskSell"], ["Choose this for another question, including raw material prices.", "taskOther"]],
      chat: [['Tell me about your product or ask a question about selling.'], ['To ask by voice, tap this microphone.', 'mic']]
    },
    'hi-IN': {
      enroll: [['खाते में प्रवेश हो गया है। आवाज़ की तुलना वैकल्पिक और प्रयोगात्मक है।'], ['अनुमति देकर तीन अलग छोटे वाक्य रिकॉर्ड करें। रिकॉर्डिंग संसाधित करने के बाद हटा दी जाएगी। सुरक्षित आवाज़ प्रोफ़ाइल अधिकतम तीस दिन रहेगी। इसे यहाँ कभी भी हटा सकते हैं।', 'voiceConsent'], ['आवाज़ दर्ज किए बिना भी पिन से आगे बढ़ सकते हैं।', 'accountContinue']],
      account: [['अपना चार अंकों का पिन गुप्त रखें। इसे बोलकर न बताएं।'], ['पहली बार आए हैं तो नया खाता बनाएं।', 'pinRegister'], ['पहले से खाता है तो पिन से साइन इन करें।', 'pinLogin']],
      home: [["नमस्ते। आज किस काम में मदद चाहिए?"], ["पुराने सामान और दर्ज बिक्री देखने के लिए यह चुनें।", "taskStats"], ["नया सामान बेचने के लिए यह चुनें। एक एक करके जानकारी पूछूँगी।", "taskSell"], ["कच्चे माल की कीमत या कोई और सवाल पूछने के लिए यह चुनें।", "taskOther"]],
      chat: [['अपने सामान के बारे में बताएं या बिक्री के बारे में सवाल पूछें।'], ['बोलकर पूछने के लिए यह माइक्रोफ़ोन दबाएँ।', 'mic']]
    },
    'as-IN': {
      enroll: [['একাউণ্টত প্ৰৱেশ হৈছে। মাতৰ তুলনা ঐচ্ছিক আৰু পৰীক্ষামূলক।'], ['সন্মতি দি তিনিটা পৃথক সৰু বাক্য ৰেকৰ্ড কৰক। প্ৰক্ৰিয়াৰ পাছত ৰেকৰ্ডিং আঁতৰোৱা হ’ব। সুৰক্ষিত মাতৰ প্ৰফাইল সৰ্বাধিক ত্ৰিশ দিন থাকিব। ইয়াত যিকোনো সময়তে আঁতৰাব পাৰিব।', 'voiceConsent'], ['মাত পঞ্জীয়ন নকৰাকৈও পিনৰে আগবাঢ়িব পাৰে।', 'accountContinue']],
      account: [['আপোনাৰ চাৰি অংকৰ পিন গোপনে ৰাখক। মুখেৰে কাকো নকব।'], ['প্ৰথমবাৰ আহিছে যদি নতুন একাউণ্ট খোলক।', 'pinRegister'], ['আগৰ একাউণ্ট থাকিলে পিনৰে প্ৰৱেশ কৰক।', 'pinLogin']],
      home: [["নমস্কাৰ। আজি কিহত সহায় লাগে?"], ["আগৰ সামগ্ৰী আৰু নথিভুক্ত বিক্ৰী চাবলৈ এইটো বাছক।", "taskStats"], ["নতুন সামগ্ৰী বিক্ৰী কৰিবলৈ এইটো বাছক। এটাকৈ তথ্য সুধিম।", "taskSell"], ["কেঁচামালৰ দাম বা অন্য প্ৰশ্ন সুধিবলৈ এইটো বাছক।", "taskOther"]],
      chat: [['আপোনাৰ সামগ্ৰীৰ বিষয়ে কওক বা বিক্ৰীৰ বিষয়ে প্ৰশ্ন সুধক।'], ['কথা কৈ সুধিবলৈ এই মাইক্ৰ’ফোন টিপক।', 'mic']]
    },
    'te-IN': {
      enroll: [['మీ ఖాతాలో ప్రవేశించారు. వాయిస్ పోలిక ఐచ్ఛికం మరియు ప్రయోగాత్మకం.'], ['మీ అనుమతితో మూడు వేర్వేరు చిన్న వాక్యాలు రికార్డ్ చేయండి. ప్రాసెస్ చేసిన తర్వాత రికార్డింగ్‌లు తొలగిస్తారు. సురక్షిత వాయిస్ ప్రొఫైల్ గరిష్ఠంగా ముప్పై రోజులు ఉంటుంది. ఇక్కడ ఎప్పుడైనా తొలగించవచ్చు.', 'voiceConsent'], ['వాయిస్ నమోదు చేయకుండానే పిన్తో కొనసాగవచ్చు.', 'accountContinue']],
      account: [['మీ నాలుగు అంకెల పిన్ రహస్యంగా ఉంచండి. దాన్ని బయటకు చెప్పవద్దు.'], ['మొదటిసారి అయితే పిన్ ఉపయోగించి కొత్త ఖాతాను సృష్టించండి.', 'pinRegister'], ['ఇప్పటికే ఖాతా ఉంటే పిన్ ఉపయోగించి సైన్ ఇన్ చేయండి.', 'pinLogin']],
      home: [["నమస్కారం. ఈరోజు ఏ సహాయం కావాలి?"], ["పాత వస్తువులు, నమోదైన అమ్మకాలు చూడటానికి ఇది ఎంచుకోండి.", "taskStats"], ["కొత్త వస్తువు అమ్మడానికి ఇది ఎంచుకోండి. వివరాలు ఒక్కొక్కటిగా అడుగుతాను.", "taskSell"], ["ముడి పదార్థాల ధరలు లేదా మరో ప్రశ్న కోసం ఇది ఎంచుకోండి.", "taskOther"]],
      chat: [['మీ వస్తువు గురించి చెప్పండి లేదా అమ్మకాల గురించి అడగండి.'], ['మాట్లాడి అడగడానికి ఈ మైక్రోఫోన్ నొక్కండి.', 'mic']]
    }
  };
  const chooseLanguage = {
    'en-IN': 'I’ll guide you in English. You can change your language here.',
    'hi-IN': 'मैं आपको हिन्दी में समझाऊँगी। यहाँ से आप अपनी भाषा बदल सकते हैं।',
    'as-IN': 'মই আপোনাক অসমীয়াত বুজাই দিম। ইয়াত আপোনাৰ ভাষা সলনি কৰিব পাৰে।',
    'te-IN': 'నేను తెలుగులో వివరిస్తాను. ఇక్కడ మీ భాషను మార్చుకోవచ్చు.'
  };
  const bookIntro={
    'en-IN':'Open My daybook and sales for previous products, sales, expenses, profit or loss, daily targets and voice bookkeeping.',
    'hi-IN':'मेरा बहीखाता खोलकर ऑर्डर, खर्च, मुनाफ़ा या नुकसान और रोज़ के लक्ष्य का हिसाब सुनें। बोलकर भी बिक्री और खर्च दर्ज कर सकते हैं।',
    'as-IN':'মোৰ হিচাপ বহী খুলি অৰ্ডাৰ, খৰচ, লাভ বা লোকচান আৰু দৈনিক লক্ষ্যৰ হিচাপ শুনক। কৈয়ো বিক্ৰী আৰু খৰচ লিখিব পাৰে।',
    'te-IN':'నా లెక్కల పుస్తకం తెరిచి ఆర్డర్లు, ఖర్చులు, లాభం లేదా నష్టం, రోజువారీ లక్ష్యం గురించి వినండి. మాటలతో కూడా అమ్మకాలు, ఖర్చులు నమోదు చేయవచ్చు.'
  };
  const orderIntro={
    'en-IN':'Open Orders and Dispatch to hear new and pending orders, see packaging ideas and print shipping labels.',
    'hi-IN':'नए ऑर्डर, पैकिंग और शिपिंग लेबल के लिए ऑर्डर और डिलीवरी खोलें।',
    'as-IN':'নতুন অৰ্ডাৰ, পেকিং আৰু প্ৰেৰণৰ লেবেলৰ বাবে অৰ্ডাৰ আৰু প্ৰেৰণ খোলক।',
    'te-IN':'కొత్త ఆర్డర్లు, ప్యాకింగ్ మరియు షిప్పింగ్ లేబుల్ కోసం ఆర్డర్లు తెరవండి.'
  };
  for (const [locale, pack] of Object.entries(scripts)) {
    pack.home[1]=[bookIntro[locale],'taskStats'];
    pack.home.push([orderIntro[locale],'openOrders']);
    pack.account[0][1]='accountPin';
    pack.account.unshift([chooseLanguage[locale],'accountLanguage']);
    pack.home[0][1]='taskTitle';
    pack.chat[0][1]='message';
  }
  const voiceGuide={
    'en-IN':[['Choose voice sign-in or PIN sign-in. Voice sign-in uses an enrolled voice and a fresh spoken code.','voiceLoginNotice'],['Enter your account number. I will automatically read your code. Then select Repeat code and say the four digits.','voiceAccountNumber']],
    'hi-IN':[['आवाज़ से प्रवेश या पिन से प्रवेश चुनें। आवाज़ प्रवेश में दर्ज आवाज़ और नया बोला गया कोड इस्तेमाल होता है।','voiceLoginNotice'],['खाता संख्या भरें। मैं कोड बोलूँगी। फिर चार अंक दोहराएँ।','voiceAccountNumber']],
    'as-IN':[['মাতেৰে প্ৰৱেশ বা পিনৰে প্ৰৱেশ বাছক। মাতেৰে প্ৰৱেশত পঞ্জীয়িত মাত আৰু নতুন কোড ব্যৱহাৰ হয়।','voiceLoginNotice'],['একাউণ্ট নম্বৰ দিয়ক। মই কোড ক’ম। চাৰিটা অংক আকৌ কওক।','voiceAccountNumber']],
    'te-IN':[['వాయిస్ ప్రవేశం లేదా పిన్ ప్రవేశం ఎంచుకోండి. వాయిస్ ప్రవేశం కోసం నమోదైన వాయిస్ మరియు కొత్త కోడ్ ఉపయోగిస్తాము.','voiceLoginNotice'],['ఖాతా సంఖ్య ఇవ్వండి. నేను కోడ్ చెబుతాను. తర్వాత నాలుగు అంకెలు చెప్పండి.','voiceAccountNumber']]
  };
  for(const [locale,segments] of Object.entries(voiceGuide))scripts[locale].voiceLogin=segments;
  for(const [locale,segments] of Object.entries({"en-IN": [["These are three presentations of the same visible product. Please check the original and the clean main image.", "photoCompare"], ["If the product and its colours look right, choose Use enhanced photos, or say yes.", "photoApprove"], ["You can keep the original instead.", "photoKeep"], ["If the photo is unclear or the product is cut off, choose Take another photo.", "photoRetake"]], "hi-IN": [["उसी फोटो से तीन तस्वीरें तैयार हैं। मूल और साफ़ तस्वीर में सामान का आकार और रंग देख लें।", "photoCompare"], ["सब सही हो तो सुधारी गई तस्वीरें चुनें या हाँ कहें।", "photoApprove"], ["मूल फोटो भी रख सकते हैं।", "photoKeep"], ["फोटो साफ़ नहीं है या सामान कटा है तो दूसरी फोटो लें।", "photoRetake"]], "as-IN": [["একেখন ফটোৰ পৰা তিনিটা ৰূপ সাজু হৈছে। মূল আৰু স্পষ্ট ছবিত সামগ্ৰীৰ আকৃতি আৰু ৰং চাওক।", "photoCompare"], ["ঠিক থাকিলে উন্নত ফটো বাছক বা হয় কওক।", "photoApprove"], ["মূল ফটোও ৰাখিব পাৰে।", "photoKeep"], ["ফটো অস্পষ্ট বা সামগ্ৰী কটা হ’লে আন এখন ফটো তোলক।", "photoRetake"]], "te-IN": [["అదే ఫోటో నుంచి మూడు రూపాలు సిద్ధమయ్యాయి. అసలు, శుభ్రమైన చిత్రాల్లో వస్తువు ఆకారం, రంగు చూడండి.", "photoCompare"], ["సరిగా ఉంటే మెరుగైన ఫోటోలు ఎంచుకోండి లేదా అవును అనండి.", "photoApprove"], ["అసలు ఫోటో కూడా ఉంచవచ్చు.", "photoKeep"], ["ఫోటో స్పష్టంగా లేకపోతే లేదా వస్తువు కత్తిరించి ఉంటే మరో ఫోటో తీయండి.", "photoRetake"]]}))scripts[locale].photoReview=segments;
  for(const [locale,segments] of Object.entries({"en-IN": [["Compare the original photo on the left with the enhanced photo on the right.", "photoCompare"], ["To use the enhanced photo, say use enhanced.", "photoApprove"], ["To keep the original photo, say use original.", "photoKeep"], ["If the photo is unclear or the product is cut off, choose Take another photo.", "photoRetake"]], "hi-IN": [["उसी फोटो से तीन तस्वीरें तैयार हैं। मूल और साफ़ तस्वीर में सामान का आकार और रंग देख लें।", "photoCompare"], ["सब सही हो तो सुधारी गई तस्वीरें चुनें या हाँ कहें।", "photoApprove"], ["मूल फोटो भी रख सकते हैं।", "photoKeep"], ["फोटो साफ़ नहीं है या सामान कटा है तो दूसरी फोटो लें।", "photoRetake"]], "as-IN": [["একেখন ফটোৰ পৰা তিনিটা ৰূপ সাজু হৈছে। মূল আৰু স্পষ্ট ছবিত সামগ্ৰীৰ আকৃতি আৰু ৰং চাওক।", "photoCompare"], ["ঠিক থাকিলে উন্নত ফটো বাছক বা হয় কওক।", "photoApprove"], ["মূল ফটোও ৰাখিব পাৰে।", "photoKeep"], ["ফটো অস্পষ্ট বা সামগ্ৰী কটা হ’লে আন এখন ফটো তোলক।", "photoRetake"]], "te-IN": [["అదే ఫోటో నుంచి మూడు రూపాలు సిద్ధమయ్యాయి. అసలు, శుభ్రమైన చిత్రాల్లో వస్తువు ఆకారం, రంగు చూడండి.", "photoCompare"], ["సరిగా ఉంటే మెరుగైన ఫోటోలు ఎంచుకోండి లేదా అవును అనండి.", "photoApprove"], ["అసలు ఫోటో కూడా ఉంచవచ్చు.", "photoKeep"], ["ఫోటో స్పష్టంగా లేకపోతే లేదా వస్తువు కత్తిరించి ఉంటే మరో ఫోటో తీయండి.", "photoRetake"]]}))scripts[locale].photoReview=segments;
  const repeat = document.createElement('button');
  repeat.id = 'hearGuidance'; repeat.type = 'button'; repeat.className = 'subtle';
  const note = document.createElement('span');
  note.id = 'guidanceStatus'; note.setAttribute('role', 'status');
  const toolbar = document.createElement('div'); toolbar.className = 'guidance-toolbar';
  toolbar.append(repeat, note);
  document.querySelector('.layout').prepend(toolbar);
  let guidanceRate=1,lastGuidancePage;
  let run = 0, active = false, controller, player, url, highlighted, cancelPlayback;
  const cache = new Map();
  const labels = {
    'en-IN': ['Hear guidance', 'Stop guidance', 'Tap Hear guidance to listen.', 'Could not play guidance. Please try again.'],
    'hi-IN': ['निर्देश सुनें', 'बोलना रोकें', 'सुनने के लिए निर्देश सुनें दबाएँ।', 'आवाज़ नहीं चली। फिर कोशिश करें।'],
    'as-IN': ['নিৰ্দেশনা শুনক', 'কোৱা বন্ধ কৰক', 'শুনিবলৈ নিৰ্দেশনা শুনক টিপক।', 'মাত শুনাব পৰা নগ’ল। আকৌ চেষ্টা কৰক।'],
    'te-IN': ['సూచన వినండి', 'ఆపండి', 'వినడానికి సూచన వినండి నొక్కండి.', 'వినిపించలేదు. మళ్లీ ప్రయత్నించండి.']
  };
  const language = () => !document.querySelector('#accountGate').hidden ? document.querySelector('#accountLanguage').value : (document.querySelector('#welcome').hidden ? document.querySelector('#voiceLanguage').value : document.querySelector('#startLanguage').value) || 'en-IN';
  const words = () => labels[language()] || labels['en-IN'];
  const screen = () => !document.querySelector('#accountGate').hidden ? (!document.querySelector('#speakerSetup').hidden?'enroll':!document.querySelector('#voiceLogin').hidden?'voiceLogin':'account') : document.querySelector('#welcome').hidden ? (document.getElementById('productJourney')?.hidden===false?'journey':'chat') : 'home';
  const accountHear = document.getElementById('accountHear');
  let accountLabel;
  function highlight(target) {
    const control = target==='accountLanguage' && document.getElementById('accountLanguage').closest?.('[hidden]')
      ? document.getElementById('startLanguage') : target && document.getElementById(target);
    if (!control || control.closest?.('[hidden]')) return;
    highlighted = control.closest?.('.studio-task') || control;
    highlighted.classList.add('spoken-highlight');
    const rect = highlighted.getBoundingClientRect?.();
    if (rect && (rect.top < 14 || rect.bottom > window.innerHeight-14)) {
      const still = document.body.classList.contains('motion-still');
      highlighted.scrollIntoView({block:'nearest',behavior:still?'instant':'smooth'});
    }
  }
  function clearHighlight() { highlighted?.classList.remove('spoken-highlight'); highlighted = null; }
  function stop() {
    if (accountLabel !== undefined) {
      if (accountHear.textContent === accountLabel.stop) accountHear.textContent=accountLabel.hear;
      accountHear.setAttribute('aria-pressed','false');
      accountLabel=undefined;
    }
    window.saatiFlower?.waiting('guide',false);
    run++; active = false; controller?.abort(); controller = undefined;
    cancelPlayback?.(); cancelPlayback = undefined;
    player?.pause(); player = undefined;
    if (url) URL.revokeObjectURL(url); url = undefined;
    clearHighlight(); repeat.textContent = words()[0]; repeat.setAttribute('aria-pressed', 'false');
  }
  async function narrate(page = screen(), customSegments, customLocale) {
    const bookOpen = document.getElementById('dayBook')?.open;
    const ordersOpen=document.getElementById('ordersDialog')?.open;
    if(ordersOpen&&page!=='orders')return;
    if(page==='orders'&&!ordersOpen)return;
    if(bookOpen && page!=='book')return;
    if(page==='book' && !bookOpen)return;
    const feedback=page==='book'?document.getElementById('bookStatus'):page==='orders'?document.getElementById('ordersStatus'):note;
    window.saatiDismissOpening?.();
    const message=document.getElementById('accountMessage');
    if (note.textContent && message.textContent===note.textContent) message.textContent='';
    if(accountHear.classList.contains('guidance-prompt')) accountHear.classList.remove('guidance-prompt');
    stop(); lastGuidancePage=page;note.textContent = '';
    const locale = customLocale || language(), segments = customSegments || (page==='journey'?window.saatiJourney?.description():scripts[locale]?.[page]);
    if (!segments?.length) { feedback.textContent = 'Spoken guidance currently supports English, Hindi, Assamese and Telugu.'; return; }
    if (document.hidden || (!['book','orders','packing'].includes(page) && !['/','/home'].includes(window.location.pathname) && !(page==='journey' && /^\/listing\/[a-f0-9]{32}$/.test(window.location.pathname)))) return;
    active = true; repeat.textContent = words()[1]; repeat.setAttribute('aria-pressed', 'true');
    const accountPage = ['account','enroll','voiceLogin'].includes(page);
    if (accountPage) {
      accountLabel={hear:accountHear.textContent, stop:words()[1]};
      accountHear.textContent=accountLabel.stop;
      accountHear.setAttribute('aria-pressed','true');
    }
    const version = run;let finished=false;
    try {
      for (const [text, target, clip] of segments) {
        if (version !== run) return;
        window.saatiFlower?.waiting('guide',true);
        const key = locale + text;
        let audio = cache.get(key);
        if (!audio) {
          controller = new AbortController();
          const response = page==='journey'&&clip
            ? await fetch('/assets/journey-'+locale+'-'+clip+'.mp3', {signal:controller.signal})
            : await fetch('/api/speech', {method:'POST', signal:controller.signal,
                headers:{'Content-Type':'application/json'}, body:JSON.stringify({text,language:locale})});
          if (!response.ok) {
            if (document.body.dataset.hosted && window.speechSynthesis && window.SpeechSynthesisUtterance) {
              const utterance=new SpeechSynthesisUtterance(text);
              utterance.lang=locale;utterance.rate=guidanceRate*.92;
              const voices=window.speechSynthesis.getVoices();
              const matching=voices.filter(v=>v.lang.split(/[-_]/)[0]===locale.split('-')[0]);
              const voice=matching.find(v=>/^(Tara|Lekha|Geeta)\b|female/i.test(v.name))||matching.find(v=>v.lang.toLowerCase()===locale.toLowerCase())||matching[0];
              if(voices.length&&!voice)throw new Error('No matching voice installed');
              if(voice)utterance.voice=voice;
              await new Promise((resolve,reject)=>{
                cancelPlayback=()=>{window.speechSynthesis.cancel();reject(new DOMException('Cancelled','AbortError'));};
                utterance.onstart=()=>{if(version===run){highlight(target);window.saatiFlower?.synth(utterance);}};
                utterance.onend=resolve;utterance.onerror=()=>reject(new Error('Speech unavailable'));
                window.speechSynthesis.speak(utterance);
              });
              cancelPlayback=undefined;clearHighlight();window.saatiFlower?.stopSynth();continue;
            }
            throw new Error('Speech request failed');
          }
          audio = await response.blob();
          if (version !== run) return;
          if (cache.size >= 32) cache.delete(cache.keys().next().value);
          cache.set(key, audio);
        }
        if (version !== run) return;
        url = URL.createObjectURL(audio); player = new Audio(url);player.playbackRate=guidanceRate;
        window.saatiFlower?.track(player,audio);
        await new Promise((resolve, reject) => {
          cancelPlayback = () => reject(new DOMException('Cancelled', 'AbortError'));
          player.addEventListener('ended', resolve, {once: true});
          player.addEventListener('error', () => reject(new Error('Audio playback failed')), {once: true});
          player.addEventListener('playing', () => {
            if (version !== run) return;
            highlight(target);
          }, {once: true});
          player.play().catch(reject);
        });
        if (version !== run) return;
        cancelPlayback = undefined; clearHighlight(); URL.revokeObjectURL(url); url = undefined;
      }
      finished=true;
    } catch (error) {
      if (version === run && error.name !== 'AbortError') feedback.textContent = page==='book'?window.saatiBook?.speechError(error.name):words()[error.name === 'NotAllowedError' ? 2 : 3];
      if (version === run && accountPage && note.textContent) {
        const message = document.getElementById('accountMessage');
        if (!message.textContent) message.textContent=note.textContent;
        if (error.name === 'NotAllowedError') accountHear.classList.add('guidance-prompt');
      }
    } finally { if (version === run) stop(); }
    return finished;
  }
  window.saatiBookGuide=(segments,locale)=>narrate('book',segments,locale);
  window.saatiOrderGuide=(segments,locale)=>narrate('orders',segments,locale);
  window.saatiOrderNotice=(segments,locale)=>narrate('orderNotice',segments,locale);
  window.saatiPackingGuide=(segments,locale)=>narrate('packing',segments,locale);
  window.saatiJourneyGuide=async()=>{
    const segments=window.saatiJourney?.description();if(!segments?.length)return;
    const shouldResume=mode==='voice'&&voiceOn;
    pauseVoice();
    const finished=await narrate('journey',segments);
    if(finished&&shouldResume&&mode==='voice'&&!document.querySelector('#productJourney').hidden)resume();
  };
  window.saatiPhotoGuide=async()=>{
    if(!state.photo_preview||state.stage!=='photo')return;
    const shouldResume=mode==='voice'&&(voiceOn||resumeAfterCamera);
    pauseVoice();
    const finished=await narrate('photoReview');
    if(finished&&shouldResume&&mode==='voice'&&state.photo_preview&&state.stage==='photo')resume();
  };
  repeat.onclick = () => active ? stop() : narrate();
  accountHear.onclick=()=>active ? stop() : narrate();
  for(const id of ['accountLanguage','accessLanguage','startLanguage','voiceLanguage']){
    document.getElementById(id).addEventListener('change', event=>{
      const locale=event.target.value;
      if (Object.hasOwn(scripts,locale)) {
        try { window.localStorage.setItem('saathi.language',locale); } catch {}
      }
    });
  }
  document.querySelector('#accountLanguage').addEventListener('change',()=>{
    document.querySelector('#accessLanguage').value=document.querySelector('#accountLanguage').value;
    if(!document.querySelector('#voiceLogin').hidden&&document.querySelector('#voiceAccountNumber').value.trim().length===8)return;
    narrate(!document.querySelector('#speakerSetup').hidden?'enroll':!document.querySelector('#voiceLogin').hidden?'voiceLogin':'account');
  });
  document.querySelector('#accountGate').addEventListener('click',event=>{if(event.target.closest('#accountHear, #accountLanguage'))return;stop();},true);
  document.getElementById('accountGate').addEventListener('input', event=>{
    if(event.target.matches('input'))stop();
  });
  for(const id of ['chooseVoice','choosePin']){
    document.getElementById(id).addEventListener('click',()=>{if(id==='chooseVoice'&&document.getElementById('voiceAccountNumber').value.trim().length===8)return;narrate()});
  }
  window.saatiStopGuidance=stop;
  window.saatiGuidanceActive=()=>active;
  window.saatiRepeatGuidance=()=>narrate(lastGuidancePage||screen());
  window.saatiSetGuidanceRate=rate=>{guidanceRate=Math.max(.6,Math.min(1.3,rate));if(player)player.playbackRate=guidanceRate;};
  document.querySelector('#startLanguage').addEventListener('change', () => {
    if(screen()==='home' && document.getElementById('accessGate')?.hidden!==false){syncLang(language()); narrate('home');}
  });
  document.querySelector('#voiceLanguage').addEventListener('change', () => {
    stop(); repeat.textContent = words()[0];
  });
  // Cancel before the app starts listening or sends a user message.
  document.querySelector('#chatMode').addEventListener('click', () => { stop(); toolbar.hidden = false; setTimeout(() => narrate('chat'), 0); });
  document.querySelector('#voiceMode').addEventListener('click', () => { stop(); toolbar.hidden = true; }, true);
  document.querySelector('#switchMode').addEventListener('click', () => { toolbar.hidden = mode === 'voice'; });
  document.querySelector('#conversation').addEventListener('pointerdown', stop, true);
  document.querySelector('#conversation').addEventListener('click', stop, true);
  document.querySelector('#conversation').addEventListener('submit', stop, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  repeat.textContent = words()[0];
  toolbar.hidden = !['/','/home'].includes(window.location.pathname);
  const welcomeDone=window.saatiOpeningDone || Promise.resolve();
  const welcomeLine={
    'en-IN':'Welcome to Kaarigar Saathi. Let’s continue in English.',
    'hi-IN':'कारीगर साथी में आपका स्वागत है। हम हिन्दी में बात करेंगे।',
    'as-IN':'কাৰিগৰ সাথীলৈ স্বাগতম। আমি অসমীয়াত কথা পাতিম।',
    'te-IN':'కారిగర్ సాథీకి స్వాగతం. మనం తెలుగులో మాట్లాడుకుందాం.'
  };
  function welcome(page, locale) {
    if (!welcomeLine[locale] || !['account','home','chat'].includes(page)) return narrate(page);
    const target={account:'accountTitle',home:'taskTitle',chat:'message'}[page];
    return narrate(page,[[welcomeLine[locale],target],...scripts[locale][page].slice(1)]);
  }
  // An anonymous visitor never resolves saatiReady until after sign-in.
  if (window.saatiAccountChecked) {
    Promise.all([welcomeDone,window.saatiAccountChecked]).then(([locale])=>{
      if (!run && !document.hidden && !document.getElementById('accountGate').hidden) {if(screen()==='voiceLogin'&&document.getElementById('voiceAccountNumber').value.trim().length===8)return;welcome(screen(),locale);}
    });
  }
  Promise.all([welcomeDone,window.saatiReady]).then(([locale]) => {
    if (ready && !window.saatiOpeningActive?.() && !active && !voiceOn &&
        !document.getElementById('welcome').hidden && document.getElementById('accountGate').hidden) {
      welcome('home',locale);
    } else if (ready && locale && window.location.hash==='#talk' && !active && !voiceOn) {
      welcome('chat',locale);
    }
  }).catch(() => { note.textContent = words()[3]; });
})();

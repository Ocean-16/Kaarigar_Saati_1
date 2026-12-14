'use strict';
// Purposeful spoken instructions, independent of the conversation/listening loop.
(() => {
  const scripts = {
    'en-IN': {
      enroll: [['Your account is signed in. Voice comparison is optional and experimental.'], ['With your permission, record three different short sentences. Recordings are discarded after processing. An encrypted voice profile stays for up to thirty days and you can remove it here.', 'voiceConsent'], ['You can also continue using your PIN without enrolling your voice.', 'accountContinue']],
      account: [['Hello, I’m Saathi. Keep your four digit PIN private. Never say it aloud.'], ['If this is your first visit, choose Create account with a four digit PIN.', 'pinRegister'], ['If you already have an account, choose Sign in with a four digit PIN.', 'pinLogin']],
      home: [["Welcome. How can I help you today?"], ["Choose this to check your previous products and recorded sales.", "taskStats"], ["Choose this to sell a new product. I will ask for its details one at a time.", "taskSell"], ["Choose this for another question, including raw material prices.", "taskOther"]],
      chat: [['Tell me about your product or ask a question about selling.'], ['To ask by voice, tap this microphone.', 'mic']]
    },
    'hi-IN': {
      enroll: [['खाते में प्रवेश हो गया है। आवाज़ की तुलना वैकल्पिक और प्रयोगात्मक है।'], ['अनुमति देकर तीन अलग छोटे वाक्य रिकॉर्ड करें। रिकॉर्डिंग संसाधित करने के बाद हटा दी जाएगी। सुरक्षित आवाज़ प्रोफ़ाइल अधिकतम तीस दिन रहेगी। इसे यहाँ कभी भी हटा सकते हैं।', 'voiceConsent'], ['आवाज़ दर्ज किए बिना भी पिन से आगे बढ़ सकते हैं।', 'accountContinue']],
      account: [['नमस्ते, मैं साथी हूँ। अपना चार अंकों का पिन गुप्त रखें। इसे बोलकर न बताएं।'], ['पहली बार आए हैं तो नया खाता बनाएं।', 'pinRegister'], ['पहले से खाता है तो पिन से साइन इन करें।', 'pinLogin']],
      home: [["नमस्ते। आज किस काम में मदद चाहिए?"], ["पुराने सामान और दर्ज बिक्री देखने के लिए यह चुनें।", "taskStats"], ["नया सामान बेचने के लिए यह चुनें। एक एक करके जानकारी पूछूँगी।", "taskSell"], ["कच्चे माल की कीमत या कोई और सवाल पूछने के लिए यह चुनें।", "taskOther"]],
      chat: [['अपने सामान के बारे में बताएं या बिक्री के बारे में सवाल पूछें।'], ['बोलकर पूछने के लिए यह माइक्रोफ़ोन दबाएँ।', 'mic']]
    },
    'as-IN': {
      enroll: [['একাউণ্টত প্ৰৱেশ হৈছে। মাতৰ তুলনা ঐচ্ছিক আৰু পৰীক্ষামূলক।'], ['সন্মতি দি তিনিটা পৃথক সৰু বাক্য ৰেকৰ্ড কৰক। প্ৰক্ৰিয়াৰ পাছত ৰেকৰ্ডিং আঁতৰোৱা হ’ব। সুৰক্ষিত মাতৰ প্ৰফাইল সৰ্বাধিক ত্ৰিশ দিন থাকিব। ইয়াত যিকোনো সময়তে আঁতৰাব পাৰিব।', 'voiceConsent'], ['মাত পঞ্জীয়ন নকৰাকৈও পিনৰে আগবাঢ়িব পাৰে।', 'accountContinue']],
      account: [['নমস্কাৰ, মই সাথী। আপোনাৰ চাৰি অংকৰ পিন গোপনে ৰাখক। মুখেৰে কাকো নকব।'], ['প্ৰথমবাৰ আহিছে যদি নতুন একাউণ্ট খোলক।', 'pinRegister'], ['আগৰ একাউণ্ট থাকিলে পিনৰে প্ৰৱেশ কৰক।', 'pinLogin']],
      home: [["নমস্কাৰ। আজি কিহত সহায় লাগে?"], ["আগৰ সামগ্ৰী আৰু নথিভুক্ত বিক্ৰী চাবলৈ এইটো বাছক।", "taskStats"], ["নতুন সামগ্ৰী বিক্ৰী কৰিবলৈ এইটো বাছক। এটাকৈ তথ্য সুধিম।", "taskSell"], ["কেঁচামালৰ দাম বা অন্য প্ৰশ্ন সুধিবলৈ এইটো বাছক।", "taskOther"]],
      chat: [['আপোনাৰ সামগ্ৰীৰ বিষয়ে কওক বা বিক্ৰীৰ বিষয়ে প্ৰশ্ন সুধক।'], ['কথা কৈ সুধিবলৈ এই মাইক্ৰ’ফোন টিপক।', 'mic']]
    },
    'te-IN': {
      enroll: [['మీ ఖాతాలో ప్రవేశించారు. వాయిస్ పోలిక ఐచ్ఛికం మరియు ప్రయోగాత్మకం.'], ['మీ అనుమతితో మూడు వేర్వేరు చిన్న వాక్యాలు రికార్డ్ చేయండి. ప్రాసెస్ చేసిన తర్వాత రికార్డింగ్‌లు తొలగిస్తారు. సురక్షిత వాయిస్ ప్రొఫైల్ గరిష్ఠంగా ముప్పై రోజులు ఉంటుంది. ఇక్కడ ఎప్పుడైనా తొలగించవచ్చు.', 'voiceConsent'], ['వాయిస్ నమోదు చేయకుండానే పిన్తో కొనసాగవచ్చు.', 'accountContinue']],
      account: [['నమస్కారం, నేను సాథి. మీ నాలుగు అంకెల పిన్ రహస్యంగా ఉంచండి. దాన్ని బయటకు చెప్పవద్దు.'], ['మొదటిసారి అయితే పిన్ ఉపయోగించి కొత్త ఖాతాను సృష్టించండి.', 'pinRegister'], ['ఇప్పటికే ఖాతా ఉంటే పిన్ ఉపయోగించి సైన్ ఇన్ చేయండి.', 'pinLogin']],
      home: [["నమస్కారం. ఈరోజు ఏ సహాయం కావాలి?"], ["పాత వస్తువులు, నమోదైన అమ్మకాలు చూడటానికి ఇది ఎంచుకోండి.", "taskStats"], ["కొత్త వస్తువు అమ్మడానికి ఇది ఎంచుకోండి. వివరాలు ఒక్కొక్కటిగా అడుగుతాను.", "taskSell"], ["ముడి పదార్థాల ధరలు లేదా మరో ప్రశ్న కోసం ఇది ఎంచుకోండి.", "taskOther"]],
      chat: [['మీ వస్తువు గురించి చెప్పండి లేదా అమ్మకాల గురించి అడగండి.'], ['మాట్లాడి అడగడానికి ఈ మైక్రోఫోన్ నొక్కండి.', 'mic']]
    }
  };
  const voiceGuide={
    'en-IN':[['Voice sign-in is experimental. Your voice must first be enrolled from your PIN account.','voiceLoginNotice'],['Enter your account number, agree to voice processing, and get a fresh code.','voiceLoginStart'],['Say each digit slowly. Both your voice and the spoken code are checked. Imitation or replay may still pass.','voiceLoginRecord']],
    'hi-IN':[['आवाज़ से प्रवेश प्रयोगात्मक है। पहले पिन वाले खाते में आवाज़ दर्ज करें।','voiceLoginNotice'],['खाता संख्या भरें, अनुमति दें और नया कोड लें।','voiceLoginStart'],['हर अंक धीरे बोलें। आवाज़ और कोड दोनों की जाँच होगी। नकल या पुरानी रिकॉर्डिंग स्वीकार हो सकती है।','voiceLoginRecord']],
    'as-IN':[['মাতেৰে প্ৰৱেশ পৰীক্ষামূলক। প্ৰথমে পিনৰে নিজৰ মাত পঞ্জীয়ন কৰক।','voiceLoginNotice'],['একাউণ্ট নম্বৰ দিয়ক, সন্মতি দিয়ক আৰু নতুন কোড লওক।','voiceLoginStart'],['অংকবোৰ লাহে কওক। মাত আৰু কোড দুয়ো পৰীক্ষা হ’ব। নকল বা পুনৰ বজোৱা মাতো গ্ৰহণ হ’ব পাৰে।','voiceLoginRecord']],
    'te-IN':[['వాయిస్ ప్రవేశం ప్రయోగాత్మకం. మొదట పిన్ ఖాతాలో మీ వాయిస్ నమోదు చేయండి.','voiceLoginNotice'],['ఖాతా సంఖ్య ఇచ్చి అనుమతించి కొత్త కోడ్ పొందండి.','voiceLoginStart'],['ప్రతి అంకె నెమ్మదిగా చెప్పండి. వాయిస్, కోడ్ రెండూ తనిఖీ చేస్తాము. అనుకరణ లేదా పాత రికార్డింగ్ కూడా అంగీకరించవచ్చు.','voiceLoginRecord']]
  };
  for(const [locale,segments] of Object.entries(voiceGuide))scripts[locale].voiceLogin=segments;
  for(const [locale,segments] of Object.entries({"en-IN": [["These are three presentations of the same visible product. Please check the original and the clean main image.", "photoCompare"], ["If the product and its colours look right, choose Use enhanced photos, or say yes.", "photoApprove"], ["You can keep the original instead.", "photoKeep"], ["If the photo is unclear or the product is cut off, choose Take another photo.", "photoRetake"]], "hi-IN": [["उसी फोटो से तीन तस्वीरें तैयार हैं। मूल और साफ़ तस्वीर में सामान का आकार और रंग देख लें।", "photoCompare"], ["सब सही हो तो सुधारी गई तस्वीरें चुनें या हाँ कहें।", "photoApprove"], ["मूल फोटो भी रख सकते हैं।", "photoKeep"], ["फोटो साफ़ नहीं है या सामान कटा है तो दूसरी फोटो लें।", "photoRetake"]], "as-IN": [["একেখন ফটোৰ পৰা তিনিটা ৰূপ সাজু হৈছে। মূল আৰু স্পষ্ট ছবিত সামগ্ৰীৰ আকৃতি আৰু ৰং চাওক।", "photoCompare"], ["ঠিক থাকিলে উন্নত ফটো বাছক বা হয় কওক।", "photoApprove"], ["মূল ফটোও ৰাখিব পাৰে।", "photoKeep"], ["ফটো অস্পষ্ট বা সামগ্ৰী কটা হ’লে আন এখন ফটো তোলক।", "photoRetake"]], "te-IN": [["అదే ఫోటో నుంచి మూడు రూపాలు సిద్ధమయ్యాయి. అసలు, శుభ్రమైన చిత్రాల్లో వస్తువు ఆకారం, రంగు చూడండి.", "photoCompare"], ["సరిగా ఉంటే మెరుగైన ఫోటోలు ఎంచుకోండి లేదా అవును అనండి.", "photoApprove"], ["అసలు ఫోటో కూడా ఉంచవచ్చు.", "photoKeep"], ["ఫోటో స్పష్టంగా లేకపోతే లేదా వస్తువు కత్తిరించి ఉంటే మరో ఫోటో తీయండి.", "photoRetake"]]}))scripts[locale].photoReview=segments;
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
  function clearHighlight() { highlighted?.classList.remove('spoken-highlight'); highlighted = null; }
  function stop() {
    run++; active = false; controller?.abort(); controller = undefined;
    cancelPlayback?.(); cancelPlayback = undefined;
    player?.pause(); player = undefined;
    if (url) URL.revokeObjectURL(url); url = undefined;
    clearHighlight(); repeat.textContent = words()[0]; repeat.setAttribute('aria-pressed', 'false');
  }
  async function narrate(page = screen(), customSegments) {
    stop(); lastGuidancePage=page;note.textContent = '';
    const locale = language(), segments = customSegments || (page==='journey'?window.saatiJourney?.description():scripts[locale]?.[page]);
    if (!segments?.length) { note.textContent = 'Spoken guidance currently supports English, Hindi, Assamese and Telugu.'; return; }
    if (document.hidden || (window.location.pathname !== '/' && !(page==='journey' && /^\/listing\/[a-f0-9]{32}$/.test(window.location.pathname)))) return;
    active = true; repeat.textContent = words()[1]; repeat.setAttribute('aria-pressed', 'true');
    const version = run;let finished=false;
    try {
      for (const [text, target] of segments) {
        if (version !== run) return;
        const key = locale + text;
        let audio = cache.get(key);
        if (!audio) {
          controller = new AbortController();
          const response = await fetch('/api/speech', { method: 'POST', signal: controller.signal,
            headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text, language: locale}) });
          if (!response.ok) throw new Error('Speech request failed');
          audio = await response.blob();
          if (version !== run) return;
          if (cache.size >= 32) cache.delete(cache.keys().next().value);
          cache.set(key, audio);
        }
        if (version !== run) return;
        url = URL.createObjectURL(audio); player = new Audio(url);player.playbackRate=guidanceRate;
        await new Promise((resolve, reject) => {
          cancelPlayback = () => reject(new DOMException('Cancelled', 'AbortError'));
          player.addEventListener('ended', resolve, {once: true});
          player.addEventListener('error', () => reject(new Error('Audio playback failed')), {once: true});
          player.addEventListener('playing', () => {
            if (version !== run) return;
            highlighted = target ? document.getElementById(target) : null;
            highlighted?.classList.add('spoken-highlight');
          }, {once: true});
          player.play().catch(reject);
        });
        if (version !== run) return;
        cancelPlayback = undefined; clearHighlight(); URL.revokeObjectURL(url); url = undefined;
      }
      finished=true;
    } catch (error) {
      if (version === run && error.name !== 'AbortError') note.textContent = words()[error.name === 'NotAllowedError' ? 2 : 3];
      if(['account','enroll'].includes(page)&&note.textContent)document.querySelector('#accountMessage').textContent=note.textContent;
    } finally { if (version === run) stop(); }
    return finished;
  }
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
  document.querySelector('#accountHear').onclick=()=>narrate(!document.querySelector('#speakerSetup').hidden?'enroll':!document.querySelector('#voiceLogin').hidden?'voiceLogin':'account');
  document.querySelector('#accountLanguage').addEventListener('change',()=>{
    document.querySelector('#accessLanguage').value=document.querySelector('#accountLanguage').value;
    narrate(!document.querySelector('#speakerSetup').hidden?'enroll':!document.querySelector('#voiceLogin').hidden?'voiceLogin':'account');
  });
  document.querySelector('#accountGate').addEventListener('click',event=>{if(event.target.closest('#accountHear, #accountLanguage'))return;stop();},true);
  window.saatiStopGuidance=stop;
  window.saatiGuidanceActive=()=>active;
  window.saatiRepeatGuidance=()=>narrate(lastGuidancePage||screen());
  window.saatiSetGuidanceRate=rate=>{guidanceRate=Math.max(.6,Math.min(1.3,rate));if(player)player.playbackRate=guidanceRate;};
  document.querySelector('#startLanguage').addEventListener('change', () => {
    syncLang(language()); narrate('home');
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
  toolbar.hidden = window.location.pathname !== '/';
  if(document.body.classList.contains('account-pending')&&window.location.pathname==='/')narrate('account');
  window.saatiReady.then(() => { if(ready) narrate(screen()); }).catch(() => { note.textContent = words()[3]; });
})();

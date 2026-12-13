'use strict';
// Purposeful spoken instructions, independent of the conversation/listening loop.
(() => {
  // Use a local device voice when the optional server voice pack is absent.
  window.saatiReadAloud=(text,locale,register)=>new Promise((resolve,reject)=>{
    const synth=window.speechSynthesis;
    const voice=synth?.getVoices().find(v=>v.localService&&v.lang.split('-')[0]===locale.split('-')[0]);
    if(!voice)return reject(new Error('Device voice unavailable'));
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.voice=voice;utterance.lang=voice.lang;
    const timeout=setTimeout(()=>cancel(),30000);
    function cancel(){clearTimeout(timeout);synth.cancel();reject(new DOMException('Cancelled','AbortError'));}
    register(cancel);
    utterance.onend=()=>{clearTimeout(timeout);resolve();};
    utterance.onerror=()=>{clearTimeout(timeout);reject(new Error('Device speech unavailable'));};
    synth.speak(utterance);
  });
  const scripts = {
    'en-IN': {
      enroll: [['Your PIN was verified. Voice comparison is optional and experimental.'], ['With your permission, record three different short sentences. Recordings are discarded after processing. An encrypted voice profile stays for up to thirty days and you can remove it here.', 'voiceConsent'], ['You can also continue using your PIN without enrolling your voice.', 'accountContinue']],
      account: [['Hello, I’m Saathi. Keep your four digit PIN private. Never say it aloud.'], ['If this is your first visit, choose Create account with a four digit PIN.', 'pinRegister'], ['If you already have an account, choose Sign in with a four digit PIN.', 'pinLogin']],
      home: [["Your code matched. How can I help you today?"], ["Choose this to check your previous products and recorded sales.", "taskStats"], ["Choose this to sell a new product. I will ask for its details one at a time.", "taskSell"], ["Choose this for another question, including raw material prices.", "taskOther"]],
      chat: [['Tell me about your product or ask a question about selling.'], ['To ask by voice, tap this microphone.', 'mic']]
    },
    'hi-IN': {
      enroll: [['पिन की पुष्टि हो गई है। आवाज़ की तुलना वैकल्पिक और प्रयोगात्मक है।'], ['अनुमति देकर तीन अलग छोटे वाक्य रिकॉर्ड करें। रिकॉर्डिंग संसाधित करने के बाद हटा दी जाएगी। सुरक्षित आवाज़ प्रोफ़ाइल अधिकतम तीस दिन रहेगी। इसे यहाँ कभी भी हटा सकते हैं।', 'voiceConsent'], ['आवाज़ दर्ज किए बिना भी पिन से आगे बढ़ सकते हैं।', 'accountContinue']],
      account: [['नमस्ते, मैं साथी हूँ। अपना चार अंकों का पिन गुप्त रखें। इसे बोलकर न बताएं।'], ['पहली बार आए हैं तो नया खाता बनाएं।', 'pinRegister'], ['पहले से खाता है तो पिन से साइन इन करें।', 'pinLogin']],
      home: [["कोड सही है। आज किस काम में मदद चाहिए?"], ["पुराने सामान और दर्ज बिक्री देखने के लिए यह चुनें।", "taskStats"], ["नया सामान बेचने के लिए यह चुनें। एक एक करके जानकारी पूछूँगी।", "taskSell"], ["कच्चे माल की कीमत या कोई और सवाल पूछने के लिए यह चुनें।", "taskOther"]],
      chat: [['अपने सामान के बारे में बताएं या बिक्री के बारे में सवाल पूछें।'], ['बोलकर पूछने के लिए यह माइक्रोफ़ोन दबाएँ।', 'mic']]
    },
    'as-IN': {
      enroll: [['পিন নিশ্চিত হৈছে। মাতৰ তুলনা ঐচ্ছিক আৰু পৰীক্ষামূলক।'], ['সন্মতি দি তিনিটা পৃথক সৰু বাক্য ৰেকৰ্ড কৰক। প্ৰক্ৰিয়াৰ পাছত ৰেকৰ্ডিং আঁতৰোৱা হ’ব। সুৰক্ষিত মাতৰ প্ৰফাইল সৰ্বাধিক ত্ৰিশ দিন থাকিব। ইয়াত যিকোনো সময়তে আঁতৰাব পাৰিব।', 'voiceConsent'], ['মাত পঞ্জীয়ন নকৰাকৈও পিনৰে আগবাঢ়িব পাৰে।', 'accountContinue']],
      account: [['নমস্কাৰ, মই সাথী। আপোনাৰ চাৰি অংকৰ পিন গোপনে ৰাখক। মুখেৰে কাকো নকব।'], ['প্ৰথমবাৰ আহিছে যদি নতুন একাউণ্ট খোলক।', 'pinRegister'], ['আগৰ একাউণ্ট থাকিলে পিনৰে প্ৰৱেশ কৰক।', 'pinLogin']],
      home: [["কোড মিলিছে। আজি কিহত সহায় লাগে?"], ["আগৰ সামগ্ৰী আৰু নথিভুক্ত বিক্ৰী চাবলৈ এইটো বাছক।", "taskStats"], ["নতুন সামগ্ৰী বিক্ৰী কৰিবলৈ এইটো বাছক। এটাকৈ তথ্য সুধিম।", "taskSell"], ["কেঁচামালৰ দাম বা অন্য প্ৰশ্ন সুধিবলৈ এইটো বাছক।", "taskOther"]],
      chat: [['আপোনাৰ সামগ্ৰীৰ বিষয়ে কওক বা বিক্ৰীৰ বিষয়ে প্ৰশ্ন সুধক।'], ['কথা কৈ সুধিবলৈ এই মাইক্ৰ’ফোন টিপক।', 'mic']]
    },
    'te-IN': {
      enroll: [['మీ పిన్ నిర్ధారించబడింది. వాయిస్ పోలిక ఐచ్ఛికం మరియు ప్రయోగాత్మకం.'], ['మీ అనుమతితో మూడు వేర్వేరు చిన్న వాక్యాలు రికార్డ్ చేయండి. ప్రాసెస్ చేసిన తర్వాత రికార్డింగ్‌లు తొలగిస్తారు. సురక్షిత వాయిస్ ప్రొఫైల్ గరిష్ఠంగా ముప్పై రోజులు ఉంటుంది. ఇక్కడ ఎప్పుడైనా తొలగించవచ్చు.', 'voiceConsent'], ['వాయిస్ నమోదు చేయకుండానే పిన్తో కొనసాగవచ్చు.', 'accountContinue']],
      account: [['నమస్కారం, నేను సాథి. మీ నాలుగు అంకెల పిన్ రహస్యంగా ఉంచండి. దాన్ని బయటకు చెప్పవద్దు.'], ['మొదటిసారి అయితే పిన్ ఉపయోగించి కొత్త ఖాతాను సృష్టించండి.', 'pinRegister'], ['ఇప్పటికే ఖాతా ఉంటే పిన్ ఉపయోగించి సైన్ ఇన్ చేయండి.', 'pinLogin']],
      home: [["కోడ్ సరిపోయింది. ఈరోజు ఏ సహాయం కావాలి?"], ["పాత వస్తువులు, నమోదైన అమ్మకాలు చూడటానికి ఇది ఎంచుకోండి.", "taskStats"], ["కొత్త వస్తువు అమ్మడానికి ఇది ఎంచుకోండి. వివరాలు ఒక్కొక్కటిగా అడుగుతాను.", "taskSell"], ["ముడి పదార్థాల ధరలు లేదా మరో ప్రశ్న కోసం ఇది ఎంచుకోండి.", "taskOther"]],
      chat: [['మీ వస్తువు గురించి చెప్పండి లేదా అమ్మకాల గురించి అడగండి.'], ['మాట్లాడి అడగడానికి ఈ మైక్రోఫోన్ నొక్కండి.', 'mic']]
    }
  };
  const repeat = document.createElement('button');
  repeat.id = 'hearGuidance'; repeat.type = 'button'; repeat.className = 'subtle';
  const note = document.createElement('span');
  note.id = 'guidanceStatus'; note.setAttribute('role', 'status');
  const toolbar = document.createElement('div'); toolbar.className = 'guidance-toolbar';
  toolbar.append(repeat, note);
  document.querySelector('.layout').prepend(toolbar);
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
  const screen = () => !document.querySelector('#accountGate').hidden ? (document.querySelector('#pinForm').hidden?'enroll':'account') : document.querySelector('#welcome').hidden ? 'chat' : 'home';
  function clearHighlight() { highlighted?.classList.remove('spoken-highlight'); highlighted = null; }
  function stop() {
    run++; active = false; controller?.abort(); controller = undefined;
    cancelPlayback?.(); cancelPlayback = undefined;
    player?.pause(); player = undefined;
    if (url) URL.revokeObjectURL(url); url = undefined;
    clearHighlight(); repeat.textContent = words()[0]; repeat.setAttribute('aria-pressed', 'false');
  }
  async function narrate(page = screen()) {
    stop(); note.textContent = '';
    const locale = scripts[language()] ? language() : 'en-IN', segments = scripts[locale]?.[page];
    if (!segments) { note.textContent = 'Spoken guidance currently supports English, Hindi, Assamese and Telugu.'; return; }
    if (document.hidden || !['/','/home'].includes(window.location.pathname)) return;
    active = true; repeat.textContent = words()[1]; repeat.setAttribute('aria-pressed', 'true');
    const version = run;
    try {
      for (const [text, target] of segments) {
        if (version !== run) return;
        const key = locale + text;
        let audio = cache.get(key);
        if (!audio) {
          controller = new AbortController();
          const response = document.body.dataset.speech==='device'?null:await fetch('/api/speech', { method: 'POST', signal: controller.signal,
            headers: {'Content-Type': 'application/json'}, body: JSON.stringify({text, language: locale}) });
          if(version!==run)return;
          if(!response?.ok){
            highlighted=target?document.getElementById(target):null;
            highlighted?.classList.add('spoken-highlight');
            await window.saatiReadAloud(text,locale,cancel=>{cancelPlayback=cancel;});
            if(version!==run)return;
            cancelPlayback=undefined;clearHighlight();continue;
          }
          audio = await response.blob();
          if (version !== run) return;
          if (cache.size >= 32) cache.delete(cache.keys().next().value);
          cache.set(key, audio);
        }
        if (version !== run) return;
        url = URL.createObjectURL(audio); player = new Audio(url);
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
    } catch (error) {
      if (version === run && error.name !== 'AbortError') note.textContent = words()[error.name === 'NotAllowedError' ? 2 : 3];
      if(['account','enroll'].includes(page)&&note.textContent)document.querySelector('#accountMessage').textContent=note.textContent;
    } finally { if (version === run) stop(); }
  }
  repeat.onclick = () => active ? stop() : narrate();
  document.querySelector('#accountHear').onclick=()=>narrate(document.querySelector('#pinForm').hidden?'enroll':'account');
  document.querySelector('#accountLanguage').addEventListener('change',()=>{
    const choice=document.querySelector('#accountLanguage').value;
    if(!scripts[choice]){stop();return;}
    narrate(document.querySelector('#pinForm').hidden?'enroll':'account');
  });
  document.querySelector('#accountGate').addEventListener('click',event=>{if(event.target.closest('#accountHear, #accountLanguage'))return;stop();},true);
  window.saatiStopGuidance=stop;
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
  toolbar.hidden = !['/','/home'].includes(window.location.pathname);
  if(document.body.classList.contains('account-pending')&&window.location.pathname==='/')narrate('account');
  window.saatiReady.then(() => { if(ready) narrate('home'); }).catch(() => { note.textContent = words()[3]; });
})();

'use strict';
const $=id=>document.getElementById(id);
let state={stage:'chat',product:{},history:[],revision:0}, mode='chat',busy=false,chosen=null,ready=false;
let speechRate=.92;
let voiceOn=false, recognition=null, speaking=false, generation=0, restartTimer=null, silentRuns=0, speechWatch=null, voiceTranscribing=false;
const welcome='Namaste! I am Saati, your craft companion. Would you like to sell a product, check past sales, or talk about your craft?';
const greetings={'hi-IN':'नमस्ते! मैं साथी हूँ। क्या आप अपना सामान बेचना चाहते हैं या अपने काम के बारे में बात करना चाहते हैं?','kn-IN':'ನಮಸ್ಕಾರ! ನಾನು ಸಾತಿ. ನಿಮ್ಮ ಉತ್ಪನ್ನವನ್ನು ಮಾರಲು ಅಥವಾ ನಿಮ್ಮ ಕರಕುಶಲದ ಬಗ್ಗೆ ಮಾತನಾಡಲು ಬಯಸುತ್ತೀರಾ?','te-IN':'నమస్కారం! నేను సాతి. మీరు మీ వస్తువును అమ్మాలనుకుంటున్నారా లేదా మీ కళ గురించి మాట్లాడాలనుకుంటున్నారా?','ta-IN':'வணக்கம்! நான் சாதி. உங்கள் பொருளை விற்க விரும்புகிறீர்களா அல்லது உங்கள் கைவினையைப் பற்றி பேச விரும்புகிறீர்களா?','ml-IN':'നമസ്കാരം! ഞാൻ സാതി. നിങ്ങളുടെ ഉൽപ്പന്നം വിൽക്കണോ അതോ കരകൗശലത്തെക്കുറിച്ച് സംസാരിക്കണോ?','mr-IN':'नमस्कार! मी साथी आहे. तुम्हाला वस्तू विकायची आहे की तुमच्या कलेविषयी बोलायचे आहे?','bn-IN':'নমস্কার! আমি সাথী। আপনি পণ্য বিক্রি করতে চান, নাকি আপনার কাজ নিয়ে কথা বলতে চান?','gu-IN':'નમસ્તે! હું સાથી છું. તમે વસ્તુ વેચવા માંગો છો કે તમારી કળા વિશે વાત કરવા માંગો છો?','pa-IN':'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਸਾਥੀ ਹਾਂ। ਕੀ ਤੁਸੀਂ ਆਪਣੀ ਚੀਜ਼ ਵੇਚਣਾ ਚਾਹੁੰਦੇ ਹੋ ਜਾਂ ਆਪਣੇ ਕੰਮ ਬਾਰੇ ਗੱਲ ਕਰਨੀ ਹੈ?','ur-IN':'السلام علیکم! میں ساتھی ہوں۔ کیا آپ اپنا سامان بیچنا چاہتے ہیں یا اپنے ہنر کے بارے میں بات کرنا چاہتے ہیں؟'};
const languages={'en-IN':'English','as-IN':'অসমীয়া','bn-IN':'বাংলা','brx-IN':'बड़ो','doi-IN':'डोगरी','gu-IN':'ગુજરાતી','hi-IN':'हिन्दी','kn-IN':'ಕನ್ನಡ','ks-IN':'کٲشُر','kok-IN':'कोंकणी','mai-IN':'मैथिली','ml-IN':'മലയാളം','mni-IN':'Manipuri','mr-IN':'मराठी','ne-IN':'नेपाली','or-IN':'ଓଡ଼ିଆ','pa-IN':'ਪੰਜਾਬੀ','sa-IN':'संस्कृतम्','sat-IN':'Santali','sd-IN':'سنڌي','ta-IN':'தமிழ்','te-IN':'తెలుగు','ur-IN':'اردو'};
const languageSelectors=['voiceLanguage','startLanguage','accountLanguage','accessLanguage'];
const languageKey='saati-language';
let preferredLanguage;
try{
 const saved=window.localStorage?.getItem(languageKey);
 if(Object.hasOwn(languages,saved))preferredLanguage=saved;
}catch(_){} // Storage may be disabled. Keep the selection in memory for this page.
for(const id of languageSelectors)for(const [code,label] of Object.entries(languages)){
  if(!$(id)||Array.from($(id).options||[]).some(option=>option.value===code))continue;
  const opt=document.createElement('option');opt.value=code;opt.textContent=label;$(id).append(opt)}
function selected(){return $('voiceLanguage').value||'en-IN'}
$('startLanguage').onchange=()=>syncLang($('startLanguage').value);
function syncLang(lang){
 if(!Object.hasOwn(languages,lang))return;
 if(preferredLanguage!==lang){
  preferredLanguage=lang;
  try{window.localStorage?.setItem(languageKey,lang)}catch(_){}
 }
 for(const id of languageSelectors)if($(id))$(id).value=lang;
 if($('speechChoiceLabel'))$('speechChoiceLabel').textContent=speechChoiceText[lang]||speechChoiceText['en-IN'];
 if(typeof renderTaskMenu==='function')renderTaskMenu();
 window.saatiDecorate?.();
}
window.saatiSelectLanguage=syncLang;
function appendText(el,role,text){for(const part of text.split(/(\/listing\/[a-f0-9]{32}|https:\/\/[^\s<>]+)/g)){if(role==='assistant'&&(/^\/listing\/[a-f0-9]{32}$/.test(part)||part.startsWith('https://'))){const a=document.createElement('a');a.href=part;if(part.startsWith('https://'))a.target='_blank';a.rel='noopener noreferrer';a.textContent=part.startsWith('/listing/')?'Open demo listing':part;el.append(a)}else el.append(document.createTextNode(part))}}
let animatedMessageKeys=new Set(),messageKeyCounts=new Map();
function bubble(role,text,evidence){const base=JSON.stringify([role,text,evidence||'']);const occurrence=messageKeyCounts.get(base)||0;messageKeyCounts.set(base,occurrence+1);const key=JSON.stringify([base,occurrence]);const fresh=!animatedMessageKeys.has(key);animatedMessageKeys.add(key);const b=document.createElement('div');b.className='bubble '+role+(fresh?' message-arriving':'');appendText(b,role,text);if(evidence){const d=document.createElement('details');const title=document.createElement('summary');title.textContent='Details and sources';d.append(title);appendText(d,'assistant',evidence);b.append(d)}$('messages').append(b)}
function voiceStatus(text){
 $('voiceStatus').textContent=text;const active=!!recognition?.browser||recognition?.recorder?.state==='recording';$('conversation').setAttribute('data-voice-state',active?'listening':voiceTranscribing?'transcribing':speaking?'speaking':'idle');
 $('mic').setAttribute('aria-pressed',String(active));$('mic').setAttribute('aria-label',active?recordingWords().stop:recordingWords().start);
 $('mic').title=active?recordingWords().stop:recordingWords().start;
 $('mic').disabled=busy||voiceTranscribing||!!recognition?.preparing;
 $('voicePause').textContent=voiceOn?'Pause voice':'Resume voice';$('voicePause').setAttribute('aria-pressed',String(!voiceOn));
}
function stopRecognition(){clearTimeout(restartTimer);restartTimer=null;const r=recognition;recognition=null;voiceTranscribing=false;releaseRecording(r);}
function stopSpeech(){replyController?.abort();replyController=null;clearTimeout(speechWatch);speechWatch=null;speaking=false;if(window.speechSynthesis)window.speechSynthesis.cancel()}
function microphoneProblem(message){
 pauseVoice(message);
 $('error').textContent=message;
}
function pauseVoice(message='Voice paused. Tap the microphone to continue.'){generation++;voiceOn=false;stopRecognition();stopSpeech();voiceStatus(message);if(ready)render()}
function scheduleListen(delay=300){clearTimeout(restartTimer);if(mode!=='voice'||!voiceOn||busy||voiceTranscribing||speaking||!ready||document.hidden)return;const g=generation;restartTimer=setTimeout(()=>{if(g===generation)listen()},delay)}
const recordWords={
 'en-IN':{ready:'Opening microphone…',recording:'Listening… pause to send automatically.',processing:'Recognizing your message…',short:'That recording was too short. Tap the microphone and speak clearly.',failed:'I could not hear that message. Tap the microphone and try again.',permission:'Allow microphone access, then tap the microphone again.',unsupported:'Audio recording is unavailable. Check microphone permission or try Chrome or Safari.',stop:'Stop and send recording',start:'Record a voice message'},
 'hi-IN':{ready:'माइक्रोफ़ोन खुल रहा है…',recording:'सुन रही हूँ। बोलकर रुकें, संदेश अपने आप भेजा जाएगा।',processing:'आपकी बात समझ रही हूँ…',short:'रिकॉर्डिंग बहुत छोटी थी। माइक्रोफ़ोन दबाकर साफ़ बोलें।',failed:'बात साफ़ सुनाई नहीं दी। माइक्रोफ़ोन दबाकर फिर बोलें।',permission:'माइक्रोफ़ोन की अनुमति दें, फिर उसे दबाएँ।',unsupported:'रिकॉर्डिंग उपलब्ध नहीं है। माइक्रोफ़ोन की अनुमति जाँचें या क्रोम या सफारी खोलें।',stop:'रिकॉर्डिंग रोकें और भेजें',start:'बोलकर संदेश रिकॉर्ड करें'},
 'as-IN':{ready:'মাইক্ৰ’ফোন খুলি আছে…',recording:'শুনি আছোঁ। কথা কৈ ৰ’লেই বাৰ্তা নিজে পঠিওৱা হ’ব।',processing:'আপোনাৰ কথা বুজিবলৈ চেষ্টা কৰি আছোঁ…',short:'ৰেকৰ্ডিং বহুত চুটি আছিল। মাইক্ৰ’ফোন টিপি স্পষ্টকৈ কওক।',failed:'কথা স্পষ্টকৈ শুনা নগ’ল। মাইক্ৰ’ফোন টিপি আকৌ কওক।',permission:'মাইক্ৰ’ফোনৰ অনুমতি দি আকৌ টিপক।',unsupported:'ৰেকৰ্ডিং উপলব্ধ নহয়। মাইক্ৰ’ফোনৰ অনুমতি পৰীক্ষা কৰক বা ক্ৰোম বা ছাফাৰী খোলক।',stop:'ৰেকৰ্ডিং বন্ধ কৰি পঠিয়াওক',start:'মাতেৰে বাৰ্তা ৰেকৰ্ড কৰক'},
 'te-IN':{ready:'మైక్రోఫోన్ తెరుస్తున్నాము…',recording:'వింటున్నాను. మాట్లాడి ఆగితే సందేశం వెళ్తుంది.',processing:'మీ మాటలు గుర్తిస్తున్నాము…',short:'రికార్డింగ్ చాలా చిన్నగా ఉంది. మైక్రోఫోన్ నొక్కి స్పష్టంగా మాట్లాడండి.',failed:'మీ మాటలు స్పష్టంగా వినిపించలేదు. మైక్రోఫోన్ నొక్కి మళ్లీ చెప్పండి.',permission:'మైక్రోఫోన్ అనుమతి ఇచ్చి మళ్లీ నొక్కండి.',unsupported:'రికార్డింగ్ అందుబాటులో లేదు. అనుమతి తనిఖీ చేయండి లేదా క్రోమ్ లేదా సఫారీ తెరవండి.',stop:'రికార్డింగ్ ఆపి పంపండి',start:'వాయిస్ సందేశం రికార్డ్ చేయండి'}
};
const recordingWords=()=>recordWords[selected()]||recordWords['en-IN'];
function releaseRecording(r){
 if(!r)return;
 clearTimeout(r.autoStop);clearTimeout(r.deadline);
 r.stopWatch?.();r.stopWatch=null;
 if(r.browser){
  const speech=r.browser;r.browser=null;
  speech.onresult=speech.onerror=speech.onend=null;
  try{speech.abort()}catch(_){}
 }
 r.controller?.abort();r.cancelCapture?.();r.cancelCapture=null;
 if(r.recorder){r.recorder.ondataavailable=r.recorder.onstop=r.recorder.onerror=null;if(r.recorder.state==='recording')r.recorder.stop();}
 r.stream?.getTracks().forEach(track=>track.stop());r.stream=null;r.chunks=[];
}
function recordedBlob(r){return new Promise((resolve,reject)=>{
 let timer;const finish=error=>{clearTimeout(timer);r.cancelCapture=null;error?reject(error):resolve(new Blob(r.chunks,{type:r.recorder.mimeType}));};
 r.cancelCapture=()=>finish(new DOMException('Cancelled','AbortError'));
 timer=setTimeout(()=>finish(new Error('Recording did not finish')),5000);
 r.recorder.onstop=()=>finish();r.recorder.onerror=()=>finish(new Error('Recording failed'));
 if(r.recorder.state==='recording')r.recorder.stop();else finish();
});}
const encodedMessage=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
async function submitRecording(r){
 if(!r||r!==recognition||r.submitted||r.preparing)return;
 r.submitted=true;clearTimeout(r.autoStop);r.stopWatch?.();r.stopWatch=null;voiceTranscribing=true;
 try{
  const elapsed=Date.now()-r.started,blobPromise=recordedBlob(r);
  voiceStatus(recordingWords().processing);render();
  const blob=await blobPromise;
  r.stream?.getTracks().forEach(track=>track.stop());r.stream=null;
  if(r!==recognition||r.g!==generation||!voiceOn)return;
  if(elapsed<300||!blob.size){pauseVoice(recordingWords().short);return;}
  if(blob.size>3*1024*1024)throw new Error('Recording too large');
  const recording=await encodedMessage(blob);
  if(r!==recognition||r.g!==generation||!voiceOn)return;
  r.controller=new AbortController();r.deadline=setTimeout(()=>r.controller.abort(),90000);
  const result=await call('/api/transcribe',{recording,language:r.lang,expected_revision:r.revision,expected_stage:r.stage},r.controller.signal);
  clearTimeout(r.deadline);
  if(r!==recognition||r.g!==generation||!voiceOn)return;
  if(!result.text?.trim())throw new Error('No clear speech');
  await sendTranscript(r,result.text);
 }catch(error){
  if(r!==recognition||r.g!==generation)return;
  if(error.status===409){try{state=await call('/api/state');syncLang(state.language)}catch(_){}}
  $('error').textContent=error.status===401||error.status===403?'Please sign in and choose how to continue.':error.status===409?'The conversation changed. Please record again.':error.status===503&&selected()==='en-IN'?error.message:recordingWords().failed;
  pauseVoice($('error').textContent);
 }finally{releaseRecording(r);if(recognition===r){recognition=null;voiceTranscribing=false;}render();}
}
async function sendTranscript(r,text){
 if(recognition!==r||r.g!==generation||!voiceOn||document.hidden||!text.trim())return;
 recognition=null;voiceTranscribing=false;releaseRecording(r);silentRuns=0;
 $('message').value=text.trim();
 if(await send(text.trim(),{voice:true,language:r.lang,expected_revision:r.revision,expected_stage:r.stage}))$('message').value='';
}
const speechChoiceText={
 'en-IN':'Use browser speech recognition. Your browser may process audio online.',
 'hi-IN':'ब्राउज़र से आवाज़ पहचानें। आवाज़ ऑनलाइन भेजी जा सकती है।',
 'te-IN':'బ్రౌజర్ ద్వారా మాటలను గుర్తించండి. మీ స్వరం ఆన్‌లైన్‌లో పంపబడవచ్చు.',
 'as-IN':'ব্ৰাউজাৰে মাত চিনাক্ত কৰক। আপোনাৰ মাত অনলাইনত পঠিওৱা হ’ব পাৰে।'
};
function browserRecognizer(){return window.SpeechRecognition||window.webkitSpeechRecognition}
if($('speechChoice'))$('speechChoice').hidden=!browserRecognizer();
const localOnly=new Set();
const speechPreference=$('browserSpeech');
if(speechPreference){
 try{if(window.localStorage?.getItem('saati-browser-speech')==='off')speechPreference.checked=false;}catch(_){}
 speechPreference.onchange=()=>{
  localOnly.clear();
  try{window.localStorage?.setItem('saati-browser-speech',speechPreference.checked?'on':'off');}catch(_){}
 };
}
function listenInBrowser(Speech){
 const r={g:generation,lang:selected(),revision:state.revision,stage:state.stage};
 const current=()=>recognition===r&&r.g===generation&&voiceOn&&!document.hidden;
 function fallback(){
  if(!current())return;
  localOnly.add(r.lang);stopRecognition();
  if(!recordWords[r.lang]||document.body?.dataset?.hosted)return microphoneProblem(recordingWords().unsupported);
  listen();
 }
 recognition=r;
 try{
  const speech=r.browser=new Speech();
  speech.lang=r.lang;speech.continuous=false;speech.interimResults=false;speech.maxAlternatives=1;
  speech.onresult=event=>{
   if(!current()||busy||speaking)return;
   const words=[];
   for(let i=event.resultIndex||0;i<event.results.length;i++){
    const part=event.results[i];
    if(part.isFinal!==false&&part[0]?.transcript)words.push(part[0].transcript);
   }
   if(words.length)sendTranscript(r,words.join(' '));
  };
  speech.onerror=event=>{
   if(!current()||event.error==='no-speech')return;
   if(['language-not-supported','network'].includes(event.error))return fallback();
   microphoneProblem(['not-allowed','service-not-allowed'].includes(event.error)?recordingWords().permission:recordingWords().failed);
  };
  speech.onend=()=>{
   if(!current())return;
   recognition=null;r.browser=null;
   if(++silentRuns>=3)return pauseVoice(recordingWords().failed);
   voiceStatus(recordingWords().ready);scheduleListen(600);
  };
  $('error').textContent='';voiceStatus(recordingWords().recording);render();
  speech.start();
 }catch(error){
  if(error.name==='NotAllowedError')return microphoneProblem(recordingWords().permission);
  fallback();
 }
}
async function listen(){
 if(!voiceOn||mode!=='voice'||busy||voiceTranscribing||speaking||recognition||document.hidden)return;
 if(window.isSecureContext===false)return microphoneProblem('Open Saathi at localhost on this computer or use HTTPS to enable the microphone.');
 window.saatiStopGuidance?.();
 const Speech=browserRecognizer();
 if(Speech&&speechPreference?.checked&&!localOnly.has(selected()))return listenInBrowser(Speech);
 if(document.body?.dataset?.hosted)return microphoneProblem(recordingWords().unsupported);
 if(!window.MediaRecorder||!window.navigator?.mediaDevices?.getUserMedia)return microphoneProblem(recordingWords().unsupported);
 if(!recordWords[selected()]){microphoneProblem('Recorded speech supports English, Hindi, Assamese and Telugu. Please choose one of these languages.');return;}
 const r={g:generation,revision:state.revision,stage:state.stage,lang:selected(),chunks:[],preparing:true,submitted:false};recognition=r;
 voiceStatus(recordingWords().ready);render();$('error').textContent='';
 try{
  const stream=await window.navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
  if(recognition!==r||r.g!==generation||!voiceOn||document.hidden){stream.getTracks().forEach(track=>track.stop());return;}
  r.stream=stream;
  const types=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
  const mimeType=types.find(type=>window.MediaRecorder.isTypeSupported?.(type));
  r.recorder=new window.MediaRecorder(stream,mimeType?{mimeType}:{});
  r.recorder.ondataavailable=event=>{if(event.data.size)r.chunks.push(event.data);};
  r.recorder.onerror=()=>{if(recognition===r)pauseVoice(recordingWords().failed);};
  r.recorder.onstop=()=>{if(recognition===r&&!r.submitted)submitRecording(r);};
  r.started=Date.now();r.recorder.start();r.preparing=false;
  r.autoStop=setTimeout(()=>submitRecording(r),15000);
  r.stopWatch=window.saatiWatchSpeechEnd?.(stream,()=>submitRecording(r));
  voiceStatus(recordingWords().recording);render();
 }catch(error){
  if(recognition!==r)return;
  const messages={
   NotAllowedError:'Microphone blocked. Allow Microphone in the site settings beside the address bar. On Mac, also allow your browser in System Settings → Privacy & Security → Microphone.',
   NotFoundError:'No microphone found. Connect a microphone and try again.',
   NotReadableError:'The microphone is unavailable. Close other apps using it and try again.'
  };
  microphoneProblem(messages[error.name]||recordingWords().unsupported);
 }
}

function spokenText(text){return text.replace(/\/listing\/[a-f0-9]{32}/g,'').replace(/https?:\/\/[^\s<>]+/g,'').replace(/[*#`]/g,'').trim()}
let replyController=null;
async function playLocalReply(content,lang,g,finish){
 const controller=replyController=new AbortController();
 const signal=controller.signal;
 let remaining=content;
 try{
  while(remaining&&g===generation&&!signal.aborted){
   const cut=remaining.length>450?Math.max(1,remaining.lastIndexOf(' ',450)):remaining.length;
   const end=cut===1?450:cut;
   const part=remaining.slice(0,end);
   remaining=remaining.slice(end).trim();
   const response=await fetch('/api/speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:part,language:lang}),signal});
   if(!response.ok)throw Error('speech');
   const blob=await response.blob();
   if(signal.aborted||g!==generation)return;
   const url=URL.createObjectURL(blob);
   try{
    const player=new Audio(url);
    player.playbackRate=speechRate;
    await new Promise((resolve,reject)=>{
     const abort=()=>{player.pause();reject(new Error('cancelled'))};
     signal.addEventListener('abort',abort,{once:true});
     player.onended=()=>{signal.removeEventListener('abort',abort);resolve()};
     player.onerror=reject;
     player.play().catch(reject);
    });
   }finally{URL.revokeObjectURL(url)}
  }
  if(g===generation&&!signal.aborted)finish();
 }catch(error){
  if(g!==generation||signal.aborted)return;
  const message=({'te-IN':'సమాధానం వినడానికి మళ్లీ వినండి నొక్కండి.','hi-IN':'जवाब सुनने के लिए फिर से सुनें दबाएँ।','as-IN':'উত্তৰ শুনিবলৈ পুনৰ শুনক টিপক।'})[lang]||'Could not play the reply. Tap Hear reply to try again.';
  microphoneProblem(message);
 }finally{if(replyController===controller)replyController=null;}
}
function speak(text,lang,listenAfter=true){
 if(listenAfter&&(mode!=='voice'||!voiceOn))return;
 stopRecognition();stopSpeech();
 const g=++generation,ss=window.speechSynthesis,content=spokenText(text);
 const actual=selected()==='te-IN'&&/\p{Script=Telugu}/u.test(content)?'te-IN':lang||selected();
 if(!content){if(listenAfter)scheduleListen();else pauseVoice();return}
 speaking=true;voiceStatus('Saathi is speaking…');renderVoiceControls();
 const finish=()=>{
  if(g!==generation||!speaking)return;
  clearTimeout(speechWatch);speechWatch=null;speaking=false;
  renderVoiceControls();
  if(listenAfter)scheduleListen(450);else pauseVoice();
 };
 let fallbackStarted=false;
 function fallback(){
  if(g!==generation||fallbackStarted||!speaking)return;
  fallbackStarted=true;clearTimeout(speechWatch);
  ss?.cancel();
  speechWatch=setTimeout(()=>{if(g===generation&&speaking)microphoneProblem('Playback timed out. Tap Hear reply to retry.')},Math.max(30000,content.length*200));
  playLocalReply(content,actual,g,finish);
 }
 // Play a complete audio file on localhost to avoid clipped browser Telugu speech.
 if(actual==='te-IN'&&document.body?.dataset?.localTelugu)return fallback();
 if(!ss||!window.SpeechSynthesisUtterance)return fallback();
 try{
  const voices=ss.getVoices();
  const voice=voices.find(v=>v.lang.toLowerCase()===actual.toLowerCase())||voices.find(v=>v.lang.split(/[-_]/)[0]===actual.split('-')[0]);
  if(voices.length&&!voice)return fallback();
  const u=new window.SpeechSynthesisUtterance(content);
  u.lang=actual;if(voice)u.voice=voice;u.rate=speechRate;
  u.onstart=()=>{
   if(g!==generation||fallbackStarted)return;
   clearTimeout(speechWatch);speechWatch=setTimeout(fallback,Math.max(20000,content.length*180+10000));
  };
  u.onend=event=>{
   if(g!==generation||fallbackStarted||!speaking)return;
   // Some browser voices report a normal end after producing only a syllable.
   // Use a conservative minimum so a short, valid reply can still finish normally.
   const characterCount=Array.from(content.replace(/\s/g,'')).length;
   const minimumSeconds=Math.max(0,(characterCount-8)/65);
   if(Number.isFinite(event?.elapsedTime)&&event.elapsedTime<minimumSeconds){
    fallback();
    return;
   }
   finish();
  };
  u.onerror=fallback;
  speechWatch=setTimeout(fallback,3500);
  if(ss.paused)ss.resume();
  ss.speak(u);
 }catch(_){fallback()}
}
function latest(){return (state.history||[]).filter(h=>h.role==='assistant').at(-1)}
function replay(){const h=latest();const lang=selected();const text=h?.text||window.saatiTaskCopy?.[lang]?.greeting||greetings[lang]||welcome;voiceOn=true;silentRuns=0;speak(text,h?.language||lang)}
function resume(){if(!ready)return;voiceOn=true;silentRuns=0;generation++;stopRecognition();stopSpeech();return listen()}
function renderSandboxApproval(){
 const note=$('sandboxApprovalNote');
 if(!note)return;
 note.hidden=!state.sandbox_required||state.stage!=='final_confirm'||state.conversation_mode==='questions';
 note.textContent=({
  'hi-IN':'पुष्टि के बाद Amazon सैंडबॉक्स नमूने की जाँच होगी। सफल होने पर उत्पाद वर्चुअल बाज़ार में दिखेगा।',
  'te-IN':'మీరు నిర్ధారించిన తర్వాత Amazon శాండ్‌బాక్స్ నమూనాను పరీక్షిస్తాం. పరీక్ష విజయవంతమైతే వస్తువు వర్చువల్ మార్కెట్‌లో కనిపిస్తుంది.',
  'as-IN':'নিশ্চিত কৰাৰ পিছত Amazon ছেণ্ডবক্সৰ নমুনা পৰীক্ষা কৰা হ’ব। সফল হ’লে সামগ্ৰীখন ভাৰ্চুৱেল বজাৰত দেখা যাব।'
 })[selected()]||'Confirm to run the Amazon sandbox sample check. If it passes, the listing goes into the virtual marketplace.';
}
function productTaskActive(){return state.conversation_mode!=='questions'&&(!state.active_task||state.active_task==='product');}
function render(){renderSandboxApproval();renderCameraPermission();if($('resumeDraft'))$('resumeDraft').hidden=productTaskActive()||state.stage==='chat';const p=state.product||{},stage=state.stage;$('status').textContent=state.lyzr?'Saati · Demo':'Saati · Offline demo';messageKeyCounts.clear();$('conversation').setAttribute('aria-busy',String(busy||voiceTranscribing));$('conversation').setAttribute('data-task',productTaskActive()?'product':(state.active_task||'questions'));$('messages').replaceChildren();bubble('assistant',window.saatiTaskCopy?.[selected()]?.greeting||greetings[selected()]||welcome);for(const h of state.history||[])bubble(h.role,h.text,h.evidence);if(busy){const thinking=document.createElement('div');thinking.className='bubble thinking-bubble';thinking.setAttribute('role','status');const label=document.createElement('span');label.textContent=({'hi-IN':'साथी सोच रही है…','as-IN':'সাথীয়ে ভাবি আছে…','te-IN':'సాథీ ఆలోచిస్తోంది…'})[selected()]||'Saathi is thinking…';thinking.append(label);const dots=document.createElement('span');dots.className='thinking-dots';dots.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)dots.append(document.createElement('i'));thinking.append(dots);$('messages').append(thinking)}$('messages').scrollTop=$('messages').scrollHeight;$('quick').hidden=stage!=='chat';$('confirm').hidden=!productTaskActive()||!['price_confirm','final_confirm'].includes(stage);$('photoBox').hidden=!productTaskActive()||stage!=='photo';$('cancel').hidden=stage==='chat';$('approvalNote').hidden=!productTaskActive()||!['price_confirm','final_confirm'].includes(stage)||state.approval_voice||mode!=='voice';$('step').textContent=({'chat':'Ready to help','photo':'Product photo','price':'Choose selling price','price_confirm':'Confirm price','final_confirm':'Review and approve','edit':'Edit details'})[stage]||'Collecting details';if(!productTaskActive()&&stage!=='chat')$('step').textContent=({'hi-IN':'ड्राफ्ट सुरक्षित है','as-IN':'খচৰা সুৰক্ষিত আছে','te-IN':'డ్రాఫ్ట్ భద్రంగా ఉంది'})[selected()]||'Draft saved while we talk';$('details').replaceChildren();const labels={dimensions:'Dimensions',weight:'Weight',colour:'Colour',use:'Use',method:'Method',description:'Description',name:'Product',material:'Materials',story:'Story',cost:'Making cost',quantity:'Quantity',category:'Category',price:'Selling price'};for(const [k,label] of Object.entries(labels)){if(!(k in p))continue;const d=document.createElement('div');d.className='detail';const l=document.createElement('small');l.textContent=label;d.append(l,document.createTextNode((['cost','price'].includes(k)?'₹':'')+(p[k]||'Not provided')));$('details').append(d)}$('savedPhoto').hidden=!p.photo;if(p.photo)$('savedPhoto').src='/photo/'+p.photo;else $('savedPhoto').removeAttribute('src');for(const b of document.querySelectorAll('#conversation button,#cancel,#photo,#message,#voiceLanguage,#photoProductName,#photoDescription'))if(!['mic','voicePause','switchMode'].includes(b.id))b.disabled=busy||voiceTranscribing||!!recognition?.preparing;$('mic').disabled=busy||voiceTranscribing||!!recognition?.preparing;$('sidebar').hidden=listingView||!productTaskActive()||$('conversation').hidden;window.saatiPhotos?.render();renderVoiceControls();updateNavigation();renderProductJourney();}
async function call(path,payload,signal){const r=await fetch(path,payload===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal});const d=await r.json();if(!r.ok){const e=Error(d.error||'Please try again.');e.status=r.status;throw e}return d}
async function request(path,payload){if(busy||voiceTranscribing||!ready)return false;window.saatiStopGuidance?.();const previousState=state,previousStage=state.stage;busy=true;generation++;stopRecognition();stopSpeech();$('error').textContent='';if(mode==='voice')voiceStatus('Saati is thinking…');render();let response=null;try{state=await call(path,{expected_revision:state.revision,language:selected(),...payload});response=state;syncLang(state.language);return true}catch(e){const wasVoice=mode==='voice'&&voiceOn;$('error').textContent=e.message||'Could not connect. Try again.';pauseVoice('Voice paused. Please check the latest message.');if(e.status===409){try{state=await call('/api/state');syncLang(state.language)}catch(_){}}if(wasVoice){voiceOn=true;speak(path.startsWith('/api/photo/')?e.message:'Something went wrong. Please check the latest message and try again. Your saved details are safe.',path.startsWith('/api/photo/')?selected():'en-IN',false)}return false}finally{busy=false;render();if(response?.navigate&&!$('conversation').hidden&&!listingView){
  stopCamera();window.location.assign(response.navigate);
 }else if(!$('conversation').hidden&&!listingView){
  if(state.stage!=='photo'){resetPhoto();resumeAfterCamera=false;}
  const asksForCamera=response&&productTaskActive()&&state.stage==='photo'&&!state.photo_preview&&
   (previousStage!=='photo'||path==='/api/photo'||path==='/api/photo/reject');
  if(asksForCamera&&askCameraPermission()){
   const {question,lang}=cameraPermissionCopy();
   if(mode==='voice'&&voiceOn)speak(question,lang);
   else if(mode==='chat'&&(window.speechSynthesis||window.Audio))speak(question,lang,false);
  }else if(response?.reply&&path!=='/api/photo/prepare'&&!document.hidden){
   if(mode==='voice'&&voiceOn){
    const progress=window.saatiJourney?.change(previousState,state,selected())||'';
    speak([progress,response.reply].filter(Boolean).join(' '),response.speech_language);
   }
   else if(mode==='chat'&&path==='/api/chat'&&(window.speechSynthesis||window.Audio))speak(response.reply,response.speech_language,false);
  }
 }}}
function controlWords(){return window.saatiVoiceActions?.words(selected())||{};}
const voiceHints={
 'hi-IN':'माइक दबाकर बोलें। रुकते ही संदेश भेजा जाएगा। भाषा बदलने के लिए ऊपर अपनी भाषा चुनें या कहें “तेलुगु में बात करो”।',
 'te-IN':'మైక్ నొక్కి మాట్లాడండి. మాట్లాడి ఆగితే సందేశం వెళ్తుంది. భాష మార్చడానికి పైన భాషను ఎంచుకోండి లేదా “హిందీలో మాట్లాడండి” అని చెప్పండి.',
 'as-IN':'মাইক্ৰ’ফোন টিপি কথা কওক। কথা কৈ ৰ’লেই বাৰ্তা নিজে পঠিওৱা হ’ব। ভাষা সলনি কৰিবলৈ ওপৰত ভাষা বাছক।'
};
const originalVoiceHint=$('voiceInfo')?.textContent;
function renderVoiceControls(){
 if($('voiceInfo'))$('voiceInfo').textContent=voiceHints[selected()]||originalVoiceHint;
 const w=controlWords();
 if($('hearReply'))$('hearReply').textContent=speaking?({'hi-IN':'रोकें','te-IN':'ఆపండి','as-IN':'ৰখাওক'})[selected()]||'Stop audio':({'hi-IN':'जवाब सुनें','te-IN':'సమాధానం వినండి','as-IN':'উত্তৰ শুনক'})[selected()]||'Hear reply';
 if($('voiceSlower'))$('voiceSlower').textContent=w.slow_label||'Slower';
 if($('voiceSpeedLabel'))$('voiceSpeedLabel').textContent=w.rate_label||'Speaking speed';
 if($('voiceCommandHint'))$('voiceCommandHint').textContent=w.control_hint||'';
 if($('voiceSpeed')){$('voiceSpeed').value=String(speechRate);$('voiceSpeed').setAttribute('aria-label',w.rate_label||'Speaking speed');}
 if($('replay'))$('replay').textContent=w.repeat_label||'Hear again';
 if($('voicePause'))$('voicePause').textContent=voiceOn?(w.stop_label||'Stop'):(w.resume_label||'Resume voice');
}
function repeatReply(){
 if(busy||voiceTranscribing)return;
 if(window.saatiGuidanceActive?.()){window.saatiRepeatGuidance?.();return;}
 const listenAfter=mode==='voice'&&voiceOn;
 if(mode!=='voice')choose('voice',false,false,true);
 const h=latest(),lang=selected();voiceOn=true;
 speak(h?.text||window.saatiTaskCopy?.[lang]?.greeting||greetings[lang]||welcome,h?.language||lang,listenAfter);
}
function setSpeechRate(rate,repeat=false){
 speechRate=[.72,.92,1.1].includes(rate)?rate:.92;
 window.saatiSetGuidanceRate?.(speechRate/.92);renderVoiceControls();
 if(repeat)repeatReply();
}
function applyVoiceControl(action){
 if(!ready)return false;
 if(action==='back'){showStudio();return true;}
 if(action==='stop'){window.saatiStopGuidance?.();resumeAfterCamera=false;pauseVoice(controlWords().stop);return true;}
 if(['repeat','slower','faster','normal_speed'].includes(action)){
  if(action!=='repeat')setSpeechRate(action==='slower'?.72:action==='faster'?1.1:.92);
  repeatReply();return true;
 }
 return false;
}
let startingProduct=false;
function selectTaskContext(text){
 const task={'sell a new product':'product','continue my product':'product','check product stats':'records','other questions':'questions','raw material prices':'materials','my listings':'records'}[text.trim().toLowerCase()];
 if(task){state={...state,active_task:task};if(task==='product')delete state.conversation_mode;renderProductJourney();}
}
function send(t,extra={}){
 selectTaskContext(t);
 const control=window.saatiVoiceActions?.match(t);
 if(control&&applyVoiceControl(control))return Promise.resolve(true);

 if(/^(?:(?:go |take me |go back |back )?(?:to )?(?:the )?home(?: page)?|back|go back|वापस|घर वापस|পিছলৈ|వెనక్కి)[.!?।]?$/i.test(t.trim())){
  showStudio();
  return Promise.resolve(true);
 }
 if(listingView && t.trim())goHome('chat');
 if(cameraPermissionPending()&&(!extra.voice||extra.expected_revision===state.revision)){
  const answer=t.trim().toLocaleLowerCase().replace(/[.!?।。]+$/u,'');
  const {allow,decline}=cameraPermissionCopy();
  if(['yes','yes please','yes open camera','yes, open camera',allow.toLocaleLowerCase(),'हाँ','हां','হয়','হয়','అవును'].includes(answer)){
   return answerCameraPermission(true);
  }
  if(['no','not now','no thanks',decline.toLocaleLowerCase(),'नहीं','नही','নহয়','নহয়','కాదు','వద్దు'].includes(answer)){
   return answerCameraPermission(false);
  }
 }
 const photoAction=window.saatiPhotos?.command(t,extra);if(photoAction)return photoAction;
 if(!t.trim())return Promise.resolve(false);
 if(t.trim().toLowerCase()==='sell a new product'&&state.stage==='chat'&&ready&&!busy&&!voiceTranscribing){
  startingProduct=true;
  return request('/api/chat',{message:t.trim(),...extra}).finally(()=>{startingProduct=false;renderProductJourney();});
 }
 return request('/api/chat',{message:t.trim(),...extra});
}
function choose(m,listenNow=false,remember=true,quiet=false){if(!ready)return;if(remember&&!$('welcome').hidden)rememberScreen('conversation',m);mode=m;$('welcome').hidden=true;$('conversation').hidden=false;$('sidebar').hidden=false;$('voiceInfo').hidden=m!=='voice';$('voiceLanguageLabel').hidden=m!=='voice';$('voiceControls').hidden=m!=='voice';$('modeLabel').textContent=m==='voice'?'Voice conversation':'Chat mode';$('switchMode').textContent=m==='voice'?'Switch to chat':'Switch to voice';if(m==='chat')pauseVoice();render();
 if(quiet){pauseVoice();updateNavigation();return;}
 if(!chosen&&!state.photo_preview&&!$('camera').srcObject&&askCameraPermission()){
  if(m==='voice'){
   voiceOn=true;
   const {question,lang}=cameraPermissionCopy();
   speak(question,lang);
  }
 }else if(m==='voice'){if(listenNow)resume();else replay()}
 updateNavigation();}
$('chatMode').onclick=()=>{syncLang($('startLanguage').value);choose('chat')};$('voiceMode').onclick=()=>{syncLang($('startLanguage').value);choose('voice',true)};$('switchMode').onclick=()=>choose(mode==='chat'?'voice':'chat',true);$('composer').onsubmit=async e=>{e.preventDefault();const t=$('message').value;if(await send(t))$('message').value=''};
function openProductListings(){
 window.saatiStopGuidance?.();
 pauseVoice();
 stopCamera();
 window.location.assign('/listings');
}
for(const b of document.querySelectorAll('[data-msg]')){
 b.onclick=['quickStats','quickListings'].includes(b.id)?openProductListings:()=>send(b.dataset.msg);
}
$('cancel').onclick=()=>send('cancel');
$('mic').onclick=()=>{
 if(listingView)return goHome('voice');
 if(recognition?.browser){recognition.browser.stop();return;}
 if(recognition?.recorder?.state==='recording')return submitRecording(recognition);
 if(busy||voiceTranscribing||recognition?.preparing)return;
 if(mode==='chat')return choose('voice',true);
 resume();
};
$('voicePause').onclick=()=>{if(voiceOn){window.saatiStopGuidance?.();resumeAfterCamera=false;pauseVoice()}else resume()};
$('replay').onclick=repeatReply;
if($('hearReply'))$('hearReply').onclick=()=>{
 if(speaking){pauseVoice();return;}
 window.saatiStopGuidance?.();
 if(mode==='voice')return repeatReply();
 const h=latest();
 speak(h?.text||window.saatiTaskCopy?.[selected()]?.greeting||greetings[selected()]||welcome,h?.language||selected(),false);
};
if($('voiceSlower'))$('voiceSlower').onclick=()=>setSpeechRate(.72,true);
if($('voiceSpeed'))$('voiceSpeed').onchange=()=>setSpeechRate(Number($('voiceSpeed').value),speaking);
$('voiceLanguage').onchange=()=>{syncLang(selected());if(mode==='voice'){pauseVoice('Language changed. Tap the microphone to continue.');}render()};document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode==='voice'||speaking))pauseVoice('Voice paused while the page is hidden.')});window.addEventListener('pagehide',()=>pauseVoice());
// Restore before sign-in, when no authenticated account state is available.
if(preferredLanguage){
 syncLang(preferredLanguage);
 window.saatiRefreshAccountLanguage?.();
 window.saatiVoiceLogin?.render();
}
window.saatiReady=Promise.all([window.saatiAccess||Promise.resolve(),window.saatiTaskCopyReady||Promise.resolve(),window.saatiVoiceActionsReady||Promise.resolve()]).then(([locale])=>call('/api/state').then(d=>{state=d;syncLang(preferredLanguage||(d.revision?d.language:locale||d.language));ready=true;render();if(listingView)showListingBar();else if(window.location?.hash==='#talk')choose(window.history?.state?.mode||'chat',false,false,true);updateNavigation()})).catch(()=>{$('status').textContent='Cannot connect';$('error').textContent='Could not connect to Saati.'});

let listingView=window.location?.pathname.startsWith('/listing')||false;
function showListingBar(){
 $('welcome').hidden=true;
 $('conversation').hidden=false;
 $('home').hidden=false;
 $('message').placeholder='Ask Saati…';
 $('mic').title='Talk to Saati';renderProductJourney();
}
function rememberScreen(screen,nextMode=mode,replace=false){
 const history=window.history;if(!history)return;
 const method=replace?'replaceState':'pushState';
 history[method]?.({saatiScreen:screen,mode:nextMode},'',screen==='conversation'?'/#talk':'/#studio');
}
function renderProductJourney(){
 const listing=$('listingPage');
 window.saatiJourney?.render(state,{locale:selected(),visible:ready&&(listingView?!!(listing&&!listing.hidden&&listing.dataset?.publishedId):($('welcome').hidden&&!$('conversation').hidden)),publishedId:listingView?listing?.dataset?.publishedId:null,starting:!listingView&&startingProduct&&busy,busy:busy||voiceTranscribing||!!recognition});
}
function updateNavigation(){
 const back=$('navBack');if(back)back.hidden=!ready||(!listingView&&!$('welcome').hidden);
 const home=$('home');if(home)home.hidden=!listingView;
}
function showStudio(remember=true){
 if(!ready)return;
 const changed=listingView||$('welcome').hidden;
 window.saatiStopGuidance?.();pauseVoice();stopCamera();resumeAfterCamera=false;
 listingView=false;const listing=$('listingPage');if(listing)listing.hidden=true;
 $('welcome').hidden=false;$('conversation').hidden=true;$('sidebar').hidden=true;
 if(remember&&changed)rememberScreen('studio');
 window.scrollTo?.(0,0);updateNavigation();renderProductJourney();window.saatiDecorate?.();
}
function goHome(nextMode){
 window.saatiStopGuidance?.();pauseVoice();stopCamera();
 listingView=false;const listing=$('listingPage');if(listing)listing.hidden=true;
 $('home').hidden=true;$('message').placeholder='Tell Saati something…';
 rememberScreen('conversation',nextMode);window.scrollTo?.(0,0);choose(nextMode,true,false);
}
function navigateBack(){
 if(!$('accountGate')?.hidden&&!$('speakerSetup')?.hidden){$('accountContinue')?.onclick?.();return;}
 if(listingView){window.location.assign(window.location.pathname.startsWith('/listing/')?'/listings':'/#studio');return;}
 showStudio();
}
$('home').onclick=()=>showStudio();
const backButton=$('navBack');if(backButton)backButton.onclick=navigateBack;
document.querySelector?.('.brand')?.addEventListener('click',event=>{if(ready){event.preventDefault();showStudio();}});
window.addEventListener('popstate',()=>{
 window.saatiStopGuidance?.();pauseVoice();stopCamera();
 if(window.location.pathname.startsWith('/listing')){window.location.reload();return;}
 listingView=false;const listing=$('listingPage');if(listing)listing.hidden=true;
 if(window.location.hash==='#talk')choose(window.history?.state?.mode||'chat',false,false,true);
 else showStudio(false);
});
window.addEventListener('pageshow',e=>{if(e.persisted)window.location.reload()});

let cameraGeneration=0,resumeAfterCamera=false,cameraPermissionRevision=null,cameraOpening=false;
const cameraCopy={
 'en-IN':['May I open the camera to take a product photo?','Yes, open camera','Not now','You can open the camera whenever you are ready.'],
 'hi-IN':['क्या मैं सामान की फ़ोटो लेने के लिए कैमरा खोलूँ?','हाँ, कैमरा खोलें','अभी नहीं','जब आप तैयार हों, कैमरा खोल सकते हैं।'],
 'as-IN':['সামগ্ৰীৰ ফটো তুলিবলৈ কেমেৰা খুলিব পাৰোঁনে?','হয়, কেমেৰা খোলক','এতিয়া নহয়','সাজু হ’লে কেমেৰা খুলিব পাৰিব।'],
 'te-IN':['వస్తువు ఫోటో తీయడానికి కెమెరా తెరవనా?','అవును, కెమెరా తెరవండి','ఇప్పుడు వద్దు','మీరు సిద్ధంగా ఉన్నప్పుడు కెమెరా తెరవవచ్చు.']
};
function cameraPermissionCopy(){
 const lang=Object.hasOwn(cameraCopy,selected())?selected():'en-IN';
 const [question,allow,decline,later]=cameraCopy[lang];
 return {lang,question,allow,decline,later};
}
function canAskForCamera(){
 if(!productTaskActive())return false;
 return state.stage==='photo'&&state.conversation_mode!=='questions'&&!listingView&&
  !document.hidden&&!$('conversation').hidden&&!cameraOpening&&!$('camera').srcObject;
}
function cameraPermissionPending(){
 return cameraPermissionRevision!==null&&cameraPermissionRevision===state.revision&&canAskForCamera();
}
function renderCameraPermission(){
 const pending=cameraPermissionPending();
 $('cameraPermission').hidden=!pending;
 if(!pending)return;
 const {question,allow,decline}=cameraPermissionCopy();
 $('cameraQuestion').textContent=question;
 $('cameraYes').textContent=allow;
 $('cameraNo').textContent=decline;
}
function askCameraPermission(){
 if(busy||!canAskForCamera())return false;
 cameraPermissionRevision=state.revision;
 renderCameraPermission();
 $('cameraStatus').textContent='';
 $('photoBox').scrollIntoView({block:'center'});
 return true;
}
async function answerCameraPermission(approved){
 if(busy||!cameraPermissionPending())return false;
 cameraPermissionRevision=null;
 renderCameraPermission();
 if(approved){
  await startCamera();
 }else{
  const {later,lang}=cameraPermissionCopy();
  $('cameraStatus').textContent=later;
  if(mode==='voice'&&voiceOn)speak(later,lang);
 }
 return true;
}
const camera=$('camera');
function stopCamera(){
 cameraOpening=false;
 cameraPermissionRevision=null;
 $('cameraPermission').hidden=true;
 cameraGeneration++;
 camera.srcObject?.getTracks().forEach(track=>track.stop());
 camera.srcObject=null;
 camera.hidden=$('capture').hidden=$('closeCamera').hidden=true;
 $('openCamera').hidden=false;
 $('cameraStatus').textContent='';
}
function resetPhoto(){
 stopCamera();
 chosen=null;
 $('preview').removeAttribute('src');
 $('preview').hidden=$('sendPhoto').hidden=true;
 $('openCamera').textContent='Open camera';
}
async function startCamera(){
 if(!canAskForCamera())return;
 resetPhoto();
 const token=cameraGeneration;
 if(mode==='voice'){resumeAfterCamera=voiceOn||resumeAfterCamera;pauseVoice('Voice paused for the camera.')}
 $('photoBox').scrollIntoView({block:'center'});
 if(!window.navigator.mediaDevices?.getUserMedia){
  $('cameraStatus').textContent='Camera unavailable. Open Saati over HTTPS or localhost in a camera-enabled browser.';
  return;
 }
 $('cameraStatus').textContent='Opening camera…';
 cameraOpening=true;
 $('openCamera').hidden=true;
 $('closeCamera').hidden=false;
 try{
  const stream=await window.navigator.mediaDevices.getUserMedia({
   video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200}},audio:false
  });
  if(token!==cameraGeneration){stream.getTracks().forEach(track=>track.stop());return}
  camera.srcObject=stream;
  camera.hidden=false;
  await camera.play();
  if(token!==cameraGeneration)return;
  cameraOpening=false;
  $('capture').hidden=false;
  $('cameraStatus').textContent='';
  $('photoBox').scrollIntoView({block:'center'});
 }catch(e){
  if(token!==cameraGeneration)return;
  stopCamera();
  $('cameraStatus').textContent=e.name==='NotAllowedError'?'Allow camera access in your browser, then tap Open camera.':'Camera unavailable. Close other camera apps and try again.';
 }
}
$('openCamera').onclick=()=>{
 if(askCameraPermission()&&mode==='voice'){
  voiceOn=true;
  const {question,lang}=cameraPermissionCopy();
  speak(question,lang);
 }
};
$('cameraYes').onclick=()=>answerCameraPermission(true);
$('cameraNo').onclick=()=>answerCameraPermission(false);
$('closeCamera').onclick=stopCamera;
$('capture').onclick=()=>{
 if(!camera.srcObject||!camera.videoWidth||camera.readyState<2)return;
 const frame=document.createElement('canvas');
 const scale=Math.min(1,1920/Math.max(camera.videoWidth,camera.videoHeight));
 frame.width=Math.round(camera.videoWidth*scale);
 frame.height=Math.round(camera.videoHeight*scale);
 frame.getContext('2d').drawImage(camera,0,0,frame.width,frame.height);
 chosen=frame.toDataURL('image/jpeg',.92);
 stopCamera();
 $('preview').src=chosen;
 $('preview').hidden=$('sendPhoto').hidden=false;
 $('openCamera').textContent='Retake';
};
$('sendPhoto').onclick=async()=>{
 if(!chosen||busy)return;
 if(mode==='voice'&&resumeAfterCamera)voiceOn=true;
 await request('/api/photo',{image:chosen.split(',')[1]});
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){resumeAfterCamera=false;stopCamera()}});
window.addEventListener('pagehide',resetPhoto);

if(window.visualViewport){
 const viewport=window.visualViewport;
 const fitKeyboard=()=>{
  const editing=document.activeElement===$('message');
  const inset=editing&&viewport.scale===1?Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop):0;
  document.documentElement.style.setProperty('--keyboard',inset+'px');
 };
 viewport.addEventListener('resize',fitKeyboard);
 viewport.addEventListener('scroll',fitKeyboard);
 $('message').addEventListener('focus',fitKeyboard);
 $('message').addEventListener('blur',fitKeyboard);
}

'use strict';
const $=id=>document.getElementById(id);
let state={stage:'chat',product:{},history:[],revision:0}, mode='chat',busy=false,chosen=null,ready=false;
let speechRate=.92;
let voiceOn=false, recognition=null, speaking=false, generation=0, restartTimer=null, silentRuns=0, speechWatch=null, voiceTranscribing=false;
const welcome='Namaste! I am Saati, your craft companion. Would you like to sell a product, check past sales, or talk about your craft?';
const greetings={'hi-IN':'नमस्ते! मैं साथी हूँ। क्या आप अपना सामान बेचना चाहते हैं या अपने काम के बारे में बात करना चाहते हैं?','kn-IN':'ನಮಸ್ಕಾರ! ನಾನು ಸಾತಿ. ನಿಮ್ಮ ಉತ್ಪನ್ನವನ್ನು ಮಾರಲು ಅಥವಾ ನಿಮ್ಮ ಕರಕುಶಲದ ಬಗ್ಗೆ ಮಾತನಾಡಲು ಬಯಸುತ್ತೀರಾ?','te-IN':'నమస్కారం! నేను సాతి. మీరు మీ వస్తువును అమ్మాలనుకుంటున్నారా లేదా మీ కళ గురించి మాట్లాడాలనుకుంటున్నారా?','ta-IN':'வணக்கம்! நான் சாதி. உங்கள் பொருளை விற்க விரும்புகிறீர்களா அல்லது உங்கள் கைவினையைப் பற்றி பேச விரும்புகிறீர்களா?','ml-IN':'നമസ്കാരം! ഞാൻ സാതി. നിങ്ങളുടെ ഉൽപ്പന്നം വിൽക്കണോ അതോ കരകൗശലത്തെക്കുറിച്ച് സംസാരിക്കണോ?','mr-IN':'नमस्कार! मी साथी आहे. तुम्हाला वस्तू विकायची आहे की तुमच्या कलेविषयी बोलायचे आहे?','bn-IN':'নমস্কার! আমি সাথী। আপনি পণ্য বিক্রি করতে চান, নাকি আপনার কাজ নিয়ে কথা বলতে চান?','gu-IN':'નમસ્તે! હું સાથી છું. તમે વસ્તુ વેચવા માંગો છો કે તમારી કળા વિશે વાત કરવા માંગો છો?','pa-IN':'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਸਾਥੀ ਹਾਂ। ਕੀ ਤੁਸੀਂ ਆਪਣੀ ਚੀਜ਼ ਵੇਚਣਾ ਚਾਹੁੰਦੇ ਹੋ ਜਾਂ ਆਪਣੇ ਕੰਮ ਬਾਰੇ ਗੱਲ ਕਰਨੀ ਹੈ?','ur-IN':'السلام علیکم! میں ساتھی ہوں۔ کیا آپ اپنا سامان بیچنا چاہتے ہیں یا اپنے ہنر کے بارے میں بات کرنا چاہتے ہیں؟'};
const languages={'en-IN':'English','as-IN':'অসমীয়া','bn-IN':'বাংলা','brx-IN':'बड़ो','doi-IN':'डोगरी','gu-IN':'ગુજરાતી','hi-IN':'हिन्दी','kn-IN':'ಕನ್ನಡ','ks-IN':'کٲشُر','kok-IN':'कोंकणी','mai-IN':'मैथिली','ml-IN':'മലയാളം','mni-IN':'Manipuri','mr-IN':'मराठी','ne-IN':'नेपाली','or-IN':'ଓଡ଼ିଆ','pa-IN':'ਪੰਜਾਬੀ','sa-IN':'संस्कृतम्','sat-IN':'Santali','sd-IN':'سنڌي','ta-IN':'தமிழ்','te-IN':'తెలుగు','ur-IN':'اردو'};
for(const id of ['voiceLanguage','startLanguage','accountLanguage','accessLanguage'])for(const [code,label] of Object.entries(languages)){
  if(!$(id)||Array.from($(id).options||[]).some(option=>option.value===code))continue;
  const opt=document.createElement('option');opt.value=code;opt.textContent=label;$(id).append(opt)}
function selected(){return $('voiceLanguage').value||'en-IN'}
$('startLanguage').onchange=()=>syncLang($('startLanguage').value);
function syncLang(lang){if(languages[lang]){$('voiceLanguage').value=lang;$('startLanguage').value=lang;try{window.localStorage?.setItem('saathi.language',lang)}catch(_){}}if(typeof renderTaskMenu==='function')renderTaskMenu()}
function appendText(el,role,text,linkLabel){for(const part of text.split(/(\/listing\/[a-f0-9]{32}|https:\/\/[^\s<>]+)/g)){if(role==='assistant'&&(/^\/listing\/[a-f0-9]{32}$/.test(part)||part.startsWith('https://'))){const a=document.createElement('a');a.href=part;if(part.startsWith('https://'))a.target='_blank';a.rel='noopener noreferrer';a.textContent=part.startsWith('/listing/')?'Open demo listing':part.startsWith('https://www.google.com/maps/search/?')?(taskCopy()?.packaging_supplier_link||'Find packaging suppliers'):(linkLabel||part);el.append(a)}else el.append(document.createTextNode(part))}}
let animatedMessageKeys=new Set(),messageKeyCounts=new Map();
function bubble(role,text,evidence,marketMatches=false){const base=JSON.stringify([role,text,evidence||'']);const occurrence=messageKeyCounts.get(base)||0;messageKeyCounts.set(base,occurrence+1);const key=JSON.stringify([base,occurrence]);const fresh=!animatedMessageKeys.has(key);animatedMessageKeys.add(key);const b=document.createElement('div');b.className='bubble '+role+(fresh?' message-arriving':'');appendText(b,role,text);if(evidence){const d=document.createElement('details');const title=document.createElement('summary');title.textContent=marketMatches?'Market listings and prices':'Details and sources';d.open=marketMatches;d.append(title);appendText(d,'assistant',evidence,marketMatches?'View listing':undefined);b.append(d)}$('messages').append(b)}
function voiceStatus(text){
 window.saatiBook?.status(text);
 window.saatiOrders?.status(text);
 $('voiceStatus').textContent=text;const active=!!recognition?.browser||recognition?.recorder?.state==='recording';$('conversation').setAttribute('data-voice-state',active?'listening':voiceTranscribing?'transcribing':speaking?'speaking':'idle');
 $('mic').setAttribute('aria-pressed',String(active));$('mic').setAttribute('aria-label',active?recordingWords().stop:recordingWords().start);
 $('mic').title=active?recordingWords().stop:recordingWords().start;
 $('mic').disabled=busy||voiceTranscribing||!!recognition?.preparing;
 $('voicePause').textContent=voiceOn?'Pause voice':'Resume voice';$('voicePause').setAttribute('aria-pressed',String(!voiceOn));
}
function stopRecognition(){clearTimeout(restartTimer);restartTimer=null;const r=recognition;recognition=null;voiceTranscribing=false;releaseRecording(r);}
function stopSpeech(){window.saatiFlower?.stopSynth();window.saatiFlower?.waiting('reply',false);cancelReplyAudio();clearTimeout(speechWatch);speechWatch=null;speaking=false;if(window.speechSynthesis)window.speechSynthesis.cancel()}
function pauseVoice(message='Voice paused. Tap the microphone to continue.'){generation++;voiceOn=false;stopRecognition();stopSpeech();voiceStatus(message);if(ready)render()}
function scheduleListen(delay=300){clearTimeout(restartTimer);if(mode!=='voice'||!voiceOn||busy||voiceTranscribing||speaking||!ready||document.hidden)return;const g=generation;restartTimer=setTimeout(()=>{if(g===generation)listen()},delay)}
const recordWords={
 'en-IN':{ready:'Opening microphone…',recording:'Recording… tap the microphone again to send.',processing:'Recognizing your message…',short:'That recording was too short. Tap the microphone and speak clearly.',failed:'I could not hear that message. Tap the microphone and try again.',permission:'Allow microphone access, then tap the microphone again.',unsupported:'Audio recording is unavailable. Check microphone permission or try Chrome or Safari.',stop:'Stop and send recording',start:'Record a voice message'},
 'hi-IN':{ready:'माइक्रोफ़ोन खुल रहा है…',recording:'रिकॉर्डिंग चल रही है। भेजने के लिए माइक्रोफ़ोन फिर दबाएँ।',processing:'आपकी बात समझ रही हूँ…',short:'रिकॉर्डिंग बहुत छोटी थी। माइक्रोफ़ोन दबाकर साफ़ बोलें।',failed:'बात साफ़ सुनाई नहीं दी। माइक्रोफ़ोन दबाकर फिर बोलें।',permission:'माइक्रोफ़ोन की अनुमति दें, फिर उसे दबाएँ।',unsupported:'रिकॉर्डिंग उपलब्ध नहीं है। माइक्रोफ़ोन की अनुमति जाँचें या क्रोम या सफारी खोलें।',stop:'रिकॉर्डिंग रोकें और भेजें',start:'बोलकर संदेश रिकॉर्ड करें'},
 'as-IN':{ready:'মাইক্ৰ’ফোন খুলি আছে…',recording:'ৰেকৰ্ডিং চলি আছে। পঠিয়াবলৈ মাইক্ৰ’ফোন আকৌ টিপক।',processing:'আপোনাৰ কথা বুজিবলৈ চেষ্টা কৰি আছোঁ…',short:'ৰেকৰ্ডিং বহুত চুটি আছিল। মাইক্ৰ’ফোন টিপি স্পষ্টকৈ কওক।',failed:'কথা স্পষ্টকৈ শুনা নগ’ল। মাইক্ৰ’ফোন টিপি আকৌ কওক।',permission:'মাইক্ৰ’ফোনৰ অনুমতি দি আকৌ টিপক।',unsupported:'ৰেকৰ্ডিং উপলব্ধ নহয়। মাইক্ৰ’ফোনৰ অনুমতি পৰীক্ষা কৰক বা ক্ৰোম বা ছাফাৰী খোলক।',stop:'ৰেকৰ্ডিং বন্ধ কৰি পঠিয়াওক',start:'মাতেৰে বাৰ্তা ৰেকৰ্ড কৰক'},
 'te-IN':{ready:'మైక్రోఫోన్ తెరుస్తున్నాము…',recording:'రికార్డ్ అవుతోంది. పంపడానికి మైక్రోఫోన్ మళ్లీ నొక్కండి.',processing:'మీ మాటలు గుర్తిస్తున్నాము…',short:'రికార్డింగ్ చాలా చిన్నగా ఉంది. మైక్రోఫోన్ నొక్కి స్పష్టంగా మాట్లాడండి.',failed:'మీ మాటలు స్పష్టంగా వినిపించలేదు. మైక్రోఫోన్ నొక్కి మళ్లీ చెప్పండి.',permission:'మైక్రోఫోన్ అనుమతి ఇచ్చి మళ్లీ నొక్కండి.',unsupported:'రికార్డింగ్ అందుబాటులో లేదు. అనుమతి తనిఖీ చేయండి లేదా క్రోమ్ లేదా సఫారీ తెరవండి.',stop:'రికార్డింగ్ ఆపి పంపండి',start:'వాయిస్ సందేశం రికార్డ్ చేయండి'},
 'kn-IN':{ready:'ಮೈಕ್ರೊಫೋನ್ ತೆರೆಯುತ್ತಿದೆ…',recording:'ರೆಕಾರ್ಡಿಂಗ್ ನಡೆಯುತ್ತಿದೆ. ಕಳುಹಿಸಲು ಮೈಕ್ರೊಫೋನ್ ಮತ್ತೆ ಒತ್ತಿ.',processing:'ನಿಮ್ಮ ಮಾತನ್ನು ಗುರುತಿಸುತ್ತಿದ್ದೇನೆ…',short:'ರೆಕಾರ್ಡಿಂಗ್ ತುಂಬಾ ಚಿಕ್ಕದಾಗಿದೆ. ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',failed:'ನಿಮ್ಮ ಮಾತು ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',permission:'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನೀಡಿ, ನಂತರ ಮತ್ತೆ ಒತ್ತಿ.',unsupported:'ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ. ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',stop:'ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ ಕಳುಹಿಸಿ',start:'ಧ್ವನಿ ಸಂದೇಶ ರೆಕಾರ್ಡ್ ಮಾಡಿ'}
};
const recordingWords=()=>recordWords[selected()]||recordWords['en-IN'];
function releaseRecording(r){
 if(!r)return;
 if(r.browser){r.browser.onresult=r.browser.onerror=r.browser.onend=null;try{r.browser.abort()}catch(_){}r.browser=null;}
 r.releaseMeter?.();r.releaseMeter=null;
 clearTimeout(r.autoStop);clearTimeout(r.deadline);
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
 r.releaseMeter?.();r.releaseMeter=null;
 r.submitted=true;clearTimeout(r.autoStop);voiceTranscribing=true;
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
  recognition=null;voiceTranscribing=false;releaseRecording(r);silentRuns=0;
  if(r.bookCallback){voiceOn=false;voiceStatus('');r.bookCallback(result.text);return}
  $('message').value=result.text;
  if(await send(result.text,{voice:true,language:r.lang,expected_revision:r.revision,expected_stage:r.stage}))$('message').value='';
 }catch(error){
  if(r!==recognition||r.g!==generation)return;
  if(error.status===409){try{state=await call('/api/state');syncLang(state.language)}catch(_){}}
  $('error').textContent=error.status===401||error.status===403?'Please sign in and choose how to continue.':error.status===409?'The conversation changed. Please record again.':recordingWords().failed;
  pauseVoice($('error').textContent);
 }finally{releaseRecording(r);if(recognition===r){recognition=null;voiceTranscribing=false;}render();}
}
async function sendTranscript(r,text){
 if(recognition!==r||r.g!==generation||!voiceOn||document.hidden||!text.trim())return;
 recognition=null;voiceTranscribing=false;releaseRecording(r);silentRuns=0;
 if(r.bookCallback){voiceOn=false;voiceStatus('');r.bookCallback(text.trim());return;}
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
if($('speechChoice'))$('speechChoice').hidden=!browserRecognizer()||document.body?.dataset?.hosted!=='true';
const localOnly=new Set();
const speechPreference=$('browserSpeech');
if(speechPreference){
 speechPreference.checked=document.body?.dataset?.hosted==='true'&&document.body?.dataset?.voiceServer!=='true';
 try{const saved=window.localStorage?.getItem('saati-browser-speech');if(saved==='off')speechPreference.checked=false;else if(saved==='on')speechPreference.checked=true;}catch(_){}
 speechPreference.onchange=()=>{
  localOnly.clear();
  try{window.localStorage?.setItem('saati-browser-speech',speechPreference.checked?'on':'off');}catch(_){}
 };
}
function listenInBrowser(Speech,bookCallback){
 const r={bookCallback,g:generation,lang:selected(),revision:state.revision,stage:state.stage};
 const current=()=>recognition===r&&r.g===generation&&voiceOn&&!document.hidden;
 function fallback(){
  if(!current())return;
  localOnly.add(r.lang);stopRecognition();
  if(!recordWords[r.lang]||(document.body?.dataset?.hosted&&document.body?.dataset?.voiceServer!=='true'))return pauseVoice(recordingWords().unsupported);
  listen(bookCallback);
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
   pauseVoice(['not-allowed','service-not-allowed'].includes(event.error)?recordingWords().permission:recordingWords().failed);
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
  if(error.name==='NotAllowedError')return pauseVoice(recordingWords().permission);
  fallback();
 }
}
async function listen(bookCallback){
 if(!voiceOn||(!bookCallback&&mode!=='voice')||busy||voiceTranscribing||speaking||recognition||document.hidden)return;
 const Speech=browserRecognizer();
 if(Speech&&speechPreference?.checked&&!localOnly.has(selected())){window.saatiStopGuidance?.();return listenInBrowser(Speech,bookCallback);}
 if(document.body?.dataset?.hosted==='true'&&document.body?.dataset?.voiceServer!=='true')return pauseVoice(recordingWords().unsupported);
 if(!window.MediaRecorder||!window.navigator?.mediaDevices?.getUserMedia){pauseVoice(recordingWords().unsupported);return;}
 if(!recordWords[selected()]){pauseVoice('Recorded speech supports English, Hindi, Assamese, Telugu, and Kannada.');return;}
 window.saatiStopGuidance?.();
 const r={bookCallback,g:generation,revision:state.revision,stage:state.stage,lang:selected(),chunks:[],preparing:true,submitted:false};recognition=r;
 voiceStatus(recordingWords().ready);render();$('error').textContent='';
 try{
  const stream=await window.navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false});
  if(recognition!==r||r.g!==generation||!voiceOn||document.hidden){stream.getTracks().forEach(track=>track.stop());return;}
  r.stream=stream;
  const types=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'];
  const mimeType=types.find(type=>window.MediaRecorder.isTypeSupported(type));
  r.recorder=new window.MediaRecorder(stream,mimeType?{mimeType}:{});
  r.recorder.ondataavailable=event=>{if(event.data.size)r.chunks.push(event.data);};
  r.recorder.onerror=()=>{if(recognition===r)pauseVoice(recordingWords().failed);};
  r.recorder.onstop=()=>{if(recognition===r&&!r.submitted)submitRecording(r);};
  r.started=Date.now();r.recorder.start();r.preparing=false;
  r.releaseMeter=window.saatiWatchSpeechEnd?.(stream,bookCallback?()=>submitRecording(r):undefined);
  r.autoStop=setTimeout(()=>submitRecording(r),15000);
  voiceStatus(recordingWords().recording);render();
 }catch(error){if(recognition===r)pauseVoice(recordingWords().permission);}
}

function spokenText(text){return text.replace(/\/listing\/[a-f0-9]{32}/g,'').replace(/https?:\/\/[^\s<>]+/g,'').replace(/[*#`]/g,'').trim()}
let replyAudio;
function cancelReplyAudio(){
 const job=replyAudio;
 replyAudio=null;
 if(!job)return;
 job.controller.abort();
 job.player?.pause();
 if(job.url)URL.revokeObjectURL(job.url);
}
function* speechParts(content){
 // Keep each phrase within the speech endpoint's 500-character limit.
 while(content.length>500){
  const sample=content.slice(0,500);
  const boundary=Math.max(...['. ','। ','? ','! '].map(mark=>sample.lastIndexOf(mark)));
  const cut=boundary>180?boundary+1:sample.lastIndexOf(' ')>0?sample.lastIndexOf(' '):500;
  yield content.slice(0,cut);
  content=content.slice(cut).trimStart();
 }
 if(content)yield content;
}
async function macReply(content,language,g,finish,fallback){
 const job=replyAudio={controller:new AbortController()};
 let started=false;
 try{
  for(const text of speechParts(content)){
   const response=await fetch('/api/speech',{method:'POST',signal:job.controller.signal,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({text,language})});
   if(!response.ok)throw Error('Speech unavailable');
   const audio=await response.blob();
   if(g!==generation||job!==replyAudio)return;
   job.url=URL.createObjectURL(audio);
   const player=job.player=new Audio(job.url);
   window.saatiFlower?.track(player,audio);
   player.playbackRate=speechRate/.92;
   await new Promise((resolve,reject)=>{
    job.controller.signal.addEventListener('abort',reject,{once:true});
    player.onended=resolve;
    player.onerror=reject;
    player.play().then(()=>{started=true},reject);
   });
   URL.revokeObjectURL(job.url);
   job.url=null;
   if(g!==generation||job!==replyAudio)return;
  }
  replyAudio=null;
  finish();
 }catch(_){
  if(g!==generation||job!==replyAudio)return;
  cancelReplyAudio();
  if(!started)fallback();
  else pauseVoice('The spoken reply stopped. Tap Hear again to repeat it.');
 }
}
function speak(text,lang,listenAfter=true){
 if(listenAfter&&(mode!=='voice'||!voiceOn))return;
 window.saatiStopGuidance?.();
 stopRecognition();stopSpeech();
 const g=++generation,content=spokenText(text),actual=lang||selected();
 if(!content){scheduleListen();return}
 speaking=true;window.saatiFlower?.waiting('reply',true);voiceStatus('Saathi is speaking…');
 const finish=()=>{
  if(g!==generation)return;
  window.saatiFlower?.stopSynth();window.saatiFlower?.waiting('reply',false);
  clearTimeout(speechWatch);speechWatch=null;speaking=false;
  if(listenAfter)scheduleListen(450);
  else pauseVoice("Voice paused. Tap the microphone to continue.");
 };
 function browserReply(){
  const ss=window.speechSynthesis;
  if(!ss||!window.SpeechSynthesisUtterance){pauseVoice('Spoken replies are not available. You can read Saathi’s answer or use chat.');return}
  const voices=ss.getVoices();
  const matching=voices.filter(v=>v.lang.split(/[-_]/)[0]===actual.split('-')[0]);
  const voice=matching.find(v=>/^(Tara|Lekha|Geeta|Soumya)\b/i.test(v.name))||
   matching.find(v=>v.lang.toLowerCase()===actual.toLowerCase())||matching[0];
  if(voices.length&&!voice){pauseVoice('No matching spoken voice is installed for '+(languages[actual]||actual)+'. You can read the reply or choose a supported language.');return}
  const u=new SpeechSynthesisUtterance(content);
  u.lang=actual;if(voice)u.voice=voice;u.rate=speechRate;
  window.saatiFlower?.synth(u);
  u.onend=finish;
  u.onerror=()=>{if(g===generation)pauseVoice('I could not speak that reply. Read it on screen, then resume.')};
  try{ss.speak(u)}catch(_){pauseVoice('Spoken replies are unavailable. Try chat.')}
 }
 speechWatch=setTimeout(()=>{if(g===generation&&speaking)pauseVoice('The spoken reply stopped. Read the message or replay it.')},Math.max(20000,content.length*180+10000));
 if(document.body?.dataset?.hosted==='true'||(document.body?.dataset?.macVoice==='true'&&['en-IN','hi-IN','te-IN','kn-IN'].includes(actual))){
  macReply(content,actual,g,finish,browserReply);
 }else browserReply();
}
function latest(){return (state.history||[]).filter(h=>h.role==='assistant').at(-1)}
function replay(){const h=latest();const lang=selected();const text=h?.text||window.saatiTaskCopy?.[lang]?.greeting||greetings[lang]||welcome;voiceOn=true;silentRuns=0;speak(text,h?.language||lang)}
function resume(){if(!ready)return;voiceOn=true;silentRuns=0;generation++;stopRecognition();stopSpeech();if(productTaskActive()&&['price_confirm','final_confirm'].includes(state.stage)){replay();return}scheduleListen(0)}
function productTaskActive(){return state.conversation_mode!=='questions'&&(!state.active_task||state.active_task==='product');}
function render(){if($('resumeDraft'))$('resumeDraft').hidden=productTaskActive()||state.stage==='chat';const p=state.product||{},stage=state.stage;$('status').textContent=state.lyzr?'Saati · Demo':'Saati · Offline demo';messageKeyCounts.clear();$('conversation').setAttribute('aria-busy',String(busy||voiceTranscribing));$('conversation').setAttribute('data-task',productTaskActive()?'product':(state.active_task||'questions'));$('messages').replaceChildren();if(!window.saatiPacking?.render(state)){bubble('assistant',window.saatiTaskCopy?.[selected()]?.greeting||greetings[selected()]||welcome);for(const h of state.history||[])bubble(h.role,h.text,h.evidence,h.market_matches);}if(busy){const thinking=document.createElement('div');thinking.className='bubble thinking-bubble';thinking.setAttribute('role','status');const label=document.createElement('span');label.textContent=({'hi-IN':'साथी सोच रही है…','as-IN':'সাথীয়ে ভাবি আছে…','te-IN':'సాథీ ఆలోచిస్తోంది…'})[selected()]||'Saathi is thinking…';thinking.append(label);const dots=document.createElement('span');dots.className='thinking-dots';dots.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)dots.append(document.createElement('i'));thinking.append(dots);$('messages').append(thinking)}$('messages').scrollTop=$('messages').scrollHeight;$('quick').hidden=stage!=='chat';$('confirm').hidden=!productTaskActive()||!['price_confirm','final_confirm'].includes(stage);$('photoBox').hidden=!productTaskActive()||stage!=='photo';$('cancel').hidden=stage==='chat';$('approvalNote').hidden=!productTaskActive()||!['price_confirm','final_confirm'].includes(stage)||state.approval_voice||mode!=='voice';const stageNames={
 'en-IN':['Ready to help','Product photo','Choose selling price','Confirm price','Review and approve','Edit details','Product details'],
 'hi-IN':['मदद के लिए तैयार','सामान की तस्वीर','बिक्री का दाम','दाम की पुष्टि','जाँच और मंज़ूरी','जानकारी बदलें','सामान की जानकारी'],
 'as-IN':['সহায়ৰ বাবে সাজু','সামগ্ৰীৰ ছবি','বিক্ৰীৰ দাম','দাম নিশ্চিত কৰক','চাওক আৰু অনুমোদন দিয়ক','তথ্য সলনি কৰক','সামগ্ৰীৰ তথ্য'],
 'te-IN':['సహాయానికి సిద్ధం','వస్తువు ఫోటో','అమ్మకం ధర','ధర నిర్ధారణ','పరిశీలించి ఆమోదించండి','వివరాలు మార్చండి','వస్తువు వివరాలు']
 };$('step').textContent=(stageNames[selected()]||stageNames['en-IN'])[['chat','photo','price','price_confirm','final_confirm','edit'].indexOf(stage)===-1?6:['chat','photo','price','price_confirm','final_confirm','edit'].indexOf(stage)];if(!productTaskActive()&&stage!=='chat')$('step').textContent=({'hi-IN':'ड्राफ्ट सुरक्षित है','as-IN':'খচৰা সুৰক্ষিত আছে','te-IN':'డ్రాఫ్ట్ భద్రంగా ఉంది'})[selected()]||'Draft saved while we talk';$('details').replaceChildren();const labels={dimensions:'Dimensions',weight:'Weight',colour:'Colour',use:'Use',method:'Method',description:'Description',name:'Product',material:'Materials',story:'Story',cost:'Making cost',quantity:'Quantity',category:'Category',price:'Selling price'};for(const [k,label] of Object.entries(labels)){if(!(k in p))continue;const d=document.createElement('div');d.className='detail';const l=document.createElement('small');l.textContent=label;d.append(l,document.createTextNode((['cost','price'].includes(k)?'₹':'')+(p[k]||'Not provided')));$('details').append(d)}$('savedPhoto').hidden=!p.photo;if(p.photo)$('savedPhoto').src='/photo/'+p.photo;else $('savedPhoto').removeAttribute('src');for(const b of document.querySelectorAll('#conversation button,#cancel,#photo,#message,#voiceLanguage,#photoProductName,#photoDescription'))if(!['mic','voicePause','switchMode'].includes(b.id))b.disabled=busy||voiceTranscribing||!!recognition?.preparing;$('mic').disabled=busy||voiceTranscribing||!!recognition?.preparing;$('sidebar').hidden=listingView||!productTaskActive()||$('conversation').hidden||(stage==='collect:name'&&!Object.keys(p).length);window.saatiPhotos?.render();renderVoiceControls();updateNavigation();renderProductJourney();}
async function call(path,payload,signal){const r=await fetch(path,payload===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal});const d=await r.json();if(!r.ok){const e=Error(d.error||'Please try again.');e.status=r.status;throw e}return d}
async function request(path,payload){if(busy||voiceTranscribing||!ready)return false;window.saatiStopGuidance?.();const previousState=state,previousStage=state.stage;busy=true;generation++;stopRecognition();stopSpeech();$('error').textContent='';if(mode==='voice')voiceStatus('Saati is thinking…');render();let response=null;try{state=await call(path,{expected_revision:state.revision,language:selected(),...payload});response=state;syncLang(state.language);
 if(path==='/api/photo/approve'&&state.stage!=='photo')window.saatiFlower?.bloom();
 return true}catch(e){const wasVoice=mode==='voice'&&voiceOn;$('error').textContent=e.message||'Could not connect. Try again.';pauseVoice('Voice paused. Please check the latest message.');if(e.status===409){try{state=await call('/api/state');syncLang(state.language)}catch(_){}}if(wasVoice){voiceOn=true;speak(path.startsWith('/api/photo/')?e.message:'Something went wrong. Please check the latest message and try again. Your saved details are safe.',path.startsWith('/api/photo/')?selected():'en-IN',false)}return false}finally{busy=false;render();if(response?.navigate&&!$('conversation').hidden&&!listingView){
  if(previousStage==='final_confirm'&&state.stage==='chat')window.saatiFlower?.publish(response.navigate);
  stopCamera();window.location.assign(response.navigate);
 }else if(!$('conversation').hidden&&!listingView){
  if(state.stage!=='photo'){resetPhoto();resumeAfterCamera=false;}
  else if(productTaskActive()&&(previousStage!=='photo'||(response&&path==='/api/photo')))openCamera();
  if(response?.active_task==='packaging'&&(response.packaging_request||response.packaging_result)&&window.saatiPacking)window.saatiPacking.explain(response,mode==='voice'&&voiceOn);
  else if(response&&mode==='voice'&&voiceOn){const progress=window.saatiJourney?.change(previousState,state,selected())||'';speak([progress,response.reply].filter(Boolean).join(' '),response.speech_language);}
 }}}
function controlWords(){return window.saatiVoiceActions?.words(selected())||{};}
function renderVoiceControls(){
 const w=controlWords();if($('voiceSlower'))$('voiceSlower').textContent=w.slow_label||'Slower';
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
function selectTaskContext(text){
 const task={'sell a new product':'product','continue my product':'product','check product stats':'records','other questions':'questions','raw material prices':'materials','packaging help':'packaging','my listings':'records'}[text.trim().toLowerCase()];
 if(task){state={...state,active_task:task};if(task==='product')delete state.conversation_mode;renderProductJourney();}
}
function send(t,extra={}){
 if(window.saatiBook?.accept(t)||window.saatiOrders?.accept(t))return Promise.resolve(true);
 selectTaskContext(t);
 const control=window.saatiVoiceActions?.match(t);
 if(control&&applyVoiceControl(control))return Promise.resolve(true);

 if(/^(?:(?:go |take me |go back |back )?(?:to )?(?:the )?home(?: page)?|back|go back|वापस|घर वापस|পিছলৈ|వెనక్కి)[.!?।]?$/i.test(t.trim())){
  showStudio();
  return Promise.resolve(true);
 }
 if(listingView && t.trim())goHome('chat');
 const photoAction=window.saatiPhotos?.command(t,extra);if(photoAction)return photoAction;
 if(t.trim())return request('/api/chat',{message:t.trim(),...extra});return Promise.resolve(false)}
function choose(m,listenNow=false,remember=true,quiet=false){if(!ready)return;if(remember&&!$('welcome').hidden){rememberScreen('conversation',m);window.scrollTo?.(0,0);}mode=m;$('welcome').hidden=true;$('conversation').hidden=false;$('sidebar').hidden=false;$('voiceInfo').hidden=m!=='voice';$('voiceLanguageLabel').hidden=true;$('voiceControls').hidden=m!=='voice';$('modeLabel').textContent=m==='voice'?'Voice conversation':'Chat mode';$('switchMode').textContent=m==='voice'?'Switch to chat':'Switch to voice';if(m==='chat')pauseVoice();render();
 if(quiet){pauseVoice();updateNavigation();return;}
 if(productTaskActive()&&state.stage==='photo'&&!chosen&&!$('camera').srcObject&&(!listenNow||m==='chat'))openCamera();
 else if(m==='voice'){if(listenNow)resume();else replay()}updateNavigation();}
$('chatMode').onclick=()=>{syncLang($('startLanguage').value);choose('chat')};$('voiceMode').onclick=()=>{syncLang($('startLanguage').value);choose('voice')};$('switchMode').onclick=()=>choose(mode==='chat'?'voice':'chat');$('composer').onsubmit=async e=>{e.preventDefault();const t=$('message').value;if(await send(t))$('message').value=''};for(const b of document.querySelectorAll('[data-msg]'))b.onclick=()=>send(b.dataset.msg);$('cancel').onclick=()=>send('cancel');
$('mic').onclick=()=>{
 if(listingView)return goHome('voice');
 if(recognition?.browser)return recognition.browser.stop();
 if(recognition?.recorder?.state==='recording')return submitRecording(recognition);
 if(busy||voiceTranscribing||recognition?.preparing)return;
 if(mode==='chat')return choose('voice',true);
 resume();
};
$('voicePause').onclick=()=>{if(voiceOn){window.saatiStopGuidance?.();resumeAfterCamera=false;pauseVoice()}else resume()};
$('replay').onclick=repeatReply;
if($('hearReply'))$('hearReply').onclick=()=>{const text=(state.history||[]).filter(h=>h.role==='assistant').at(-1)?.text;if(text)speak(text,selected(),false);};
if($('voiceSlower'))$('voiceSlower').onclick=()=>setSpeechRate(.72,true);
if($('voiceSpeed'))$('voiceSpeed').onchange=()=>setSpeechRate(Number($('voiceSpeed').value),speaking);
$('voiceLanguage').onchange=()=>{syncLang(selected());if(mode==='voice'){pauseVoice('Language changed. Tap the microphone to continue.');}render()};document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode==='voice'||recognition?.bookCallback))pauseVoice('Voice paused while the page is hidden.')});window.addEventListener('pagehide',()=>pauseVoice());
function requestedVoiceLaunch(){
 const hash=window.location?.hash;
 if(!hash?.startsWith('#voice-'))return false;
 try{
  const saved=JSON.parse(localStorage.getItem('saathi.voiceLaunch'));
  if(saved?.token!==hash.slice(7))return false;
  localStorage.removeItem('saathi.voiceLaunch');
  return Date.now()-saved.time<15000;
 }catch{return false}
}
window.saatiReady=Promise.all([window.saatiAccess||Promise.resolve(),window.saatiTaskCopyReady||Promise.resolve(),window.saatiVoiceActionsReady||Promise.resolve()]).then(([locale])=>call('/api/state').then(d=>{state=d;let remembered;try{remembered=window.localStorage?.getItem('saathi.language')}catch(_){}syncLang(remembered||locale||d.language);ready=true;render();if(listingView)showListingBar();else if(requestedVoiceLaunch())goHome('voice');else if(window.location?.hash==='#talk')choose(window.history?.state?.mode||'chat',false,false,true);updateNavigation()})).catch(()=>{$('status').setAttribute('role','alert');$('status').textContent='Cannot connect';$('error').textContent='Could not connect to Saati.'});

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
 window.saatiJourney?.render(state,{locale:selected(),visible:ready&&(listingView?!!(listing&&!listing.hidden&&listing.dataset?.publishedId):($('welcome').hidden&&!$('conversation').hidden)),publishedId:listingView?listing?.dataset?.publishedId:null,busy:busy||voiceTranscribing||!!recognition});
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

let cameraGeneration=0,resumeAfterCamera=false;
const camera=$('camera');
function stopCamera(){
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
async function openCamera(){
 if(state.stage!=='photo'||!productTaskActive()||listingView||document.hidden)return;
 resetPhoto();
 const token=cameraGeneration;
 if(mode==='voice'){resumeAfterCamera=voiceOn||resumeAfterCamera;pauseVoice('Voice paused for the camera.')}
 $('photoBox').scrollIntoView({block:'center'});
 if(!window.navigator.mediaDevices?.getUserMedia){
  $('cameraStatus').textContent='Camera unavailable. Open Saati over HTTPS or localhost in a camera-enabled browser.';
  return;
 }
 $('cameraStatus').textContent='Opening camera…';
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
  $('capture').hidden=false;
  $('cameraStatus').textContent='';
  $('photoBox').scrollIntoView({block:'center'});
 }catch(e){
  if(token!==cameraGeneration)return;
  stopCamera();
  $('cameraStatus').textContent=e.name==='NotAllowedError'?'Allow camera access in your browser, then tap Open camera.':'Camera unavailable. Close other camera apps and try again.';
 }
}
$('openCamera').onclick=openCamera;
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

'use strict';
const $=id=>document.getElementById(id);
let state={stage:'chat',product:{},history:[],revision:0}, mode='chat',busy=false,chosen=null,ready=false;
let voiceOn=false, recognition=null, speaking=false, generation=0, restartTimer=null, silentRuns=0, speechWatch=null;
const welcome='Namaste! I am Saati, your craft companion. Would you like to sell a product, check past sales, or talk about your craft?';
const greetings={'hi-IN':'नमस्ते! मैं साथी हूँ। क्या आप अपना सामान बेचना चाहते हैं या अपने काम के बारे में बात करना चाहते हैं?','kn-IN':'ನಮಸ್ಕಾರ! ನಾನು ಸಾತಿ. ನಿಮ್ಮ ಉತ್ಪನ್ನವನ್ನು ಮಾರಲು ಅಥವಾ ನಿಮ್ಮ ಕರಕುಶಲದ ಬಗ್ಗೆ ಮಾತನಾಡಲು ಬಯಸುತ್ತೀರಾ?','te-IN':'నమస్కారం! నేను సాతి. మీరు మీ వస్తువును అమ్మాలనుకుంటున్నారా లేదా మీ కళ గురించి మాట్లాడాలనుకుంటున్నారా?','ta-IN':'வணக்கம்! நான் சாதி. உங்கள் பொருளை விற்க விரும்புகிறீர்களா அல்லது உங்கள் கைவினையைப் பற்றி பேச விரும்புகிறீர்களா?','ml-IN':'നമസ്കാരം! ഞാൻ സാതി. നിങ്ങളുടെ ഉൽപ്പന്നം വിൽക്കണോ അതോ കരകൗശലത്തെക്കുറിച്ച് സംസാരിക്കണോ?','mr-IN':'नमस्कार! मी साथी आहे. तुम्हाला वस्तू विकायची आहे की तुमच्या कलेविषयी बोलायचे आहे?','bn-IN':'নমস্কার! আমি সাথী। আপনি পণ্য বিক্রি করতে চান, নাকি আপনার কাজ নিয়ে কথা বলতে চান?','gu-IN':'નમસ્તે! હું સાથી છું. તમે વસ્તુ વેચવા માંગો છો કે તમારી કળા વિશે વાત કરવા માંગો છો?','pa-IN':'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਸਾਥੀ ਹਾਂ। ਕੀ ਤੁਸੀਂ ਆਪਣੀ ਚੀਜ਼ ਵੇਚਣਾ ਚਾਹੁੰਦੇ ਹੋ ਜਾਂ ਆਪਣੇ ਕੰਮ ਬਾਰੇ ਗੱਲ ਕਰਨੀ ਹੈ?','ur-IN':'السلام علیکم! میں ساتھی ہوں۔ کیا آپ اپنا سامان بیچنا چاہتے ہیں یا اپنے ہنر کے بارے میں بات کرنا چاہتے ہیں؟'};
const languages={'en-IN':'English','as-IN':'অসমীয়া','bn-IN':'বাংলা','brx-IN':'बड़ो','doi-IN':'डोगरी','gu-IN':'ગુજરાતી','hi-IN':'हिन्दी','kn-IN':'ಕನ್ನಡ','ks-IN':'کٲشُر','kok-IN':'कोंकणी','mai-IN':'मैथिली','ml-IN':'മലയാളം','mni-IN':'Manipuri','mr-IN':'मराठी','ne-IN':'नेपाली','or-IN':'ଓଡ଼ିଆ','pa-IN':'ਪੰਜਾਬੀ','sa-IN':'संस्कृतम्','sat-IN':'Santali','sd-IN':'سنڌي','ta-IN':'தமிழ்','te-IN':'తెలుగు','ur-IN':'اردو'};
for(const id of ['accountLanguage','accessLanguage','voiceLanguage','startLanguage'])for(const [code,label] of Object.entries(languages)){const opt=document.createElement('option');opt.value=code;opt.textContent=label;$(id).append(opt)}
function selected(){return $('voiceLanguage').value||'en-IN'}
function syncLang(lang){if(languages[lang]){$('voiceLanguage').value=lang;$('startLanguage').value=lang}if(typeof renderTaskMenu==='function')renderTaskMenu()}
function appendText(el,role,text){for(const part of text.split(/(\/listing\/[a-f0-9]{32}|https:\/\/[^\s<>]+)/g)){if(role==='assistant'&&(/^\/listing\/[a-f0-9]{32}$/.test(part)||part.startsWith('https://'))){const a=document.createElement('a');a.href=part;if(part.startsWith('https://'))a.target='_blank';a.rel='noopener noreferrer';a.textContent=part.startsWith('/listing/')?'Open demo listing':part;el.append(a)}else el.append(document.createTextNode(part))}}
function bubble(role,text,evidence){const b=document.createElement('div');b.className='bubble '+role;appendText(b,role,text);if(evidence){const d=document.createElement('details');const title=document.createElement('summary');title.textContent='Details and sources';d.append(title);appendText(d,'assistant',evidence);b.append(d)}$('messages').append(b)}
function voiceStatus(text){$('voiceStatus').textContent=text;$('mic').setAttribute('aria-pressed',String(voiceOn));$('mic').setAttribute('aria-label',voiceOn?'Pause voice conversation':'Resume voice conversation');$('mic').title=voiceOn?'Pause listening':'Resume listening';$('voicePause').textContent=voiceOn?'Pause voice':'Resume voice';$('voicePause').setAttribute('aria-pressed',String(!voiceOn))}
function stopRecognition(){clearTimeout(restartTimer);restartTimer=null;const r=recognition;recognition=null;if(r){r.onresult=r.onend=r.onerror=null;try{r.abort()}catch(_){}}}
function stopSpeech(){clearTimeout(speechWatch);speechWatch=null;speaking=false;if(window.speechSynthesis)window.speechSynthesis.cancel()}
function pauseVoice(message='Voice paused. Tap the microphone to continue.'){generation++;voiceOn=false;stopRecognition();stopSpeech();voiceStatus(message)}
function scheduleListen(delay=300){clearTimeout(restartTimer);if(mode!=='voice'||!voiceOn||busy||speaking||!ready||document.hidden)return;const g=generation;restartTimer=setTimeout(()=>{if(g===generation)listen()},delay)}
function listen(){if(!voiceOn||mode!=='voice'||busy||speaking||recognition||document.hidden)return;const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){pauseVoice('Speech recognition is unavailable. Try Chrome or Edge, or use chat.');return}
 const r=new Speech(),g=generation,revision=state.revision,stage=state.stage,lang=selected();recognition=r;r.lang=lang;r.continuous=false;r.interimResults=false;r.maxAlternatives=1;let sent=false;
 r.onresult=e=>{if(g!==generation||recognition!==r||sent||!voiceOn||busy||speaking)return;let text='';for(let i=e.resultIndex||0;i<e.results.length;i++){if(e.results[i].isFinal!==false)text+=' '+e.results[i][0].transcript}text=text.trim();if(!text)return;sent=true;silentRuns=0;stopRecognition();$('message').value=text;send(text,{voice:true,expected_revision:revision,expected_stage:stage,language:lang}).then(ok=>{if(ok)$('message').value=''})};
 r.onerror=e=>{if(g!==generation||recognition!==r)return;const reason=e.error||'';if(reason==='no-speech'){return}pauseVoice(reason==='not-allowed'||reason==='service-not-allowed'?'Microphone permission is needed. Allow it, then resume.':reason==='language-not-supported'?'Speech is not available in this language. Choose another language or type.':'I could not hear you. Resume voice or type your message.')};
 r.onend=()=>{if(g!==generation||recognition!==r)return;recognition=null;if(sent)return;silentRuns++;if(silentRuns>=3){pauseVoice('I did not hear anything. Tap the microphone when you are ready.');return}scheduleListen(600)};
 try{r.start();voiceStatus('Listening… speak when ready.')}catch(_){pauseVoice('Could not start the microphone. Tap to retry.')}
}
function spokenText(text){return text.replace(/\/listing\/[a-f0-9]{32}/g,'').replace(/https?:\/\/[^\s<>]+/g,'').replace(/[*#`]/g,'').trim()}
function speak(text,lang,listenAfter=true){if(mode!=='voice'||!voiceOn)return;stopRecognition();stopSpeech();const g=++generation;const ss=window.speechSynthesis;if(!ss||!window.SpeechSynthesisUtterance){pauseVoice('Spoken replies are not available. You can read Saati’s answer or use chat.');return}
 const content=spokenText(text);if(!content){scheduleListen();return}const actual=lang||selected();const voices=ss.getVoices();const voice=voices.find(v=>v.lang.toLowerCase()===actual.toLowerCase())||voices.find(v=>v.lang.split('-')[0]===actual.split('-')[0]);
 if(voices.length&&!voice){pauseVoice('No matching spoken voice is installed for '+(languages[actual]||actual)+'. You can read the reply or choose a supported language.');return}
 const u=new SpeechSynthesisUtterance(content);u.lang=actual;if(voice)u.voice=voice;u.rate=.92;speaking=true;voiceStatus('Saati is speaking…');
 const finish=()=>{if(g!==generation)return;clearTimeout(speechWatch);speechWatch=null;speaking=false;if(listenAfter)scheduleListen(450);else pauseVoice("Voice paused. Tap the microphone to continue.")};
 u.onend=finish;u.onerror=()=>{if(g===generation)pauseVoice('I could not speak that reply. Read it on screen, then resume.')};
 // Do not automatically listen when synthesis silently stalls. Require a manual resume.
 speechWatch=setTimeout(()=>{if(g===generation&&speaking)pauseVoice('The spoken reply stopped. Read the message or replay it.')},Math.max(20000,content.length*180+10000));
 try{ss.speak(u)}catch(_){pauseVoice('Spoken replies are unavailable. Try chat.')}
}
function latest(){return (state.history||[]).filter(h=>h.role==='assistant').at(-1)}
function replay(){const h=latest();const lang=selected();const text=h?.text||window.saatiTaskCopy?.[lang]?.greeting||greetings[lang]||welcome;voiceOn=true;silentRuns=0;speak(text,h?.language||(greetings[lang]?lang:'en-IN'))}
function resume(){if(!ready)return;voiceOn=true;silentRuns=0;generation++;stopRecognition();stopSpeech();if(['price_confirm','final_confirm'].includes(state.stage)){replay();return}scheduleListen(0)}
function render(){const p=state.product||{},stage=state.stage;$('status').textContent=state.lyzr?'Saati · AI chat':'Saati · Offline';
 $('restartNotice').hidden=state.auto_enhance===true;
 $('visionOption').hidden=listingView||stage!=='photo'||!state.vision_configured;
 $('analyzePhoto').disabled=busy;
 $('previewOptions').hidden=stage!=='final_confirm';
 if(stage!=='final_confirm')$('artisan').value='';
 $('artisan').disabled=busy;
 $('approve').textContent=stage==='price_confirm'?'Confirm price':'Confirm & preview';
 $('messages').replaceChildren();bubble('assistant',window.saatiTaskCopy?.[selected()]?.greeting||greetings[selected()]||welcome);for(const h of state.history||[])bubble(h.role,h.text,h.evidence);if(busy)bubble('assistant','Saati is thinking…');$('messages').scrollTop=$('messages').scrollHeight;$('quick').hidden=stage!=='chat';$('confirm').hidden=!['price_confirm','final_confirm'].includes(stage);$('photoBox').hidden=stage!=='photo';$('cancel').hidden=stage==='chat';$('approvalNote').hidden=!['price_confirm','final_confirm'].includes(stage)||state.approval_voice||mode!=='voice';$('step').textContent=({'chat':'Ready to help','photo':'Product photo','price':'Choose selling price','price_confirm':'Confirm price','final_confirm':'Review and approve','edit':'Edit details'})[stage]||'Collecting details';$('details').replaceChildren();const labels={dimensions:'Dimensions',weight:'Weight',colour:'Colour',use:'Use',method:'Method',description:'Description',name:'Product',material:'Materials',story:'Story',cost:'Making cost',quantity:'Quantity',category:'Category',price:'Selling price'};for(const [k,label] of Object.entries(labels)){if(!(k in p))continue;const d=document.createElement('div');d.className='detail';const l=document.createElement('small');l.textContent=label;d.append(l,document.createTextNode((['cost','price'].includes(k)?'₹':'')+(p[k]||'Not provided')));$('details').append(d)}$('savedPhoto').hidden=!p.photo;if(p.photo)$('savedPhoto').src='/photo/'+p.photo;else $('savedPhoto').removeAttribute('src');for(const b of document.querySelectorAll('#conversation button,#cancel,#photo,#message,#voiceLanguage'))if(!['mic','voicePause','switchMode'].includes(b.id))b.disabled=busy;}
async function call(path,payload){const r=await fetch(path,payload===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok){if(d.account_required||d.access_required)window.location.assign('/');const e=Error(d.error||'Please try again.');e.status=r.status;throw e}return d}
async function request(path,payload){if(busy||!ready)return false;window.saatiStopGuidance?.();const previousStage=state.stage;
 if(previousStage==='final_confirm')payload.artisan=$('artisan').value;
 busy=true;generation++;stopRecognition();stopSpeech();$('error').textContent='';if(mode==='voice')voiceStatus('Saati is thinking…');render();let response=null;try{state=await call(path,{expected_revision:state.revision,language:selected(),use_ai:path==='/api/chat',...payload});response=state;syncLang(state.language);return true}catch(e){const wasVoice=mode==='voice'&&voiceOn;$('error').textContent=e.status?e.message:'I couldn’t reach Saati. Check your connection and try again.';pauseVoice('Voice paused. Please check the latest message.');if(e.status===409){try{state=await call('/api/state');syncLang(state.language)}catch(_){}}if(wasVoice){voiceOn=true;speak('Something went wrong. Please check the latest message and try again. Your saved details are safe.','en-IN',false)}return false}finally{busy=false;render();if(response?.navigate){
  stopCamera();window.location.assign(response.navigate);
 }else{
  if(state.stage!=='photo'){resetPhoto();resumeAfterCamera=false;}
  else if(response&&path==='/api/photo'){
   if(mode==='voice'&&voiceOn)speak(response.reply,response.speech_language,false);
   else pauseVoice('Check the photo before continuing.');
   resetPhoto();
   $('openCamera').textContent='Retake photo';
   $('cameraStatus').textContent=response.reply;
   $('photoBox').scrollIntoView({block:'center'});
  }else if(previousStage!=='photo')openCamera();
  if(response&&mode==='voice'&&voiceOn&&!speaking)speak(response.reply,response.speech_language);
 }}}
function send(t,extra={}){
 if(listingView && t.trim())goHome('chat');
 if(/^(?:go |take me |go back |back )?(?:to )?(?:the )?home(?: page)?[.!?]?$/i.test(t.trim())){
  if(voiceOn)pauseVoice();
  return Promise.resolve(true);
 }
 if(t.trim())return request('/api/chat',{message:t.trim(),...extra});return Promise.resolve(false)}
function choose(m,listenNow=false){if(!ready)return;mode=m;$('welcome').hidden=true;$('conversation').hidden=false;$('sidebar').hidden=false;$('voiceInfo').hidden=m!=='voice';$('voiceLanguageLabel').hidden=m!=='voice';$('voiceControls').hidden=m!=='voice';$('modeLabel').textContent=m==='voice'?'Voice conversation':'Chat mode';$('switchMode').textContent=m==='voice'?'Switch to chat':'Switch to voice';if(m==='chat')pauseVoice();render();
 if(window.matchMedia?.('(max-width:760px)').matches&&!listingView)$('conversation').scrollIntoView({block:'start'});
 if(state.stage==='photo'&&!chosen&&!$('camera').srcObject&&(!listenNow||m==='chat'))openCamera();
 else if(m==='voice'){if(listenNow)resume();else replay()}}
$('chatMode').onclick=()=>{syncLang($('startLanguage').value);choose('chat')};$('voiceMode').onclick=()=>{syncLang($('startLanguage').value);choose('voice')};$('switchMode').onclick=()=>choose(mode==='chat'?'voice':'chat');$('composer').onsubmit=async e=>{e.preventDefault();const t=$('message').value;if(await send(t))$('message').value=''};for(const b of document.querySelectorAll('[data-msg]'))b.onclick=()=>send(b.dataset.msg);$('cancel').onclick=()=>send('cancel');
$('mic').onclick=$('voicePause').onclick=()=>{
 if(listingView)return goHome('voice');
 if(mode==='chat')return choose('voice',true);
 if(voiceOn){resumeAfterCamera=false;pauseVoice()}else resume();
};$('replay').onclick=()=>{if(!busy)replay()};$('voiceLanguage').onchange=()=>{syncLang(selected());if(mode==='voice'){pauseVoice('Language changed. Tap the microphone to continue.');}render()};document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='voice')pauseVoice('Voice paused while the page is hidden.')});window.addEventListener('pagehide',()=>pauseVoice());
window.saatiReady=Promise.all([window.saatiAccess||Promise.resolve(),window.saatiTaskCopyReady||Promise.resolve()]).then(([locale])=>call('/api/state').then(d=>{state=d;syncLang(locale||d.language);ready=true;render();if(listingView)showListingBar()})).catch(()=>{$('status').textContent='Cannot connect';$('error').textContent='Could not connect to Saati.'});

let listingView=window.location?.pathname.startsWith('/listing')||false;
function showListingBar(){
 $('welcome').hidden=true;
 $('conversation').hidden=false;
 $('home').hidden=false;
 $('message').placeholder='Ask Saati…';
 $('mic').title='Talk to Saati';
}
function goHome(nextMode){
 listingView=false;
 $('listingPage').hidden=true;
 $('home').hidden=true;
 $('message').placeholder='Tell Saati something…';
 window.history.pushState(null,'','/');
 window.scrollTo(0,0);
 choose(nextMode,true);
}
$('home').onclick=()=>goHome('chat');
$('tasksHome').onclick=()=>{
 if(busy)return;
 window.saatiStopGuidance?.();
 pauseVoice();resetPhoto();resumeAfterCamera=false;
 $('conversation').hidden=$('sidebar').hidden=true;
 $('welcome').hidden=false;
 const toolbar=document.querySelector?.('.guidance-toolbar');
 if(toolbar)toolbar.hidden=false;
 window.scrollTo(0,0);
};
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
if($('backToChat'))$('backToChat').onclick=$('home').onclick;
window.addEventListener('popstate',()=>{if(window.location.pathname==='/'?listingView:!listingView)window.location.reload()});
window.addEventListener('pageshow',e=>{if(e.persisted)window.location.reload()});

let cameraGeneration=0,resumeAfterCamera=false;
const camera=$('camera');
let countdown=null,enhancedDigest=null;
function stopCamera(){
 cameraGeneration++;
 clearTimeout(countdown);
 countdown=null;
 $('timerCapture').hidden=true;
 camera.srcObject?.getTracks().forEach(track=>track.stop());
 camera.srcObject=null;
 camera.hidden=$('capture').hidden=$('closeCamera').hidden=true;
 $('openCamera').hidden=false;
 $('cameraStatus').textContent='';
}
function resetPhoto(){
 stopCamera();
 chosen=null;

 enhancedDigest=null;
 $('cameraDownload').hidden=true;
 $('cameraDownload').removeAttribute('href');
 $('cameraStatus').removeAttribute('aria-busy');
 $('comparePhotos').hidden=$('enhancedOption').hidden=$('editNote').hidden=true;
 $('enhancedPhoto').removeAttribute('src');
 $('sendPhoto').textContent='Use original';
 $('useEnhanced').textContent='Use enhanced';
 $('preview').removeAttribute('src');
 $('preview').hidden=$('sendPhoto').hidden=true;
 $('openCamera').textContent='Open camera';
}
async function openCamera(){
 if(state.stage!=='photo'||listingView||document.hidden)return;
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
  $('capture').hidden=$('timerCapture').hidden=false;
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
$('timerCapture').onclick=()=>{
 if(countdown!==null||!camera.srcObject||busy)return;
 let left=3;
 function tick(){
  if(!camera.srcObject||busy){countdown=null;$('cameraStatus').textContent='';return}
  if(left===0){countdown=null;$('capture').onclick();return}
  $('cameraStatus').textContent='Hold still… '+left--;
  countdown=setTimeout(tick,1000);
 }
 tick();
};
async function prepareComparison(frame,token){
 const current=()=>token===cameraGeneration&&chosen===frame&&state.stage==='photo';
 $('sendPhoto').hidden=true;
 $('cameraStatus').setAttribute('aria-busy','true');
 $('cameraStatus').textContent='Enhancing your photo…';
 try{
  const analyze=state.vision_configured===true&&$('analyzePhoto').checked;
  const result=await call('/api/enhance',{image:frame.split(',')[1],expected_revision:state.revision,analyze_photo:analyze});
  if(!current())return;
  if(result.retake){
   $('cameraStatus').textContent=result.tip;
   $('openCamera').textContent='Retake photo';
   $('photoBox').scrollIntoView({block:'center'});
   if(mode==='voice'&&resumeAfterCamera){voiceOn=true;speak(result.tip,'en-IN',false)}
   return;
  }
  $('sendPhoto').hidden=false;
  if(!result.digest||!result.enhanced)throw Error('Preview unavailable');
  enhancedDigest=result.digest;
  $('enhancedPhoto').src='data:image/jpeg;base64,'+result.enhanced;
  $('cameraDownload').href=$('enhancedPhoto').src;
  $('cameraDownload').hidden=false;
  $('enhancedOption').hidden=$('editNote').hidden=false;
  const source=result.analysis==='gemini'?'Gemini analysis':result.analysis==='fallback'?'Gemini unavailable · Edited locally':'Edited locally';
  $('editNote').textContent=source+' · '+(result.blurred?'Background softened':'Original background kept');
  $('cameraStatus').textContent=result.observation||'Enhanced photo ready';
  if(mode==='voice'&&resumeAfterCamera){voiceOn=true;speak(result.observation||'Your enhanced photo is ready.','en-IN',false)}
  $('photoBox').scrollIntoView({block:'center'});
 }catch(error){
  if(current()){
   $('sendPhoto').hidden=false;
   $('cameraStatus').textContent=error.status===404?'Restart Saati and refresh to enable photo enhancement.':
    error.status?error.message:'Enhancement is unavailable. Your original is still here.';
  }
 }finally{
  if(current())$('cameraStatus').removeAttribute('aria-busy');
 }
}
$('capture').onclick=()=>{
 if(!camera.srcObject||!camera.videoWidth||camera.readyState<2)return;
 const frame=document.createElement('canvas');
 const scale=Math.min(1,(document.body?.dataset?.hosted?1440:1920)/Math.max(camera.videoWidth,camera.videoHeight));
 frame.width=Math.round(camera.videoWidth*scale);
 frame.height=Math.round(camera.videoHeight*scale);
 frame.getContext('2d').drawImage(camera,0,0,frame.width,frame.height);
 chosen=frame.toDataURL('image/jpeg',.92);
 stopCamera();
 $('preview').src=chosen;
 $('comparePhotos').hidden=$('preview').hidden=$('sendPhoto').hidden=false;
 $('openCamera').textContent='Retake';
 return prepareComparison(chosen,cameraGeneration);
};
$('sendPhoto').onclick=()=>choosePhoto(false);
$('useEnhanced').onclick=()=>choosePhoto(true);
async function choosePhoto(enhanced){
 if(!chosen||busy||(enhanced&&!enhancedDigest))return;
 cameraGeneration++;
 if(mode==='voice'&&resumeAfterCamera)voiceOn=true;
 $('cameraStatus').textContent='Preparing your listing and checking similar products…';
 const payload={image:chosen.split(',')[1]};
 if(enhanced)payload.enhanced_digest=enhancedDigest;
 const ok=await request('/api/photo',payload);
 if(!ok)$('cameraStatus').textContent='Please try again or retake the photo.';
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){resumeAfterCamera=false;stopCamera()}});
window.addEventListener('pagehide',resetPhoto);

if($('testAmazon'))$('testAmazon').onclick=async()=>{
 const button=$('testAmazon'),status=$('amazonResult');
 button.disabled=true;
 status.textContent='Testing Amazon’s sandbox…';
 try{
  const result=await call('/api/amazon-test',{id:window.location.pathname.split('/').pop()});
  status.textContent=result.message;
  $('amazonStatus').textContent=result.ok?'Sample accepted':'Test unsuccessful';
  $('sampleSummary').textContent=$('amazonStatus').textContent;
  $('reference').hidden=!result.submission_id;
  $('reference').textContent=result.submission_id?'Sample submission ID · '+result.submission_id:'';
 }catch(e){
  status.textContent=e.status?e.message:'Couldn’t reach Saati. Check your connection and try again.';
 }finally{button.disabled=false}
};

function setupStorefront(){
 const gallery=$('zoomPhoto');
 function selectView(detail){
  gallery.classList.toggle('detailCrop',detail);
  $('fullView').setAttribute('aria-pressed',String(!detail));
  $('detailView').setAttribute('aria-pressed',String(detail));
 }
 $('detailView').onclick=()=>selectView(true);
 $('fullView').onclick=()=>selectView(false);
 gallery.onclick=()=>$('photoModal').showModal();
 const units=$('units'),price=Number($('total').dataset.paise);
 const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0});
 const total=n=>currency.format(price*n/100);
 const key='saati-cart-'+window.location.pathname;
 let count=0,fromCart=false;
 try{count=Number(sessionStorage.getItem(key))}catch{}
 if(!Number.isInteger(count)||count<0||count>Number(units.max))count=0;
 function updateCart(){
  $('viewCart').hidden=count===0;
  $('viewCart').textContent='Review cart · '+count+' · '+total(count);
  try{sessionStorage.setItem(key,String(count))}catch{}
 }
 updateCart();
 units.oninput=()=>{
  $('total').textContent=units.validity.valid?total(units.valueAsNumber):'—';
  $('cartResult').textContent='';
 };
 $('cart').onclick=()=>{
  if(!units.reportValidity())return;
  if(count+units.valueAsNumber>Number(units.max)){
   $('cartResult').textContent='Your cart would exceed the available quantity.';
   return;
  }
  count+=units.valueAsNumber;
  updateCart();
  $('cartResult').textContent='Added to your demo cart.';
 };
 function review(cart){
  if(!cart&&!units.reportValidity())return;
  fromCart=cart;
  const n=cart?count:units.valueAsNumber;
  $('orderDetails').textContent=n+' × '+total(1)+' = '+total(n)+' · Sample delivery in 5–7 days';
  $('clearCart').hidden=!cart;
  $('orderModal').showModal();
 }
 $('buy').onclick=()=>review(false);
 $('viewCart').onclick=()=>review(true);
 $('clearCart').onclick=()=>{
  count=0;updateCart();
  $('cartResult').textContent='Demo cart cleared.';
 };
 $('finishOrder').onclick=()=>{
  if(fromCart){count=0;updateCart()}
  $('cartResult').textContent='Simulation complete. No order was placed or payment taken.';
 };
}
if(listingView&&$('zoomPhoto'))setupStorefront();

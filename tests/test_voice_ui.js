// Run actual frontend handlers with MediaRecorder events; no browser recognition API.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const phrases={'en-IN':'I want to sell a bamboo basket','hi-IN':'मुझे अपना सामान बेचना है','as-IN':'মই সামগ্ৰী বিক্ৰী কৰিব বিচাৰোঁ','te-IN':'నేను ఒక వస్తువు అమ్మాలి'};
class Element{
 constructor(id=''){this.id=id;this.value='';this.hidden=false;this.children=[];this.textContent='';this.attrs={};this.dataset={};}
 append(...nodes){this.children.push(...nodes);if(nodes[0]?.value&&!this.value)this.value=nodes[0].value;}
 prepend(node){node.parentElement=this;this.children.unshift(node);}
 replaceChildren(){this.children=[];}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
}
async function setup(locale='en-IN',options={}){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
 const windowEvents={},events={},recorders=[],utterances=[],requests=[],timers=new Map();let nextTimer=0,clock=1000,stops=0,denied=false,complete;
 class Recorder{
  constructor(){this.state='inactive';this.mimeType='audio/webm;codecs=opus';recorders.push(this);}
  static isTypeSupported(){return true;}
  start(){this.state='recording';}
  stop(){this.state='inactive';Promise.resolve().then(()=>{this.ondataavailable?.({data:new Blob(['actual-recorder-fixture'])});this.onstop?.();});}
 }
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(bytes=>{this.result='data:audio/webm;base64,'+Buffer.from(bytes).toString('base64');this.onload?.();});}}
 class Utterance{constructor(text){this.text=text;}}
 const navigator={mediaDevices:{getUserMedia:async constraints=>{if(denied)throw {name:'NotAllowedError'};assert.equal(constraints.video,false);assert.equal(constraints.audio.channelCount,1);return {getTracks:()=>[{stop:()=>stops++}]};}}};
 const window={navigator,MediaRecorder:Recorder,SpeechSynthesisUtterance:Utterance,speechSynthesis:{cancel(){},getVoices:()=>Object.keys(phrases).map(lang=>({lang})),speak:utterance=>utterances.push(utterance)},addEventListener:(event,handler)=>{(windowEvents[event]??=[]).push(handler);},location:{pathname:'/'},saatiAccess:Promise.resolve(locale)};
 let server={stage:'chat',product:{},history:[],revision:0,language:locale,lyzr:true,...options.initial};
 const document={hidden:false,getElementById:get,createElement:()=>new Element(),createTextNode:text=>text,
  querySelectorAll:()=>[],addEventListener:(event,handler)=>{(events[event]??=[]).push(handler);}};
 const fetch=async(path,opts)=>{
  if(path==='/voice-actions.json')return {ok:true,json:async()=>JSON.parse(fs.readFileSync('static/voice-actions.json','utf8'))};
  if(path==='/api/state')return {ok:true,json:async()=>server};
  const body=JSON.parse(opts.body);requests.push({path,body,signal:opts.signal});
  if(path==='/api/transcribe'){
   if(options.transcribeError)return {ok:false,status:options.transcribeError,json:async()=>({error:'Recording unavailable'})};
   const result={ok:true,json:async()=>({text:options.transcript||phrases[locale],language:locale,revision:server.revision,stage:server.stage})};
   if(options.delayed)return new Promise(resolve=>{complete=()=>resolve(result);});
   return result;
  }
  server={...server,revision:server.revision+1,reply:'Tell me about your product.',speech_language:locale,history:[{role:'assistant',text:'Tell me about your product.',language:locale}],...options.next};
  return {ok:true,json:async()=>server};
 };
 const context={window,document,fetch,console,Blob,FileReader:Reader,AbortController,DOMException,SpeechSynthesisUtterance:Utterance,
  Date:{now:()=>clock},setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id)};
 vm.createContext(context);if(options.journey)vm.runInContext(fs.readFileSync('static/journey.js','utf8'),context);vm.runInContext(fs.readFileSync('static/voice-actions.js','utf8'),context);vm.runInContext(fs.readFileSync('static/app.js','utf8'),context);await window.saatiReady;
 const timer=async delay=>{const entry=[...timers].find(([,value])=>value.delay===delay);assert(entry,'expected timer '+delay);timers.delete(entry[0]);await entry[1].fn();await flush();};
 return {get,context,window,document,recorders,requests,utterances,timers,events,windowEvents,timer,fetch,
  advance:ms=>clock+=ms,get stops(){return stops;},set denied(value){denied=value;},complete:()=>complete?.()};
}
(async()=>{
 for(const locale of Object.keys(phrases)){
  const product={name:'Basket',material:'Bamboo',story:'',cost:200,quantity:3,category:'Basket'};
  const ui=await setup(locale,{journey:true,initial:{stage:'photo',product},next:{stage:'price',product:{...product,photo:'a'.repeat(32)+'.jpg'}}});
  await vm.runInContext("mode='voice';voiceOn=true;$('welcome').hidden=true;$('conversation').hidden=false;request('/api/photo/approve',{preview_id:'fixture'});",ui.context);
  assert.equal(ui.requests.length,1,'progress uses no extra AI request');assert.equal(ui.utterances.length,1,'progress and the actual reply are one spoken turn');
  const prefix=ui.window.saatiJourney.words(locale).progress.replace('{done}',3);
  assert.ok(ui.utterances[0].text.startsWith(prefix),'saved photo acceptance is announced in '+locale);
 }
 for(const locale of Object.keys(phrases)){
  const ui=await setup(locale);
  ui.get('mic').onclick();await ui.timer(0);
  assert.equal(ui.recorders.length,1);assert.equal(ui.recorders[0].state,'recording');assert.equal(ui.get('mic').disabled,false,'Stop/send must stay enabled');
  assert.equal(ui.get('mic').attrs['aria-pressed'],'true');assert.equal(ui.utterances.length,0,'no spoken reply while recording');
  ui.advance(3000);const first=ui.get('mic').onclick();ui.get('mic').onclick();await first;await flush();
  assert.equal(ui.requests.length,2,'one transcript request then one chat request');
  const [recognition,chat]=ui.requests;assert.equal(recognition.path,'/api/transcribe');assert.ok(recognition.body.recording);
  assert.equal(recognition.body.language,locale);assert.equal(chat.path,'/api/chat');assert.equal(chat.body.message,phrases[locale]);
  assert.equal(chat.body.voice,true);assert.equal(chat.body.expected_revision,0);assert.equal(chat.body.expected_stage,'chat');
  assert.ok(ui.stops>0);assert.equal(ui.utterances.length,1,'automatically speak the response');
  ui.utterances[0].onend();await ui.timer(450);assert.equal(ui.recorders.length,2,'record next turn after response');
  ui.get('voicePause').onclick();await flush();assert.equal(ui.recorders[1].state,'inactive');assert.equal(ui.requests.length,2,'pause discards the next recording');
  assert.equal(ui.get('mic').disabled,false);
 }
 let ui=await setup();ui.denied=true;ui.get('mic').onclick();await ui.timer(0);assert.equal(ui.requests.length,0);assert.equal(ui.get('mic').disabled,false);
 ui.denied=false;ui.get('mic').onclick();await ui.timer(0);ui.advance(100);await ui.get('mic').onclick();assert.equal(ui.requests.length,0,'short clip is not submitted');
 ui=await setup('hi-IN',{transcribeError:422});ui.get('mic').onclick();await ui.timer(0);ui.advance(3000);await ui.get('mic').onclick();
 assert.equal(ui.requests.length,1,'unreadable audio never calls chat or spends Lyzr credits');assert.equal(ui.get('mic').disabled,false);
 ui=await setup('en-IN',{delayed:true});ui.get('mic').onclick();await ui.timer(0);ui.advance(3000);const pending=ui.get('mic').onclick();await flush();await flush();
 assert.equal(ui.requests.length,1);assert.equal(ui.get('mic').disabled,true);
 ui.get('voicePause').onclick();assert.equal(ui.requests[0].signal.aborted,true);ui.complete();await pending;assert.equal(ui.requests.length,1,'late transcript cannot send after Pause');
 ui=await setup();ui.get('voiceMode').onclick();assert.equal(ui.utterances.length,1);assert.equal(ui.recorders.length,0,'greeting before listening');ui.utterances[0].onend();await ui.timer(450);
 ui.advance(16000);await ui.timer(15000);await flush();assert.equal(ui.requests.length,2,'15-second stop submits once');ui.get('voicePause').onclick();
 // Keep existing camera, retake, permission-denial and listing navigation checks.
 ui=await setup();let cameraStops=0;
 ui.window.navigator.mediaDevices.getUserMedia=async constraints=>{assert.equal(constraints.audio,false);assert.equal(constraints.video.facingMode.ideal,'environment');return {getTracks:()=>[{stop:()=>cameraStops++}]};};
 ui.get('photoBox').scrollIntoView=()=>{};Object.assign(ui.get('camera'),{play:async()=>{},videoWidth:640,videoHeight:480,readyState:4});
 ui.document.createElement=tag=>tag==='canvas'?{getContext:()=>({drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,frame'}:new Element();
 ui.context.fetch=async()=>({ok:true,json:async()=>({stage:'photo',product:{},history:[],revision:1,language:'en-IN'})});
 await ui.context.send('basket');await flush();assert.equal(ui.get('camera').hidden,false);ui.get('capture').onclick();assert.equal(cameraStops,1);
 await ui.get('openCamera').onclick();assert.equal(ui.get('sendPhoto').hidden,true);ui.get('capture').onclick();assert.equal(cameraStops,2);
 ui.context.fetch=ui.fetch;await ui.get('sendPhoto').onclick();assert.equal(ui.requests.at(-1).body.image,'frame');assert.equal(ui.get('preview').hidden,true);
 ui.window.navigator.mediaDevices.getUserMedia=async()=>{throw {name:'NotAllowedError'};};vm.runInContext("state.stage='photo'",ui.context);await ui.context.openCamera();assert.match(ui.get('cameraStatus').textContent,/Allow camera/);
 let destination;ui.window.location.assign=path=>destination=path;
 ui.context.fetch=async()=>({ok:true,json:async()=>({stage:'chat',product:{},history:[],revision:2,navigate:'/listings',language:'en-IN'})});await ui.context.send('my listings');assert.equal(destination,'/listings');
 ui.window.history={pushState:(_,__,path)=>destination=path};ui.window.scrollTo=()=>{};
 vm.runInContext('listingView=true;showListingBar()',ui.context);ui.context.fetch=ui.fetch;ui.get('message').value='my sales';await ui.get('composer').onsubmit({preventDefault(){}});
 assert.equal(destination,'/#talk');assert.equal(ui.requests.at(-1).body.message,'my sales');
 // Back is navigation, never a chat instruction or a draft cancellation.
 for(const locale of Object.keys(phrases)){
  const nav=await setup(locale),history=[];
  nav.get('accountGate').hidden=true;nav.get('speakerSetup').hidden=true;
  nav.get('welcome').hidden=false;nav.get('conversation').hidden=true;
  nav.window.history={pushState:(state,_,path)=>{history.push({state,path});nav.window.location.hash=path.slice(1);nav.window.history.state=state;}};
  nav.window.scrollTo=()=>{};nav.window.location.reload=()=>assert.fail('Same-page Back must not reload or sign out');
  nav.get('chatMode').onclick();assert.equal(history.at(-1).path,'/#talk');assert.equal(nav.get('navBack').hidden,false);
  vm.runInContext("state={...state,stage:'material',revision:7,product:{name:'Bamboo basket'},photo_preview:{id:'preview'}};chosen='unsent-photo'",nav.context);
  nav.get('message').value='unfinished question';nav.get('navBack').onclick();
  assert.equal(nav.get('welcome').hidden,false);assert.equal(nav.get('conversation').hidden,true);assert.equal(nav.get('navBack').hidden,true);
  assert.equal(nav.get('message').value,'unfinished question');assert.equal(vm.runInContext('chosen',nav.context),'unsent-photo');
  assert.equal(vm.runInContext('state.product.name',nav.context),'Bamboo basket');assert.equal(vm.runInContext('state.revision',nav.context),7);
  assert.equal(nav.requests.length,0,'Back must not submit a chat or spend credits');
  nav.window.location.hash='#talk';nav.window.history.state={mode:'voice'};for(const handler of nav.windowEvents.popstate)handler();
  assert.equal(nav.get('conversation').hidden,false);assert.equal(nav.recorders.length,0,'history restoration must not start a microphone');
  nav.window.location.hash='#studio';for(const handler of nav.windowEvents.popstate)handler();assert.equal(nav.get('welcome').hidden,false);
  let path;nav.window.location.assign=value=>path=value;nav.window.location.pathname='/listing/'+'a'.repeat(32);
  vm.runInContext('listingView=true;showListingBar()',nav.context);nav.get('navBack').onclick();assert.equal(path,'/listings');
  nav.window.location.pathname='/listings';nav.get('navBack').onclick();assert.equal(path,'/#studio');
 }
 ui=await setup('hi-IN',{delayed:true});ui.get('accountGate').hidden=true;ui.get('speakerSetup').hidden=true;
 ui.get('mic').onclick();await ui.timer(0);ui.advance(3000);const backPending=ui.get('mic').onclick();await flush();await flush();
 ui.get('navBack').onclick();assert.equal(ui.requests[0].signal.aborted,true);ui.complete();await backPending;
 assert.equal(ui.requests.length,1,'Back discards a late transcript instead of sending it to chat');assert.equal(ui.get('conversation').hidden,true);
 // Animation states follow the real lifecycle, and older messages do not reanimate.
 ui=await setup();let first=ui.get('messages').children[0];assert.ok(first.className.includes('message-arriving'));
 vm.runInContext('render()',ui.context);assert.ok(!ui.get('messages').children[0].className.includes('message-arriving'));
 ui.get('mic').onclick();await ui.timer(0);assert.equal(ui.get('conversation').attrs['data-voice-state'],'listening');
 ui.get('voicePause').onclick();assert.equal(ui.get('conversation').attrs['data-voice-state'],'idle');
 vm.runInContext("state.stage='final_confirm';state.conversation_mode='questions';render()",ui.context);
 assert.equal(ui.get('confirm').hidden,true);assert.equal(ui.get('resumeDraft').hidden,false);assert.equal(ui.get('photoBox').hidden,true);
 vm.runInContext("state.stage='photo';render()",ui.context);assert.equal(ui.get('photoBox').hidden,true);
 vm.runInContext("state.conversation_mode='product';state.stage='chat';busy=true;render()",ui.context);
 assert.equal(ui.get('conversation').attrs['aria-busy'],'true');assert.equal(ui.get('messages').children.at(-1).className,'bubble thinking-bubble');
 vm.runInContext('busy=false;render()',ui.context);assert.equal(ui.get('conversation').attrs['aria-busy'],'false');
 console.log('PASS: real listening/idle/thinking animation states, new-message animation only once, and paused draft/photo/approval controls');
 // Shared aliases are handled before chat, so playback commands spend no AI calls.
 for(const [locale,repeat,slow,stop,back] of [
  ['en-IN','Could you please repeat that','Speak a little slower','Stop talking','Take me back to the main menu'],
  ['hi-IN','दोबारा बोलिए','थोड़ा धीरे बोलिए','बोलना बंद करो','वापस जाओ'],
  ['as-IN','আকৌ কওক','লাহে লাহে কওক','বন্ধ কৰক','পিছলৈ যাওক'],
  ['te-IN','మళ్లీ చెప్పండి','నెమ్మదిగా మాట్లాడండి','ఆపండి','వెనక్కి']]){
  const controls=await setup(locale);controls.get('accountGate').hidden=true;controls.get('speakerSetup').hidden=true;
  vm.runInContext("state.history=[{role:'assistant',text:'Saved exact reply',language:selected()}]",controls.context);
  await controls.context.send(repeat);assert.equal(controls.requests.length,0);assert.equal(controls.utterances.at(-1).text,'Saved exact reply');
  await controls.context.send(slow);assert.equal(controls.utterances.at(-1).rate,.72);assert.equal(controls.utterances.at(-1).text,'Saved exact reply');
  await controls.context.send(stop);assert.equal(controls.get('conversation').attrs['data-voice-state'],'idle');
  assert.equal(vm.runInContext('voiceOn',controls.context),false);assert.equal(controls.requests.length,0);
  await controls.context.send(back);assert.equal(controls.get('welcome').hidden,false);assert.equal(controls.requests.length,0);
 }
 ui=await setup('hi-IN',{transcript:'धीरे बोलिए'});
 vm.runInContext("state.history=[{role:'assistant',text:'पिछला जवाब',language:'hi-IN'}]",ui.context);
 ui.get('mic').onclick();await ui.timer(0);ui.advance(3000);await ui.get('mic').onclick();await flush();
 assert.equal(ui.requests.length,1,'spoken playback command uploads for STT, but never calls chat');assert.equal(ui.requests[0].path,'/api/transcribe');
 assert.equal(ui.utterances.at(-1).rate,.72);assert.equal(ui.utterances.at(-1).text,'पिछला जवाब');
 ui.get('voicePause').onclick();
 console.log('PASS: natural repeat/slow/stop/back in four languages, exact replay, actual recorded-command path and zero chat calls');
 console.log('PASS: Back and browser history in four languages preserve draft and unsent text, stop recording, cancel late uploads, and route listing pages correctly');
 console.log('PASS: real recorder events without browser SpeechRecognition in four languages; one upload/send, auto reply/resume, pause/late-result cancellation, permission/short/error recovery and 15-second stop');
 // An order uses the same recorder in chat mode with a private order context, never /api/chat.
 const orderVoice=await setup('hi-IN',{transcript:'ऑर्डर पैक हो गया'});
 await vm.runInContext("voiceOn=true;listen(text=>{window.orderTranscript=text},{id:'a'.repeat(32),status:'New'});",orderVoice.context);
 orderVoice.advance(2300);
 await vm.runInContext('submitRecording(recognition)',orderVoice.context);
 assert.equal(orderVoice.window.orderTranscript,'ऑर्डर पैक हो गया');
 assert.equal(orderVoice.requests.length,1);
 assert.equal(orderVoice.requests[0].path,'/api/transcribe');
 assert.equal(orderVoice.requests[0].body.order_id,'a'.repeat(32));
 assert.equal(orderVoice.requests[0].body.expected_status,'New');
 assert.equal(orderVoice.requests[0].body.expected_revision,undefined);
 // Browser-based one-shot recognition must cleanly end without a transcript instead of hanging.
 const browser=await setup();
 let speech;
 browser.window.SpeechRecognition=class {
  constructor(){speech=this;}
  start(){}
  abort(){}
 };
 browser.get('browserSpeech').checked=true;
 await vm.runInContext("voiceOn=true;listen(text=>{window.orderTranscript=text},{id:'a'.repeat(32),status:'New'});",browser.context);
 speech.onend();
 assert.equal(vm.runInContext('recognition',browser.context),null);
 assert.equal(vm.runInContext('voiceOn',browser.context),false);
 assert.equal(browser.window.orderTranscript,undefined);
 console.log('PASS: order recordings carry their own order context and browser no-speech resets correctly');
 console.log('PASS: camera capture, permission denial, retake and listing navigation');
})().catch(error=>{console.error(error);process.exitCode=1;});

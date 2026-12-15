// Run actual frontend handlers with MediaRecorder events; no browser recognition API.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const phrases={'en-IN':'I want to sell a bamboo basket','hi-IN':'मुझे अपना सामान बेचना है','as-IN':'মই সামগ্ৰী বিক্ৰী কৰিব বিচাৰোঁ','te-IN':'నేను ఒక వస్తువు అమ్మాలి'};
class Element{
 constructor(id=''){this.id=id;this.value='';this.hidden=false;this.children=[];this.textContent='';this.attrs={};}
 append(...nodes){this.children.push(...nodes);if(nodes[0]?.value&&!this.value)this.value=nodes[0].value;}
 addEventListener(){} replaceChildren(){this.children=[];}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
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
 window.localStorage=options.storage;
 let server={stage:'chat',product:{},history:[],revision:options.revision||0,language:locale,lyzr:true};
 const document={hidden:false,getElementById:get,createElement:()=>new Element(),createTextNode:text=>text,
  querySelectorAll:()=>[],addEventListener:(event,handler)=>{(events[event]??=[]).push(handler);}};
 const fetch=async(path,opts)=>{
  if(path==='/voice-actions.json')return {ok:true,json:async()=>JSON.parse(fs.readFileSync('static/voice-actions.json','utf8'))};
  if(path==='/api/account')return {ok:true,json:async()=>({signed_in:false})};
  if(path==='/api/state')return {ok:true,json:async()=>server};
  const body=JSON.parse(opts.body);requests.push({path,body,signal:opts.signal});
  if(path==='/api/transcribe'){
   if(options.transcribeError)return {ok:false,status:options.transcribeError,json:async()=>({error:'Recording unavailable'})};
   const result={ok:true,json:async()=>({text:options.transcript||phrases[locale],language:locale,revision:server.revision,stage:server.stage})};
   if(options.delayed)return new Promise(resolve=>{complete=()=>resolve(result);});
   return result;
  }
  server={...server,revision:server.revision+1,reply:'Tell me about your product.',speech_language:locale,history:[{role:'assistant',text:'Tell me about your product.',language:locale}]};
  return {ok:true,json:async()=>server};
 };
 const context={window,document,fetch,console,Blob,FileReader:Reader,AbortController,DOMException,SpeechSynthesisUtterance:Utterance,
  Date:{now:()=>clock},setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id)};
 vm.createContext(context);
 if(options.signIn){
  get('accountLanguage').value='en-IN';get('speakerSetup').hidden=true;
  window.saatiAccess=new Promise(()=>{});
  for(const file of ['account','voice-login'])vm.runInContext(fs.readFileSync('static/'+file+'.js','utf8'),context);
 }
 vm.runInContext(fs.readFileSync('static/voice-actions.js','utf8'),context);vm.runInContext(fs.readFileSync('static/app.js','utf8'),context);if(!options.signIn)await window.saatiReady;
 const timer=async delay=>{const entry=[...timers].find(([,value])=>value.delay===delay);assert(entry,'expected timer '+delay);timers.delete(entry[0]);await entry[1].fn();await flush();};
 return {get,context,window,document,recorders,requests,utterances,timers,events,windowEvents,timer,fetch,
  advance:ms=>clock+=ms,get stops(){return stops;},set denied(value){denied=value;},complete:()=>complete?.()};
}
(async()=>{
 const saved=new Map();
 const storage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
 const firstVisit=await setup('en-IN',{signIn:true,storage});
 firstVisit.get('accountLanguage').value='hi-IN';
 firstVisit.get('accountLanguage').onchange();
 const returning=await setup('en-IN',{signIn:true,storage});
 for(const id of ['accountLanguage','accessLanguage','startLanguage','voiceLanguage']){
  assert.equal(returning.get(id).value,'hi-IN','restore '+id+' before authentication');
 }
 assert.match(returning.get('chooseVoice').textContent,/आवाज़/);
 assert.match(returning.get('signInVoiceNotice').textContent,/[ऀ-ॿ]/);
 const signedIn=await setup('en-IN',{storage,revision:7});
 assert.equal(signedIn.get('startLanguage').value,'hi-IN','older account state cannot reset browser selection');
 signedIn.get('voiceLanguage').value='te-IN';
 signedIn.get('voiceLanguage').onchange();
 assert.equal((await setup('en-IN',{storage,signIn:true})).get('accountLanguage').value,'te-IN');
 const blocked={getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}};
 assert.equal((await setup('en-IN',{storage:blocked})).get('startLanguage').value,'en-IN');
 console.log('PASS: last language restored on PIN and voice sign-in before login, with storage-disabled fallback');
 // Exercise the actual silence detector through the conversation mic.
 {
  const local=await setup();
  let level=0,closed=0;
  local.window.AudioContext=class {
   createMediaStreamSource(){return {connect(){},disconnect(){}};}
   createAnalyser(){return {getFloatTimeDomainData(data){data.fill(level)},disconnect(){}};}
   resume(){return Promise.resolve()} close(){closed++;return Promise.resolve()}
  };
  vm.runInContext(fs.readFileSync('static/speech-end.js','utf8'),local.context);
  const feed=async(n,volume)=>{level=volume;for(let i=0;i<n;i++){local.advance(60);await local.timer(60)}};
  local.get('mic').onclick();await flush();
  await feed(30,0);await feed(9,.08);await feed(12,0);
  assert.equal(local.requests.length,0,'initial silence and a mid-sentence pause must not send');
  await feed(8,.07);await feed(25,0);await flush();
  assert.equal(local.requests.length,2,'one transcription and one chat after silence without another tap');
  assert.equal(closed,1);
  assert.ok(![...local.timers.values()].some(x=>x.delay===15000));
 }
 for(const locale of Object.keys(phrases)){
  const browser=await setup(locale),instances=[];
  browser.window.webkitSpeechRecognition=class {
   start(){instances.push(this)}
   abort(){this.aborted=true}
  };
  browser.get('browserSpeech').checked=true;
  browser.get('voiceMode').onclick();
  const speech=instances[0],result=speech.onresult;
  assert.equal(speech.lang,locale);assert.equal(browser.recorders.length,0);
  const event=final=>({results:[{isFinal:final,0:{transcript:phrases[locale]}}]});
  result(event(false));assert.equal(browser.requests.length,0);
  result(event(true));result(event(true));await flush();
  assert.deepEqual(browser.requests.map(x=>x.path),['/api/chat']);
  assert.equal(browser.requests[0].body.message,phrases[locale]);
  assert.equal(browser.requests[0].body.voice,true);
  browser.utterances[0].onend();await browser.timer(450);
  assert.equal(instances.length,2,'restart only after the spoken reply');
  const late=instances[1].onresult;
  browser.get('voicePause').onclick();late(event(true));await flush();
  assert.equal(browser.requests.length,1,'ignore late recognition after pause');
  browser.get('mic').onclick();
  instances[2].onerror({error:'network'});await flush();
  assert.equal(browser.recorders.length,1,'local fallback when browser speech is offline');
  browser.get('voicePause').onclick();
 }
 console.log('PASS: hands-free local silence detection and browser recognition, no duplicate or late commands');
 for(const locale of Object.keys(phrases)){
  const ui=await setup(locale);
  ui.get('mic').onclick();await flush();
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
 saved.clear();
 const switched=await setup('hi-IN',{storage,transcript:'तेलुगु में बात करो'});
 switched.context.fetch=async(path,options)=>{
  if(path!=='/api/chat')return switched.fetch(path,options);
  return {ok:true,json:async()=>({stage:'chat',product:{},history:[],revision:1,language:'te-IN',speech_language:'te-IN',reply:'అవును, మనం తెలుగులో మాట్లాడుకుందాం.'})};
 };
 switched.get('mic').onclick();await flush();switched.advance(2500);await switched.get('mic').onclick();await flush();
 assert.equal(switched.get('startLanguage').value,'te-IN');
 assert.equal(switched.get('voiceLanguage').value,'te-IN');
 assert.equal(switched.utterances.at(-1).lang,'te-IN');
 assert.equal((await setup('en-IN',{storage,signIn:true})).get('accountLanguage').value,'te-IN','spoken switch survives reload');
 switched.utterances.at(-1).onend();await switched.timer(450);
 assert.equal(vm.runInContext('recognition.lang',switched.context),'te-IN');
 switched.get('voicePause').onclick();
 let ui=await setup();ui.denied=true;ui.get('mic').onclick();await flush();assert.equal(ui.requests.length,0);assert.equal(ui.get('mic').disabled,false);
 assert.match(ui.get('error').textContent,/Microphone blocked/);
 ui.denied=false;ui.get('mic').onclick();await flush();ui.advance(100);await ui.get('mic').onclick();assert.equal(ui.requests.length,0,'short clip is not submitted');
 ui=await setup('hi-IN',{transcribeError:422});ui.get('mic').onclick();await flush();ui.advance(3000);await ui.get('mic').onclick();
 assert.equal(ui.requests.length,1,'unreadable audio never calls chat or spends Lyzr credits');assert.equal(ui.get('mic').disabled,false);
 ui=await setup('en-IN',{delayed:true});ui.get('mic').onclick();await flush();ui.advance(3000);const pending=ui.get('mic').onclick();await flush();await flush();
 assert.equal(ui.requests.length,1);assert.equal(ui.get('mic').disabled,true);
 ui.get('voicePause').onclick();assert.equal(ui.requests[0].signal.aborted,true);ui.complete();await pending;assert.equal(ui.requests.length,1,'late transcript cannot send after Pause');
 ui=await setup();
 const requestMic=ui.window.navigator.mediaDevices.getUserMedia;
 let asked=false;
 ui.window.navigator.mediaDevices.getUserMedia=constraints=>{asked=true;return requestMic(constraints)};
 ui.window.speechSynthesis=null;
 const audio=[];
 ui.context.Audio=class {
  constructor(){audio.push(this)}
  play(){return Promise.resolve()}
  pause(){this.paused=true}
 };
 ui.context.URL={createObjectURL:()=> 'blob:reply',revokeObjectURL(){}};
 const speechCalls=[];
 ui.context.fetch=async(path,options)=>{
  if(path!=='/api/speech')return ui.fetch(path,options);
  speechCalls.push(JSON.parse(options.body));
  return {ok:true,blob:async()=>new Blob(['speech'])};
 };
 ui.get('voiceMode').onclick();
 assert.ok(asked,'request the mic directly in the click handler even without a system voice');
 await flush();
 assert.equal(ui.recorders[0].state,'recording');
 ui.advance(16000);await ui.timer(15000);await flush();assert.equal(ui.requests.length,2,'15-second stop submits once');
 assert.equal(speechCalls[0].text,'Tell me about your product.');
 assert.equal(audio.length,1);
 audio[0].onended();await flush();await ui.timer(450);
 assert.equal(ui.recorders.length,2,'mic resumes after fallback playback');
 ui.get('voicePause').onclick();
 const typed=await setup('hi-IN');
 const fallbackReplies=[];
 const replyAudio=[];
 typed.context.Audio=class {
  constructor(){replyAudio.push(this)}
  play(){return Promise.resolve()}
  pause(){}
 };
 typed.context.URL={createObjectURL:()=> 'blob:reply',revokeObjectURL(){}};
 typed.context.fetch=async(path,options)=>{
  if(path!=='/api/speech')return typed.fetch(path,options);
  fallbackReplies.push(JSON.parse(options.body));
  return {ok:true,blob:async()=>new Blob(['speech'])};
 };
 typed.get('chatMode').onclick();
 await typed.context.send('नमस्ते');
 assert.equal(typed.utterances.length,1,'typed reply is read aloud automatically');
 typed.utterances[0].onend({elapsedTime:.1});await flush();
 assert.equal(fallbackReplies[0].text,typed.utterances[0].text,'retry the full reply when browser audio ends too early');
 assert.equal(replyAudio.length,1);
 replyAudio[0].onended();await flush();
 typed.get('hearReply').onclick();
 assert.equal(typed.utterances.length,2,'Hear reply replays the last message');
 assert.equal(typed.utterances.at(-1).lang,'hi-IN');
 typed.utterances.at(-1).onend();await flush();
 assert.equal(typed.recorders.length,0,'reading a typed reply never opens the microphone');
 const telugu=await setup('te-IN');
 telugu.document.body={dataset:{localTelugu:'true'}};
 telugu.context.Audio=typed.context.Audio;
 telugu.context.URL=typed.context.URL;
 const fullTeluguReply='నమస్కారం. మీ వస్తువును అమ్మడానికి దాని పేరు చెప్పండి.';
 telugu.context.fetch=async(path,options)=>{
  if(path==='/api/speech'){
   fallbackReplies.push(JSON.parse(options.body));
   return {ok:true,blob:async()=>new Blob(['speech'])};
  }
  if(path==='/api/chat')return {ok:true,json:async()=>({
   stage:'chat',product:{},history:[],revision:1,language:'te-IN',
   speech_language:'en-IN',reply:fullTeluguReply
  })};
  return telugu.fetch(path,options);
 };
 telugu.get('chatMode').onclick();
 await telugu.context.send('నమస్కారం');await flush();
 assert.deepEqual(fallbackReplies.at(-1),{text:fullTeluguReply,language:'te-IN'});
 assert.equal(telugu.utterances.length,0,'Mac localhost uses the complete Telugu audio clip');
 replyAudio.at(-1).onended();await flush();
 // Keep existing camera, retake, permission-denial and listing navigation checks.
 ui=await setup();let cameraStops=0,cameraOpens=0;
 ui.window.navigator.mediaDevices.getUserMedia=async constraints=>{cameraOpens++;assert.equal(constraints.audio,false);assert.equal(constraints.video.facingMode.ideal,'environment');return {getTracks:()=>[{stop:()=>cameraStops++}]};};
 ui.get('photoBox').scrollIntoView=()=>{};Object.assign(ui.get('camera'),{play:async()=>{},videoWidth:640,videoHeight:480,readyState:4});
 ui.document.createElement=tag=>tag==='canvas'?{getContext:()=>({drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,frame'}:new Element();
 ui.context.fetch=async()=>({ok:true,json:async()=>({stage:'photo',product:{},history:[],revision:1,language:'en-IN'})});
 await ui.context.send('basket');await flush();
 assert.equal(cameraOpens,0,'entering the photo stage only asks permission');
 assert.equal(ui.get('cameraPermission').hidden,false);
 await ui.context.send('no');
 assert.equal(cameraOpens,0);
 assert.equal(ui.get('cameraPermission').hidden,true);
 await ui.get('openCamera').onclick();
 await ui.context.send('yes',{voice:true,expected_revision:1,expected_stage:'photo'});
 assert.equal(cameraOpens,1,'an explicit spoken yes opens the camera');
 assert.equal(ui.get('camera').hidden,false);
 ui.get('capture').onclick();assert.equal(cameraStops,1);
 await ui.get('openCamera').onclick();
 assert.equal(cameraOpens,1,'retake requires new permission');
 await ui.get('cameraYes').onclick();
 assert.equal(cameraOpens,2);
 assert.equal(ui.get('sendPhoto').hidden,true);ui.get('capture').onclick();assert.equal(cameraStops,2);
 ui.context.fetch=ui.fetch;await ui.get('sendPhoto').onclick();assert.equal(ui.requests.at(-1).body.image,'frame');assert.equal(ui.get('preview').hidden,true);
 ui.window.navigator.mediaDevices.getUserMedia=async()=>{throw {name:'NotAllowedError'};};
 vm.runInContext("state.stage='photo'",ui.context);
 await ui.get('openCamera').onclick();await ui.get('cameraYes').onclick();
 assert.match(ui.get('cameraStatus').textContent,/Allow camera/);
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
 ui.get('mic').onclick();await flush();ui.advance(3000);const backPending=ui.get('mic').onclick();await flush();await flush();
 ui.get('navBack').onclick();assert.equal(ui.requests[0].signal.aborted,true);ui.complete();await backPending;
 assert.equal(ui.requests.length,1,'Back discards a late transcript instead of sending it to chat');assert.equal(ui.get('conversation').hidden,true);
 // Animation states follow the real lifecycle, and older messages do not reanimate.
 ui=await setup();let first=ui.get('messages').children[0];assert.ok(first.className.includes('message-arriving'));
 vm.runInContext('render()',ui.context);assert.ok(!ui.get('messages').children[0].className.includes('message-arriving'));
 ui.get('mic').onclick();await flush();assert.equal(ui.get('conversation').attrs['data-voice-state'],'listening');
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
 ui.get('mic').onclick();await flush();ui.advance(3000);await ui.get('mic').onclick();await flush();
 assert.equal(ui.requests.length,1,'spoken playback command uploads for STT, but never calls chat');assert.equal(ui.requests[0].path,'/api/transcribe');
 assert.equal(ui.utterances.at(-1).rate,.72);assert.equal(ui.utterances.at(-1).text,'पिछला जवाब');
 ui.get('voicePause').onclick();
 console.log('PASS: natural repeat/slow/stop/back in four languages, exact replay, actual recorded-command path and zero chat calls');
 console.log('PASS: Back and browser history in four languages preserve draft and unsent text, stop recording, cancel late uploads, and route listing pages correctly');
 console.log('PASS: real recorder events without browser SpeechRecognition in four languages; one upload/send, auto reply/resume, pause/late-result cancellation, permission/short/error recovery and 15-second stop');
 console.log('PASS: camera capture, permission denial, retake and listing navigation');
})().catch(error=>{console.error(error);process.exitCode=1;});

const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(r=>setImmediate(r));
function setup(locale='en-IN',options={}){
 const nodes=new Map(),calls=[],recorders=[],audio=[],spoken=[],destinations=[],events={},timers=new Map();let timer=0,accepted,stops=0,release,denied=false;
 function $(id){if(!nodes.has(id))nodes.set(id,{id,value:'',checked:false,disabled:false,hidden:false,textContent:'',events:{},addEventListener(k,fn){this.events[k]=fn;}});return nodes.get(id);}
 $('voiceLogin').hidden=true;$('voiceLoginConsent').checked=true;$('accountLanguage').value=locale;$('voiceAccountNumber').value='12345678';
 class Recorder{static isTypeSupported(){return true;}constructor(){this.state='inactive';this.mimeType='audio/webm';recorders.push(this);}start(){this.state='recording';}stop(){this.state='inactive';Promise.resolve().then(()=>{this.ondataavailable?.({data:new Blob(['recording fixture'])});this.onstop?.();});}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(buf=>{this.result='data:audio/webm;base64,'+Buffer.from(buf).toString('base64');this.onload?.();});}}
 class Audio{constructor(){audio.push(this);}play(){return Promise.resolve();}pause(){this.paused=true;}}
 const window={
  addEventListener(){},saatiAcceptVoiceLogin:info=>accepted=info,
  location:{assign:path=>destinations.push(path)},
  SpeechSynthesisUtterance:class {constructor(text){this.text=text;}},
  speechSynthesis:{getVoices:()=>[{lang:locale}],speak:utterance=>spoken.push(utterance),cancel(){}}
 };
 const fetch=async(path,opts)=>{
  const payload=JSON.parse(opts.body);calls.push({path,payload,signal:opts.signal});
  if(path==='/api/speech')return{ok:!options.speechUnavailable,blob:async()=>({})};
  if(path==='/api/voice-login/start')return{ok:true,json:async()=>({challenge_id:'a'.repeat(32),code:'1234',attempts_remaining:3,experimental:true})};
  assert.equal(path,'/api/voice-login/verify');
  if(options.expired)return {ok:false,status:409,json:async()=>({reason:'expired_challenge'})};
  const result={ok:true,json:async()=>options.mismatch?{authenticated:false,experimental:true,attempts_remaining:2}:{authenticated:true,experimental:true,account:{signed_in:true,entry_path:'voice_experimental'}}};
  if(options.delayed)return new Promise(resolve=>release=()=>resolve(result));return result;
 };
 const context={window,document:{getElementById:$,hidden:false,addEventListener(k,fn){events[k]=fn;}},fetch,MediaRecorder:Recorder,FileReader:Reader,Audio,Blob,AbortController,
 navigator:{credentials:{get(){assert.fail('No passkey prompt allowed');},create(){assert.fail('No passkey creation allowed');}},mediaDevices:{getUserMedia:async()=>{if(denied)throw Error('denied');return{getTracks:()=>[{stop(){stops++;}}]};}}},
 setTimeout:(fn,ms)=>{const id=++timer;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),URL:{createObjectURL:()=> 'blob:fixture',revokeObjectURL(){}}};
 vm.runInNewContext(fs.readFileSync('static/voice-login.js','utf8'),context);
 return {$,window,calls,recorders,audio,spoken,timers,destinations,events,context,get accepted(){return accepted;},get stops(){return stops;},set denied(v){denied=v;},release:()=>release?.()};
}
(async()=>{
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  const ui=setup(locale);assert.equal(ui.calls.length,0);
  ui.$('voiceLogin').hidden=false;
  ui.$('voiceLoginConsent').checked=false;
  await ui.$('voiceLoginStart').onclick();
  assert.equal(ui.calls.length,0,'consent is required');
  ui.$('voiceLoginConsent').checked=true;
  await ui.$('voiceLoginStart').onclick();
  await flush();
  assert.equal(ui.spoken.length,0,'no spoken sign-in question');
  assert.equal(ui.recorders.length,0,'get code does not open the recording microphone');
  await ui.$('voiceLoginRecord').onclick();
  assert.equal(ui.recorders.length,0,'recording must not start during code playback');
  assert.deepEqual(ui.calls.map(call=>call.path),['/api/voice-login/start','/api/speech']);
  const speech=ui.calls.find(call=>call.path==='/api/speech');
  assert.equal(speech.payload.language,locale);
  assert.equal(speech.payload.text.split(/[.।] /u).at(-1).split(',').length,4);
  assert.deepEqual(ui.destinations,[],'the spoken prompt cannot open the market');
  ui.audio[0].onended();await flush();
  assert.equal(ui.recorders[0].state,'recording','record automatically when the code finishes');
  await ui.window.saatiVoiceLogin.beginChoice();await flush();await flush();await flush();
  const verify=ui.calls.find(x=>x.path==='/api/voice-login/verify');assert.ok(verify);assert.ok(verify.payload.recording);
  assert.equal(verify.payload.language,locale);assert.equal(verify.payload.consent,true);assert.equal(verify.payload.notice,'voice-signin-prototype-v1');assert.equal(verify.payload.pin,undefined);assert.equal(verify.payload.credential,undefined);
  assert.equal(verify.payload.transcript,undefined);assert.equal(verify.payload.similarity,undefined);assert.equal(ui.accepted.entry_path,'voice_experimental');assert.ok(ui.stops>0);assert.deepEqual(ui.destinations,[],'voice sign-in uses the account flow to open Saathi');
 }
 const fallback=setup('en-IN',{speechUnavailable:true});
 fallback.$('voiceLogin').hidden=false;await fallback.window.saatiVoiceLogin.beginChoice();await flush();
 assert.equal(fallback.spoken[0].text,'To sign in to Saathi, please repeat these numbers. one, two, three, four.');
 assert.equal(fallback.recorders.length,0);
 fallback.spoken[0].onend();await flush();
 assert.equal(fallback.recorders[0].state,'recording');
 fallback.window.saatiVoiceLogin.cancel();
 const newUser=setup();
 newUser.$('voiceLogin').hidden=false;
 newUser.$('voiceAccountNumber').value='';
 await newUser.$('voiceLoginStart').onclick();
 assert.equal(newUser.calls.length,0,'no code without a valid account number');
 let ui=setup('en-IN',{mismatch:true});ui.$('voiceLogin').hidden=false;await ui.window.saatiVoiceLogin.beginChoice();await flush();ui.audio[0].onended();await flush();ui.window.saatiVoiceLogin.beginChoice();await flush();await flush();await flush();assert.equal(ui.accepted,undefined);assert.deepEqual(ui.destinations,[]);assert.match(ui.$('voiceLoginAttempts').textContent,/2/);
 ui=setup();ui.$('voiceLogin').hidden=false;await ui.window.saatiVoiceLogin.beginChoice();await flush();ui.denied=true;ui.audio[0].onended();await flush();assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);assert.equal(ui.accepted,undefined);
 ui=setup('hi-IN',{delayed:true});ui.$('voiceLogin').hidden=false;await ui.window.saatiVoiceLogin.beginChoice();await flush();ui.audio[0].onended();await flush();ui.window.saatiVoiceLogin.beginChoice();await flush();await flush();await flush();
 const pending=ui.calls.find(x=>x.path.endsWith('/verify'));assert.ok(pending);ui.window.saatiVoiceLogin.cancel();assert.equal(pending.signal.aborted,true);ui.release();await flush();await flush();assert.equal(ui.accepted,undefined,'late voice result cannot sign in after switching to PIN');
 ui=setup();ui.$('voiceLogin').hidden=false;await ui.window.saatiVoiceLogin.beginChoice();await flush();ui.audio[0].onended();await flush();ui.window.saatiVoiceLogin.cancel();await flush();assert.equal(ui.recorders[0].state,'inactive');assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);
 ui=setup('en-IN',{expired:true});ui.$('voiceLogin').hidden=false;
 await ui.$('voiceLoginStart').onclick();await flush();
 ui.audio[0].onended();await flush();ui.$('voiceLoginRecord').onclick();
 await flush();await flush();await flush();
 assert.equal(ui.$('voiceLoginChallenge').hidden,true);
 assert.match(ui.$('voiceLoginStatus').textContent,/code expired/);
 assert.equal(ui.$('voiceLoginStart').disabled,false);
 console.log('PASS: voice-only recording in four languages, explicit consent, no PIN/passkey calls, denied microphone, mismatch and cancellation/late-result guards');
})().catch(e=>{console.error(e);process.exitCode=1});

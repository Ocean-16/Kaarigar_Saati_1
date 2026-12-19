const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(r=>setImmediate(r));
function setup(locale='en-IN',options={}){
 const nodes=new Map(),calls=[],recorders=[],events={},timers=new Map();let timer=0,accepted,stops=0,release,releaseAudio,denied=false,audioBlocked=options.audioBlocked,now=Date.now();
 function $(id){if(!nodes.has(id))nodes.set(id,{id,value:'',checked:false,disabled:false,hidden:false,textContent:'',events:{},addEventListener(k,fn){this.events[k]=fn;}});return nodes.get(id);}
 $('accountLanguage').value=locale;$('voiceAccountNumber').value='12345678';
 class Recorder{static isTypeSupported(){return true;}constructor(){this.state='inactive';this.mimeType='audio/webm';recorders.push(this);}start(){this.state='recording';}stop(){this.state='inactive';Promise.resolve().then(()=>{this.ondataavailable?.({data:new Blob(['recording fixture'])});this.onstop?.();});}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(buf=>{this.result='data:audio/webm;base64,'+Buffer.from(buf).toString('base64');this.onload?.();});}}
 class Audio{play(){if(audioBlocked)return Promise.reject(Error('autoplay blocked'));if(options.delayedAudio)releaseAudio=()=>this.onended?.();else queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){this.paused=true;}}
 const window={addEventListener(){},saatiAcceptVoiceLogin:info=>accepted=info};
 const fetch=async(path,opts)=>{
  const payload=JSON.parse(opts.body);calls.push({path,payload,signal:opts.signal});
  if(path==='/api/speech')return{ok:!options.speechError,blob:async()=>({})};
  if(path==='/api/voice-login/start')return{ok:true,json:async()=>({challenge_id:'a'.repeat(32),code:'1234',expires_at:(now+120000)/1000,attempts_remaining:3,experimental:true})};
  assert.equal(path,'/api/voice-login/verify');
  if(options.expiredResponse)return{ok:false,status:409,json:async()=>({error:'This voice code expired or was used. Start again.'})};
  const result={ok:true,json:async()=>options.setupRequired?{authenticated:false,experimental:true,attempts_remaining:3,reason:'setup_required'}:options.mismatch?{authenticated:false,experimental:true,attempts_remaining:2,heard_digits:'4321',reason:'code_mismatch'}:{authenticated:true,experimental:true,account:{signed_in:true,entry_path:'voice_experimental'}}};
  if(options.delayed)return new Promise(resolve=>release=()=>resolve(result));return result;
 };
 const context={window,document:{getElementById:$,hidden:false,addEventListener(k,fn){events[k]=fn;}},fetch,MediaRecorder:Recorder,FileReader:Reader,Audio,Blob,AbortController,DOMException,queueMicrotask,Date:class extends Date{static now(){return now;}},
 navigator:{credentials:{get(){assert.fail('No passkey prompt allowed');},create(){assert.fail('No passkey creation allowed');}},mediaDevices:{getUserMedia:async()=>{if(denied)throw Error('denied');return{getTracks:()=>[{stop(){stops++;}}]};}}},
 setTimeout:(fn,ms)=>{const id=++timer;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),URL:{createObjectURL:()=> 'blob:fixture',revokeObjectURL(){}}};
 vm.runInNewContext(fs.readFileSync('static/voice-login.js','utf8'),context);
 return {$,window,calls,recorders,events,context,timers,advanceClock:ms=>now+=ms,get accepted(){return accepted;},get stops(){return stops;},set denied(v){denied=v;},release:()=>release?.(),releaseAudio:()=>releaseAudio?.(),set audioBlocked(v){audioBlocked=v;}};
}
(async()=>{
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  const ui=setup(locale);assert.equal(ui.calls.length,0);assert.ok(ui.$('voiceLoginNotice').textContent);
  await ui.$('voiceLoginRecord').onclick();assert.equal(ui.calls.length,0,'no recording before the explicit Listen to code action');
  await ui.$('voiceLoginStart').onclick();assert.equal(ui.calls.find(x=>x.path.endsWith('/start')).payload.consent,true);assert.equal(ui.recorders.length,0,'get code does not open microphone');
  const speech=ui.calls.find(x=>x.path==='/api/speech');assert.equal(speech.payload.language,locale);assert.ok(!/[0-9]/.test(speech.payload.text),'digits are spoken as words');assert.ok(speech.payload.text.length>20,'read the challenge with an instruction');
  await ui.$('voiceLoginRecord').onclick();assert.equal(ui.recorders[0].state,'recording');assert.equal(ui.$('voiceLoginRecord').disabled,false);
  await ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();
  const verify=ui.calls.find(x=>x.path==='/api/voice-login/verify');assert.ok(verify);assert.ok(verify.payload.recording);
  assert.equal(verify.payload.language,locale);assert.equal(verify.payload.notice,'voice-signin-prototype-v1');assert.equal(verify.payload.pin,undefined);assert.equal(verify.payload.credential,undefined);
  assert.equal(verify.payload.transcript,undefined);assert.equal(verify.payload.similarity,undefined);assert.equal(ui.accepted.entry_path,'voice_experimental');assert.ok(ui.stops>0);
 }
 let ui=setup('en-IN',{mismatch:true});await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();assert.equal(ui.accepted,undefined);assert.match(ui.$('voiceLoginAttempts').textContent,/2/);assert.match(ui.$('voiceLoginHeard').textContent,/4 3 2 1/);
 ui=setup();await ui.$('voiceLoginStart').onclick();ui.denied=true;await ui.$('voiceLoginRecord').onclick();assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);assert.equal(ui.accepted,undefined);
 ui=setup('hi-IN',{delayed:true});await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();
 const pending=ui.calls.find(x=>x.path.endsWith('/verify'));assert.ok(pending);ui.window.saatiVoiceLogin.cancel();assert.equal(pending.signal.aborted,true);ui.release();await flush();await flush();assert.equal(ui.accepted,undefined,'late voice result cannot sign in after switching to PIN');
 ui=setup();await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.window.saatiVoiceLogin.cancel();await flush();assert.equal(ui.recorders[0].state,'inactive');assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);
 ui=setup('en-IN',{delayedAudio:true});const speaking=ui.$('voiceLoginStart').onclick();await flush();await flush();assert.equal(ui.$('voiceLoginRecord').disabled,true,'do not record while the code is being spoken');await ui.$('voiceLoginRecord').onclick();assert.equal(ui.recorders.length,0);ui.releaseAudio();await speaking;assert.equal(ui.$('voiceLoginRecord').disabled,false);
 ui=setup('en-IN',{audioBlocked:true});await ui.$('voiceLoginStart').onclick();assert.match(ui.$('voiceLoginStatus').textContent,/could not play/);ui.audioBlocked=false;await ui.$('voiceLoginHear').onclick();assert.match(ui.$('voiceLoginStatus').textContent,/Repeat the code/);
 ui=setup('en-IN',{setupRequired:true});await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();assert.equal(ui.accepted,undefined);assert.match(ui.$('voiceLoginStatus').textContent,/three new samples/);assert.equal(ui.$('voiceLoginChallenge').hidden,true);
 // The browser must not record or submit a code after its deadline, even if
 // background-tab timer throttling delayed the expiry callback.
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  ui=setup(locale);await ui.$('voiceLoginStart').onclick();ui.advanceClock(120001);await ui.$('voiceLoginRecord').onclick();
  assert.equal(ui.recorders.length,0);assert.equal(ui.$('voiceLoginChallenge').hidden,true);assert.equal(ui.$('voiceLoginRecord').disabled,true);assert.equal(ui.$('voiceLoginStart').disabled,false);assert.ok(ui.$('voiceLoginStatus').textContent);assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);
 }
 ui=setup();await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.advanceClock(120001);ui.$('voiceLoginRecord').onclick();await flush();await flush();assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);assert.match(ui.$('voiceLoginStatus').textContent,/expired/);
 ui=setup('en-IN',{expiredResponse:true});await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();assert.match(ui.$('voiceLoginStatus').textContent,/New code/);assert.doesNotMatch(ui.$('voiceLoginStatus').textContent,/unavailable/);assert.equal(ui.accepted,undefined);
 ui=setup();await ui.$('voiceLoginStart').onclick();const expires=[...ui.timers.values()].find(x=>x.ms===120000);assert.ok(expires);expires.fn();assert.match(ui.$('voiceLoginStatus').textContent,/expired/);assert.equal(ui.$('voiceLoginChallenge').hidden,true);await ui.$('voiceLoginStart').onclick();assert.equal(ui.$('voiceLoginChallenge').hidden,false,'a fresh challenge can be requested');
 console.log('PASS: voice-only recording in four languages, explicit consent, no PIN/passkey calls, denied microphone, mismatch and cancellation/late-result guards');
})().catch(e=>{console.error(e);process.exitCode=1});

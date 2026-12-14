const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(r=>setImmediate(r));
function setup(locale='en-IN',options={}){
 const nodes=new Map(),calls=[],recorders=[],events={},timers=new Map();let timer=0,accepted,stops=0,release,denied=false;
 function $(id){if(!nodes.has(id))nodes.set(id,{id,value:'',checked:false,disabled:false,hidden:false,textContent:'',events:{},addEventListener(k,fn){this.events[k]=fn;}});return nodes.get(id);}
 $('accountLanguage').value=locale;$('voiceAccountNumber').value='12345678';
 class Recorder{static isTypeSupported(){return true;}constructor(){this.state='inactive';this.mimeType='audio/webm';recorders.push(this);}start(){this.state='recording';}stop(){this.state='inactive';Promise.resolve().then(()=>{this.ondataavailable?.({data:new Blob(['recording fixture'])});this.onstop?.();});}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(buf=>{this.result='data:audio/webm;base64,'+Buffer.from(buf).toString('base64');this.onload?.();});}}
 class Audio{play(){return Promise.resolve();}pause(){this.paused=true;}}
 const window={addEventListener(){},saatiAcceptVoiceLogin:info=>accepted=info};
 const fetch=async(path,opts)=>{
  const payload=JSON.parse(opts.body);calls.push({path,payload,signal:opts.signal});
  if(path==='/api/speech')return{ok:true,blob:async()=>({})};
  if(path==='/api/voice-login/start')return{ok:true,json:async()=>({challenge_id:'a'.repeat(32),code:'1234',attempts_remaining:3,experimental:true})};
  assert.equal(path,'/api/voice-login/verify');
  const result={ok:true,json:async()=>options.mismatch?{authenticated:false,experimental:true,attempts_remaining:2}:{authenticated:true,experimental:true,account:{signed_in:true,entry_path:'voice_experimental'}}};
  if(options.delayed)return new Promise(resolve=>release=()=>resolve(result));return result;
 };
 const context={window,document:{getElementById:$,hidden:false,addEventListener(k,fn){events[k]=fn;}},fetch,MediaRecorder:Recorder,FileReader:Reader,Audio,Blob,AbortController,
 navigator:{credentials:{get(){assert.fail('No passkey prompt allowed');},create(){assert.fail('No passkey creation allowed');}},mediaDevices:{getUserMedia:async()=>{if(denied)throw Error('denied');return{getTracks:()=>[{stop(){stops++;}}]};}}},
 setTimeout:(fn,ms)=>{const id=++timer;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),URL:{createObjectURL:()=> 'blob:fixture',revokeObjectURL(){}}};
 vm.runInNewContext(fs.readFileSync('static/voice-login.js','utf8'),context);
 return {$,window,calls,recorders,events,context,get accepted(){return accepted;},get stops(){return stops;},set denied(v){denied=v;},release:()=>release?.()};
}
(async()=>{
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  const ui=setup(locale);assert.equal(ui.calls.length,0);assert.ok(ui.$('voiceLoginNotice').textContent);
  await ui.$('voiceLoginStart').onclick();assert.equal(ui.calls.length,0,'explicit processing consent required');
  ui.$('voiceLoginConsent').checked=true;await ui.$('voiceLoginStart').onclick();assert.equal(ui.recorders.length,0,'get code does not open microphone');
  await ui.$('voiceLoginRecord').onclick();assert.equal(ui.recorders[0].state,'recording');assert.equal(ui.$('voiceLoginRecord').disabled,false);
  await ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();
  const verify=ui.calls.find(x=>x.path==='/api/voice-login/verify');assert.ok(verify);assert.ok(verify.payload.recording);
  assert.equal(verify.payload.language,locale);assert.equal(verify.payload.notice,'voice-signin-prototype-v1');assert.equal(verify.payload.pin,undefined);assert.equal(verify.payload.credential,undefined);
  assert.equal(verify.payload.transcript,undefined);assert.equal(verify.payload.similarity,undefined);assert.equal(ui.accepted.entry_path,'voice_experimental');assert.ok(ui.stops>0);
 }
 let ui=setup('en-IN',{mismatch:true});ui.$('voiceLoginConsent').checked=true;await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();assert.equal(ui.accepted,undefined);assert.match(ui.$('voiceLoginAttempts').textContent,/2/);
 ui=setup();ui.$('voiceLoginConsent').checked=true;await ui.$('voiceLoginStart').onclick();ui.denied=true;await ui.$('voiceLoginRecord').onclick();assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);assert.equal(ui.accepted,undefined);
 ui=setup('hi-IN',{delayed:true});ui.$('voiceLoginConsent').checked=true;await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginRecord').onclick();await flush();await flush();await flush();
 const pending=ui.calls.find(x=>x.path.endsWith('/verify'));assert.ok(pending);ui.window.saatiVoiceLogin.cancel();assert.equal(pending.signal.aborted,true);ui.release();await flush();await flush();assert.equal(ui.accepted,undefined,'late voice result cannot sign in after switching to PIN');
 ui=setup();ui.$('voiceLoginConsent').checked=true;await ui.$('voiceLoginStart').onclick();await ui.$('voiceLoginRecord').onclick();ui.$('voiceLoginConsent').checked=false;ui.$('voiceLoginConsent').onchange();await flush();assert.equal(ui.recorders[0].state,'inactive');assert.equal(ui.calls.filter(x=>x.path.endsWith('/verify')).length,0);
 console.log('PASS: voice-only recording in four languages, explicit consent, no PIN/passkey calls, denied microphone, mismatch and cancellation/late-result guards');
})().catch(e=>{console.error(e);process.exitCode=1});

// Exercise real access.js with MediaRecorder and HTTP events; no browser ASR exists.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function setup(match=true,locale='en-IN',outcomes=[],autoChoose=true,entryPath='legacy'){
 const els=new Map(),events={},submissions=[],recorders=[],samples=new Map(),calls=[];let denied=false,clock=1000,stops=0,attempts=0,release,level=0,sampleID=0,closedContexts=0;
 const $=id=>{if(!els.has(id))els.set(id,{value:locale,textContent:'',hidden:false,disabled:false,classList:{add(){},remove(){}},setAttribute(){}});return els.get(id)};
 class Recorder{
  constructor(stream,options){this.state='inactive';this.mimeType='audio/webm';recorders.push(this)}
  static isTypeSupported(){return true}
  start(){this.state='recording'}
  stop(){this.state='inactive';Promise.resolve().then(()=>{this.ondataavailable?.({data:new Blob(['recorded-speech'])});this.onstop?.();})}
 }
 class Audio{play(){Promise.resolve().then(()=>this.onended?.());return Promise.resolve()}pause(){}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(bytes=>{this.result='data:audio/webm;base64,'+Buffer.from(bytes).toString('base64');this.onload?.();})}}
 class Context{
  createMediaStreamSource(){return{connect(){},disconnect(){}};}
  createAnalyser(){return{fftSize:1024,getFloatTimeDomainData:data=>data.fill(level),disconnect(){}};}
  resume(){return Promise.resolve();}close(){closedContexts++;return Promise.resolve();}
 }
 let redirected;const window={MediaRecorder:Recorder,AudioContext:Context,addEventListener(){},location:{assign:path=>redirected=path},saatiAccountReady:Promise.resolve({entry_path:entryPath})};
 const ctx={window,MediaRecorder:Recorder,FileReader:Reader,Blob,Audio,AbortController,DOMException,crypto:require('node:crypto').webcrypto,
  navigator:{mediaDevices:{getUserMedia:async()=>{if(denied)throw {name:'NotAllowedError'};return {getTracks:()=>[{stop:()=>stops++}]}}}},
  document:{getElementById:$,body:{classList:{remove(){}}},addEventListener:(event,handler)=>events[event]=handler},
  Uint8Array,Float32Array,Date:{now:()=>clock},setTimeout:(fn,delay)=>{
   if(delay===60){const id=--sampleID;samples.set(id,fn);return id;}return setTimeout(fn,delay);
  },clearTimeout:id=>{if(samples.has(id))samples.delete(id);else clearTimeout(id);},URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},
  fetch:async(path,options)=>{
   calls.push(path);
   if(path==='/api/access')return {ok:true,json:async()=>({verified:false,attempts_remaining:3,voice_optional:true})};
   if(path==='/api/account/logout')return {ok:true,json:async()=>({signed_in:false})};
   if(path==='/api/access/continue')return {ok:true,json:async()=>({verified:true,access_method:'pin_only'})};
   if(path==='/api/speech')return {ok:true,blob:async()=>({})};
   if(path==='/api/access/start')return {ok:true,json:async()=>({code:'1234',challenge_id:'challenge',attempts_remaining:3,locked:false})};
   const payload=JSON.parse(options.body);submissions.push({path,payload});
   const outcome=outcomes.length?outcomes.shift():(match?'match':'wrong');
   if(outcome==='network')throw new TypeError('Network disconnected');
   if(outcome===422||outcome===503)return {ok:false,status:outcome};
   if(outcome==='delayed')return new Promise(resolve=>{release=()=>resolve({ok:true,json:async()=>({verified:true,attempts_remaining:3,heard_text:'one two three four'})})});
   const matched=outcome==='match';attempts++;
   return {ok:true,json:async()=>({verified:matched,attempts_remaining:3-attempts,locked:!matched&&attempts>=3,reason:'mismatch',heard_text:matched?'one two three four':'nine nine nine nine'})};
  }};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('static/speech-end.js','utf8'),ctx);vm.runInContext(fs.readFileSync('static/access.js','utf8'),ctx);
 let unlocked=false;window.saatiAccess.then(()=>unlocked=true);await flush();await flush();
 if(autoChoose&&entryPath!=='voice_device'){await $('accessVoice').onclick();await flush();}
 return {$,calls,get redirected(){return redirected},submissions,recorders,events,release:()=>release?.(),set denied(value){denied=value},advance(ms){clock+=ms},get unlocked(){return unlocked},get stops(){return stops},get closedContexts(){return closedContexts},
  sample(value,milliseconds){level=value;for(let elapsed=0;elapsed<milliseconds;elapsed+=60){clock+=60;const pending=[...samples];samples.clear();for(const [,fn] of pending)fn();}}
 };
}
(async()=>{
 // PIN-only continuation is a real server request and never opens a microphone.
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  const choice=await setup(true,locale,[],false);
  assert.deepEqual(choice.calls,['/api/access'],'loading the choice screen must not generate a challenge or speech');
  assert.equal(choice.$('accessVoicePanel').hidden,true);assert.equal(choice.recorders.length,0);
  await choice.$('accessSkip').onclick();await flush();assert.equal(choice.unlocked,true);
  assert.equal(choice.recorders.length,0);assert.equal(choice.calls.filter(x=>x==='/api/access/continue').length,1);
  assert.equal(choice.calls.filter(x=>x==='/api/speech'||x==='/api/speaker/check').length,0);
 }
 let locked=await setup(false);for(let n=0;n<3;n++){await locked.$('accessMic').onclick();locked.advance(3000);await locked.$('accessMic').onclick();await flush();}
 assert.equal(locked.$('accessMic').disabled,true);assert.equal(locked.$('accessSkip').disabled,false);
 await locked.$('accessSkip').onclick();await flush();assert.equal(locked.unlocked,true,'optional voice lockout must not block a valid PIN session');
 let cancelled=await setup();await cancelled.$('accessMic').onclick();assert.equal(cancelled.recorders[0].state,'recording');
 const skip=cancelled.$('accessSkip').onclick();cancelled.$('accessSkip').onclick();await skip;await flush();
 assert.equal(cancelled.recorders[0].state,'inactive');assert.equal(cancelled.unlocked,true);assert.equal(cancelled.submissions.length,0);
 assert.equal(cancelled.calls.filter(x=>x==='/api/access/continue').length,1,'double-click continuation stays single-flight');
 let late=await setup(true,'hi-IN',['delayed']);await late.$('accessMic').onclick();late.advance(3000);
 const checking=late.$('accessMic').onclick();await flush();await flush();await late.$('accessSkip').onclick();late.release();await checking;await flush();assert.equal(late.unlocked,true);
 console.log('PASS: explicit PIN-only choice in four languages with no microphone/audio, optional voice lockout escape, cancellation and single-flight continuation');
 const deviceVoice=await setup(true,'en-IN',[],false,'voice_device');await flush();await flush();
 assert.ok(deviceVoice.calls.includes('/api/access/start'),'device-verified voice path opens the spoken challenge');
 assert.equal(deviceVoice.recorders.length,0,'microphone waits for explicit input');
 await deviceVoice.$('accessSkip').onclick();assert.equal(deviceVoice.redirected,'/');
 assert.ok(deviceVoice.calls.includes('/api/account/logout'));assert.ok(!deviceVoice.calls.includes('/api/access/continue'),'switching to PIN must not silently grant access on voice path');
 let ui=await setup();assert.equal(ui.unlocked,false);
 ui.denied=true;await ui.$('accessMic').onclick();assert.equal(ui.submissions.length,0,'permission failure must not consume an attempt');assert.equal(ui.$('accessMic').disabled,false);
 ui.denied=false;await ui.$('accessMic').onclick();
 assert.equal(ui.$('accessMic').disabled,false,'recording must expose an enabled Stop and check button');assert.match(ui.$('accessMic').textContent,/Stop and check/);
 ui.advance(3000);const stop=ui.$('accessMic').onclick();ui.$('accessMic').onclick();await stop;await flush();await flush();
 assert.equal(ui.submissions.length,1,'double stop must only submit once');assert.equal(ui.submissions[0].path,'/api/access/recording');assert.ok(ui.submissions[0].payload.recording);assert.equal(ui.submissions[0].payload.transcript,undefined);
 assert.equal(ui.unlocked,true,'recorded-code success must unlock even without browser SpeechRecognition');assert.match(ui.$('accessHeard').textContent,/one two three four/);assert.ok(ui.stops>0);
 ui=await setup(false);
 for(let i=0;i<3;i++){await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();}
 assert.equal(ui.submissions.length,3);assert.equal(ui.unlocked,false);assert.equal(ui.$('accessMic').disabled,true);assert.match(ui.$('accessMessage').textContent,/optional voice check is paused/);
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  for(const successAt of [1,2,3]){
   ui=await setup(false,locale,[...Array(successAt-1).fill('wrong'),'match']);
   for(let i=1;i<=successAt;i++){
    await ui.$('accessMic').onclick();ui.sample(.06,900);ui.sample(.001,1620);await flush();await flush();await flush();
    assert.equal(ui.submissions.length,i);assert.equal(ui.unlocked,i===successAt,locale+' success on attempt '+successAt);
    if(i<successAt){assert.equal(ui.$('accessMic').disabled,false);assert.equal(ui.$('accessLanguage').disabled,false);assert.ok(ui.$('accessAttempts').textContent.endsWith(String(3-i)));}
   }
   assert.equal(ui.submissions.at(-1).payload.language,locale);
  }
  ui=await setup(false,locale);
  for(let i=0;i<3;i++){await ui.$('accessMic').onclick();ui.sample(.06,900);ui.sample(.001,1620);await flush();await flush();await flush();}
  assert.equal(ui.unlocked,false);assert.equal(ui.$('accessMic').disabled,true);
  assert.ok(ui.$('accessAttempts').textContent.endsWith('0'));
 }
 for(const status of [422,503]){
  ui=await setup(false,'en-IN',[status,'match']);
  await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();
  assert.equal(ui.$('accessMic').disabled,false,'fresh recording is available after '+status);
  assert.equal(ui.$('accessRetry').hidden,true,'do not resend a permanently rejected clip');
  assert.match(ui.$('accessMessage').textContent,/No attempt was used/);assert.match(ui.$('accessAttempts').textContent,/3$/);
  await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();
  assert.equal(ui.unlocked,true);assert.notEqual(ui.submissions[0].payload.request_id,ui.submissions[1].payload.request_id);
 }
 ui=await setup(false,'en-IN',['network','delayed']);
 await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();
 assert.equal(ui.$('accessRetry').hidden,false);
 const retry=ui.$('accessRetry').onclick();await flush();
 assert.equal(ui.$('accessRetry').disabled,true);
 await ui.$('accessRetry').onclick();assert.equal(ui.submissions.length,2,'concurrent Retry clicks must be ignored');
 assert.equal(ui.submissions[0].payload.request_id,ui.submissions[1].payload.request_id,'uncertain request must retry with its original ID');
 ui.release();await retry;await flush();assert.equal(ui.unlocked,true);
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  ui=await setup(true,locale);await ui.$('accessMic').onclick();
  ui.sample(0,1800);await flush();assert.equal(ui.submissions.length,0,'initial silence does not submit a partial code');
  ui.sample(.06,480);ui.sample(.001,900);await flush();assert.equal(ui.submissions.length,0,'a pause between digits must not end the recording');
  ui.sample(.05,480);ui.sample(.001,1620);await flush();await flush();await flush();
  assert.equal(ui.submissions.length,1,'finishing speech automatically checks the recording');
  assert.equal(ui.unlocked,true);assert.equal(ui.submissions[0].payload.language,locale);
  assert.ok(ui.closedContexts>0,'release the analyser after automatic submission');
 }
 ui=await setup();await ui.$('accessMic').onclick();ui.sample(.05,480);
 ui.$('accessLanguage').onchange();ui.sample(.001,2400);await flush();
 assert.equal(ui.submissions.length,0,'a cancelled silence watcher cannot submit a late code');
 console.log('PASS: success on each of three attempts and three-failure lockout in all four languages; rejected-audio recovery and idempotent, single-flight network retry');
 console.log('PASS: recording without browser ASR, permission retry, enabled Stop/check, single upload, heard-text feedback, success transition and three-attempt lockout');
 console.log('PASS: speaking then pausing automatically submits once in four languages; initial silence and between-digit pauses stay open; cancelled analysers cannot send late audio');
})().catch(error=>{console.error(error);process.exitCode=1});

// Exercise real access.js with MediaRecorder and HTTP events; no browser ASR exists.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function setup(match=true,locale='en-IN',outcomes=[]){
 const els=new Map(),events={},submissions=[],recorders=[];let denied=false,clock=1000,stops=0,attempts=0,release;
 const $=id=>{if(!els.has(id))els.set(id,{value:locale,textContent:'',hidden:false,disabled:false,classList:{add(){},remove(){}},setAttribute(){}});return els.get(id)};
 class Recorder{
  constructor(stream,options){this.state='inactive';this.mimeType='audio/webm';recorders.push(this)}
  static isTypeSupported(){return true}
  start(){this.state='recording'}
  stop(){this.state='inactive';Promise.resolve().then(()=>{this.ondataavailable?.({data:new Blob(['recorded-speech'])});this.onstop?.();})}
 }
 class Audio{play(){Promise.resolve().then(()=>this.onended?.());return Promise.resolve()}pause(){}}
 class Reader{readAsDataURL(blob){blob.arrayBuffer().then(bytes=>{this.result='data:audio/webm;base64,'+Buffer.from(bytes).toString('base64');this.onload?.();})}}
 const window={MediaRecorder:Recorder,addEventListener(){}};
 const ctx={window,MediaRecorder:Recorder,FileReader:Reader,Blob,Audio,AbortController,DOMException,crypto:require('node:crypto').webcrypto,
  navigator:{mediaDevices:{getUserMedia:async()=>{if(denied)throw {name:'NotAllowedError'};return {getTracks:()=>[{stop:()=>stops++}]}}}},
  document:{getElementById:$,body:{classList:{remove(){}}},addEventListener:(event,handler)=>events[event]=handler},
  Uint8Array,Date:{now:()=>clock},setTimeout,clearTimeout,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},
  fetch:async(path,options)=>{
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
 vm.createContext(ctx);vm.runInContext(fs.readFileSync('static/access.js','utf8'),ctx);
 let unlocked=false,localeUsed;window.saatiAccess.then(value=>{unlocked=true;localeUsed=value;});await flush();await flush();
 return {$,submissions,recorders,events,release:()=>release?.(),set denied(value){denied=value},advance(ms){clock+=ms},get localeUsed(){return localeUsed},get unlocked(){return unlocked},get stops(){return stops}};
}
(async()=>{
 const regional=await setup(true,'ta-IN');
 assert.match(regional.$('codeLanguageNote').textContent,/English/);
 await regional.$('accessMic').onclick();regional.advance(3000);
 await regional.$('accessMic').onclick();await flush();
 assert.equal(regional.submissions[0].payload.language,'en-IN');
 assert.equal(regional.localeUsed,'ta-IN');
 const keyboard=await setup();
 keyboard.$('typedCode').value='1234';
 await keyboard.$('codeForm').onsubmit({preventDefault(){}});
 assert.equal(keyboard.submissions[0].path,'/api/access/verify');
 assert.equal(keyboard.submissions[0].payload.transcript,'1234');
 assert.equal(keyboard.unlocked,true);
 let ui=await setup();assert.equal(ui.unlocked,false);
 ui.denied=true;await ui.$('accessMic').onclick();assert.equal(ui.submissions.length,0,'permission failure must not consume an attempt');assert.equal(ui.$('accessMic').disabled,false);
 ui.denied=false;await ui.$('accessMic').onclick();
 assert.equal(ui.$('accessMic').disabled,false,'recording must expose an enabled Stop and check button');assert.match(ui.$('accessMic').textContent,/Stop and check/);
 ui.advance(3000);const stop=ui.$('accessMic').onclick();ui.$('accessMic').onclick();await stop;await flush();await flush();
 assert.equal(ui.submissions.length,1,'double stop must only submit once');assert.equal(ui.submissions[0].path,'/api/access/recording');assert.ok(ui.submissions[0].payload.recording);assert.equal(ui.submissions[0].payload.transcript,undefined);
 assert.equal(ui.unlocked,true,'recorded-code success must unlock even without browser SpeechRecognition');assert.match(ui.$('accessHeard').textContent,/one two three four/);assert.ok(ui.stops>0);
 ui=await setup(false);
 for(let i=0;i<3;i++){await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();}
 assert.equal(ui.submissions.length,3);assert.equal(ui.unlocked,false);assert.equal(ui.$('accessMic').disabled,true);assert.match(ui.$('accessMessage').textContent,/Three attempts/);
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  for(const successAt of [1,2,3]){
   ui=await setup(false,locale,[...Array(successAt-1).fill('wrong'),'match']);
   for(let i=1;i<=successAt;i++){
    await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();
    assert.equal(ui.submissions.length,i);assert.equal(ui.unlocked,i===successAt,locale+' success on attempt '+successAt);
    if(i<successAt){assert.equal(ui.$('accessMic').disabled,false);assert.equal(ui.$('accessLanguage').disabled,false);assert.ok(ui.$('accessAttempts').textContent.endsWith(String(3-i)));}
   }
   assert.equal(ui.submissions.at(-1).payload.language,locale);
  }
  ui=await setup(false,locale);
  for(let i=0;i<3;i++){await ui.$('accessMic').onclick();ui.advance(3000);await ui.$('accessMic').onclick();await flush();await flush();}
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
 console.log('PASS: success on each of three attempts and three-failure lockout in all four languages; rejected-audio recovery and idempotent, single-flight network retry');
 console.log('PASS: recording without browser ASR, permission retry, enabled Stop/check, single upload, heard-text feedback, success transition and three-attempt lockout');
})().catch(error=>{console.error(error);process.exitCode=1});

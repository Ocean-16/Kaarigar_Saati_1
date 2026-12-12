// Simulate actual frontend event handlers without microphone/audio network services.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Element {constructor(id=''){this.id=id;this.value='';this.hidden=false;this.children=[];this.textContent='';}append(...x){this.children.push(...x);if(x[0]?.value&&!this.value)this.value=x[0].value}replaceChildren(){this.children=[]}setAttribute(){}removeAttribute(){}}
const els=new Map(),$=id=>{if(!els.has(id))els.set(id,new Element(id));return els.get(id)};
const document={getElementById:$,createElement:()=>new Element(),createTextNode:t=>t,querySelectorAll:()=>[],addEventListener(){},hidden:false};
let recs=[],utterances=[],requests=[],timers=new Map(),nextTimer=0;
class Rec {constructor(){recs.push(this)}start(){this.started=true}abort(){this.aborted=true}}
class Utterance{constructor(text){this.text=text}}
const ss={getVoices:()=>[{lang:'en-IN'}],speak:u=>utterances.push(u),cancel(){}};
const base={stage:'chat',product:{},history:[],revision:0,language:'en-IN',lyzr:true};
const fetch=async(path,opts)=>{if(path==='/api/state')return {ok:true,json:async()=>base};let body=JSON.parse(opts.body);requests.push(body);return {ok:true,json:async()=>({...base,revision:requests.length,reply:'I understand.',speech_language:'en-IN',history:[{role:'assistant',text:'I understand.',language:'en-IN'}]})}};
const window={SpeechRecognition:Rec,SpeechSynthesisUtterance:Utterance,speechSynthesis:ss,addEventListener(){}};
const context={document,window,SpeechSynthesisUtterance:Utterance,fetch,console,setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay});return id},clearTimeout:id=>timers.delete(id),URL:{},FileReader:class{}};
vm.createContext(context);vm.runInContext(fs.readFileSync('static/app.js','utf8'),context);
const flush=()=>new Promise(r=>setImmediate(r));function runTimer(){const pair=[...timers].sort((a,b)=>a[1].delay-b[1].delay)[0];assert(pair,'expected timer');timers.delete(pair[0]);pair[1].fn()}
(async()=>{await flush();$('voiceMode').onclick();assert.equal(utterances.length,1);assert.equal(recs.length,0,'no mic during greeting');utterances.at(-1).onend();runTimer();assert.equal(recs.length,1);assert.equal(recs[0].started,true);
 const handler=recs[0].onresult;const event={resultIndex:0,results:[Object.assign([{transcript:'I made baskets'}],{isFinal:true})]};handler(event);handler(event);await flush();assert.equal(requests.length,1,'send once');assert.equal(requests[0].voice,true);assert.equal(requests[0].expected_revision,0);assert.equal(requests[0].expected_stage,'chat');assert.equal(recs[0].aborted,true);assert.equal(utterances.length,2);assert.equal(recs.length,1,'no mic during response');utterances.at(-1).onend();runTimer();assert.equal(recs.length,2,'resume automatically');const stale=recs[1].onresult;$('voicePause').onclick();assert.equal(recs[1].aborted,true);stale(event);await flush();assert.equal(requests.length,1,'paused callback ignored');let stops=0;
 window.navigator={mediaDevices:{getUserMedia:async constraints=>{
  assert.equal(constraints.audio,false);
  assert.equal(constraints.video.facingMode.ideal,'environment');
  return {getTracks:()=>[{stop:()=>stops++}]};
 }}};
 $('photoBox').scrollIntoView=()=>{};
 Object.assign($('camera'),{play:async()=>{},videoWidth:640,videoHeight:480,readyState:4});
 document.createElement=tag=>tag==='canvas'?{getContext:()=>({drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,frame'}:new Element();
 context.fetch=async()=>({ok:true,json:async()=>({...base,stage:'photo'})});
 await context.send('basket');await flush();
 assert.equal($('camera').hidden,false);
 $('capture').onclick();assert.equal(stops,1);
 assert.equal($('sendPhoto').hidden,false);
 await $('openCamera').onclick();assert.equal($('sendPhoto').hidden,true);
 $('capture').onclick();assert.equal(stops,2);
 context.fetch=fetch;
 await $('sendPhoto').onclick();assert.equal(requests.at(-1).image,'frame');
 assert.equal($('preview').hidden,true);
 window.navigator.mediaDevices.getUserMedia=async()=>{throw {name:'NotAllowedError'}};
 vm.runInContext("state.stage='photo'",context);
 await context.openCamera();
 assert.match($('cameraStatus').textContent,/Allow camera/);
 assert.equal($('openCamera').hidden,false);
 let destination;
 window.location={assign:path=>destination=path};
 context.fetch=async()=>({ok:true,json:async()=>({...base,navigate:'/listings'})});
 await context.send('my listings');assert.equal(destination,'/listings');
 window.history={pushState:(_,__,path)=>destination=path};window.scrollTo=()=>{};
 vm.runInContext('listingView=true;showListingBar()',context);
 context.fetch=fetch;
 $('message').value='my sales';
 await $('composer').onsubmit({preventDefault(){}});
 assert.equal(destination,'/');assert.equal(requests.at(-1).message,'my sales');
 vm.runInContext('listingView=true;showListingBar()',context);
 $('mic').onclick();runTimer();assert.equal(recs.length,3);
 console.log('PASS: camera, permission denial, retake, listing navigation, text and mic return');
 console.log('PASS: greeting, auto-send, duplicate suppression, half-duplex, automatic resume, pause');})().catch(e=>{console.error(e);process.exitCode=1});

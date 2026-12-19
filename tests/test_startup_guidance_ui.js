// Launch speech must wait for the welcome, not for sign-in.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function check(signedIn,blocked){
 const nodes=new Map(),calls=[],players=[];
 const get=id=>{
  if(!nodes.has(id)){
   const classes=new Set();
   nodes.set(id,{id,value:'hi-IN',hidden:false,textContent:'',classList:{
    add:cls=>classes.add(cls),remove:cls=>classes.delete(cls),contains:cls=>classes.has(cls)
   },append(){},prepend(){},addEventListener(){},setAttribute(){}});
  }
  return nodes.get(id);
 };
 get('accountGate').hidden=signedIn;
 get('speakerSetup').hidden=get('voiceLogin').hidden=true;
 const document={hidden:false,body:get('body'),getElementById:get,querySelector:s=>get(s.slice(1)),createElement:get,addEventListener(){}};
 let finish;
 const window={location:{pathname:'/'},addEventListener(){},saatiOpeningDone:new Promise(r=>finish=r),
  saatiAccountChecked:Promise.resolve(),saatiReady:signedIn?Promise.resolve():new Promise(()=>{})};
 class Audio {
  constructor(){this.events={};players.push(this)}
  addEventListener(name,fn){this.events[name]=fn}
  async play(){
   if(blocked)throw new DOMException('Tap required','NotAllowedError');
   this.events.playing();
  }
  pause(){this.paused=true}
 }
 const context={window,document,Audio,AbortController,DOMException,URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},
  ready:signedIn,voiceOn:false,fetch:async(_,options)=>{calls.push(JSON.parse(options.body));return{ok:true,blob:async()=>({})}}};
 vm.runInNewContext(fs.readFileSync('static/guidance.js','utf8'),context);
 await flush();assert.equal(calls.length,0);
 finish();await flush();
 assert.equal(calls.length,1);assert.equal(calls[0].language,'hi-IN');
 if(blocked){
  assert.equal(window.saatiGuidanceActive(),false);
  assert.ok(get('accountHear').classList.contains('guidance-prompt'));
  blocked=false;get('accountHear').onclick();await flush();
 }
 const key=signedIn?'taskTitle':'accountLanguage';
 assert.ok(get(key).classList.contains('spoken-highlight'));
 players.at(-1).events.ended();await flush();
 assert.equal(get(key).classList.contains('spoken-highlight'),false);
 const next=get(signedIn?'taskStats':'accountPin');
 assert.ok(next.classList.contains('spoken-highlight'));
 window.saatiStopGuidance();await flush();
 assert.equal(next.classList.contains('spoken-highlight'),false);
 assert.ok(players.at(-1).paused);
}
(async()=>{
 await check(false,false);await check(true,false);await check(false,true);
 console.log('PASS: account and studio narration wait for welcome, match language, recover from autoplay denial and clear highlights.');
})().catch(e=>{console.error(e);process.exitCode=1});

const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
  for(const cancel of [false,true]){
   const nodes=new Map(),active=new Set(),targets=[],calls=[];let resumed=0,paused=0,window;
   const get=id=>{
    if(!nodes.has(id))nodes.set(id,{id,value:locale,hidden:true,textContent:'',classList:{contains:()=>false,
      add:()=>{active.add(id);targets.push(id);assert.equal(active.size,1);},remove:()=>active.delete(id)},
      append(){},prepend(){},setAttribute(){},addEventListener(){}});
    return nodes.get(id);
   };
   class Audio{
    constructor(){this.events={};}addEventListener(name,cb){this.events[name]=cb;}
    play(){this.events.playing();if(cancel)window.saatiStopGuidance();else queueMicrotask(()=>this.events.ended());return Promise.resolve();}
    pause(){}
   }
   window={location:{pathname:'/'},addEventListener(){},saatiReady:new Promise(()=>{})};
   const context={window,document:{hidden:false,body:{classList:{contains:()=>false}},querySelector:s=>get(s.replace(/^#/,'')),getElementById:get,createElement:()=>get('created-'+nodes.size),addEventListener(){}},
    state:{stage:'photo',photo_preview:{id:'photo'}},mode:'voice',voiceOn:true,resumeAfterCamera:false,ready:true,
    pauseVoice:()=>paused++,resume:()=>resumed++,syncLang(){},setTimeout,Audio,AbortController,DOMException,
    URL:{createObjectURL:()=> 'blob:fixture',revokeObjectURL(){}},fetch:async(path,options)=>{
     assert.equal(path,'/api/speech');calls.push(JSON.parse(options.body));return{ok:true,blob:async()=>({})};
    }};
   vm.createContext(context);vm.runInContext(fs.readFileSync('static/guidance.js','utf8'),context);
   await window.saatiPhotoGuide();assert.equal(paused,1);
   assert.deepEqual(targets,cancel?['photoCompare']:['photoCompare','photoApprove','photoKeep','photoRetake']);
   assert.equal(resumed,cancel?0:1);assert.equal(active.size,0,'highlight removed after speaking/cancellation');
   for(const call of calls){assert.equal(call.language,locale);assert.ok(call.text.length>10);}
  }
 }
 console.log('PASS: spoken photo instructions highlight the matching option only during its audio, in EN/HI/AS/TE; recording resumes after completion and stays paused after cancellation');
})().catch(e=>{console.error(e);process.exitCode=1;});

const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN'])for(const cancelled of [false,true])for(const published of [false,true]){
  const nodes=new Map(),highlighted=new Set(),targets=[],calls=[];let resumed=0,paused=0,window;
  const $=id=>{if(!nodes.has(id))nodes.set(id,{id,value:locale,hidden:id!=='productJourney',textContent:'',classList:{contains:()=>false,add(){highlighted.add(id);targets.push(id);assert.equal(highlighted.size,1)},remove(){highlighted.delete(id)}},append(){},prepend(){},setAttribute(){},addEventListener(){}});return nodes.get(id)};
  class Audio{constructor(){this.events={}}addEventListener(k,fn){this.events[k]=fn}play(){this.events.playing();if(cancelled)window.saatiStopGuidance();else queueMicrotask(()=>this.events.ended());return Promise.resolve()}pause(){}}
  const description=[
   ['Progress fixture '+locale,'journeyProgress','progress-'+(published?5:2)],
   ['Current step fixture '+locale,published?'journeyStep4':'journeyStep2',published?'published':'step-2']
  ];
  window={location:{pathname:published?'/listing/'+'a'.repeat(32):'/'},addEventListener(){},saatiReady:new Promise(()=>{}),saatiJourney:{description:()=>description}};
  const ctx={window,document:{hidden:false,body:{classList:{contains:()=>false}},querySelector:s=>$(s.replace(/^#/,'')),getElementById:$,createElement:()=> $('new-'+nodes.size),addEventListener(){}},mode:'voice',voiceOn:true,ready:true,state:{stage:'photo'},pauseVoice:()=>paused++,resume:()=>resumed++,syncLang(){},setTimeout,Audio,AbortController,DOMException,URL:{createObjectURL:()=> 'blob:fixture',revokeObjectURL(){}},fetch:async(path)=>{calls.push(path);assert.ok(fs.statSync('static'+path).size>1000);return{ok:true,blob:async()=>({})}}};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync('static/guidance.js','utf8'),ctx);
  await window.saatiJourneyGuide();assert.equal(paused,1);assert.equal(resumed,cancelled?0:1);assert.equal(highlighted.size,0);
  assert.deepEqual(targets,cancelled?['journeyProgress']:['journeyProgress',description[1][1]]);
  assert.deepEqual(calls,description.slice(0,cancelled?1:2).map(([, ,key])=>'/assets/journey-'+locale+'-'+key+'.mp3'));
  if(!cancelled){await window.saatiRepeatGuidance();assert.equal(calls.length,2,'repeat uses cached progress audio');assert.equal(highlighted.size,0);}
 }
 console.log('PASS: four-language spoken progress highlights the correct current/completed step only during audio; cached replay, published pages, cancellation and microphone-resume guards');
})().catch(e=>{console.error(e);process.exitCode=1});

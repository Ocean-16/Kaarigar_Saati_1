// Feed real generated WAV sample windows through the production pause detector.
// First create data/diagnostics/code-pause/{en-IN,hi-IN}.json (local TTS fixtures).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
for(const language of ['en-IN','hi-IN']){
 const recording=JSON.parse(fs.readFileSync('data/diagnostics/code-pause/'+language+'.json','utf8'));
 for(const volume of [1,.3]){
  let clock=0,scheduled,frame=[],fired=0,finishedAt,closed=0;
  class Context{
   createMediaStreamSource(){return{connect(){},disconnect(){}};}
   createAnalyser(){return{fftSize:1024,getFloatTimeDomainData:data=>{data.fill(0);data.set(frame.slice(0,data.length));},disconnect(){}};}
   resume(){return Promise.resolve();}close(){closed++;return Promise.resolve();}
  }
  const window={AudioContext:Context},context={window,Date:{now:()=>clock},Float32Array,
   setTimeout:fn=>{scheduled=fn;return 1;},clearTimeout:()=>scheduled=undefined};
  vm.createContext(context);vm.runInContext(fs.readFileSync('static/speech-end.js','utf8'),context);
  window.saatiWatchSpeechEnd({},()=>{fired++;finishedAt=clock;});
  const frames=[...Array(5).fill([]),...recording.blocks.map(block=>block.map(value=>value*volume)),...Array(35).fill([])];
  let lastAudible=0;
  for(const block of frames){
   frame=block;clock+=60;
   if(block.length&&Math.sqrt(block.reduce((sum,n)=>sum+n*n,0)/1024)>=.008)lastAudible=clock;
   if(scheduled){const callback=scheduled;scheduled=undefined;callback();}
  }
  assert.equal(fired,1,language+' volume '+volume+' must automatically finish once');assert.equal(closed,1);
  assert.ok(finishedAt>=lastAudible+1500,'must retain the last spoken digit');
  assert.ok(finishedAt<=lastAudible+1680,'must submit shortly after the pause');
  console.log('PASS real '+language+' digit waveform, volume '+volume+': end detected '+(finishedAt-lastAudible)+' ms after speech');
 }
}

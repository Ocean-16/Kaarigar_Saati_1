'use strict';
// Detect a pause locally from microphone energy. This never recognizes digits
// or grants access; the recording is still checked by the existing backend.
window.saatiWatchSpeechEnd=(stream,onEnd,{minDuration=1600,quietFor=1500,minSpeech=300,onActivity}={})=>{
 const meter=window.saatiFlower?.listen();
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return()=>meter?.stop();
 let context,source,analyser,timer,closed=false;
 const started=Date.now();let lastVoice=started,voiceMs=0,previous=started,noise=.002;
 function stop(){
  if(closed)return;closed=true;clearTimeout(timer);meter?.stop();
  try{source?.disconnect();analyser?.disconnect();}catch(_){}
  try{context?.close()?.catch(()=>{});}catch(_){}
 }
 try{
  context=new Context();source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();
  analyser.fftSize=1024;source.connect(analyser);const samples=new Float32Array(analyser.fftSize);
  const sample=()=>{
   if(closed)return;
   try{
    analyser.getFloatTimeDomainData(samples);
    let power=0;for(const value of samples)power+=value*value;
    const rms=Math.sqrt(power/samples.length),now=Date.now(),elapsed=Math.min(100,now-previous);previous=now;
    meter?.sample(rms);
    // Learn only quiet background; do not calibrate the noise floor to speech.
    if(rms<.008)noise=.95*noise+.05*rms;
    const threshold=Math.max(.008,Math.min(.025,noise*3));
    const active=rms>=threshold;
    if(active){voiceMs+=elapsed;lastVoice=now;}
    onActivity?.(active);
    if(onEnd&&voiceMs>=minSpeech&&now-started>=minDuration&&now-lastVoice>=quietFor){stop();onEnd();return;}
    timer=setTimeout(sample,60);
   }catch(_){stop();} // Manual Stop and the recording deadline remain available.
  };
  context.resume()?.catch(stop);timer=setTimeout(sample,60);
 }catch(_){stop();}
 return stop;
};

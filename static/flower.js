// Saathi's mark is drawn from the header SVG. The audio meter only receives
// levels from the existing recorder and never opens a microphone of its own.
(() => {
  const $ = id => document.getElementById(id);
  const body = document.body;
  const logo = document.querySelector('.brand .mark svg');
  const petals = [];
  function attach(host, replace = false) {
    const mark = logo.cloneNode(true);
    mark.classList.add('saathi-flower');
    mark.setAttribute('aria-hidden','true');
    const petal = mark.querySelector('path');
    const echo = petal.cloneNode();
    echo.classList.add('flower-echo');
    mark.prepend(echo);
    petals.push([petal,echo]);
    if (replace) host.replaceChildren(mark);
    else host.prepend(mark);
  }
  // Clone the untouched source for every placement before replacing it.
  attach($('languageMic'));
  attach(document.querySelector('.saathi-avatar'),true);
  attach(document.querySelector('.auth-emblem'),true);
  attach($('mic'));
  attach($('saathiFloat'));
  attach(document.querySelector('.brand .mark'),true);

  const conversation=$('conversation'),picker=$('languageChoice');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let current, input, output, utterance, boundary=0, bloomTimer, frame, amount=0;
  const waiting=new Set();
  const quiet=()=>document.hidden||still.matches||body.classList.contains('motion-still');
  function setPetals(level) {
    for(const [petal,echo] of petals){
      // Keep the seed steady as the petals open around it.
      const scale=1+level*.33;
      petal.setAttribute('transform','translate(12 10.5) scale('+scale+') translate(-12 -10.5)');
      echo.setAttribute('transform','translate(12 10.5) scale('+(scale+.16)+') translate(-12 -10.5)');
      echo.setAttribute('opacity',String(.48*level));
    }
  }
  function pulse(now) {
    frame=0;
    if(quiet())return;
    let level;
    if(current==='listening')level=input?.level||0;
    else if(current==='speaking'){
      if(output?.levels){
        level=output.levels[Math.floor(output.player.currentTime*40)]||0;
      }else if(utterance&&boundary){
        level=Math.max(0,1-(now-boundary)/290);
      }else{
        // A browser synthesizer may expose neither audio nor word events.
        level=.37+.19*Math.sin(now/96)+.13*Math.sin(now/48);
      }
    }else return;
    amount+=(level-amount)*(level > amount ? .55 : .21);
    setPetals(amount);
    frame=requestAnimationFrame(pulse);
  }
  function refresh(){
    const phase=picker.open?picker.dataset.phase:'';
    const thinking=waiting.size||phase==='wait'||phase==='prompt'||
      conversation.getAttribute('aria-busy')==='true';
    const next=input||phase==='listen'?'listening':output||utterance?'speaking':
      bloomTimer?'completed':thinking?'thinking':'idle';
    if(current===next&&!quiet()&&frame)return;
    current=next;
    body.dataset.flowerState=next;
    cancelAnimationFrame(frame);frame=0;amount=0;
    setPetals(0);
    if(!quiet()&&(next==='listening'||next==='speaking'))frame=requestAnimationFrame(pulse);
  }
  const observer=new MutationObserver(refresh);
  observer.observe(conversation,{attributes:true,attributeFilter:['aria-busy']});
  observer.observe(picker,{attributes:true,attributeFilter:['open','data-phase']});
  observer.observe(body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',refresh);
  still.addEventListener('change',refresh);

  // Reduce a short speech clip to 25 ms volume samples. Decoding off the
  // playback path avoids muting HTML audio in browsers that suspend Web Audio.
  const envelopes=new WeakMap();
  async function envelope(blob){
    const Decoder=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    if(!Decoder||!blob?.size)return;
    if(envelopes.has(blob))return envelopes.get(blob);
    const decoder=new Decoder(1,1,16000);
    const buffer=await decoder.decodeAudioData(await blob.arrayBuffer());
    const samples=buffer.getChannelData(0);
    const levels=new Float32Array(Math.ceil(samples.length/400));
    let peak=.015;
    for(let i=0;i<levels.length;i++){
      let energy=0;
      for(let j=i*400;j<Math.min((i+1)*400,samples.length);j++)energy+=samples[j]*samples[j];
      levels[i]=Math.sqrt(energy/400);
      peak=Math.max(peak,levels[i]);
    }
    for(let i=0;i<levels.length;i++)levels[i]=Math.min(1,Math.sqrt(levels[i]/peak)*1.35);
    envelopes.set(blob,levels);
    return levels;
  }
  function track(player,clip){
    const job={player};
    if(!quiet()){
      const source=clip || fetch(player.src).then(response=>response.blob());
      Promise.resolve(source).then(envelope).then(levels=>{job.levels=levels}).catch(()=>{});
    }
    player.addEventListener('playing',()=>{
      if(player.paused||player.ended)return;
      output=job;refresh();
    });
    function end(){if(output===job){output=null;refresh()}}
    for(const event of ['pause','ended','error','emptied'])player.addEventListener(event,end);
  }
  function bloom(){
    clearTimeout(bloomTimer);
    bloomTimer=setTimeout(()=>{bloomTimer=null;refresh()},1500);
    refresh();
  }
  window.saatiFlower={
    track,bloom,
    waiting(key,on){
      if(on)waiting.add(key);else waiting.delete(key);
      refresh();
    },
    listen(){
      const meter={level:0};
      input=meter;refresh();
      return {
        sample(rms){meter.level=Math.min(1,Math.sqrt(Math.max(0,rms-.006)*11))},
        stop(){if(input===meter){input=null;refresh()}}
      };
    },
    synth(u){
      u.onstart=()=>{utterance=u;boundary=0;refresh()};
      u.onboundary=()=>{if(utterance===u)boundary=performance.now()};
    },
    stopSynth(){utterance=null;boundary=0;refresh()},
    publish(path){
      if(!/^\/listing\/[a-f0-9]{32}$/.test(path))return;
      try{sessionStorage.setItem('saathi.bloom',JSON.stringify({path,time:Date.now()}))}catch{}
    }
  };
  refresh();
  // Carry the bloom across the publication redirect once, never on revisits.
  try{
    const saved=JSON.parse(sessionStorage.getItem('saathi.bloom'));
    sessionStorage.removeItem('saathi.bloom');
    if(saved?.path===location.pathname&&Date.now()-saved.time<15000&&$('listingPage')?.dataset.publishedId)bloom();
  }catch{}
})();

'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const main=$('startLanguage'), market=$('marketLanguage');
 const button=$('saathiFloat')||document.createElement('a');
 const labels={
  'en-IN':['Talk to Saathi','Hear guidance','Stop speaking','Finish recording','Your language'],
  'hi-IN':['साथी से बात करें','निर्देश सुनें','बोलना रोकें','रिकॉर्डिंग पूरी करें','आपकी भाषा'],
  'as-IN':['সাথীৰ সৈতে কথা পাতক','নিৰ্দেশনা শুনক','কোৱা বন্ধ কৰক','ৰেকৰ্ডিং শেষ কৰক','আপোনাৰ ভাষা'],
  'te-IN':['సాథీతో మాట్లాడండి','సూచనలు వినండి','మాట ఆపండి','రికార్డింగ్ ముగించండి','మీ భాష']
 };
 const words=locale=>labels[locale]||labels['en-IN'];
 function remember(locale){try{localStorage.setItem('saathi.language',locale)}catch{}}
 function action(label){button.title=label;button.setAttribute('aria-label',label)}
 button.id='saathiFloat';
 button.insertAdjacentHTML('beforeend','<span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg></span>');
 if(!main){
  // Preserve the product or unsaved photo when starting a conversation.
  button.href='/#talk';button.target='_blank';button.rel='noopener';
  document.body.append(button);
  const select=market||$('photoLanguage');
  if(!market){
   try{const saved=localStorage.getItem('saathi.language');if(labels[saved])select.value=saved}catch{}
  }
  function update(){
   const locale=select.value;
   action(words(locale)[0]);
   select.setAttribute('aria-label',words(locale)[4]);
   if(!market){
    document.documentElement.lang=locale.split('-')[0];
    const copy={
     'en-IN':['Back to Saathi','Enhance a photo','Bring out the details of your craft and soften distracting backgrounds.','Choose a photo or drop it here','Before','After','Auto-enhance','Download enhanced photo'],
     'hi-IN':['साथी पर वापस','फ़ोटो सुधारें','अपने हुनर की बारीकियाँ उभारें और पीछे का दृश्य हल्का करें।','फ़ोटो चुनें या यहाँ डालें','पहले','बाद में','फ़ोटो सुधारें','सुधारी हुई फ़ोटो डाउनलोड करें'],
     'as-IN':['সাথীলৈ উভতি যাওক','ফটো উন্নত কৰক','আপোনাৰ শিল্পৰ সূক্ষ্মতা উজলাই তোলক আৰু পটভূমি কোমল কৰক।','ফটো বাছক বা ইয়াত দিয়ক','আগতে','পিছত','ফটো উন্নত কৰক','উন্নত ফটো ডাউনলোড কৰক'],
     'te-IN':['సాథీకి తిరిగి','ఫోటోను మెరుగుపరచండి','మీ కళలోని వివరాలను చూపించి నేపథ్యాన్ని మృదువుగా చేయండి.','ఫోటో ఎంచుకోండి లేదా ఇక్కడ వదలండి','ముందు','తర్వాత','మెరుగుపరచండి','మెరుగైన ఫోటో డౌన్‌లోడ్ చేయండి']
    }[locale];
    document.querySelectorAll('header a:last-child,.studio h1,.studio h1+p,#dropLabel,figcaption,#enhanceBtn,#download').forEach((el,i)=>el.textContent=copy[i]);
   }
  }
  select.addEventListener('change',()=>{remember(select.value);update()});
  button.addEventListener('click',()=>{
   remember(select.value);
   // A bookmarked or shared link should never start recording.
   button.href='/#talk';
   try{
    const token=crypto.randomUUID();
    localStorage.setItem('saathi.voiceLaunch',JSON.stringify({token,time:Date.now()}));
    button.href='/#voice-'+token;
   }catch{}
  });
  update();return;
 }
 const account=() => !$('accountGate').hidden;
 const access=() => !$('accessGate').hidden;
 const home=() => !$('welcome').hidden;
 const toolbar=document.querySelector('.guidance-toolbar');
 const marketLink=document.querySelector('.studio-market-link');
 const compactScreen=window.matchMedia?.('(max-width: 800px), (max-width: 960px) and (max-height: 550px)');
 if(compactScreen){
  const disclosures=document.querySelectorAll('details.compact-disclosure');
  const fitDisclosures=()=>{for(const details of disclosures)details.open=!compactScreen.matches;};
  fitDisclosures();
  compactScreen.addEventListener('change',fitDisclosures);
 }
 main.value=$('accountLanguage').value;
 // Dispatch to the visible screen only so a change starts at most one narration.
 main.addEventListener('change',()=>{
  const target=account()?'accountLanguage':access()?'accessLanguage':home()?null:'voiceLanguage';
  for(const id of ['accountLanguage','accessLanguage','voiceLanguage'])$(id).value=main.value;
  if(target)$(target).dispatchEvent(new Event('change'));
  update();
 },true);
 function update(){
  const locale=main.value, text=words(locale);
  main.setAttribute('aria-label',text[4]);
  main.disabled=access()&&!account()&&$('accessLanguage').disabled;
  marketLink.href=labels[locale]?'/marketplace?lang='+locale:'/marketplace';
  const host=home()?document.querySelector('.studio-heading'):document.querySelector('.layout');
  if(toolbar.parentNode!==host)home()?host.append(toolbar):host.prepend(toolbar);
  const state=document.body.dataset.flowerState;
  const gate=account()||access();
  const recording=!gate&&$('mic').getAttribute('aria-pressed')==='true';
  const stop=state==='speaking'||window.saatiGuidanceActive?.();
  button.disabled=gate?state==='listening':!ready||busy||voiceTranscribing;
  button.dataset.action=recording?'send':stop?'stop':'talk';
  action(text[recording?3:stop?2:gate?1:0]);
  button.hidden=false;
 }
 button.onclick=()=>{
  if(account()){
   if(!$('voiceLoginChallenge').hidden)return window.saatiVoiceLogin.toggleCode();
   return $('accountHear').click();
  }
  if(access())return window.saatiAccessGuide();
  if(window.saatiGuidanceActive?.())return window.saatiStopGuidance();
  if(speaking)return $('voicePause').click();
  if(home())return goHome('voice');
  $('mic').click();
 };
 const observer=new MutationObserver(update);
 for(const id of ['welcome','accountGate','accessGate','accessLanguage','conversation','mic','hearGuidance']){
  observer.observe($(id),{attributes:true,attributeFilter:['hidden','disabled','aria-busy','aria-pressed','data-voice-state']});
 }
 observer.observe(document.body,{attributes:true,attributeFilter:['data-flower-state']});
 window.saatiReady.then(update);
 update();
})();

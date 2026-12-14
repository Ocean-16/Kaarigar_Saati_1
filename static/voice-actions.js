'use strict';
(()=>{
 const normalize=text=>String(text).normalize('NFKC').trim().toLocaleLowerCase().replace(/[.!?।॥。]+$/u,'').replace(/\s+/g,' ');
 let pack={rules:{},messages:{}};
 function match(text){
  const value=normalize(text).replace(/^(?:(?:please|saathi|can you please|could you please|can you|could you)\s+)+/,'').replace(/\s+please$/,'');
  for(const [action,locales] of Object.entries(pack.rules))for(const patterns of Object.values(locales))for(const pattern of patterns)if(new RegExp('^(?:'+pattern+')$','iu').test(value))return action;
  return null;
 }
 window.saatiVoiceActions={match,words:locale=>pack.messages[locale]||pack.messages['en-IN']||{}};
 window.saatiVoiceActionsReady=fetch('/voice-actions.json').then(r=>{if(!r.ok)throw Error('Controls unavailable');return r.json();}).then(data=>{pack=data;}).catch(()=>{});
})();

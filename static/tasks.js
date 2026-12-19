'use strict';
// One language pack is shared by the backend and the post-verification menu.
window.saatiTaskCopy={};
window.saatiTaskCopyReady=fetch('/task-copy.json').then(response=>{
 if(!response.ok)throw Error('Menu unavailable');return response.json();
}).then(copy=>{window.saatiTaskCopy=copy;}).catch(()=>{});
function taskCopy(){return window.saatiTaskCopy[document.getElementById('startLanguage').value]||window.saatiTaskCopy['en-IN'];}
function renderTaskMenu(){
 const copy=taskCopy();if(!copy)return;
 for(const [id,key] of Object.entries({taskTitle:'title',taskIntro:'intro',taskStats:'stats_label',taskSell:'sell_label',taskOther:'other_label',quickSell:'sell_label',quickStats:'stats_label',quickOther:'other_label',quickMaterials:'material_label',quickListings:'listings_label',quickResume:'resume_label'})){
  const node=document.getElementById(id);if(node)node.textContent=copy[key];
 }
 if(window.saatiDisplayName!==undefined){
  const locale=document.getElementById('startLanguage').value;
  const hello={'hi-IN':'नमस्ते','as-IN':'নমস্কাৰ','te-IN':'నమస్కారం','kn-IN':'ನಮಸ್ಕಾರ'}[locale]||'Namaste';
  document.getElementById('taskTitle').textContent=hello+(window.saatiDisplayName?', '+window.saatiDisplayName:'')+'!';
 }
 const chat=document.querySelector('#chatMode strong'),voice=document.querySelector('#voiceMode strong');
 if(chat)chat.textContent=copy.chat_label;if(voice)voice.textContent=copy.speak_label;
}
for(const button of document.querySelectorAll('[data-task]'))button.onclick=async()=>{
 if(button.id==='taskStats'&&window.saatiBook)return window.saatiBook.open();
 window.saatiStopGuidance?.();syncLang(document.getElementById('startLanguage').value);
 selectTaskContext(button.dataset.task);choose('chat');await send(button.dataset.task);
};

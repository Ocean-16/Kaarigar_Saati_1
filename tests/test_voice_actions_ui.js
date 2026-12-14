// Compare the shared browser patterns with backend regression examples.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const context={window:{},fetch:async()=>({ok:true,json:async()=>JSON.parse(fs.readFileSync('static/voice-actions.json','utf8'))})};
vm.runInNewContext(fs.readFileSync('static/voice-actions.js','utf8'),context);
(async()=>{
 await context.window.saatiVoiceActionsReady;const api=context.window.saatiVoiceActions;
 for(const [action,phrases] of Object.entries({repeat:['Could you please repeat that?','दोबारा बोलिए','phir se bolo','আকৌ কওক','మళ్లీ చెప్పండి'],slower:['Speak a little slower','धीरे बोलिए','লাহে লাহে কওক','నెమ్మదిగా మాట్లాడండి'],stop:['Stop talking','बोलना बंद करो','বন্ধ কৰক','ఆపండి'],back:['Take me back to the main menu','वापस जाओ','পিছলৈ যাওক','వెనక్కి'],stats:['Tell me my earnings','मेरी कितनी कमाई हुई','মোৰ উপাৰ্জন দেখুৱাওক','నా ఆదాయం చూపించండి'],marketplace:['Open the marketplace','बाजार खोलो','বজাৰ খোলক','మార్కెట్ తెరవండి']})){
  for(const phrase of phrases)assert.equal(api.match(phrase),action,phrase);
 }
 for(const text of ["don't stop",'do not go back','why do you speak slowly','say stop in Hindi','stop and publish','repeat and publish','how can I increase my earnings'])assert.equal(api.match(text),null,text);
 for(const locale of ['en-IN','hi-IN','as-IN','te-IN'])for(const key of ['repeat','slower','stop','rate_label','control_hint'])assert.ok(api.words(locale)[key]);
 console.log('PASS: shared natural-command rules and explanations in four languages; negated/compound utterances stay ordinary conversation');
})().catch(error=>{console.error(error);process.exitCode=1});

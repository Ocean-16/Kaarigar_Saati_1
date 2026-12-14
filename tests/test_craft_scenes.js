const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const events={},classes=new Set(),nodes=new Map();let voiceClicks=0;
function node(id){if(!nodes.has(id))nodes.set(id,{attrs:{},events:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this.events[k]=fn;},click(){this.events.click?.();if(id==='voiceMode')voiceClicks++;}});return nodes.get(id);}
const reduced={matches:false,addEventListener(k,fn){this.change=fn;}};
const document={hidden:false,documentElement:{lang:'en'},getElementById:node,querySelectorAll:()=>[],addEventListener(k,fn){events[k]=fn;},body:{classList:{toggle(k,on){if(on)classes.add(k);else classes.delete(k);}}}};
const context={document,window:{matchMedia:()=>reduced},queueMicrotask:fn=>fn(),fetch:()=>assert.fail('Decorative interactions must not call services')};
vm.runInNewContext(fs.readFileSync('static/craft-scenes.js','utf8'),context);
node('heroSpeak').click();assert.equal(voiceClicks,1,'delegate once to the existing real voice action');
node('motionToggle').click();assert.equal(classes.has('motion-still'),true);assert.equal(node('motionToggle').attrs['aria-pressed'],'true');
node('motionToggle').click();assert.equal(classes.has('motion-still'),false);
for(const language of ['en','hi','as','te']){document.documentElement.lang=language;node('startLanguage').events.change();assert.ok(node('motionToggle').attrs['aria-label']);}
reduced.matches=true;reduced.change();assert.equal(classes.has('motion-still'),true);assert.equal(node('motionToggle').disabled,true);
document.hidden=true;events.visibilitychange();assert.equal(classes.has('page-inactive'),true);
document.hidden=false;events.visibilitychange();assert.equal(classes.has('page-inactive'),false);
console.log('PASS: voice shortcut delegates once; motion pause, four-language labels, reduced motion and hidden-page pause without AI/network calls');

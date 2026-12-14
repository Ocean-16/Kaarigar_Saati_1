// Presentation language changes must not touch credentials or replace account handlers.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Node{
 constructor(id=''){this.id=id;this.value='';this.hidden=false;this.dataset={};this.textContent='';this.children=[];this.events={};}
 append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}addEventListener(name,handler){(this.events[name]??=[]).push(handler);}
}
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,new Node(id));return nodes.get(id);};
const copies=['heroOne','heroTwo','language','yourName','accountNumber','pin','repeatPin','bannerTitle','footer','back','heroSpeak','potterCaption','photoCoachTitle','photoCoachNote','marketTitle','marketNote'].map(key=>{const node=new Node();node.dataset.copy=key;return node;});
const document={getElementById:get,querySelectorAll:()=>copies,createElement:()=>new Node(),createTextNode:text=>({textContent:text}),documentElement:{lang:'en'}};
get('accountPin').value='0472';get('accountPinConfirm').value='0472';const login=()=>{};get('pinLogin').onclick=login;
get('accountLanguage').value='en-IN';const context={document,window:{},fetch:()=>assert.fail('Design copy must not call an AI or network service')};vm.createContext(context);
vm.runInContext(fs.readFileSync('static/craft-ui.js','utf8'),context);
for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
 get('accountLanguage').value=locale;for(const handler of get('accountLanguage').events.change)handler();
 assert.equal(document.documentElement.lang,locale.split('-')[0]);
 for(const node of copies.filter(n=>n.dataset.copy!=='bannerTitle'))assert.ok(node.textContent.length>0);
 assert.equal(get('accountPin').value,'0472');assert.equal(get('accountPinConfirm').value,'0472');assert.equal(get('pinLogin').onclick,login);
 assert.equal(copies.find(n=>n.dataset.copy==='bannerTitle').children.length,5,'preserve the three-line headline and emphasized ending');
 get('pinConfirmRow').hidden=true;for(const handler of get('accountLanguage').events.change)handler();assert.ok(get('accountAuthHint').textContent);
}
get('pinForm').hidden=true;get('accountTitle').textContent='Welcome, an existing maker';
for(const handler of get('accountLanguage').events.change)handler();assert.equal(get('accountTitle').textContent,'Welcome, an existing maker','do not overwrite an open profile title');
console.log('PASS: craft copy switches in four languages without changing PINs, account handlers or profile titles; no added network/AI calls');

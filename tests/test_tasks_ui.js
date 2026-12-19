const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const packs=JSON.parse(fs.readFileSync('static/task-copy.json','utf8'));
class Element{
 constructor(id=''){this.id=id;this.value='';this.hidden=false;this.children=[];this.textContent='';this.dataset={};}
 append(...x){this.children.push(...x);if(x[0]?.value&&!this.value)this.value=x[0].value}
 prepend(node){node.parentElement=this;this.children.unshift(node)}
 replaceChildren(){this.children=[]}setAttribute(){}removeAttribute(){}addEventListener(){}
}
(async()=>{
 for(const locale of Object.keys(packs)){
  const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id)};
  const tasks=['taskStats','taskSell','taskOther'].map((id,i)=>{const node=get(id);node.dataset.task=['check product stats','sell a new product','other questions'][i];return node});
  const doc={getElementById:get,createElement:()=>new Element(),createTextNode:t=>t,hidden:false,addEventListener(){},querySelectorAll:selector=>selector==='[data-task]'?tasks:[],querySelector:selector=>get(selector)};
  const product={name:'Basket',material:'Bamboo',story:''};
  const calls=[],base={stage:'collect:cost',product,history:[],revision:0,language:locale};
  const win={saatiAccess:Promise.resolve(locale),addEventListener(){},location:{pathname:'/'}};
  const fetch=async(path,options)=>{
   if(path==='/task-copy.json')return{ok:true,json:async()=>packs};
   if(path==='/api/state')return{ok:true,json:async()=>base};
   const body=JSON.parse(options.body);calls.push(body);
   const task={'check product stats':'records','sell a new product':'product','other questions':'questions'}[body.message];
   return{ok:true,json:async()=>({...base,active_task:task,conversation_mode:task==='product'?'product':'questions',revision:calls.length,reply:'Task response',history:[]})};
  };
  const context={window:win,document:doc,fetch,console,setTimeout,clearTimeout};vm.createContext(context);
  vm.runInContext(fs.readFileSync('static/journey.js','utf8'),context);
  vm.runInContext(fs.readFileSync('static/tasks.js','utf8'),context);
  vm.runInContext(fs.readFileSync('static/app.js','utf8'),context);
  await win.saatiReady;
  assert.equal(get('taskTitle').textContent,packs[locale].title);
  const greeting={'en-IN':'Namaste','hi-IN':'नमस्ते','as-IN':'নমস্কাৰ','te-IN':'నమస్కారం'}[locale]||'Namaste';
  win.saatiDisplayName='Mehak';
  get('startLanguage').onchange();
  assert.equal(get('taskTitle').textContent,greeting+', Mehak!');
  win.saatiDisplayName='';
  get('startLanguage').onchange();
  assert.equal(get('taskTitle').textContent,greeting+'!');
  for(let i=0;i<tasks.length;i++){
   assert.equal(tasks[i].textContent,packs[locale][['stats_label','sell_label','other_label'][i]]);
   await tasks[i].onclick();
   assert.equal(calls.at(-1).message,tasks[i].dataset.task);assert.equal(calls.at(-1).language,locale);
   assert.equal(get('conversation').hidden,false);assert.equal(get('welcome').hidden,true);
   assert.equal(get('productJourney').hidden,i!==1,'journey appears only for the selling task');
   assert.equal(get('sidebar').hidden,i!==1,'selling sidebar stays off questions/records pages');
   if(i===1)assert.equal(get('journeyStep0').dataset.status,'done','switching tasks retains completed product details');
   assert.equal(JSON.stringify(vm.runInContext('state.product',context)),JSON.stringify(product));
  }
  assert.equal(calls.length,3,'Each task click sends exactly one request');
  for(const next of Object.keys(packs)){get('startLanguage').value=next;get('startLanguage').onchange();assert.equal(get('taskSell').textContent,packs[next].sell_label);assert.equal(get('voiceLanguage').value,next);}

 }
 console.log('PASS: actual menu click handlers, localization, selected-language requests and chat transition in English, Hindi, Assamese and Telugu');
})().catch(error=>{console.error(error);process.exitCode=1});

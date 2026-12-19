// Exercise the actual image-review handlers together with the app's request/revision logic.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const copy=JSON.parse(fs.readFileSync('static/photo-copy.json','utf8'));
const flush=()=>new Promise(resolve=>setImmediate(resolve));
class Element{
 constructor(id=''){this.id=id;this.value='';this.hidden=false;this.children=[];this.textContent='';this.events={};this.attrs={};}
 append(...children){this.children.push(...children);if(children[0]?.value&&!this.value)this.value=children[0].value;}
 replaceChildren(){this.children=[];}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
 addEventListener(name,callback){(this.events[name]??=[]).push(callback);}scrollIntoView(){}
}
async function setup(locale,framing=false){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id);};
 let server={stage:'photo',product:{name:'Basket'},history:[],revision:4,language:locale},requests=[],guides=0;
 const bundle={id:'preview-id',files:{original:'original.jpg',main:'main.jpg',presentation:'presentation.jpg',detail:'detail.jpg',cutout:'cutout.png'},warnings:framing?['check_framing','limited_detail']:['limited_detail']};
 const document={hidden:false,getElementById:get,createElement:()=>new Element(),createTextNode:t=>t,querySelectorAll:()=>[],addEventListener(){}};
 const window={saatiAccess:Promise.resolve(locale),location:{pathname:'/'},addEventListener(){},navigator:{},saatiPhotoGuide:()=>guides++};
 const fetch=async(path,options)=>{
  if(path==='/photo-copy.json')return{ok:true,json:async()=>copy};
  if(path==='/api/state')return{ok:true,json:async()=>server};
  const body=JSON.parse(options.body);requests.push({path,body});assert.equal(body.expected_revision,server.revision);
  if(path==='/api/photo/prepare')server={...server,revision:server.revision+1,photo_preview:bundle};
  if(path==='/api/photo/approve')server={...server,revision:server.revision+1,stage:'price',photo_preview:null,product:{...server.product,photo:bundle.files[body.selection],photos:body.selection==='original'?[{kind:'original',file:bundle.files.original}]:['main','presentation','detail'].map(kind=>({kind,file:bundle.files[kind]}))}};
  if(path==='/api/photo/reject')server={...server,revision:server.revision+1,photo_preview:null};
  return {ok:true,json:async()=>server};
 };
 class Reader{readAsDataURL(){this.result='data:image/jpeg;base64,fixture';this.onload();}}
 const context={window,document,fetch,FileReader:Reader,console,setTimeout,clearTimeout};vm.createContext(context);
 vm.runInContext(fs.readFileSync('static/app.js','utf8'),context);await window.saatiReady;
 vm.runInContext(fs.readFileSync('static/photos.js','utf8'),context);await flush();
 // Real file input event automatically prepares once; double click while pending must not duplicate it.
 get('photoUpload').files=[{type:'image/jpeg',size:1000}];get('photoUpload').onchange();get('sendPhoto').onclick();await flush();await flush();
 return {context,get,window,requests,get guides(){return guides;},bundle};
}
(async()=>{
 const yes={'en-IN':'yes','hi-IN':'हाँ','as-IN':'হয়','te-IN':'అవును'};
 for(const locale of Object.keys(copy)){
  const ui=await setup(locale,true),w=copy[locale];
  assert.equal(ui.requests.length,1);assert.equal(ui.requests[0].path,'/api/photo/prepare');assert.equal(ui.requests[0].body.image,'fixture');
  assert.equal(ui.requests[0].body.language,locale);assert.equal(ui.guides,1);
  assert.equal(ui.get('photoReview').hidden,false);assert.equal(ui.get('photoCompare').children.length,2);
  assert.equal(ui.get('enhancedViews').children.length,3);assert.equal(ui.get('photoApprove').textContent,w.approve);
  assert.equal(ui.get('photoViewNote').textContent,w.note);assert.equal(ui.get('photoResolutionNote').textContent,w.check_framing+' '+w.limited);
  assert.equal(ui.get('photoCompare').children[1].children[2].download,'saathi-main.jpg');
  await ui.context.send(yes[locale],{voice:true,expected_stage:'photo'});
  assert.equal(ui.requests.length,2);assert.equal(ui.requests[1].path,'/api/photo/approve');assert.equal(ui.requests[1].body.selection,'main');
  assert.equal(ui.requests[1].body.expected_stage,'photo');assert.equal(ui.get('photoReview').hidden,true);
  assert.equal(ui.get('savedPhotoViews').children.length,2);
 }
 let ui=await setup('en-IN');await ui.get('photoKeep').onclick();assert.equal(ui.requests.at(-1).body.selection,'original');
 for(const [phrase,selection,voice] of [
  ['I want to use original photo.','original',false],
  ['I want to use the original image.','original',true],
  ['Enhanced.','main',false],
  ['Could you use the enhanced image?','main',true],
  ['I’d like to go with the enhanced version.','main',true],
 ]){
  ui=await setup('en-IN');
  await ui.context.send(phrase,{voice,expected_stage:'photo'});
  assert.equal(ui.requests.length,2);
  assert.equal(ui.requests[1].path,'/api/photo/approve');
  assert.equal(ui.requests[1].body.selection,selection);
  assert.equal(ui.requests[1].body.preview_id,ui.bundle.id);
  assert.equal(vm.runInContext('state.stage',ui.context),'price');
 }
 ui=await setup('en-IN');
 for(const phrase of ['How is the enhanced photo different?',"Don't use the original photo.",'Original or enhanced?']){
  assert.equal(ui.window.saatiPhotos.command(phrase),null);
 }
 vm.runInContext('state.photo_preview=null',ui.context);
 assert.equal(await ui.context.send('I want to use the original image.'),false);
 assert.equal(ui.requests.length,1);
 assert.ok(ui.get('error').textContent);
 ui=await setup('en-IN');ui.get('photoProductName').value='Blue bottle';ui.get('photoDescription').value='A blue bottle with a black strap.';
 ui.window.saatiPhotos.render();assert.equal(ui.get('photoDescription').value,'A blue bottle with a black strap.','a normal render preserves edits');
 await ui.get('photoApprove').onclick();assert.equal(ui.requests.at(-1).body.details.name,'Blue bottle');assert.equal(ui.requests.at(-1).body.details.description,'A blue bottle with a black strap.');
 ui=await setup('hi-IN');await ui.context.send('नहीं',{voice:true,expected_stage:'photo'});
 assert.equal(ui.requests.at(-1).path,'/api/photo/reject');assert.equal(ui.get('photoReview').hidden,true);
 assert.equal(ui.get('cameraPermission').hidden,false,'retaking after review asks before opening');
 assert.ok(!ui.get('camera').srcObject,'no camera access before approval');
 // Oversized upload is rejected before sending pixels or spending any provider credits.
 const count=ui.requests.length;ui.get('photoUpload').files=[{type:'image/jpeg',size:9*1024*1024}];ui.get('photoUpload').onchange();
 assert.equal(ui.requests.length,count);assert.ok(ui.get('error').textContent);
 // The camera's real capture handler sets the frame, then the new listener enhances it.
 Object.assign(ui.get('camera'),{srcObject:{getTracks:()=>[{stop(){}}]},videoWidth:900,videoHeight:1100,readyState:4});
 const create=ui.context.document.createElement;
 ui.context.document.createElement=tag=>tag==='canvas'?{getContext:()=>({drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,camera-frame'}:create(tag);
 ui.get('capture').onclick();for(const callback of ui.get('capture').events.click)callback();await flush();await flush();
 assert.equal(ui.requests.length,count+1);assert.equal(ui.requests.at(-1).path,'/api/photo/prepare');assert.equal(ui.requests.at(-1).body.image,'camera-frame');
 console.log('PASS: photo upload auto-enhancement, single request/revisions, before/after/downloads and voice approval in EN/HI/AS/TE; keep original, retake and oversized-file rejection');
})().catch(error=>{console.error(error);process.exitCode=1;});

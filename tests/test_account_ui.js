const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function setup(reject=false,remembered=''){
  const els=new Map(),calls=[],stored=new Map();
  if(remembered)stored.set('saati-account-number',remembered);
  const $=id=>{
    if(!els.has(id))els.set(id,{value:id==='accountLanguage'?'en-IN':'',textContent:'',hidden:false,disabled:false,checked:false});
    return els.get(id);
  };
  $('speakerSetup').hidden=true;
  const navigator={credentials:{create(){throw new Error('Must not invoke passkeys');},get(){throw new Error('Must not invoke passkeys');}}};
  const window={location:{origin:'http://localhost:8001'},localStorage:{getItem:key=>stored.get(key)||null,setItem:(key,value)=>stored.set(key,value)},addEventListener(){}};
  const fetch=async(path,options)=>{
    calls.push({path,body:options?JSON.parse(options.body):undefined});
    if(path==='/api/account/pin'&&reject)return {ok:false,json:async()=>({error:'The account number or PIN is incorrect.'})};
    const body=path==='/api/account'?{signed_in:false}:{signed_in:true,name:'Test artisan',account_number:'87654321',voice_enrolled:false};
    return {ok:true,json:async()=>body};
  };
  const ctx={window,navigator,fetch,document:{getElementById:$,querySelectorAll:()=>[...els.values()],body:{classList:{remove(){}}},addEventListener(){}},
    Uint8Array,AbortSignal,Date,Blob,FileReader:class{},atob,btoa,clearTimeout,setTimeout};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync('static/account.js','utf8'),ctx);
  let continued=false;window.saatiAccountReady.then(()=>continued=true);
  await flush();return {$,calls,stored,get continued(){return continued}};
}
(async()=>{
  const localized=await setup();
  localized.$('accountLanguage').value='kn-IN';
  localized.$('accountLanguage').onchange();
  assert.equal(localized.$('accessLanguage').value,'kn-IN');
  assert.equal(localized.$('pinLabel').textContent,'ನಿಮ್ಮ ರಹಸ್ಯ ಪಿನ್');
  localized.$('accountPin').value='೦೪೭೨';
  localized.$('accountPinConfirm').value='0472';
  await localized.$('pinRegister').onclick();
  assert.equal(localized.calls.at(-1).body.pin,'0472');
  const ui=await setup();
  ui.$('accountPin').value='0472';ui.$('accountPinConfirm').value='0000';
  await ui.$('pinRegister').onclick();
  assert.equal(ui.calls.filter(x=>x.path==='/api/account/pin').length,0,'confirmation mismatch stays local');
  ui.$('accountPinConfirm').value='0472';await ui.$('pinRegister').onclick();
  assert.equal(ui.calls.filter(x=>x.path==='/api/account/pin').length,1);
  assert.equal(ui.$('accountPin').value,'');assert.equal(ui.$('accountPinConfirm').value,'');
  assert.equal(ui.$('speakerSetup').hidden,false);assert.equal(ui.continued,false);
  assert.equal(ui.$('voiceConsent').checked,false);
  assert.deepEqual([...ui.stored.entries()],[['saati-account-number','87654321']],'remember only the public account number');
  await ui.$('voiceSave').onclick();assert.equal(ui.calls.filter(x=>x.path==='/api/speaker/enroll').length,0);
  ui.$('accountContinue').onclick();await flush();assert.equal(ui.continued,true);
  const rejected=await setup(true,'87654321');rejected.$('accountPin').value='9999';
  await rejected.$('pinLogin').onclick();assert.equal(rejected.continued,false);
  assert.equal(rejected.$('accountPin').value,'');
  assert.match(rejected.$('accountMessage').textContent,/incorrect/);
  assert.equal(rejected.calls.at(-1).body.number,'87654321');
  console.log('PASS: PIN confirmation, no phone/passkey API, cleared PIN fields, public-number-only storage, rejected login and explicit voice consent');
})().catch(error=>{console.error(error);process.exitCode=1});

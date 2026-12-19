const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function setup(reject=false,remembered='',alreadySignedIn=false,deviceMode='none'){
  const els=new Map(),calls=[],stored=new Map();
  if(remembered)stored.set('saati-account-number',remembered);
  const $=id=>{
    if(!els.has(id))els.set(id,{value:id==='accountLanguage'?'en-IN':'',textContent:'',hidden:false,disabled:false,checked:false,setAttribute(k,v){this[k]=v;}});
    return els.get(id);
  };
  $('speakerSetup').hidden=true;
  $('voiceLogin').hidden=true;
  const credential={id:'credential',rawId:new Uint8Array([1,2]).buffer,type:'public-key',response:{clientDataJSON:new Uint8Array([1]).buffer,authenticatorData:new Uint8Array([2]).buffer,signature:new Uint8Array([3]).buffer,userHandle:new Uint8Array([4]).buffer,attestationObject:new Uint8Array([5]).buffer,getTransports:()=>['internal']}};
  const navigator={credentials:{async create(opts){calls.push({browser:'create',opts});if(deviceMode==='cancel')throw Error('cancelled');return credential;},async get(opts){calls.push({browser:'get',opts});if(deviceMode==='cancel')throw Error('cancelled');return credential;}}};
  const window={location:{origin:'http://localhost:8001'},localStorage:{getItem:key=>stored.get(key)||null,setItem:(key,value)=>stored.set(key,value)},addEventListener(){},PublicKeyCredential:{isUserVerifyingPlatformAuthenticatorAvailable:async()=>deviceMode!=='none'}};
  const fetch=async(path,options)=>{
    calls.push({path,body:options?JSON.parse(options.body):undefined});
    if(path==='/api/account/options')return {ok:true,json:async()=>({challenge:'AQI',user:options&&JSON.parse(options.body).kind==='add'?{id:'AQI'}:undefined})};
    if(path==='/api/account/pin'&&reject==='server')return {ok:false,json:async()=>{throw new SyntaxError('FUNCTION_INVOCATION_FAILED');}};
    if(path==='/api/account/pin'&&reject)return {ok:false,json:async()=>({error:'The account number or PIN is incorrect.'})};
    const body=path==='/api/account'&&!alreadySignedIn?{signed_in:false}:{signed_in:true,name:'Test artisan',account_number:'87654321',voice_enrolled:false,entry_path:path==='/api/account/finish'&&JSON.parse(options.body).entry_path==='voice_device'?'voice_device':'pin',device_passkey_enrolled:path==='/api/account/finish'};
    return {ok:true,json:async()=>body};
  };
  const ctx={window,navigator,fetch,pauseVoice(){},document:{getElementById:$,querySelectorAll:()=>[...els.values()],body:{classList:{remove(){}}},addEventListener(){}},
    Uint8Array,AbortSignal,Date,Blob,FileReader:class{},atob,btoa,clearTimeout,setTimeout};
  vm.createContext(ctx);vm.runInContext(fs.readFileSync('static/account.js','utf8'),ctx);
  let continued=false;window.saatiAccountReady.then(()=>continued=true);
  await flush();return {$,window,calls,stored,get continued(){return continued}};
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
  await flush();
  assert.equal(ui.$('speakerSetup').hidden,true);assert.equal(ui.$('accountGate').hidden,true);assert.equal(ui.continued,true,'PIN proceeds to the access-method choice');
  assert.equal(ui.$('voiceConsent').checked,false);
  assert.deepEqual([...ui.stored.entries()],[['saati-account-number','87654321']],'remember only the public account number');
  await ui.$('voiceSave').onclick();assert.equal(ui.calls.filter(x=>x.path==='/api/speaker/enroll').length,0);
  ui.$('accountSettings').onclick();assert.equal(ui.$('speakerSetup').hidden,false);assert.equal(ui.$('accountGate').hidden,false,'profile is available only when explicitly opened');
  ui.$('accountContinue').onclick();await flush();assert.equal(ui.$('speakerSetup').hidden,true);assert.equal(ui.$('accountGate').hidden,true);
  const signedIn=await setup(false,'87654321',true);
  assert.equal(signedIn.continued,true);assert.equal(signedIn.$('accountGate').hidden,true);assert.equal(signedIn.$('speakerSetup').hidden,true);
  assert.equal(signedIn.calls.filter(x=>x.path==='/api/account/pin').length,0,'listing navigation reuses the authenticated session without another PIN');
  const rejected=await setup(true,'87654321');rejected.$('accountPin').value='9999';
  await rejected.$('pinLogin').onclick();assert.equal(rejected.continued,false);
  assert.equal(rejected.$('accountPin').value,'');
  assert.match(rejected.$('pinMessage').textContent,/incorrect/);
  assert.equal(rejected.calls.at(-1).body.number,'87654321');
  const unavailable=await setup('server');
  unavailable.$('accountPin').value='0472';unavailable.$('accountPinConfirm').value='0472';
  await unavailable.$('pinRegister').onclick();
  assert.match(unavailable.$('pinMessage').textContent,/could not confirm that your account was created/);
  assert.equal(unavailable.$('pinRegister').disabled,false);
  assert.equal(unavailable.continued,false);
  for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
    const voice=await setup(false,'87654321');voice.$('accountLanguage').value=locale;voice.$('accountLanguage').onchange();
    let introductions=0;
    voice.window.saatiVoiceLogin={cancel(){},render(){},schedule(){introductions++;}};
    voice.$('chooseVoice').onclick();assert.equal(introductions,0,'switching tabs alone must not begin voice capture');assert.equal(voice.$('pinForm').hidden,true);assert.equal(voice.$('voiceLogin').hidden,false);
    assert.equal(voice.$('voiceAccountNumber').value,'87654321');
    assert.equal(voice.calls.filter(x=>x.path==='/api/account/pin').length,0);
    voice.$('choosePin').onclick();assert.equal(voice.$('pinForm').hidden,false);assert.equal(voice.$('voiceLogin').hidden,true);
  }
  const fallback=await setup(false,'');
  assert.equal(fallback.$('voiceLogin').hidden,true,'new visitors start with PIN registration');
  fallback.$('chooseVoice').onclick();
  fallback.$('voiceAccountNumber').value='१२३४५६७८';
  fallback.$('choosePin').onclick();
  assert.equal(fallback.$('accountNumber').value,'12345678','carry the account number to PIN sign-in');
  assert.equal(fallback.$('pinNumberRow').hidden,false);
  assert.equal(fallback.$('pinConfirmRow').hidden,true);
  assert.ok(!fs.readFileSync('static/account.js','utf8').includes('navigator.credentials'));
  console.log('PASS: PIN or experimental voice-only choices; existing session skips sign-in/profile screens; voice profile opens only on request; PIN validation/privacy and consent remain intact');
})().catch(error=>{console.error(error);process.exitCode=1});

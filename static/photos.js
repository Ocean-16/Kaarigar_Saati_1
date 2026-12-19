'use strict';
// Photo edits use the free server model. All extra views come from the same photo.
(()=>{
 const $=id=>document.getElementById(id);let copy={},enhancing=false,uploadVersion=0,reviewId;
 const words=()=>copy[selected()]||copy['en-IN']||{};
 fetch('/photo-copy.json').then(r=>{if(!r.ok)throw Error('Photo copy unavailable');return r.json();}).then(data=>{copy=data;render();}).catch(()=>{});
 function image(kind,bundle){
  const figure=document.createElement('figure'),photo=document.createElement('img'),caption=document.createElement('figcaption'),download=document.createElement('a');
  photo.src='/photo/'+bundle.files[kind];photo.alt=words()[kind]||kind;
  photo.loading=kind==='original'||kind==='main'?'eager':'lazy';
  caption.textContent=words()[kind]||kind;
  download.href=photo.src;download.download='saathi-'+kind+(kind==='cutout'?'.png':'.jpg');download.textContent=words().download||'Download';
  figure.append(photo,caption,download);return figure;
 }
 function render(){
  const w=words(),bundle=state.photo_preview;
  $('photoInstructions').textContent=w.instructions||'Show the whole product clearly in good light.';
  $('photoChoose').textContent=w.upload||'Choose a photo';$('sendPhoto').textContent=w.enhance||'Enhance photo';
  $('photoApprove').textContent=w.approve||'Use enhanced photos';$('photoKeep').textContent=w.keep||'Keep original instead';
  $('photoCompareTitle').textContent=w.title||'Compare your product photos';
  if($('photoExtrasLabel'))$('photoExtrasLabel').textContent=w.extras||'More views';
  $('photoRetake').textContent=w.retake||'Take another photo';$('photoHelp').textContent=w.help||'Hear photo guidance';
  $('photoReview').hidden=!bundle||state.stage!=='photo';
  $('photoStatus').textContent=enhancing?(w.working||'Preparing your product photos…'):'';
  $('photoCompare').replaceChildren();$('enhancedViews').replaceChildren();
  if(bundle){
   $('photoNameLabel').textContent=w.name_label||'Product name';$('photoDescriptionLabel').textContent=w.description_label||'Photo description';
   $('photoDescriptionNote').textContent=w.description_note||'';$('photoDescription').placeholder=w.description_placeholder||'';
   if(reviewId!==bundle.id){
    $('photoExtras').open=false;
    $('photoProductName').value=state.product?.name||'';
    $('photoDescription').value=bundle.visual_description?.text||state.product?.description||'';reviewId=bundle.id;
   }
   $('photoCompare').append(image('original',bundle),image('main',bundle));
   for(const kind of ['presentation','detail','cutout'])$('enhancedViews').append(image(kind,bundle));
   $('photoViewNote').textContent=w.note||'These are presentations of the same visible photo.';
   $('photoResolutionNote').textContent=[bundle.warnings.includes('check_framing')?w.check_framing:'',bundle.warnings.includes('limited_detail')?w.limited:''].filter(Boolean).join(' ');
   $('sendPhoto').hidden=true;$('preview').hidden=true;
  }
  else reviewId=undefined;
  const saved=state.product?.photos||[];$('savedPhotoViews').replaceChildren();
  for(const item of saved.slice(1)){
   const figure=document.createElement('figure'),photo=document.createElement('img'),caption=document.createElement('figcaption');
   photo.src='/photo/'+item.file;photo.alt=w[item.kind]||item.kind;caption.textContent=w[item.kind]||item.kind;
   figure.append(photo,caption);$('savedPhotoViews').append(figure);
  }
  $('savedPhotoViews').hidden=!saved.length;
 }
 async function enhance(){
  if(!chosen||busy||enhancing||state.stage!=='photo')return false;
  enhancing=true;if(mode==='voice'&&resumeAfterCamera)voiceOn=true;render();
  const ok=await request('/api/photo/prepare',{image:chosen.split(',')[1]});
  enhancing=false;resetPhoto();render();
  if(ok&&state.photo_preview)$('photoCompareTitle').scrollIntoView({block:'start'});
  if(ok&&state.photo_preview&&state.conversation_mode!=='questions'&&!$('conversation').hidden)window.saatiPhotoGuide?.();
  return ok;
 }
 async function approve(selection='main',extra={}){
  if(!state.photo_preview||busy)return false;
  const name=$('photoProductName').value.trim(),description=$('photoDescription').value.trim();
  if(!name){$('error').textContent=words().name_required||'Please give the product name.';return false;}
  return request('/api/photo/approve',{preview_id:state.photo_preview.id,selection,details:{name,description},...extra});
 }
 async function reject(extra={}){
  if(!state.photo_preview||busy)return false;
  return request('/api/photo/reject',{preview_id:state.photo_preview.id,...extra});
 }
 const photoChoice=/^(?:(?:yes|okay|ok)[, ]+)?(?:(?:i (?:want|would like) to|i'd like to|i wanna|can you|could you|would you) )?(?:please )?(?:(?:use|keep|pick|select|choose|go with) )?(?:(?:the|an?) )?(original|enhanced)(?: (?:photo|image|picture|version|one)s?)?(?:,? please)?$/;
 function command(text,extra){
  if((window.saatiJourney?!window.saatiJourney.isProductContext(state):state.conversation_mode==='questions')||state.stage!=='photo')return null;
  const value=text.trim().toLocaleLowerCase().replace(/’/g,"'").replace(/\s+/g,' ').replace(/[.!?।]+$/,'');
  const choice=photoChoice.exec(value)?.[1];
  if(choice){
   if(state.photo_preview)return approve(choice==='original'?'original':'main',extra);
   $('error').textContent=words().instructions||'Take or choose a product photo first.';
   return Promise.resolve(false);
  }
  if(!state.photo_preview)return null;
  if([words().approve,'yes','approve','confirm','हाँ','हां','जी हाँ','হয়','হয়','అవును','ಹೌದು'].includes(value))return approve('main',extra);
  if([words().keep,'मूल फोटो रखें','मूल फोटो ही रखें','মূল ফটো ৰাখক','అసలు ఫోటో ఉంచండి','ಮೂಲ ಫೋಟೋ ಬಳಸಿ'].includes(value))return approve('original',extra);
  if(['no','retake','take another photo','नहीं','नही','दोबारा फोटो','दूसरी फोटो लें','दोबारा फोटो लें','নহয়','নহয়','আকৌ ফটো তোলক','আন এখন ফটো তোলক','కాదు','మళ్లీ ఫోటో','మరో ఫోటో తీయండి'].includes(value))return reject(extra);
  return null;
 }
 $('sendPhoto').onclick=enhance;
 $('capture').addEventListener('click',()=>{if(chosen)enhance();});
 $('photoChoose').onclick=()=>$('photoUpload').click();
 $('photoUpload').onchange=()=>{
  const file=$('photoUpload').files?.[0],version=++uploadVersion,revision=state.revision;$('photoUpload').value='';
  if(!file||busy||state.stage!=='photo')return;
  if(file.size>8*1024*1024||(file.type&&!['image/jpeg','image/png','image/webp'].includes(file.type))){$('error').textContent=words().retake_unclear||'Choose a JPEG, PNG or WebP photo under 8 MB.';return;}
  const reader=new FileReader();reader.onload=()=>{if(version!==uploadVersion||busy||state.stage!=='photo'||state.revision!==revision)return;stopCamera();chosen=reader.result;$('preview').src=chosen;$('preview').hidden=false;enhance();};
  reader.onerror=()=>{$('error').textContent=words().retake_unclear||'Please choose another photo.';};reader.readAsDataURL(file);
 };
 $('photoApprove').onclick=()=>approve();$('photoKeep').onclick=()=>approve('original');$('photoRetake').onclick=()=>reject();
 $('photoHelp').onclick=()=>window.saatiPhotoGuide?.();
 window.saatiPhotos={render,command};
})();

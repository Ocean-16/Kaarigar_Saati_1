'use strict';
const el=id=>document.getElementById(id);
const file=el('file'),drop=el('drop'),before=el('before'),after=el('after');
const button=el('enhanceBtn'),download=el('download'),progress=el('progress');
const remote=document.body.dataset.provider==='gemini';
el('privacy').textContent=remote
 ? 'Auto-Enhance sends a reduced copy to Google Gemini for analysis. Your listing stays unchanged.'
 : document.body.dataset.hosted ? 'Saati processes the photo on the server. It is not saved to your listing.' : 'Processed locally. Your photo stays on this device and is kept separate from your listings.';
let busy=false,sourceURL,outputURL;

function status(message,working=false){
 progress.textContent=message;
 progress.setAttribute('aria-busy',String(working));
}
function lock(value){
 busy=value;
 drop.disabled=file.disabled=value;
 button.disabled=value||!sourceURL;
}
async function selectPhoto(photo){
 if(!photo||busy)return;
 if(!['image/png','image/jpeg','image/webp'].includes(photo.type)||photo.size>8*1024*1024){
  status('Choose a JPEG, PNG or WebP photo up to 8 MB.');
  return;
 }
 lock(true);
 const url=URL.createObjectURL(photo);
 const probe=new Image();
 probe.src=url;
 try{
  await probe.decode();
  if(probe.naturalWidth*probe.naturalHeight>20000000)throw Error('Image too large');
  if(sourceURL)URL.revokeObjectURL(sourceURL);
  if(outputURL)URL.revokeObjectURL(outputURL);
  sourceURL=url;
  outputURL=null;
  before.src=url;
  after.removeAttribute('src');
  download.removeAttribute('href');
  el('pair').hidden=button.hidden=false;
  el('afterPanel').hidden=download.hidden=true;
  el('dropLabel').textContent='Choose a different photo';
  drop.classList.add('compact');
  status('');
 }catch{
  URL.revokeObjectURL(url);
  status('I couldn’t open that photo. Try another image up to 20 megapixels.');
 }finally{lock(false)}
}
drop.onclick=()=>file.click();
file.onchange=()=>{const photo=file.files[0];file.value='';return selectPhoto(photo)};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{
 e.preventDefault();drop.classList.remove('over');
 return selectPhoto(e.dataTransfer.files[0]);
};

function canvas(width,height){
 const c=document.createElement('canvas');
 c.width=width;c.height=height;
 return c;
}
async function processPhoto(){
 const scale=Math.min(1,(document.body.dataset.hosted?1440:1800)/Math.max(before.naturalWidth,before.naturalHeight));
 const w=Math.max(1,Math.round(before.naturalWidth*scale));
 const h=Math.max(1,Math.round(before.naturalHeight*scale));
 const frame=canvas(w,h),ctx=frame.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(before,0,0,w,h);
 const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({image:frame.toDataURL('image/jpeg',.94).split(',')[1],canvas:'filter' in ctx,analyze_photo:remote})});
 const edits=await response.json();
 if(!response.ok)throw Error('Analysis failed');
 if(edits.enhanced)return {url:'data:image/jpeg;base64,'+edits.enhanced,edits};
 const result=canvas(w,h),out=result.getContext('2d');
 out.filter='brightness('+edits.brightness+') contrast('+edits.contrast+')';
 out.drawImage(frame,0,0);
 out.filter='none';
 if(edits.sharpen){
  ctx.filter='blur(1.3px)';
  ctx.drawImage(result,0,0);
  const pixels=out.getImageData(0,0,w,h),soft=ctx.getImageData(0,0,w,h).data;
  for(let i=0;i<soft.length;i+=4){
   for(let j=i;j<i+3;j++){
    const delta=pixels.data[j]-soft[j];
    if(Math.abs(delta)>4)pixels.data[j]+=.65*delta;
   }
  }
  out.putImageData(pixels,0,0);
 }
 if(edits.mask){
  const mask=new Image();
  mask.src='data:image/png;base64,'+edits.mask;
  await mask.decode();
  ctx.filter='none';
  ctx.drawImage(result,0,0);
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(mask,0,0,w,h);
  const radius=Math.max(3,Math.min(w,h)/65);
  const background=canvas(w,h),bg=background.getContext('2d');
  bg.filter='blur('+radius+'px)';
  bg.drawImage(result,0,0);
  out.drawImage(background,0,0);
  out.drawImage(frame,0,0);
 }
 const blob=await new Promise(resolve=>result.toBlob(resolve,'image/jpeg',.95));
 if(!blob)throw Error('Unable to encode photo');
 return {url:URL.createObjectURL(blob),edits};
}
button.onclick=async()=>{
 if(busy||!sourceURL||outputURL)return;
 lock(true);
 status('Enhancing your photo…',true);
 try{
  await before.decode();
  const {url,edits}=await processPhoto();
  after.src=url;
  await after.decode();
  outputURL=url;
  download.href=url;
  el('afterPanel').hidden=download.hidden=false;
  button.hidden=true;
  const label=edits.analysis==='gemini'?'Gemini analysis':edits.analysis==='fallback'?'Gemini unavailable · Edited locally':'Edited locally';
  status(label+' · '+(edits.mask||edits.blurred?'Background softened':'Original background kept'));
  download.focus();
 }catch{
  status('Enhancement didn’t finish. Your original is ready to try again.');
 }finally{lock(false)}
};

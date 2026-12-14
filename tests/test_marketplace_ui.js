const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({events:{},attrs:{},classList:{toggle(k,v){this[k]=v;}},addEventListener(k,fn){this.events[k]=fn;},setAttribute(k,v){this.attrs[k]=v;},focus(){this.focused=true;},select(){this.selected=true;},form:{requestSubmit(){this.submitted=true;}}});
const elements=Object.fromEntries(['marketHero','copyProductId','productId','copyStatus','shopSort','marketLanguage'].map(id=>[id,node()]));elements.productId.value='abc123';elements.copyProductId.dataset={copied:'ID copied'};
const thumbs=['one','two'].map(src=>({...node(),dataset:{image:'/photo/'+src+'.jpg'}}));let copied;
const context={document:{getElementById:id=>elements[id],querySelectorAll:selector=>selector==='[data-image]'?thumbs:[],addEventListener(){}},navigator:{clipboard:{writeText:async text=>copied=text}}};
vm.runInNewContext(fs.readFileSync('static/marketplace.js','utf8'),context);
(async()=>{
 thumbs[1].events.click();assert.equal(elements.marketHero.src,'/photo/two.jpg');assert.equal(thumbs[1].attrs['aria-pressed'],'true');
 thumbs[1].events.keydown({key:'ArrowRight',preventDefault(){}});assert.equal(elements.marketHero.src,'/photo/one.jpg');assert.ok(thumbs[0].focused);
 await elements.copyProductId.events.click();assert.equal(copied,'abc123');assert.equal(elements.copyStatus.textContent,'ID copied');
 elements.marketLanguage.events.change({target:elements.marketLanguage});assert.ok(elements.marketLanguage.form.submitted);
 elements.shopSort.events.change({target:elements.shopSort});assert.ok(elements.shopSort.form.submitted);
 context.navigator.clipboard.writeText=async()=>{throw Error('Permission denied')};await elements.copyProductId.events.click();assert.ok(elements.productId.focused&&elements.productId.selected);
 console.log('PASS: marketplace gallery and keyboard navigation, exact ID copy/fallback and GET language/sort form submission');
})().catch(error=>{console.error(error);process.exitCode=1});

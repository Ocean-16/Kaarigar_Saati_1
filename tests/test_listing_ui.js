const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const hero={},label={},ask={},calls=[],thumbs=['main','presentation','detail'].map(kind=>({dataset:{gallerySrc:'/photo/'+kind+'.jpg',galleryLabel:kind},classList:{toggle(name,value){this.selected=value;}},setAttribute(name,value){this[name]=value;},focus(){this.focused=true;}}));
const context={document:{getElementById:id=>({listingHero:hero,listingPhotoLabel:label,listingAsk:ask})[id],querySelectorAll:()=>thumbs},window:{saatiReady:Promise.resolve()},goHome:mode=>calls.push(mode)};
vm.createContext(context);vm.runInContext(fs.readFileSync('static/listing.js','utf8'),context);
(async()=>{
 thumbs[1].onclick();assert.equal(hero.src,'/photo/presentation.jpg');assert.equal(label.textContent,'presentation');assert.equal(thumbs[1]['aria-pressed'],'true');assert.equal(thumbs[0]['aria-pressed'],'false');
 thumbs[1].onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(hero.src,'/photo/detail.jpg');assert.equal(thumbs[2].focused,true);
 thumbs[2].onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(hero.src,'/photo/main.jpg');
 await ask.onclick();assert.deepEqual(calls,['chat']);
 console.log('PASS: gallery thumbnail and keyboard switching, selected states and return to Saathi without an extra AI request');
})().catch(error=>{console.error(error);process.exitCode=1;});

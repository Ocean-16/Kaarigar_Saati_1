const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const nodes=new Map();
class Element{
 constructor(){this.children=[];this.dataset={};this.attrs={};this.hidden=false;this.textContent='';this.className='';}
 set id(value){this.name=value;nodes.set(value,this);}get id(){return this.name;}
 append(...children){for(const child of children){child.parentElement=this;this.children.push(child);}}
 prepend(child){if(child.parentElement)child.parentElement.children=child.parentElement.children.filter(n=>n!==child);child.parentElement=this;this.children.unshift(child);}
 setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
}
for(const id of ['journeySlot','productJourney','listingPage','journeySteps','journeyHear','journeyHearLabel','journeyEyebrow','journeyTitle','journeyProgress','journeyHint','journeyNumber','journeyCurrent']){const node=new Element();node.id=id;}
const $=id=>nodes.get(id);$('journeySlot').append($('productJourney'));
const window={saatiJourneyGuide:()=>heard++};let heard=0;
const context={window,document:{getElementById:$,createElement:()=>new Element()},fetch:()=>assert.fail('The journey must never make AI, publication or workflow requests')};
vm.runInNewContext(fs.readFileSync('static/journey.js','utf8'),context);const j=window.saatiJourney;
const p={name:'Bamboo basket',material:'Bamboo',story:'',cost:200,quantity:3,category:'Basket'},image='a'.repeat(32)+'.jpg',id='b'.repeat(32);
const state=(stage,product={},extra={})=>({stage,product,revision:12,...extra});
function expect(s,current,completed){const result=j.derive(s);assert.equal(result.current,current);assert.equal(result.completed,completed);return result;}
expect(state('collect:name'),0,0);
expect(state('collect:story',{name:p.name,material:p.material}),0,0);
expect(state('collect:cost',{name:p.name,material:p.material,story:''}),1,1);
expect(state('collect:quantity',{name:p.name,material:p.material,story:'',cost:200}),1,1);
expect(state('collect:category',{name:p.name,material:p.material,story:'',cost:200,quantity:3}),1,1);
expect(state('photo',p),2,2);
expect(state('photo',p,{photo_preview:{id:'prepared',files:{main:image}}}),2,2);
expect(state('price',{...p,photo:image}),3,3);
expect(state('price_confirm',{...p,photo:image,price:300}),3,3);
expect(state('final_confirm',{...p,photo:image,price:300}),4,4);
// Retakes and corrections remove the ticks; a failed/unclear confirmation remains unfinished.
expect(state('photo',p),2,2);expect(state('price_confirm',{...p,photo:image,price:400}),3,3);
expect(state('final_confirm',{...p,price:300}),2,2);
expect(state('photo',{...p,cost:NaN}),1,1);expect(state('photo',{...p,quantity:true}),1,1);
expect(state('photo',{...p,story:undefined}),0,1);
assert.equal(j.derive(state('chat')).active,false);assert.equal(j.derive(state('chat'),'<script>').active,false);
assert.equal(j.derive(state('chat'),id).completed,5);
for(const locale of ['en-IN','hi-IN','as-IN','te-IN']){
 const s=state('photo',p,{photo_preview:{id:'prepared'}}),before=JSON.stringify(s);
 const options={locale,visible:true};j.render(s,options);assert.equal(JSON.stringify(s),before,'read-only rendering');
 assert.equal($('productJourney').hidden,false);assert.equal($('journeySteps').children.length,5);
 assert.equal($('journeyStep2').attrs['aria-current'],'step');assert.equal($('journeyStep0').dataset.status,'done');assert.equal($('journeyStep4').dataset.status,'upcoming');
 assert.equal($('journeyHearLabel').textContent,j.words(locale).hear);assert.equal(j.description()[1][1],'journeyStep2');assert.equal(j.description()[1][0],j.words(locale).photoReview);
 $('journeyHear').onclick();
 j.render(s,{...options,busy:true});assert.equal($('journeyHear').disabled,true);j.render(s,options);assert.equal($('journeyHear').disabled,false);
 const paused={...s,conversation_mode:'questions'};j.render(paused,options);assert.equal($('productJourney').hidden,true);assert.equal(j.description().length,0);j.render(s,options);assert.equal($('productJourney').hidden,false);
 assert.equal(j.change(s,paused,locale),'');
 for(const task of ['questions','records','materials']){
  const outside={...s,active_task:task};j.render(outside,options);assert.equal($('productJourney').hidden,true,task+' does not show the selling journey');assert.equal(j.description().length,0);assert.equal(j.change(s,outside,locale),'');
 }
 j.render({...s,active_task:'product'},options);assert.equal($('productJourney').hidden,false,'returning to selling restores the saved steps');assert.equal($('journeyStep0').dataset.status,'done');

 assert.equal(j.change(state('chat'),state('collect:name'),locale),j.words(locale).intro);
 assert.equal(j.change(s,state('price',{...p,photo:image}),locale),j.words(locale).progress.replace('{done}',3));
 assert.equal(j.change(state('final_confirm',{...p,photo:image,price:300}),state('price_confirm',{...p,photo:image,price:400}),locale),j.words(locale).review);
 assert.equal(j.change(s,s,locale),'','no repeated speech on an ordinary rerender');
 j.render(state('chat'),{...options,publishedId:id});assert.equal($('productJourney').parentElement,$('listingPage'));assert.equal($('journeySlot').hidden,true);
 for(let n=0;n<5;n++){assert.equal($('journeyStep'+n).dataset.status,'done');assert.equal($('journeyStep'+n).attrs['aria-current'],undefined);}
 assert.equal($('journeyTitle').textContent,j.words(locale).published);
 j.render(s,options);assert.equal($('productJourney').parentElement,$('journeySlot'));assert.equal($('journeySlot').hidden,false,'opening the next draft restores the journey to the selling screen');
 j.render(s,{...options,visible:false});assert.equal($('productJourney').hidden,true);assert.equal(j.description().length,0,'hidden progress cannot be narrated');
 j.render(state('chat'),options);assert.equal($('productJourney').hidden,true,'cancelled/empty draft has no progress');
}
assert.equal(heard,4);
assert.match(fs.readFileSync('static/journey.css','utf8'),/prefers-reduced-motion/);
console.log('PASS: real stage/fact progress, four languages, preview vs accepted photo, two explicit approvals, corrections/retakes, paused/resumed drafts, verified publication, hidden screens and no workflow/API mutations');

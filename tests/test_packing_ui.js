const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

class Element {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent='';}
 append(...children){this.children.push(...children);}
 setAttribute(name,value){this[name]=value;}
}
const descendants=node=>[node,...node.children.flatMap(descendants)];
const messages=new Element('div');
const window={saatiDisplayName:'Artisan Name'};
let locale='en-IN';
const context=vm.createContext({
 window,selected:()=>locale,document:{
  createElement:tag=>new Element(tag),
  getElementById:id=>id==='messages'?messages:null
 }
});
vm.runInContext(fs.readFileSync('static/packing.js','utf8'),context);
const cases=[
 ['pottery','fragile','Pottery','Vase',[0,7,2],['clay','indigo']],
 ['basket','basket','Basketry','Cane basket',[9,10,6],['bamboo','leaf']],
 ['textile','textile','Textiles','Stole',[3,4,5],['weave','stitch']],
 ['wood','wood','Woodwork','Wooden box',[12,13,14],['carved','forest']],
 ['jewellery','jewellery','Other','Earrings',[15,7],['jewel','marigold']],
 ['paper','paper','Other','Painting',[16,7],['folk','signature']]
];
for(const language of ['en-IN','hi-IN','as-IN','te-IN']){
 locale=language;
 for(const [craft,handling,category,name,options,themes] of cases){
  const host=new Element('div');
  const segments=window.saatiPacking.orderAdvice({
   product:{name,category},packaging_type:handling,packaging_craft:craft,quantity:1
  },host,locale);
  const nodes=descendants(host);
  assert.deepEqual(nodes.filter(n=>n.id?.startsWith('orderPackingIdea-')).map(n=>Number(n.id.split('-').at(-1))),options);
  assert.deepEqual(nodes.filter(n=>n.id?.startsWith('orderPackingDesign-')).map(n=>n.id.split('-').at(-1)),themes);
  assert.ok(!nodes.some(n=>n.textContent==='Artisan Name'||n.textContent===name),'Designs contain generic wording without account or product names');
  for(const [text,id] of segments){
   assert.ok(text.length>5);
   assert.ok(nodes.some(n=>n.id===id),'Every spoken segment has a matching visual highlight');
  }
 }
}
locale='en-IN';
window.saatiPacking.render({active_task:'packaging',packaging_request:{awaiting:'product'},product:{}});
const displayed=descendants(messages).filter(n=>n.className==='packing-card packing-choice');
assert.equal(displayed.length,6);
messages.children=[];
window.saatiPacking.render({active_task:'packaging',packaging_result:{craft:'pottery',category:'fragile',product:'Clay pot',size:'small',budget:20}});
assert.deepEqual(descendants(messages).filter(n=>n.id?.startsWith('packingIdea-')).map(n=>n.id),['packingIdea-0','packingIdea-1']);
console.log('PASS: six craft types have distinct packaging and matching narrated card and tag designs in all four languages.');

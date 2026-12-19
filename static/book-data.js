'use strict';
window.bookData=(()=>{
 const shift=(day,n)=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10);
 function pottery(today){
  const entries=[];
  const rows=[
   [['Blue glazed mugs',1800,3],['Terracotta planters',1450,2],['Clay & slip',520],['Packing boxes',180],['Courier',240]],
   [['Serving bowls',2240,4],['Kiln firing',800],['Delivery',160]],
   [['Diya sets',1200,4],['Glazes',1550],['Transport',180]],
   [['Tea cups',1680,3],['Hand-painted vases',1850,2],['Packing straw',130],['Clay',410]],
   [['Small planters',1980,6],['Delivery',320],['Paint',260]],
   [['Water jugs',3100,5],['Mug sets',1250,2],['Kiln firing',950]],
   [['Clay lamps',900,3],['Courier',170],['Market stall',350]]
  ];
  rows.forEach((items,i)=>items.forEach(([note,amount,orders=0])=>{
   entries.push({day:shift(today,-i),kind:orders?'sale':'expense',note,orders,paise:amount*100});
  }));
  return {today,entries,targets:[{day:shift(today,-6),paise:250000}]};
 }
 function totals(book,day){
  const entries=book.entries.filter(row=>row.day===day);
  let sale=0,expense=0,orders=0;
  for(const row of entries){
   if(row.kind==='sale'){sale+=row.paise;orders+=row.orders}
   else expense+=row.paise;
  }
  // Targets are sorted newest first and apply until the next change.
  const target=book.targets.find(row=>row.day<=day)?.paise||0;
  return {entries,sale,expense,orders,profit:sale-expense,target};
 }
 // The Assamese speech model accepts words, but most numeric digits are outside its vocabulary.
 const asSmall=['শূন্য','এক','দুই','তিনি','চাৰি','পাঁচ','ছয়','সাত','আঠ','ন','দহ','এঘাৰ','বাৰ','তেৰ','চৈধ্য','পোন্ধৰ','ষোল্ল','সোতৰ','ওঠৰ','ঊনৈশ'];
 const asTens=['','','বিশ','ত্ৰিশ','চল্লিশ','পঞ্চাশ','ষাঠি','সত্তৰ','আশী','নব্বৈ'];
 function assameseNumber(n){
  if(n<20)return asSmall[n];
  if(n<100)return asTens[Math.floor(n/10)]+(n%10?' আৰু '+asSmall[n%10]:'');
  for(const [scale,word] of [[10000000,'কোটি'],[100000,'লাখ'],[1000,'হাজাৰ'],[100,'শ']]){
   if(n>=scale)return assameseNumber(Math.floor(n/scale))+' '+word+(n%scale?' '+assameseNumber(n%scale):'');
  }
 }
 function summarySegments(book,day,locale,isMine){
  const {orders,sale,expense,profit,target}=totals(book,day);
  const lang=locale.slice(0,2);
  const number=n=>lang==='as'?assameseNumber(n):String(n);
  const money=n=>{
   const rupees=Math.floor(n/100),paise=n%100;
   const units={en:['rupees','and','paise'],hi:['रुपये','और','पैसे'],as:['টকা','আৰু','পইচা'],te:['రూపాయలు','మరియు','పైసలు']}[lang];
   return number(rupees)+' '+units[0]+(paise?' '+units[1]+' '+number(paise)+' '+units[2]:'');
  };
  if(!['en','hi','as','te'].includes(lang))return [];
  const count=number(orders),sales=money(sale),expenses=money(expense),balance=money(Math.abs(profit));
  const goal=money(target),gap=money(Math.max(0,target-profit));
  const mine={en:'your book',hi:'आपके बहीखाते',as:'আপোনাৰ বহী',te:'మీ లెక్కల పుస్తకం'}[lang];
  const pottery={en:'Meera’s pottery studio',hi:'मीरा की मिट्टी के बर्तन बनाने की दुकान',as:'মীৰাৰ মাটিৰ পাত্ৰৰ কৰ্মশালা',te:'మీరా మట్టి పాత్రల దుకాణం'}[lang];
  const name=isMine?mine:pottery;
  const when={
   en:day===book.today?'today':'the selected day',hi:day===book.today?'आज':'चुने हुए दिन',
   as:day===book.today?'আজিৰ':'বাছি লোৱা দিনৰ',te:day===book.today?'ఈరోజు':'ఎంచుకున్న రోజు'
  }[lang];
  const lines={
   en:[`Let’s look at ${name} for ${when}. There were ${count} ${orders===1?'order':'orders'}.`,`Total sales were ${sales}, and recorded expenses were ${expenses}.`,profit<0?`That means a loss of ${balance}.`:profit===0?'Sales and expenses are equal. There is no profit or loss.':`That gives a profit of ${balance}.`,!target?'A daily profit target has not been set yet. You can set one here.':profit>=target?`Well done! The profit target of ${goal} has been met.`:`The profit target is ${goal}. To reach it, we need ${gap} more in profit.`],
   hi:[`चलिए ${name} का ${when} का हिसाब देखते हैं। कुल ${count} ऑर्डर मिले।`,`कुल बिक्री ${sales} हुई और दर्ज खर्च ${expenses} रहा।`,profit<0?`इस हिसाब से ${balance} का नुकसान हुआ।`:profit===0?'बिक्री और खर्च बराबर हैं। न मुनाफ़ा हुआ, न नुकसान।':`इस हिसाब से ${balance} का मुनाफ़ा हुआ।`,!target?'अभी रोज़ का मुनाफ़ा लक्ष्य तय नहीं है। यहाँ लक्ष्य तय कर सकते हैं।':profit>=target?`बहुत बढ़िया! ${goal} का मुनाफ़ा लक्ष्य पूरा हो गया है।`:`मुनाफ़े का लक्ष्य ${goal} है। उसे पूरा करने के लिए ${gap} का और मुनाफ़ा चाहिए।`],
   as:[`আহক, ${name}ৰ ${when} হিচাপ চাওঁ। মুঠ ${count}টা অৰ্ডাৰ আহিল।`,`মুঠ বিক্ৰী ${sales} আৰু লিখা খৰচ ${expenses}।`,profit<0?`সেই হিচাপত ${balance} লোকচান হৈছে।`:profit===0?'বিক্ৰী আৰু খৰচ সমান। লাভ বা লোকচান হোৱা নাই।':`সেই হিচাপত ${balance} লাভ হৈছে।`,!target?'দৈনিক লাভৰ লক্ষ্য এতিয়াও ঠিক কৰা হোৱা নাই। ইয়াতে লক্ষ্য ঠিক কৰিব পাৰে।':profit>=target?`বৰ ভাল! ${goal} লাভৰ লক্ষ্য পূৰণ হৈছে।`:`লাভৰ লক্ষ্য ${goal}। লক্ষ্য পূৰণ কৰিবলৈ আৰু ${gap} লাভৰ প্ৰয়োজন।`],
   te:[`రండి, ${name}లో ${when} లెక్క చూద్దాం. మొత్తం ${count} ఆర్డర్లు వచ్చాయి.`,`మొత్తం అమ్మకాలు ${sales}, నమోదు చేసిన ఖర్చులు ${expenses}.`,profit<0?`అంటే ${balance} నష్టం వచ్చింది.`:profit===0?'అమ్మకాలు, ఖర్చులు సమానంగా ఉన్నాయి. లాభం లేదా నష్టం లేదు.':`అంటే ${balance} లాభం వచ్చింది.`,!target?'రోజువారీ లాభ లక్ష్యాన్ని ఇంకా నిర్ణయించలేదు. ఇక్కడ నిర్ణయించవచ్చు.':profit>=target?`చాలా బాగుంది! ${goal} లాభ లక్ష్యాన్ని చేరుకున్నారు.`:`లాభ లక్ష్యం ${goal}. అది చేరడానికి ఇంకా ${gap} లాభం కావాలి.`]
  }[lang];
  return lines.map((line,i)=>[line,['bookOrderCount','bookTotals','bookProfit',target?'bookGap':'bookTarget'][i]]);
 }
 const numberWords={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000,lakh:100000,
 'एक':1,'दो':2,'तीन':3,'चार':4,'पाँच':5,'पांच':5,'छह':6,'सात':7,'आठ':8,'नौ':9,'दस':10,'बीस':20,'पचास':50,'सौ':100,'हज़ार':1000,'हजार':1000,'लाख':100000};
 function normalize(text){
  const tokens=text.toLowerCase().replace(/[०-९০-৯౦-౯]/g,c=>String(c.charCodeAt(0)-(c>='౦'?3174:c>='০'?2534:2406)))
   .replace(/(\d),(?=\d{2,3}\b)/g,'$1').replace(/([a-z])-([a-z])/g,'$1 $2').split(/\s+/);
  const out=[];
  let group=null,total=0;
  function flush(){if(group!==null)out.push(String(group+total));group=null;total=0}
  for(let i=0;i<tokens.length;i++){
   const token=tokens[i].replace(/[.,!।?]+$/,'');
   if(token==='and'&&group!==null&&Object.hasOwn(numberWords,tokens[i+1]))continue;
   if(!Object.hasOwn(numberWords,token)){flush();out.push(token);continue}
   const value=numberWords[token];
   if(value>=1000){total+=(group||1)*value;group=0}
   else if(value===100)group=(group||1)*100;
   else group=(group||0)+value;
  }
  flush();return out.join(' ');
 }
 function parse(text){
  // Speech recognition sometimes repeats the count before the verb.
  // Collapse a repeated count only when the explicit order count agrees.
  const t=normalize(text).replace(/^(\d+)\s+(?:i )?(?:received?|got|sold)\s+\1\s+orders?\b/,'$1 orders');
  const kinds=[
   ['target',/\b(target|goal)\b|लक्ष्य|टारगेट|লক্ষ্য|లక్ష్యం/],
   ['expense',/\b(spent|paid|cost|expenses?|bought|purchased|kharch|kharche)\b|खर्च|खरीद|दिए|दिये|খৰচ|কিনিলোঁ|ఖర్చ|కొన్న/],
   ['sale',/\b(sold|sales?|received|earned|orders?|becha|bikri)\b|बेच|बिक्री|ऑर्डर|विक्रय|বিক্ৰী|অৰ্ডাৰ|అమ్మ|ఆర్డర్/]
  ].filter(([,re])=>re.test(t));
  if(kinds.length!==1||/[-−]\s*\d|\b(yesterday|tomorrow|minus|refund|cancel|not|didn't|never)\b|नहीं|कल\s/.test(t))return null;
  const kind=kinds[0][0];
  const nums=t.match(/\d+(?:\.\d+)?/g)||[];
  if(!nums.length||nums.length>(kind==='sale'?2:1))return null;
  // Counts alone are not revenue. Never infer an amount for "sold 4 pots".
  if(kind==='sale'&&nums.length===1&&/\d+\s+(orders?|items?|pieces?|mugs?|pots?|baskets?|sets?|ऑर्डर|नग)\b/i.test(t))return null;
  if(nums.length===2&&/\d+(?:\.\d+)?\s*(?:rupees?|rs|रुपये|रुपए).*\d/.test(t))return null;
  const each=/\beach\b|per (?:piece|item|order)|प्रति|एक का/.test(t);
  if(each&&nums.length!==2)return null;
  if(nums.length===2&&/\d+\s*orders?$/.test(t))return null;
  const count=nums.length===2?Number(nums[0]):1;
  const amount=nums.at(-1);
  if(!Number.isInteger(count)||count<1||count>9999||!/^\d+(\.\d{1,2})?$/.test(amount)||Number(amount)<=0)return null;
  const paise=Math.round(Number(amount)*100)*(each?count:1);
  if(paise>999999999)return null;
  const orders=kind==='sale'?(/\borders?\b|ऑर्डर|অৰ্ডাৰ|ఆర్డర్/.test(t)?count:1):0;
  return {kind,orders,paise,note:text.trim().slice(0,120)};
 }
 return {parse,totals,shift,pottery,summarySegments,assameseNumber};
})();

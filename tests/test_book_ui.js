const assert=require('node:assert/strict');
global.window={};
require('../static/book-data.js');
const {parse,totals,shift,pottery}=window.bookData;
const today='2026-01-01',book=pottery(today);
assert.equal(shift(today,-1),'2025-12-31');
const result=totals(book,today);
assert.equal(result.sale,325000);
assert.equal(result.expense,94000);
assert.equal(result.orders,5);
assert.equal(result.profit,231000);
assert.equal(result.target,250000);
assert.equal(totals(book,shift(today,-2)).profit,-53000);
assert.equal(totals({entries:[],targets:[]},today).profit,0);
assert.equal(parse('I spent three hundred and fifty rupees on clay.').paise,35000);
assert.equal(parse('Spent ₹1,250.50 on clay').paise,125050);
assert.equal(parse('3. receive 3 orders for 1800 Rs total').orders,3);
assert.equal(parse('4. receive 3 orders for 1800 Rs total'),null);
assert.equal(parse('3 orders for 1,800 rupees total').orders,3);
assert.equal(parse('I received 3 orders for 1800 Rs total.').paise,180000);
assert.equal(parse('Sold 3 pots for 200 each').paise,60000);
assert.equal(parse('Sold 3 pots for 200 each').orders,1);
assert.equal(parse('मिट्टी पर ३५० रुपये खर्च किए').paise,35000);
assert.equal(parse('तीन ऑर्डर कुल दो हजार रुपए').orders,3);
assert.equal(parse('మట్టి కోసం ౩౫౦ రూపాయలు ఖర్చు').paise,35000);
assert.equal(parse('মাটিত ৩৫০ টকা খৰচ').paise,35000);
assert.equal(parse('set my daily profit target to two thousand').paise,200000);
for(const phrase of ['sold 4 pots','3 orders','sold 2 orders for 300 and spent 50','spent 0','spent -100','spent 100.456','sold 700 rupees for 2 orders','sold some pots','sale 120 each']){
 assert.equal(parse(phrase),null,phrase);
}
console.log('Daybook arithmetic and voice parsing passed');

const summary=window.bookData.summarySegments;
const english=summary(book,today,'en-IN',false).map(([line])=>line).join(' ');
assert.match(english,/5 orders/);
assert.match(english,/940 rupees/);
assert.match(english,/2310 rupees/);
assert.match(english,/190 rupees more/);
const loss=summary(book,shift(today,-2),'en-IN',false).map(([line])=>line).join(' ');
assert.match(loss,/loss of 530 rupees/);
assert.match(loss,/3030 rupees more/);
const empty=summary({today,entries:[],targets:[]},today,'en-IN',true).map(([line])=>line).join(' ');
assert.match(empty,/no profit or loss/);
assert.match(empty,/target has not been set/);
const met=summary({...book,targets:[{day:today,paise:200000}]},today,'en-IN',true).map(([line])=>line).join(' ');
assert.match(met,/target of 2000 rupees has been met/);
for(const language of ['en-IN','hi-IN','as-IN','te-IN']){
 const lines=summary(book,today,language,true);
 assert.equal(lines.length,4);
 assert.deepEqual(lines.map(([,id])=>id),['bookOrderCount','bookTotals','bookProfit','bookGap']);
 assert(lines.every(([line])=>line.length<500));
}

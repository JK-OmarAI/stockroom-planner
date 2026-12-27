const test=require('node:test'),a=require('node:assert/strict'),P=require('../engine');
const header='sku,warehouse,on_hand,inbound,arrival_day,lead_days,pack,unit_cost,w1,w2,w3,w4';
test('plans cover all post-lead days and use the fewest whole cartons in 240 scenarios',()=>{
 for(let k=1;k<=240;k++){
  const initial=k%34,arrival=1+k%19,lot=k%65+1,pack=k%13+1,lead=k%6+1;
  const [r]=P.run(header+'\nA,W,'+[initial,lot,arrival,lead,pack,2,21,21,21,21].join(','),{cover:9,safety:1});
  const balance=(day,buy)=>initial+(day>=arrival?lot:0)+(day>lead?buy:0)-3*day;
  const days=Array.from({length:r.horizon},(_,i)=>i+1);
  a.equal(r.risk,days.some(d=>d<=lead&&balance(d,0)<0));
  a.ok(days.every(d=>d<=lead||balance(d,r.needed)>=0));
  if(r.needed)a.ok(days.some(d=>d>lead&&balance(d,r.needed-pack)<0));
 }
});

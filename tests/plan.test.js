const test=require('node:test'), a=require('node:assert/strict');
const P=require('../engine.js');
const header='sku,warehouse,on_hand,inbound,arrival_day,lead_days,pack,unit_cost,w1,w2,w3,w4';
const row='A,West,15,10,2,3,6,1.25,70,70,70,70';
const build=(r=row,o={})=>P.run(header+'\n'+r,{cover:7,safety:2,lift:0,budget:10000,...o});
test('cover includes lead, safety and on-time inbound, rounds cartons up',()=>{
 const x=build()[0];a.equal(x.rate,10);a.equal(x.needed,96);a.equal(x.cost,12000);
 a.equal(x.funded,78);a.equal(x.risk,true);a.equal(x.shortDay,3);
});
test('arrival before demand is usable and late supply does not hide a gap',()=>{
 a.equal(build(row.replace('15,10,2','20,100,2'))[0].risk,false);
 const late=build(row.replace('15,10,2','20,100,4'))[0];a.equal(late.risk,true);a.equal(late.needed,0); // 20 + 100 covers all 120 units, but day 3 still needs expediting.
 a.equal(build(row.replace('15,10,2','20,100,8'))[0].needed,54);
 a.equal(build(row.replace('15,10,2','20,100,13'))[0].needed,102);
});
test('demand weighting, shock, zero sales and budget zero',()=>{
 const x=build(row.replace('70,70,70,70','0,0,0,70'),{lift:25,budget:0})[0];
 a.equal(x.rate,5);a.equal(x.funded,0);
 a.equal(build(row.replaceAll('70','0'))[0].needed,0);
});
test('independent locations, deterministic priority, budget cap',()=>{
 const r=row.replace('West','East').replace('15,','1,');
 const items=build(row+'\n'+r);
 a.deepEqual(items,build(r+'\n'+row));a.equal(items[0].warehouse,'East');
 a.ok(items.reduce((t,x)=>t+x.cost,0)>10000);a.equal(items[1].funded,0);
});
test('invalid stock, duplicate keys and unsafe options fail as one batch',()=>{
 for(const t of [row+'\n'+row,row.replace(',6,',',0,'),row.replace(',2,',',0,'),row.replace('15','-1'),row.replace('A,','=1,')])a.throws(()=>build(t));
 for(const o of [{lift:-101},{budget:-1},{cover:0},{cover:'30'},{safety:0.1}])a.throws(()=>build(row,o));
});
test('100 budget scenarios never exceed cash or break a pack',()=>{
 for(let b=0;b<15000;b+=150){let [r]=build(row,{budget:b});a.ok(r.funded<=r.needed && r.funded%r.pack===0 && r.spend<=b)}
});

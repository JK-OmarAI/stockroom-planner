const test=require('node:test'), a=require('node:assert/strict');
const C=require('../csv.js');
const parse=s=>C.parse(s,['id','name']);
test('BOM, CRLF, header order, quoted newlines and quotes',()=>{
 a.deepEqual(parse('\ufeffname,id\r\n"a,\r\n""b""",01\r\n'),[{name:'a,\n"b"',id:'01'}]);
});
test('reject duplicate, missing, extra headers and ragged rows',()=>{
 for(const x of ['id,id\n1,x','id\n1','id,name,x\n1,b,c','id,name\n1','id,name\n1,2,3','id,name']) a.throws(()=>parse(x));
});
test('broken quoting and oversized input',()=>{
 for(const t of ['"oops','x"x','"x"x','x'.repeat(2000001)])a.throws(()=>parse('id,name\n1,'+t));
});
test('CSV exports quote fields and neutralize spreadsheet formulas',()=>{
 const result=C.encode([{id:'01',name:' =2+2'},{id:'02',name:'a,"b"'}]);
 a.equal(parse(result)[0].name,"' =2+2");a.equal(parse(result)[1].name,'a,"b"');
});
test('cents are exact and limited to two decimals',()=>{
 a.equal(C.money('0.29'),29);
 for(const v of ['-.5','1.001','1e3','NaN','3.2x','','1,200','-3'])a.throws(()=>C.money(v));
});

'use strict';
const fs=require('node:fs'), engine=require('./engine.js');
try {
  const files=process.argv.slice(2);
  const stock=engine.kind==='stock';
  if(files.length!==(stock?1:2))throw Error(stock?'Usage: node cli.js inventory.csv':'Usage: node cli.js activity.csv bank.csv');
  const sources=files.map(file=>{
    if(fs.statSync(file).size>2000000)throw Error('Import limit is 2 MB per file.');
    return new TextDecoder('utf8',{fatal:true}).decode(fs.readFileSync(file));
  });
  process.stdout.write(engine.report(engine.run(...sources)));
}catch(error){console.error(error.message);process.exitCode=1}

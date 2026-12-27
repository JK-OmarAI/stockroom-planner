'use strict';
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
async function run(root,stock,browser){
 const context=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:1440,height:1080}});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(4000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request')});
 page.on('dialog',d=>d.accept());
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.evaluate(()=>document.fonts.ready);
 if(errors.length)throw Error(errors.join('; ').slice(0,650));
 const id=name=>page.locator('#'+name);
 const initial=await id('rows').innerText();
 assert(initial.includes(stock?'Expedite':'Variance'),initial);
 console.log(stock?'Stock':'Payout',await id('stats').innerText());
 fs.mkdirSync(path.join(root,'docs'),{recursive:true});
 await page.screenshot({path:path.join(root,'docs/desktop.png'),fullPage:true});
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'reset');
 await id('search').fill('undefined_not_found');assert.match(await id('count').innerText(),/No results/);
 await id('search').fill('');
 await id('filter').selectOption({label:stock?'Budget gap':'Matched'});
 assert.equal(await page.locator('#rows tr').count(),3);
 await id('filter').selectOption('');
 const field=id(stock?'budget':'window');
 await field.fill(stock?'0':'7');assert(await id('export').isDisabled());
 await page.locator('#settings button').first().click();
 assert(!(await id('export').isDisabled()));
 assert((await id('stats').innerText()).includes(stock?'$0.00':'4\n'));
 await id('reset').click();
 if(!stock){
   await id('search').fill('PO-8103');
   await id('reviewer').fill('Reviewer A');await id('note').fill('<b>checked</b>');
   await page.locator('#review .primary').click();
   assert((await id('detail').innerText()).includes('<b>checked</b>'));
   const wait=page.waitForEvent('download');await id('audit').click();
   const log=JSON.parse(fs.readFileSync(await (await wait).path()));
   assert.equal(log.actions[0].decision,'Approved');assert.equal(log.rows.length,10);
   await id('reset').click();
 }
 const download=page.waitForEvent('download');await id('export').click();
 const report=fs.readFileSync(await (await download).path(),'utf8');
 assert(report.includes(stock?'Weekender 02':'-12.50'));
 const files=stock?['inventory']:['activity','bank'];
 const upload=async(bad)=>{
   for(let i=0;i<files.length;i++){
     const file=path.join(root,'examples',files[i]+'.csv');
     await id('file'+i).setInputFiles(bad&&i===0?{name:'bad.csv',mimeType:'text/csv',buffer:Buffer.from('id,name\n1,"broken')}:file);
   }
   await page.locator('#uploader .primary').click();
 };
 await id('import').click();await upload(true);await page.waitForFunction(()=>document.querySelector('#error').textContent.includes('retained'));
 assert.equal(await id('rows').innerText(),initial);
 await upload(false);await id('dialog').waitFor({state:'hidden'});
 assert.equal(await id('source').innerText(),'Local CSV');
 await id('reset').click();
 for(const width of [768,390,320]){
   await page.setViewportSize({width,height:844});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
   if(width===390){
     assert(await page.locator('.scroll').evaluate(el=>el.scrollWidth<=el.clientWidth),'Mobile table overflow');
     await page.screenshot({path:path.join(root,'docs/mobile.png'),fullPage:true});
     await page.locator('#rows button').first().click();assert.equal(await page.evaluate(()=>document.activeElement.id),'detail');
   }
 }
 await page.setViewportSize({width:1440,height:1000});
 await page.goto(pathToFileURL(path.join(root,'dist','index.html')).href);
 assert.equal(await id('rows').innerText(),initial);
 await id('import').click();
 const sample=page.waitForEvent('download');
 await page.locator('#inputs a').first().click();
 assert.equal(fs.readFileSync(await (await sample).path(),'utf8').trim(),fs.readFileSync('examples/'+files[0]+'.csv','utf8').replaceAll('\r\n','\n').trim());
 await upload(false);await id('dialog').waitFor({state:'hidden'});
 assert.equal(await id('source').innerText(),'Local CSV');
 assert.deepEqual(errors,[]);
 await context.close();
}
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_SHELL});
 try{await run(process.cwd(),require(path.resolve('engine.js')).kind==='stock',b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
// Build an offline single file. Only trusted, checked-in sources are bundled.
const fs=require('node:fs'),crypto=require('node:crypto');
const read=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'";
const css=read('app.css').replace(/url\((fonts\/[\w]+\.woff2)\)/g,(_,file)=>
  'url(data:font/woff2;base64,'+fs.readFileSync(file).toString('base64')+')');
const scripts=[];
let page=read('index.html').replace(/<script defer src="([\w]+\.js)"><\/script>/g,(_,f)=>{
  const code=read(f);
  if(/<\/script/i.test(code))throw Error('Unexpected script end in '+f);
  scripts.push(code);return '';
}).replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+css+'</style>');
const doc=read('README.md').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const licenses=['spacegrotesk','jetbrainsmono'].map(k=>read('fonts/'+k+'-OFL.txt')).join('\n');
page=page.replace("font-src 'self'","font-src data:")
  .replace("script-src 'self'",()=> 'script-src '+scripts.map(hash).join(' '))
  .replace("style-src 'self'",()=> 'style-src '+hash(css))
  .replace('<a href="README.md">Field guide ↗</a>','<a href="#guide">Field guide ↓</a>')
  .replace('</main>',()=>'<section id="guide"><details><summary>Field guide and font licenses</summary><p>'+doc.replaceAll('\n','<br>')+'<br>'+licenses.replaceAll('<','&lt;').replaceAll('\n','<br>')+'</p></details></section></main>')
  .replace('</body>',()=>scripts.map(s=>'<script>'+s+'</script>').join('\n')+'\n</body>');
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',page);

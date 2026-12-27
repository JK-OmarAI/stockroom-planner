'use strict';
const $=id=>document.getElementById(id);
const stock=Engine.kind==='stock';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const cash=(c,cur='USD')=>new Intl.NumberFormat('en-US',{style:'currency',currency:cur}).format(c/100);
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0);
const tag=s=>'<span class="tag '+(['Matched','Covered','Approved'].includes(s)?'ok':['Suggested','Reorder','Timing'].includes(s)?'wait':'warn')+'">'+esc(s)+'</span>';
const dl=items=>'<dl>'+items.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>';
const icons=['M3 20h18M5 16v-4m7 4V4m7 12V8','M3 5h18v14H3zM3 10h18m-6 5h3','M12 3L2 21h20L12 3zm0 7v4m0 3v.2','M3 12l5 5L21 4'];
const stat=(i,label,v,hint)=>'<div class="stat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg><p>'+esc(label)+'</p><b>'+esc(v)+'</b><small>'+esc(hint)+'</small></div>';
const files=stock?['inventory']:['activity','bank'];
const fields=stock?[['cover','Cover · days',21,1,180],['safety','Safety · days',5,0,60],['lift','Demand shift · %',0,-100,200],['budget','Budget · USD',10000,0,99999999.99]]:[['window','Bank delay · days',3,0,30]];
const name=stock?'Stockroom Planner':'Payout Ledger';
document.title=name+' · JK';
$('brand').textContent=name.toUpperCase();
$('chapter').textContent=stock?'12   /   Inventory planning':'13   /   Settlement review';
$('title').textContent=stock?'Replenishment plan':'Payout reconciliation';
$('collection').textContent=stock?'Order queue':'Settlement queue';
$('settings').innerHTML=fields.map(([k,t,v,min,max])=>'<label>'+t+'<input type="number" id="'+k+'" required min="'+min+'" max="'+max+'" value="'+v+'" step="'+(k==='budget'?'.01':'1')+'"></label>').join('')+
  '<button type="submit">'+(stock?'Recalculate':'Run matching')+'</button>'+(stock?'':'<button id="audit" type="button">Audit log ↓</button>');
$('columns').innerHTML='<tr>'+(stock?['SKU / Site','Status','On hand','Need','Planned','Spend']:['Reference','Result','Expected','Received','Delta']).map(x=>'<th>'+x+'</th>').join('')+'</tr>';
let inputs=demo,rows=[],visible=[],page=0,selected='',options={},actions=[],latest=new Map(),dirty=false;
function logMessage(msg,error=false){
  $('message').className=error?'error':'';
  $('message').textContent=msg;
}
function changed(){return fields.some(([k])=>(k==='budget'?Math.round(Number($(k).value)*100):Number($(k).value))!==options[k]||!$(k).validity.valid)}
function state(){
  const outOfDate=changed();
  $('export').disabled=outOfDate;
  if(!stock)$('audit').disabled=outOfDate;
  if(!stock&&$('review'))for(const b of $('review').querySelectorAll('button'))b.disabled=outOfDate;
  if(outOfDate)logMessage('Settings changed. Apply them before exporting.',true);
  else logMessage(stock?'Budget goes to the earliest reorder dates first. Choose a row to inspect its forecast.':'Only exact references in the date window match automatically. Select a row for the calculation.');
}
function apply(data){
  const opts={};
  for(const [k] of fields){
    Csv.check($(k).checkValidity(),'Correct the scenario settings.');
    opts[k]=k==='budget'?Csv.money($(k).value):Number($(k).value);
  }
  const next=stock?Engine.run(data[0],opts):Engine.run(...data,opts.window);
  if(dirty&&!confirm('This replaces the current review. Export the audit log first if you need to keep it. Continue?'))return false;
  inputs=data;options=opts;rows=next;latest=new Map();actions=[];dirty=false;
  $('source').textContent=inputs===demo?'Synthetic sample':'Local CSV';
  $('search').value='';
  $('filter').innerHTML='<option value="">All statuses</option>'+Array.from(new Set(rows.map(r=>r.status))).map(s=>'<option>'+s+'</option>').join('');
  state();summary();filter();
  return true;
}
function summary(){
  if(stock){
    const spend=sum(rows,'spend');
    $('stats').innerHTML=stat(0,'Planned units',sum(rows,'funded'),sum(rows,'needed')+' requested')+
      stat(1,'Order spend',cash(spend),cash(options.budget-spend)+' left')+
      stat(2,'Early shortages',rows.filter(r=>r.risk).length,'Before standard delivery')+
      stat(3,'Fully funded',rows.filter(r=>r.funded===r.needed&&r.needed).length,'Of '+rows.filter(r=>r.needed).length+' purchase lines');
  }else{
    const batches=rows.filter(r=>r.lines.length);
    const matched=batches.filter(r=>r.status==='Matched').length;
    const approved=Array.from(latest.values()).filter(r=>r.decision==='Approved').length;
    $('stats').innerHTML=stat(0,'Reference matches',matched,batches.length+' payout groups')+
      stat(1,'Bank entries',sum(rows.map(r=>({n:r.banks.length})),'n'),(rows.length-batches.length)+' unassigned')+
      stat(2,'Open items',rows.length-matched-approved,'Includes unassigned entries')+
      stat(3,'Reviewed',latest.size,approved+' proposals approved');
  }
}
function filter(){
  const query=$('search').value.toLowerCase().trim(),s=$('filter').value;
  visible=rows.filter(r=>(!s||r.status===s)&&[r.key,r.reference,...(r.banks||[]),...(r.lines||[])].join(' ').toLowerCase().includes(query));
  page=0;drawPage();
}
function drawPage(){
  const start=page*10,subset=visible.slice(start,start+10);
  $('rows').innerHTML=subset.map((r,i)=>{
    const cells=stock?[r.stock,r.needed,r.funded,cash(r.spend)]:[r.net,r.received,r.delta].map(v=>cash(v,r.currency));
    const decision=latest.get(r.key);
    return '<tr data-pos="'+i+'"><td><button>'+esc(stock?r.sku:r.id)+'<small>'+esc(stock?r.warehouse:r.date+' · '+r.currency)+'</small></button></td><td>'+tag(r.status)+(decision?'<small>'+esc(decision.decision)+'</small>':'')+'</td>'+cells.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
  }).join('');
  const headings=Array.from($('columns').querySelectorAll('th'),h=>h.textContent);
  for(const tr of $('rows').children)Array.from(tr.cells).forEach((cell,i)=>cell.dataset.label=headings[i]);
  $('count').textContent=visible.length?(start+1)+'–'+(start+subset.length)+' of '+visible.length:'No results. Try a different filter.';
  $('prev').disabled=!page;$('next').disabled=start+10>=visible.length;
  select(0);
}
function select(i,user=false){
  selected=visible[page*10+i];
  for(const tr of $('rows').children){
    const active=Number(tr.dataset.pos)===i;
    tr.classList.toggle('selected',active);tr.querySelector('button').setAttribute('aria-pressed',String(active));
  }
  const el=$('detail');
  if(!selected){el.textContent='No item selected.';return}
  el.innerHTML=details(selected);
  if(user&&matchMedia('(max-width:1080px)').matches)el.focus();
}
$('rows').onclick=e=>{const tr=e.target.closest('tr');if(tr)select(Number(tr.dataset.pos),true)};
$('search').oninput=filter;$('filter').onchange=filter;
$('prev').onclick=()=>{page--;drawPage()};$('next').onclick=()=>{page++;drawPage()};
$('settings').oninput=state;
$('settings').onsubmit=e=>{e.preventDefault();try{apply(inputs)}catch(err){logMessage(err.message,true)}};
$('reset').onclick=()=>{
  const old=fields.map(([k])=>$(k).value);
  $('settings').reset();
  if(!apply(demo))fields.forEach(([k],i)=>{$(k).value=old[i]});
  state();
};
function download(file,s){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));
  a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
$('export').onclick=()=>download(stock?'purchase-plan.csv':'reconciliation.csv',Engine.report(rows,actions));
$('inputs').innerHTML=files.map((n,i)=>'<label>'+n+'.csv<input required type="file" accept=".csv" id="file'+i+'"></label><a download="'+n+'.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent(demo[i])+'">Download '+n+' sample ↓</a>').join('');
$('import').onclick=()=>{$('error').textContent='';$('uploader').reset();$('dialog').showModal()};
$('cancel').onclick=()=>$('dialog').close();
$('uploader').onsubmit=async e=>{
  e.preventDefault();
  const button=e.submitter;button.disabled=true;$('error').textContent='Checking data…';
  const chosen=files.map((_,i)=>$('file'+i).files[0]);
  try{
    const data=await Promise.all(chosen.map(async f=>{
      Csv.check(f.size<=2000000,'File exceeds 2 MB.');
      return new TextDecoder('utf8',{fatal:true}).decode(await f.arrayBuffer());
    }));
    if(!$('dialog').open||chosen.some((f,i)=>$('file'+i).files[0]!==f))return;
    if(apply(data))$('dialog').close();else $('error').textContent='Import canceled.';
  }catch(err){$('error').textContent=err.message+' Previous results retained.'}
  finally{button.disabled=false}
};

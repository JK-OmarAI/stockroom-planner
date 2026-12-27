'use strict';
function details(r){
  const end=Math.min(r.horizon,60);
  const base=day=>r.stock+(r.arrival<=day?r.inbound:0)-day*r.rate;
  const after=day=>base(day)+(day>r.lead?r.funded:0);
  const days=Array.from({length:end+1},(_,i)=>i);
  const top=Math.max(1,...days.map(after));
  const bottom=Math.min(0,base(end),base(Math.min(end,Math.max(0,r.arrival-1))));
  const y=v=>12+118*(top-v)/(top-bottom);
  const points=fn=>days.map(d=>(8+344*d/end).toFixed(1)+','+y(fn(d)).toFixed(1)).join(' ');
  const status=r.risk?'Shortage on day '+r.shortDay+'. Expedite stock before the normal delivery on day '+(r.lead+1)+'.':
    r.needed>r.funded?'The budget leaves '+(r.needed-r.funded)+' units unfunded.':
    r.needed?'Order '+(r.funded/r.pack)+' cartons of '+r.pack+' units.':'No additional order needed in this scenario.';
  return '<div class="between"><span class="kicker">Stock projection</span>'+tag(r.status)+'</div><h2>'+esc(r.sku)+'</h2><small>'+esc(r.warehouse)+' · '+r.rate.toFixed(2)+' units per day</small>'+
    '<div class="plot"><small>Day '+end+' balance · '+Math.round(after(end))+' vs '+Math.round(base(end))+' units</small><svg viewBox="0 0 360 162" role="img" aria-label="Projected inventory over '+end+' days. Existing stock versus planned purchase.">'+
    [12,49,86,130].map(v=>'<path d="M8 '+v+'H352" stroke="#25262e"/>').join('')+
    '<path d="M8 '+y(0)+'H352" stroke="#8b8d96" stroke-dasharray="4 4"/>'+
    '<polyline points="'+points(base)+'" stroke="#adb1be" stroke-width="2" stroke-dasharray="5 4" fill="none"/>'+
    '<polyline points="'+points(after)+'" stroke="#f05661" stroke-width="3" fill="none"/>'+
    '<g fill="#b4b9c4" font-size="12"><text x="7" y="155">Today</text><text x="351" text-anchor="end" y="155">Day '+end+'</text></g></svg>'+
    '<div class="between"><small class="error">━ With order</small><small>┄ Existing only</small></div></div><p>'+status+'</p>'+
    dl([['Lead time',r.lead+' days'],['Inbound',r.inbound?r.inbound+' on day '+r.arrival:'None'],['Reorder by',r.reorderIn===null?'No demand':r.reorderIn<=0?'Today':'In '+r.reorderIn+' days'],['Funded / requested',r.funded+' / '+r.needed],['Cartons × pack',r.funded/r.pack+' × '+r.pack],['Planned cost',cash(r.spend)]])+
    '<details><summary>Calculation</summary><p>Oldest to newest weekly units: '+r.weeks.join(', ')+'. Weights rise from 1 to 4. Apply the demand shift, then plan for '+r.horizon+' days including lead and safety. Cover any gap before the next inbound, round up to cartons and apply the remaining budget. Negative units represent backorders.</p></details>';
}
apply(demo);

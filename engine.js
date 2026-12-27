'use strict';
const Engine=(C=>{
  const columns='sku,warehouse,on_hand,inbound,arrival_day,lead_days,pack,unit_cost,w1,w2,w3,w4';
  function run(input,{cover=21,safety=5,lift=0,budget=1000000}={}){
    C.integer(cover,1,180);C.integer(safety,0,60);C.integer(lift,-100,200);C.integer(budget,0,9999999999);
    const seen=new Set();
    const items=C.records(input,columns,r=>{
      const sku=C.id(r.sku),warehouse=C.id(r.warehouse),key=warehouse+'|'+sku;
      C.check(!seen.has(key),'Duplicate SKU at this location.');seen.add(key);
      function field(k,min=0,max=1000000){
        C.check(/^\d+$/.test(r[k]),'Invalid '+k);
        return C.integer(Number(r[k]),min,max);
      }
      const stock=field('on_hand'),inbound=field('inbound'),arrival=field('arrival_day',0,365);
      C.check(Boolean(inbound)===Boolean(arrival),'Provide an arrival day only for an incoming shipment.');
      const lead=field('lead_days',1,180),pack=field('pack',1,10000),price=C.money(r.unit_cost);
      C.integer(price,1,10000000);
      const weeks=['w1','w2','w3','w4'].map(k=>field(k));
      // Keep demand in units of 1/7000 until the final carton ceiling.
      const units=weeks.reduce((n,v,i)=>n+v*(i+1),0)*(100+lift);
      const rate=units/7000,horizon=lead+cover+safety;
      const available=stock+(arrival<=horizon?inbound:0);
      // A purchase arrives on day lead+1. Cover the interval before any later shipment too.
      const bridge=arrival>lead+1&&arrival<=horizon?(arrival-1)*units-stock*7000:0;
      const gap=Math.max(bridge,horizon*units-available*7000);
      const needed=Math.max(0,Math.ceil(gap/(7000*pack))*pack);
      const cost=needed*price;
      C.check(Number.isSafeInteger(cost),'Cost too large.');
      // Existing inbound is available at the start of its day. Unfilled demand carries forward.
      let shortDay=null;
      if(units){
        const first=Math.floor(stock*7000/units)+1;
        shortDay=arrival&&arrival<=first?Math.floor((stock+inbound)*7000/units)+1:first;
      }
      const risk=shortDay!==null&&shortDay<=lead;
      const reorderIn=shortDay===null?null:shortDay-1-lead-safety;
      return {key,sku,warehouse,stock,inbound,arrival,lead,pack,price,weeks,rate,horizon,needed,cost,shortDay,risk,reorderIn};
    });
    items.sort((a,b)=>(a.reorderIn??Infinity)-(b.reorderIn??Infinity)||(a.key<b.key?-1:1));
    let left=budget,total=0;
    for(const row of items){
      row.funded=Math.min(row.needed,Math.floor(left/(row.price*row.pack))*row.pack);
      row.spend=row.funded*row.price;
      left-=row.spend;total+=row.cost;
      C.check(Number.isSafeInteger(total),'Combined plan exceeds safe money range.');
      row.status=row.risk?'Expedite':row.needed>row.funded?'Budget gap':row.needed?'Reorder':'Covered';
    }
    return items;
  }
  function report(rows){
    return C.encode(rows.map(r=>({sku:r.sku,warehouse:r.warehouse,status:r.status,daily_rate:r.rate.toFixed(3),
      first_short_day:r.shortDay,reorder_in_days:r.reorderIn,requested_units:r.needed,planned_units:r.funded,
      cartons:r.funded/r.pack,unfunded_units:r.needed-r.funded,cost_usd:(r.spend/100).toFixed(2)})));
  }
  return {kind:'stock',run,report};
})(typeof module==='undefined'?Csv:require('./csv.js'));
if(typeof module!=='undefined')module.exports=Engine;

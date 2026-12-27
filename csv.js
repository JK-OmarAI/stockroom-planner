'use strict';
const Csv=(()=>{
  function check(ok,message){if(!ok) throw Error(message)}
  function parse(input,fields){
    check(typeof input==='string' && input.length<=2000000 && !input.includes('\0'),'Invalid CSV or file larger than 2 MB.');
    const text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    const rows=[];
    let row=[],cell='',quoted=false,closed=false;
    for(let i=0;i<=text.length;i++){
      const ch=text[i]??'\n';
      if(quoted){
        if(ch!=='"')cell+=ch;
        else if(text[i+1]==='"'){cell+='"';i++}
        else{quoted=false;closed=true}
      }else if(ch===','||ch==='\n'){
        row.push(cell);cell='';closed=false;
        check(row.length<=fields.length,'Too many columns in record '+(rows.length+1));
        if(ch==='\n'){
          if(row.length>1||row[0]!=='')rows.push(row);
          row=[];check(rows.length<=5001,'Limit each import to 5,000 data rows.');
        }
      }else{
        check(!closed,'Unexpected characters after closing quote.');
        if(ch==='"'){check(!cell,'Quote inside unquoted field.');quoted=true}
        else cell+=ch;
      }
      check(cell.length<=500,'A field exceeds 500 characters.');
    }
    check(!quoted,'Unclosed quote.');
    const headers=rows.shift()?.map(h=>h.trim());
    check(headers?.length===fields.length&&fields.every(k=>headers.includes(k)),'Required columns: '+fields.join(', '));
    check(rows.length,'Provide at least one data row.');
    return rows.map((r,i)=>{
      check(r.length===headers.length,'Record '+(i+2)+' has missing fields.');
      return Object.fromEntries(headers.map((h,j)=>[h,r[j]]));
    });
  }
  function encode(rows){
    check(rows.length,'No rows to export.');
    const keys=Object.keys(rows[0]);
    function quote(x){
      const raw=String(x??'');
      const prefix=typeof x==='string'&&!/^-\d+\.\d\d$/.test(x)&&/^\s*[=+\-@]/.test(raw)?"'":"";
      return '"'+prefix+raw.replaceAll('"','""')+'"';
    }
    return [keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
  }
  function money(s,signed=false){
    check(typeof s==='string' && (signed?/^-?\d{1,8}(?:\.\d{1,2})?$/:/^\d{1,8}(?:\.\d{1,2})?$/).test(s),'Expected an amount with up to two decimals.');
    const [whole,fraction='']=s.replace('-','').split('.');
    return (s.startsWith('-')?-1:1)*(Number(whole)*100+Number(fraction.padEnd(2,'0')));
  }
  function id(s){check(/^[\p{L}0-9][\p{L}0-9_. /-]{0,47}$/u.test(s)&&s===s.trim(),'Invalid ID or location.');return s}
  function integer(n,min,max){check(Number.isSafeInteger(n)&&n>=min&&n<=max,'Expected a whole number from '+min+' to '+max+'.');return n}
  function records(text,columns,convert){
    return parse(text,columns.split(',')).map((r,i)=>{
      try{return convert(r)}catch(err){throw Error('Record '+(i+2)+': '+err.message)}
    });
  }
  return {check,parse,encode,money,id,integer,records};
})();
if(typeof module!=='undefined')module.exports=Csv;

/* Ô nhập tiền: tự chia nhóm 3 chữ số bằng dấu chấm (1.500.000.000); giá trị lưu/đọc vẫn là số thuần (1500000000). */
(function(){'use strict';
const proto=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const raw=t=>{let s=String(t==null?'':t).replace(/\./g,'');const i=s.indexOf(',');if(i>=0)s=s.slice(0,i)+'.'+s.slice(i+1).replace(/,/g,'');return s.replace(/[^0-9.]/g,'')};
const fmt=r=>{const p=String(r).split('.');const a=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');return p.length>1?a+','+p[1]:a};
window.fcMoney=function(inp){
  inp.type='text';inp.inputMode='decimal';inp.autocomplete='off';inp.removeAttribute('min');inp.removeAttribute('step');
  Object.defineProperty(inp,'value',{configurable:true,get(){return raw(proto.get.call(inp))},set(v){proto.set.call(inp,fmt(raw(v)))}});
  inp.addEventListener('input',()=>{
    const t=proto.get.call(inp),pos=inp.selectionStart==null?t.length:inp.selectionStart;let sig=0;
    for(let i=0;i<pos;i++)if(/[0-9,]/.test(t[i]))sig++;
    const out=fmt(raw(t));proto.set.call(inp,out);
    let c=0,i=0;for(;i<out.length&&c<sig;i++)if(/[0-9,]/.test(out[i]))c++;
    try{inp.setSelectionRange(i,i)}catch(e){}
  });
};
})();

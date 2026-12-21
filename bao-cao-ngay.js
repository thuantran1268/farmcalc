/* Báo cáo ngày: gõ tên khách là tự điền thông tin; kế hoạch ngày mai lấy từ kế hoạch tuần dán từ Excel.
   Dữ liệu lưu trên máy (localStorage, tách theo email) và tự đồng bộ lên tài khoản (Supabase, cần chạy schema-bao-cao.sql) để mở được trên mọi máy.
   Giao diện nằm trong Shadow DOM nên không ảnh hưởng và không bị ảnh hưởng bởi CSS của trang. */
(function () {
  'use strict';
  var CSS = ":host{display:block}\n.bcn{--bg:#eef1f5;--card:#fff;--tx:#1b1f24;--mut:#667085;--bd:#d5dbe3;--ac:#1d6fd8;--acbg:#e8f1fc;--ok:#157347;--warn:#b54708;\n--c1:#1d6fd8;--c2:#169a63;--c3:#e8801a;--c4:#7a4fd1;--c5:#0e8a9a;--soft:#f5f7fa}\n*{box-sizing:border-box}\n.bcn{background:transparent;color:var(--tx);font:15px/1.4 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;text-align:left}\n.wrap{padding:0}\n.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:10px;margin:0 0 10px;overflow:hidden;--cc:var(--c1)}\n.card h2{font-size:15px;margin:-10px -10px 10px;padding:9px 12px;background:var(--cc);color:#fff;letter-spacing:.2px}\n.ca{--cc:var(--c1)}.cc{--cc:var(--c2)}.cd{--cc:var(--c3)}.cr{--cc:var(--c4)}.wk{--cc:var(--c5);background:var(--soft)}\nlabel{display:block;font-size:12px;color:var(--mut);margin:0 0 2px;font-weight:600}\ninput,textarea,select{width:100%;font:inherit;font-size:15px;color:var(--tx);background:var(--soft);border:1px solid var(--bd);border-radius:8px;padding:7px 9px;min-height:36px}\ninput:focus,textarea:focus,select:focus{outline:2px solid var(--cc,var(--ac));outline-offset:0;background:var(--card)}\ntextarea{resize:vertical}\n.g{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(96px,1fr))}\n.g3{display:grid;gap:8px;grid-template-columns:repeat(3,1fr)}\n.g2{display:grid;gap:4px 8px;grid-template-columns:1fr 1fr}\n.g2 .full{grid-column:1/-1}\n.row{border:1px solid var(--bd);border-left:4px solid var(--cc);border-radius:10px;padding:8px;margin:0 0 8px;position:relative;background:var(--card)}\n.row .top{display:flex;gap:6px;align-items:center;margin:0 0 6px}\n.row .top input{font-weight:600}\n.num{font-weight:700;min-width:20px;color:var(--cc)}\n.sug{position:absolute;left:8px;right:8px;z-index:5;background:var(--card);border:1px solid var(--bd);border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.2);max-height:250px;overflow:auto}\n.sug div{padding:7px 10px;cursor:pointer;border-bottom:1px solid var(--bd)}\n.sug div:last-child{border:0}\n.sug div:hover,.sug div.on{background:var(--acbg)}\n.sug small{color:var(--mut);display:block}\nbutton{font:inherit;font-size:14px;border:1px solid var(--bd);background:var(--card);color:var(--tx);border-radius:8px;padding:8px 12px;cursor:pointer}\nbutton.p{background:var(--c2);border-color:var(--c2);color:#fff;font-weight:700}\nbutton.x{padding:5px 9px;color:var(--warn);font-size:13px}\nbutton:disabled{opacity:.5}\n.bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}\n.bar button{flex:1;min-width:120px;border-color:var(--cc);color:var(--cc);font-weight:600}\n.tag{font-size:11.5px;border-radius:99px;padding:2px 8px;background:var(--acbg);color:var(--ac);display:inline-block}\n.tag:empty{display:none}\n.tag.new{background:#fdecd8;color:var(--warn)}\n.hint{font-size:12.5px;color:var(--mut);margin:3px 0 0}\n.out{white-space:pre-wrap;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px;min-height:240px;background:var(--soft)}\n.act{display:flex;gap:8px;margin:0 0 8px}\n.act button{flex:1;padding:11px;font-size:15px}\n.act button:not(.p){border-color:var(--c4);color:var(--c4);font-weight:700}\n.cust-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}\n.cust-row button{flex:1;min-width:130px;font-size:13.5px}\ndetails.sub{margin-top:10px;border-top:1px dashed var(--bd);padding-top:6px}\ndetails summary{cursor:pointer;color:var(--ac);font-size:13.5px;margin:6px 0 0}\n.ok{color:var(--ok);font-size:13.5px;font-weight:600}\n.chip{padding:5px 10px;border-radius:99px;background:var(--card);color:var(--c2);border:1px solid var(--c2);font-size:13.5px;margin:0 5px 5px 0;text-align:left}\n.chip:disabled{background:transparent;color:var(--mut);border-color:var(--bd);opacity:1}\n.pbox{background:color-mix(in srgb,var(--c2) 10%,var(--card));border:1px dashed var(--c2);border-radius:10px;padding:8px;margin:0 0 10px}\n.pbox button#loadPlan{border-color:var(--c2);color:var(--c2);font-weight:600;padding:6px 10px}\n.wk details summary{list-style:none;margin:-10px;padding:10px 12px;background:var(--cc);color:#fff;font-weight:700;font-size:15px;cursor:pointer}\n.wk details summary::-webkit-details-marker{display:none}\n.wk details summary::after{content:'\u25be';float:right}\n.wk details[open] summary::after{content:'\u25b4'}\n.wk details[open] summary{margin-bottom:10px}\n.steps{margin:0 0 8px;padding-left:20px;font-size:13.5px}\n.steps li{margin:2px 0}\n.wk textarea{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;background:var(--card)}\n@media (min-width:700px){.wk details summary{margin:-14px;padding:11px 16px}.wk details[open] summary{margin-bottom:12px}.card{padding:14px}.card h2{margin:-14px -14px 12px;padding:10px 16px}.g2{grid-template-columns:repeat(4,1fr)}.g2 .full{grid-column:span 2}}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}";
  var HTML = "<div class=\"bcn\"><div class=\"wrap\">\n\n<div class=\"card ca\">\n  <h2>A. Th\u00f4ng tin chung</h2>\n  <div style=\"max-width:200px;margin:0 0 8px\"><label>Ng\u00e0y b\u00e1o c\u00e1o</label><input type=\"date\" id=\"date\"></div>\n  <div class=\"g3\">\n    <div><label>Volume \u2013 h\u00f4m nay</label><input id=\"vToday\" inputmode=\"numeric\" placeholder=\"14\"></div>\n    <div><label>Volume \u2013 MTD</label><input id=\"vMtd\" inputmode=\"numeric\" placeholder=\"32\"></div>\n    <div><label>Volume \u2013 Target</label><input id=\"vTgt\" inputmode=\"numeric\" value=\"530\"></div>\n  </div>\n  <div class=\"g\" style=\"margin-top:8px\">\n    <div><label>Pigfeed</label><input id=\"pig\" value=\"\u202610/40\"></div>\n    <div><label>New Agent</label><input id=\"agent\" value=\"\u2026/\u2026/\u2026\"></div>\n  </div>\n  <details><summary>Ph\u1ea7n B \u2013 m\u1ee5c ti\u00eau con gi\u1ed1ng (\u00edt khi \u0111\u1ed5i)</summary>\n    <textarea id=\"giong\" rows=\"7\">- DOCC:  \u2026/000/2000\n- DOCB :  \u2026/\u2026/5.000\n- DOL :  \u2026/\u2026/\u2026\n- Piglet :  \u2026/\u2026/100\n- Gilt :  \u2026/\u2026/\u2026\n- Semen:  .../.../...</textarea>\n  </details>\n</div>\n\n<div class=\"card cc\">\n  <h2>C. K\u1ebft qu\u1ea3 l\u00e0m vi\u1ec7c trong ng\u00e0y</h2>\n  <div style=\"max-width:220px;margin:0 0 8px\"><label>S\u1ed1 t\u1edd r\u01a1i (Today/MTD)</label><input id=\"flyer\" value=\".05/06\"></div>\n  <div class=\"pbox\"><b style=\"font-size:14px\">K\u1ebf ho\u1ea1ch c\u1ee7a ng\u00e0y n\u00e0y</b>\n    <p class=\"hint\" id=\"planHint\" style=\"margin:2px 0 8px\"></p>\n    <div id=\"planList\"></div>\n    <button id=\"loadPlan\" style=\"margin-top:2px\">\u0110\u01b0a t\u1ea5t c\u1ea3 v\u00e0o k\u1ebft qu\u1ea3</button></div>\n  <div id=\"rowsC\"></div>\n  <div class=\"bar\">\n    <button id=\"addC\">+ Th\u00eam kh\u00e1ch</button><button id=\"clrC\" type=\"button\">Xóa hết kết quả</button>\n    \n  </div>\n  <label style=\"margin-top:10px\">Ghi ch\u00fa \u2013 d\u00f9ng khi kh\u00f4ng \u0111i g\u1eb7p kh\u00e1ch (ngh\u1ec9 ph\u00e9p, h\u1ecdp, h\u1ed9i th\u1ea3o\u2026). M\u1ed7i d\u00f2ng l\u00e0 m\u1ed9t m\u1ee5c.</label>\n  <textarea id=\"noteC\" rows=\"2\" placeholder=\"V\u00ed d\u1ee5: Ngh\u1ec9 ph\u00e9p\"></textarea>\n</div>\n\n<div class=\"card cd\">\n  <h2>D. K\u1ebf ho\u1ea1ch ng\u00e0y <span id=\"nextLbl\"></span></h2>\n  <p class=\"hint\" style=\"margin:0 0 6px\">Ch\u1ec9 c\u1ea7n g\u00f5 t\u00ean kh\u00e1ch, c\u00e1c th\u00f4ng tin c\u00f2n l\u1ea1i t\u1ef1 \u0111i\u1ec1n (v\u1eabn s\u1eeda \u0111\u01b0\u1ee3c). K\u1ebf ho\u1ea1ch tu\u1ea7n n\u1eb1m \u1edf cu\u1ed1i trang.</p>\n  <p class=\"hint\" id=\"weekHint\" style=\"margin:0 0 10px;color:var(--ac)\"></p>\n  <div id=\"rowsD\"></div>\n  <label style=\"margin-top:10px\">Ghi ch\u00fa \u2013 d\u00f9ng khi ng\u00e0y mai kh\u00f4ng \u0111i g\u1eb7p kh\u00e1ch (ngh\u1ec9 ph\u00e9p, h\u1ecdp v\u00f9ng\u2026). M\u1ed7i d\u00f2ng l\u00e0 m\u1ed9t m\u1ee5c.</label>\n  <textarea id=\"noteD\" rows=\"2\" placeholder=\"V\u00ed d\u1ee5: H\u1ecdp v\u00f9ng\"></textarea>\n  <div class=\"bar\"><button id=\"addD\">+ Th\u00eam kh\u00e1ch</button><button id=\"fillD\">\u0110i\u1ec1n t\u1eeb k\u1ebf ho\u1ea1ch tu\u1ea7n</button></div>\n</div>\n\n<div class=\"card cr\">\n  <h2>B\u00e1o c\u00e1o \u0111\u1ec3 g\u1eedi</h2>\n  <div class=\"act\"><button class=\"p\" id=\"gen\" type=\"button\">T\u1ea1o b\u00e1o c\u00e1o</button><button id=\"copy\" type=\"button\">Sao ch\u00e9p</button></div>\n  <textarea id=\"out\" class=\"out\" spellcheck=\"false\" placeholder=\"B\u1ea5m \u201cT\u1ea1o b\u00e1o c\u00e1o\u201d \u0111\u1ec3 xem k\u1ebft qu\u1ea3 \u1edf \u0111\u00e2y. C\u00f3 th\u1ec3 s\u1eeda tr\u1ef1c ti\u1ebfp tr\u01b0\u1edbc khi sao ch\u00e9p.\"></textarea>\n  <p class=\"hint\" id=\"msg\"></p>\n</div>\n\n<div class=\"card wk\">\n  <details id=\"wkd\"><summary>K\u1ebf ho\u1ea1ch tu\u1ea7n \u2013 b\u1ea5m \u0111\u1ec3 m\u1edf khi c\u1ea7n d\u00e1n k\u1ebf ho\u1ea1ch m\u1edbi</summary>\n  <ol class=\"steps\">\n    <li>Trong Excel, qu\u00e9t ch\u1ecdn c\u1ed9t <b>Ng\u00e0y</b> v\u00e0 c\u1ed9t chi ti\u1ebft kh\u00e1ch c\u1ee7a tu\u1ea7n m\u1edbi, r\u1ed3i Ctrl+C.</li>\n    <li>X\u00f3a n\u1ed9i dung c\u0169 trong \u00f4 b\u00ean d\u01b0\u1edbi (Ctrl+A, Delete) r\u1ed3i d\u00e1n (Ctrl+V). T\u1ef1 l\u01b0u ngay.</li>\n    <li>M\u1ed7i ng\u00e0y, ph\u1ea7n <b>D</b> s\u1ebd t\u1ef1 \u0111i\u1ec1n kh\u00e1ch c\u1ee7a ng\u00e0y mai theo k\u1ebf ho\u1ea1ch n\u00e0y.</li>\n  </ol>\n  <textarea id=\"week\" rows=\"14\" spellcheck=\"false\" placeholder=\"D\u00e1n k\u1ebf ho\u1ea1ch tu\u1ea7n t\u1eeb Excel v\u00e0o \u0111\u00e2y. V\u00ed d\u1ee5:&#10;8-Dec | Ti\u00ean Phong&#10;1. NF anh T\u00e1: T\u00e2n Kh\u00e1nh, \u0111ang ch\u0103n 4000 g\u00e0 th\u1ecbt: th\u0103m kh\u00e1ch h\u00e0ng\"></textarea>\n  <details class=\"sub\" id=\"custd\"><summary>Danh s\u00e1ch kh\u00e1ch (<span id=\"custCount\">0</span>) \u2013 sao l\u01b0u / nh\u1eadp</summary>\n    <p class=\"hint\">Danh s\u00e1ch kh\u00e1ch ch\u1ec9 l\u01b0u tr\u00ean m\u00e1y n\u00e0y. B\u1ea5m \u201cSao l\u01b0u\u201d th\u1ec9nh tho\u1ea3ng; sang m\u00e1y m\u1edbi th\u00ec b\u1ea5m \u201cNh\u1eadp\u201d ch\u1ecdn file \u0111\u00e3 sao l\u01b0u.</p>\n    <div class=\"cust-row\"><button id=\"custExport\" type=\"button\">Sao l\u01b0u danh s\u00e1ch kh\u00e1ch</button><button id=\"custImportBtn\" type=\"button\">Nh\u1eadp danh s\u00e1ch kh\u00e1ch</button></div>\n    <input id=\"custFile\" type=\"file\" accept=\".json,application/json\" hidden>\n    <p class=\"hint\" id=\"custMsg\"></p>\n  </details>\n  </details>\n</div>\n\n</div>\n</div>";
  function mount(root) {
    if (!root || root.__bcn) return; root.__bcn = 1;
    var sr = root.attachShadow({ mode: 'open' });
    sr.innerHTML = '<style>' + CSS + '</style>' + HTML;
    var email = ''; try { email = String((window.farmUserEmail && window.farmUserEmail()) || '').toLowerCase(); } catch (e) {}
    var PFX = 'farmcalc-bcn-v1:' + email + ':';
    var timer = null;

var $=function(s){return sr.querySelector(s)};
var seed=[];
var PROV=' . Thái Nguyên';
function norm(s){return (s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'d').toLowerCase().replace(/\s+/g,' ').trim()}
var SK=['bc_custom','bc_draft','bc_plans','bc_week','bc_lastplan'],TK=PFX+'_t';
function tmap(){try{return JSON.parse(localStorage.getItem(TK)||'{}')||{}}catch(e){return {}}}
function setT(k,t){var m=tmap();m[k]=t;try{localStorage.setItem(TK,JSON.stringify(m))}catch(e){}}
function ls(k,v){var k0=k;k=PFX+k;try{if(v===undefined){var r=localStorage.getItem(k);return r?JSON.parse(r):null}localStorage.setItem(k,JSON.stringify(v));if(SK.indexOf(k0)>=0){setT(k0,Date.now());schedSync()}}catch(e){return null}}
var custom=ls('bc_custom')||[];
var db=[];
function key(c){return norm(c.ten)+'|'+norm(c.diachi)}
function rebuild(){var m={};seed.concat(custom).forEach(function(c){m[key(c)]=c});custom.forEach(function(c){(c.replaces||[]).forEach(function(k){if(k!==key(c))delete m[k]})});db=Object.keys(m).map(function(k){return m[k]})}
rebuild();
var F=['ten','diachi','sdt','vatnuoi','quymo','sanluong','mucdich','ketqua'];
var rowsC=[],rowsD=[];
function blank(p){return {ten:'',diachi:'',sdt:'',vatnuoi:'',quymo:'',sanluong:'',mucdich:p?'thăm khách hàng':'trao đổi cs bán hàng',ketqua:''}}
function fmt(d){return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear()}
function pd(){var v=$('#date').value;if(!v)return new Date();var p=v.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
/* Ngày nghỉ: mặc định Chủ nhật nghỉ (có ô tick để tắt). Kế hoạch "ngày mai" nhảy qua ngày nghỉ; mở app vào ngày nghỉ thì ngày báo cáo là ngày làm việc gần nhất. */
function restSun(){var v=ls('bc_restSun');return v===null||v===undefined?true:!!v}
function isRest(d){return d.getDay()===0&&restSun()}
function nextOf(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);while(isRest(x))x.setDate(x.getDate()+1);return x}
function workDay(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());while(isRest(x))x.setDate(x.getDate()-1);return x}
function ymd(t){return t.getFullYear()+'-'+('0'+(t.getMonth()+1)).slice(-2)+'-'+('0'+t.getDate()).slice(-2)}
var WD=['chủ nhật','thứ 2','thứ 3','thứ 4','thứ 5','thứ 6','thứ 7'];
function next(){return nextOf(pd())}
$('#date').value=ymd(workDay(new Date()));
function upNext(){var n=next();$('#nextLbl').textContent=fmt(n)+' ('+WD[n.getDay()]+')'}
(function(){var dw=$('#date').parentNode,lb=document.createElement('label');lb.style.cssText='display:block;margin:0 0 8px;font-size:13px;font-weight:400';
  var cb=document.createElement('input');cb.type='checkbox';cb.id='restSun';cb.checked=restSun();cb.style.cssText='width:auto;margin:0 6px 0 0;vertical-align:middle';
  lb.appendChild(cb);lb.appendChild(document.createTextNode('Chủ nhật nghỉ: kế hoạch ngày mai tự nhảy sang thứ 2'));
  dw.parentNode.insertBefore(lb,dw.nextSibling);
  cb.addEventListener('change',function(){ls('bc_restSun',cb.checked);upNext();renderPlanList();saveDraft();fillD(false)})})();
$('#date').addEventListener('change',upNext);upNext();
var prevDay=$('#date').value;
$('#date').addEventListener('change',function(){var nv=$('#date').value;if(!nv||nv===prevDay)return;
  $('#date').value=prevDay;saveDraft();$('#date').value=nv;prevDay=nv;
  rollover();});

var LAB={ten:'Họ tên khách hàng',diachi:'Địa chỉ',sdt:'SĐT',vatnuoi:'Số lượng vật nuôi thực tế',quymo:'Quy mô',sanluong:'Sản lượng',mucdich:'Mục đích',ketqua:'Kết quả'};
var PURP=['trao đổi cs bán hàng','thăm khách hàng','thăm khách hàng và mời cám','mời cám japfa','kiểm tra phản hồi chất lượng cám','trao đổi thông tin về giá cám','hỗ trợ con giống'];
var RES=['khách hàng oki','cần tx thêm','cần trao đổi thêm','khách hàng xem xét','tốt','hẹn gặp lại sau','trại chưa có nhu cầu đổi cám'];
function render(box,rows,plan){
  box.textContent='';
  rows.forEach(function(r,i){
    var el=document.createElement('div');el.className='row';
    var top=document.createElement('div');top.className='top';
    var n=document.createElement('span');n.className='num';n.textContent=(i+1)+'.';
    var name=document.createElement('input');name.placeholder='Gõ tên khách hoặc địa chỉ…';name.value=r.ten;name.autocomplete='off';
    var tag=document.createElement('span');
    var del=document.createElement('button');del.className='x';del.textContent='Xóa';del.type='button';
    top.appendChild(n);top.appendChild(name);top.appendChild(del);el.appendChild(top);
    var sug=document.createElement('div');sug.className='sug';sug.style.display='none';sug.style.top='46px';el.appendChild(sug);
    var g=document.createElement('div');g.className='g2';
    var inputs={};
    (plan?['diachi','sdt','vatnuoi','quymo','sanluong','mucdich']:F.slice(1)).forEach(function(f){
      var w=document.createElement('div');if(f==='vatnuoi'||f==='mucdich'||f==='ketqua')w.className='full';var l=document.createElement('label');l.textContent=LAB[f];
      var inp=document.createElement('input');inp.value=r[f];inp.setAttribute('autocomplete','off');
      inp.addEventListener('input',function(){r[f]=inp.value;mark()});
      inputs[f]=inp;w.appendChild(l);
      if(f==='mucdich'||f==='ketqua'){var fr=document.createElement('div');fr.style.cssText='display:flex;gap:6px';fr.appendChild(inp);
        var sel=document.createElement('select');sel.style.cssText='width:104px;flex:none;font-size:13px;padding:4px 6px';
        var o0=document.createElement('option');o0.value='';o0.textContent='▾ Chọn';sel.appendChild(o0);
        (f==='mucdich'?PURP:RES).forEach(function(x){var o=document.createElement('option');o.value=x;o.textContent=x;sel.appendChild(o)});
        sel.addEventListener('change',function(){if(sel.value){inp.value=sel.value;r[f]=sel.value;mark();sel.value=''}});
        fr.appendChild(sel);w.appendChild(fr)}
      else w.appendChild(inp);
      g.appendChild(w)});
    el.appendChild(g);
    var tg=document.createElement('div');tg.style.marginTop='6px';tg.appendChild(tag);el.appendChild(tg);
    function mark(){var k=r.ten?(r.src||db.some(function(c){return key(c)===norm(r.ten)+'|'+norm(r.diachi)})):true;tag.className='tag'+(k?'':' new');tag.textContent=r.ten?(k?'Khách đã có – chỉnh sửa sẽ được lưu cho khách này khi tạo báo cáo':'Khách mới – sẽ được lưu khi tạo báo cáo'):''}
    function pick(c){r.src=key(c);r.ten=c.ten;name.value=c.ten;['diachi','sdt','vatnuoi','quymo','sanluong'].forEach(function(f){r[f]=c[f]||'';inputs[f].value=r[f]});sug.style.display='none';mark()}
    var idx=-1,list=[];
    function show(){
      var q=norm(name.value);if(!q){sug.style.display='none';return}
      list=db.filter(function(c){return norm(c.ten).indexOf(q)>=0||norm(c.diachi).indexOf(q)>=0}).sort(function(a,b){var x=norm(a.ten).indexOf(q)===0?0:1,y=norm(b.ten).indexOf(q)===0?0:1;return x-y}).slice(0,8);
      sug.textContent='';idx=-1;
      if(!list.length){sug.style.display='none';return}
      list.forEach(function(c){var d=document.createElement('div');var b=document.createElement('b');b.textContent=c.ten;var s=document.createElement('small');s.textContent=[c.diachi,c.sdt,c.quymo||c.vatnuoi].filter(Boolean).join(' · ');d.appendChild(b);d.appendChild(s);
        d.addEventListener('mousedown',function(e){e.preventDefault();pick(c)});sug.appendChild(d)});
      sug.style.display='block'}
    name.addEventListener('input',function(){r.ten=name.value;if(r.src&&norm(r.ten)!==r.src.split('|')[0])r.src=null;show();mark()});
    name.addEventListener('focus',show);
    name.addEventListener('blur',function(){setTimeout(function(){sug.style.display='none'},120)});
    name.addEventListener('keydown',function(e){
      var kids=sug.children;
      if(e.key==='ArrowDown'&&kids.length){e.preventDefault();idx=Math.min(idx+1,kids.length-1)}
      else if(e.key==='ArrowUp'&&kids.length){e.preventDefault();idx=Math.max(idx-1,0)}
      else if(e.key==='Enter'&&sug.style.display!=='none'){e.preventDefault();pick(list[Math.max(idx,0)]);return}
      else return;
      for(var i2=0;i2<kids.length;i2++)kids[i2].className=i2===idx?'on':''});
    del.addEventListener('click',function(){rows.splice(i,1);render(box,rows,plan)});
    mark();box.appendChild(el)});
}

function saveDraft(){savePlan(fmt(next()));ls('bc_draft',{date:$('#date').value,rowsC:rowsC,rowsD:rowsD,v:[$('#vToday').value,$('#vMtd').value,$('#vTgt').value],noteC:$('#noteC').value,noteD:$('#noteD').value,flyer:$('#flyer').value,pig:$('#pig').value,agent:$('#agent').value,giong:$('#giong').value})}
function addC(){rowsC.push(blank(false));render($('#rowsC'),rowsC,false)}
function addD(){rowsD.push(blank(true));render($('#rowsD'),rowsD,true)}
$('#addC').onclick=addC;$('#clrC').onclick=function(){rowsC=[blank(false)];$('#noteC').value='';render($('#rowsC'),rowsC,false);var pr=dayPlan(pd()).rows;pr.forEach(function(r){if(!usedC(r))addToC(r)});renderPlanList();saveDraft();$('#msg').textContent=pr.length?('Đã xóa kết quả cũ và đưa '+pr.length+' khách của kế hoạch hôm nay vào, chỉ cần điền kết quả.'):'Đã xóa hết phần kết quả.'};$('#addD').onclick=addD;
var dr=ls('bc_draft');
if(dr){rowsC=dr.rowsC||[];rowsD=dr.rowsD||[];if(dr.v){$('#vToday').value=dr.v[0]||'';$('#vMtd').value=dr.v[1]||'';$('#vTgt').value=dr.v[2]||''}
  ['flyer','pig','agent','giong','noteC','noteD'].forEach(function(k){if(dr[k])$('#'+k).value=dr[k]})}
if(!rowsC.length)rowsC=[blank(false)];if(!rowsD.length)rowsD=[blank(true)];
render($('#rowsC'),rowsC,false);render($('#rowsD'),rowsD,true);


var MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
function parseWeek(txt){var days={},cur=null;
  txt.split(/\r?\n/).forEach(function(line){
    var m=line.match(/^\s*"?\s*(\d{1,2})\s*-\s*([A-Za-z]{3})/);
    if(m&&MON[m[2].toLowerCase()]!==undefined){cur=(m[1]*1)+'-'+MON[m[2].toLowerCase()];days[cur]=days[cur]||[];var after=line.replace(/^\s*"?\s*\d{1,2}\s*-\s*[A-Za-z]{3}/,'');var pi=after.indexOf('|');if(pi>=0){days[cur].area=after.slice(pi+1).trim();after=''}else{var fs=after.split('\t').slice(1).map(function(x){return x.replace(/^["\s]+|["\s]+$/g,'')}).filter(function(x){return x&&!/:|đang/i.test(x)});if(fs.length)days[cur].area=fs[0]}line=pi>=0?'':after.split('\t').slice(1).join('\t')}
    else if(cur===null)return;
    line.split('\t').forEach(function(f){f=f.replace(/^["\s]+|["\s]+$/g,'');if(f&&/:|đang/i.test(f))days[cur].push(f)})});
  return days}
function parseLine(s){
  s=s.replace(/^\s*\d+\s*[.)]\s*/,'').trim();
  s=s.replace(/^(NF|AF|ĐL|Đại lý|Trại)\s+/i,'');
  var i=s.search(/:| - /);if(i<0)return {ten:s,addr:'',vat:'',purpose:''};
  var name=s.slice(0,i).trim(),rest=s.slice(i).replace(/^\s*(:|-)\s*/,'');
  var addr='',m=rest.match(/^([^:,]+?)\s*(?:[:,]|\s-\s|-(?=\s*đang))\s*/);
  if(m&&!/đang/i.test(m[1])&&m[1].trim().split(/\s+/).length<=3){addr=m[1].trim();rest=rest.slice(m[0].length)}
  else{var m2=rest.match(/^(\S+(?:\s\S+)?)\s+(?=đang)/);if(m2&&m2[1].split(/\s+/).length<=2&&!/đang/i.test(m2[1])){addr=m2[1];rest=rest.slice(m2[0].length)}}
  var pm=rest.search(/mời|thăm|kiểm tra|hỗ trợ|trao đổi/i);
  var vat=pm>=0?rest.slice(0,pm):rest,purpose=pm>=0?rest.slice(pm):'';
  vat=vat.replace(/^\s*đang\s+(chăn|bán)\s*/i,'').replace(/[\s:,.\-]+$/,'');
  purpose=purpose.replace(/[\s.]+$/,'');if(/^đại lý$/i.test(addr))addr='';
  return {ten:name,addr:addr,vat:vat,purpose:purpose}}
function animal(s){var m=norm(s).match(/heo|nai|ga|vit|cut|bo/);return m?m[0]:''}
function findC(name,addr,vat){var n=norm(name),c=db.filter(function(x){return norm(x.ten)===n});
  if(addr){var aa=norm(addr);c=c.filter(function(x){var xa=norm(x.diachi);return xa&&(xa.indexOf(aa)>=0||aa.indexOf(xa)>=0)})}
  else{var an=animal(vat);c=c.filter(function(x){var b=animal(x.vatnuoi||x.quymo);return !an||!b||an===b})}
  return c[0]||null}
function planFor(dt){var days=parseWeek($('#week').value),ls2=days[dt.getDate()+'-'+dt.getMonth()]||[];
  return ls2.map(function(l){var p=parseLine(l),c=findC(p.ten,p.addr,p.vat),o=blank(true);
    o.ten=p.ten;o.diachi=p.addr;o.vatnuoi=p.vat;
    if(c){o.src=key(c);o.diachi=c.diachi||o.diachi;o.sdt=c.sdt;o.quymo=c.quymo;o.sanluong=c.sanluong;if(c.vatnuoi)o.vatnuoi=c.vatnuoi}
    if(p.purpose)o.mucdich=p.purpose;return o})}
function areaFor(dt){var days=parseWeek($('#week').value),a=days[dt.getDate()+'-'+dt.getMonth()];return a&&a.area||''}
function fillD(force){
  var has=rowsD.some(function(r){return r.ten.trim()})||$('#noteD').value.trim();
  if(has&&!force)return;
  var nd=next(),rows=planFor(nd),lbl=nd.getDate()+'/'+(nd.getMonth()+1);
  if(rows.length){if(force)$('#noteD').value='';rowsD=rows;render($('#rowsD'),rowsD,true);$('#weekHint').textContent='Đã điền '+rows.length+' khách cho ngày '+lbl+' từ kế hoạch tuần. Khách có trong dữ liệu đã tự có SĐT, quy mô… (nhãn cam = khách mới).'}
  else if(areaFor(nd)){$('#noteD').value=areaFor(nd);$('#weekHint').textContent='Ngày '+lbl+' không có khách trong kế hoạch tuần, đã điền ghi chú: '+areaFor(nd)}
  else $('#weekHint').textContent='Kế hoạch tuần chưa có khách nào cho ngày '+lbl+' (có thể là ngày nghỉ hoặc chưa dán kế hoạch). Bạn có thể ghi lý do vào ô Ghi chú.';
}
$('#fillD').onclick=function(){fillD(true)};
var wk=ls('bc_week');if(wk)$('#week').value=wk;
$('#week').addEventListener('input',function(){ls('bc_week',$('#week').value)});
$('#date').addEventListener('change',function(){fillD(false)});
/* Địa chỉ đã có tên tỉnh (vd Vĩnh Phúc) thì không tự thêm ". Thái Nguyên" */
var TINH=/(nguyên|vĩnh phúc|phú thọ|hà nội|bắc giang|bắc ninh|bắc kạn|tuyên quang|hà giang|lạng sơn|cao bằng|yên bái|lào cai|sơn la|điện biên|lai châu|hòa bình|hải dương|hưng yên|hải phòng|quảng ninh|thái bình|nam định|hà nam|ninh bình|thanh hóa|nghệ an|hà tĩnh)\s*\.?\s*$/i;
function addr(a){a=(a||'').trim();if(!a)return '';return TINH.test(a)?a:a+PROV}
function block(rows,plan,note){
  var o=[],k=0;
  rows.forEach(function(r){if(!r.ten.trim())return;k++;
    o.push(k+'. Họ tên Khách hàng: '+r.ten.trim());
    o.push('- Địa chỉ: '+addr(r.diachi));
    o.push('- SĐT: '+(r.sdt||''));
    o.push('- Số lượng vật nuôi thực tế: '+(r.vatnuoi||''));
    o.push('- Quy mô: '+(r.quymo||''));
    o.push('- Sản Lượng: '+(r.sanluong||''));
    o.push('- Mục đích: '+(r.mucdich||''));
    if(!plan)o.push('- kết quả: '+(r.ketqua||''))});
  (note||'').split(/\r?\n/).forEach(function(l){l=l.trim();if(l){k++;o.push(k+'. '+l)}});
  return o.join('\n')}
function saveCust(rows){
  rows.forEach(function(r){if(!r.ten.trim())return;
    var c={ten:r.ten.trim(),diachi:(r.diachi||'').replace(/\s*[.\-]?\s*Thái Nguyên\s*$/i,'').trim(),sdt:r.sdt||'',vatnuoi:r.vatnuoi||'',quymo:r.quymo||'',sanluong:r.sanluong||'',date:fmt(pd())};
    var k=key(c),sk=r.src||k;
    var old=null;db.forEach(function(x){if(key(x)===sk)old=x});
    if(old){['diachi','sdt','vatnuoi','quymo','sanluong'].forEach(function(f){if(!c[f])c[f]=old[f]||''});
      c.replaces=(old.replaces||[]).slice();
      if(key(old)!==k){c.replaces.push(key(old));custom=custom.filter(function(x){return key(x)!==key(old)})}}
    custom=custom.filter(function(x){return key(x)!==k});
    custom.push(c);r.src=k;rebuild()});
  ls('bc_custom',custom)}
function gen(){
  var d=fmt(pd()),nx=fmt(next());
  var L=['Dear Control Board!','Báo cáo làm việc ngày '+d,'A. Mục tiêu Sản lượng',
   '- Volume '+($('#vToday').value||'')+'/'+($('#vMtd').value||'')+'/'+($('#vTgt').value||''),
   '- Pigfeed:  '+$('#pig').value,'- New Agent: '+$('#agent').value,
   'B. Mục tiêu con giống (000/ 00000/000)',$('#giong').value.replace(/\s+$/,''),
   'C. Kết quả làm việc trong ngày ','Số tờ rơi (Today/MTD): '+$('#flyer').value,
   block(rowsC,false,$('#noteC').value),'D: Kế hoạch làm việc ngày',nx,block(rowsD,true,$('#noteD').value),'- Thanks .'];
  $('#out').value=L.filter(function(x){return x!==''}).join('\n');
  saveCust(rowsC.concat(rowsD));
  savePlan(nx);
  saveDraft();
  render($('#rowsC'),rowsC,false);render($('#rowsD'),rowsD,true);
  $('#msg').textContent='Đã tạo báo cáo. Khách mới đã được lưu để lần sau tự điền.';
}
$('#gen').onclick=gen;
$('#copy').onclick=function(){
  var ta=$('#out');if(!ta.value)gen();
  var done=function(){$('#msg').innerHTML='<span class="ok">Đã sao chép – dán vào Zalo/nhóm là xong.</span>'};
  var fb=function(){ta.focus();ta.select();try{document.execCommand('copy');done()}catch(e){$('#msg').textContent='Không tự sao chép được – hãy bấm giữ vào khung báo cáo, chọn tất cả rồi sao chép.'}};
  try{navigator.clipboard.writeText(ta.value).then(done,fb)}catch(e){fb()}
};

function named(r){return r.ten&&r.ten.trim()}
function getPlans(){return ls('bc_plans')||{}}
function savePlan(label){
  var rows=rowsD.filter(named).map(function(r){var o={};F.concat(['src']).forEach(function(f){o[f]=r[f]||''});return o}),note=$('#noteD').value.trim();
  if(!rows.length&&!note)return;
  var p=getPlans();p[label]={rows:rows,note:note};
  var ks=Object.keys(p);if(ks.length>40)ks.slice(0,ks.length-40).forEach(function(k){delete p[k]});
  ls('bc_plans',p)}
(function(){var o=ls('bc_lastplan');if(o&&o.date){var p=getPlans();if(!p[o.date]){p[o.date]={rows:o.rows||[],note:o.note||''};ls('bc_plans',p)}}})();
function dayPlan(dt){var p=getPlans()[fmt(dt)];
  if(p&&((p.rows&&p.rows.length)||p.note))return {rows:p.rows||[],note:p.note||'',from:'báo cáo bạn đã làm hôm trước'};
  var rows=planFor(dt);return {rows:rows,note:rows.length?'':areaFor(dt),from:'kế hoạch tuần'}}
function usedC(r){return rowsC.some(function(x){return named(x)&&norm(x.ten)===norm(r.ten)&&norm(x.diachi)===norm(r.diachi)})}
function addToC(r){var o=blank(false);F.forEach(function(f){if(r[f])o[f]=r[f]});o.ketqua='';if(r.src)o.src=r.src;
  if(rowsC.length===1&&!named(rowsC[0]))rowsC=[o];else rowsC.push(o);
  render($('#rowsC'),rowsC,false);renderPlanList();saveDraft()}
function addNoteC(n){var v=$('#noteC').value.trim();if(v.split(/\r?\n/).indexOf(n)<0)$('#noteC').value=v?v+'\n'+n:n;renderPlanList();saveDraft()}
function chip(txt,dis,fn){var b=document.createElement('button');b.type='button';b.className='chip';b.textContent=txt;b.disabled=dis;b.onclick=fn;return b}
function renderPlanList(){
  var box=$('#planList'),dt=pd(),P=dayPlan(dt),lbl=fmt(dt);box.textContent='';
  var any=P.rows.length||P.note;
  $('#planHint').textContent=any?('Kế hoạch ngày '+lbl+' (lấy từ '+P.from+'). Bấm từng khách để đưa vào kết quả.'):'Chưa có kế hoạch nào cho ngày '+lbl+'. Bạn có thể thêm khách ở bên dưới.';
  $('#loadPlan').style.display=P.rows.length?'':'none';
  P.rows.forEach(function(r){var u=usedC(r);box.appendChild(chip((u?'✓ ':'+ ')+r.ten+(r.diachi?' – '+r.diachi:''),u,function(){addToC(r)}))});
  if(P.note){var nu=$('#noteC').value.split(/\r?\n/).map(function(x){return x.trim()}).indexOf(P.note)>=0;box.appendChild(chip((nu?'✓ ':'+ ')+'Ghi chú: '+P.note,nu,function(){addNoteC(P.note)}))}}
$('#loadPlan').onclick=function(){var n=0,all=dayPlan(pd()).rows;all.forEach(function(r){if(!usedC(r)){addToC(r);n++}});
  $('#planHint').textContent=n?('Đã đưa '+n+' khách vào kết quả.'):(all.length?'Tất cả khách trong kế hoạch đã có trong kết quả bên dưới.':'Không có khách nào trong kế hoạch.')};
$('#date').addEventListener('change',renderPlanList);
function rollover(){
  var d2=ls('bc_draft'),today=$('#date').value;
  if(d2&&d2.date&&d2.date!==today){
    var q=d2.date.split('-'),dd=nextOf(new Date(+q[0],+q[1]-1,+q[2]));
    var pl=getPlans(),lab=fmt(dd);
    if(!pl[lab]){var rr=(d2.rowsD||[]).filter(named);if(rr.length||(d2.noteD||'').trim()){pl[lab]={rows:rr,note:(d2.noteD||'').trim()};ls('bc_plans',pl)}}
    rowsC=[blank(false)];rowsD=[blank(true)];
    ['noteC','noteD','out','vToday'].forEach(function(k){$('#'+k).value=''});
    render($('#rowsC'),rowsC,false);render($('#rowsD'),rowsD,true);
    var pr=dayPlan(pd()).rows;pr.forEach(function(r){if(!usedC(r))addToC(r)});
    saveDraft();
    if(pr.length)$('#msg').textContent='Đã tự đưa '+pr.length+' khách của kế hoạch hôm nay vào kết quả, chỉ cần điền kết quả.';
    return true}
  return false}
rollover();
renderPlanList();
function updCount(){$('#custCount').textContent=db.length}
updCount();
$('#custExport').onclick=function(){
  var data=JSON.stringify(db.map(function(c){var o={};['ten','diachi','sdt','vatnuoi','quymo','sanluong'].forEach(function(f){o[f]=c[f]||''});return o}),null,1);
  try{var b=new Blob([data],{type:'application/json'}),u=URL.createObjectURL(b),l=document.createElement('a');l.href=u;l.download='khach-bao-cao-ngay.json';document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},3000);$('#custMsg').textContent='Đã tạo file sao lưu '+db.length+' khách.'}
  catch(e){$('#custMsg').textContent='Không tải được file trên trình duyệt này.'}};
$('#custImportBtn').onclick=function(){$('#custFile').click()};
$('#custFile').addEventListener('change',function(){
  var f=this.files&&this.files[0];if(!f)return;var inp=this;
  var rd=new FileReader();
  rd.onload=function(){try{
    var arr=JSON.parse(rd.result);if(!Array.isArray(arr))throw 0;var n=0;
    arr.forEach(function(c){if(!c||!String(c.ten||'').trim())return;
      var o={ten:String(c.ten).trim(),diachi:String(c.diachi||'').trim(),sdt:String(c.sdt||'').trim(),vatnuoi:String(c.vatnuoi||''),quymo:String(c.quymo||''),sanluong:String(c.sanluong||''),date:''};
      var k=key(o);custom=custom.filter(function(x){return key(x)!==k});custom.push(o);n++});
    ls('bc_custom',custom);rebuild();updCount();
    $('#custMsg').textContent='Đã nhập '+n+' khách.';
    render($('#rowsC'),rowsC,false);render($('#rowsD'),rowsD,true);renderPlanList()
  }catch(e){$('#custMsg').textContent='File không đúng định dạng.'}inp.value=''};
  rd.readAsText(f)});
if(!$('#week').value.trim())$('#wkd').open=true;

fillD(false);
window.addEventListener('beforeunload',saveDraft);window.addEventListener('pagehide',saveDraft);
sr.addEventListener('input',function(){dirty=true;clearTimeout(timer);timer=setTimeout(saveDraft,600)});

/* ---- Đồng bộ theo tài khoản: mỗi mục lấy bản mới hơn; danh sách khách và kế hoạch được gộp ---- */
var dirty=false,busy=false,syncT=null,msgEl=document.createElement('div');
msgEl.style.cssText='font-size:12px;color:#667085;margin:0 0 8px';msgEl.textContent='Báo cáo ngày · bản 8';
(function(){var w=sr.querySelector('.wrap');if(w)w.insertBefore(msgEl,w.firstChild)})();
var VER=' · bản 8';
function setMsg(t){msgEl.textContent=t+VER}
function gate(){return window.farmPriceGate&&window.farmPriceGate.gameRpc}
function schedSync(){clearTimeout(syncT);syncT=setTimeout(syncNow,2500)}
function adopt(k,c){try{localStorage.setItem(PFX+k,JSON.stringify(c.v))}catch(e){}setT(k,c.t)}
function mergeVal(k,a,b,ta,tb){
  var base=tb>ta?a:b,over=tb>ta?b:a,out;
  if(k==='bc_custom'){var m={};(base||[]).concat(over||[]).forEach(function(c){m[key(c)]=c});out=Object.keys(m).map(function(x){return m[x]})}
  else{out={};Object.keys(base||{}).forEach(function(x){out[x]=base[x]});Object.keys(over||{}).forEach(function(x){out[x]=over[x]});
    var ks=Object.keys(out);if(ks.length>40)ks.slice(0,ks.length-40).forEach(function(x){delete out[x]})}
  return out}
function reloadUI(){
  custom=ls('bc_custom')||[];rebuild();updCount();
  var w2=ls('bc_week');if(w2&&$('#week').value!==w2)$('#week').value=w2;
  if(!dirty){var d2=ls('bc_draft');
    if(d2){rowsC=d2.rowsC||[];rowsD=d2.rowsD||[];if(d2.v){$('#vToday').value=d2.v[0]||'';$('#vMtd').value=d2.v[1]||'';$('#vTgt').value=d2.v[2]||''}
      ['flyer','pig','agent','giong'].forEach(function(k){if(d2[k])$('#'+k).value=d2[k]});
      ['noteC','noteD'].forEach(function(k){$('#'+k).value=d2[k]||''})}
    if(!rowsC.length)rowsC=[blank(false)];if(!rowsD.length)rowsD=[blank(true)];
    render($('#rowsC'),rowsC,false);render($('#rowsD'),rowsD,true);
    rollover()}
  renderPlanList()}
function syncNow(){
  if(busy||!gate())return;busy=true;
  gate()('farmcalc_bcn_get',{}).then(function(res){
    var cloud=(res&&res.data)||{},tm=tmap(),out={},need=false,changed=false;
    SK.forEach(function(k){
      var raw=localStorage.getItem(PFX+k),lv=null;try{lv=raw?JSON.parse(raw):null}catch(e){}
      var lt=tm[k]||(lv!=null?1:0),c=cloud[k];
      if(!c||c.v==null){if(lv!=null){var t=lt>1?lt:Date.now();out[k]={v:lv,t:t};setT(k,t);need=true}return}
      if(lv==null){adopt(k,c);out[k]=c;changed=true;return}
      if(k==='bc_custom'||k==='bc_plans'){
        var mg=mergeVal(k,lv,c.v,lt,c.t),sm=JSON.stringify(mg),t2=Math.max(lt,c.t);
        if(sm!==JSON.stringify(c.v)){t2=Date.now();need=true}
        if(sm!==JSON.stringify(lv)){adopt(k,{v:mg,t:t2});changed=true}else setT(k,t2);
        out[k]={v:mg,t:t2};return}
      if(c.t>lt){if(k==='bc_draft'&&dirty){var t3=Date.now();out[k]={v:lv,t:t3};setT(k,t3);need=true;return}adopt(k,c);out[k]=c;changed=true}
      else if(lt>c.t){out[k]={v:lv,t:lt};need=true}
      else out[k]=c});
    var p=need?gate()('farmcalc_bcn_save',{p_data:out}):Promise.resolve();
    return p.then(function(){if(changed)reloadUI();var d=new Date();setMsg('☁ Đã đồng bộ theo tài khoản · '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2))})
  }).catch(function(e){var m=String((e&&e.message)||e||'');setMsg(/not_logged_in|không|login/i.test(m)?'☁ Chưa đồng bộ: cần đăng nhập tài khoản.':'☁ Chưa đồng bộ được (dữ liệu vẫn lưu trên máy này).')}).then(function(){busy=false})}
function todayStr(){return ymd(workDay(new Date()))}
function newDayCheck(){var ts=todayStr();
  if(ts!==prevDay&&$('#date').value===prevDay){saveDraft();prevDay=ts;$('#date').value=ts;upNext();rollover();fillD(false);renderPlanList()}}
document.addEventListener('visibilitychange',function(){if(!document.hidden){newDayCheck();syncNow()}});
window.addEventListener('focus',newDayCheck);
setTimeout(syncNow,1200);setTimeout(syncNow,6000);

  }
  window.FarmBaoCaoNgay = { mount: mount };
})();

/* Công cụ: Giấy ủy quyền nhận chiết khấu.
   - Tờ giấy dựng lại đúng biểu mẫu Word gốc (khổ Letter). Chạm vào chỗ chấm chấm để điền.
   - Điền 1 lần, lưu lại theo tên khách tự đặt; danh sách ở cuối trang, mở gần nhất nằm trên cùng.
   - Chữ ký: chụp ảnh (tự tách nền) hoặc ký tay, kéo / xoay / co giãn, lưu cùng giấy.
   - Xuất ảnh PNG để gửi Zalo. Dữ liệu khách chỉ lưu trên máy này (localStorage). */
(function () {
  function uqMake(CFG) {
  'use strict';
  var KM = CFG.type === 'km';
  var KEY = KM ? 'farmcalc-uyquyen-km-v1' : 'farmcalc-uyquyen-v2';
  var FW = 200, FH = 62; // khung chữ ký trên tờ giấy (px)
  var TPL = (KM ? window.UQ_TPL_KM : window.UQ_TPL) || { company: 'Công ty ...', short: '', code: '', ver: '', verDate: '', logo: '' };

  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) for (var k in props) {
      if (k === 'class') el.className = props[k];
      else if (k === 'text') el.textContent = props[k];
      else if (k === 'style') el.style.cssText = props[k];
      else if (k.slice(0, 2) === 'on') el[k] = props[k];
      else el.setAttribute(k, props[k]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var uid = function () { return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dmy(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : (s || ''); }
  function fmtTime(ts) { var d = new Date(ts); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  var toastEl;
  function toast(t) { if (!toastEl) { toastEl = h('div', { class: 'uq-toast' }); document.body.append(toastEl); } toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('on'); }, 2600); }
  var money = function (n) { return Math.round(n).toLocaleString('vi-VN'); };


  /* ---------- dữ liệu ---------- */
  function load() {
    var d = { docs: [], draft: null, del: {} };
    try { var x = JSON.parse(localStorage.getItem(KEY) || '{}'); if (x && typeof x === 'object') { d.docs = Array.isArray(x.docs) ? x.docs : []; d.draft = x.draft || null; d.del = (x.del && typeof x.del === 'object') ? x.del : {}; } } catch (e) {}
    return d;
  }
  var D = load();
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(D)); if (!inSync) schedSync(); return true; } catch (e) { toast('Không lưu được (bộ nhớ máy đầy?)'); return false; } }
  function newDoc(base) { return { id: uid(), name: '', vals: base ? Object.assign({}, base.vals) : {}, sig: base && base.sig ? Object.assign({}, base.sig) : null, created: Date.now(), opened: Date.now() }; }
  var cur = D.draft || (D.docs.length ? D.docs.slice().sort(function (a, b) { return b.opened - a.opened; })[0] : newDoc());
  var sig = cur.sig || null;
  function isSaved(d) { return D.docs.indexOf(d) >= 0; }
  function touchCur() { // lưu thay đổi của giấy đang mở
    cur.sig = sig;
    if (isSaved(cur)) { cur.upd = Date.now(); D.draft = null; } else { D.draft = cur; }
    persist();
  }
  function saveSig() { touchCur(); }
  function openDoc(d) {
    cur = d; d.opened = Date.now(); d.vals.date = todayStr(); sig = d.sig || null;
    D.draft = isSaved(d) ? null : d; persist(); redraw();
  }
  cur.vals.date = todayStr();
  if (isSaved(cur)) { cur.opened = Date.now(); persist(); }
  var DIG = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function three(n, full) {
    var tr = Math.floor(n / 100), ch = Math.floor((n % 100) / 10), dv = n % 10, s = [];
    if (tr > 0 || full) s.push(DIG[tr] + ' trăm');
    if (ch > 1) { s.push(DIG[ch] + ' mươi'); if (dv === 1) s.push('mốt'); else if (dv === 5) s.push('lăm'); else if (dv > 0) s.push(DIG[dv]); }
    else if (ch === 1) { s.push('mười'); if (dv === 5) s.push('lăm'); else if (dv > 0) s.push(DIG[dv]); }
    else if (dv > 0) { if (tr > 0 || full) s.push('lẻ'); s.push(DIG[dv]); }
    return s.join(' ');
  }
  function words(n) {
    n = Math.floor(Number(n));
    if (!isFinite(n) || n <= 0) return '';
    var units = ['', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ', ' triệu tỷ'], parts = [], i = 0;
    while (n > 0 && i < units.length) { var g = n % 1000; n = Math.floor(n / 1000); if (g > 0) parts.unshift(three(g, n > 0) + units[i]); i++; }
    var t = parts.join(' ').replace(/\s+/g, ' ').trim();
    return t.charAt(0).toLocaleUpperCase('vi') + t.slice(1) + ' đồng';
  }
  var money = function (n) { return Math.round(n).toLocaleString('vi-VN'); };


  /* ---------- các chỗ trống trên tờ giấy ---------- */
  var FIELDS = [
    ['name', 'Họ tên Ông/Bà (chủ đại lý)'], ['code', 'Mã số mua hàng', 'tel'], ['role', 'Chức vụ (ví dụ: Chủ đại lý)'], ['address', 'Địa chỉ'],
    ['cccd', 'Số CMND/CCCD', 'tel'], ['cccdDate', 'Cấp ngày (ví dụ 12/06/2021)'], ['phone', 'Số điện thoại', 'tel'],
    ['dName', 'Họ tên người được ủy quyền'], ['plate', 'Biển số xe'], ['dAddress', 'Địa chỉ người được ủy quyền'],
    ['dCccd', 'Số CMND/CCCD người được ủy quyền', 'tel'], ['dCccdDate', 'Cấp ngày (người được ủy quyền)'],
    ['month', 'Nhận tiền chiết khấu tháng', 'month'], ['amount', 'Số tiền (đồng)', 'money'], ['words', 'Bằng chữ (tự viết khi nhập số tiền, sửa được)'],
    ['date', 'Ngày làm giấy (tự lấy hôm nay)', 'date']
  ];
  var FIELDS_KM = [
    ['name', 'Họ tên Ông/Bà (chủ đại lý)'], ['code', 'Mã số mua hàng', 'tel'], ['address', 'Địa chỉ'],
    ['cccd', 'Số CMND/CCCD', 'tel'], ['cccdDate', 'Cấp ngày (ví dụ 12/06/2021)'], ['phone', 'Số điện thoại', 'tel'],
    ['dName', 'Họ tên người được ủy quyền'], ['plate', 'Biển số xe'], ['dAddress', 'Địa chỉ người được ủy quyền'],
    ['dCccd', 'Số CMND/CCCD người được ủy quyền', 'tel'], ['dCccdDate', 'Cấp ngày (người được ủy quyền)'],
    ['month', 'Tổng số hàng khuyến mại trong tháng', 'month'], ['@rows'], ['sigName', 'Họ tên dưới chữ ký (để trống = lấy tên chủ đại lý)'],
    ['date', 'Ngày làm giấy (tự lấy hôm nay)', 'date']
  ];
  function nRows() { return Math.max(2, Number(cur.vals.np) || 2); }
  function getFields() {
    if (!KM) return FIELDS;
    var out = [];
    FIELDS_KM.forEach(function (f) { if (f[0] === '@rows') { for (var i = 0; i < nRows(); i++) { out.push(['pc' + i, 'Mã sản phẩm (dòng ' + (i + 1) + ')']); out.push(['pq' + i, 'Số lượng (dòng ' + (i + 1) + ')']); } } else out.push(f); });
    return out;
  }
  function fdef(k) { var l = getFields().filter(function (f) { return f[0] === k; })[0]; return l || [k, k]; }
  /* Tháng chiết khấu/khuyến mại tự lấy là THÁNG TRƯỚC của ngày làm giấy (gửi tháng 12 thì ghi tháng 11; gửi tháng 1 thì ghi tháng 12 năm trước).
     Người dùng tự sửa tháng thì giữ theo ý họ (monMan); bấm "Xóa trống" ở ô tháng để quay lại tự động. */
  function autoMon() {
    var p = (cur.vals.date || todayStr()).split('-'), y = Number(p[0]), m = Number(p[1]) - 1;
    if (m < 1) { m = 12; y--; }
    return m + '.' + y;
  }
  function curMon() { return cur.vals.monMan && cur.vals.month ? String(cur.vals.month) : autoMon(); }
  var AUTO_WORDS = /^toàn bộ tiền chiết khấu tháng\s*\d{1,2}(\.\d{4})?$/i;
  function val(k) {
    var v = (cur.vals[k] || '').toString().trim();
    if (k === 'month') return curMon();
    if (k === 'words' && !KM) {
      var noAmt = !(cur.vals.amount || '').toString().trim();
      if ((!v && noAmt) || AUTO_WORDS.test(v)) return 'Toàn bộ tiền chiết khấu tháng ' + curMon().split('.')[0];
    }
    return v;
  }
  function bl(k, dots, text) {
    var v = val(k), s = h('span', { class: 'uq-b' + (v ? ' on' : ''), 'data-k': k });
    s.textContent = v ? (text != null ? text : v) : dots; return s;
  }
  function P(cls, parts) { var p = h('p', { class: cls || '' }); (parts || []).forEach(function (x) { p.append(x && x.nodeType ? x : document.createTextNode(x)); }); return p; }
  function B(x) { var b = h('b'); b.append(x && x.nodeType ? x : document.createTextNode(x)); return b; }
  function head(num, cls, text) { return h('p', { class: 'uq-h ' + cls }, h('span', { class: 'uq-n', text: num }), h('b', { text: text })); }
  function sigNode() { var fr = h('div', { class: 'uq-sigframe', 'data-k': '_sig' }); if (exportMark) fr.style.background = '#ff00ff'; if (sig) fr.append(sigImg(sig, 1)); return fr; }
  function baseSize(s) { var r = Math.min(160 / s.w, 56 / s.h); return { w: s.w * r, h: s.h * r }; }
  function sigImg(s, k) {
    var b = baseSize(s), im = h('img', { src: s.src, alt: 'Chữ ký', draggable: 'false' });
    im.style.cssText = 'position:absolute;left:50%;top:50%;width:' + (b.w * s.scale * k) + 'px;height:' + (b.h * s.scale * k) + 'px;margin:0;max-width:none;pointer-events:none;' +
      'transform:translate(calc(-50% + ' + (s.x * k) + 'px),calc(-50% + ' + (s.y * k) + 'px)) rotate(' + s.rot + 'deg)';
    return im;
  }
  var DOTS = {"name1": "……………………", "code": "………………………..", "name2": "…………………….", "role": "………………..", "address": "……………………………", "cccd": "……………….", "cccdDate": "…………………….", "phone": "………………….", "dName": "……………………….", "plate": "………….", "dAddress": "…………………….", "dCccd": "……………..", "dCccdDate": "……………….", "month": "……………..", "amount": "……………", "words": "…………………………………..", "dateFrom": "……………………."};

  function buildSheet() { return KM ? buildSheetKM() : buildSheetCK(); }
  function buildSheetCK() {
    var dt = (val('date') || todayStr()).split('-'), dv = val('date');
    var dateTxt = dv ? 'ngày ' + dt[2] + ' tháng ' + dt[1] + ' năm ' + dt[0] : 'ngày  .. tháng … năm …';
    var mon = val('month'), amt = val('amount');
    var sheet = h('div', { class: 'uq-sheet' });
    var left = h('td', { class: 'uq-hl', rowspan: '3' }, TPL.logo ? h('img', { src: TPL.logo, alt: '' }) : h('div', { class: 'uq-nologo' }), h('p', { class: 'uq-hc', text: TPL.company.toLocaleUpperCase('vi') }));
    function row(a, b2, first) { var tr = h('tr'); if (first) tr.append(left); tr.append(h('td', { class: 'uq-hb', text: a }), h('td', { class: 'uq-hb', text: b2 })); return tr; }
    sheet.append(h('table', { class: 'uq-head' }, row('Mã hiệu', TPL.code, true), row('Lần BH', TPL.ver), row('Ngày BH', TPL.verDate)));
    sheet.append(h('p', { class: 'uq-gap' }));
    sheet.append(h('p', { class: 'uq-title', text: 'GIẤY ỦY QUYỀN NHẬN CHIẾT KHẤU' }));
    sheet.append(P('uq-i uq-a4', ['Căn cứ chức năng nhiệm vụ và quyền hạn của Ông/Bà ', B(bl('name', DOTS.name1))]));
    sheet.append(P('uq-i uq-a4', ['Có mã số mua hàng tại Công ty ' + TPL.short + ' là: ', bl('code', DOTS.code)]));
    sheet.append(P('uq-a8 uq-pre', ['Hôm nay, ', bl('date', 'ngày  .. tháng … năm …', dateTxt), ', chúng tôi tiến hành thực hiện ủy quyền giải quyết công việc như sau:']));
    sheet.append(h('p', { class: 'uq-h uq-h1' }, h('span', { class: 'uq-n uq-n1', text: 'I.' }), h('b', { text: 'BÊN ỦY QUYỀN' })));
    sheet.append(P('uq-a3 uq-pre', ['Họ tên: Ông/Bà ', bl('name', DOTS.name2), '  ', h('span', { class: 'uq-tab' }), 'Chức vụ: ', bl('role', DOTS.role)]));
    sheet.append(P('uq-a3', ['Địa chỉ: ', bl('address', DOTS.address)]));
    sheet.append(P('uq-a3 uq-pre', ['Số CMND: ', bl('cccd', DOTS.cccd), ' cấp ngày ', bl('cccdDate', DOTS.cccdDate), ' nơi cấp Cục Cảnh Sát']));
    sheet.append(P('uq-a3', ['Số Điện thoại: ', bl('phone', DOTS.phone)]));
    sheet.append(h('p', { class: 'uq-h uq-h2' }, h('span', { class: 'uq-n uq-n1', text: 'II.' }), h('b', { text: 'BÊN ĐƯỢC ỦY QUYỀN' })));
    sheet.append(P('uq-a3 uq-pre', ['Người được ủy quyền : Ông/Bà ', bl('dName', DOTS.dName), '  Chức vụ:  lái xe      ', bl('plate', DOTS.plate)]));
    sheet.append(P('uq-a3', ['Địa chỉ: ', bl('dAddress', DOTS.dAddress)]));
    sheet.append(P('uq-a3 uq-pre', ['Số CMND: ', bl('dCccd', DOTS.dCccd), '   cấp ngày ', bl('dCccdDate', DOTS.dCccdDate), ' nơi cấp Cục Cảnh Sát']));
    sheet.append(h('p', { class: 'uq-h uq-h2' }, h('span', { class: 'uq-n uq-n1', text: 'III.' }), h('b', { text: 'NỘI DUNG ỦY QUYỀN' })));
    sheet.append(head('1.', 'uq-hn uq-hn1', 'Ủy quyền giải quyết công việc'));
    sheet.append(P('uq-l15 uq-a4', ['Bên được ủy quyền sẽ thay mặt cho bên ủy quyền thực hiện một số công việc trong phạm vi hợp đồng mua bán giữa Công ty TNHH Japfa Comfeed Việt Nam và Đại lý như sau:']));
    sheet.append(P('uq-l15 uq-a4', ['- Nộp tiền và Ký giấy nộp tiền (nếu có).']));
    sheet.append(P('uq-l15', ['- Nhận hàng hóa cũng như trách nhiệm kiểm tra hàng hóa (thức ăn chăn nuôi và nhận chiết khấu bằng hàng hóa là thức ăn chăn nuôi ) tại kho của Công ty TNHH Japfa Comfeed Việt Nam.']));
    sheet.append(P('uq-l15 uq-pre', ['- Nhận tiền chiết khấu tháng ', bl('month', DOTS.month), ' Số tiền: ', bl('amount', DOTS.amount, amt ? money(Number(amt)) + ' đồng' : '')]));
    sheet.append(P('uq-l15 uq-pre', ['(Bằng chữ: ', bl('words', DOTS.words), ' )']));
    sheet.append(P('uq-l15', ['- Ký nhận vào bên mua hàng trên phiếu xuất kho, hóa đơn giá trị gia tăng tương ứng với việc xác nhận trách nhiệm đã nhận đầy đủ hàng hóa cũng như hóa đơn tài chính liên 2 giao cho người mua. ']));
    sheet.append(head('2.', 'uq-hn uq-hn2', 'Trách nhiệm của người được ủy quyền'));
    sheet.append(P('uq-l115 uq-a3', ['- Thay mặt cho người ủy quyền giải quyết công việc trong phạm vi được ủy quyền ghi tại điểm 1 nêu trên. ']));
    sheet.append(P('uq-l115 uq-a3', ['- Chịu trách nhiệm pháp lý về các công việc được ủy quyền trong suốt thời gian được ủy quyền hoặc đến khi có Ủy quyền khác thay thế.']));
    sheet.append(head('3.', 'uq-hn uq-hn3', 'Thời hạn ủy quyền'));
    sheet.append(P('uq-l115 uq-a3', ['- Giấy ủy quyền này có hiệu lưc trong vòng 01 ngày, kể từ ngày ', bl('date', DOTS.dateFrom, dv ? dmy(dv) : ''), ' Trường hợp Giấy ủy quyền này đang có hiệu lực nhưng Bên Được Ủy Quyền có sự thay đổi về : họ tên người lái xe, biển số xe,.. thì Bên Ủy Quyền sẽ bổ sung Giấy Ủy Quyền khác cho phù hợp.']));
    sheet.append(h('div', { class: 'uq-signblk' }, h('p', { class: 'uq-signtitle', text: 'Bên ủy quyền' }), sigNode()));
    return sheet;
  }


  var DK = { name: '…………..', code: '…………', name2: '……………..', address: '………………………………………..', cccd: '………………….', cccdDate: '……………….', phone: '………………….', dName: '…………………', plate: '………………..', dAddress: '………………………….', dCccd: '………………………', dCccdDate: '………………….', month: '……', pc0: '…………', pq0: '…………', pc1: '………….', pq1: '…………..', dateFrom: '…………….', sig: '…..……………….' };
  function buildSheetKM() {
    var dv = val('date'), dt = (dv || todayStr()).split('-');
    var dateTxt = dv ? 'ngày ' + dt[2] + ' tháng ' + dt[1] + ' năm ' + dt[0] : 'ngày …..  tháng ….  năm …..';
    var sheet = h('div', { class: 'uq-sheet uq-km' });
    var left = h('td', { class: 'uq-hl', rowspan: '3' }, TPL.logo ? h('img', { src: TPL.logo, alt: '' }) : h('div', { class: 'uq-nologo' }), h('p', { class: 'uq-hc', text: TPL.company.toLocaleUpperCase('vi') }));
    function row(a, b2, first) { var tr = h('tr'); if (first) tr.append(left); tr.append(h('td', { class: 'uq-hb', text: a }), h('td', { class: 'uq-hb', text: b2 })); return tr; }
    sheet.append(h('table', { class: 'uq-head' }, row('Mã hiệu', TPL.code, true), row('Lần BH', TPL.ver), row('Ngày BH', TPL.verDate)));
    sheet.append(h('p', { class: 'uq-gap' }));
    sheet.append(h('p', { class: 'uq-title', text: 'GIẤY ỦY QUYỀN NHẬN KHUYẾN MẠI' }));
    sheet.append(P('uq-i uq-a4', ['Căn cứ chức năng nhiệm vụ và quyền hạn của Ông/Bà: ', B(bl('name', DK.name))]));
    sheet.append(P('uq-i uq-a4', ['Có mã số mua hàng tại Công ty ' + TPL.short + ' là: ', bl('code', DK.code)]));
    sheet.append(P('uq-a8 uq-pre', ['Hôm nay, ', bl('date', 'ngày …..  tháng ….  năm …..', dateTxt), ' chúng tôi tiến hành thực hiện ủy quyền giải quyết công việc như sau:']));
    sheet.append(h('p', { class: 'uq-h uq-h1' }, h('span', { class: 'uq-n uq-n1', text: 'I.' }), h('b', { text: 'BÊN ỦY QUYỀN' })));
    sheet.append(P('uq-a3 uq-pre', [h('span', { class: 'uq-tabs' }, 'Họ tên: Ông/Bà: ', bl('name', DK.name2)), 'Chức vụ: Chủ đại lý ']));
    sheet.append(P('uq-a3', ['Địa chỉ: ', bl('address', DK.address)]));
    sheet.append(P('uq-a3 uq-pre', ['Số CMND: ', bl('cccd', DK.cccd), '    cấp ngày ', bl('cccdDate', DK.cccdDate), '   nơi cấp Cục Cảnh Sát']));
    sheet.append(P('uq-a3', ['Số Điện thoại: ', bl('phone', DK.phone)]));
    sheet.append(h('p', { class: 'uq-h uq-h2' }, h('span', { class: 'uq-n uq-n1', text: 'II.' }), h('b', { text: 'BÊN ĐƯỢC ỦY QUYỀN' })));
    sheet.append(P('uq-a3 uq-pre uq-big', ['Người được ủy quyền : Ông/Bà ', bl('dName', DK.dName), '   Chức vụ:  lái xe      ', bl('plate', DK.plate)]));
    sheet.append(P('uq-a3 uq-big', ['Địa chỉ: ', bl('dAddress', DK.dAddress)]));
    sheet.append(P('uq-a3 uq-pre uq-big', ['Số CMND: ', bl('dCccd', DK.dCccd), ' cấp ngày ', bl('dCccdDate', DK.dCccdDate), '  nơi cấp Cục Cảnh Sát']));
    sheet.append(h('p', { class: 'uq-h uq-h2' }, h('span', { class: 'uq-n uq-n1', text: 'III.' }), h('b', { text: 'NỘI DUNG ỦY QUYỀN' })));
    sheet.append(head('1.', 'uq-hn uq-hn1', 'Ủy quyền giải quyết công việc'));
    sheet.append(P('uq-l15 uq-a4', ['Bên được ủy quyền sẽ thay mặt cho bên ủy quyền thực hiện một số công việc trong phạm vi hợp đồng mua bán giữa Công ty TNHH Japfa Comfeed Việt Nam và Đại lý như sau:']));
    sheet.append(P('uq-l15', ['- Nộp tiền và Ký giấy nộp tiền (nếu có).']));
    sheet.append(P('uq-l15', ['- Nhận hàng hóa cũng như trách nhiệm kiểm tra hàng hóa (thức ăn chăn nuôi và nhận hàng khuyến mại là thức ăn chăn nuôi) tại kho của Công ty TNHH Japfa Comfeed Việt Nam.']));
    sheet.append(P('uq-l15', ['- Tổng số hàng khuyến mại trong tháng ', bl('month', DK.month)]));
    for (var i = 0; i < nRows(); i++) {
      var d1 = i === 0 ? ['…………', '…………'] : i === 1 ? ['………….', '…………..'] : ['………….', '…………..'];
      sheet.append(P('uq-l15 uq-pre uq-prod', ['+ Mã sản phẩm: ', bl('pc' + i, d1[0]), '  - Số lượng: ', bl('pq' + i, d1[1])]));
    }
    sheet.append(P('uq-l15', ['- Ký nhận vào bên mua hàng trên phiếu xuất kho, hóa đơn khuyến mại tương ứng với việc xác nhận trách nhiệm đã nhận đầy đủ hàng hóa cũng như hóa đơn tài chính liên 2 giao cho người mua. ']));
    sheet.append(head('2.', 'uq-hn uq-hn2', 'Trách nhiệm của người được ủy quyền'));
    sheet.append(P('uq-l115 uq-a3', ['- Thay mặt cho người ủy quyền giải quyết công việc trong phạm vi được ủy quyền ghi tại điểm 1 nêu trên. ']));
    sheet.append(P('uq-l115 uq-a3', ['- Chịu trách nhiệm pháp lý về các công việc được ủy quyền trong suốt thời gian được ủy quyền hoặc khi có Ủy quyền khác thay thế.']));
    sheet.append(head('3.', 'uq-hn uq-hn3', 'Thời hạn ủy quyền'));
    sheet.append(P('uq-l115 uq-a3 uq-pre', ['- Giấy ủy quyền này có hiệu lưc trong vòng 01  ngày, kể từ ngày ', bl('date', DK.dateFrom, dv ? dmy(dv) : ''), ' Trường hợp Giấy ủy quyền này đang có hiệu lực nhưng Bên Được Ủy Quyền có sự thay đổi về : họ tên người lái xe, biển số xe,.. thì Bên Ủy Quyền sẽ bổ sung Giấy Ủy Quyền khác cho phù hợp.']));
    var sn = val('sigName') || val('name'), nm = h('span', { class: 'uq-b' + (sn ? ' on' : ''), 'data-k': 'sigName' }); nm.textContent = sn || DK.sig;
    sheet.append(h('div', { class: 'uq-signblk' }, h('p', { class: 'uq-signtitle', text: 'Bên ủy quyền' }), sigNode(), h('p', { class: 'uq-signname', style: 'font-size:16px' }, nm)));
    return sheet;
  }

  var SHEET_CSS = [
    '.uq-sheet,.uq-sheet *{box-sizing:border-box}.uq-sheet{width:816px;min-height:1056px;background:#fff;padding:30px 66px 19px 78px;font-family:"Times New Roman",Times,serif;font-size:14.667px;line-height:1.24;color:#000;position:relative}',
    '.uq-sheet,.uq-sheet *{color:#000!important;font-family:"Times New Roman",Times,serif!important;letter-spacing:0!important;text-decoration:none!important;background:none}.uq-sheet p{margin:0;padding:0}.uq-sheet .uq-pre{white-space:pre-wrap}',
    '.uq-head{border-collapse:collapse;table-layout:fixed;width:628px;margin-left:7px}.uq-head td{padding:0 7px;vertical-align:top;font-size:12.67px;line-height:1.332;height:27.5px}.uq-head td.uq-hb{border:1px solid #000;width:86px}.uq-head td.uq-hb+td.uq-hb{width:140px}',
    '.uq-hl{width:402px;border:0!important;padding:0 7px!important}.uq-hl img{display:block;width:79px;height:auto;margin-top:1px}.uq-nologo{height:30px}.uq-sheet .uq-hc{font-size:13.33px;line-height:1.332;margin-top:11px}',
    '.uq-sheet .uq-gap{height:7px;font-size:5px;margin-bottom:8.5px}.uq-sheet .uq-title{text-align:center;font-weight:700;font-size:20px;line-height:1.332;margin-bottom:8.2px}',
    '.uq-sheet .uq-i{font-style:italic}.uq-sheet .uq-a3{margin-bottom:4px}.uq-sheet .uq-a4{margin-bottom:5.3px}.uq-sheet .uq-a8{margin-bottom:10.7px}',
    '.uq-sheet .uq-l15{line-height:1.724}.uq-sheet .uq-l115{line-height:1.3215}',
    '.uq-h{display:flex;align-items:baseline}.uq-h b{font-size:14.667px}.uq-sheet .uq-h1{margin-bottom:8px;line-height:1.15}.uq-sheet .uq-h2{margin-top:8px;margin-bottom:8px;line-height:1.15}',
    '.uq-n{display:inline-block;width:48px;font-size:16px;font-weight:400}.uq-h .uq-n1{width:28px;font-size:14.667px;font-weight:700}',
    '.uq-sheet .uq-hn{line-height:1.724;margin-bottom:3.5px}.uq-sheet .uq-hn1{margin-top:8px}.uq-sheet .uq-hn2{margin-bottom:6px}.uq-sheet .uq-hn3{margin-bottom:6px}',
    '.uq-tab{display:inline-block;width:22px}',
    '.uq-sheet .uq-signtitle{font-weight:700;font-size:16px;line-height:1.3;margin:4px 0 0 428px}',
    '.uq-km{font-size:13.333px;padding-bottom:36px}.uq-km .uq-title{font-size:21.33px}.uq-km .uq-h b{font-size:13.333px}.uq-km .uq-h .uq-n1{font-size:13.333px}.uq-km .uq-n{font-size:13.333px;font-weight:700;width:29px}',
    '.uq-km .uq-big{font-size:14.667px}.uq-km .uq-prod{margin-left:48px}.uq-km .uq-tabs{display:inline-block;min-width:287px}',
    '.uq-sheet.uq-km .uq-hn1{margin-bottom:0}.uq-sheet.uq-km .uq-hn2,.uq-sheet.uq-km .uq-hn3{margin-bottom:2px}.uq-km .uq-signtitle{margin-left:384px;margin-top:6px}.uq-km .uq-sigframe{margin:2px 0 0 405px;height:58px}.uq-km .uq-signname{margin:6px 0 0 373px}',
    '.uq-sheet .uq-signblk{width:300px;margin:4px 0 0 325px;text-align:center}.uq-sheet.uq-km .uq-signblk{margin:6px 0 0 281px}.uq-sheet .uq-signblk .uq-signtitle{margin:0}.uq-sheet .uq-signblk .uq-sigframe{margin:2px auto 0;overflow:hidden}.uq-sheet .uq-signblk .uq-signname{margin:6px 0 0}.uq-sigedit{overflow:hidden}',
    '.uq-sigframe{position:relative;width:200px;height:62px;margin:0 0 0 453px}.uq-sigedit{margin:0;border:2px dashed #df2637;background:#fff}'
  ].join('');
  var UI_CSS = [
    '.uq{display:grid;gap:12px}.uq-card{background:#fff;border:1px solid #e3e6ea;border-radius:14px;padding:14px;display:grid;gap:9px}.uq-card h3{margin:0;font-size:1rem}',
    '.uq input,.uq-box input,.uq-box select{font:inherit;padding:10px 11px;border:1px solid #c5ccd3;border-radius:10px;width:100%;background:#fff}',
    '.uq-lab{display:grid;gap:4px;font-size:.84rem;font-weight:650;color:#37424c}.uq-lab input[type=range]{padding:0}',
    '.uq-row{display:flex;flex-wrap:wrap;gap:8px}.uq-btn{font:inherit;font-weight:650;padding:10px 13px;border-radius:10px;border:1px solid #c5ccd3;background:#fff;color:#222;cursor:pointer}.uq-btn.pri{background:#df2637;border-color:#df2637;color:#fff}.uq-btn.sm{padding:6px 10px;font-size:.85rem}',
    '.uq-note{color:#5a6670;font-size:.85rem;margin:0;line-height:1.45}.uq-bar{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.uq-cur{font-weight:700}',
    '.uq-holder{width:100%;overflow:hidden;background:#e9ecef;border-radius:10px;position:relative}.uq-scale{width:816px;transform-origin:0 0}',
    '.uq-edit .uq-b{background:#fff1a8!important;border-radius:3px;cursor:pointer;outline:1px dashed #d9a400}.uq-edit .uq-b.on{background:#d8f3dc!important;outline-color:#7bc08a}.uq-edit .uq-sigframe{outline:2px dashed #df2637;outline-offset:-2px;cursor:pointer;background:#fff7f7!important}',
    '.uq-list{display:grid;gap:8px}.uq-item{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;padding:10px 12px;border:1px solid #e3e6ea;border-radius:12px;background:#fff}.uq-item.on{border-color:#df2637;background:#fff5f6}.uq-item b{display:block}.uq-item small{color:#6b7580}.uq-item .uq-open{grid-column:1;text-align:left;border:0;background:none;font:inherit;padding:0;cursor:pointer}',
    '.uq-stage{display:grid;place-items:center;padding:30px 0;background:repeating-conic-gradient(#f2f3f5 0 25%,#fff 0 50%) 0 0/20px 20px;border-radius:10px;touch-action:none;user-select:none;overflow:hidden;margin:8px 0}',
    '.uq-modal{position:fixed;inset:0;background:#000a;z-index:9999;display:grid;place-items:center;padding:10px;overflow:auto}.uq-box{background:#fff;border-radius:16px;padding:16px;width:min(100%,520px);max-height:96vh;overflow:auto;display:grid;gap:10px}.uq-box h3{margin:0}',
    '.uq-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.uq-draw{width:100%;aspect-ratio:900/360;background:#fff;border:2px dashed #aab;border-radius:10px;touch-action:none}',
    '.uq-checker{background:repeating-conic-gradient(#e9ebee 0 25%,#fff 0 50%) 0 0/16px 16px;border-radius:10px;padding:10px;text-align:center;min-height:90px}.uq-checker img{max-width:100%;max-height:200px}',
    '.uq-toast{position:fixed;left:50%;bottom:86px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:10px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:10000;font-size:.9rem}.uq-toast.on{opacity:.95}'
  ].join('');

  /* ---------- tách nền chữ ký ---------- */
  function gray(d, i) { return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; }
  // Tìm các đường kẻ ô (dài, mảnh, nhạt hơn nét ký). Nét ký đậm giao với đường kẻ vẫn được giữ.
  function gridMask(N, w, hh, hi) {
    var G = new Uint8Array(w * hh), F = new Uint8Array(w * hh);
    var FAINT = 0.30; // đậm hơn mức này (n nhỏ hơn) = nét ký thật, không coi là đường kẻ
    for (var k = 0; k < F.length; k++) F[k] = (N[k] < hi && N[k] > FAINT) ? 1 : 0;
    function pass(A, B, idx, thr) {
      var vis = new Uint8Array(w * hh), GAP = Math.max(12, Math.round(0.025 * Math.max(w, hh)));
      for (var b = 0; b < B; b++) for (var a = 0; a < A; a++) {
        if (!F[idx(a, b)] || vis[idx(a, b)]) continue;
        var starts = false;
        if (a === 0) starts = true; else { starts = true; for (var t = -1; t <= 1; t++) { var bb = b + t; if (bb >= 0 && bb < B && F[idx(a - 1, bb)]) starts = false; } }
        if (!starts) continue;
        var path = [], ca = a, cb = b;
        for (;;) {
          path.push(ca, cb); vis[idx(ca, cb)] = 1;
          var found = false;
          for (var da = 1; da <= GAP + 1 && !found; da++) {
            var na = ca + da; if (na >= A) break;
            var order = [0, -1, 1];
            for (var q = 0; q < 3; q++) { var nb = cb + order[q]; if (nb >= 0 && nb < B && F[idx(na, nb)] && !vis[idx(na, nb)]) { ca = na; cb = nb; found = true; break; } }
          }
          if (!found) break;
        }
        if (path[path.length - 2] - path[0] < thr) continue;
        // đánh dấu cả đoạn nối (cùng hàng) và vùng viền 2 px quanh đường kẻ
        for (var pi = 0; pi < path.length; pi += 2) {
          var pa = path[pi], pb = path[pi + 1];
          for (var o = -2; o <= 2; o++) { var qb = pb + o; if (qb >= 0 && qb < B) { var id = idx(pa, qb); if (F[id]) G[id] = 1; } }
          if (pi + 2 < path.length) { var na2 = path[pi + 2]; for (var ga = pa + 1; ga < na2; ga++) for (var o2 = -2; o2 <= 2; o2++) { var qb2 = pb + o2; if (qb2 >= 0 && qb2 < B) { var id2 = idx(ga, qb2); if (F[id2]) G[id2] = 1; } } }
        }
      }
    }
    pass(w, hh, function (a, b) { return b * w + a; }, Math.max(40, 0.14 * w));
    pass(hh, w, function (a, b) { return a * w + b; }, Math.max(40, 0.14 * hh));
    return G;
  }
  // Chọn các mảng nét thuộc chữ ký; xóa phần còn lại (đặt alpha = 0). Trả [minX,minY,maxX,maxY] hoặc null.
  function pickSignature(d, w, hh) {
    var n = w * hh, M = new Uint8Array(n), k;
    for (k = 0; k < n; k++) M[k] = d[k * 4 + 3] > 64 ? 1 : 0;
    // vùng "dày": hình vuông (2R+1) toàn nét -> mảng đen to chứ không phải nét bút
    var R = Math.max(5, Math.round(Math.min(w, hh) * 0.009)), W1 = w + 1, I = new Int32Array(W1 * (hh + 1)), x, y;
    for (y = 0; y < hh; y++) { var row = 0; for (x = 0; x < w; x++) { row += M[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + row; } }
    function thick(x, y) {
      var x0 = x - R, y0 = y - R, x1 = x + R + 1, y1 = y + R + 1;
      if (x0 < 0 || y0 < 0 || x1 > w || y1 > hh) return false;
      return I[y1 * W1 + x1] - I[y0 * W1 + x1] - I[y1 * W1 + x0] + I[y0 * W1 + x0] === (2 * R + 1) * (2 * R + 1);
    }
    var L = new Int32Array(n), comps = [], stack = [], c;
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
      k = y * w + x; if (!M[k] || L[k]) continue;
      c = { id: comps.length + 1, area: 0, x0: x, y0: y, x1: x, y1: y, bad: false, pix: [] };
      comps.push(c); L[k] = c.id; stack.push(k);
      while (stack.length) {
        var q = stack.pop(), qx = q % w, qy = (q - qx) / w;
        c.area++; c.pix.push(q);
        if (qx < c.x0) c.x0 = qx; if (qx > c.x1) c.x1 = qx; if (qy < c.y0) c.y0 = qy; if (qy > c.y1) c.y1 = qy;
        if (!c.thick && thick(qx, qy)) c.thick = true;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var nx = qx + dx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= hh) continue;
          var nk = ny * w + nx; if (M[nk] && !L[nk]) { L[nk] = c.id; stack.push(nk); }
        }
      }
      var bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
      // mảng đặc (mép giấy, bóng): vừa có vùng dày vừa lấp đầy khung bao; nét bút to thì khung bao còn rất thưa
      if (c.thick && c.area / (bw * bh) > 0.4) c.bad = true;
      if ((bw > 0.6 * w && bh < 0.06 * hh) || (bh > 0.6 * hh && bw < 0.06 * w)) c.bad = true; // đường thẳng dài
    }
    var good = comps.filter(function (c) { return !c.bad; });
    if (!good.length) return null;
    var main = good.reduce(function (a, b) { return b.area > a.area ? b : a; });
    var big = Math.max(8, main.area * 0.03), D = Math.max(12, 0.03 * Math.max(w, hh));
    var U = [main.x0, main.y0, main.x1, main.y1], keepSet = {}, changed = true;
    keepSet[main.id] = 1;
    function near(c, ex) { return c.x1 >= U[0] - ex && c.x0 <= U[2] + ex && c.y1 >= U[1] - ex && c.y0 <= U[3] + ex; }
    while (changed) {
      changed = false;
      good.forEach(function (c) {
        if (keepSet[c.id] || c.area < big || !near(c, D)) return;
        keepSet[c.id] = 1; changed = true; U = [Math.min(U[0], c.x0), Math.min(U[1], c.y0), Math.max(U[2], c.x1), Math.max(U[3], c.y1)];
      });
    }
    // mảng nhỏ (chấm, dấu) chỉ giữ khi sát một mảng chữ ký lớn
    var bigs = good.filter(function (c) { return keepSet[c.id]; });
    good.forEach(function (c) {
      if (keepSet[c.id] || c.area >= big) return;
      for (var i = 0; i < bigs.length; i++) { var b = bigs[i], e = 10; if (c.x1 >= b.x0 - e && c.x0 <= b.x1 + e && c.y1 >= b.y0 - e && c.y0 <= b.y1 + e) { keepSet[c.id] = 2; return; } }
    });
    comps.forEach(function (c) { if (keepSet[c.id]) return; for (var i = 0; i < c.pix.length; i++) d[c.pix[i] * 4 + 3] = 0; });
    // xóa luôn viền mờ (alpha thấp) nằm ngoài các mảng được giữ
    for (k = 0; k < n; k++) { if (d[k * 4 + 3] && !(L[k] && keepSet[L[k]])) { var x2 = k % w, y2 = (k - x2) / w; if (x2 < U[0] - 4 || x2 > U[2] + 4 || y2 < U[1] - 4 || y2 > U[3] + 4) d[k * 4 + 3] = 0; } }
    return U;
  }
  function removeBg(srcCanvas, strength) {
    var w = srcCanvas.width, hh = srcCanvas.height;
    var ctx = srcCanvas.getContext('2d');
    var img = ctx.getImageData(0, 0, w, hh), d = img.data;
    // nền cục bộ: lấy mức sáng lớn nhất trong ô nhỏ, rồi làm mịn
    var cell = Math.max(6, Math.round(Math.min(w, hh) / 40)), gw = Math.ceil(w / cell), gh = Math.ceil(hh / cell);
    var mx = new Float32Array(gw * gh);
    for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
      var best = 0;
      for (var y = gy * cell; y < Math.min(hh, (gy + 1) * cell); y += 2) for (var x = gx * cell; x < Math.min(w, (gx + 1) * cell); x += 2) { var g = gray(d, (y * w + x) * 4); if (g > best) best = g; }
      mx[gy * gw + gx] = best || 255;
    }
    var bg = new Float32Array(gw * gh);
    for (gy = 0; gy < gh; gy++) for (gx = 0; gx < gw; gx++) {
      var m = 0, cnt = 0;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var yy = gy + dy, xx = gx + dx; if (yy < 0 || xx < 0 || yy >= gh || xx >= gw) continue; m = Math.max(m, mx[yy * gw + xx]); cnt++; }
      bg[gy * gw + gx] = m;
    }
    var hi = 0.93 - 0.2 * strength, lo = 0.62 - 0.25 * strength; // strength 0..1
    var minX = w, minY = hh, maxX = 0, maxY = 0;
    // mức sáng chuẩn hóa từng điểm (1 = nền giấy) + nhận diện đường kẻ ô để xóa
    var N = new Float32Array(w * hh);
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
      var fx0 = Math.min(gw - 1, x / cell), fy0 = Math.min(gh - 1, y / cell);
      N[y * w + x] = gray(d, (y * w + x) * 4) / Math.max(40, bg[Math.floor(fy0) * gw + Math.floor(fx0)] || 255);
    }
    var G = gridMask(N, w, hh, hi);
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
      var i = (y * w + x) * 4;
      var n = N[y * w + x];
      var a = (hi - n) / (hi - lo); a = a < 0 ? 0 : a > 1 ? 1 : a;
      if (G[y * w + x]) a = 0;
      if (a > 0.04) {
        var r = d[i], gg = d[i + 1], bb = d[i + 2], k = 0.55; // làm đậm màu mực
        d[i] = r * k; d[i + 1] = gg * k; d[i + 2] = bb * k;
        if (a > 0.25) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
      d[i + 3] = Math.round(a * 255);
    }
    // giữ lại đúng phần chữ ký: bỏ mảng đen to (mép giấy, bóng), đường thẳng dài, vết bẩn lẻ loi
    var keep = pickSignature(d, w, hh);
    if (!keep) { ctx.putImageData(img, 0, 0); return null; }
    minX = keep[0]; minY = keep[1]; maxX = keep[2]; maxY = keep[3];
    ctx.putImageData(img, 0, 0);
    var p = 6; minX = Math.max(0, minX - p); minY = Math.max(0, minY - p); maxX = Math.min(w - 1, maxX + p); maxY = Math.min(hh - 1, maxY + p);
    var out = document.createElement('canvas'); out.width = maxX - minX + 1; out.height = maxY - minY + 1;
    out.getContext('2d').drawImage(srcCanvas, minX, minY, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }
  function fileToCanvas(file, cb) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var r = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * r); c.height = Math.round(im.naturalHeight * r);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); cb(c);
    };
    im.onerror = function () { URL.revokeObjectURL(url); toast('Không đọc được ảnh'); };
    im.src = url;
  }

  function modal(title, body, actions) {
    var back = h('div', { class: 'uq-modal' });
    var box = h('div', { class: 'uq-box' }, h('h3', { text: title }), body, h.apply(null, ['div', { class: 'uq-actions' }].concat(actions)));
    back.append(box); document.body.append(back);
    var close = function () { back.remove(); };
    back.addEventListener('pointerdown', function (e) { if (e.target === back && back.dataset.lock !== '1') close(); });
    return { close: close, box: box, back: back };
  }
  function btn(text, fn, cls) { return h('button', { type: 'button', class: 'uq-btn ' + (cls || ''), text: text, onclick: fn }); }

  // khung cắt kéo được trên ảnh xem trước; crop = {l,t,r,b} tỉ lệ 0..1, cập nhật trực tiếp
  function cropBox(im, crop) {
    var box = h('div', { style: 'position:relative;display:inline-block;line-height:0;touch-action:none;overflow:hidden;max-width:100%' });
    var fr = h('div', { style: 'position:absolute;border:2px solid #1976d2;box-shadow:0 0 0 999px rgba(0,0,0,.28);cursor:move;touch-action:none' });
    var hs = ['tl', 'tr', 'bl', 'br'].map(function (k) {
      var e = h('div', { 'data-h': k, style: 'position:absolute;width:30px;height:30px;background:#1976d2;border:3px solid #fff;border-radius:50%;box-sizing:border-box;touch-action:none;' + (k[0] === 't' ? 'top:-15px;' : 'bottom:-15px;') + (k[1] === 'l' ? 'left:-15px;' : 'right:-15px;') });
      fr.append(e); return e;
    });
    function place() { fr.style.left = crop.l * 100 + '%'; fr.style.top = crop.t * 100 + '%'; fr.style.width = (crop.r - crop.l) * 100 + '%'; fr.style.height = (crop.b - crop.t) * 100 + '%'; }
    var drag = null, MIN = 0.06;
    fr.addEventListener('pointerdown', function (e) {
      e.preventDefault(); e.stopPropagation(); fr.setPointerCapture(e.pointerId);
      var hk = e.target.getAttribute && e.target.getAttribute('data-h'), r = box.getBoundingClientRect();
      drag = { hk: hk, x: e.clientX, y: e.clientY, c: { l: crop.l, t: crop.t, r: crop.r, b: crop.b }, w: r.width || 1, h: r.height || 1 };
    });
    fr.addEventListener('pointermove', function (e) {
      if (!drag) return; e.preventDefault();
      var dx = (e.clientX - drag.x) / drag.w, dy = (e.clientY - drag.y) / drag.h, c = drag.c;
      function cl(v) { return Math.max(0, Math.min(1, v)); }
      if (!drag.hk) {
        var w = c.r - c.l, hh = c.b - c.t, l = Math.max(0, Math.min(1 - w, c.l + dx)), t = Math.max(0, Math.min(1 - hh, c.t + dy));
        crop.l = l; crop.t = t; crop.r = l + w; crop.b = t + hh;
      } else {
        if (drag.hk[1] === 'l') crop.l = Math.min(cl(c.l + dx), c.r - MIN); else crop.r = Math.max(cl(c.r + dx), c.l + MIN);
        if (drag.hk[0] === 't') crop.t = Math.min(cl(c.t + dy), c.b - MIN); else crop.b = Math.max(cl(c.b + dy), c.t + MIN);
      }
      place();
    });
    var end = function () { drag = null; };
    fr.addEventListener('pointerup', end); fr.addEventListener('pointercancel', end);
    box.append(im, fr); place();
    return box;
  }
  // cắt theo khung rồi bỏ phần trong suốt thừa quanh chữ ký
  function cropAlpha(cv, crop) {
    var x0 = Math.round(crop.l * cv.width), y0 = Math.round(crop.t * cv.height), x1 = Math.round(crop.r * cv.width), y1 = Math.round(crop.b * cv.height);
    var w = x1 - x0, hh = y1 - y0; if (w < 4 || hh < 4) return null;
    var d = cv.getContext('2d').getImageData(x0, y0, w, hh).data, mnx = w, mny = hh, mxx = -1, mxy = -1;
    for (var y = 0; y < hh; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
    if (mxx < 0) return null;
    var p = 4; mnx = Math.max(0, mnx - p); mny = Math.max(0, mny - p); mxx = Math.min(w - 1, mxx + p); mxy = Math.min(hh - 1, mxy + p);
    var out = document.createElement('canvas'); out.width = mxx - mnx + 1; out.height = mxy - mny + 1;
    out.getContext('2d').drawImage(cv, x0 + mnx, y0 + mny, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }
  // Bước 1: lấy ảnh -> tách nền
  function photoFlow() {
    var inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    document.body.append(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      fileToCanvas(f, function (src) {
        var keep = document.createElement('canvas'); keep.width = src.width; keep.height = src.height; keep.getContext('2d').drawImage(src, 0, 0);
        var prev = h('div', { class: 'uq-checker' }), strength = 0.5, res = null, crop = { l: 0, t: 0, r: 1, b: 1 };
        var slider = h('input', { type: 'range', min: '0', max: '100', value: '50' });
        var msg = h('p', { class: 'uq-note' });
        var turns = 0;
        function run1() {
          var q = turns & 3, c = document.createElement('canvas'), sw = q & 1;
          c.width = sw ? keep.height : keep.width; c.height = sw ? keep.width : keep.height;
          var cx = c.getContext('2d'); cx.translate(c.width / 2, c.height / 2); cx.rotate(q * Math.PI / 2); cx.drawImage(keep, -keep.width / 2, -keep.height / 2);
          res = removeBg(c, strength); crop = { l: 0, t: 0, r: 1, b: 1 };
          prev.replaceChildren();
          if (!res) { msg.textContent = 'Không thấy nét chữ ký. Hãy kéo thanh “Đậm / nhạt” sang phải hoặc chụp lại rõ hơn (ký bút đậm trên giấy trắng).'; return; }
          msg.textContent = 'Nền đã được tách. Kéo khung xanh để chỉ lấy đúng phần chữ ký (kéo góc để thu nhỏ, kéo giữa để di chuyển). Kéo thanh nếu nét bị mất hoặc còn bóng nền.';
          var im = new Image(); im.src = res.toDataURL('image/png'); im.alt = 'Chữ ký đã tách nền'; im.draggable = false;
          prev.append(cropBox(im, crop));
        }
        slider.oninput = function () { strength = slider.value / 100; run1(); };
        var rotRow = h('div', { style: 'display:flex;gap:8px;margin:8px 0' },
          btn('↺ Xoay trái', function () { turns += 3; run1(); }), btn('↻ Xoay phải', function () { turns += 1; run1(); }));
        run1();
        var m = modal('Tách nền chữ ký', h('div', null, prev, rotRow, h('label', { class: 'uq-lab' }, 'Nét đậm / nhạt', slider), msg), [
          btn('Hủy', function () { m.close(); }),
          btn('Dùng chữ ký này', function () {
            if (!res) return;
            var out = cropAlpha(res, crop);
            if (!out) { toast('Khung đang trống, hãy kéo khung ôm lấy chữ ký'); return; }
            m.close(); setSig(out.toDataURL('image/png'), out.width, out.height);
          }, 'pri')
        ]);
      });
    };
    inp.click();
  }

  function setSig(src, w, hh) { sig = { src: src, w: w, h: hh, x: 0, y: 0, scale: 1, rot: 0 }; touchCur(); redraw(); editSig(); }

  // Vẽ trực tiếp
  function drawFlow() {
    var cv = h('canvas', { class: 'uq-draw', width: '900', height: '360' });
    var ctx = cv.getContext('2d'); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#10205a'; ctx.lineWidth = 5;
    var down = false, last = null, any = false;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); cv.setPointerCapture(e.pointerId); down = true; last = pos(e); ctx.beginPath(); ctx.arc(last.x, last.y, 2.5, 0, 7); ctx.fillStyle = '#10205a'; ctx.fill(); any = true; });
    cv.addEventListener('pointermove', function (e) { if (!down) return; e.preventDefault(); var p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; });
    var up = function () { down = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    var m = modal('Ký trực tiếp', h('div', null, h('p', { class: 'uq-note', text: 'Dùng ngón tay hoặc chuột ký vào khung bên dưới. Xoay ngang điện thoại để ký rộng hơn.' }), cv), [
      btn('Hủy', function () { m.close(); }),
      btn('Xóa làm lại', function () { ctx.clearRect(0, 0, cv.width, cv.height); any = false; }),
      btn('Dùng chữ ký này', function () {
        if (!any) { toast('Chưa ký'); return; }
        var d = ctx.getImageData(0, 0, cv.width, cv.height).data, minX = cv.width, minY = cv.height, maxX = 0, maxY = 0;
        for (var y = 0; y < cv.height; y++) for (var x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 20) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
        if (maxX <= minX) { toast('Chưa ký'); return; }
        var o = document.createElement('canvas'); o.width = maxX - minX + 11; o.height = maxY - minY + 11;
        o.getContext('2d').drawImage(cv, minX - 5, minY - 5, o.width, o.height, 0, 0, o.width, o.height);
        m.close(); setSig(o.toDataURL('image/png'), o.width, o.height);
      }, 'pri')
    ]);
    m.back.dataset.lock = '1';
  }

  // Chỉnh vị trí / xoay / kích cỡ
  function editSig() {
    if (!sig) { toast('Chưa có chữ ký'); return; }
    var K = 1.3, s = { x: sig.x, y: sig.y, scale: sig.scale, rot: sig.rot };
    var dim = 'width:' + FW * K + 'px;height:' + FH * K + 'px;grid-area:1/1;';
    var ghost = h('div', { class: 'uq-sigframe', style: dim + 'margin:0;opacity:.22;pointer-events:none;background:none' });
    var stage = h('div', { class: 'uq-stage' }, ghost, h('div', { class: 'uq-sigframe uq-sigedit', style: dim }));
    var fr = stage.lastChild, im = null, gim = null;
    function paint() {
      if (im) im.remove(); if (gim) gim.remove();
      var cfg = { src: sig.src, w: sig.w, h: sig.h, x: s.x, y: s.y, scale: s.scale, rot: s.rot };
      im = sigImg(cfg, K); fr.append(im);
      gim = sigImg(cfg, K); ghost.append(gim);
    }
    var pts = {}, st = null;
    stage.addEventListener('pointerdown', function (e) {
      e.preventDefault(); stage.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (ids.length === 1) st = { mode: 'drag', sx: s.x, sy: s.y, px: e.clientX, py: e.clientY };
      else if (ids.length === 2) { var a = pts[ids[0]], c = pts[ids[1]]; st = { mode: 'pinch', d: Math.hypot(a.x - c.x, a.y - c.y), ang: Math.atan2(c.y - a.y, c.x - a.x), scale: s.scale, rot: s.rot }; }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !st) return; e.preventDefault(); pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pts);
      if (st.mode === 'drag' && ids.length === 1) { s.x = st.sx + (e.clientX - st.px) / K; s.y = st.sy + (e.clientY - st.py) / K; }
      else if (st.mode === 'pinch' && ids.length >= 2) {
        var a = pts[ids[0]], c = pts[ids[1]], d = Math.hypot(a.x - c.x, a.y - c.y), ang = Math.atan2(c.y - a.y, c.x - a.x);
        s.scale = Math.max(0.15, Math.min(4, st.scale * d / Math.max(1, st.d))); s.rot = Math.round(((st.rot + (ang - st.ang) * 180 / Math.PI) % 360 + 540) % 360 - 180);
        sc.value = Math.round(s.scale * 100); ro.value = s.rot; syncLabels();
      }
      paint();
    });
    var end = function (e) { delete pts[e.pointerId]; var n = Object.keys(pts).length; if (n === 0) st = null; else if (n === 1) { var k = Object.keys(pts)[0]; st = { mode: 'drag', sx: s.x, sy: s.y, px: pts[k].x, py: pts[k].y }; } };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', function (e) { e.preventDefault(); s.scale = Math.max(0.15, Math.min(4, s.scale * (e.deltaY < 0 ? 1.06 : 0.94))); sc.value = Math.round(s.scale * 100); syncLabels(); paint(); }, { passive: false });
    var sc = h('input', { type: 'range', min: '15', max: '400', value: String(Math.round(s.scale * 100)) });
    var ro = h('input', { type: 'range', min: '-180', max: '180', value: String(s.rot) });
    var l1 = h('span'), l2 = h('span');
    function syncLabels() { l1.textContent = Math.round(s.scale * 100) + '%'; l2.textContent = s.rot + '°'; }
    sc.oninput = function () { s.scale = sc.value / 100; syncLabels(); paint(); };
    ro.oninput = function () { s.rot = Number(ro.value); syncLabels(); paint(); };
    syncLabels(); paint();
    var m = modal('Chỉnh chữ ký', h('div', null,
      h('p', { class: 'uq-note', text: 'Kéo chữ ký bằng 1 ngón để di chuyển. Dùng 2 ngón để phóng to / xoay. Khung nét đứt là ô ký trên giấy: chỉ phần chữ ký nằm trong khung mới được giữ (phần mờ bên ngoài sẽ bị cắt).' }), stage,
      h('label', { class: 'uq-lab' }, 'Kích cỡ ', l1, sc), h('label', { class: 'uq-lab' }, 'Xoay ', l2, ro)), [
      btn('Đặt lại', function () { s.x = 0; s.y = 0; s.scale = 1; s.rot = 0; sc.value = 100; ro.value = 0; syncLabels(); paint(); }),
      btn('Xong', function () { sig.x = s.x; sig.y = s.y; sig.scale = s.scale; sig.rot = s.rot; saveSig(); m.close(); redraw(); }, 'pri')
    ]);
    m.back.dataset.lock = '1';
  }


  /* ---------- xuất ảnh ---------- */
  var exportMark = false;
  function exportCanvas(cb) {
    // Layout trong ảnh SVG khác layout trên màn hình (font, xuống dòng) nên không đo trước được vị trí ô ký.
    // Cách làm: tô ô ký bằng màu hồng đặc, vẽ tờ giấy, rồi dò ngay trên ảnh đã vẽ để tìm đúng ô đó và đặt chữ ký vào.
    var sigHold = sig, sheet, probe, H;
    sig = null; exportMark = !!sigHold;
    try {
      sheet = buildSheet();
      probe = h('div', { style: 'all:initial;display:block;position:fixed;left:-9999px;top:0;width:816px' }, buildSheet()); document.body.append(probe);
      H = Math.max(1056, probe.firstChild.offsetHeight); probe.remove();
    } finally { sig = sigHold; exportMark = false; }
    var HS = Math.round(H * 1.35); // dư chỗ phòng khi font khác làm tờ giấy dài hơn; sẽ cắt phần trắng thừa sau
    var wrap = h('div', { xmlns: 'http://www.w3.org/1999/xhtml' }, sheet);
    var xml = new XMLSerializer().serializeToString(wrap);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="816" height="' + HS + '"><foreignObject x="0" y="0" width="816" height="' + HS + '"><style>' + SHEET_CSS.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</style>' + xml + '</foreignObject></svg>';
    var img = new Image();
    img.onload = function () {
      var K = 2, c = document.createElement('canvas'); c.width = 816 * K; c.height = HS * K;
      var g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      function finish() { cb(null, trimBottom(c, Math.round(1056 * K), 60 * K)); }
      if (!sigHold) { finish(); return; }
      var m = findMark(g, c.width, c.height);
      if (!m) { finish(); return; }
      g.fillStyle = '#fff'; g.fillRect(m.x0 - 2, m.y0 - 2, m.x1 - m.x0 + 5, m.y1 - m.y0 + 5);
      var si = new Image();
      si.onload = function () {
        var k = (m.x1 - m.x0 + 1) / FW, b = baseSize(sigHold), cx = (m.x0 + m.x1 + 1) / 2, cy = (m.y0 + m.y1 + 1) / 2;
        g.save(); g.beginPath(); g.rect(m.x0, m.y0, m.x1 - m.x0 + 1, m.y1 - m.y0 + 1); g.clip();
        g.translate(cx + sigHold.x * k, cy + sigHold.y * k); g.rotate(sigHold.rot * Math.PI / 180);
        g.drawImage(si, -b.w * sigHold.scale * k / 2, -b.h * sigHold.scale * k / 2, b.w * sigHold.scale * k, b.h * sigHold.scale * k); g.restore();
        finish();
      };
      si.onerror = finish;
      si.src = sigHold.src;
    };
    img.onerror = function () { cb(new Error('render')); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  // tìm hình chữ nhật hồng đặc (#ff00ff) trên canvas
  function findMark(g, w, hh) {
    var d = g.getImageData(0, 0, w, hh).data, x0 = w, y0 = hh, x1 = -1, y1 = -1, x, y, i;
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) { i = (y * w + x) * 4; if (d[i] > 235 && d[i + 1] < 30 && d[i + 2] > 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    return x1 < 0 ? null : { x0: x0, y0: y0, x1: x1, y1: y1 };
  }
  // cắt phần trắng thừa ở đáy (giữ tối thiểu minH, chừa lề pad)
  function trimBottom(c, minH, pad) {
    var g = c.getContext('2d'), w = c.width, last = 0, y0, blk = 40, d;
    for (y0 = c.height - blk; y0 >= 0 && !last; y0 -= blk) {
      d = g.getImageData(0, y0, w, blk).data;
      for (var i = d.length - 4; i >= 0; i -= 4) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) { last = y0 + Math.floor(i / 4 / w) + 1; break; }
    }
    var H2 = Math.min(c.height, Math.max(minH, last + pad));
    if (H2 >= c.height) return c;
    var o = document.createElement('canvas'); o.width = w; o.height = H2; o.getContext('2d').drawImage(c, 0, 0);
    return o;
  }
  function fileBase() { return 'giay-uy-quyen-' + ((cur.name || val('name') || 'khach').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'khach'); }
  function exportImage(share) {
    toast('Đang tạo ảnh…');
    exportCanvas(function (err, c) {
      if (err) { toast('Máy này chưa tạo được ảnh, hãy chụp màn hình tờ giấy'); return; }
      c.toBlob(function (blob) {
        if (!blob) { toast('Máy này chưa tạo được ảnh, hãy chụp màn hình tờ giấy'); return; }
        var name = fileBase() + '.png', file = null;
        try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
        if (share && file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'Giấy ủy quyền nhận chiết khấu' }).catch(function () {});
          return;
        }
        var a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        toast('Đã tải ảnh ' + name);
      }, 'image/png');
    });
  }

  /* ---------- điền chỗ trống ---------- */
  function fieldInput(k) {
    var f = fdef(k), kind = f[2] || 'text', v = (k === 'month' || k === 'words') ? val(k) : (cur.vals[k] || '');
    var inp;
    if (kind === 'date') inp = h('input', { type: 'date', value: v || todayStr() });
    else if (kind === 'month') {
      inp = h('input', { type: 'month', value: (function () { var m = String(v).match(/^(\d{1,2})\.(\d{4})$/); return m ? m[2] + '-' + pad(m[1]) : ''; })() });
    } else if (kind === 'money') inp = h('input', { type: 'text', inputMode: 'numeric', value: v ? money(Number(v)) : '', placeholder: 'Ví dụ 12.500.000' });
    else inp = h('input', { type: 'text', value: v, inputMode: kind === 'tel' ? 'numeric' : 'text', autocomplete: 'off' });
    return inp;
  }
  function readInput(k, inp) {
    var kind = fdef(k)[2] || 'text', v = inp.value.trim();
    if (kind === 'month') { var m = v.match(/^(\d{4})-(\d{2})$/); return m ? Number(m[2]) + '.' + m[1] : ''; }
    if (kind === 'money') return v.replace(/\D/g, '');
    return v;
  }
  function editField(k) {
    var FL = getFields(), idx = FL.findIndex(function (f) { return f[0] === k; }), inp = fieldInput(k);
    if (k === 'amount') inp.oninput = function () { var d = inp.value.replace(/\D/g, ''); inp.value = d ? money(Number(d)) : ''; };
    function commit() {
      var v = readInput(k, inp); cur.vals[k] = v;
      if (k === 'month') { if (v) cur.vals.monMan = '1'; else delete cur.vals.monMan; }
      if (k === 'amount') cur.vals.words = v ? words(v) : '';
      touchCur();
    }
    var m = modal(fdef(k)[1], h('div', null, inp), [
      btn('Xóa trống', function () { cur.vals[k] = ''; if (k === 'month') delete cur.vals.monMan; if (k === 'amount') cur.vals.words = ''; touchCur(); m.close(); redraw(); }),
      btn('Xong', function () { commit(); m.close(); redraw(); }, 'pri'),
      btn('Tiếp →', function () { commit(); m.close(); redraw(); editField(FL[(idx + 1) % FL.length][0]); })
    ]);
    m.back.dataset.lock = '1';
    setTimeout(function () { inp.focus(); }, 80);
  }
  function sigMenu() {
    var items = [btn('📷 Chụp / chọn ảnh chữ ký', function () { m.close(); photoFlow(); }, 'pri'), btn('✍️ Ký trực tiếp trên màn hình', function () { m.close(); drawFlow(); }, 'pri')];
    if (sig) { items.push(btn('Chỉnh vị trí / xoay / kích cỡ', function () { m.close(); editSig(); })); items.push(btn('Xóa chữ ký', function () { sig = null; touchCur(); m.close(); redraw(); })); }
    var m = modal('Chữ ký', h.apply(null, ['div', { class: 'uq-row', style: 'flex-direction:column' }].concat(items)), [btn('Đóng', function () { m.close(); })]);
  }
  function askName(title, init, ok) {
    var inp = h('input', { type: 'text', value: init || '', placeholder: 'Ví dụ: Đại lý Dũng - Phổ Yên' });
    var m = modal(title, h('div', null, h('p', { class: 'uq-note', text: 'Đặt tên tùy ý để dễ tìm lại trong danh sách.' }), inp), [
      btn('Hủy', function () { m.close(); }),
      btn('Lưu', function () { var n = inp.value.trim(); if (!n) { toast('Nhập tên'); return; } m.close(); ok(n); }, 'pri')]);
    m.back.dataset.lock = '1'; setTimeout(function () { inp.focus(); }, 80);
  }
  function saveCur() {
    askName(isSaved(cur) ? 'Đổi tên giấy' : 'Lưu giấy với tên', cur.name || val('name'), function (n) {
      cur.name = n; cur.sig = sig; cur.upd = Date.now(); if (!isSaved(cur)) D.docs.push(cur); D.draft = null; cur.opened = Date.now(); persist(); redraw(); toast('Đã lưu “' + n + '”');
    });
  }

  /* ---------- sao lưu ---------- */
  function exportJson() {
    var blob = new Blob([JSON.stringify({ docs: D.docs }, null, 1)], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'giay-uy-quyen-sao-luu.json' }); document.body.append(a); a.click(); a.remove();
  }
  function importJson() {
    var inp = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' }); document.body.append(inp);
    inp.onchange = function () {
      var f = inp.files[0]; inp.remove(); if (!f) return;
      var r = new FileReader(); r.onload = function () {
        try { var x = JSON.parse(r.result), n = 0; (x.docs || []).forEach(function (d) { if (!d || !d.vals) return; d.id = d.id || uid(); d.upd = Date.now(); var i = D.docs.findIndex(function (z) { return z.id === d.id; }); if (i >= 0) D.docs[i] = d; else D.docs.push(d); n++; }); persist(); redraw(); toast('Đã nhập ' + n + ' giấy'); }
        catch (e) { toast('File không đúng định dạng'); }
      }; r.readAsText(f);
    };
    inp.click();
  }

  /* ---------- giao diện chính ---------- */
  var root, ro;

  /* ---------- đồng bộ theo tài khoản (Supabase): giấy đã lưu dùng được trên mọi máy ---------- */
  var CK = 'uq_' + (KM ? 'km' : 'ck'), inSync = false, syncBusy = false, syncTimer = null, syncStarted = false, syncMsg = '';
  function gate() { return window.farmPriceGate && window.farmPriceGate.gameRpc; }
  function schedSync() { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 2500); }
  function ver(d) { return d.upd || d.created || 0; }
  function mergeDocs(aDocs, aDel, bDocs, bDel) {
    var del = {}, m = {};
    [aDel || {}, bDel || {}].forEach(function (o) { Object.keys(o).forEach(function (k) { del[k] = Math.max(del[k] || 0, o[k]); }); });
    (aDocs || []).concat(bDocs || []).forEach(function (d) {
      if (!d || !d.id || !d.vals) return;
      var o = m[d.id];
      if (!o || ver(d) > ver(o)) { var n = Object.assign({}, d); if (o) n.opened = Math.max(d.opened || 0, o.opened || 0); m[d.id] = n; }
      else if (o) { o.opened = Math.max(d.opened || 0, o.opened || 0); }
    });
    var docs = Object.keys(m).map(function (k) { return m[k]; }).filter(function (d) { return !(del[d.id] && del[d.id] >= ver(d)); });
    return { docs: docs, del: del };
  }
  function syncNow() {
    if (syncBusy || !gate()) return; syncBusy = true;
    gate()('farmcalc_bcn_get', {}).then(function (res) {
      var c = (res && res.data && res.data[CK]) || null, cv = c && c.v ? c.v : { docs: [], del: {} };
      var mg = mergeDocs(D.docs, D.del, cv.docs, cv.del);
      var sm = JSON.stringify(mg.docs.map(function (d) { return d.id + ':' + ver(d); }).sort()) + JSON.stringify(mg.del);
      var cs = JSON.stringify((cv.docs || []).map(function (d) { return d.id + ':' + ver(d); }).sort()) + JSON.stringify(cv.del || {});
      var ls0 = JSON.stringify(D.docs.map(function (d) { return d.id + ':' + ver(d); }).sort()) + JSON.stringify(D.del || {});
      var needPush = sm !== cs, changed = sm !== ls0;
      if (changed) {
        inSync = true;
        var curId = isSaved(cur) ? cur.id : null;
        D.docs = mg.docs; D.del = mg.del;
        if (curId) { var f = D.docs.filter(function (x) { return x.id === curId; })[0]; if (f) { cur = f; sig = f.sig || null; } else { cur = newDoc(); cur.vals.date = todayStr(); sig = null; D.draft = cur; } }
        persist(); inSync = false;
      }
      var p = needPush ? gate()('farmcalc_bcn_save', { p_data: (function () { var o = {}; o[CK] = { v: { docs: mg.docs, del: mg.del }, t: Date.now() }; return o; })() }) : Promise.resolve();
      return p.then(function () { var t = new Date(); syncMsg = '☁ Đã đồng bộ theo tài khoản · ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); if (changed) redraw(); else showSyncMsg(); });
    }).catch(function (e) { var m = String((e && e.message) || e || ''); syncMsg = /not_logged_in|login/i.test(m) ? '☁ Chưa đồng bộ: cần đăng nhập tài khoản.' : '☁ Chưa đồng bộ được (giấy vẫn lưu trên máy này).'; showSyncMsg(); })
      .then(function () { syncBusy = false; });
  }
  function showSyncMsg() { var e = root && root.querySelector && root.querySelector('.uq-syncmsg'); if (e) e.textContent = syncMsg; }
  function startSync() { if (syncStarted) return; syncStarted = true; setTimeout(syncNow, 1200); setTimeout(syncNow, 6000); document.addEventListener('visibilitychange', function () { if (!document.hidden) syncNow(); }); }
  function redraw() { if (root && root.isConnected) mount(root); }
  function mount(el) {
    root = el; el.replaceChildren(); css(); startSync();
    var wrap = h('div', { class: 'uq' });
    wrap.append(h('div', { class: 'uq-card' },
      h('div', { class: 'uq-bar' }, h('span', { class: 'uq-cur', text: cur.name ? '📄 ' + cur.name : '📄 Giấy chưa đặt tên' }),
        h('div', { class: 'uq-row' }, btn('＋ Giấy mới', function () { cur = newDoc(); cur.vals.date = todayStr(); sig = null; D.draft = cur; persist(); redraw(); }), btn(isSaved(cur) ? '✎ Đổi tên' : '💾 Lưu giấy', saveCur, isSaved(cur) ? '' : 'pri'))),
      h('p', { class: 'uq-note', text: 'Chạm vào chỗ có nền vàng trên tờ giấy để điền. Điền 1 lần là được lưu lại; ngày tự lấy hôm nay mỗi lần mở.' }),
      h('div', { class: 'uq-row' }, btn('Điền từng mục', function () { editField(getFields()[0][0]); }, 'pri'), KM ? btn('＋ Thêm dòng sản phẩm', function () { cur.vals.np = nRows() + 1; touchCur(); redraw(); }) : null, (KM && nRows() > 2) ? btn('− Bớt 1 dòng', function () { var n = nRows() - 1; cur.vals['pc' + n] = ''; cur.vals['pq' + n] = ''; cur.vals.np = n; touchCur(); redraw(); }) : null)));

    var holder = h('div', { class: 'uq-holder uq-edit' }, h('div', { class: 'uq-scale' }));
    holder.addEventListener('click', function (e) {
      var t = e.target.closest('[data-k]'); if (!t) return;
      if (t.dataset.k === '_sig') sigMenu(); else editField(t.dataset.k);
    });
    wrap.append(holder);

    wrap.append(h('div', { class: 'uq-card' }, h('h3', null, 'Chữ ký & xuất ảnh ', h('small', { style: 'font-weight:400;color:#888;font-size:12px', text: 'bản 12' })),
      h('div', { class: 'uq-row' }, btn('✍️ Chữ ký', sigMenu), btn('📤 Gửi ảnh (Zalo…)', function () { exportImage(true); }, 'pri'), btn('⬇ Tải ảnh', function () { exportImage(false); }))));

    // danh sách đã lưu: ở cuối trang, mở gần nhất nằm trên
    var docs = D.docs.slice().sort(function (a, b) { return b.opened - a.opened; });
    var list = h('div', { class: 'uq-list' });
    if (!docs.length) list.append(h('p', { class: 'uq-note', text: 'Chưa có giấy nào được lưu. Điền xong bấm “💾 Lưu giấy” để đặt tên và lưu.' }));
    docs.forEach(function (d) {
      list.append(h('div', { class: 'uq-item' + (d === cur ? ' on' : '') },
        h('button', { type: 'button', class: 'uq-open', onclick: function () { openDoc(d); } }, h('b', { text: d.name }), h('small', { text: 'Mở gần nhất: ' + fmtTime(d.opened) })),
        h('div', { class: 'uq-row' },
          btn('Dùng làm mẫu', function () { var n = newDoc(d); n.vals.date = todayStr(); cur = n; sig = n.sig; D.draft = n; persist(); redraw(); toast('Đã tạo giấy mới từ “' + d.name + '”, sửa rồi bấm Lưu'); }, 'sm'),
          btn('Xóa', function () { if (confirm('Xóa giấy “' + d.name + '”?')) { D.docs = D.docs.filter(function (x) { return x !== d; }); D.del = D.del || {}; D.del[d.id] = Date.now(); if (cur === d) { cur = newDoc(); cur.vals.date = todayStr(); sig = null; D.draft = cur; } persist(); redraw(); } }, 'sm'))));
    });
    wrap.append(h('div', { class: 'uq-card' }, h('h3', { text: 'Giấy đã lưu (' + docs.length + ')' }), list,
      h('div', { class: 'uq-row' }, btn('Sao lưu', exportJson, 'sm'), btn('Nhập sao lưu', importJson, 'sm')),
      h('p', { class: 'uq-note uq-syncmsg', text: syncMsg }),
      h('p', { class: 'uq-note', text: 'Giấy và chữ ký tự đồng bộ theo tài khoản đang đăng nhập (xem dòng trên). Vẫn nên bấm “Sao lưu” thỉnh thoảng để có thêm bản dự phòng.' })));
    el.append(wrap);

    function fit() { var s = Math.min(1, (holder.clientWidth || 816) / 816), sc = holder.firstChild; sc.style.transform = 'scale(' + s + ')'; holder.style.height = (holder.firstChild.firstChild.offsetHeight * s) + 'px'; }
    holder.firstChild.append(buildSheet()); fit();
    if (ro) ro.disconnect();
    if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(holder); }
  }

  function css() {
    if (window.__uqCss) return; window.__uqCss = true;
    var st = h('style');
    st.textContent = SHEET_CSS + UI_CSS;
    document.head.append(st);
  }
  return { mount: mount, words: words, _exportCanvas: exportCanvas };
  }
  window.FarmUyQuyen = uqMake({ type: 'ck' });
  window.FarmUyQuyenKM = uqMake({ type: 'km' });
})();

/* Công cụ: Giấy ủy quyền nhận chiết khấu.
   - Lưu danh sách khách + mẫu giấy trên máy (localStorage), tự điền ngày hiện tại.
   - Chữ ký: chụp ảnh (tự tách nền) hoặc vẽ trực tiếp, kéo / xoay / co giãn.
   - Xem trước giống file Word; in / lưu PDF; khách tự chụp màn hình gửi đi.
   Không có dữ liệu thật trong mã nguồn: tên công ty, mã biểu mẫu, logo do người dùng nhập 1 lần. */
(function () {
  'use strict';
  var KEY = 'farmcalc-uyquyen-v1';
  var SIGKEY = 'farmcalc-uyquyen-sig-v1';
  var FW = 200, FH = 65; // khung chữ ký trên tờ giấy (px)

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
  function load() {
    var d = { tpl: {}, customers: [], last: '' };
    try { var x = JSON.parse(localStorage.getItem(KEY) || '{}'); if (x && typeof x === 'object') { d.tpl = x.tpl || {}; d.customers = Array.isArray(x.customers) ? x.customers : []; d.last = x.last || ''; } } catch (e) {}
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { toast('Không lưu được (bộ nhớ đầy?)'); } }
  var D = load();
  var sig = null; // {src,w,h,x,y,scale,rot}
  try { var s0 = JSON.parse(localStorage.getItem(SIGKEY) || 'null'); if (s0 && s0.src) sig = s0; } catch (e) {}
  function saveSig() { try { if (sig) localStorage.setItem(SIGKEY, JSON.stringify(sig)); else localStorage.removeItem(SIGKEY); } catch (e) { toast('Chữ ký quá lớn, không nhớ được trên máy'); } }

  /* ---------- tiện ích ---------- */
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var uid = function () { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function prevMonthStr(dateStr) { var p = dateStr.split('-').map(Number); var y = p[0], m = p[1] - 1; if (m < 1) { m = 12; y--; } return y + '-' + pad(m); }
  function dmy(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : (s || ''); }
  function addDays(s, n) { var p = s.split('-').map(Number); var d = new Date(p[0], p[1] - 1, p[2] + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var toastEl;
  function toast(t) { if (!toastEl) { toastEl = h('div', { class: 'uq-toast' }); document.body.append(toastEl); } toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.classList.remove('on'); }, 2400); }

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

  /* ---------- trạng thái lần làm giấy ---------- */
  var T = todayStr();
  var run = { date: T, month: prevMonthStr(T), amount: '', days: '30', custId: D.last || '' };

  /* ---------- tờ giấy (dựng lại đúng bản Word gốc) ---------- */
  function sigNode() {
    var fr = h('div', { class: 'uq-sigframe' });
    if (sig) fr.append(sigImg(sig, 1));
    return fr;
  }
  function baseSize(s) { var r = Math.min(120 / s.w, 42 / s.h); return { w: s.w * r, h: s.h * r }; }
  function sigImg(s, k) {
    var b = baseSize(s);
    var im = h('img', { src: s.src, alt: 'Chữ ký', draggable: 'false' });
    im.style.cssText = 'position:absolute;left:50%;top:50%;width:' + (b.w * s.scale * k) + 'px;height:' + (b.h * s.scale * k) + 'px;margin:0;max-width:none;pointer-events:none;' +
      'transform:translate(calc(-50% + ' + (s.x * k) + 'px),calc(-50% + ' + (s.y * k) + 'px)) rotate(' + s.rot + 'deg)';
    return im;
  }
  function P(cls, parts) { var p = h('p', { class: cls || '' }); (parts || []).forEach(function (x) { p.append(x.nodeType ? x : document.createTextNode(x)); }); return p; }
  function B(t) { return h('b', { text: t }); }
  function V(v, ph) { return v ? String(v) : (ph || ''); }
  function head(num, numCls, text) { return h('p', { class: 'uq-h ' + numCls }, h('span', { class: 'uq-n', text: num }), h('b', { text: text })); }

  function buildSheet() {
    var tpl = D.tpl, c = customer() || {};
    var dp = (run.date || T).split('-');
    var mp = (run.month || prevMonthStr(run.date || T)).split('-');
    var compMix = tpl.company || 'Công ty ...';
    var short = tpl.short ? 'Công ty ' + tpl.short : 'Công ty';
    var amt = Number(run.amount);
    var amtTxt = amt > 0 ? money(amt) : '................';
    var amtWords = amt > 0 ? words(amt) : 'Toàn bộ tiền chiết khấu tháng ' + Number(mp[1]) + ' năm ' + mp[0];
    var days = Number(run.days) > 0 ? run.days : '30';
    var sheet = h('div', { class: 'uq-sheet' });

    // đầu trang: bảng 3 cột, ô trái gộp (logo + tên công ty), 3 hàng bên phải
    var left = h('td', { class: 'uq-hl', rowspan: '3' }, tpl.logo ? h('img', { src: tpl.logo, alt: '' }) : h('div', { class: 'uq-nologo' }),
      h('p', { class: 'uq-hc', text: compMix.toLocaleUpperCase('vi') }));
    function row(a, b2, first) { var tr = h('tr', null); if (first) tr.append(left); tr.append(h('td', { class: 'uq-hb', text: a }), h('td', { class: 'uq-hb', text: b2 })); return tr; }
    sheet.append(h('table', { class: 'uq-head' }, row('Mã hiệu', tpl.code || '', true), row('Lần BH', tpl.ver || ''), row('Ngày BH', tpl.verDate || '')));
    sheet.append(h('p', { class: 'uq-gap' }));
    sheet.append(h('p', { class: 'uq-title', text: 'GIẤY ỦY QUYỀN NHẬN CHIẾT KHẤU' }));
    sheet.append(P('uq-i uq-a4', ['Căn cứ chức năng nhiệm vụ và quyền hạn của Ông/Bà: ', B(V(c.name))]));
    sheet.append(P('uq-i uq-a4', ['Có mã số mua hàng tại ' + short + ' là: ' + V(c.code)]));
    sheet.append(P('uq-a8', ['Hôm nay, ngày ' + dp[2] + ' tháng ' + dp[1] + ' năm ' + dp[0] + ' chúng tôi tiến hành thực hiện ủy quyền giải quyết công việc như sau:']));
    sheet.append(h('p', { class: 'uq-h uq-h1' }, h('span', { class: 'uq-n uq-n1', text: 'I.' }), h('b', { text: 'BÊN ỦY QUYỀN' })));
    sheet.append(P('uq-a3 uq-pre', ['Họ tên: Ông/Bà: ' + V(c.name) + ' . Chức vụ: ' + V(c.role, 'Chủ đại lý')]));
    sheet.append(P('uq-a3', ['Địa chỉ: ' + V(c.address)]));
    sheet.append(P('uq-a3 uq-pre', ['Số CMND: ' + V(c.cccd) + '  cấp ngày ' + V(c.cccdDate) + '   nơi cấp ' + V(c.cccdPlace)]));
    sheet.append(P('uq-a3', ['Số Điện thoại: ' + V(c.phone)]));
    sheet.append(P('uq-a3', [B('BÊN ĐƯỢC ỦY QUYỀN')]));
    sheet.append(P('uq-a3 uq-pre', ['Người được ủy quyền : Ông/Bà ' + V(c.dName) + '   Chức vụ:  ' + V(c.dRole, 'lái xe') + '      BKS ' + V(c.plate)]));
    sheet.append(P('uq-a3', ['Địa chỉ: ' + V(c.dAddress)]));
    sheet.append(P('uq-a3 uq-pre', ['Số CMND: ' + V(c.dCccd) + ' cấp ngày ' + V(c.dCccdDate) + '   nơi cấp ' + V(c.dCccdPlace)]));
    sheet.append(P('uq-a3', [B('NỘI DUNG ỦY QUYỀN')]));
    sheet.append(head('1.', 'uq-hn uq-hn1', 'Ủy quyền giải quyết công việc'));
    sheet.append(P('uq-l15 uq-a4', ['Bên được ủy quyền sẽ thay mặt cho bên ủy quyền thực hiện một số công việc trong phạm vi hợp đồng mua bán giữa ' + compMix.replace(/^CÔNG TY/, 'Công ty') + ' và Đại lý như sau:']));
    sheet.append(P('uq-l15', ['- Nộp tiền và Ký giấy nộp tiền (nếu có).']));
    sheet.append(P('uq-l15', ['- Nhận hàng hóa cũng như trách nhiệm kiểm tra hàng hóa (thức ăn chăn nuôi và nhận chiết khấu bằng hàng hóa là thức ăn chăn nuôi ) tại kho của ' + compMix + '.']));
    sheet.append(P('uq-l15 uq-pre', ['- Nhận tiền chiết khấu tháng ' + Number(mp[1]) + '.' + mp[0] + '   Số tiền: ' + amtTxt + ' Vnd ']));
    sheet.append(P('uq-l15', ['(Bằng chữ: ' + amtWords + ' )']));
    sheet.append(P('uq-l15', ['- Ký nhận vào bên mua hàng trên phiếu xuất kho, hóa đơn giá trị gia tăng tương ứng với việc xác nhận trách nhiệm đã nhận đầy đủ hàng hóa cũng như hóa đơn tài chính liên 2 giao cho người mua.']));
    sheet.append(head('2.', 'uq-hn uq-hn2', 'Trách nhiệm của người được ủy quyền'));
    sheet.append(P('uq-l115 uq-a3', ['- Thay mặt cho người ủy quyền giải quyết công việc trong phạm vi được ủy quyền ghi tại điểm 1 nêu trên.']));
    sheet.append(P('uq-l115 uq-a3', ['- Chịu trách nhiệm pháp lý về các công việc được ủy quyền trong suốt thời gian được ủy quyền hoặc đến khi có Ủy quyền khác thay thế.']));
    sheet.append(head('3.', 'uq-hn uq-hn3', 'Thời hạn ủy quyền'));
    sheet.append(P('uq-l115 uq-a3 uq-pre', ['- Giấy ủy quyền này có hiệu lưc trong vòng ' + days + '  ngày, kể từ ngày ' + dmy(run.date || T) + ' Trường hợp Giấy ủy quyền này đang có hiệu lực nhưng Bên Được Ủy Quyền có sự thay đổi về : họ tên người lái xe, biển số xe,.. thì Bên Ủy Quyền sẽ bổ sung Giấy Ủy Quyền khác cho phù hợp.']));
    sheet.append(h('div', { class: 'uq-sign' }, h('div', { class: 'uq-signtitle', text: 'Bên ủy quyền' }), sigNode(), h('div', { class: 'uq-signname', text: V(c.name) })));
    return sheet;
  }

  /* ---------- tách nền chữ ký ---------- */
  function gray(d, i) { return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; }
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
    for (y = 0; y < hh; y++) for (x = 0; x < w; x++) {
      var i = (y * w + x) * 4;
      var fx = Math.min(gw - 1, x / cell), fy = Math.min(gh - 1, y / cell);
      var b0 = bg[Math.floor(fy) * gw + Math.floor(fx)] || 255;
      var n = gray(d, i) / Math.max(40, b0);
      var a = (hi - n) / (hi - lo); a = a < 0 ? 0 : a > 1 ? 1 : a;
      if (a > 0.04) {
        var r = d[i], gg = d[i + 1], bb = d[i + 2], k = 0.55; // làm đậm màu mực
        d[i] = r * k; d[i + 1] = gg * k; d[i + 2] = bb * k;
        if (a > 0.25) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
      }
      d[i + 3] = Math.round(a * 255);
    }
    ctx.putImageData(img, 0, 0);
    if (maxX <= minX || maxY <= minY) return null;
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

  /* ---------- hộp thoại ---------- */
  function modal(title, body, actions) {
    var back = h('div', { class: 'uq-modal' });
    var box = h('div', { class: 'uq-box' }, h('h3', { text: title }), body, h.apply(null, ['div', { class: 'uq-actions' }].concat(actions)));
    back.append(box); document.body.append(back);
    var close = function () { back.remove(); };
    back.addEventListener('pointerdown', function (e) { if (e.target === back && back.dataset.lock !== '1') close(); });
    return { close: close, box: box, back: back };
  }
  function btn(text, fn, cls) { return h('button', { type: 'button', class: 'uq-btn ' + (cls || ''), text: text, onclick: fn }); }

  // Bước 1: lấy ảnh -> tách nền
  function photoFlow() {
    var inp = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    document.body.append(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      fileToCanvas(f, function (src) {
        var keep = document.createElement('canvas'); keep.width = src.width; keep.height = src.height; keep.getContext('2d').drawImage(src, 0, 0);
        var prev = h('div', { class: 'uq-checker' }), strength = 0.5, res = null;
        var slider = h('input', { type: 'range', min: '0', max: '100', value: '50' });
        var msg = h('p', { class: 'uq-note' });
        function run1() {
          var c = document.createElement('canvas'); c.width = keep.width; c.height = keep.height; c.getContext('2d').drawImage(keep, 0, 0);
          res = removeBg(c, strength);
          prev.replaceChildren();
          if (!res) { msg.textContent = 'Không thấy nét chữ ký. Hãy kéo thanh “Đậm / nhạt” sang phải hoặc chụp lại rõ hơn (ký bút đậm trên giấy trắng).'; return; }
          msg.textContent = 'Nền đã được tách. Kéo thanh nếu nét bị mất hoặc còn bóng nền.';
          var im = new Image(); im.src = res.toDataURL('image/png'); im.alt = 'Chữ ký đã tách nền'; prev.append(im);
        }
        slider.oninput = function () { strength = slider.value / 100; run1(); };
        run1();
        var m = modal('Tách nền chữ ký', h('div', null, prev, h('label', { class: 'uq-lab' }, 'Nét đậm / nhạt', slider), msg), [
          btn('Hủy', function () { m.close(); }),
          btn('Dùng chữ ký này', function () { if (!res) return; m.close(); setSig(res.toDataURL('image/png'), res.width, res.height); }, 'pri')
        ]);
      });
    };
    inp.click();
  }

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

  function setSig(src, w, hh) { sig = { src: src, w: w, h: hh, x: 0, y: 0, scale: 1, rot: 0 }; saveSig(); redraw(); editSig(); }

  // Chỉnh vị trí / xoay / kích cỡ
  function editSig() {
    if (!sig) { toast('Chưa có chữ ký'); return; }
    var K = 1.3, s = { x: sig.x, y: sig.y, scale: sig.scale, rot: sig.rot };
    var stage = h('div', { class: 'uq-stage' }, h('div', { class: 'uq-sigframe uq-sigedit', style: 'width:' + FW * K + 'px;height:' + FH * K + 'px' }));
    var fr = stage.firstChild, im = null;
    function paint() {
      if (im) im.remove();
      im = sigImg({ src: sig.src, w: sig.w, h: sig.h, x: s.x, y: s.y, scale: s.scale, rot: s.rot }, K);
      fr.append(im);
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
      h('p', { class: 'uq-note', text: 'Kéo chữ ký bằng 1 ngón để di chuyển. Dùng 2 ngón để phóng to / xoay. Khung nét đứt là ô ký trên giấy.' }), stage,
      h('label', { class: 'uq-lab' }, 'Kích cỡ ', l1, sc), h('label', { class: 'uq-lab' }, 'Xoay ', l2, ro)), [
      btn('Đặt lại', function () { s.x = 0; s.y = 0; s.scale = 1; s.rot = 0; sc.value = 100; ro.value = 0; syncLabels(); paint(); }),
      btn('Xong', function () { sig.x = s.x; sig.y = s.y; sig.scale = s.scale; sig.rot = s.rot; saveSig(); m.close(); redraw(); }, 'pri')
    ]);
    m.back.dataset.lock = '1';
  }

  /* ---------- form khách ---------- */
  var CF = [
    ['name', 'Họ tên chủ đại lý (bên ủy quyền)'], ['code', 'Mã số mua hàng'], ['role', 'Chức vụ', 'Chủ đại lý'], ['phone', 'Số điện thoại', '', 'tel'],
    ['address', 'Địa chỉ'], ['cccd', 'Số CMND/CCCD'], ['cccdDate', 'Ngày cấp (vd 12/06/2021)'], ['cccdPlace', 'Nơi cấp'],
    ['dName', 'Họ tên người được ủy quyền (lái xe)'], ['dRole', 'Chức vụ', 'lái xe'], ['plate', 'Biển số xe'], ['dAddress', 'Địa chỉ người được ủy quyền'],
    ['dCccd', 'Số CMND/CCCD người được ủy quyền'], ['dCccdDate', 'Ngày cấp'], ['dCccdPlace', 'Nơi cấp']
  ];
  function customer() { return D.customers.find(function (c) { return c.id === run.custId; }) || null; }
  function customerForm(c) {
    var isNew = !c; c = Object.assign({}, c || { id: uid() });
    var grid = h('div', { class: 'uq-grid' }), inputs = {};
    CF.forEach(function (f, i) {
      if (i === 8) grid.append(h('h4', { class: 'uq-span', text: 'Bên được ủy quyền (lái xe)' }));
      if (i === 0) grid.append(h('h4', { class: 'uq-span', text: 'Bên ủy quyền (đại lý)' }));
      var inp = h('input', { type: f[3] || 'text', placeholder: f[2] || '', value: c[f[0]] || '' });
      inputs[f[0]] = inp;
      grid.append(h('label', { class: 'uq-lab' + (/address|Address/.test(f[0]) ? ' uq-span' : '') }, f[1], inp));
    });
    var m = modal(isNew ? 'Thêm khách mới' : 'Sửa thông tin khách', grid, [
      btn('Hủy', function () { m.close(); }),
      btn('Lưu', function () {
        CF.forEach(function (f) { c[f[0]] = inputs[f[0]].value.trim(); });
        if (!c.name) { toast('Nhập họ tên đại lý'); return; }
        var i = D.customers.findIndex(function (x) { return x.id === c.id; });
        if (i >= 0) D.customers[i] = c; else D.customers.push(c);
        D.customers.sort(function (a, z) { return a.name.localeCompare(z.name, 'vi'); });
        run.custId = c.id; D.last = c.id; save(); m.close(); redraw(); toast('Đã lưu ' + c.name);
      }, 'pri')
    ]);
    m.back.dataset.lock = '1';
  }
  function tplForm() {
    var F = [['company', 'Tên công ty (vd: Công ty TNHH ...)'], ['short', 'Tên ngắn (dùng trong câu “mã số mua hàng tại Công ty …”)'], ['code', 'Mã hiệu biểu mẫu'], ['ver', 'Lần ban hành'], ['verDate', 'Ngày ban hành']];
    var grid = h('div', { class: 'uq-grid' }), inputs = {};
    F.forEach(function (f) { var i = h('input', { type: 'text', value: D.tpl[f[0]] || '' }); inputs[f[0]] = i; grid.append(h('label', { class: 'uq-lab uq-span' }, f[1], i)); });
    var logoInp = h('input', { type: 'file', accept: 'image/*' }), logo = D.tpl.logo || '';
    logoInp.onchange = function () { var f = logoInp.files[0]; if (!f) return; fileToCanvas(f, function (c) { var r = Math.min(1, 300 / c.width), o = document.createElement('canvas'); o.width = Math.round(c.width * r); o.height = Math.round(c.height * r); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); logo = o.toDataURL('image/png'); toast('Đã chọn logo'); }); };
    grid.append(h('label', { class: 'uq-lab uq-span' }, 'Logo (tùy chọn, chỉ lưu trên máy này)', logoInp));
    var m = modal('Mẫu giấy', h('div', null, h('p', { class: 'uq-note', text: 'Nhập 1 lần, lưu trên máy này. Thông tin này không nằm trong mã nguồn web.' }), grid), [
      btn('Hủy', function () { m.close(); }),
      btn('Xóa logo', function () { logo = ''; toast('Đã bỏ logo (bấm Lưu để áp dụng)'); }),
      btn('Lưu', function () { F.forEach(function (f) { D.tpl[f[0]] = inputs[f[0]].value.trim(); }); D.tpl.logo = logo; save(); m.close(); redraw(); }, 'pri')
    ]);
    m.back.dataset.lock = '1';
  }


  /* ---------- nhập từ file Word mẫu (đọc ngay trên máy, không gửi đi đâu) ---------- */
  function unzipEntry(buf, wanted) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), i = u8.length - 22;
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
    if (i < 0) throw new Error('zip');
    var n = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true);
    for (var k = 0; k < n; k++) {
      var cm = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      if (name === wanted) {
        var ln = dv.getUint16(lo + 26, true), le = dv.getUint16(lo + 28, true), data = u8.subarray(lo + 30 + ln + le, lo + 30 + ln + le + cs);
        if (cm === 0) return Promise.resolve(data);
        var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(data); w.close();
        return new Response(ds.readable).arrayBuffer().then(function (b2) { return new Uint8Array(b2); });
      }
      p += 46 + nl + el + cl;
    }
    return Promise.resolve(null);
  }
  function parseDocx(file, done) {
    file.arrayBuffer().then(function (buf) { return unzipEntry(buf, 'word/document.xml'); }).then(function (u8) {
      if (!u8) throw new Error('nodoc');
      var xml = new TextDecoder().decode(u8), doc = new DOMParser().parseFromString(xml, 'application/xml');
      var paras = [].slice.call(doc.getElementsByTagName('w:p')).map(function (p) { return [].slice.call(p.getElementsByTagName('w:t')).map(function (t) { return t.textContent; }).join(''); }).filter(function (t) { return t.trim(); });
      var find = function (re) { for (var i = 0; i < paras.length; i++) { var m = paras[i].match(re); if (m) return m; } return null; };
      var after = function (label) { var i = paras.findIndex(function (t) { return t.trim() === label; }); return i >= 0 ? (paras[i + 1] || '').trim() : ''; };
      var tpl = {}, m;
      if (paras[0] && /CÔNG TY/i.test(paras[0])) tpl.companyUpper = paras[0].trim();
      if ((m = find(/giữa (.+?) và (Đại lý|đại lý)/))) tpl.company = m[1].trim();
      if ((m = find(/tại Công ty (.+?) là/))) tpl.short = m[1].trim();
      tpl.code = after('Mã hiệu'); tpl.ver = after('Lần BH'); tpl.verDate = after('Ngày BH');
      var c = { id: uid() };
      if ((m = find(/của Ông\/Bà:\s*(.+)$/))) c.name = m[1].trim();
      if ((m = find(/mã số mua hàng.*?là:\s*(\d+)/))) c.code = m[1];
      var iA = paras.findIndex(function (t) { return /^BÊN ỦY QUYỀN/.test(t.trim()); }), iB = paras.findIndex(function (t) { return /^BÊN ĐƯỢC ỦY QUYỀN/.test(t.trim()); }), iC = paras.findIndex(function (t) { return /^NỘI DUNG ỦY QUYỀN/.test(t.trim()); });
      function block(a, z, pre) {
        var out = {}, L = paras.slice(a + 1, z);
        L.forEach(function (t) {
          var x;
          if ((x = t.match(/Chức vụ:\s*(.+?)(\s{2,}BKS\s*(.+))?\s*$/))) { out[pre + 'Role'] = x[1].trim(); if (x[3]) out.plate = x[3].trim(); }
          if ((x = t.match(/^Địa chỉ:\s*(.*)$/))) out[pre + 'Address'] = x[1].trim();
          if ((x = t.match(/CMND:\s*(\d+)/))) out[pre + 'Cccd'] = x[1];
          if ((x = t.match(/cấp ngày\s*([\d\/.\-]+)/))) out[pre + 'CccdDate'] = x[1];
          if ((x = t.match(/nơi cấp\s*(.+?)\s*$/))) out[pre + 'CccdPlace'] = x[1];
          if ((x = t.match(/Số Điện thoại:\s*(.+)$/))) out.phone = x[1].trim();
          if ((x = t.match(/Ông\/Bà\s+(.+?)\s{2,}Chức vụ/))) out.dName = x[1].trim();
        });
        return out;
      }
      if (iA >= 0 && iB > iA) { var a = block(iA, iB, ''); c.role = a.Role; c.address = a.Address; c.cccd = a.Cccd; c.cccdDate = a.CccdDate; c.cccdPlace = a.CccdPlace; c.phone = a.phone; }
      if (iB >= 0 && iC > iB) { var d = block(iB, iC, 'd'); c.dName = d.dName; c.dRole = d.dRole; c.plate = d.plate; c.dAddress = d.dAddress; c.dCccd = d.dCccd; c.dCccdDate = d.dCccdDate; c.dCccdPlace = d.dCccdPlace; }
      done(null, tpl, c);
    }).catch(function () { done(new Error('Không đọc được file Word (cần file .docx)')); });
  }
  function importDocx() {
    var inp = h('input', { type: 'file', accept: '.docx', style: 'display:none' }); document.body.append(inp);
    inp.onchange = function () {
      var f = inp.files[0]; inp.remove(); if (!f) return;
      parseDocx(f, function (err, tpl, c) {
        if (err) { toast(err.message); return; }
        if (tpl.company) D.tpl.company = tpl.company; else if (tpl.companyUpper) D.tpl.company = tpl.companyUpper;
        ['short', 'code', 'ver', 'verDate'].forEach(function (k) { if (tpl[k]) D.tpl[k] = tpl[k]; });
        var added = '';
        if (c.name && confirm('Thêm luôn khách “' + c.name + '” trong file này vào danh sách?')) { D.customers.push(c); D.customers.sort(function (a, z) { return a.name.localeCompare(z.name, 'vi'); }); run.custId = c.id; D.last = c.id; added = ' và khách ' + c.name; }
        save(); redraw(); toast('Đã nhập mẫu giấy' + added + '. Còn thiếu logo: bấm “Mẫu giấy” để chọn ảnh logo.');
      });
    };
    inp.click();
  }

  /* ---------- sao lưu ---------- */
  function exportJson() {
    var blob = new Blob([JSON.stringify({ tpl: Object.assign({}, D.tpl, { logo: '' }), customers: D.customers }, null, 1)], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'danh-sach-khach-uy-quyen.json' }); document.body.append(a); a.click(); a.remove();
  }
  function importJson() {
    var inp = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' }); document.body.append(inp);
    inp.onchange = function () {
      var f = inp.files[0]; inp.remove(); if (!f) return;
      var r = new FileReader(); r.onload = function () {
        try {
          var x = JSON.parse(r.result), n = 0;
          (x.customers || []).forEach(function (c) { if (!c || !c.name) return; var i = D.customers.findIndex(function (z) { return z.id === c.id; }); c.id = c.id || uid(); if (i >= 0) D.customers[i] = c; else D.customers.push(c); n++; });
          if (x.tpl) D.tpl = Object.assign({}, x.tpl, { logo: D.tpl.logo || '' });
          D.customers.sort(function (a, z) { return a.name.localeCompare(z.name, 'vi'); }); save(); redraw(); toast('Đã nhập ' + n + ' khách');
        } catch (e) { toast('File không đúng định dạng'); }
      }; r.readAsText(f);
    };
    inp.click();
  }

  function printSheet() {
    var old = document.getElementById('uq-print'); if (old) old.remove();
    var box = h('div', { id: 'uq-print' }, buildSheet()); document.body.append(box);
    var done = function () { box.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); }, 60);
  }

  /* ---------- giao diện chính ---------- */
  var root, listQ = '';
  function field(label, input) { return h('label', { class: 'uq-lab' }, label, input); }
  function redraw() { if (root && root.isConnected) mount(root); }

  function mount(el) {
    root = el; el.replaceChildren();
    css();
    var wrap = h('div', { class: 'uq' });
    wrap.append(h('p', { class: 'fc-muted', text: 'Chọn khách, ký, rồi chụp màn hình tờ giấy bên dưới gửi đi. Ngày hôm nay được điền tự động.' }));

    // khách
    var q = h('input', { type: 'search', placeholder: 'Tìm khách…', value: listQ });
    var sel = h('select', { 'aria-label': 'Chọn khách' });
    function fill() {
      sel.replaceChildren(h('option', { value: '', text: D.customers.length ? '— Chọn khách (' + D.customers.length + ') —' : '— Chưa có khách, bấm “＋ Khách mới” —' }));
      var f = listQ.trim().toLocaleLowerCase('vi');
      D.customers.filter(function (c) { return !f || (c.name + ' ' + (c.code || '') + ' ' + (c.dName || '') + ' ' + (c.plate || '')).toLocaleLowerCase('vi').indexOf(f) >= 0; })
        .forEach(function (c) { sel.append(h('option', { value: c.id, text: c.name + (c.code ? ' · ' + c.code : '') })); });
      sel.value = run.custId;
    }
    q.oninput = function () { listQ = q.value; fill(); };
    sel.onchange = function () { run.custId = sel.value; D.last = sel.value; save(); drawSheet(); };
    fill();
    var cardC = h('div', { class: 'uq-card' }, h('h3', { text: '1. Khách hàng' }), q, sel,
      h('div', { class: 'uq-row' },
        btn('＋ Khách mới', function () { customerForm(null); }, 'pri'),
        btn('Sửa', function () { var c = customer(); if (!c) { toast('Chọn khách trước'); return; } customerForm(c); }),
        btn('Nhân bản', function () { var c = customer(); if (!c) { toast('Chọn khách trước'); return; } var n = Object.assign({}, c, { id: uid() }); n.name = ''; customerForm(n); }),
        btn('Xóa', function () { var c = customer(); if (!c) { toast('Chọn khách trước'); return; } if (confirm('Xóa khách “' + c.name + '” khỏi danh sách?')) { D.customers = D.customers.filter(function (x) { return x.id !== c.id; }); run.custId = ''; D.last = ''; save(); redraw(); } })));
    wrap.append(cardC);

    // lần này
    var date = h('input', { type: 'date', value: run.date });
    var month = h('input', { type: 'month', value: run.month });
    var amount = h('input', { type: 'text', inputMode: 'numeric', placeholder: 'Để trống nếu “toàn bộ”', value: run.amount ? money(run.amount) : '' });
    var days = h('input', { type: 'number', min: '1', value: run.days });
    var words1 = h('small', { class: 'uq-note', text: run.amount ? words(run.amount) : '' });
    date.oninput = function () { if (date.value) { run.date = date.value; run.month = prevMonthStr(date.value); month.value = run.month; drawSheet(); } };
    month.oninput = function () { if (month.value) { run.month = month.value; drawSheet(); } };
    amount.oninput = function () { var v = amount.value.replace(/\D/g, ''); run.amount = v; amount.value = v ? money(v) : ''; words1.textContent = v ? words(v) : ''; drawSheet(); };
    days.oninput = function () { run.days = days.value; drawSheet(); };
    wrap.append(h('div', { class: 'uq-card' }, h('h3', { text: '2. Lần này' }),
      h('div', { class: 'uq-grid' }, field('Ngày làm giấy', date), field('Chiết khấu tháng', month), field('Số tiền (đ)', amount), field('Hiệu lực (ngày)', days)), words1));

    // chữ ký
    wrap.append(h('div', { class: 'uq-card' }, h('h3', { text: '3. Chữ ký' }),
      h('p', { class: 'uq-note', text: sig ? 'Đã có chữ ký (nhớ trên máy này, lần sau không cần ký lại).' : 'Chưa có chữ ký.' }),
      h('div', { class: 'uq-row' },
        btn('📷 Ảnh chữ ký', photoFlow, 'pri'), btn('✍️ Ký trực tiếp', drawFlow, 'pri'),
        sig ? btn('Chỉnh vị trí / xoay', editSig) : null,
        sig ? btn('Xóa chữ ký', function () { sig = null; saveSig(); redraw(); }) : null)));

    // thao tác
    wrap.append(h('div', { class: 'uq-row uq-main' },
      btn('🖨 In / lưu PDF', printSheet, 'pri'), btn('Mẫu giấy', tplForm),
      btn('Sao lưu khách', exportJson), btn('Nhập khách', importJson), btn('Nhập từ file Word', importDocx)));
    if (!D.tpl.company) wrap.append(h('p', { class: 'uq-warn', text: 'Bạn chưa nhập tên công ty / mã hiệu biểu mẫu. Bấm “Mẫu giấy” để nhập 1 lần.' }));

    var holder = h('div', { class: 'uq-holder' }, h('div', { class: 'uq-scale' }));
    wrap.append(holder);
    el.append(wrap);

    function drawSheet() {
      var sc = holder.firstChild; sc.replaceChildren(buildSheet());
      var s = Math.min(1, (holder.clientWidth || 794) / 794);
      sc.style.transform = 'scale(' + s + ')'; holder.style.height = (holder.firstChild.offsetHeight * s) + 'px';
    }
    drawSheet();
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (holder.isConnected) { var s = Math.min(1, (holder.clientWidth || 794) / 794); holder.firstChild.style.transform = 'scale(' + s + ')'; holder.style.height = (holder.firstChild.offsetHeight * s) + 'px'; } }); ro.observe(holder); }
  }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var st = h('style');
    st.textContent = [
      '.uq{display:grid;gap:12px}.uq-card{background:#fff;border:1px solid #e3e6ea;border-radius:14px;padding:14px;display:grid;gap:9px}.uq-card h3{margin:0;font-size:1rem}',
      '.uq input,.uq select{font:inherit;padding:10px 11px;border:1px solid #c5ccd3;border-radius:10px;width:100%;background:#fff}',
      '.uq-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.uq-span{grid-column:1/-1}.uq-grid h4{margin:6px 0 0;color:#a1202e}',
      '.uq-lab{display:grid;gap:4px;font-size:.84rem;font-weight:650;color:#37424c}.uq-lab input[type=range]{padding:0}',
      '.uq-row{display:flex;flex-wrap:wrap;gap:8px}.uq-btn{font:inherit;font-weight:650;padding:10px 13px;border-radius:10px;border:1px solid #c5ccd3;background:#fff;color:#222;cursor:pointer}.uq-btn.pri{background:#df2637;border-color:#df2637;color:#fff}',
      '.uq-note{color:#5a6670;font-size:.85rem;margin:0;line-height:1.45}.uq-warn{background:#fff3e9;color:#9a3e19;border-radius:10px;padding:10px 12px;margin:0;font-size:.88rem}',
      '.uq-holder{width:100%;overflow:hidden;background:#e9ecef;border-radius:10px;position:relative}.uq-scale{width:794px;transform-origin:0 0}',
      '.uq-sheet,.uq-sheet *{box-sizing:border-box}.uq-sheet{width:794px;min-height:1123px;background:#fff;padding:48px 60px 36px 54px;font-family:"Times New Roman",Times,serif;font-size:14.667px;line-height:1.332;color:#000;position:relative}',
      '.uq-sheet,.uq-sheet *{color:#000!important;font-family:"Times New Roman",Times,serif!important;letter-spacing:0!important;text-decoration:none!important;background:none}.uq-sheet p{margin:0;padding:0}.uq-pre{white-space:pre-wrap}',
      '.uq-head{border-collapse:collapse;table-layout:fixed;width:628px;margin-left:7px}.uq-head td{padding:0 7px;vertical-align:top;font-size:12.67px;line-height:1.332;height:27.5px}.uq-head td.uq-hb{border:1px solid #000;width:86px}.uq-head td.uq-hb+td.uq-hb{width:140px}',
      '.uq-hl{width:402px;border:0!important;padding:0 7px!important}.uq-hl img{display:block;width:79px;height:auto;margin-top:0}.uq-nologo{height:38px}.uq-hc{font-size:13.33px;line-height:1.332;margin-top:31px!important}',
      '.uq-gap{height:7px;font-size:5px;margin-bottom:8.5px!important}.uq-title{text-align:center;font-weight:700;font-size:20px;line-height:1.332;margin-bottom:8.2px!important}',
      '.uq-i{font-style:italic}.uq-a3{margin-bottom:4px!important}.uq-a4{margin-bottom:5.3px!important}.uq-a8{margin-bottom:10.7px!important}',
      '.uq-i,.uq-a3,.uq-a4,.uq-a8{line-height:1.28}.uq-a3{line-height:1.234}.uq-l15{line-height:1.725}.uq-l115{line-height:1.3225}',
      '.uq-h{display:flex;align-items:baseline}.uq-h b{font-size:14.667px}.uq-h1{margin-bottom:8px!important;line-height:1.15}.uq-hn{line-height:1.725;margin-bottom:3.5px!important}.uq-hn1{margin-top:6.5px!important}.uq-hn2{margin-bottom:6.3px!important}.uq-hn3{margin-top:-3.5px!important;margin-bottom:7px!important}.uq-n{display:inline-block;width:48px;font-size:16px;font-weight:400}.uq-h .uq-n1{width:28px;font-size:14.667px;font-weight:700}',
      '.uq-sign{margin:2px 0 0 401px;width:230px;text-align:center}.uq-signtitle{font-weight:700;font-size:16px;line-height:1.332;margin-left:30px}.uq-signname{font-weight:700;font-size:18.67px;margin-top:6px;min-height:26px}',
      '.uq-sigframe{position:relative;width:200px;height:65px;margin:2px 0 0 -4px}.uq-sigedit{margin:0;border:2px dashed #df2637;background:#fff}',
      '.uq-stage{display:grid;place-items:center;padding:30px 0;background:repeating-conic-gradient(#f2f3f5 0 25%,#fff 0 50%) 0 0/20px 20px;border-radius:10px;touch-action:none;user-select:none;overflow:hidden;margin:8px 0}',
      '.uq-modal{position:fixed;inset:0;background:#000a;z-index:9999;display:grid;place-items:center;padding:10px;overflow:auto}.uq-box{background:#fff;border-radius:16px;padding:16px;width:min(100%,520px);max-height:96vh;overflow:auto;display:grid;gap:10px}.uq-box h3{margin:0}',
      '.uq-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.uq-draw{width:100%;aspect-ratio:900/360;background:#fff;border:2px dashed #aab;border-radius:10px;touch-action:none}',
      '.uq-checker{background:repeating-conic-gradient(#e9ebee 0 25%,#fff 0 50%) 0 0/16px 16px;border-radius:10px;padding:10px;text-align:center;min-height:90px}.uq-checker img{max-width:100%;max-height:200px}',
      '.uq-toast{position:fixed;left:50%;bottom:86px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 16px;border-radius:10px;opacity:0;pointer-events:none;transition:opacity .2s;z-index:10000;font-size:.9rem}.uq-toast.on{opacity:.95}',
      '#uq-print{display:none}',
      '@media print{@page{size:A4;margin:0}body>*:not(#uq-print){display:none!important}#uq-print{display:block!important}#uq-print .uq-sheet{width:210mm;min-height:296mm;margin:0;padding:12.7mm 16mm 9.5mm 14.2mm}}',
      '@media(max-width:480px){.uq-grid{grid-template-columns:1fr}}'
    ].join('');
    document.head.append(st);
  }

  window.FarmUyQuyen = { mount: mount, words: words };
})();

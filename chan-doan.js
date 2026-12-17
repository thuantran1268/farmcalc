/* Tab "Chẩn đoán": chat hỏi triệu chứng để gợi ý bệnh gà, heo.
   Không dùng AI: so khớp mô tả của người dùng với cẩm nang bệnh (training/camnang.bin, mã hóa).
   Hình người dùng gửi chỉ hiển thị trên máy để đối chiếu với hình mẫu, KHÔNG được tải lên đâu cả. */
(function () {
  'use strict';
  var root = document.getElementById('fc-chat-root');
  if (!root) return;
  function T() { return window.FarmTraining && window.FarmTraining.api; }
  function G() { return window.farmPriceGate; }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function strip(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd'); }
  function visible() { return !root.closest('[hidden]'); }

  var D = null;                    // dữ liệu cẩm nang
  var CH = null;                   // trạng thái cuộc chat
  var pickerOpen = false, busy = false;
  var SGBY = {};
  function reset() {
    if (CH) CH.photos.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    CH = { msgs: [], sp: null, stage: null, days: null, signs: [], denied: [], photos: [], asked: false };
    pickerOpen = false;
    say('Chào bạn! Mình giúp gợi ý bệnh dựa trên giáo án Japfa. Con vật nào đang có vấn đề?', 'sp');
  }
  function say(text, ask) { CH.msgs.push({ who: 'bot', text: text, ask: ask || null }); }
  function userSays(text) { CH.msgs.push({ who: 'me', text: text }); }

  /* ---------- hiểu câu người dùng ---------- */
  function prep(text) {
    var t0 = ' ' + String(text || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
    var t1 = strip(t0);
    return { t0: t0, t1: t1, dia: t0 !== t1 };
  }
  function scan(kw, P) {
    var strict = kw.charAt(0) === '!', k = strict ? kw.slice(1) : kw;
    var useDia = strict && P.dia, hay = useDia ? P.t0 : P.t1, needle = useDia ? k : strip(k);
    var from = 0, i, res = null, selfNeg = /^(khong|chua|ko)/.test(strip(k).trim());
    while ((i = hay.indexOf(needle, from)) >= 0) {
      var before = strip(hay.slice(Math.max(0, i - 14), i));
      if (!selfNeg && /(khong|chua|ko|het) (co )?$/.test(before)) res = res || 'neg'; else return 'yes';
      from = i + 1;
    }
    return res;
  }
  function hit(kws, P) { for (var i = 0; i < kws.length; i++) if (scan(kws[i], P) === 'yes') return true; return false; }
  function negated(kws, P) { for (var i = 0; i < kws.length; i++) if (scan(kws[i], P) === 'neg') return true; return false; }
  var SPK = { ga: [' gà '], heo: [' heo ', '! lợn ', ' nái '] };
  var STK = {
    con: [' heo con', '! lợn con', 'theo mẹ', 'sơ sinh'],
    cai: ['cai sữa', 'sau cai', 'mới cai'],
    thit: [' heo thịt', '! lợn thịt', ' heo choai', 'vỗ béo'],
    nai: [' heo nái', '! lợn nái', ' nái ', ' nái đẻ', ' nái chửa', ' nái nuôi con']
  };
  function analyze(text) {
    var P = prep(text), out = { sp: null, stage: null, days: null, signs: [], denied: [] };
    var g = hit(SPK.ga, P), h = hit(SPK.heo, P);
    if (g && !h) out.sp = 'ga'; else if (h && !g) out.sp = 'heo';
    for (var k in STK) if (hit(STK[k], P)) { out.stage = k; break; }
    if (out.stage && !out.sp) out.sp = 'heo';
    var m = P.t1.match(/(\d+)\s*(ngay|tuan|thang)/);
    if (m) { var n = Number(m[1]); out.days = m[2] === 'ngay' ? n : m[2] === 'tuan' ? n * 7 : n * 30; }
    D.sg.forEach(function (s) {
      if (hit(s.kw, P)) out.signs.push(s.id);
      else if (negated(s.kw, P)) out.denied.push(s.id);
    });
    return out;
  }

  /* ---------- chấm điểm ---------- */
  function candidates() {
    if (!CH.sp || !CH.signs.length) return [];
    var res = [];
    D.benh.forEach(function (b) {
      if (b.sp !== CH.sp) return;
      var s = 0, hitIds = [];
      CH.signs.forEach(function (id) { if (b.s[id]) { s += b.s[id]; hitIds.push(id); } });
      if (!hitIds.length) return;
      CH.denied.forEach(function (id) { if (b.s[id] && b.s[id] >= 3) s -= b.s[id] / 2; });
      if (CH.stage && b.st) { if (b.st.indexOf(CH.stage) >= 0) s += 1; else s -= 3; }
      if (CH.days != null && b.d) { if (CH.days >= b.d[0] && CH.days <= b.d[1]) s += 2; else s -= 1; }
      if (s <= 0) return;
      res.push({ b: b, s: s, hit: hitIds, cov: hitIds.length / CH.signs.length });
    });
    res.sort(function (a, c) { return c.s - a.s || c.cov - a.cov; });
    return res;
  }
  function followUps(cands) {
    var top = cands.slice(0, 3); if (top.length < 2 && top.length === 0) return [];
    var score = {};
    top.forEach(function (c) {
      Object.keys(c.b.s).forEach(function (id) {
        if (CH.signs.indexOf(id) >= 0 || CH.denied.indexOf(id) >= 0) return;
        var shared = top.filter(function (x) { return x.b.s[id]; }).length;
        score[id] = (score[id] || 0) + c.b.s[id] * (shared < top.length ? 1.5 : 1);
      });
    });
    return Object.keys(score).sort(function (a, b) { return score[b] - score[a]; }).slice(0, 4);
  }

  /* ---------- Tra cứu MSD (chỉ là danh mục liên kết) ---------- */
  var MODE = 'dx', MSD = { sp: 'all', q: '' };
  function modeBar() {
    var bar = el('div', 'tr-chips cd-mode');
    [['dx', 'Chẩn đoán theo triệu chứng'], ['msd', 'Tra cứu MSD']].forEach(function (m) {
      var b = el('button', '', m[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(MODE === m[0]));
      b.onclick = function () { MODE = m[0]; build(); }; bar.append(b);
    });
    return bar;
  }
  function msdLinks(r) {
    var box = el('div', 'cd-msd-act');
    var en = el('a', 'vi', 'Mở bản gốc, rồi dịch bằng trình duyệt'); en.href = r.url;
    var vi = el('a', 'en', 'Thử dịch nhanh'); vi.href = window.FarmMSD.tr(r.url);
    [en, vi].forEach(function (a) { a.target = '_blank'; a.rel = 'noopener noreferrer'; box.append(a); });
    return box;
  }
  function msdPanel() {
    var M = window.FarmMSD, box = el('div', 'cd-msd');
    if (!M) { box.append(el('p', 'tr-note', 'Chưa tải được danh mục MSD. Tải lại trang rồi thử lại.')); root.append(box); return; }
    box.append(el('p', 'cd-warn', 'Danh mục này chỉ dẫn tới trang MSD Veterinary Manual (miễn phí, tiếng Anh, viết cho bác sĩ thú y). Nội dung thuộc bản quyền MSD nên ứng dụng không sao chép, chỉ mở liên kết. Cách đọc tiếng Việt ổn định nhất: mở bản gốc rồi dùng nút dịch của trình duyệt (Safari: bấm aA rồi chọn Dịch sang Tiếng Việt; Chrome: bấm dấu ba chấm rồi chọn Dịch). Nút Thử dịch nhanh qua Google Dịch có thể tự quay về tiếng Anh sau vài giây. Bản dịch máy có thể sai tên thuốc, liều dùng, thời gian ngưng thuốc: hãy đối chiếu bản gốc và hỏi bác sĩ thú y.'));
    var chips = el('div', 'tr-chips');
    [['all', 'Tất cả'], ['ga', 'Gà'], ['heo', 'Heo']].forEach(function (c) {
      var b = el('button', '', c[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(MSD.sp === c[0]));
      b.onclick = function () { MSD.sp = c[0]; draw(); }; chips.append(b);
    });
    var inp = el('input', 'cd-msd-q'); inp.type = 'search'; inp.placeholder = 'Gõ tên bệnh (tiếng Việt hoặc tiếng Anh)…'; inp.value = MSD.q; inp.setAttribute('aria-label', 'Tìm bệnh');
    var out = el('div', 'cd-msd-list');
    inp.oninput = function () { MSD.q = inp.value; draw(); };
    function draw() {
      chips.querySelectorAll('button').forEach(function (b, i) { b.setAttribute('aria-pressed', String(MSD.sp === ['all', 'ga', 'heo'][i])); });
      out.replaceChildren();
      var q = strip(MSD.q).toLowerCase().trim(), last = '', n = 0;
      M.list.forEach(function (r) {
        if (MSD.sp !== 'all' && r.sp !== MSD.sp) return;
        if (q && strip(r.vi + ' ' + r.en + ' ' + r.g).toLowerCase().indexOf(q) < 0) return;
        var key = r.sp + '|' + r.g;
        if (key !== last) { out.append(el('h3', 'cd-msd-g', (r.sp === 'ga' ? 'Gà · ' : 'Heo · ') + r.g)); last = key; }
        var a = el('div', 'cd-msd-row');
        a.append(el('strong', '', r.vi), el('small', '', r.en), msdLinks(r)); out.append(a); n++;
      });
      if (!n) out.append(el('p', 'tr-note', 'Không thấy bệnh nào khớp. Thử gõ tên tiếng Anh hoặc ít chữ hơn.'));
    }
    box.append(chips, inp, out); root.append(box); draw();
  }

  /* ---------- vẽ ---------- */
  var log, sugg, picker, input;
  function build() {
    root.replaceChildren(); root.className = 'cd-wrap';
    var head = el('div', 'cd-head');
    head.append(el('h1', '', 'Chẩn đoán bệnh'), el('p', 'cd-sub', 'Hỏi đáp theo triệu chứng để gợi ý bệnh gà, heo từ giáo án Japfa.'));
    root.append(head);
    root.append(modeBar());
    if (MODE === 'msd') { msdPanel(); return; }
    var api = T();
    if (!api || !(G() && G().user && G().user() && G().user().email)) { lock(); return; }
    if (!D) { loading(); return; }
    if (!CH) reset();
    var warn = el('p', 'cd-warn', 'Chỉ là gợi ý tham khảo, không thay bác sĩ thú y. Cần mổ khám và xét nghiệm để khẳng định. Ứng dụng chưa tự đọc được hình bệnh: hình bạn gửi chỉ để đối chiếu mắt thường với hình mẫu và không được tải lên đâu cả.');
    log = el('div', 'cd-log'); log.setAttribute('aria-live', 'polite');
    sugg = el('div', 'cd-sugg'); picker = el('div', 'cd-pick');
    root.append(warn, log, sugg, picker, composer());
    draw();
  }
  function lock() {
    var c = el('div', 'tr-card');
    c.append(el('h2', '', '🔒 Cần đăng nhập'), el('p', 'tr-note', 'Mục Chẩn đoán dành cho tài khoản đã đăng ký. Đăng nhập hoặc đăng ký (miễn phí) để dùng.'));
    var g = G(); if (g && g.panel) c.append(g.panel('mục Chẩn đoán'));
    root.append(c);
  }
  function loading() {
    var api = T(); var p = el('p', 'tr-note', 'Đang mở cẩm nang…'); root.append(p);
    api.ready().then(function (d) { D = d.cam; D.sg.forEach(function (s) { SGBY[s.id] = s; }); D.decks = d.decks; if (visible()) build(); })
      .catch(function () {
        p.remove(); var c = el('div', 'tr-card');
        var miss = /404|PGRST202|function|Could not find/i.test(api.err());
        c.append(el('h2', '', miss ? 'Chưa kích hoạt' : 'Chưa mở được cẩm nang'), el('p', 'tr-note', miss ? 'Máy chủ chưa có quyền xem cẩm nang. Admin cần chạy file SQL kích hoạt Đào tạo một lần.' : api.err() + '. Kiểm tra mạng rồi thử lại.'));
        var b = el('button', 'tr-btn', 'Thử lại'); b.type = 'button'; b.onclick = function () { api.retry(); build(); }; c.append(b); root.append(c);
      });
  }
  function relevantSigns() {
    var ids = {};
    D.benh.forEach(function (b) { if (!CH.sp || b.sp === CH.sp) Object.keys(b.s).forEach(function (k) { ids[k] = 1; }); });
    return D.sg.filter(function (s) { return ids[s.id]; });
  }
  function draw() {
    drawLog(); drawSugg(); drawPicker();
  }
  function drawLog() {
    log.replaceChildren();
    var lastAsk = -1; CH.msgs.forEach(function (m, i) { if (m.ask) lastAsk = i; });
    CH.msgs.forEach(function (m, i) {
      var row = el('div', 'cd-row ' + m.who);
      var bub = el('div', 'cd-bub');
      if (m.img) { var im = el('img', 'cd-img'); im.src = m.img; im.alt = 'Hình bạn gửi'; bub.append(im); }
      if (m.text) bub.append(el('span', '', m.text));
      row.append(bub); log.append(row);
      if (m.ask && i === lastAsk && !m.done) log.append(askChips(m));
    });
  }
  function askChips(m) {
    var box = el('div', 'cd-chips');
    var opts = m.ask === 'sp' ? [['🐔 Gà', 'ga'], ['🐖 Heo', 'heo']] : [['Heo con theo mẹ', 'con'], ['Heo cai sữa', 'cai'], ['Heo thịt', 'thit'], ['Heo nái', 'nai'], ['Chưa rõ', '']];
    opts.forEach(function (o) {
      var b = el('button', '', o[0]); b.type = 'button';
      b.onclick = function () {
        m.done = true;
        if (m.ask === 'sp') { CH.sp = o[1]; userSays(o[0].replace(/^\S+ /, '')); if (o[1] === 'heo') say('Heo ở giai đoạn nào?', 'stage'); else afterBasics(); }
        else { CH.stage = o[1] || null; userSays(o[0]); afterBasics(); }
        draw(); scrollEnd();
      };
      box.append(b);
    });
    return box;
  }
  function afterBasics() {
    say('Bạn mô tả những gì đang thấy (ví dụ: “sưng mặt, chảy mũi hôi”, “tiêu chảy phân lẫn máu, 5 ngày tuổi”). Hoặc bấm “Chọn dấu hiệu” bên dưới. Bạn có thể gửi hình để đối chiếu với hình mẫu.');
    pickerOpen = true;
  }
  function labels(ids) { return ids.map(function (i) { return SGBY[i].t; }); }
  function drawSugg() {
    sugg.replaceChildren();
    var c = candidates();
    if (!CH.sp) return;
    if (!CH.signs.length) return;
    var head = el('div', 'cd-sh');
    head.append(el('h2', '', 'Gợi ý theo mô tả'));
    head.append(el('p', 'cd-have', 'Dấu hiệu đã ghi nhận: ' + labels(CH.signs).join('; ')));
    sugg.append(head);
    if (!c.length) { sugg.append(el('p', 'tr-note', 'Chưa có bệnh nào trong cẩm nang khớp với các dấu hiệu này. Hãy thêm dấu hiệu hoặc nhờ bác sĩ thú y mổ khám.')); return; }
    if (CH.signs.length < 2) sugg.append(el('p', 'cd-thin', 'Mới có 1 dấu hiệu nên chưa đủ để gợi ý chắc. Cho mình thêm dấu hiệu nhé.'));
    var maxS = c[0].s;
    c.slice(0, 4).forEach(function (x, i) {
      var card = el('div', 'cd-card' + (i === 0 && CH.signs.length >= 2 ? ' top' : ''));
      var top = el('div', 'cd-ctop');
      top.append(el('strong', '', (i + 1) + '. ' + x.b.name));
      var bar = el('div', 'cd-bar'); var f = el('i'); f.style.width = Math.max(12, Math.round(x.s * 100 / maxS)) + '%'; bar.append(f);
      card.append(top, bar);
      card.append(el('p', 'cd-match', 'Khớp ' + x.hit.length + '/' + CH.signs.length + ' dấu hiệu bạn nêu: ' + labels(x.hit).join('; ')));
      var miss = Object.keys(x.b.s).filter(function (id) { return CH.signs.indexOf(id) < 0 && x.b.s[id] >= 2 && SGBY[id].g !== 'Mổ khám'; }).sort(function (a, b) { return x.b.s[b] - x.b.s[a]; }).slice(0, 3);
      if (miss.length) card.append(el('p', 'cd-miss', 'Bệnh này thường còn: ' + labels(miss).join('; ').toLowerCase()));
      if (x.b.who) card.append(el('p', 'cd-who', '🎯 ' + x.b.who));
      var api = T();
      if (x.b.hinh && x.b.hinh.length) {
        var gal = el('div', 'tr-gal cd-gal'); x.b.hinh.slice(0, 3).forEach(function (h) { gal.append(api.thumb(h)); }); card.append(gal);
      }
      var ml = window.FarmMSD && window.FarmMSD.forDisease ? window.FarmMSD.forDisease(x.b.id) : [];
      if (ml.length) {
        var mb = el('div', 'cd-card-msd'); mb.append(el('p', 'cd-miss', 'Đọc thêm trên MSD (tiếng Anh, tự dịch bằng trình duyệt):'));
        ml.forEach(function (r) { var w = el('div', 'cd-card-msd-r'); w.append(el('span', '', r.vi), msdLinks(r)); mb.append(w); });
        card.append(mb);
      }
      sugg.append(card);
    });
    var fu = followUps(c);
    if (fu.length) {
      var q = el('div', 'cd-fu'); q.append(el('h3', '', 'Để chắc hơn, bạn có thấy…?'));
      fu.forEach(function (id) {
        var r = el('div', 'cd-q'); r.append(el('span', '', SGBY[id].t));
        var y = el('button', 'yes', 'Có'); y.type = 'button'; y.onclick = function () { addSign(id); userSays('Có: ' + SGBY[id].t); say(ackLine(), null); draw(); scrollEnd(); };
        var n = el('button', 'no', 'Không'); n.type = 'button'; n.onclick = function () { CH.denied.push(id); userSays('Không: ' + SGBY[id].t); say('Đã ghi nhận.', null); draw(); scrollEnd(); };
        r.append(y, n); q.append(r);
      });
      sugg.append(q);
    }
  }
  function ackLine() { return 'Đã cập nhật gợi ý bên dưới.'; }
  function addSign(id) { if (CH.signs.indexOf(id) < 0) CH.signs.push(id); var k = CH.denied.indexOf(id); if (k >= 0) CH.denied.splice(k, 1); }
  function drawPicker() {
    picker.replaceChildren();
    if (!pickerOpen) return;
    picker.append(el('h3', '', 'Chọn dấu hiệu bạn thấy'));
    var groups = {}, order = [];
    relevantSigns().forEach(function (s) { if (!groups[s.g]) { groups[s.g] = []; order.push(s.g); } groups[s.g].push(s); });
    order.forEach(function (g) {
      var box = el('div', 'cd-grp'); box.append(el('h4', '', g));
      var chips = el('div', 'cd-chips');
      groups[g].forEach(function (s) {
        var b = el('button', '', s.t); b.type = 'button'; b.setAttribute('aria-pressed', String(CH.signs.indexOf(s.id) >= 0));
        b.onclick = function () {
          var k = CH.signs.indexOf(s.id);
          if (k >= 0) CH.signs.splice(k, 1); else addSign(s.id);
          drawSugg(); drawPicker();
        };
        chips.append(b);
      });
      box.append(chips); picker.append(box);
    });
  }
  function composer() {
    var box = el('div', 'cd-comp');
    var tools = el('div', 'cd-tools');
    var pk = el('button', 'cd-t', 'Chọn dấu hiệu'); pk.type = 'button'; pk.onclick = function () { pickerOpen = !pickerOpen; drawPicker(); if (pickerOpen) picker.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    var rs = el('button', 'cd-t', 'Làm lại'); rs.type = 'button'; rs.onclick = function () { reset(); draw(); window.scrollTo(0, 0); };
    tools.append(pk, rs);
    var row = el('div', 'cd-in');
    var cam = el('button', 'cd-cam', '📷'); cam.type = 'button'; cam.setAttribute('aria-label', 'Gửi hình để đối chiếu');
    var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    cam.onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      var u = URL.createObjectURL(f); CH.photos.push(u);
      CH.msgs.push({ who: 'me', img: u });
      say('Mình đã nhận hình, nhưng chưa tự đọc được hình để kết luận bệnh. Bạn nhìn hình rồi chọn các dấu hiệu thấy ở bảng bên dưới, sau đó đối chiếu với hình mẫu trong phần gợi ý nhé.');
      if (!CH.sp) say('Trước hết, con vật là gà hay heo?', 'sp');
      pickerOpen = true; file.value = ''; draw(); scrollEnd();
    };
    input = el('input', 'cd-text'); input.type = 'text'; input.placeholder = 'Mô tả dấu hiệu: sưng mặt, tiêu chảy…'; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Mô tả dấu hiệu');
    var send = el('button', 'cd-send', 'Gửi'); send.type = 'button';
    function go() {
      var t = input.value.trim(); if (!t) return;
      input.value = ''; userSays(t);
      var a = analyze(t), notes = [];
      if (a.sp && a.sp !== CH.sp) { CH.sp = a.sp; notes.push(a.sp === 'ga' ? 'gà' : 'heo'); markDone(); }
      if (a.stage) { CH.stage = a.stage; notes.push({ con: 'heo con theo mẹ', cai: 'heo cai sữa', thit: 'heo thịt', nai: 'heo nái' }[a.stage]); markDone(); }
      if (a.days != null) CH.days = a.days;
      var fresh = a.signs.filter(function (id) { return CH.signs.indexOf(id) < 0; });
      a.signs.forEach(addSign);
      a.denied.forEach(function (id) { if (CH.signs.indexOf(id) < 0 && CH.denied.indexOf(id) < 0) CH.denied.push(id); });
      if (!CH.sp) { say('Mình ghi nhận ' + (fresh.length ? labels(fresh).join('; ').toLowerCase() : 'mô tả của bạn') + '. Trước hết, con vật là gà hay heo?', 'sp'); }
      else if (fresh.length) say('Đã ghi nhận: ' + labels(fresh).join('; ').toLowerCase() + (a.days != null ? ' (' + a.days + ' ngày tuổi)' : '') + '.');
      else if (notes.length || a.days != null) say('Đã ghi nhận ' + (notes.join(', ') || a.days + ' ngày tuổi') + '.');
      else { say('Mình chưa nhận ra dấu hiệu nào trong câu này. Bạn thử mô tả ngắn (ví dụ “gà sưng mặt, chảy mũi hôi”) hoặc bấm chọn ở bảng bên dưới.'); pickerOpen = true; }
      draw(); scrollEnd();
    }
    function markDone() { CH.msgs.forEach(function (m) { if (m.ask) m.done = true; }); }
    send.onclick = go; input.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    row.append(cam, input, send, file);
    box.append(tools, row);
    return box;
  }
  function scrollEnd() { setTimeout(function () { var c = root.querySelector('.cd-comp'); if (c) c.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, 40); }

  function clearAll() { if (CH) CH.photos.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} }); CH = null; D = null; }
  window.FarmDiagnose = { show: function () { build(); } };
  window.addEventListener('farm-gate', function () { if (visible()) build(); });
  window.addEventListener('farm-prices-lock', function () { clearAll(); if (visible()) build(); });
})();

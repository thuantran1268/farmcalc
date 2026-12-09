/* Mục Đào tạo: giáo án (slide), bảng vaccine, ôn bài.
   Nội dung nằm trong thư mục training/ ở dạng MÃ HÓA (AES-GCM). Chìa khóa chỉ được máy chủ trao
   cho tài khoản đã đăng nhập (RPC farmcalc_training_key) và chỉ giữ trong bộ nhớ trang, không lưu lại. */
(function () {
  'use strict';
  var VER = '1';
  var root = document.getElementById('fc-learn-root');
  if (!root) return;
  var KEY = null, DATA = null, LOADING = null, LOADERR = '';
  var S = { tab: 'cam', group: 'all', q: '', prog: 'ga-de', quiz: null, benh: null };
  var imgCache = new Map();

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase(); }
  function hex2b(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function G() { return window.farmPriceGate; }
  function loggedIn() { var g = G(); try { return !!(g && g.user && g.user().email); } catch (e) { return false; } }

  async function getKey() {
    if (KEY) return KEY;
    var g = G(); if (!g) throw new Error('Chưa sẵn sàng');
    var hex = await g.gameRpc('farmcalc_training_key', {});
    if (typeof hex !== 'string' || hex.length !== 64) throw new Error('Không nhận được quyền xem');
    KEY = await crypto.subtle.importKey('raw', hex2b(hex), { name: 'AES-GCM' }, false, ['decrypt']);
    return KEY;
  }
  async function fetchBin(path) {
    var r = await fetch('training/' + path + '?v=' + VER);
    if (!r.ok) throw new Error('Không tải được (' + r.status + ')');
    var b = new Uint8Array(await r.arrayBuffer());
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await getKey(), b.subarray(12));
  }
  function loadData() {
    if (DATA) return Promise.resolve(DATA);
    if (LOADING) return LOADING;
    var dec = function (buf) { return JSON.parse(new TextDecoder().decode(buf)); };
    LOADING = Promise.all([fetchBin('index.bin'), fetchBin('camnang.bin')]).then(function (r) {
      var d = dec(r[0]), c = dec(r[1]);
      d.byId = {}; d.decks.forEach(function (x) { d.byId[x.id] = x; });
      d.cam = c; d.camById = {};
      c.benh.forEach(function (x) { d.camById[x.id] = x; });
      c.chung.forEach(function (x) { d.camById[x.id] = x; });
      DATA = d; LOADERR = ''; return d;
    }).catch(function (e) { LOADERR = String(e && e.message || e); throw e; }).finally(function () { LOADING = null; });
    return LOADING;
  }
  async function getImg(path) {
    if (imgCache.has(path)) return imgCache.get(path);
    var buf = await fetchBin(path);
    var url = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' }));
    imgCache.set(path, url);
    if (imgCache.size > 40) { var k = imgCache.keys().next().value; URL.revokeObjectURL(imgCache.get(k)); imgCache.delete(k); }
    return url;
  }

  /* ---------- khung chính ---------- */
  var TABS = ['cam', 'vaccine', 'quiz', 'slides'];
  var head, searchIn, tabsBox, body;
  function build() {
    root.replaceChildren();
    root.className = 'tr-wrap';
    head = el('div', 'tr-head');
    head.append(el('h1', '', 'Đào tạo'), el('p', 'tr-sub', 'Cẩm nang bệnh gà, heo (biên soạn lại từ giáo án), chương trình vaccine và ôn bài.'));
    root.append(head);
    body = el('div', 'tr-body'); body.setAttribute('aria-live', 'polite');
    if (!loggedIn()) { lockView(); return; }
    if (!DATA) { loadingView(); return; }
    searchIn = el('input', 'tr-search'); searchIn.type = 'search'; searchIn.placeholder = 'Tìm bệnh, triệu chứng, thuốc…'; searchIn.setAttribute('aria-label', 'Tìm trong cẩm nang'); searchIn.value = S.q; searchIn.autocomplete = 'off';
    searchIn.oninput = function () { S.q = searchIn.value; S.benh = null; tabsBox.hidden = S.q.trim().length >= 2; drawBody(); };
    tabsBox = el('div', 'tr-tabs'); tabsBox.hidden = S.q.trim().length >= 2;
    [['cam', 'Cẩm nang'], ['vaccine', 'Vaccine'], ['quiz', 'Ôn bài'], ['slides', 'Slide gốc']].forEach(function (t) {
      var b = el('button', '', t[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(S.tab === t[0]));
      b.onclick = function () { S.tab = t[0]; S.benh = null; tabsBox.querySelectorAll('button').forEach(function (x, i) { x.setAttribute('aria-pressed', String(TABS[i] === S.tab)); }); drawBody(); };
      tabsBox.append(b);
    });
    root.append(searchIn, tabsBox, body);
    drawBody();
  }
  function lockView() {
    DATA = null; KEY = null; imgCache.forEach(function (u) { URL.revokeObjectURL(u); }); imgCache.clear(); closeViewer();
    var c = el('div', 'tr-card');
    c.append(el('h2', '', '🔒 Cần đăng nhập'), el('p', 'tr-note', 'Mục Đào tạo dành cho tài khoản đã đăng ký. Đăng nhập hoặc đăng ký (miễn phí) để xem giáo án.'));
    var g = G(); if (g && g.panel) c.append(g.panel('mục Đào tạo'));
    body.append(c); root.append(body);
  }
  function loadingView() {
    body.append(el('p', 'tr-note', LOADERR ? '' : 'Đang mở kho giáo án…'));
    root.append(body);
    if (LOADERR) { errView(); return; }
    loadData().then(function () { if (visible()) build(); }).catch(function () { if (visible()) { body.replaceChildren(); errView(); } });
  }
  function errView() {
    var c = el('div', 'tr-card');
    var miss = /404|PGRST202|function|Could not find/i.test(LOADERR);
    c.append(el('h2', '', miss ? 'Mục Đào tạo chưa được kích hoạt' : 'Chưa mở được giáo án'));
    c.append(el('p', 'tr-note', miss ? 'Máy chủ chưa có quyền xem. Admin cần chạy file SQL kích hoạt Đào tạo một lần.' : LOADERR + '. Kiểm tra mạng rồi thử lại.'));
    var b = el('button', 'tr-btn', 'Thử lại'); b.type = 'button'; b.onclick = function () { LOADERR = ''; KEY = null; build(); }; c.append(b);
    body.append(c); if (!body.parentNode) root.append(body);
  }
  function visible() { return !root.closest('[hidden]'); }

  function drawBody() {
    body.replaceChildren();
    var q = S.q.trim();
    if (q.length >= 2) return drawSearch(q);
    if (S.benh && DATA.camById[S.benh]) return drawBenh(DATA.camById[S.benh]);
    if (S.tab === 'cam') drawCam();
    else if (S.tab === 'slides') drawLessons();
    else if (S.tab === 'vaccine') drawVaccine();
    else drawQuiz();
  }

  /* ---------- bài giảng ---------- */
  var GN = { ga: 'Gà', heo: 'Heo', chung: 'Thuốc và quản lý chung' };
  function drawLessons() {
    var chips = el('div', 'tr-chips');
    [['all', 'Tất cả'], ['ga', 'Gà'], ['heo', 'Heo'], ['chung', 'Chung']].forEach(function (g) {
      var b = el('button', '', g[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(S.group === g[0]));
      b.onclick = function () { S.group = g[0]; drawBody(); }; chips.append(b);
    });
    body.append(chips);
    ['ga', 'heo', 'chung'].forEach(function (g) {
      if (S.group !== 'all' && S.group !== g) return;
      var list = DATA.decks.filter(function (d) { return d.g === g; });
      if (!list.length) return;
      body.append(el('h2', 'tr-h2', GN[g]));
      list.forEach(function (d) {
        var b = el('button', 'tr-deck'); b.type = 'button';
        b.append(el('strong', '', d.title), el('small', '', (d.sub ? d.sub + ' · ' : '') + d.pages.length + ' slide'));
        b.onclick = function () { openViewer(d, 0); };
        body.append(b);
      });
    });
  }

  /* ---------- cẩm nang ---------- */
  function openBenh(id) { S.benh = id; S.q = ''; if (searchIn) searchIn.value = ''; if (tabsBox) tabsBox.hidden = false; drawBody(); window.scrollTo(0, 0); }
  function thumb(h) {
    var b = el('button', 'tr-th'); b.type = 'button';
    var im = el('img'); im.alt = ''; im.loading = 'lazy';
    var cap = el('small', '', h[2]);
    b.append(im, cap);
    getImg(h[0] + '/' + String(h[1]).padStart(2, '0') + '.bin').then(function (u) { im.src = u; }).catch(function () { b.classList.add('err'); });
    b.onclick = function () { openSlide(h[0], h[1]); };
    return b;
  }
  function openSlide(deckId, n) {
    var d = DATA && DATA.byId[deckId]; if (!d) return;
    var idx = 0; d.pages.forEach(function (p, k) { if (p.n === n) idx = k; });
    openViewer(d, idx);
  }
  function benhCard(b) {
    var c = el('button', 'tr-deck'); c.type = 'button';
    c.append(el('strong', '', b.name), el('small', '', b.tl || b.who || ''));
    c.onclick = function () { openBenh(b.id); };
    return c;
  }
  function drawCam() {
    var chips = el('div', 'tr-chips');
    [['all', 'Tất cả'], ['ga', 'Gà'], ['heo', 'Heo'], ['chung', 'Chung']].forEach(function (g) {
      var b = el('button', '', g[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(S.group === g[0]));
      b.onclick = function () { S.group = g[0]; drawBody(); }; chips.append(b);
    });
    body.append(chips);
    body.append(el('p', 'tr-note', 'Mỗi bệnh được gom từ các bài giảng thành một trang: dấu hiệu, bệnh tích, bệnh dễ nhầm, xử lý, phòng bệnh, kèm hình mẫu. Muốn hỏi nhanh theo triệu chứng, dùng tab “Chẩn đoán” ở thanh dưới.'));
    var C = DATA.cam;
    [['ga', 'Bệnh trên gà'], ['heo', 'Bệnh trên heo'], ['chung', 'Kiến thức chung']].forEach(function (g) {
      if (S.group !== 'all' && S.group !== g[0]) return;
      var list = g[0] === 'chung' ? C.chung : C.benh.filter(function (b) { return b.sp === g[0]; });
      if (!list.length) return;
      body.append(el('h2', 'tr-h2', g[1]));
      list.forEach(function (b) { body.append(benhCard(b)); });
    });
  }
  var SEC = [['ly', 'Nguyên nhân, cách lây'], ['dh', 'Dấu hiệu nhận biết'], ['bt', 'Bệnh tích khi mổ khám'], ['nham', 'Dễ nhầm với bệnh nào'], ['cd', 'Chẩn đoán'], ['xl', 'Xử lý (theo giáo án)'], ['pb', 'Phòng bệnh'], ['luu', 'Cần nhớ']];
  function drawBenh(b) {
    var back = el('button', 'tr-back', '‹ Cẩm nang'); back.type = 'button'; back.onclick = function () { S.benh = null; drawBody(); window.scrollTo(0, 0); };
    body.append(back);
    var c = el('div', 'tr-card'); c.append(el('h2', '', b.name));
    if (b.alias && b.alias.length) c.append(el('p', 'tr-alias', 'Còn gọi: ' + b.alias.join(', ')));
    if (b.who) c.append(el('p', 'tr-who', '🎯 ' + b.who));
    if (b.tl) c.append(el('p', 'tr-tl', b.tl));
    body.append(c);
    if (b.sec) {
      b.sec.forEach(function (x) { var k = el('div', 'tr-card tr-sec'); k.append(el('h3', '', x[0]), el('p', '', x[1])); body.append(k); });
    }
    SEC.forEach(function (sx) {
      var v = b[sx[0]]; if (!v || !v.length) return;
      var k = el('div', 'tr-card tr-sec'); k.append(el('h3', '', sx[1]));
      if (sx[0] === 'nham') {
        v.forEach(function (n) { var r = el('div', 'tr-nham'); r.append(el('strong', '', n[0]), el('span', '', n[1])); k.append(r); });
      } else {
        var ul = el('ul', 'tr-notes'); v.forEach(function (t) { ul.append(el('li', '', t)); }); k.append(ul);
      }
      body.append(k);
    });
    if (b.hinh && b.hinh.length) {
      var g = el('div', 'tr-card tr-sec'); g.append(el('h3', '', 'Hình mẫu để so sánh'), el('p', 'tr-note', 'Chạm vào hình để xem lớn, vuốt để xem các slide kế bên.'));
      var gal = el('div', 'tr-gal'); b.hinh.forEach(function (h) { gal.append(thumb(h)); }); g.append(gal); body.append(g);
    }
    if (b.src && b.src.length) {
      var r = el('div', 'tr-card tr-sec'); r.append(el('h3', '', 'Slide gốc'));
      b.src.forEach(function (id) { var d = DATA.byId[id]; if (!d) return; var x = el('button', 'tr-btn alt', d.title); x.type = 'button'; x.onclick = function () { openViewer(d, 0); }; r.append(x); });
      body.append(r);
    }
    body.append(el('p', 'tr-note', 'Nội dung biên soạn lại từ giáo án nội bộ Japfa để tham khảo. Liều thuốc và phác đồ cần theo hướng dẫn của bác sĩ thú y.'));
  }

  /* ---------- tìm kiếm ---------- */
  function snippet(text, toks) {
    var w = String(text || '').split(/\s+/), at = -1;
    for (var i = 0; i < w.length && at < 0; i++) { var nw = norm(w[i]); if (toks.some(function (t) { return nw.indexOf(t) >= 0; })) at = i; }
    if (at < 0) return w.slice(0, 14).join(' ');
    return (at > 6 ? '… ' : '') + w.slice(Math.max(0, at - 6), at + 14).join(' ') + (at + 14 < w.length ? ' …' : '');
  }
  function drawSearch(q) {
    var toks = norm(q).split(/\s+/).filter(Boolean), out = [];
    DATA.decks.forEach(function (d) {
      var tn = norm(d.title);
      var titleHit = toks.every(function (t) { return tn.indexOf(t) >= 0; }), added = 0;
      d.pages.forEach(function (p, i) { var pt = norm(p.t); if (toks.every(function (t) { return pt.indexOf(t) >= 0; })) { out.push({ d: d, i: i, p: p }); added++; } });
      if (titleHit && !added) out.push({ d: d, i: 0, p: d.pages[0] });
    });
    var camHits = [];
    DATA.cam.benh.concat(DATA.cam.chung).forEach(function (b) {
      var h = norm([b.name, (b.alias || []).join(' '), b.tl, b.who, [].concat(b.ly || [], b.dh || [], b.bt || [], b.cd || [], b.xl || [], b.pb || [], b.luu || []).join(' '), (b.nham || []).map(function (n) { return n.join(' '); }).join(' '), (b.sec || []).map(function (n) { return n.join(' '); }).join(' ')].join(' '));
      if (toks.every(function (t) { return h.indexOf(t) >= 0; })) camHits.push(b);
    });
    var vac = [];
    DATA.vaccines.forEach(function (pr) { pr.groups.forEach(function (g) { g.rows.forEach(function (r) { var h = norm([r.name, r.dis, r.route, r.age, r.type].join(' ')); if (toks.every(function (t) { return h.indexOf(t) >= 0; })) vac.push({ pr: pr, r: r }); }); }); });
    if (camHits.length) { body.append(el('h2', 'tr-h2', 'Trong cẩm nang (' + camHits.length + ' mục)')); camHits.forEach(function (b) { body.append(benhCard(b)); }); }
    if (!out.length && !vac.length && !camHits.length) { body.append(el('p', 'tr-note', 'Không thấy kết quả cho "' + q + '". Thử từ khóa ngắn hơn (ví dụ: coryza, tiêu chảy, vaccine).')); return; }
    if (vac.length) {
      body.append(el('h2', 'tr-h2', 'Trong bảng vaccine'));
      vac.slice(0, 8).forEach(function (v) {
        var b = el('button', 'tr-deck'); b.type = 'button';
        b.append(el('strong', '', v.r.name), el('small', '', v.pr.title + ' · ' + (v.r.age || 'Trạm ấp') + (v.r.dis ? ' · ' + v.r.dis : '')));
        b.onclick = function () { S.prog = v.pr.id; S.tab = 'vaccine'; S.q = ''; build(); };
        body.append(b);
      });
    }
    if (out.length) {
      body.append(el('h2', 'tr-h2', 'Trong slide gốc (' + out.length + ' slide)'));
      out.slice(0, camHits.length ? 8 : 40).forEach(function (o) {
        var b = el('button', 'tr-deck'); b.type = 'button';
        b.append(el('strong', '', o.d.title), el('small', '', 'Slide ' + o.p.n + ' · ' + snippet(o.p.t, toks)));
        b.onclick = function () { openViewer(o.d, o.i); };
        body.append(b);
      });
      if (out.length > (camHits.length ? 8 : 40)) body.append(el('p', 'tr-note', 'Còn ' + (out.length - (camHits.length ? 8 : 40)) + ' kết quả nữa. Gõ thêm từ khóa để thu hẹp.'));
    }
  }

  /* ---------- trình xem slide ---------- */
  var openOv = null;
  function openViewer(deck, idx) {
    closeViewer();
    var n = deck.pages.length, i = Math.max(0, Math.min(idx, n - 1)), zoom = false, token = 0;
    var ov = el('div', 'tr-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', deck.title);
    var top = el('div', 'tr-ov-top');
    var close = el('button', 'tr-ov-x', '✕'); close.type = 'button'; close.setAttribute('aria-label', 'Đóng');
    var ttl = el('div', 'tr-ov-title', deck.title), cnt = el('div', 'tr-ov-cnt');
    var zb = el('button', 'tr-ov-z', '🔍'); zb.type = 'button'; zb.setAttribute('aria-label', 'Phóng to / thu nhỏ');
    top.append(close, ttl, cnt, zb);
    var stage = el('div', 'tr-stage'), img = el('img', 'tr-img'); img.alt = ''; var spin = el('div', 'tr-spin', 'Đang mở…');
    stage.append(img, spin);
    var bar = el('div', 'tr-ov-bot');
    var prev = el('button', 'tr-nav', '‹ Trước'), next = el('button', 'tr-nav', 'Tiếp ›'); prev.type = next.type = 'button';
    var rg = el('input', 'tr-range'); rg.type = 'range'; rg.min = 0; rg.max = n - 1; rg.value = i; rg.setAttribute('aria-label', 'Chọn slide');
    bar.append(prev, rg, next);
    ov.append(top, stage, bar);
    document.body.append(ov); document.body.classList.add('tr-lock'); openOv = { ov: ov, key: onKey };
    function onKey(e) { if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); }
    document.addEventListener('keydown', onKey);
    async function show() {
      var my = ++token; cnt.textContent = (i + 1) + '/' + n; rg.value = i; prev.disabled = i === 0; next.disabled = i === n - 1;
      spin.hidden = false; spin.textContent = 'Đang mở…'; img.style.opacity = '.25';
      try {
        var u = await getImg(deck.pages[i].f); if (my !== token) return;
        img.src = u; img.alt = 'Slide ' + deck.pages[i].n + ' – ' + deck.title; img.style.opacity = '1'; spin.hidden = true; stage.scrollTo(0, 0);
        if (i + 1 < n) getImg(deck.pages[i + 1].f).catch(function () {});
      } catch (e) { if (my === token) { spin.textContent = 'Không mở được slide. Kiểm tra mạng.'; } }
    }
    function go(d) { var j = i + d; if (j < 0 || j >= n) return; i = j; show(); }
    prev.onclick = function () { go(-1); }; next.onclick = function () { go(1); };
    rg.oninput = function () { i = Number(rg.value); show(); };
    close.onclick = closeViewer;
    zb.onclick = function () { zoom = !zoom; ov.classList.toggle('tr-zoom', zoom); };
    var sx = 0, sy = 0, multi = false;
    stage.addEventListener('touchstart', function (e) { multi = e.touches.length > 1; sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (zoom || multi) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); }, { passive: true });
    close.focus(); show();
    openOv.pageOf = function () { return i; };
  }
  function closeViewer() {
    if (!openOv) return; document.removeEventListener('keydown', openOv.key); openOv.ov.remove(); openOv = null; document.body.classList.remove('tr-lock');
  }

  /* ---------- bảng vaccine ---------- */
  function drawVaccine() {
    var chips = el('div', 'tr-chips');
    DATA.vaccines.forEach(function (p) { var b = el('button', '', p.title); b.type = 'button'; b.setAttribute('aria-pressed', String(S.prog === p.id)); b.onclick = function () { S.prog = p.id; drawBody(); }; chips.append(b); });
    body.append(chips);
    var p = DATA.vaccines.filter(function (x) { return x.id === S.prog; })[0] || DATA.vaccines[0];
    body.append(el('p', 'tr-note', 'Chương trình vaccine Japfa áp dụng từ 20/7/2026, có thể thay đổi theo dịch tễ từng vùng. Làm vaccine khi gà khỏe mạnh.'));
    p.groups.forEach(function (g) {
      body.append(el('h2', 'tr-h2', g.label));
      g.rows.forEach(function (r) {
        var c = el('div', 'tr-vrow' + (r.note ? ' note' : ''));
        if (r.age) c.append(el('div', 'tr-vage', r.age));
        var m = el('div', 'tr-vmain'); m.append(el('strong', '', r.name));
        if (r.dis) m.append(el('span', '', 'Phòng: ' + r.dis));
        var meta = [r.type, r.route].filter(Boolean).join(' · '); if (meta) m.append(el('small', '', meta));
        c.append(m); body.append(c);
      });
    });
    if (p.notes.length) {
      body.append(el('h2', 'tr-h2', 'Lưu ý'));
      var ul = el('ul', 'tr-notes'); p.notes.forEach(function (n) { ul.append(el('li', '', n)); }); body.append(ul);
    }
  }

  /* ---------- ôn bài ---------- */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function topicName(k) {
    if (k.indexOf('v:') === 0) { var p = DATA.vaccines.filter(function (x) { return x.id === k.slice(2); })[0]; return 'Vaccine ' + (p ? p.title.toLowerCase() : ''); }
    return DATA.byId[k] ? DATA.byId[k].title : k;
  }
  function drawQuiz() {
    var Q = S.quiz;
    if (!Q) {
      body.append(el('p', 'tr-note', 'Trả lời nhanh để ôn lại kiến thức. Mỗi lượt 10 câu, đáp án có giải thích và nút xem lại slide.'));
      var topics = []; DATA.quiz.forEach(function (x) { if (topics.indexOf(x.d) < 0) topics.push(x.d); });
      var all = el('button', 'tr-btn', 'Bắt đầu: tất cả chủ đề'); all.type = 'button'; all.onclick = function () { startQuiz(null); }; body.append(all);
      body.append(el('h2', 'tr-h2', 'Hoặc chọn một chủ đề'));
      topics.forEach(function (k) { var cnt = DATA.quiz.filter(function (x) { return x.d === k; }).length; var b = el('button', 'tr-deck'); b.type = 'button'; b.append(el('strong', '', topicName(k)), el('small', '', cnt + ' câu')); b.onclick = function () { startQuiz(k); }; body.append(b); });
      return;
    }
    if (Q.i >= Q.list.length) {
      var pct = Math.round(Q.score * 100 / Q.list.length);
      var c = el('div', 'tr-card'); c.append(el('h2', '', 'Kết quả: ' + Q.score + '/' + Q.list.length + ' câu đúng'), el('p', 'tr-note', pct >= 80 ? 'Rất tốt! Bạn nắm khá chắc nội dung.' : pct >= 50 ? 'Khá ổn. Xem lại các slide ở câu sai để nhớ lâu hơn.' : 'Nên đọc lại giáo án rồi làm lại bài ôn.'));
      var again = el('button', 'tr-btn', 'Làm lại'); again.type = 'button'; again.onclick = function () { startQuiz(Q.topic); };
      var back = el('button', 'tr-btn alt', 'Chọn chủ đề khác'); back.type = 'button'; back.onclick = function () { S.quiz = null; drawBody(); };
      c.append(again, back); body.append(c); return;
    }
    var it = Q.list[Q.i];
    var card = el('div', 'tr-card');
    card.append(el('small', 'tr-qno', 'Câu ' + (Q.i + 1) + '/' + Q.list.length + ' · ' + topicName(it.d)), el('h2', 'tr-q', it.q));
    var opts = el('div', 'tr-opts');
    it.opts.forEach(function (o, k) {
      var b = el('button', 'tr-opt', o.t); b.type = 'button';
      if (Q.done) { b.disabled = true; if (o.ok) b.classList.add('ok'); else if (k === Q.pick) b.classList.add('bad'); }
      b.onclick = function () { if (Q.done) return; Q.done = true; Q.pick = k; if (o.ok) Q.score++; drawBody(); };
      opts.append(b);
    });
    card.append(opts);
    if (Q.done) {
      var ok = it.opts[Q.pick].ok;
      card.append(el('p', 'tr-why ' + (ok ? 'ok' : 'bad'), (ok ? '✅ Đúng. ' : '❌ Chưa đúng. ') + it.why));
      var row = el('div', 'tr-row');
      var ref = refButton(it); if (ref) row.append(ref);
      var nx = el('button', 'tr-btn', Q.i + 1 >= Q.list.length ? 'Xem kết quả' : 'Câu tiếp'); nx.type = 'button'; nx.onclick = function () { Q.i++; Q.done = false; Q.pick = null; drawBody(); window.scrollTo(0, 0); };
      row.append(nx); card.append(row);
    }
    body.append(card);
  }
  function refButton(it) {
    var b = el('button', 'tr-btn alt', 'Xem lại'); b.type = 'button';
    if (it.d.indexOf('v:') === 0) { b.textContent = 'Xem bảng vaccine'; b.onclick = function () { S.prog = it.d.slice(2); S.tab = 'vaccine'; build(); window.scrollTo(0, 0); }; return b; }
    var d = DATA.byId[it.d]; if (!d) return null;
    var idx = 0; d.pages.forEach(function (p, k) { if (p.n === it.p) idx = k; });
    b.textContent = 'Xem slide ' + it.p; b.onclick = function () { openViewer(d, idx); }; return b;
  }
  function startQuiz(topic) {
    var pool = DATA.quiz.filter(function (x) { return !topic || x.d === topic; });
    var list = shuffle(pool).slice(0, 10).map(function (x) {
      var opts = shuffle([{ t: x.a, ok: true }].concat(x.w.map(function (t) { return { t: t, ok: false }; })));
      return { q: x.q, why: x.why, d: x.d, p: x.p, opts: opts };
    });
    S.quiz = { topic: topic, list: list, i: 0, score: 0, done: false, pick: null };
    S.tab = 'quiz'; drawBody(); window.scrollTo(0, 0);
  }

  window.FarmTraining = {
    show: function (o) { if (o && o.benh) { S.tab = 'cam'; S.benh = o.benh; S.q = ''; } build(); },
    api: {
      loggedIn: loggedIn, ready: loadData, img: getImg, openSlide: openSlide,
      err: function () { return LOADERR; }, retry: function () { LOADERR = ''; KEY = null; DATA = null; },
      thumb: thumb, norm: norm
    }
  };
  window.addEventListener('farm-gate', function () { if (visible()) build(); });
  window.addEventListener('farm-prices-lock', function () { DATA = null; KEY = null; imgCache.forEach(function (u) { URL.revokeObjectURL(u); }); imgCache.clear(); closeViewer(); if (visible()) build(); });
})();

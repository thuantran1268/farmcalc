/* FarmCalc · Bảng quy trình / đơn cám trong mục Bảng giá.
 * - Nút "＋" trên từng sản phẩm thêm sản phẩm vào bảng.
 * - Mỗi dòng: chính sách riêng (đ/kg) và số kg cho 1 con; bảng tính giá cả quy trình.
 * - Bảng hiện trong khung nhỏ; chạm ra ngoài thì thu gọn thành nút ở góc dưới màn hình.
 * Dữ liệu chỉ lưu trên máy này (localStorage).
 * window.FarmPlan.addButton(product, {company, policy}) · window.FarmPlan.setCatalog(products)
 */
(function (root) {
  'use strict';
  var KEY = 'farmcalc-plan-v1';
  var money = function (n) { return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(n || 0)); };
  var num = function (v) { var n = Number(String(v == null ? '' : v).replace(/\s/g, '').replace(/\./g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
  var short = function (n) { n = Math.round(n || 0); if (n >= 1e9) return (n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ'; if (n >= 1e6) return (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tr'; return money(n) + ' đ'; };

  var S = load();
  var catalogById = {};
  var open = false, active = false, flashId = '';

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.lines)) return { heads: 1, title: s.title || '', lines: s.lines }; } catch (e) {}
    return { heads: 1, title: '', lines: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- giá mới nhất từ bảng giá ---------- */
  function setCatalog(list) {
    catalogById = {};
    (list || []).forEach(function (p) { catalogById[p.id] = p; });
    var changed = false;
    S.lines.forEach(function (l) {
      var p = catalogById[l.id];
      if (p && (p.priceKg !== l.priceKg || p.bag !== l.bag)) { l.priceKg = p.priceKg; l.bag = p.bag; l.invoiceBag = p.invoiceBag; changed = true; }
    });
    if (changed) save();
    draw();
  }

  /* ---------- tính toán ---------- */
  function calc() {
    var heads = S.heads || 1, t = { kgHead: 0, costHead: 0, kgAll: 0, costAll: 0, bags: 0, rows: [] };
    S.lines.forEach(function (l) {
      var net = Math.max(0, (l.priceKg || 0) - (l.policy || 0));
      var kgHead = l.kg || 0, kgAll = kgHead * heads;
      var bags = l.bag ? Math.ceil(kgAll / l.bag - 1e-9) : 0;
      var r = { l: l, net: net, perHead: net * kgHead, kgAll: kgAll, costAll: net * kgAll, bags: bags };
      t.rows.push(r); t.kgHead += kgHead; t.costHead += r.perHead; t.kgAll += kgAll; t.costAll += r.costAll; t.bags += bags;
    });
    t.avg = t.kgHead ? t.costHead / t.kgHead : 0;
    var listSum = 0, polSum = 0;
    S.lines.forEach(function (l) { listSum += (l.priceKg || 0) * (l.kg || 0); polSum += Math.min(l.priceKg || 0, l.policy || 0) * (l.kg || 0); });
    t.listAvg = t.kgHead ? listSum / t.kgHead : 0;
    t.polAvg = t.kgHead ? polSum / t.kgHead : 0;
    t.bagAvg = t.avg * 25;
    return t;
  }

  /* ---------- nút thêm trên từng sản phẩm ---------- */
  function addButton(p, ctx) {
    var b = el('button', 'plan-add');
    b.type = 'button';
    var has = S.lines.some(function (l) { return l.id === p.id; });
    b.textContent = has ? '✓' : '＋';
    b.title = has ? 'Đã có trong bảng quy trình' : 'Thêm vào bảng quy trình';
    b.setAttribute('aria-label', (has ? 'Đã thêm ' : 'Thêm ') + p.code + ' vào bảng quy trình');
    if (has) b.classList.add('on');
    b.onclick = function (e) {
      e.stopPropagation();
      if (!S.lines.some(function (l) { return l.id === p.id; })) {
        S.lines.push({ id: p.id, company: (ctx && ctx.company) || p.company || '', brand: p.brand || '', code: p.code, description: p.description || '',
          bag: p.bag, priceKg: p.priceKg, invoiceBag: p.invoiceBag, policy: (ctx && ctx.policy) || 0, kg: p.bag || 25 });
        save();
      }
      b.textContent = '✓'; b.classList.add('on');
      flashId = p.id; open = false; draw();
      bubble.classList.remove('bump'); void bubble.offsetWidth; bubble.classList.add('bump');
    };
    return b;
  }

  /* ---------- khung bảng + nút thu gọn ---------- */
  var shade = el('div', 'plan-shade'), panel = el('section', 'plan-panel'), bubble = el('button', 'plan-bubble');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Bảng quy trình cám');
  bubble.type = 'button';
  shade.onclick = function () { show(false); };
  bubble.onclick = function () { show(true); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) show(false); });

  function mount() { if (!shade.isConnected) document.body.append(shade, panel, bubble); }
  function show(v) { open = !!v; mount(); draw(); }

  function draw() {
    mount();
    var vis = active && S.lines.length > 0;
    shade.hidden = panel.hidden = !(vis && open);
    bubble.hidden = !(vis && !open);
    document.body.classList.toggle('plan-open', vis && open);
    if (!vis) return;
    var t = calc();
    bubble.replaceChildren(el('span', 'pb-ic', '📋'), el('span', 'pb-t', S.lines.length + ' mã · ' + short(t.costHead) + (S.heads > 1 ? '/con' : '')));
    if (!open) return;

    var keepScroll = panel.scrollTop;
    panel.replaceChildren();
    var head = el('div', 'plan-head');
    var ttl = el('input', 'plan-title'); ttl.type = 'text'; ttl.placeholder = 'Tên bảng (vd: Báo giá trại anh Ba)'; ttl.value = S.title; ttl.maxLength = 80;
    ttl.oninput = function () { S.title = ttl.value; save(); };
    var close = el('button', 'plan-x', '⌄'); close.type = 'button'; close.setAttribute('aria-label', 'Thu gọn'); close.onclick = function () { show(false); };
    head.append(ttl, close);
    panel.append(head);

    var list = el('div', 'plan-list');
    t.rows.forEach(function (r, idx) {
      var l = r.l, row = el('div', 'plan-row' + (l.id === flashId ? ' flash' : ''));
      var top = el('div', 'plan-rtop');
      var name = el('div', 'plan-name');
      name.append(el('b', null, (idx + 1) + '. ' + l.code), el('span', null, ' ' + (l.brand || l.company) + ' · ' + l.bag + 'kg · ' + l.description));
      var rm = el('button', 'plan-rm', '×'); rm.type = 'button'; rm.setAttribute('aria-label', 'Bỏ ' + l.code);
      rm.onclick = function () { S.lines = S.lines.filter(function (x) { return x !== l; }); save(); refreshCatalogMarks(); draw(); };
      top.append(name, rm);
      var line = el('div', 'plan-line');
      function field(label, value, on, unit) {
        var w = el('label', 'plan-f'); var i = el('input'); i.type = 'number'; i.inputMode = 'decimal'; i.min = '0'; i.step = 'any'; i.value = value ? String(value) : '';
        i.placeholder = '0'; i.setAttribute('aria-label', label); i.onchange = function () { on(num(i.value)); save(); draw(); };
        w.append(el('span', null, label), i, el('small', null, unit)); return w;
      }
      line.append(
        field('CS', l.policy, function (v) { l.policy = v; }, 'đ/kg'),
        field('SL', l.kg, function (v) { l.kg = v; }, 'kg'));
      var res = el('div', 'plan-res');
      res.append(el('b', null, money(r.net) + ' đ/kg'), el('span', 'plan-tot', money(r.perHead) + ' đ'));
      line.append(res);
      row.append(top, line);
      list.append(row);
    });
    panel.append(list);

    var sum = el('div', 'plan-sum');
    var line = function (a, b, strong) { var d = el('div', 'plan-sl' + (strong ? ' big' : '')); d.append(el('span', null, a), el('b', null, b)); return d; };
    [line(S.heads > 1 ? 'Cám / con' : 'Tổng cám', money(t.kgHead) + ' kg'),
      line('Giá bình quân cả quy trình', money(t.avg) + ' đ/kg', true),
      line('Quy ra 1 bao 25 kg', money(t.bagAvg) + ' đ'),
      t.polAvg > 0 ? line('Giá niêm yết bình quân', money(t.listAvg) + ' đ/kg') : null,
      t.polAvg > 0 ? line('Chính sách bình quân', '− ' + money(t.polAvg) + ' đ/kg') : null,
      line(S.heads > 1 ? 'Tiền cám / con' : 'Tổng tiền cám', money(t.costHead) + ' đ', true)].forEach(function (d) { if (d) sum.append(d); });
    if (S.heads > 1) sum.append(line('Cả đàn ' + money(S.heads) + ' con', money(t.kgAll) + ' kg · ' + money(t.bags) + ' bao'), line('Tổng tiền cả đàn', money(t.costAll) + ' đ', true));
    var acts = el('div', 'plan-acts');
    var cp = el('button', 'plan-btn pri', 'Chép gửi Zalo'); cp.type = 'button';
    cp.onclick = async function () { var txt = textOf(t); try { await navigator.clipboard.writeText(txt); cp.textContent = 'Đã chép ✓'; setTimeout(function () { cp.textContent = 'Chép gửi Zalo'; }, 1800); } catch (e) { window.prompt('Chép nội dung này:', txt); } };
    var clr = el('button', 'plan-btn', 'Xóa hết'); clr.type = 'button';
    clr.onclick = function () { if (clr.dataset.sure) { S.lines = []; S.title = ''; save(); refreshCatalogMarks(); open = false; draw(); } else { clr.dataset.sure = '1'; clr.textContent = 'Bấm lần nữa để xóa'; setTimeout(function () { delete clr.dataset.sure; clr.textContent = 'Xóa hết'; }, 2500); } };
    acts.append(cp, clr);
    sum.append(acts);
    panel.append(sum);
    panel.scrollTop = keepScroll;
    if (flashId) { var f = panel.querySelector('.plan-row.flash'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); flashId = ''; }
  }

  function textOf(t) {
    var h = S.heads > 1, per = h ? '/con' : '', num = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'], bar = '━━━━━━━━━━━━━━';
    var out = ['🌾 BÁO GIÁ QUY TRÌNH CÁM'];
    if (S.title) out.push('📌 ' + S.title);
    if (h) out.push('🐔 Quy mô: ' + money(S.heads) + ' con');
    out.push(bar);
    var save = 0;
    t.rows.forEach(function (r, i) {
      var l = r.l, d = Math.min(l.priceKg || 0, l.policy || 0);
      save += d * (l.kg || 0);
      out.push((num[i] || (i + 1) + '.') + ' ' + [l.brand || l.company, l.code].join(' ') + (l.description ? ' – ' + l.description : ''));
      out.push('   💰 ' + money(r.net) + ' đ/kg' + (l.bag ? ' (≈ ' + money(r.net * l.bag) + ' đ/bao ' + l.bag + 'kg)' : ''));
      if (d > 0) out.push('   🎁 Ưu đãi giảm ' + money(d) + ' đ/kg (giá gốc ' + money(l.priceKg) + ')');
      if (l.kg) out.push('   📦 Dùng ' + money(l.kg) + ' kg' + per + ' → ' + money(r.perHead) + ' đ' + per);
    });
    out.push(bar, '✅ TỔNG QUY TRÌNH');
    out.push('• Tổng lượng cám: ' + money(t.kgHead) + ' kg' + per);
    out.push('• Tổng tiền cám: ' + money(t.costHead) + ' đ' + per);
    out.push('• Giá bình quân: ' + money(t.avg) + ' đ/kg (≈ ' + money(t.bagAvg) + ' đ/bao 25kg)');
    if (save > 0) out.push('• Tổng ưu đãi: ' + money(save) + ' đ' + per);
    if (h) out.push('• Cả đàn ' + money(S.heads) + ' con: ' + money(t.kgAll) + ' kg (' + money(t.bags) + ' bao) = ' + money(t.costAll) + ' đ');
    out.push(bar, 'Anh/chị cần tư vấn thêm hoặc chốt đơn, nhắn em ngay ạ 🙏');
    return out.join('\n');
  }

  function refreshCatalogMarks() {
    var ids = {}; S.lines.forEach(function (l) { ids[l.id] = 1; });
    document.querySelectorAll('.plan-add[data-pid]').forEach(function (b) { var on = !!ids[b.dataset.pid]; b.classList.toggle('on', on); b.textContent = on ? '✓' : '＋'; });
  }
  var _add = addButton;
  addButton = function (p, ctx) { var b = _add(p, ctx); b.dataset.pid = p.id; return b; };

  /* Chỉ hiện ở mục Bảng giá: tự nhận biết khi danh sách bảng giá đang hiện trên màn hình. */
  setInterval(function () {
    var h = document.querySelector('#feed-section .cat-head');
    var now = !!(h && h.offsetParent !== null);
    if (now !== active) { active = now; if (!active) open = false; draw(); }
  }, 400);

  root.FarmPlan = { addButton: function (p, c) { return addButton(p, c); }, setCatalog: setCatalog, open: function () { show(true); } };
})(window);

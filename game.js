/* Mini game "Gom đàn về trại" – game đi cảnh chủ đề chăn nuôi cho FarmCalc.
   Tự chạy trong #fc-game-root, không cần thư viện ngoài. Hình vẽ và hiệu ứng đều vẽ bằng code.
   Sửa màn chơi: xem mảng L1, L2, L3 bên dưới (mỗi ký tự là 1 ô 16x16 điểm ảnh).
   # cỏ  = đất  M bùn  ~ nước  B bao cám  - tấm ván  L lá sen trên mặt nước (đứng được từ trên)  ? thùng quà
   c hạt cám  e trứng  r chuột  f cáo  q quạ  F Cáo Già  k cờ hồi sinh  P điểm xuất phát  G chuồng (đích) */
(function () {
  'use strict';
  var root = document.getElementById('fc-game-root');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';

  var W = 256, H = 176, T = 16, ROWS = 11, LEVEL_TIME = 300;
  var L1=["............................................................................................................................................",
"............................................................................................................................................",
"...............................................................................c............................................................",
"............................................................................................................................e...............",
".............c....................................................e.........................................................B...............",
"............?.?.........cccc..........e.........................----..........?B?..........................................BB...............",
".......................------.........B..................ccccc..........................................c.................BBB...............",
"......cccc....................cc.....BB...........B.............................................ccc.....B.......B........BBBB...............",
"..P...............r.................BBB...r.......B...r...............k...r...........r...r.............B...r...B.......BBBBB.........G.....",
"##############################..##########################...###################################...#########################################",
"==============================..==========================...===================================...========================================="];
  var L2=["................................................................................................................................................................",
"................................................................................................................................................................",
".................................................e..............................................................................................................",
"...................................................................................................................................ee...........................",
"........................cc..................................................................ccccc...............................................................",
"........?...............BB.......................?..................cc....c.................-----...?B?.......q....................BB...........................",
"........................BB.............ccccc...-----................BB........................q........................ccccc......BBB...........................",
"......ccccc...........BBBB..........................................BB....B.....ccc..............................................BBBB...........................",
"..P.............r.....BBBB....f...B.......................r.....f..BBB....B..r........k...f..............r......f...............BBBBB.....f...r.........G.......",
"##############MMMMM#####################...###########MMMMMMMM##################...#########################MMMMMMMM####...#####################################",
"========================================...=====================================...=====================================...====================================="];
  var L3=["..........................................................................................................................................................................",
"..........................................................................................................................................................................",
"..................................................q.......................................................................................................................",
"....................................................................................q...............................q.....................................................",
"......................q..........................e....................................................................................ccccccccccccc.......................",
".......?..............................?.........---...................?B?.......cccccccccc.............c..........cccc......?...........---------.........................",
"....................ccc................................................................................B..................................................................",
".........cccc......................B..................................................................BB........................B.......................B.................",
"..P...........r.....LLL.......f....B....r.....LL..LL......k...f...r.............LL..LL..LL....f...r...BB..k.......LLLL..........B...........F...........B.........G.......",
"##################~~~~~~~~##################~~~~~~~~~~########################~~~~~~~~~~~~######################~~~~~~~~##################################################",
"==================~~~~~~~~==================~~~~~~~~~~========================~~~~~~~~~~~~======================~~~~~~~~=================================================="];
  
  var LEVELS = [
    { name: 'Đồng cỏ', animal: 'pig', animalName: 'heo', theme: 'day', music: 'dongque', map: L1 },
    { name: 'Kho cám', animal: 'hen', animalName: 'gà', theme: 'dusk', music: 'choque', map: L2 },
    { name: 'Bờ ao', animal: 'cow', animalName: 'bò', theme: 'pond', music: 'chieu', map: L3 }
  ];

  /* ---------- Lưu trên máy, nhật ký ---------- */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function track(d) { try { if (window.farmTrack) window.farmTrack('game', d); } catch (e) {} }
  function myEmail() { try { return window.farmUserEmail ? String(window.farmUserEmail() || '').toLowerCase() : ''; } catch (e) { return ''; } }
  function saveKey() { var e = myEmail(); return 'fcGameSave' + (e ? ':' + e : ''); }
  function loadSave() { var v = lsGet(saveKey(), null) || lsGet('fcGameSave', null) || {}; return { level: v.level || 0, best: v.best || 0 }; }
  var save = loadSave();
  var muted = !!lsGet('fcGameMute', false), musicOn = lsGet('fcGameMusic', true) !== false;

  /* ---------- Giao diện ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.fg-wrap{position:relative;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}',
    '.fg-stage{position:relative;width:100%;aspect-ratio:256/176;background:#0f2a22;border-radius:12px;overflow:hidden;touch-action:none}',
    '.fg-stage canvas{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges}',
    '.fg-hud{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:6px 8px;color:#fff;font:700 13px/1 system-ui,sans-serif;text-shadow:0 1px 0 #000,0 0 3px #000;pointer-events:none}',
    '.fg-hud span{white-space:nowrap}.fg-hud .fg-sp{flex:1}',
    '.fg-tools{position:absolute;right:6px;top:4px;display:flex;gap:6px;z-index:3}',
    '.fg-tools button.off{opacity:.45;text-decoration:line-through}',
    '.fg-tools button{width:34px;height:30px;border:0;border-radius:8px;background:rgba(0,0,0,.45);color:#fff;font-size:15px;line-height:1;cursor:pointer;padding:0}',
    '.fg-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:10px 14px;text-align:center;background:rgba(8,28,22,.72);color:#fff;z-index:4;font-family:system-ui,sans-serif}',
    '.fg-ov[hidden]{display:none}',
    '.fg-ov h3{margin:0;font-size:19px;letter-spacing:.02em;color:#ffd75e;text-shadow:0 2px 0 #7a4a10}',
    '.fg-ov p{margin:0;font-size:12.5px;line-height:1.38;max-width:440px;opacity:.95}',
    '@media(min-width:560px){.fg-ov h3{font-size:24px}.fg-ov p{font-size:14px}}',
    '.fg-menu:not(.fg-full) .fg-tools{display:none}.fg-menu .fg-tools button:not([data-a=full]){display:none}',
    '.fg-ov .fg-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:4px}',
    '.fg-ov button{min-height:40px;padding:0 16px;border:0;border-radius:10px;background:#f97316;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #9a3f0b}',
    '.fg-ov button.fg-alt{background:#fff;color:#14392f;box-shadow:0 3px 0 #9fb3aa}',
    '.fg-toast{position:absolute;left:50%;top:34px;transform:translateX(-50%);background:rgba(0,0,0,.6);color:#fff;font:700 13px system-ui,sans-serif;padding:5px 10px;border-radius:8px;pointer-events:none;z-index:2;white-space:nowrap}',
    '.fg-toast[hidden]{display:none}',
    '.fg-pad{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;touch-action:none}',
    '.fg-pad .fg-dir{display:flex;gap:10px}',
    '.fg-pad button{width:72px;height:64px;border:0;border-radius:16px;background:#14392f;color:#fff;font:800 22px system-ui,sans-serif;touch-action:none;box-shadow:0 4px 0 #0a1f19;cursor:pointer;padding:0}',
    '.fg-pad button.fg-jump{width:104px;background:#f97316;box-shadow:0 4px 0 #9a3f0b;font-size:17px}',
    '.fg-pad button.on{transform:translateY(3px);box-shadow:none;filter:brightness(1.15)}',
    '.fg-help{margin:8px 0 0;font-size:12px;color:var(--fc-mute,#5e7067)}',
    '.fg-full{position:fixed;inset:0;z-index:10000;background:#06140f;display:flex;align-items:center;justify-content:center}',
    '.fg-full .fg-stage{border-radius:0}',
    '.fg-full .fg-pad{position:absolute;left:0;right:0;bottom:0;margin:0;padding:12px max(14px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));pointer-events:none;z-index:5}',
    '.fg-full .fg-pad button{pointer-events:auto;opacity:.6;background:rgba(20,57,47,.85)}',
    '.fg-full .fg-pad button.fg-jump{background:rgba(249,115,22,.85)}',
    '.fg-full .fg-help{display:none}',
    'body.fg-lock{overflow:hidden}',
    '.fg-ticker{overflow:hidden;white-space:nowrap;margin:0 0 8px;padding:7px 0;border-radius:10px;background:#14392f;color:#ffd75e;font:700 13px/1.2 system-ui,sans-serif}',
    '.fg-ticker[hidden],.fg-board[hidden]{display:none}',
    '.fg-tk{display:inline-block;padding-left:100%;animation:fgtk 20s linear infinite}',
    '@keyframes fgtk{from{transform:translateX(0)}to{transform:translateX(-100%)}}',
    '@media (prefers-reduced-motion:reduce){.fg-tk{animation:none;padding-left:10px;white-space:normal}}',
    '.fg-board{margin-top:12px;border:1px solid var(--fc-bd,#d8dce3);border-radius:14px;padding:10px 12px;background:#fff}',
    '.fg-bh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}',
    '.fg-bh b{font-size:15px}.fg-bh span{display:flex;gap:4px}',
    '.fg-bh button{border:1.5px solid var(--fc-bd,#d8dce3);background:#fff;border-radius:999px;font:600 12px system-ui,sans-serif;cursor:pointer;color:inherit;min-height:32px;padding:0 10px}',
    '.fg-board ol{list-style:none;margin:0;padding:0}',
    '.fg-board li{display:flex;gap:8px;align-items:center;padding:7px 6px;border-bottom:1px solid #eef1ee;font-size:14px}',
    '.fg-board li:last-child{border-bottom:0}',
    '.fg-board li .r{width:28px;text-align:center;font-weight:800;color:var(--fc-mute,#5e7067);flex:0 0 auto}',
    '.fg-board li.t .r{font-size:18px}',
    '.fg-board li .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.fg-board li .s{font-weight:800;font-variant-numeric:tabular-nums}',
    '.fg-board li.me{background:#fff7ed;border-radius:8px;border-bottom-color:transparent}',
    '.fg-bme,.fg-bmsg{margin:8px 0 0;font-size:13px;line-height:1.4;color:var(--fc-mute,#5e7067)}',
    '.fg-bmsg:empty{display:none}',
    '.fg-name{display:flex;gap:6px;margin-top:8px;width:100%;max-width:340px}',
    '.fg-name[hidden]{display:none}',
    '.fg-name input{flex:1;min-width:0;min-height:40px;border:1.5px solid #c9ced6;border-radius:10px;padding:0 10px;font:inherit;font-size:16px;color:#15392f;background:#fff}',
    '.fg-name button{min-height:40px;padding:0 14px;border:0;border-radius:10px;background:#f97316;color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
    '.fg-ov .fg-name{margin:2px 0}.fg-ov .fg-name button{box-shadow:none}',
    '.fg-full .fg-board,.fg-full .fg-ticker{display:none}',
    '.fg-toast{z-index:6!important}'
  ].join('\n');
  document.head.appendChild(css);

  root.innerHTML =
    '<div class="fg-wrap">' +
      '<div class="fg-ticker" hidden aria-live="off"><div class="fg-tk"></div></div>' +
      '<div class="fg-stage">' +
        '<canvas width="' + W + '" height="' + H + '" aria-label="Màn hình game Gom đàn về trại"></canvas>' +
        '<div class="fg-hud" aria-hidden="true"><span data-h="cam">🌾 0</span><span data-h="score">⭐ 0</span><span data-h="lives">❤️ 3</span><span data-h="time">⏱ 300</span><span class="fg-sp"></span></div>' +
        '<div class="fg-tools"><button type="button" data-a="pause" aria-label="Tạm dừng">⏸</button><button type="button" data-a="music" aria-label="Bật tắt nhạc nền">🎵</button><button type="button" data-a="mute" aria-label="Bật tắt tiếng động">🔊</button><button type="button" data-a="full" aria-label="Toàn màn hình">⛶</button></div>' +
        '<div class="fg-toast" hidden></div>' +
        '<div class="fg-ov"></div>' +
      '</div>' +
      '<div class="fg-pad"><div class="fg-dir"><button type="button" data-k="left" aria-label="Sang trái">◀</button><button type="button" data-k="right" aria-label="Sang phải">▶</button></div><button type="button" class="fg-jump" data-k="jump" aria-label="Nhảy">NHẢY</button></div>' +
      '<p class="fg-help">Mẹo: xoay ngang điện thoại để game tự phóng to toàn màn hình. 🎵 bật tắt nhạc nền, 🔊 bật tắt tiếng động. Trên máy tính dùng phím ← → và phím cách (Space) để nhảy.</p>' +
      '<div class="fg-board" hidden><div class="fg-bh"><b>🏆 Bảng xếp hạng</b><span><button type="button" data-b="name">Đổi biệt danh</button><button type="button" data-b="refresh" aria-label="Tải lại bảng xếp hạng">↻</button></span></div><ol></ol><p class="fg-bme"></p><form class="fg-name" hidden><input type="text" maxlength="20" placeholder="Biệt danh (2–20 ký tự)" aria-label="Biệt danh" autocomplete="nickname"><button type="submit">Lưu</button></form><p class="fg-bmsg" role="status"></p></div>' +
    '</div>';

  var wrap = root.querySelector('.fg-wrap'), stage = root.querySelector('.fg-stage');
  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  var ov = root.querySelector('.fg-ov'), toastEl = root.querySelector('.fg-toast'), pad = root.querySelector('.fg-pad');
  var hud = {}; root.querySelectorAll('[data-h]').forEach(function (el) { hud[el.dataset.h] = el; });
  var muteBtn = root.querySelector('[data-a=mute]');
  muteBtn.textContent = muted ? '🔇' : '🔊';
  var musicBtn = root.querySelector('[data-a=music]');
  musicBtn.classList.toggle('off', !musicOn); musicBtn.setAttribute('aria-pressed', String(musicOn));

  /* ---------- Âm thanh (tự tạo, không cần file) ---------- */
  var actx = null;
  function getCtx() {
    try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; } catch (e) { return null; }
  }
  /* ---------- Nhạc nền 8-bit tự soạn: mỗi màn một bài, riêng trùm cuối một bài ---------- */
  var FG_TRACKS = {
    dongque: {
      name: 'Đồng quê vui', bpm: 132, lead: 'square', duty: .25, vib: 0, drums: 'khshkksh',
      lead_: 'E5 G5 C6 G5 E5 G5 A5 G5 | D5 G5 B5 G5 D5 ~ - G4 | C5 E5 A5 G5 E5 C5 D5 E5 | F5 ~ A5 ~ G5 F5 E5 D5 | E5 G5 C6 G5 E5 G5 A5 C6 | B5 A5 G5 D5 B4 D5 G5 ~ | A5 G5 F5 A5 G5 F5 E5 D5 | C5 ~ E5 G5 C6 ~ - -',
      bass: 'C3 G2 C3 G2 | G2 D3 G2 D3 | A2 E3 A2 E3 | F2 C3 F2 C3 | C3 G2 C3 G2 | G2 D3 G2 B2 | F2 C3 G2 D3 | C3 G2 C3 -'
    },
    choque: {
      name: 'Chợ quê', bpm: 112, lead: 'triangle', vib: 6, drums: 'k.h.s.hh',
      lead_: 'D5 ~ F5 G5 A5 ~ G5 F5 | G5 ~ A5 C6 A5 ~ - - | C6 A5 G5 A5 F5 G5 D5 ~ | F5 ~ G5 F5 D5 ~ - - | A5 ~ C6 D6 C6 A5 G5 A5 | F5 G5 A5 ~ G5 F5 D5 F5 | G5 ~ F5 D5 C5 D5 F5 G5 | D5 ~ ~ ~ - - - -',
      bass: 'D3 A2 D3 A2 | G2 D3 G2 D3 | C3 G2 C3 G2 | D3 A2 D3 A2 | F2 C3 F2 C3 | D3 A2 D3 A2 | C3 G2 C3 G2 | D3 A2 D3 -'
    },
    chieu: {
      name: 'Chiều kho cám', bpm: 92, lead: 'square', duty: .5, vib: 4, drums: 'k.h.s.h.',
      lead_: 'A4 ~ C5 E5 ~ D5 C5 ~ | F4 ~ A4 C5 ~ B4 A4 ~ | G4 ~ C5 E5 G5 ~ E5 ~ | D5 ~ ~ B4 ~ ~ - - | E5 ~ D5 C5 ~ D5 E5 ~ | F5 ~ E5 C5 ~ A4 ~ - | D5 ~ F5 E5 ~ D5 B4 ~ | A4 ~ ~ ~ - - - -',
      bass: 'A2 E3 A2 E3 | F2 C3 F2 C3 | C3 G2 C3 G2 | G2 D3 G2 D3 | A2 E3 A2 E3 | F2 C3 F2 C3 | D3 A2 E2 B2 | A2 E2 A2 -'
    },
    dauboss: {
      name: 'Đấu Cáo Già', bpm: 152, lead: 'square', duty: .125, vib: 0, drums: 'khskkhss',
      lead_: 'E5 E5 G5 E5 B5 E5 A5 G5 | F#5 F#5 A5 F#5 D6 C6 B5 A5 | E5 E5 G5 E5 B5 E5 C6 B5 | A5 G5 F#5 E5 D#5 ~ B4 ~ | E6 D6 B5 G5 E5 G5 B5 D6 | C6 B5 A5 F#5 D5 F#5 A5 C6 | B5 A5 G5 F#5 G5 A5 B5 C6 | B5 ~ D#5 ~ E5 ~ - -',
      bass: 'E2 E3 E2 E3 | D2 D3 D2 D3 | C2 C3 C2 C3 | B1 B2 B1 B2 | E2 E3 E2 E3 | D2 D3 D2 D3 | C2 C3 C2 C3 | B1 B2 E2 -'
    }
  };
  function FgMusic(getCtx) {
    var ctx = null, master = null, timer = 0, track = null, step = 0, nextT = 0, lead = [], bass = [], noiseBuf = null, vol = .5;
    function freq(n) {
      var m = /^([A-G])(#|b)?(\d)$/.exec(n); if (!m) return 0;
      var s = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
      return 440 * Math.pow(2, (s + (+m[3] + 1) * 12 - 69) / 12);
    }
    function parse(str) {
      var tok = str.replace(/\|/g, ' ').trim().split(/\s+/), out = [], last = null;
      for (var i = 0; i < tok.length; i++) {
        if (tok[i] === '~') { if (last) last.len++; out.push(null); }
        else if (tok[i] === '-') { last = null; out.push(null); }
        else { last = { f: freq(tok[i]), len: 1 }; out.push(last); }
      }
      return out;
    }
    var waves = {};
    function pulse(duty) {
      if (waves[duty]) return waves[duty];
      var n = 32, re = new Float32Array(n), im = new Float32Array(n);
      for (var k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty);
      return (waves[duty] = ctx.createPeriodicWave(re, im));
    }
    function tone(f, t, dur, type, g, duty, vib) {
      var o = ctx.createOscillator(), a = ctx.createGain();
      if (type === 'square' && duty && duty !== .5) o.setPeriodicWave(pulse(duty)); else o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.setValueAtTime(g, t + dur * .7); a.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(a); a.connect(master); o.start(t); o.stop(t + dur + .02);
    }
    function drum(c, t) {
      if (c === 'k') {
        var o = ctx.createOscillator(), a = ctx.createGain();
        o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + .12);
        a.gain.setValueAtTime(.5, t); a.gain.exponentialRampToValueAtTime(.001, t + .14);
        o.connect(a); a.connect(master); o.start(t); o.stop(t + .15);
      } else if (c === 's' || c === 'h') {
        if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        var s = ctx.createBufferSource(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
        s.buffer = noiseBuf; fl.type = c === 'h' ? 'highpass' : 'bandpass'; fl.frequency.value = c === 'h' ? 7000 : 1800;
        var len = c === 'h' ? .04 : .12;
        g.gain.setValueAtTime(c === 'h' ? .12 : .3, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
        s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + len + .01);
      }
    }
    function tick() {
      var e8 = 60 / track.bpm / 2;
      while (nextT < ctx.currentTime + .15) {
        var n = lead[step % lead.length];
        if (n && n.f) tone(n.f, nextT, e8 * n.len * .95, track.lead, .16, track.duty, track.vib);
        if (step % 2 === 0) { var b = bass[(step / 2) % bass.length]; if (b && b.f) tone(b.f, nextT, e8 * 1.8, 'triangle', .3); }
        var dc = track.drums[step % track.drums.length]; if (dc !== '.') drum(dc, nextT);
        step++; nextT += e8;
      }
    }
    return {
      play: function (id) {
        ctx = getCtx(); if (!ctx) return;
        if (!master) { master = ctx.createGain(); master.gain.value = vol * .5; master.connect(ctx.destination); }
        if (track === FG_TRACKS[id] && timer) return;
        this.stop(); track = FG_TRACKS[id]; if (!track) return;
        lead = parse(track.lead_); bass = parse(track.bass); step = 0; nextT = ctx.currentTime + .05;
        tick(); timer = setInterval(tick, 25);
      },
      stop: function () { if (timer) clearInterval(timer); timer = 0; },
      playing: function () { return !!timer; },
      volume: function (v) { vol = v; if (master) master.gain.value = v * .5; }
    };
  }

  var music = FgMusic(getCtx);
  function musicUpdate() {
    var id = null;
    if (musicOn && state === 'play' && level) id = boss && boss.alive && boss.act ? 'dauboss' : level.music;
    if (id) music.play(id); else if (music.playing()) music.stop();
  }
  function sfx(kind) {
    if (muted) return;
    try {
      if (!getCtx()) return;
      var S = {
        jump: [[330, 620, .12, 'square']], cam: [[880, 1320, .08, 'square']], egg: [[660, 990, .08, 'square'], [990, 1480, .1, 'square', .08]],
        stomp: [[220, 90, .12, 'square']], bump: [[150, 120, .08, 'triangle']], power: [[440, 880, .1, 'square'], [660, 1320, .12, 'square', .1]],
        hurt: [[400, 150, .25, 'sawtooth']], die: [[500, 80, .6, 'triangle']], splash: [[300, 60, .35, 'triangle']],
        clear: [[523, 523, .12, 'square'], [659, 659, .12, 'square', .12], [784, 784, .12, 'square', .24], [1046, 1046, .3, 'square', .36]],
        flag: [[523, 784, .15, 'square']], life: [[784, 1568, .3, 'square']]
      }[kind] || [];
      S.forEach(function (n) {
        var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + (n[4] || 0);
        o.type = n[3]; o.frequency.setValueAtTime(n[0], t0); o.frequency.exponentialRampToValueAtTime(Math.max(40, n[1]), t0 + n[2]);
        g.gain.setValueAtTime(.06, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + n[2]);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + n[2] + .02);
      });
    } catch (e) {}
  }

  /* ---------- Hình vẽ điểm ảnh ---------- */
  function sprite(rows, pal) {
    var c = document.createElement('canvas'), w = rows[0].length, h = rows.length;
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var ch = rows[y][x]; if (ch === '.' || !pal[ch]) continue;
      g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1);
    }
    var f = document.createElement('canvas'); f.width = w; f.height = h;
    var fg = f.getContext('2d'); fg.translate(w, 0); fg.scale(-1, 1); fg.drawImage(c, 0, 0);
    return { r: c, l: f, w: w, h: h };
  }
  var FP = { h: '#ecc872', H: '#b8923a', s: '#f1c08f', k: '#2b1d14', b: '#2f7fc1', B: '#1f5d91', p: '#6b4a2b', d: '#3a2a1e' };
  var farmerTop = ['.....hh.....', '....hhhh....', '..hhhhhhhh..', 'HHHHHHHHHHHH', '...sssss....', '...ssssks...', '....ssss....', '...bbbbbb...', '..bbbbbbbs..', '..sbbbbbb...', '...BbbbbB...', '...pppppp...'];
  var SPR = {
    farmer: [
      sprite(farmerTop.concat(['...pp..pp...', '...pp..pp...', '...dd..dd...', '..ddd..ddd..']), FP),
      sprite(farmerTop.concat(['...ppp.pp...', '..pp....pp..', '..dd....dd..', '.ddd....ddd.']), FP),
      sprite(farmerTop.concat(['....pppp....', '....pp.p....', '....ddd.....', '...ddd......']), FP),
      sprite(farmerTop.concat(['...pp..pp...', '..pp....pp..', '..dd....dd..', '............']), FP)
    ],
    pig: sprite(['...PP.....PP....', '..PppPPPPPppP...', '.PpppppppppkpP..', 'tPppppppppppnnP.', '.PppppppppppnnP.', '.PpppppppppppP..', '..PPpPPPPPpPP...', '..Pp.Pp..Pp.Pp..', '..PP.PP..PP.PP..'],
      { P: '#c9707f', p: '#f4a9b5', n: '#e07c8e', k: '#2b1d14', t: '#c9707f' }),
    hen: sprite(['........rr..', '.......rrw..', '......wwwkyy', '......wwwww.', 'O....wwwwww.', 'OO.wwwwwwww.', 'OwwwwwwwwwO.', '.wwwwwwwwwO.', '..wwwwwwwO..', '...OOOOOO...', '....y..y....', '...yy.yy....'],
      { r: '#d8323c', w: '#fffaf0', O: '#b9b4aa', k: '#2b1d14', y: '#f2a81d' }),
    cow: sprite(['............h...h.', '............OwwwO.', '...........Owwkww.', '.OOOOOOOOOOwwwwww.', 'OwwbbwwwwbbwwOnnnn', 'twbbbwwwwbbbwOnnnn', 'Owwbwwwwwwbwww.nn.', 'Owwwwwwbbwwwww....', '.Owwwwbbbbwwww....', '.OOwOOOOOOOwOO....', '..ww.ww..ww.ww....', '..kk.kk..kk.kk....'],
      { h: '#e9dcc0', O: '#9a9a9a', w: '#fbfbf7', b: '#2d2d33', k: '#2b1d14', n: '#f2a0b0', t: '#2d2d33' }),
    rat: [
      sprite(['........nn..', '......GggG..', '...GGGgggkg.', '.GgggggggggN', 'tGgggggggggG', 't.GggggggGG.', '...G.G..G.G.'], { g: '#9b97a0', G: '#5d5a63', k: '#111', n: '#f2a0b0', N: '#f2a0b0', t: '#c98d96' }),
      sprite(['........nn..', '......GggG..', '...GGGgggkg.', '.GgggggggggN', 'tGgggggggggG', 't.GggggggGG.', '..G.G....G.G'], { g: '#9b97a0', G: '#5d5a63', k: '#111', n: '#f2a0b0', N: '#f2a0b0', t: '#c98d96' })
    ],
    fox: [
      sprite(['...........O..O.', '...........OooO.', '..........Oookoo', 'w.....OOOooooowk', 'wwOOOoooooooww..', '.wooooooooooo...', '..ooooooooooo...', '..OoO.....OoO...', '..O.O.....O.O...'], { o: '#e8782c', O: '#a8501c', w: '#fff4e6', k: '#1d140e' }),
      sprite(['...........O..O.', '...........OooO.', '..........Oookoo', 'w.....OOOooooowk', 'wwOOOoooooooww..', '.wooooooooooo...', '..ooooooooooo...', '...OoO...OoO....', '...O.O...O.O....'], { o: '#e8782c', O: '#a8501c', w: '#fff4e6', k: '#1d140e' })
    ],
    boss: [
      sprite(['...........O..O.', '...........OooO.', '..........Oookoo', 'w.....OOOooooowk', 'wwOOOoooooooww..', '.wooooooooooo...', '..ooooooooooo...', '..OoO.....OoO...', '..O.O.....O.O...'], { o: '#8a6a55', O: '#4e3426', w: '#e6e0d8', k: '#d8323c' }),
      sprite(['...........O..O.', '...........OooO.', '..........Oookoo', 'w.....OOOooooowk', 'wwOOOoooooooww..', '.wooooooooooo...', '..ooooooooooo...', '...OoO...OoO....', '...O.O...O.O....'], { o: '#8a6a55', O: '#4e3426', w: '#e6e0d8', k: '#d8323c' })
    ],
    crow: [
      sprite(['..C......C..', '..CC....CC..', '...CCccCC...', '....cccce...', '...cccccccyy', '..cccccc....', '....c.c.....'], { c: '#2a2a35', C: '#4a4a5c', e: '#fff', y: '#f2a81d' }),
      sprite(['............', '............', '....cccc....', '...ccccce...', '.CCcccccccyy', 'CC.cccccC...', '....c.c.CC..'], { c: '#2a2a35', C: '#4a4a5c', e: '#fff', y: '#f2a81d' })
    ],
    cam: sprite(['...Yy...', '..Yyly..', '..Yyyy..', '.Yyyyyy.', '.Yyyyyy.', '..Yyyy..', '...YY...'], { Y: '#a87a1c', y: '#e9b93e', l: '#fff3b0' }),
    egg: sprite(['..EEE..', '.EeeeE.', 'EeeeeeE', 'EeleeeE', 'EeeeeeE', 'EeeeeeE', '.EeeeE.', '..EEE..'], { E: '#d2c4aa', e: '#fffaf0', l: '#ffffff' }),
    sack: sprite(['...SSSSSS...', '....SssS....', '...SSSSSS...', '..SssssssS..', '.SssssssssS.', '.SrrrrrrrrS.', '.SrwwrrwwrS.', '.SrrrrrrrrS.', '.SssssssssS.', '.SssssssssS.', '.SssssssssS.', '..SSSSSSSS..'],
      { S: '#a8884a', s: '#efdeae', r: '#d52f38', w: '#fff' })
  };

  /* ---------- Ô nền vẽ sẵn ---------- */
  function tileCanvas(draw) { var c = document.createElement('canvas'); c.width = T; c.height = T; draw(c.getContext('2d')); return c; }
  function rect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function speck(g, c, n, seed, y0) { var s = seed; for (var i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; var x = s % 15; s = (s * 9301 + 49297) % 233280; rect(g, c, x, (y0 || 0) + s % (16 - (y0 || 0) - 1), 2, 1); } }
  var THEMES = {
    day: { sky: ['#78c6f0', '#d9f2ff'], far: '#a5d892', near: '#72c060', grass: '#4caf3f', grassHi: '#7fd45c', dirt: '#8a5a33', dirtDk: '#6e4426', deco: 'tree' },
    dusk: { sky: ['#f39a5a', '#ffe0a8'], far: '#d79a63', near: '#b4744a', grass: '#7aa63a', grassHi: '#a6c955', dirt: '#7a4f2e', dirtDk: '#5e3a20', deco: 'barn' },
    pond: { sky: ['#8ccfe6', '#eaf8ff'], far: '#9fd1b0', near: '#62a87c', grass: '#3f9e50', grassHi: '#6fcf72', dirt: '#6f5137', dirtDk: '#523a25', deco: 'reed' }
  };
  var tiles = {};
  function buildTiles(th) {
    tiles['#'] = tileCanvas(function (g) { rect(g, th.dirt, 0, 0, 16, 16); speck(g, th.dirtDk, 6, 7, 6); rect(g, th.grass, 0, 0, 16, 5); rect(g, th.grassHi, 0, 0, 16, 2); rect(g, th.grass, 2, 5, 2, 1); rect(g, th.grass, 9, 5, 3, 1); rect(g, th.grassHi, 5, 1, 1, 1); });
    tiles['='] = tileCanvas(function (g) { rect(g, th.dirt, 0, 0, 16, 16); speck(g, th.dirtDk, 7, 3); });
    tiles.M = tileCanvas(function (g) { rect(g, '#5b3b22', 0, 0, 16, 16); rect(g, '#7a5232', 0, 0, 16, 4); rect(g, '#93683f', 3, 1, 3, 1); rect(g, '#93683f', 10, 2, 2, 1); speck(g, '#47301b', 6, 11, 5); });
    tiles.B = tileCanvas(function (g) {
      rect(g, '#a8884a', 1, 1, 14, 15); rect(g, '#efdeae', 2, 2, 12, 13); rect(g, '#d52f38', 2, 7, 12, 4); rect(g, '#fff', 4, 8, 2, 2); rect(g, '#fff', 10, 8, 2, 2);
      rect(g, '#d9c48f', 2, 13, 12, 2); rect(g, '#a8884a', 5, 0, 6, 2);
    });
    tiles['?'] = tileCanvas(function (g) {
      rect(g, '#6e4426', 0, 0, 16, 16); rect(g, '#c98a45', 1, 1, 14, 14); rect(g, '#a86b30', 1, 5, 14, 1); rect(g, '#a86b30', 1, 10, 14, 1);
      rect(g, '#ffe066', 6, 3, 4, 1); rect(g, '#ffe066', 9, 4, 1, 3); rect(g, '#ffe066', 7, 7, 2, 2); rect(g, '#ffe066', 7, 11, 2, 2);
    });
    tiles.u = tileCanvas(function (g) { rect(g, '#4a3020', 0, 0, 16, 16); rect(g, '#7a5432', 1, 1, 14, 14); rect(g, '#5f3f25', 1, 5, 14, 1); rect(g, '#5f3f25', 1, 10, 14, 1); });
    tiles.L = tileCanvas(function (g) { rect(g, '#2f8a3e', 0, 13, 16, 3); rect(g, '#55c060', 1, 12, 14, 2); rect(g, '#2f8a3e', 8, 12, 2, 2); rect(g, '#f2a0b0', 3, 11, 2, 2); });
    tiles['-'] = tileCanvas(function (g) {
      { rect(g, '#8a5a2b', 0, 0, 16, 5); rect(g, '#b07a40', 0, 0, 16, 2); rect(g, '#5e3c1c', 2, 2, 1, 1); rect(g, '#5e3c1c', 13, 2, 1, 1); rect(g, '#6e4426', 0, 5, 16, 1); }
    });
  }

  /* ---------- Trạng thái ---------- */
  var state = 'title', levelIdx = 0, level = null, map = [], cols = 0;
  var player, enemies = [], items = [], parts = [], texts = [], flags = [];
  var camX = 0, tick = 0, timeLeft = LEVEL_TIME, timeTick = 0;
  var score = 0, cam = 0, lives = 3, respawn = { x: 0, y: 0 }, clearT = 0, goalX = 0, boss = null, bonus = 0;
  var keys = { left: false, right: false, jump: false }, prevJump = false, padKeys = { left: false, right: false, jump: false }, kbKeys = { left: false, right: false, jump: false };
  var clouds = [];
  for (var ci = 0; ci < 8; ci++) clouds.push({ x: ci * 70 + (ci * 37) % 30, y: 12 + (ci * 23) % 40, w: 18 + (ci * 13) % 20 });

  function solid(c) { return c === '#' || c === '=' || c === 'M' || c === 'B' || c === '?' || c === 'u'; }
  function tile(tx, ty) { if (ty < 0 || ty >= ROWS) return '.'; if (tx < 0 || tx >= cols) return '#'; return map[ty][tx]; }
  function setTile(tx, ty, c) { map[ty][tx] = c; }

  function loadLevel(i) {
    levelIdx = i; level = LEVELS[i]; buildTiles(THEMES[level.theme]);
    map = level.map.map(function (r) { return r.split(''); }); cols = map[0].length;
    enemies = []; items = []; parts = []; texts = []; flags = []; boss = null;
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < cols; x++) {
      var c = map[y][x], px = x * T, py = y * T;
      if ('PrfqFceGk'.indexOf(c) < 0) continue;
      map[y][x] = '.';
      if (c === 'P') respawn = { x: px + 3, y: py + 2 };
      else if (c === 'r') enemies.push({ type: 'rat', x: px + 2, y: py + 9, w: 12, h: 7, vx: 0, vy: 0, dir: -1, speed: .45, alive: true });
      else if (c === 'f') enemies.push({ type: 'fox', x: px, y: py + 7, w: 15, h: 9, vx: 0, vy: 0, dir: -1, speed: 1.05, alive: true });
      else if (c === 'q') enemies.push({ type: 'crow', x: px, y: py, x0: px, y0: py, w: 12, h: 7, t: x * 17, alive: true, fly: true });
      else if (c === 'F') { boss = { type: 'boss', x: px, y: py - 2, w: 28, h: 18, vx: 0, vy: 0, dir: -1, speed: .7, hp: 3, inv: 0, jt: 0, alive: true }; enemies.push(boss); }
      else if (c === 'c') items.push({ type: 'cam', x: px + 4, y: py + 4, w: 8, h: 8, b: x * 0.7 });
      else if (c === 'e') items.push({ type: 'egg', x: px + 4, y: py + 4, w: 8, h: 9, b: x * 0.7 });
      else if (c === 'G') goalX = px;
      else if (c === 'k') flags.push({ x: px + 6, y: py, on: false });
    }
    timeLeft = LEVEL_TIME; timeTick = 0;
    spawnPlayer();
    camX = clamp(player.x - W * 0.4, 0, cols * T - W);
  }
  function spawnPlayer() {
    var keepShield = player && player.shield && !player.dead;
    player = { x: respawn.x, y: respawn.y, w: 10, h: 14, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, buf: 0, jumping: false, shield: keepShield, inv: 60, dead: false, deadT: 0, run: 0 };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hit(a, b, m) { m = m || 0; return a.x + m < b.x + b.w && a.x + a.w - m > b.x && a.y + m < b.y + b.h && a.y + a.h - m > b.y; }

  /* ---------- Hiệu ứng hạt (bụi, lấp lánh, khói, nước bắn, pháo giấy) ---------- */
  function burst(kind, x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = Math.random();
      var p = { x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 20 + Math.random() * 15, g: 0, size: 1, color: '#fff' };
      if (kind === 'dust') { p.vx = (Math.random() - .5) * 1.4; p.vy = -Math.random() * .6; p.color = Math.random() < .5 ? '#e9dcc0' : '#c9b48f'; p.size = 2; p.max = 16; }
      else if (kind === 'spark') { p.vx *= 2.2; p.vy *= 2.2; p.color = ['#fff3b0', '#ffd75e', '#ffffff'][i % 3]; p.max = 18; }
      else if (kind === 'puff') { p.vx *= 1.4; p.vy = p.vy * 1.2 - .4; p.color = Math.random() < .5 ? '#ffffff' : '#d9e2e0'; p.size = 3; p.max = 22; }
      else if (kind === 'splash') { p.vx = (Math.random() - .5) * 2.4; p.vy = -1.5 - Math.random() * 2.8; p.g = .18; p.color = Math.random() < .5 ? '#bfe9ff' : '#5fb8e8'; p.size = 2; p.max = 40; }
      else if (kind === 'confetti') { p.vx = (Math.random() - .5) * 3; p.vy = -2 - Math.random() * 3; p.g = .1; p.color = ['#f97316', '#ffd75e', '#4caf3f', '#2f7fc1', '#d52f38'][i % 5]; p.size = 2; p.max = 70; }
      else if (kind === 'hurt') { p.vx *= 2.5; p.vy *= 2.5; p.color = '#ffd75e'; p.size = 2; p.max = 16; }
      parts.push(p);
    }
  }
  function floatText(x, y, t, c) { texts.push({ x: x, y: y, t: t, c: c || '#fff', life: 0 }); }
  var toastTimer = 0;
  function toast(msg, ms) { toastEl.textContent = msg; toastEl.hidden = false; toastTimer = Math.round((ms || 1600) / 16.7); }

  /* ---------- Va chạm với nền ---------- */
  function moveX(e) {
    e.x += e.vx; var wall = false, y0 = Math.floor(e.y / T), y1 = Math.floor((e.y + e.h - 0.01) / T), ty, tx;
    if (e.vx > 0) { tx = Math.floor((e.x + e.w - 0.01) / T); for (ty = y0; ty <= y1; ty++) if (solid(tile(tx, ty))) { e.x = tx * T - e.w; wall = true; break; } }
    else if (e.vx < 0) { tx = Math.floor(e.x / T); for (ty = y0; ty <= y1; ty++) if (solid(tile(tx, ty))) { e.x = (tx + 1) * T; wall = true; break; } }
    return wall;
  }
  function moveY(e, isPlayer) {
    var prevB = e.y + e.h; e.y += e.vy; e.onGround = false;
    var x0 = Math.floor(e.x / T), x1 = Math.floor((e.x + e.w - 0.01) / T), tx, ty, c;
    if (e.vy >= 0) {
      ty = Math.floor((e.y + e.h - 0.01) / T);
      for (tx = x0; tx <= x1; tx++) { c = tile(tx, ty); var top = ty * T + (c === 'L' ? 12 : 0); if (solid(c) || ((c === '-' || c === 'L') && prevB <= top + 0.5 && e.y + e.h >= top)) { e.y = top - e.h; e.vy = 0; e.onGround = true; break; } }
    } else {
      ty = Math.floor(e.y / T);
      var cx = Math.floor((e.x + e.w / 2) / T), hitX = -1;
      if (solid(tile(cx, ty))) hitX = cx; else for (tx = x0; tx <= x1; tx++) if (solid(tile(tx, ty))) { hitX = tx; break; }
      if (hitX >= 0) { e.y = (ty + 1) * T; e.vy = 0; if (isPlayer) bumpTile(hitX, ty); }
    }
  }
  function bumpTile(tx, ty) {
    var c = tile(tx, ty);
    if (c === '?') {
      setTile(tx, ty, 'u');
      if (!player.shield && !items.some(function (it) { return it.type === 'sack'; })) {
        items.push({ type: 'sack', x: tx * T + 2, y: ty * T - 13, w: 12, h: 12, vx: .6, vy: -2, rise: 0 }); sfx('power');
      } else { gain('cam', 5, tx * T + 8, ty * T - 4); burst('spark', tx * T + 8, ty * T - 2, 10); }
    } else sfx('bump');
  }

  function gain(kind, n, x, y) {
    if (kind === 'cam') {
      cam += n; score += 10 * n; sfx('cam');
      if (n > 1) floatText(x, y, '+' + n + ' cám', '#ffd75e');
      if (cam >= 100) { cam -= 100; lives++; sfx('life'); toast('Gom đủ 100 hạt cám: +1 mạng!'); }
    }
  }

  /* ---------- Cập nhật mỗi khung hình ---------- */
  function update() {
    tick++;
    if (toastTimer > 0 && --toastTimer === 0) toastEl.hidden = true;
    if (state === 'clearing') { updateClear(); updateParts(); return; }
    if (!player.dead && ++timeTick >= 60) { timeTick = 0; timeLeft--; if (timeLeft === 30) toast('Còn 30 giây!'); if (timeLeft <= 0) kill('time'); }
    updatePlayer(); updateEnemies(); updateItems(); updateParts();
    var target = clamp(player.x + player.w / 2 - W * 0.42 + player.face * 12, 0, cols * T - W);
    camX += (target - camX) * 0.12;
  }

  function updatePlayer() {
    var p = player;
    if (p.dead) { p.deadT++; if (p.deadReason !== 'water') { p.vy = Math.min(p.vy + .3, 6); p.y += p.vy; } if (p.deadT > 95) afterDeath(); return; }
    var mud = p.onGround && (tile(Math.floor((p.x + 2) / T), Math.floor((p.y + p.h + 1) / T)) === 'M' || tile(Math.floor((p.x + p.w - 2) / T), Math.floor((p.y + p.h + 1) / T)) === 'M');
    var max = mud ? .9 : 1.75, acc = p.onGround ? .22 : .16;
    if (keys.left && !keys.right) { p.vx -= acc; p.face = -1; }
    else if (keys.right && !keys.left) { p.vx += acc; p.face = 1; }
    else { p.vx *= p.onGround ? .7 : .93; if (Math.abs(p.vx) < .05) p.vx = 0; }
    p.vx = clamp(p.vx, -max, max);
    var edge = keys.jump && !prevJump; prevJump = keys.jump;
    if (edge) p.buf = 8; else if (p.buf > 0) p.buf--;
    if (p.onGround) p.coyote = 6; else if (p.coyote > 0) p.coyote--;
    if (p.buf > 0 && p.coyote > 0) {
      p.vy = mud ? -5.3 : -6.2; p.buf = 0; p.coyote = 0; p.jumping = true; p.onGround = false;
      burst('dust', p.x + p.w / 2, p.y + p.h, 5); sfx('jump');
    }
    if (p.jumping && !keys.jump && p.vy < -2.2) p.vy = -2.2;
    if (p.vy >= 0) p.jumping = false;
    p.vy = Math.min(p.vy + .35, 6);
    var fallV = p.vy, wasGround = p.onGround;
    moveX(p); if (p.x < 0) p.x = 0;
    moveY(p, true);
    if (!wasGround && p.onGround && fallV > 3.5) burst('dust', p.x + p.w / 2, p.y + p.h, 6);
    if (p.onGround && Math.abs(p.vx) > .3) { p.run += Math.abs(p.vx) * .12; if (mud && tick % 10 === 0) burst('dust', p.x + p.w / 2, p.y + p.h, 1); } else p.run = 0;
    if (p.inv > 0) p.inv--;

    var feetT = Math.floor((p.y + p.h - 4) / T), midX = Math.floor((p.x + p.w / 2) / T);
    if (tile(midX, feetT) === '~' && p.y + p.h > 9 * T + 4) { kill('water'); return; }
    if (p.y > H + 8) { kill('fall'); return; }

    flags.forEach(function (f) {
      if (!f.on && p.x + p.w > f.x && p.x < f.x + 10) {
        f.on = true; respawn = { x: f.x - 2, y: f.y + 2 }; sfx('flag'); toast('Đã cắm cờ: chết sẽ chơi lại từ đây'); burst('spark', f.x + 4, f.y + 2, 12);
      }
    });
    if (p.x + p.w >= goalX - 22) {
      if (boss && boss.alive) {
        p.x = goalX - 23 - p.w; p.vx = -1.2;
        if (!toastEl.textContent.match(/Cáo Già/) || toastEl.hidden) toast('Hạ Cáo Già trước đã mới mở được chuồng!');
      } else startClear();
    }
  }

  function kill(reason) {
    var p = player; if (p.dead) return;
    p.dead = true; p.deadT = 0; p.deadReason = reason; p.vx = 0; p.shield = false;
    if (reason === 'water') { burst('splash', p.x + p.w / 2, 9 * T + 2, 26); sfx('splash'); }
    else { p.vy = reason === 'fall' ? 0 : -5; sfx('die'); }
  }
  function afterDeath() {
    lives--;
    if (lives <= 0) { state = 'over'; track('thua-man-' + (levelIdx + 1)); recordBest(); showOverlay('over'); pushScore(true); return; }
    timeLeft = LEVEL_TIME; timeTick = 0;
    spawnPlayer(); player.inv = 90;
    camX = clamp(player.x - W * 0.4, 0, cols * T - W);
  }
  function hurt() {
    var p = player;
    if (p.inv > 0 || p.dead) return;
    if (p.shield) { p.shield = false; p.inv = 90; sfx('hurt'); burst('hurt', p.x + p.w / 2, p.y + p.h / 2, 14); toast('Mất khiên bao cám!', 1000); }
    else kill('enemy');
  }

  function updateEnemies() {
    var p = player, viewR = camX + W + 40;
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (!e.alive) { e.deadT++; if (e.deadT > 24) enemies.splice(i, 1); continue; }
      if (!e.act) { if (e.x < viewR) e.act = true; else continue; }
      e.anim = (e.anim || 0) + 1;
      if (e.type === 'crow') {
        e.t++; var nx = e.x0 + Math.sin(e.t * 0.013) * 52; e.dir = nx < e.x ? -1 : 1; e.x = nx; e.y = e.y0 + Math.sin(e.t * 0.05) * 9;
      } else {
        if (e.type === 'boss') {
          if (e.inv > 0) e.inv--;
          e.speed = .7 + (3 - e.hp) * .35;
          if (e.onGround && ++e.jt > 140 - (3 - e.hp) * 30) { e.jt = 0; e.vy = -5; }
        }
        e.vx = e.dir * e.speed; e.vy = Math.min(e.vy + .35, 6);
        var wall = moveX(e); moveY(e);
        if (wall) e.dir *= -1;
        else if (e.onGround && e.type !== 'boss') {
          var fx = e.dir > 0 ? e.x + e.w + 1 : e.x - 1, below = tile(Math.floor(fx / T), Math.floor((e.y + e.h + 2) / T));
          if (!solid(below) && below !== '-' && below !== 'L') e.dir *= -1;
        }
        if (e.y > H + 20) { enemies.splice(i, 1); continue; }
      }
      if (p.dead || !hit(p, e, 1)) continue;
      if (p.vy > 0 && p.y + p.h - p.vy <= e.y + 6) {
        p.vy = keys.jump ? -6 : -4; p.jumping = keys.jump; p.y = e.y - p.h;
        if (e.type === 'boss') {
          if (e.inv > 0) continue;
          e.hp--; e.inv = 70; e.dir = p.x < e.x ? 1 : -1; burst('puff', e.x + e.w / 2, e.y + 4, 14); sfx('stomp'); score += 300; floatText(e.x + 4, e.y - 4, '+300', '#ffd75e');
          if (e.hp <= 0) { e.alive = false; e.deadT = 0; burst('puff', e.x + e.w / 2, e.y + e.h / 2, 30); burst('spark', e.x + e.w / 2, e.y, 20); score += 2000; floatText(e.x, e.y - 12, 'Hạ Cáo Già! +2000', '#ffd75e'); toast('Chuồng đã mở, lùa bò về thôi!'); }
          else toast('Cáo Già còn ' + e.hp + ' máu');
        } else {
          e.alive = false; e.deadT = 0; burst('puff', e.x + e.w / 2, e.y + e.h / 2, 10); sfx('stomp'); score += 100; floatText(e.x, e.y - 4, '+100');
        }
      } else if (!(e.type === 'boss' && e.inv > 40)) hurt();
    }
  }

  function updateItems() {
    var p = player;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (it.type === 'sack') {
        if (it.rise < 10) { it.rise++; it.y -= .2; }
        else { it.vy = Math.min(it.vy + .3, 5); var w = moveX(it); if (w) it.vx *= -1; moveY(it); if (it.y > H + 10) { items.splice(i, 1); continue; } }
      }
      if (p.dead || !hit(p, it)) continue;
      items.splice(i, 1);
      if (it.type === 'cam') { gain('cam', 1); burst('spark', it.x + 4, it.y + 4, 6); }
      else if (it.type === 'egg') { score += 50; sfx('egg'); burst('spark', it.x + 4, it.y + 4, 12); floatText(it.x - 4, it.y - 4, '+50', '#fff'); }
      else if (it.type === 'sack') { p.shield = true; score += 200; sfx('power'); burst('spark', p.x + 5, p.y + 7, 18); toast('Có khiên bao cám: chịu thêm 1 lần đụng!'); }
    }
  }
  function updateParts() {
    for (var i = parts.length - 1; i >= 0; i--) { var q = parts[i]; q.life++; q.vy += q.g; q.x += q.vx; q.y += q.vy; if (q.g === 0) { q.vx *= .94; q.vy *= .94; } if (q.life > q.max) parts.splice(i, 1); }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].life++; texts[i].y -= .4; if (texts[i].life > 50) texts.splice(i, 1); }
  }

  function startClear() {
    state = 'clearing'; clearT = 0; bonus = 1000 + timeLeft * 5; sfx('clear');
    player.vx = 0; burst('confetti', goalX - 10, 60, 50);
  }
  function updateClear() {
    clearT++;
    if (clearT % 25 === 0 && clearT < 100) burst('confetti', goalX + 10 + Math.random() * 30, 40, 18);
    if (clearT === 110) {
      score += bonus;
      var next = levelIdx + 1;
      if (next >= LEVELS.length) { state = 'win'; save.level = 0; recordBest(); track('pha-dao'); showOverlay('win'); pushScore(true); }
      else { state = 'cleared'; save.level = Math.max(save.level, next); recordBest(); track('qua-man-' + (levelIdx + 1)); showOverlay('cleared'); pushScore(false); }
    }
  }
  function recordBest() { if (score > save.best) { save.best = score; save.newBest = true; } else save.newBest = false; lsSet(saveKey(), { level: save.level, best: save.best }); }

  /* ---------- Vẽ ---------- */
  function drawBg() {
    var th = THEMES[level.theme];
    var gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    if (level.theme === 'dusk') { ctx.fillStyle = '#fff1c4'; ctx.beginPath(); ctx.arc(W - 60, 52, 18, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = '#fff6c9'; ctx.fillRect(W - 120, 22, 14, 14); ctx.fillStyle = '#ffe58a'; ctx.fillRect(W - 118, 24, 10, 10); }
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    clouds.forEach(function (c) {
      var x = ((c.x - camX * .1) % 560 + 560) % 560 - 40;
      ctx.fillRect(x, c.y, c.w, 5); ctx.fillRect(x + 4, c.y - 3, c.w - 10, 3); ctx.fillRect(x + 2, c.y + 5, c.w - 4, 2);
    });
    var x, h;
    ctx.fillStyle = th.far;
    for (x = 0; x < W; x += 2) { var wx = x + camX * .2; h = 38 + Math.sin(wx * .018) * 14 + Math.sin(wx * .051) * 6; ctx.fillRect(x, H - 32 - h, 2, h + 32); }
    for (x = -((camX * .45) % 90); x < W + 90; x += 90) {
      var k = Math.floor((x + camX * .45) / 90);
      if (th.deco === 'tree') { ctx.fillStyle = '#3d8a3a'; ctx.fillRect(x + 20, H - 92, 14, 14); ctx.fillRect(x + 17, H - 84, 20, 10); ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x + 25, H - 74, 4, 12); }
      else if (th.deco === 'barn') { ctx.fillStyle = '#8f4a33'; ctx.fillRect(x + 10, H - 88, 30, 24); ctx.fillStyle = '#6f3423'; ctx.fillRect(x + 8, H - 92, 34, 5); ctx.fillStyle = '#d9c48f'; if (k % 2) { ctx.fillRect(x + 54, H - 76, 16, 12); ctx.fillStyle = '#b89a5a'; ctx.fillRect(x + 56, H - 80, 12, 4); } }
      else { ctx.fillStyle = '#4f8f5a'; for (var r = 0; r < 5; r++) ctx.fillRect(x + 10 + r * 5, H - 76 - (r % 3) * 5, 2, 14 + (r % 3) * 5); ctx.fillStyle = '#7a5232'; ctx.fillRect(x + 11, H - 80, 2, 5); }
    }
    ctx.fillStyle = th.near;
    for (x = 0; x < W; x += 2) { var wx2 = x + camX * .45; h = 22 + Math.sin(wx2 * .03 + 1) * 9 + Math.sin(wx2 * .011) * 8; ctx.fillRect(x, H - 30 - h, 2, h + 30); }
  }
  function drawTiles() {
    var x0 = Math.floor(camX / T), x1 = Math.min(cols - 1, x0 + Math.ceil(W / T) + 1), ox = Math.round(camX);
    for (var y = 0; y < ROWS; y++) for (var x = x0; x <= x1; x++) {
      var c = map[y][x]; if (c === '.') continue;
      var px = x * T - ox, py = y * T;
      if (c === '~') {
        ctx.fillStyle = y === 9 ? '#4aa8dc' : '#2f86c0'; ctx.fillRect(px, py, T, T);
        if (y === 9) { ctx.fillStyle = '#bfe9ff'; var wv = Math.floor((tick / 8 + x * 3) % 8); ctx.fillRect(px + wv * 2, py + 2, 5, 1); ctx.fillStyle = '#7fcdf2'; ctx.fillRect(px, py, T, 2); }
      } else if (tiles[c]) ctx.drawImage(tiles[c], px, py);
    }
  }
  function drawSprite(s, x, y, face) { ctx.drawImage(face < 0 ? s.l : s.r, Math.round(x - camX), Math.round(y)); }
  function drawGoal() {
    var bx = Math.round(goalX - camX), gy = 9 * T, open = !(boss && boss.alive);
    if (bx > W + 10 || bx < -80) return;
    ctx.fillStyle = '#b8352c'; ctx.fillRect(bx, gy - 40, 48, 40);
    ctx.fillStyle = '#7e221c'; ctx.beginPath(); ctx.moveTo(bx - 4, gy - 40); ctx.lineTo(bx + 24, gy - 58); ctx.lineTo(bx + 52, gy - 40); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + 14, gy - 26, 20, 26); ctx.fillRect(bx + 18, gy - 46, 12, 6);
    ctx.fillStyle = open ? '#3a1d12' : '#8a5a2b'; ctx.fillRect(bx + 16, gy - 24, 16, 24);
    if (!open) { ctx.fillStyle = '#5e3c1c'; ctx.fillRect(bx + 16, gy - 16, 16, 2); ctx.fillRect(bx + 16, gy - 8, 16, 2); }
    ctx.fillStyle = '#e9dcc0'; for (var i = 0; i < 4; i++) ctx.fillRect(bx - 34 + i * 8, gy - 12, 3, 12); ctx.fillRect(bx - 34, gy - 10, 30, 2); ctx.fillRect(bx - 34, gy - 5, 30, 2);
    var s = SPR[level.animal], ax = goalX - 20 - s.w / 2, ay = gy - s.h;
    if (state === 'clearing') { ax += Math.min(clearT, 60) * .55; ay -= Math.abs(Math.sin(clearT * .25)) * 6; if (clearT > 62) return; }
    else ay -= (Math.floor(tick / 20) % 2);
    drawSprite(s, ax, ay, 1);
  }
  function drawFlags() {
    flags.forEach(function (f) {
      var x = Math.round(f.x - camX); if (x < -20 || x > W + 20) return;
      ctx.fillStyle = '#e9dcc0'; ctx.fillRect(x, f.y - 14, 2, 30);
      ctx.fillStyle = f.on ? '#4caf3f' : '#9aa3a0'; var wv = f.on ? Math.floor(tick / 10) % 2 : 0;
      ctx.fillRect(x + 2, f.y - 14 + wv, 10, 7); ctx.fillRect(x + 2, f.y - 7, 6, 2);
    });
  }
  function drawEnemies() {
    enemies.forEach(function (e) {
      if (e.x - camX > W + 40 || e.x + e.w - camX < -40) return;
      var fr = Math.floor((e.anim || 0) / 10) % 2, s;
      if (!e.alive) { ctx.globalAlpha = 1 - e.deadT / 24; }
      if (e.type === 'rat') { s = SPR.rat[fr]; drawSprite(s, e.x, e.y + e.h - s.h + (e.alive ? 0 : 3), e.dir); }
      else if (e.type === 'fox') { s = SPR.fox[fr]; drawSprite(s, e.x, e.y + e.h - s.h, e.dir); }
      else if (e.type === 'crow') { s = SPR.crow[Math.floor(e.t / 8) % 2]; drawSprite(s, e.x, e.y, e.dir); }
      else if (e.type === 'boss') {
        if (e.inv > 0 && Math.floor(e.inv / 4) % 2) { ctx.globalAlpha = .4; }
        s = SPR.boss[fr]; var sx = Math.round(e.x - camX) - 2, sy = Math.round(e.y + e.h - s.h * 2);
        ctx.drawImage(e.dir < 0 ? s.l : s.r, sx, sy, s.w * 2, s.h * 2);
        ctx.globalAlpha = 1;
        for (var i = 0; i < 3; i++) { ctx.fillStyle = i < e.hp ? '#d52f38' : 'rgba(0,0,0,.3)'; ctx.fillRect(sx + 6 + i * 8, sy - 6, 6, 4); }
      }
      ctx.globalAlpha = 1;
    });
  }
  function drawItems() {
    items.forEach(function (it) {
      if (it.x - camX > W + 10 || it.x - camX < -16) return;
      var bob = it.type === 'sack' ? 0 : Math.round(Math.sin(tick * .08 + it.b) * 1.5);
      drawSprite(SPR[it.type], it.x, it.y + bob, 1);
      if (it.type === 'cam' && (tick + Math.floor(it.b * 10)) % 90 < 6) { ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(it.x - camX) + 5, it.y + bob, 1, 1); }
    });
  }
  function drawPlayer() {
    var p = player;
    if (state === 'clearing' && clearT > 70) return;
    if (p.inv > 0 && !p.dead && Math.floor(p.inv / 3) % 2) return;
    if (p.dead && p.deadReason === 'water') return;
    var fr = 0;
    if (p.dead) fr = 3; else if (!p.onGround) fr = 2; else if (Math.abs(p.vx) > .3) fr = Math.floor(p.run) % 2 === 0 ? 1 : 0;
    drawSprite(SPR.farmer[fr], p.x - 1, p.y - 2, p.face);
    if (p.shield) {
      var cx = Math.round(p.x + p.w / 2 - camX), cy = Math.round(p.y + p.h / 2 - 1), r = 12 + (Math.floor(tick / 6) % 2);
      ctx.strokeStyle = 'rgba(255,215,94,.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx + .5, cy + .5, r, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff3b0'; var a = tick * .1; ctx.fillRect(cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), 2, 2);
    }
  }
  function drawParts() {
    parts.forEach(function (q) {
      var a = 1 - q.life / q.max; ctx.globalAlpha = a < 0 ? 0 : a; ctx.fillStyle = q.color;
      var s = q.size * (q.size === 3 ? (0.6 + q.life / q.max) : 1);
      ctx.fillRect(Math.round(q.x - camX - s / 2), Math.round(q.y - s / 2), Math.ceil(s), Math.ceil(s));
    });
    ctx.globalAlpha = 1;
    ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    texts.forEach(function (t) { var x = Math.round(t.x - camX), y = Math.round(t.y); ctx.globalAlpha = 1 - t.life / 50; ctx.fillStyle = '#000'; ctx.fillText(t.t, x + 1, y + 1); ctx.fillStyle = t.c; ctx.fillText(t.t, x, y); });
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }
  function drawTitleScene() {
    level = LEVELS[0]; if (!tiles['#']) buildTiles(THEMES.day);
    camX = (tick * .3) % 400; drawBg();
    for (var x = 0; x < W; x += T) { ctx.drawImage(tiles['#'], x - (Math.round(camX) % T), 9 * T); ctx.drawImage(tiles['='], x - (Math.round(camX) % T), 10 * T); }
    ctx.drawImage(tiles['#'], W - (Math.round(camX) % T), 9 * T); ctx.drawImage(tiles['='], W - (Math.round(camX) % T), 10 * T);
    var f = Math.floor(tick / 8) % 2 ? 1 : 0, bx = 40;
    ctx.drawImage(SPR.farmer[f].r, bx, 9 * T - 16);
    ctx.drawImage(SPR.pig.r, bx + 22, 9 * T - 9 - (Math.floor(tick / 10) % 2));
    ctx.drawImage(SPR.hen.r, bx + 44, 9 * T - 12 - (Math.floor(tick / 7) % 2));
    ctx.drawImage(SPR.cow.r, bx + 62, 9 * T - 12);
    ctx.drawImage(SPR.fox[Math.floor(tick / 10) % 2].l, 200, 9 * T - 9);
  }
  var hudCache = '';
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (state === 'title' || !level) { drawTitleScene(); updateHud(true); return; }
    drawBg(); drawTiles(); drawGoal(); drawFlags(); drawItems(); drawEnemies(); drawPlayer(); drawParts();
    updateHud(false);
  }
  function updateHud(hide) {
    var s = hide ? 'x' : [cam, score, lives, timeLeft, levelIdx].join('|');
    if (s === hudCache) return; hudCache = s;
    var show = !hide;
    hud.cam.textContent = show ? '🌾 ' + cam : ''; hud.score.textContent = show ? '⭐ ' + score : '';
    hud.lives.textContent = show ? '❤️ ' + lives : ''; hud.time.textContent = show ? '⏱ ' + timeLeft : '';
  }

  /* ---------- Màn hình chờ, tạm dừng, thắng thua ---------- */
  function showOverlay(kind) {
    var h = '', L = LEVELS[levelIdx];
    if (kind === 'title') {
      h = '<h3>GOM ĐÀN VỀ TRẠI</h3><p>Chuột và Cáo Già phá chuồng, heo, gà, bò chạy tán loạn! Qua 3 màn lùa cả đàn về trại. Nhảy lên đầu kẻ địch để hạ, húc thùng <b>?</b> lấy <b>bao cám</b> làm khiên.</p>' +
        '<div class="fg-btns">' + (save.level > 0 ? '<button type="button" data-o="cont">Chơi tiếp màn ' + (save.level + 1) + '</button><button type="button" class="fg-alt" data-o="new">Chơi từ đầu</button>' : '<button type="button" data-o="new">Bắt đầu chơi</button>') + '</div>' +
        (save.best ? '<p>Kỷ lục của bạn: <b>' + save.best.toLocaleString('vi-VN') + '</b> điểm' + (net.me && net.me.rank ? ' · Hạng #' + net.me.rank : '') + '</p>' : '');
    } else if (kind === 'intro') {
      h = '<h3>Màn ' + (levelIdx + 1) + ': ' + L.name + '</h3><p>Tìm và lùa <b>' + L.animalName + '</b> về chuồng ở cuối màn.' + (levelIdx === 2 ? ' Coi chừng Cáo Già đang canh chuồng!' : '') + '</p><div class="fg-btns"><button type="button" data-o="go">Chơi!</button></div>';
    } else if (kind === 'pause') {
      h = '<h3>Tạm dừng</h3><p>Màn ' + (levelIdx + 1) + ': ' + L.name + ' · ⭐ ' + score + '</p><div class="fg-btns"><button type="button" data-o="resume">Chơi tiếp</button><button type="button" class="fg-alt" data-o="retry">Chơi lại màn</button><button type="button" class="fg-alt" data-o="menu">Về menu</button></div>';
    } else if (kind === 'cleared') {
      h = '<h3>Đã lùa ' + L.animalName + ' về chuồng!</h3><p>Thưởng về đích: +' + bonus.toLocaleString('vi-VN') + ' (thời gian còn ' + timeLeft + ' giây)</p><p>Tổng điểm: <b>' + score.toLocaleString('vi-VN') + '</b></p><div class="fg-btns"><button type="button" data-o="next">Sang màn ' + (levelIdx + 2) + '</button></div>';
    } else if (kind === 'over') {
      h = '<h3>Hết mạng rồi!</h3><p>Điểm: <b>' + score.toLocaleString('vi-VN') + '</b>' + (save.newBest ? ' · Kỷ lục mới! 🎉' : ' · Kỷ lục: ' + save.best.toLocaleString('vi-VN')) + '</p>' + netBlock() + '<div class="fg-btns"><button type="button" data-o="retry">Chơi lại màn ' + (levelIdx + 1) + '</button><button type="button" class="fg-alt" data-o="menu">Về menu</button></div>';
    } else if (kind === 'win') {
      h = '<h3>Cả đàn đã về trại! 🐷🐔🐮</h3><p>Bạn đã hạ Cáo Già và lùa đủ heo, gà, bò về chuồng.</p><p>Tổng điểm: <b>' + score.toLocaleString('vi-VN') + '</b>' + (save.newBest ? ' · Kỷ lục mới! 🎉' : ' · Kỷ lục: ' + save.best.toLocaleString('vi-VN')) + '</p>' + netBlock() + '<div class="fg-btns"><button type="button" data-o="new">Chơi lại từ đầu</button></div>';
    }
    ov.innerHTML = h; ov.hidden = false; wrap.classList.add('fg-menu');
    var b = ov.querySelector('button'); if (b && !matchMedia('(pointer:coarse)').matches) b.focus({ preventScroll: true });
  }
  function hideOverlay() { ov.hidden = true; ov.innerHTML = ''; wrap.classList.remove('fg-menu'); }
  function begin(i, fresh) {
    if (fresh) { score = 0; cam = 0; lives = 3; player = null; }
    loadLevel(i); state = 'intro'; showOverlay('intro');
  }
  ov.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-o]'); if (!b) return;
    var o = b.dataset.o; sfx('cam');
    if (o === 'new') { track('bat-dau'); begin(0, true); }
    else if (o === 'cont') { track('choi-tiep'); begin(save.level, true); }
    else if (o === 'go' || o === 'resume') { hideOverlay(); state = 'play'; resetInput(); }
    else if (o === 'retry') { begin(levelIdx, true); }
    else if (o === 'next') { player.shield = player.shield; begin(levelIdx + 1, false); }
    else if (o === 'menu') { state = 'title'; level = null; showOverlay('title'); }
  });
  function pause() { if (state === 'play') { state = 'paused'; showOverlay('pause'); } music.stop(); }
  root.querySelector('.fg-tools').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a === 'pause') { if (state === 'play') pause(); else if (state === 'paused') { hideOverlay(); state = 'play'; } }
    else if (b.dataset.a === 'music') { musicOn = !musicOn; lsSet('fcGameMusic', musicOn); b.classList.toggle('off', !musicOn); b.setAttribute('aria-pressed', String(musicOn)); musicUpdate(); }
    else if (b.dataset.a === 'mute') { muted = !muted; lsSet('fcGameMute', muted); b.textContent = muted ? '🔇' : '🔊'; if (!muted) sfx('cam'); }
    else if (b.dataset.a === 'full') { autoFull = false; toggleFull(); }
  });

  /* ---------- Toàn màn hình (cả iPhone dùng chế độ giả lập) ---------- */
  var isFull = false;
  function fitStage() {
    if (!isFull) { stage.style.width = ''; stage.style.height = ''; return; }
    var vw = window.innerWidth, vh = window.innerHeight, s = Math.min(vw / W, vh / H);
    stage.style.width = Math.floor(W * s) + 'px'; stage.style.height = Math.floor(H * s) + 'px';
  }
  function toggleFull(force) {
    isFull = typeof force === 'boolean' ? force : !isFull;
    wrap.classList.toggle('fg-full', isFull); document.body.classList.toggle('fg-lock', isFull);
    root.querySelector('[data-a=full]').textContent = isFull ? '✕' : '⛶';
    if (isFull) {
      try { var rq = wrap.requestFullscreen || wrap.webkitRequestFullscreen; if (rq) { var pr = rq.call(wrap); if (pr && pr.then) pr.then(function () { try { screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }).catch(function () {}); } } catch (e) {}
    } else {
      try { if (document.fullscreenElement) document.exitFullscreen(); else if (document.webkitFullscreenElement) document.webkitExitFullscreen(); } catch (e) {}
    }
    fitStage();
  }
  var autoFull = false, land = window.matchMedia ? matchMedia('(orientation: landscape) and (pointer: coarse) and (max-height: 540px)') : null;
  function onOrient() {
    if (!land) return;
    if (land.matches && !isFull && visible()) { autoFull = true; toggleFull(true); }
    else if (!land.matches && isFull && autoFull) { autoFull = false; toggleFull(false); }
  }
  if (land) { if (land.addEventListener) land.addEventListener('change', onOrient); else if (land.addListener) land.addListener(onOrient); }
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && isFull) toggleFull(false); });
  window.addEventListener('resize', fitStage);

  /* ---------- Điều khiển: nút cảm ứng (nhiều ngón cùng lúc) và bàn phím ---------- */
  var pointers = {};
  function keyAt(x, y) { var el = document.elementFromPoint(x, y); el = el && el.closest ? el.closest('[data-k]') : null; return el && pad.contains(el) ? el.dataset.k : null; }
  function syncPad() {
    padKeys = { left: false, right: false, jump: false };
    for (var id in pointers) if (pointers[id]) padKeys[pointers[id]] = true;
    pad.querySelectorAll('[data-k]').forEach(function (b) { b.classList.toggle('on', padKeys[b.dataset.k]); });
    mergeKeys();
  }
  function mergeKeys() { keys.left = padKeys.left || kbKeys.left; keys.right = padKeys.right || kbKeys.right; keys.jump = padKeys.jump || kbKeys.jump; }
  function resetInput() { pointers = {}; kbKeys.left = kbKeys.right = kbKeys.jump = false; prevJump = false; syncPad(); }
  pad.addEventListener('pointerdown', function (e) {
    var k = keyAt(e.clientX, e.clientY); if (!k) return;
    e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) {}
    pointers[e.pointerId] = k; syncPad();
    if (actx && actx.state === 'suspended') actx.resume();
  });
  pad.addEventListener('pointermove', function (e) { if (!(e.pointerId in pointers)) return; var k = keyAt(e.clientX, e.clientY); if (k !== pointers[e.pointerId]) { pointers[e.pointerId] = k; syncPad(); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { pad.addEventListener(t, function (e) { if (e.pointerId in pointers) { delete pointers[e.pointerId]; syncPad(); } }); });
  pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump' };
  function visible() { var sec = document.getElementById('fc-game'); return !(sec && sec.hidden) && root.offsetParent !== null || isFull; }
  document.addEventListener('keydown', function (e) {
    if (!visible()) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'play') pause(); else if (state === 'paused') { hideOverlay(); state = 'play'; } return; }
    var k = KEYMAP[e.code]; if (!k || state !== 'play') return;
    e.preventDefault(); kbKeys[k] = true; mergeKeys();
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.code]; if (k) { kbKeys[k] = false; mergeKeys(); } });
  window.addEventListener('blur', function () { resetInput(); pause(); });

  /* ---------- Vòng lặp: chỉ chạy khi mục Mini game đang mở ---------- */
  var raf = 0, last = 0, acc = 0, STEP = 1000 / 60;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!visible()) { stopLoop(); return; }
    if (!last) last = t;
    var dt = Math.min(100, t - last); last = t;
    if (state === 'play' || state === 'clearing') { acc += dt; while (acc >= STEP) { update(); acc -= STEP; } }
    else { acc = 0; tick++; }
    musicUpdate();
    render();
  }
  function startLoop() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); if (visible()) refreshNet(); } onOrient(); }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; pause(); resetInput(); music.stop(); if (autoFull) { autoFull = false; toggleFull(false); } }
  var sec = document.getElementById('fc-game');
  if (sec) new MutationObserver(function () { if (visible()) startLoop(); }).observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });


  /* ---------- Lưu điểm theo tài khoản + bảng xếp hạng (Supabase, xem schema-game.sql) ---------- */
  var net = { me: null, top: null, err: '', email: null, nameOpen: false };
  var board = root.querySelector('.fg-board'), ticker = root.querySelector('.fg-ticker'), tk = root.querySelector('.fg-tk');
  function gate() { var g = window.farmPriceGate; return g && g.configured && g.gameRpc ? g : null; }
  function api(name, args) {
    var g = gate(), em = myEmail();
    if (!g) return Promise.reject(new Error('nocfg'));
    if (!em) return Promise.reject(new Error('nologin'));
    args = args || {}; args.p_email = em;
    return g.gameRpc(name, args);
  }
  function netErr(e) {
    var m = String((e && e.message) || e);
    if (/name_taken/.test(m)) return 'Biệt danh này đã có người dùng, chọn tên khác nhé.';
    if (/bad_name/.test(m)) return 'Biệt danh cần từ 2 đến 20 ký tự.';
    if (/nologin|not_allowed|not_logged_in/.test(m)) return 'Đăng nhập để lưu điểm và lên bảng xếp hạng.';
    if (/Could not find|PGRST202|does not exist|404/.test(m)) return 'Bảng xếp hạng chưa được bật (cần chạy schema-game.sql).';
    if (/fetch|network|Load failed/i.test(m)) return 'Không kết nối được mạng.';
    return 'Chưa tải được bảng xếp hạng.';
  }
  function fmt(n) { return Number(n || 0).toLocaleString('vi-VN'); }
  function applyMe(me, fromServerLoad) {
    if (!me) return;
    net.me = me;
    if (me.best > save.best) save.best = me.best;
    if (fromServerLoad && typeof me.level === 'number' && (me.best > 0 || me.level > 0)) save.level = me.level;
    lsSet(saveKey(), { level: save.level, best: save.best });
  }
  function refreshNet() {
    if (!gate()) { drawBoard(); return Promise.resolve(); }
    var em = myEmail();
    if (em !== net.email) { net.email = em; net.me = null; net.top = null; save = loadSave(); if (state === 'title') showOverlay('title'); }
    return Promise.all([
      api('farmcalc_game_me').then(function (me) { applyMe(me, true); }),
      api('farmcalc_game_top').then(function (t) { net.top = t || []; })
    ]).then(function () { net.err = ''; }, function (e) { net.err = netErr(e); })
      .then(function () { drawBoard(); if (state === 'title' && !ov.hidden) showOverlay('title'); });
  }
  function pushScore(finished) {
    if (!gate()) return;
    var prev = net.me && net.me.rank;
    api('farmcalc_game_save', { p_score: Math.min(score, 60000), p_level: save.level, p_finished: !!finished })
      .then(function (me) {
        applyMe(me, false); net.err = '';
        if (me && me.rank && me.rank <= 3 && (!prev || me.rank < prev)) toast('🏆 Bạn đang đứng Top ' + me.rank + '!', 3000);
        return api('farmcalc_game_top').then(function (t) { net.top = t || []; });
      })
      .catch(function (e) { net.err = netErr(e); })
      .then(function () { drawBoard(); updateRankLine(); });
  }
  function needName() { return !!(gate() && myEmail() && !net.err && net.me && !net.me.nickname); }
  function netBlock() {
    if (!gate()) return '';
    var h = '<p class="fg-rank">' + rankText() + '</p>';
    if (needName()) h += '<p>Đặt biệt danh để lên bảng xếp hạng:</p><form class="fg-name"><input type="text" maxlength="20" placeholder="Biệt danh (2–20 ký tự)" aria-label="Biệt danh"><button type="submit">Lưu</button></form>';
    return h;
  }
  function rankText() {
    if (net.err) return net.err;
    if (!net.me) return 'Đang lưu điểm…';
    if (!net.me.nickname) return '';
    return net.me.rank ? '🏆 Hạng của bạn: #' + net.me.rank + ' · kỷ lục ' + fmt(net.me.best) : '';
  }
  function updateRankLine() {
    var el = ov.querySelector('.fg-rank'); if (el) el.textContent = rankText();
    if (!needName()) { var f = ov.querySelector('.fg-name'); if (f) { if (f.previousElementSibling && f.previousElementSibling.tagName === 'P') f.previousElementSibling.remove(); f.remove(); } }
    else if (!ov.querySelector('.fg-name') && (state === 'over' || state === 'win')) showOverlay(state);
  }
  function drawBoard() {
    if (!gate()) { board.hidden = true; ticker.hidden = true; return; }
    board.hidden = false;
    var ol = board.querySelector('ol'), me = board.querySelector('.fg-bme'), msg = board.querySelector('.fg-bmsg'), form = board.querySelector('.fg-name'), nb = board.querySelector('[data-b=name]');
    ol.textContent = '';
    var top = net.top || [], medals = ['🥇', '🥈', '🥉'];
    top.forEach(function (r, i) {
      var li = document.createElement('li'), a = document.createElement('span'), n = document.createElement('span'), sc = document.createElement('span');
      a.className = 'r'; a.textContent = i < 3 ? medals[i] : String(i + 1);
      n.className = 'n'; n.textContent = r.nickname;
      sc.className = 's'; sc.textContent = fmt(r.best);
      if (i < 3) li.className = 't';
      if (net.me && net.me.nickname && r.nickname === net.me.nickname) li.className += ' me';
      li.append(a, n, sc); ol.append(li);
    });
    if (!top.length && !net.err && net.top) { var li0 = document.createElement('li'); li0.textContent = 'Chưa có ai trên bảng. Chơi ngay để giành Top 1!'; ol.append(li0); }
    if (!net.top && !net.err) { var li1 = document.createElement('li'); li1.textContent = 'Đang tải…'; ol.append(li1); }
    var t = '';
    if (net.me && net.me.nickname) t = 'Bạn: ' + net.me.nickname + (net.me.rank ? ' · hạng #' + net.me.rank : '') + ' · kỷ lục ' + fmt(net.me.best);
    else if (net.me && !net.err) t = 'Bạn chưa có biệt danh. Đặt biệt danh để tên bạn hiện trên bảng.';
    me.textContent = t;
    nb.hidden = !!net.err || !net.me;
    nb.textContent = net.me && net.me.nickname ? 'Đổi biệt danh' : 'Đặt biệt danh';
    form.hidden = !(net.nameOpen || (net.me && !net.me.nickname && !net.err));
    if (net.err) msg.textContent = net.err; else if (msg.dataset.keep !== '1') msg.textContent = '';
    if (top.length && !net.err) {
      var parts = top.slice(0, 3).map(function (r, i) { return medals[i] + ' Top ' + (i + 1) + ': ' + r.nickname + ' · ' + fmt(r.best) + ' điểm'; });
      if (net.me && net.me.rank > 3) parts.push('Bạn đang hạng #' + net.me.rank + ', cố lên!');
      var txt = '🏆 BẢNG VÀNG GOM ĐÀN VỀ TRẠI   ' + parts.join('     ·     ');
      if (tk.textContent !== txt) { tk.textContent = txt; tk.style.animationDuration = Math.max(14, txt.length * 0.22) + 's'; }
      ticker.hidden = false;
    } else ticker.hidden = true;
  }
  function submitName(form) {
    var input = form.querySelector('input'), btn = form.querySelector('button'), msg = board.querySelector('.fg-bmsg');
    var v = input.value.replace(/\s+/g, ' ').trim();
    if (v.length < 2 || v.length > 20) { msg.textContent = 'Biệt danh cần từ 2 đến 20 ký tự.'; msg.dataset.keep = '1'; if (form.closest('.fg-ov')) toast('Biệt danh cần từ 2 đến 20 ký tự.'); return; }
    btn.disabled = true;
    api('farmcalc_game_set_name', { p_nickname: v }).then(function (me) {
      applyMe(me, false); net.nameOpen = false; msg.dataset.keep = ''; input.value = '';
      toast('Đã lưu biệt danh: ' + me.nickname, 2000);
      return api('farmcalc_game_top').then(function (t) { net.top = t || []; });
    }).catch(function (e) {
      var m = netErr(e); msg.textContent = m; msg.dataset.keep = '1'; if (form.closest('.fg-ov')) toast(m, 2500);
    }).then(function () { btn.disabled = false; drawBoard(); updateRankLine(); });
  }
  root.addEventListener('submit', function (e) { var f = e.target.closest('.fg-name'); if (!f) return; e.preventDefault(); submitName(f); });
  board.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-b]'); if (!b) return;
    if (b.dataset.b === 'refresh') { board.querySelector('.fg-bmsg').dataset.keep = ''; refreshNet(); }
    else if (b.dataset.b === 'name') { net.nameOpen = !net.nameOpen; drawBoard(); if (net.nameOpen) { var inp = board.querySelector('.fg-name input'); inp.value = (net.me && net.me.nickname) || ''; inp.focus(); } }
  });
  window.addEventListener('farm-gate', function () { if (visible()) refreshNet(); });

  showOverlay('title');
  startLoop();
})();

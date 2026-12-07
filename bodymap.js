/* ============================================================
   Plate & Progress — BODY MAP (front + back figures with pins)
   ------------------------------------------------------------
   Two standing figures side by side (pre-rendered from the 3D body), one pin per
   muscle group, tap a pin -> stat card. Also exports the shared card markup
   (BodyMap.cardHTML) and the status colours so the 3D view shows the same card.

   BodyMap.mount(host, { getData(group)->cardData, groups:[..], onSelect(group|null) })
     -> { refresh(), select(group|null), destroy() }
   Card data shape: see index.html statsCardData().
   ============================================================ */
window.BodyMap = (function () {
  'use strict';
  var LABELS = { chest: 'CHEST', back: 'BACK', shoulders: 'SHOULDERS', arms: 'ARMS', legs: 'LEGS', core: 'CORE' };
  var SHORT = { chest: 'CHEST', back: 'BACK', shoulders: 'SHLD', arms: 'ARMS', legs: 'LEGS', core: 'CORE' };
  // pin positions in % of each figure image (computed from the model, see tools/figs.py)
  var PINS = {
    front: { chest: [49.9, 20.7], core: [49.9, 34.1], shoulders: [27.5, 20.9], arms: [10.0, 40.4], legs: [38.8, 53.2] },
    back: { back: [50.0, 27.6], shoulders: [73.3, 21.1], arms: [89.7, 40.1], legs: [61.2, 53.0] }
  };
  var PINS_CLASSIC = {"front": {"chest": [49.7, 14.8], "core": [50.0, 33.0], "shoulders": [33.2, 21.8], "arms": [11.9, 38.7], "legs": [41.9, 56.2]}, "back": {"back": [50.0, 22.2], "shoulders": [67.0, 21.6], "arms": [87.8, 37.9], "legs": [57.8, 56.1]}};
  var ASPECT = { pro: 727 / 1400, classic: 1004 / 1400 };
  var IMG = { pro: './body-', classic: './classic-' };
  var STATUS = {
    ready: { label: 'Ready', color: '#4cc77a' },
    rec: { label: 'Recovering', color: '#f0b429' },
    over: { label: 'Overdue', color: '#ef6a5a' },
    none: { label: 'No data', color: '#7c828b' }
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function css() {
    if (document.getElementById('bm-css')) return;
    var st = document.createElement('style'); st.id = 'bm-css';
    st.textContent = [
      '.bm-wrap{position:relative;width:100%;border-radius:calc(var(--radius,14px) + 2px);overflow:hidden;background:radial-gradient(120% 90% at 50% 40%,#16181d 0%,#0a0b0d 70%);margin:2px 0 4px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;}',
      '.bm-row{display:flex;justify-content:center;gap:0;padding:10px 4px 22px;}',
      '.bm-fig{position:relative;flex:1 1 0;max-width:50%;aspect-ratio:727/1400;}',
      '.bm-fig img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5));}',
      '.bm-cap{position:absolute;left:0;right:0;bottom:-16px;text-align:center;font-family:var(--font-display);font-size:9.5px;letter-spacing:.2em;color:var(--text-faint);}',
      '.bm-pin{position:absolute;width:40px;height:40px;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;background:none;border:0;padding:0;cursor:pointer;z-index:2;-webkit-tap-highlight-color:transparent;}',
      '.bm-dot{position:relative;width:9px;height:9px;border-radius:50%;background:var(--pc,#7c828b);border:1.5px solid rgba(10,11,13,.85);box-shadow:0 1px 4px rgba(0,0,0,.55);opacity:.92;transition:transform .15s,box-shadow .15s;}',
      '.bm-pin.sel .bm-dot,.s3-pin.sel .bm-dot{transform:scale(1.5);opacity:1;box-shadow:0 0 0 2px rgba(255,255,255,.85),0 2px 8px rgba(0,0,0,.6);}',
      '.bm-pin.sel .bm-dot:after,.s3-pin.sel .bm-dot:after{content:"";position:absolute;inset:-6px;border-radius:50%;border:1.5px solid var(--pc,#fff);opacity:0;animation:bmBreath 2s ease-out infinite;}',
      '@keyframes bmBreath{0%{transform:scale(.6);opacity:.7}100%{transform:scale(1.5);opacity:0}}',
      '.bm-ripple{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;border:2px solid var(--pc,#fff);pointer-events:none;animation:bmRipple .65s cubic-bezier(.2,.7,.3,1) forwards;}',
      '.bm-ripple.r2{animation-delay:.12s;opacity:0;border-width:1.5px;}',
      '@keyframes bmRipple{0%{transform:scale(.4);opacity:.95}100%{transform:scale(3.6);opacity:0}}',
      '.bm-dot.pop{animation:bmPop .35s cubic-bezier(.2,1.6,.3,1);}',
      '@keyframes bmPop{0%{transform:scale(1)}45%{transform:scale(2.1)}100%{transform:scale(1.5)}}',
      '.sc.flash{animation:scIn .22s ease both,scFlash .7s ease-out;}',
      '@keyframes scFlash{0%{box-shadow:0 0 0 2px var(--pc),0 0 22px var(--pc)}100%{box-shadow:0 0 0 0 transparent,0 0 0 transparent}}',
      '@media (prefers-reduced-motion:reduce){.bm-ripple,.bm-dot.pop,.sc.flash,.bm-pin.sel .bm-dot:after,.s3-pin.sel .bm-dot:after{animation:none!important}}',
      '.bm-leader{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;overflow:visible;}',
      '.bm-leader line{stroke:var(--accent,#e8b32c);stroke-width:1.2;opacity:.85;}',
      '.bm-leader circle{fill:var(--accent,#e8b32c);}',
      '.bm-card{position:absolute;z-index:4;width:min(226px,62%);}',
      /* shared stat card */
      '.sc{background:var(--surface,#16181d);border:1px solid var(--border,#2a2e35);border-radius:14px;padding:11px 12px 12px;box-shadow:0 14px 34px rgba(0,0,0,.55);color:var(--text,#eee);text-align:left;}',
      '.sc-head{display:flex;align-items:center;gap:8px;}',
      '.sc-title{font-family:var(--font-display);font-size:13px;letter-spacing:.09em;color:var(--accent,#e8b32c);flex:1;}',
      '.sc-chip{font-size:10px;font-weight:700;letter-spacing:.04em;padding:2px 8px;border-radius:99px;color:#0a0b0d;background:var(--pc,#7c828b);}',
      '.sc-x{background:none;border:0;color:var(--text-dim,#9aa0a8);font-size:15px;line-height:1;padding:2px 2px 2px 4px;cursor:pointer;}',
      '.sc-sub{font-size:11px;color:var(--text-dim,#9aa0a8);margin:3px 0 8px;}',
      '.sc-big{display:flex;align-items:baseline;gap:6px;}',
      '.sc-big b{font-family:var(--font-mono);font-size:26px;line-height:1;}',
      '.sc-big span{font-size:11px;color:var(--text-dim,#9aa0a8);}',
      '.sc-big em{margin-left:auto;font-style:normal;font-family:var(--font-mono);font-size:11px;}',
      '.sc-up{color:#4cc77a}.sc-down{color:#ef6a5a}.sc-flat{color:var(--text-faint,#6d737c)}',
      '.sc-bar{position:relative;height:7px;border-radius:5px;background:var(--surface2,#20242b);margin:8px 0 3px;overflow:hidden;}',
      '.sc-bar .band{position:absolute;top:0;bottom:0;background:rgba(76,199,122,.28);}',
      '.sc-bar .fill{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:var(--pc,#e8b32c);}',
      '.sc-barlab{display:flex;justify-content:space-between;font-size:9.5px;color:var(--text-faint,#6d737c);font-family:var(--font-mono);}',
      '.sc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:9px 0 2px;}',
      '.sc-grid div{background:var(--surface2,#20242b);border-radius:9px;padding:6px 7px;}',
      '.sc-grid small{display:block;font-size:8.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--text-faint,#6d737c);margin-bottom:2px;}',
      '.sc-grid b{font-family:var(--font-mono);font-size:13px;}',
      '.sc-sec{font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-faint,#6d737c);margin:10px 0 4px;}',
      '.sc-spark{display:flex;align-items:flex-end;gap:6px;height:34px;}',
      '.sc-spark div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:2px;}',
      '.sc-spark i{display:block;width:100%;min-height:2px;border-radius:3px 3px 0 0;background:var(--surface2,#2a2e35);}',
      '.sc-spark div:last-child i{background:var(--pc,#e8b32c);}',
      '.sc-spark small{font-size:8.5px;color:var(--text-faint,#6d737c);font-family:var(--font-mono);}',
      '.sc-ex{display:flex;justify-content:space-between;gap:8px;font-size:11.5px;padding:3px 0;color:var(--text,#eee);}',
      '.sc-ex span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.sc-ex b{font-family:var(--font-mono);color:var(--text-dim,#9aa0a8);font-weight:600;flex:none;}',
      '.sc-lift{margin-top:7px;font-size:11px;color:var(--text-dim,#9aa0a8);line-height:1.4;}',
      '.sc-lift b{color:var(--text,#eee);font-family:var(--font-mono);}',
      '.sc-note{margin-top:8px;font-size:11px;line-height:1.4;color:var(--text-dim,#9aa0a8);padding:7px 8px;border-radius:9px;background:var(--surface2,#20242b);border-left:3px solid var(--pc,#e8b32c);}',
      '#stats-card-slot{margin-top:10px;}#stats-card-slot:empty{display:none;}#stats-card-slot .sc{box-shadow:none;background:var(--surface2,#20242b);animation:scIn .22s ease both;}#stats-card-slot .sc-grid div,#stats-card-slot .sc-note,#stats-card-slot .sc-bar{background:var(--surface,#16181d);}@keyframes scIn{from{opacity:0;transform:translateY(6px)}}',
      '.stats3d-float{max-height:calc(100% - 16px);overflow-y:auto;border-radius:14px;}',
      '.sc-btn{display:block;width:100%;margin-top:9px;background:none;border:1px solid var(--border,#2a2e35);color:var(--accent,#e8b32c);border-radius:9px;padding:7px;font-size:11.5px;font-weight:700;letter-spacing:.04em;cursor:pointer;}'
    ].join('');
    document.head.appendChild(st);
  }

  function sign(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n); }

  function cardHTML(d) {
    var st = STATUS[d.status] || STATUS.none, pc = st.color;
    var h = '<div class="sc flash" style="--pc:' + pc + '"><div class="sc-head"><span class="sc-title">' + esc(LABELS[d.group] || d.title) + '</span>' +
      '<span class="sc-chip">' + esc(st.label) + '</span><button class="sc-x" data-sc-close aria-label="Close">✕</button></div>';
    if (d.empty) return h + '<div class="sc-sub">Create a split to see stats.</div></div>';
    h += '<div class="sc-sub">' + (d.daysSince == null ? 'Not trained yet' : d.daysSince === 0 ? 'Trained today' : d.daysSince === 1 ? 'Last trained yesterday' : 'Last trained ' + d.daysSince + ' days ago') + (d.lastDate ? ' · ' + new Date(d.lastDate + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '') + '</div>';
    var delta = d.delta;
    var indirectLine = d.indirect ? '<div class="sc-sub" style="margin-top:-4px">Worked indirectly ' + (d.indirect.daysSince === 0 ? 'today' : d.indirect.daysSince + ' day' + (d.indirect.daysSince === 1 ? '' : 's') + ' ago') + ' · ' + esc(d.indirect.from) + '</div>' : '';
    h += indirectLine;
    h += '<div class="sc-big"><b>' + d.sets + '</b><span>hard sets · ' + esc(d.rangeLabel) + '</span>' +
      (d.range === 'week' && delta != null ? '<em class="' + (delta > 0 ? 'sc-up' : delta < 0 ? 'sc-down' : 'sc-flat') + '">' + (delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : '') + sign(delta) + ' vs last wk</em>' : '') + '</div>';
    if (d.range === 'week') {
      var max = 25, lo = d.targetLo, hi = d.targetHi;
      h += '<div class="sc-bar"><i class="band" style="left:' + (lo / max * 100) + '%;width:' + ((hi - lo) / max * 100) + '%"></i><i class="fill" style="width:' + Math.min(100, d.sets / max * 100) + '%"></i></div>' +
        '<div class="sc-barlab"><span>0</span><span>target ' + lo + '–' + hi + '</span><span>' + max + '+</span></div>';
    }
    h += '<div class="sc-grid"><div><small>Frequency</small><b>' + d.frequency + '×</b></div><div><small>Exercises</small><b>' + d.exercises + '</b></div><div><small>' + (d.range === 'week' ? 'Last week' : 'Weekly avg') + '</small><b>' + d.altSets + '</b></div></div>';
    if (d.weeks && d.weeks.length) {
      var mx = Math.max.apply(null, d.weeks.concat([1]));
      h += '<div class="sc-sec">Last 4 weeks · hard sets</div><div class="sc-spark">' + d.weeks.map(function (v, i) {
        return '<div><i style="height:' + Math.max(6, Math.round(v / mx * 100)) + '%"></i><small>' + v + '</small></div>';
      }).join('') + '</div>';
    }
    if (d.top && d.top.length) {
      h += '<div class="sc-sec">Top exercises · 4 wks</div>' + d.top.map(function (t) { return '<div class="sc-ex"><span>' + esc(t.name) + '</span><b>' + t.sets + ' sets</b></div>'; }).join('');
    }
    if (d.lift) {
      h += '<div class="sc-lift">' + esc(d.lift.name) + ' · est. 1RM <b>' + d.lift.e1rm + ' kg</b>' +
        (d.lift.pct != null ? ' <span class="' + (d.lift.pct > 0.2 ? 'sc-up' : d.lift.pct < -0.2 ? 'sc-down' : 'sc-flat') + '">' + (d.lift.pct > 0.2 ? '▲' : d.lift.pct < -0.2 ? '▼' : '•') + ' ' + Math.abs(d.lift.pct).toFixed(1) + '%</span>' : '') + '</div>';
    }
    if (d.note) h += '<div class="sc-note">' + esc(d.note) + '</div>';
    if (d.canOpenProgress) h += '<button class="sc-btn" data-sc-progress>View in Progress →</button>';
    return h + '</div>';
  }

  // tap feedback: expanding ripple rings from the pin, a pop on the dot, a tiny haptic tick
  function ripple(pin) {
    if (!pin) return;
    ['', ' r2'].forEach(function (c) { var r = document.createElement('span'); r.className = 'bm-ripple' + c; pin.appendChild(r); setTimeout(function () { r.remove(); }, 900); });
    var dot = pin.querySelector('.bm-dot'); if (dot) { dot.classList.remove('pop'); void dot.offsetWidth; dot.classList.add('pop'); setTimeout(function () { dot.classList.remove('pop'); }, 400); }
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { }
  }
  function mount(host, opt) {
    css();
    var groups = opt.groups || Object.keys(LABELS), sel = null, dead = false;
    var model = opt.model === 'classic' ? 'classic' : 'pro', PINSET = model === 'classic' ? PINS_CLASSIC : PINS;
    host.insertAdjacentHTML('afterbegin', '<div class="bm-wrap" id="bm-wrap"><div class="bm-row">' +
      ['front', 'back'].map(function (v) {
        return '<div class="bm-fig" data-view="' + v + '" style="aspect-ratio:' + ASPECT[model] + '"><img src="' + IMG[model] + v + '.webp" alt="' + (v === 'front' ? 'Front' : 'Back') + ' view of the body" draggable="false">' +
          Object.keys(PINSET[v]).map(function (g) {
            var p = PINSET[v][g];
            return '<button class="bm-pin" data-g="' + g + '" data-v="' + v + '" style="left:' + p[0] + '%;top:' + p[1] + '%" aria-label="' + LABELS[g] + ' stats"><span class="bm-dot"></span></button>';
          }).join('') + '<div class="bm-cap">' + v.toUpperCase() + '</div></div>';
      }).join('') + '</div></div>');
    var wrap = host.querySelector('#bm-wrap');
    function paintPins() {
      host.querySelectorAll('.bm-pin').forEach(function (b) {
        var d = opt.getData(b.dataset.g, true), st = STATUS[(d && d.status) || 'none'] || STATUS.none;
        b.style.setProperty('--pc', st.color);
        b.classList.toggle('sel', b.dataset.g === sel);
      });
    }
    function open(g) { sel = g; paintPins(); if (opt.onSelect) opt.onSelect(g); }
    function close() { sel = null; paintPins(); if (opt.onSelect) opt.onSelect(null); }
    host.querySelectorAll('.bm-pin').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); ripple(b); if (sel === b.dataset.g) close(); else open(b.dataset.g); });
    });
    wrap.addEventListener('click', function (e) { if (sel && !e.target.closest('.bm-pin')) close(); });
    paintPins();
    return {
      refresh: function () { paintPins(); if (sel && opt.onSelect) opt.onSelect(sel); },
      select: function (g) { if (!g) { if (sel) close(); return; } open(g); },
      destroy: function () { dead = true; host.querySelectorAll('.bm-wrap').forEach(function (n) { n.remove(); }); }
    };
  }
  return { mount: mount, ripple: ripple, cardHTML: cardHTML, STATUS: STATUS, LABELS: LABELS, SHORT: SHORT, css: css };
})();

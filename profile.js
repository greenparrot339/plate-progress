/* ============================================================
   Plate & Progress — PROFILE
   ------------------------------------------------------------
   The lifter's profile (name, face, optional body stats, goal) kept in
   IndexedDB under the key "profile". Provides:
     Profile.load() / get() / save(p)
     Profile.openEditor({mode:'new'|'existing'|'edit', onDone, onCancel})
     Profile.openSheet()            profile + body log (header avatar opens it)
     Profile.avatarHTML(px, p)      <span class="face">…</span>
     Profile.mountHeader()          avatar button in the top bar
   Depends on globals from index.html: idbGet, idbSet, DB_META, saveMeta,
   toast, todayStr, esc (all optional-guarded) and window.Faces.
   ============================================================ */
(function () {
  'use strict';
  var KEY = 'profile', P = null, listeners = [];
  var $ = function (id) { return document.getElementById(id); };
  var escH = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function today() { if (typeof todayStr === 'function') return todayStr(); var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function say(m, ms) { try { if (typeof toast === 'function') toast(m, ms || 2000); } catch (e) { } }
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------- storage ---------- */
  function load() { return Promise.resolve(typeof idbGet === 'function' ? idbGet(KEY) : null).catch(function () { return null; }).then(function (p) { P = p || null; return P; }); }
  function get() { return P; }
  function save(p) {
    P = p; changed();
    return Promise.resolve(typeof idbSet === 'function' ? idbSet(KEY, p) : null).catch(function (e) { console.error('profile save failed', e); say('Couldn’t save your profile'); });
  }
  function changed() { mountHeader(); try { if (typeof state !== 'undefined' && state.tab === 'home' && typeof render === 'function') render(); } catch (e) { } listeners.forEach(function (f) { try { f(P); } catch (e) { } }); }
  function onChange(f) { listeners.push(f); }
  /* ---------- display prefs (Stats body view / 3D model). Stored in the profile when one exists
     (so they travel with backups), mirrored to localStorage so they work before a profile is set up. ---------- */
  var PREF_OK = { bodyView: ['map', '3d'], bodyModel: ['pro', 'classic'] }, PREF_DEF = { bodyView: 'map', bodyModel: 'pro' };
  function getPref(k) {
    var v = P && P[k];
    if (!v) { try { v = localStorage.getItem('pp_' + k); } catch (e) { } }
    return PREF_OK[k].indexOf(v) !== -1 ? v : PREF_DEF[k];
  }
  function setPref(k, v) {
    if (PREF_OK[k].indexOf(v) === -1) return Promise.resolve();
    try { localStorage.setItem('pp_' + k, v); } catch (e) { }
    var done = Promise.resolve();
    if (P) { var np = JSON.parse(JSON.stringify(P)); np[k] = v; done = save(np); }
    try { if (typeof state !== 'undefined' && state.tab === 'stats' && typeof render === 'function') render(); } catch (e) { }
    return done;
  }
  function genId() { return 'PP-' + ('' + Math.floor(1000 + Math.random() * 9000)); }
  function nameOf(p) { p = p || P; return p && p.name ? p.name : ''; }

  /* ---------- derived numbers ---------- */
  function bmi(p) { return p && p.heightCm && p.weightKg ? p.weightKg / Math.pow(p.heightCm / 100, 2) : null; }
  function lean(p) { return p && p.weightKg && p.bodyFat != null ? p.weightKg * (1 - p.bodyFat / 100) : null; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function fmtH(cm, u) { if (!cm) return null; if (u === 'ft') { var tot = Math.round(cm / 2.54), ft = Math.floor(tot / 12); return ft + '′' + (tot - ft * 12) + '″'; } return Math.round(cm) + ' cm'; }
  function fmtW(kg, u) { if (!kg) return null; return u === 'lb' ? Math.round(kg * 2.20462 * 10) / 10 + ' lb' : r1(kg) + ' kg'; }
  var GOALS = { build: 'Build muscle', cut: 'Lose fat', recomp: 'Recomp', maintain: 'Maintain', strong: 'Get stronger' };
  var EXPS = { new: 'Beginner', mid: 'Intermediate', adv: 'Advanced' };

  /* ---------- avatar ---------- */
  function avatarHTML(px, p) {
    p = p === undefined ? P : p; var s = px ? 'width:' + px + 'px;height:' + px + 'px;' : '';
    if (p && p.avatar && p.avatar.type === 'custom' && p.avatar.data) return '<span class="face" style="' + s + '"><img src="' + p.avatar.data + '" alt="" draggable="false"></span>';
    var id = p && p.avatar && p.avatar.id ? p.avatar.id : 0;
    if (window.Faces && id) return Faces.html(id, px);
    return '<span class="face pf-ghost" style="' + s + '"><svg viewBox="0 0 100 100"><circle cx="50" cy="38" r="18"/><path d="M14 96 Q16 62 50 60 Q84 62 86 96Z"/></svg></span>';
  }
  function mountHeader() {
    css(); var b = $('hdr-avatar'); if (!b) return;
    b.innerHTML = avatarHTML(34); b.setAttribute('aria-label', P ? 'Profile: ' + nameOf(P) : 'Set up profile');
    b.onclick = function () { P ? openSheet() : (window.Gate && Gate.edit ? Gate.edit({ mode: 'existing' }) : openEditor({ mode: 'existing' })); };
  }

  /* ---------- css ---------- */
  function css() {
    if ($('pf-css')) return; var st = document.createElement('style'); st.id = 'pf-css';
    st.textContent = [
      '.face{display:block;overflow:hidden;border-radius:inherit;flex:none;}',
      '.face svg,.face img{display:block;width:100%;height:100%;object-fit:cover;}',
      '.pf-ghost{background:#22262C;}.pf-ghost svg{fill:#3b414a;}',
      '.avatar-btn{width:38px;height:38px;border-radius:50%;padding:0;border:2px solid var(--accent);background:var(--surface2);overflow:hidden;flex:none;display:block;box-shadow:0 0 0 3px rgba(232,179,44,.12);}',
      '.avatar-btn .face{width:100%;height:100%;border-radius:50%;}.avatar-btn:active{transform:scale(.94);}',
      '#pf-root{position:fixed;inset:0;z-index:9100;pointer-events:none;}',
      '#pf-root>*{pointer-events:auto;}',
      '.pf-back{position:absolute;inset:0;background:rgba(6,8,12,.72);backdrop-filter:blur(3px);animation:pfFade .25s ease both;}',
      '.pf-panel{position:absolute;left:0;right:0;bottom:0;max-height:94vh;display:flex;flex-direction:column;background:var(--surface);border:1px solid var(--border);border-bottom:none;border-radius:18px 18px 0 0;animation:pfUp .32s cubic-bezier(.2,.8,.2,1) both;}',
      '.pf-panel.full{top:0;max-height:none;border-radius:0;border:0;background:var(--bg);}',
      '@keyframes pfFade{from{opacity:0}}@keyframes pfUp{from{transform:translateY(40px);opacity:0}}',
      '.pf-head{padding:18px 20px 6px;}',
      '.pf-eye{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--text-faint);display:flex;align-items:center;justify-content:space-between;}',
      '.pf-eye .x{background:none;border:0;color:var(--text-dim);font-size:12px;padding:4px 0;letter-spacing:.06em;}',
      '.pf-h{font-size:24px;margin:6px 0 4px;}',
      '.pf-sub{font-size:13px;color:var(--text-dim);line-height:1.5;margin:0;}',
      '.pf-dots{display:flex;gap:6px;margin-top:12px;}.pf-dots i{height:4px;flex:1;border-radius:3px;background:var(--border);transition:background .25s;}.pf-dots i.on{background:var(--accent);}',
      '.pf-body{padding:10px 20px 14px;overflow-y:auto;flex:1;-webkit-overflow-scrolling:touch;}',
      '.pf-foot{padding:10px 20px calc(14px + env(safe-area-inset-bottom));display:flex;gap:10px;border-top:1px solid var(--border);background:inherit;}',
      '.pf-foot .btn{flex:1;}.pf-foot .btn[disabled]{opacity:.4;}',
      '.pf-sec{margin:14px 0 4px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);font-weight:700;}',
      '.pf-lab{display:block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-dim);margin:12px 0 6px;}',
      '.pf-lab em{font-style:normal;text-transform:none;letter-spacing:0;color:var(--text-faint);margin-left:6px;}',
      '.pf-in{width:100%;box-sizing:border-box;background:var(--surface2);border:1px solid var(--border);border-radius:10px;padding:12px 12px;color:var(--text);font-size:16px;font-family:var(--font-mono);outline:none;}',
      '.pf-in:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(232,179,44,.14);}',
      '.pf-in.big{font-size:22px;padding:14px;font-family:var(--font-display);letter-spacing:.04em;text-transform:uppercase;}',
      '.pf-row{display:flex;gap:8px;align-items:stretch;}.pf-row>*{min-width:0;}.pf-row .pf-in{flex:1;}',
      '.pf-unit{display:flex;border:1px solid var(--border);border-radius:10px;overflow:hidden;flex:none;}',
      '.pf-unit button{background:var(--surface2);border:0;color:var(--text-dim);padding:0 12px;font-size:12px;font-weight:700;}.pf-unit button.on{background:var(--accent);color:#1a1405;}',
      '.pf-chips{display:flex;flex-wrap:wrap;gap:8px;}',
      '.pf-chip{background:var(--surface2);border:1px solid var(--border);color:var(--text-dim);border-radius:99px;padding:9px 14px;font-size:13px;transition:all .15s;}',
      '.pf-chip.on{background:rgba(232,179,44,.14);border-color:var(--accent);color:var(--accent);font-weight:700;}',
      '.pf-err{color:#ef7a6a;font-size:12px;margin-top:6px;min-height:0;}',
      '.pf-hint{font-size:12px;color:var(--text-faint);line-height:1.5;margin:6px 0 0;}',
      /* face picker */
      '.pf-stage{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;margin:8px 0 4px;touch-action:pan-y;user-select:none;}',
      '.pf-big{width:min(62vw,230px);aspect-ratio:1;border-radius:34px;overflow:hidden;border:3px solid var(--accent);box-shadow:0 0 0 7px rgba(232,179,44,.10),0 18px 40px rgba(0,0,0,.45),0 0 44px rgba(232,179,44,.14);background:var(--surface2);position:relative;}',
      '.pf-big.pop{animation:pfPop .38s cubic-bezier(.2,1.4,.3,1);}@keyframes pfPop{from{transform:scale(.88) rotate(-3deg);opacity:.5}}',
      '.pf-big .face{width:100%;height:100%;border-radius:0;}',
      '.pf-arrow{width:44px;height:44px;border-radius:50%;background:var(--surface2);border:1px solid var(--border);color:var(--text);display:flex;align-items:center;justify-content:center;flex:none;}',
      '.pf-arrow:active{transform:scale(.92);}.pf-arrow svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2.4;}',
      '.pf-cap{text-align:center;margin-top:12px;font-family:var(--font-display);font-size:17px;letter-spacing:.04em;text-transform:uppercase;}',
      '.pf-cap small{display:block;font-family:var(--font-mono);font-size:11px;color:var(--text-faint);letter-spacing:.08em;margin-top:3px;text-transform:none;}',
      '.pf-strip{display:flex;gap:7px;overflow-x:auto;padding:12px 2px 6px;scrollbar-width:none;}.pf-strip::-webkit-scrollbar{display:none;}',
      '.pf-th{width:44px;height:44px;border-radius:12px;overflow:hidden;flex:none;border:2px solid transparent;opacity:.45;padding:0;background:var(--surface2);transition:opacity .2s,transform .2s;}',
      '.pf-th.seen{opacity:.9;}.pf-th.on{border-color:var(--accent);opacity:1;transform:scale(1.08);}.pf-th .face{width:100%;height:100%;border-radius:0;}',
      '.pf-th.cam{display:flex;align-items:center;justify-content:center;color:var(--accent);border:2px dashed var(--accent);opacity:1;}',
      '.pf-th.cam svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;}',
      '.pf-own{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:14px;color:var(--text-dim);font-size:12.5px;}',
      '.pf-own svg{width:44px;height:44px;stroke:var(--accent);fill:none;stroke-width:1.8;}',
      '.pf-own button{background:var(--accent);color:#1a1405;border:0;border-radius:99px;padding:9px 16px;font-weight:800;font-size:13px;}',
      '.pf-seen{text-align:center;font-family:var(--font-mono);font-size:11px;color:var(--text-faint);letter-spacing:.06em;}',
      '.pf-unlock{animation:pfGlow 1.2s ease 2;}@keyframes pfGlow{50%{box-shadow:0 0 0 4px var(--accent),0 0 30px var(--accent);}}',
      /* profile sheet */
      '.pf-me{display:flex;align-items:center;gap:14px;margin:4px 0 14px;}',
      '.pf-me .pf-av{width:84px;height:84px;border-radius:26px;overflow:hidden;border:3px solid var(--accent);flex:none;box-shadow:0 0 0 5px rgba(232,179,44,.10);}',
      '.pf-me .pf-av .face{width:100%;height:100%;border-radius:0;}',
      '.pf-me h2{font-size:22px;}.pf-me small{display:block;font-family:var(--font-mono);color:var(--text-faint);font-size:11px;letter-spacing:.1em;margin-top:4px;}',
      '.pf-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:6px;}',
      '.pf-tile{background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:10px;}',
      '.pf-tile small{display:block;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-faint);margin-bottom:3px;}',
      '.pf-tile b{font-family:var(--font-mono);font-size:15px;}',
      '.pf-log{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid var(--border);font-size:13px;}',
      '.pf-log .d{color:var(--text-dim);}.pf-log .v{font-family:var(--font-mono);}',
      '.pf-log button{background:none;border:0;color:var(--text-faint);padding:4px 8px;font-size:15px;}',
      '.pf-spark{width:100%;height:70px;margin:6px 0 2px;}',
      '@media (prefers-reduced-motion:reduce){.pf-panel,.pf-back,.pf-big.pop{animation:none!important}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------- helpers for the forms ---------- */
  function layer() { css(); var r = $('pf-root'); if (!r) { r = document.createElement('div'); r.id = 'pf-root'; document.body.appendChild(r); } return r; }
  function closeLayer() { var r = $('pf-root'); if (r) r.innerHTML = ''; }
  var IC = {
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5"/></svg>'
  };
  function numOrNull(v) { v = String(v == null ? '' : v).replace(',', '.').trim(); if (v === '') return null; var n = Number(v); return isFinite(n) ? n : NaN; }

  /* =====================================================================
     EDITOR  (new / existing / edit)
     ===================================================================== */
  function openEditor(opt) {
    opt = opt || {}; var mode = opt.mode || 'edit', wizard = mode !== 'edit', root = layer();
    var base = P ? JSON.parse(JSON.stringify(P)) : null;
    var f = base || { id: genId(), name: '', age: null, sex: null, heightCm: null, weightKg: null, bodyFat: null, goal: null, experience: null, perWeek: null,
      units: { weight: 'kg', height: 'cm' }, avatar: { type: 'face', id: 1 }, customUnlocked: false, customData: null, bodyLog: [], createdAt: new Date().toISOString() };
    f.units = f.units || { weight: 'kg', height: 'cm' };
    if (f.perWeek == null && window.DB_META && DB_META.weeklyGoal) f.perWeek = DB_META.weeklyGoal;
    if (f.avatar && f.avatar.type === 'custom') f.customData = f.avatar.data;
    var step = 0, STEPS = ['name', 'face', 'body', 'goal'], seen = {}, idx = f.avatar && f.avatar.type === 'face' ? f.avatar.id : 1, errs = {};
    if (f.customUnlocked) for (var i = 1; i <= Faces.count; i++) seen[i] = 1;
    if (f.avatar && f.avatar.type === 'custom') idx = Faces.count + 1;
    seen[Math.min(idx, Faces.count)] = 1;
    var seenCount = function () { return Object.keys(seen).length; };
    var customSlot = function () { return !!(f.customUnlocked || seenCount() >= Faces.count); };

    function secName() {
      return '<label class="pf-lab" for="pf-name">Your name</label><input class="pf-in big" id="pf-name" maxlength="24" autocomplete="given-name" placeholder="e.g. Alex" value="' + escH(f.name) + '"><div class="pf-err" id="pf-e-name">' + (errs.name || '') + '</div>';
    }
    function secFace() {
      var total = Faces.count + (customSlot() ? 1 : 0), it = idx <= Faces.count ? Faces.items[idx - 1] : null;
      var big = it ? (f.avatar.type === 'face' || true ? Faces.html(idx) : '') :
        (f.customData ? '<span class="face"><img src="' + f.customData + '" alt=""></span><div class="pf-own" style="justify-content:flex-end;background:linear-gradient(transparent 60%,rgba(0,0,0,.6))"><button id="pf-photo">Change photo</button></div>'
          : '<div class="pf-own">' + IC.cam + '<span>Your own face goes here</span><button id="pf-photo">Add a photo</button></div>');
      var strip = Faces.items.map(function (x) { return '<button class="pf-th' + (idx === x.id ? ' on' : '') + (seen[x.id] ? ' seen' : '') + '" data-i="' + x.id + '" aria-label="' + escH(x.name) + '">' + Faces.html(x.id) + '</button>'; }).join('') +
        (customSlot() ? '<button class="pf-th cam' + (idx > Faces.count ? ' on' : '') + '" data-i="' + (Faces.count + 1) + '" aria-label="Your own photo">' + (f.customData ? '<span class="face"><img src="' + f.customData + '" alt=""></span>' : IC.cam) + '</button>' : '');
      return '<div class="pf-stage" id="pf-stage"><button class="pf-arrow" id="pf-prev" aria-label="Previous face">' + IC.left + '</button><div class="pf-big" id="pf-big">' + big + '</div><button class="pf-arrow" id="pf-next" aria-label="Next face">' + IC.right + '</button></div>' +
        '<div class="pf-cap">' + (it ? escH(it.name) : 'Your own face') + '<small>' + idx + ' / ' + total + '</small></div>' +
        '<div class="pf-strip" id="pf-strip">' + strip + '</div><div class="pf-seen">' + (customSlot() ? 'all ' + Faces.count + ' faces seen' : 'seen ' + seenCount() + ' / ' + Faces.count) + '</div>';
    }
    function unitToggle(id, opts, cur) { return '<div class="pf-unit" id="' + id + '">' + opts.map(function (o) { return '<button type="button" data-u="' + o + '" class="' + (cur === o ? 'on' : '') + '">' + o + '</button>'; }).join('') + '</div>'; }
    function heightFields() {
      var u = f.units.height, cm = f.heightCm;
      if (u === 'ft') { var tot = cm ? Math.round(cm / 2.54) : null, ft = tot != null ? Math.floor(tot / 12) : '', inn = tot != null ? tot - Math.floor(tot / 12) * 12 : ''; return '<div class="pf-row"><input class="pf-in" id="pf-ft" inputmode="numeric" placeholder="ft" value="' + ft + '"><input class="pf-in" id="pf-in" inputmode="numeric" placeholder="in" value="' + inn + '">' + unitToggle('pf-uh', ['cm', 'ft'], u) + '</div>'; }
      return '<div class="pf-row"><input class="pf-in" id="pf-cm" inputmode="decimal" placeholder="e.g. 178" value="' + (cm ? Math.round(cm * 10) / 10 : '') + '">' + unitToggle('pf-uh', ['cm', 'ft'], u) + '</div>';
    }
    function weightField() { var u = f.units.weight, v = f.weightKg ? (u === 'lb' ? Math.round(f.weightKg * 2.20462 * 10) / 10 : Math.round(f.weightKg * 10) / 10) : ''; return '<div class="pf-row"><input class="pf-in" id="pf-w" inputmode="decimal" placeholder="e.g. ' + (u === 'lb' ? '165' : '75') + '" value="' + v + '">' + unitToggle('pf-uw', ['kg', 'lb'], u) + '</div>'; }
    function chips(id, map, cur) { return '<div class="pf-chips" id="' + id + '">' + Object.keys(map).map(function (k) { return '<button type="button" class="pf-chip' + (cur === k ? ' on' : '') + '" data-k="' + k + '">' + map[k] + '</button>'; }).join('') + '</div>'; }
    function secBody() {
      return '<p class="pf-hint" style="margin-top:0">All optional. Skip anything you’d rather not share; it stays on this device.</p>' +
        '<label class="pf-lab">Height</label>' + heightFields() + '<div class="pf-err" id="pf-e-h">' + (errs.h || '') + '</div>' +
        '<label class="pf-lab">Weight</label>' + weightField() + '<div class="pf-err" id="pf-e-w">' + (errs.w || '') + '</div>' +
        '<label class="pf-lab">Body fat <em>% · skip if unsure</em></label><div class="pf-row"><input class="pf-in" id="pf-bf" inputmode="decimal" placeholder="e.g. 18" value="' + (f.bodyFat != null ? f.bodyFat : '') + '"></div><div class="pf-err" id="pf-e-bf">' + (errs.bf || '') + '</div>' +
        '<label class="pf-lab">Age</label><div class="pf-row"><input class="pf-in" id="pf-age" inputmode="numeric" placeholder="years" value="' + (f.age || '') + '"></div><div class="pf-err" id="pf-e-age">' + (errs.age || '') + '</div>' +
        '<label class="pf-lab">Sex <em>for body-composition context only</em></label>' + chips('pf-sex', { m: 'Male', f: 'Female', x: 'Other' }, f.sex);
    }
    function secGoal() {
      return '<label class="pf-lab">Main goal</label>' + chips('pf-goal', GOALS, f.goal) +
        '<label class="pf-lab">Training experience</label>' + chips('pf-exp', { new: 'Beginner · under 1 yr', mid: 'Intermediate · 1-3 yrs', adv: 'Advanced · 3+ yrs' }, f.experience) +
        '<label class="pf-lab">Days per week you aim to train</label><div class="pf-chips" id="pf-pw">' + [2, 3, 4, 5, 6, 7].map(function (n) { return '<button type="button" class="pf-chip' + (f.perWeek === n ? ' on' : '') + '" data-k="' + n + '">' + n + '</button>'; }).join('') + '</div>';
    }
    var SEC = { name: secName, face: secFace, body: secBody, goal: secGoal };
    var TITLES = { name: ['Who goes there?', 'Every access card needs a name.'], face: ['Pick your face', 'Swipe through the crew. Choose the one that matches your pump face.'], body: ['Body stats', 'Used to track your progress over time.'], goal: ['Your plan', 'Helps the reports talk to you properly.'] };

    function paint() {
      var cur = STEPS[step], head, body;
      if (wizard) { head = TITLES[cur]; body = SEC[cur](); } else { head = ['Edit profile', 'Update anything, any time.']; body = ['name', 'face', 'body', 'goal'].map(function (k) { return '<div class="pf-sec">' + { name: 'Name', face: 'Face', body: 'Body stats', goal: 'Plan' }[k] + '</div>' + SEC[k](); }).join(''); }
      var last = !wizard || step === STEPS.length - 1;
      var dots = wizard ? '<div class="pf-dots">' + STEPS.map(function (s, i) { return '<i class="' + (i <= step ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '';
      var skip = (mode === 'existing' || mode === 'edit') ? '<button class="x" id="pf-later">' + (mode === 'edit' ? 'Close' : 'Later') + '</button>' : '';
      var eye = mode === 'new' ? 'Welcome to Plate &amp; Progress' : mode === 'existing' ? 'Quick setup · one time' : 'Profile';
      root.innerHTML = '<div class="pf-back" id="pf-back"></div><div class="pf-panel ' + (mode === 'new' ? 'full' : '') + '" role="dialog" aria-label="Profile">' +
        '<div class="pf-head"><div class="pf-eye"><span>' + eye + '</span>' + skip + '</div><h2 class="pf-h">' + head[0] + '</h2><p class="pf-sub">' + head[1] + '</p>' + dots + '</div>' +
        '<div class="pf-body" id="pf-bodyscroll">' + body + '</div>' +
        '<div class="pf-foot">' + (wizard && step > 0 ? '<button class="btn" id="pf-back-btn">Back</button>' : '') + '<button class="btn btn-accent" id="pf-next-btn">' + (last ? (mode === 'edit' ? 'Save' : 'Create my access card') : 'Next') + '</button></div></div>';
      bind();
    }

    function collect() {   // pull values out of the DOM into f; returns true if valid
      errs = {}; var ok = true, el;
      if ((el = $('pf-name'))) { f.name = el.value.trim(); if (!f.name) { errs.name = 'We need something to print on the card.'; ok = false; } }
      if ($('pf-cm') || $('pf-ft')) {
        var cm = null;
        if ($('pf-cm')) { var v = numOrNull($('pf-cm').value); cm = v; }
        else { var ft = numOrNull($('pf-ft').value), inn = numOrNull($('pf-in').value); if (ft === null && inn === null) cm = null; else if ((ft !== null && isNaN(ft)) || (inn !== null && isNaN(inn))) cm = NaN; else cm = ((ft || 0) * 12 + (inn || 0)) * 2.54; }
        if (cm !== null && (isNaN(cm) || cm < 100 || cm > 250)) { errs.h = 'Height looks off. Try between 100 and 250 cm.'; ok = false; } else f.heightCm = cm === null ? null : Math.round(cm * 10) / 10;
      }
      if ($('pf-w')) { var w = numOrNull($('pf-w').value); if (w !== null && !isNaN(w) && f.units.weight === 'lb') w = w / 2.20462; if (w !== null && (isNaN(w) || w < 25 || w > 350)) { errs.w = 'Weight looks off. Try between 25 and 350 kg.'; ok = false; } else f.weightKg = w === null ? null : Math.round(w * 10) / 10; }
      if ($('pf-bf')) { var b = numOrNull($('pf-bf').value); if (b !== null && (isNaN(b) || b < 3 || b > 60)) { errs.bf = 'Body fat is usually between 3 and 60 %.'; ok = false; } else f.bodyFat = b; }
      if ($('pf-age')) { var a = numOrNull($('pf-age').value); if (a !== null && (isNaN(a) || a < 10 || a > 100)) { errs.age = 'Age should be between 10 and 100.'; ok = false; } else f.age = a === null ? null : Math.round(a); }
      return ok;
    }
    function toggles() {
      var map = [['pf-sex', 'sex'], ['pf-goal', 'goal'], ['pf-exp', 'experience']];
      map.forEach(function (m) { var el = $(m[0]); if (!el) return; el.onclick = function (e) { var b = e.target.closest('.pf-chip'); if (!b) return; f[m[1]] = f[m[1]] === b.dataset.k ? null : b.dataset.k; el.querySelectorAll('.pf-chip').forEach(function (c) { c.classList.toggle('on', f[m[1]] === c.dataset.k); }); }; });
      var pw = $('pf-pw'); if (pw) pw.onclick = function (e) { var b = e.target.closest('.pf-chip'); if (!b) return; var n = Number(b.dataset.k); f.perWeek = f.perWeek === n ? null : n; pw.querySelectorAll('.pf-chip').forEach(function (c) { c.classList.toggle('on', f.perWeek === Number(c.dataset.k)); }); };
      var uh = $('pf-uh'); if (uh) uh.onclick = function (e) { var b = e.target.closest('button'); if (!b || b.dataset.u === f.units.height) return; collect(); f.units.height = b.dataset.u; repaintKeep(); };
      var uw = $('pf-uw'); if (uw) uw.onclick = function (e) { var b = e.target.closest('button'); if (!b || b.dataset.u === f.units.weight) return; collect(); f.units.weight = b.dataset.u; repaintKeep(); };
    }
    function repaintKeep() { var sc = $('pf-bodyscroll'), y = sc ? sc.scrollTop : 0; paint(); var s2 = $('pf-bodyscroll'); if (s2) s2.scrollTop = y; }

    /* ----- face picker behaviour ----- */
    function setAvatarFromIdx() {
      if (idx <= Faces.count) f.avatar = { type: 'face', id: idx };
      else if (f.customData) f.avatar = { type: 'custom', data: f.customData };
    }
    function go(n) {
      var total = Faces.count + (customSlot() ? 1 : 0), was = customSlot();
      idx = ((n - 1 + total) % total) + 1;
      if (idx <= Faces.count) seen[idx] = 1;
      var nowUnlocked = !was && customSlot();
      setAvatarFromIdx();
      if (nowUnlocked) { f.customUnlocked = true; say('A secret slot just opened at the end…', 2600); }
      var sc = $('pf-bodyscroll'), y = sc ? sc.scrollTop : 0, sx = $('pf-strip') ? $('pf-strip').scrollLeft : 0;
      paint(); var s2 = $('pf-bodyscroll'); if (s2) s2.scrollTop = y;
      var bg = $('pf-big'); if (bg && !reduced()) { bg.classList.add('pop'); if (nowUnlocked) { var cam = document.querySelector('.pf-th.cam'); if (cam) cam.classList.add('pf-unlock'); } }
      var on = document.querySelector('.pf-th.on'); if (on && on.scrollIntoView) { try { on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'auto' }); } catch (e) { } }
    }
    function pickPhoto() {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = function () {
        var file = inp.files && inp.files[0]; if (!file) return;
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var s = Math.min(img.width, img.height), cv = document.createElement('canvas'); cv.width = cv.height = 256;
          cv.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256);
          f.customData = cv.toDataURL('image/jpeg', .85); f.customUnlocked = true; f.avatar = { type: 'custom', data: f.customData }; idx = Faces.count + 1; URL.revokeObjectURL(url); repaintKeep();
        };
        img.onerror = function () { URL.revokeObjectURL(url); say('That image couldn’t be read'); };
        img.src = url;
      };
      inp.click();
    }
    function faceBind() {
      if (!$('pf-stage')) return;
      $('pf-prev').onclick = function () { go(idx - 1); }; $('pf-next').onclick = function () { go(idx + 1); };
      var st = $('pf-strip'); if (st) st.onclick = function (e) { var b = e.target.closest('.pf-th'); if (b) go(Number(b.dataset.i)); };
      var ph = $('pf-photo'); if (ph) ph.onclick = pickPhoto;
      var x0 = null, y0 = null, stage = $('pf-stage');
      stage.onpointerdown = function (e) { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; };
      stage.onpointerup = function (e) { if (x0 == null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) go(idx + (dx < 0 ? 1 : -1)); };
      stage.onpointercancel = function () { x0 = null; };
      var on = document.querySelector('.pf-th.on'); if (on && on.scrollIntoView) { try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) { } }
    }
    function onKey(e) { if (!$('pf-stage')) return; if (e.key === 'ArrowLeft') go(idx - 1); else if (e.key === 'ArrowRight') go(idx + 1); }

    function finish() {
      if (!collect()) { paint(); return; }
      if (!f.name) { step = 0; errs.name = 'We need something to print on the card.'; paint(); return; }
      setAvatarFromIdx();
      var p = f; p.v = 1; p.updatedAt = new Date().toISOString();
      if (p.avatar && p.avatar.type === 'custom') p.customData = p.avatar.data;
      // body log: record a snapshot the first time, and whenever weight / body fat changed
      p.bodyLog = p.bodyLog || [];
      var lastE = p.bodyLog[p.bodyLog.length - 1];
      if ((p.weightKg || p.bodyFat != null) && (!lastE || lastE.weightKg !== p.weightKg || lastE.bodyFat !== p.bodyFat)) p.bodyLog.push({ date: today(), weightKg: p.weightKg, bodyFat: p.bodyFat });
      if (p.perWeek && window.DB_META) { DB_META.weeklyGoal = p.perWeek; try { if (typeof saveMeta === 'function') saveMeta(); } catch (e) { } }
      save(p).then(function () { document.removeEventListener('keydown', onKey); closeLayer(); if (opt.onDone) opt.onDone(p); });
    }
    function bind() {
      toggles(); faceBind();
      var nx = $('pf-next-btn'), bk = $('pf-back-btn'), later = $('pf-later');
      if (nx) nx.onclick = function () {
        if (!wizard) { finish(); return; }
        var okStep = collect(); if (!okStep) { paint(); return; }
        if (STEPS[step] === 'name' && !f.name) { errs.name = 'We need something to print on the card.'; paint(); return; }
        if (step === STEPS.length - 1) finish(); else { step++; paint(); var inp = $('pf-name'); if (inp) inp.focus(); }
      };
      if (bk) bk.onclick = function () { collect(); step = Math.max(0, step - 1); paint(); };
      if (later) later.onclick = function () { document.removeEventListener('keydown', onKey); closeLayer(); if (opt.onCancel) opt.onCancel(); };
      var nm = $('pf-name'); if (nm) { nm.oninput = function () { }; nm.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); nx && nx.click(); } }; }
      var back = $('pf-back'); if (back && mode === 'edit') back.onclick = function () { document.removeEventListener('keydown', onKey); closeLayer(); if (opt.onCancel) opt.onCancel(); };
    }
    document.addEventListener('keydown', onKey);
    paint();
    setTimeout(function () { var n = $('pf-name'); if (n && !n.value && mode !== 'edit') n.focus(); }, 380);
  }

  /* =====================================================================
     PROFILE SHEET  (header avatar)
     ===================================================================== */
  function spark(log) {
    var pts = log.filter(function (e) { return e.weightKg; }); if (pts.length < 2) return '';
    var w = 300, h = 70, pad = 8, vs = pts.map(function (e) { return e.weightKg; }), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs), rg = Math.max(0.5, mx - mn);
    var xy = pts.map(function (e, i) { return [pad + i * (w - 2 * pad) / (pts.length - 1), h - pad - (e.weightKg - mn) / rg * (h - 2 * pad)]; });
    return '<svg class="pf-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-label="Body weight trend"><polyline fill="none" stroke="#E8B32C" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="' + xy.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>' + xy.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#E8B32C"/>'; }).join('') + '</svg>';
  }
  function openSheet() {
    if (!P) { openEditor({ mode: 'existing' }); return; }
    var root = layer();
    function close() { closeLayer(); }
    function paint() {
      var p = P, uh = p.units && p.units.height, uw = p.units && p.units.weight, b = bmi(p), l = lean(p);
      var tiles = [['Height', fmtH(p.heightCm, uh)], ['Weight', fmtW(p.weightKg, uw)], ['Body fat', p.bodyFat != null ? p.bodyFat + ' %' : null], ['BMI', b ? r1(b) : null], ['Lean mass', l ? fmtW(l, uw) : null], ['Age', p.age ? p.age + ' yrs' : null]].filter(function (t) { return t[1]; });
      var tags = [p.goal ? GOALS[p.goal] : '', p.experience ? EXPS[p.experience] : '', p.perWeek ? p.perWeek + ' days/wk' : ''].filter(Boolean);
      var log = (p.bodyLog || []).slice().reverse().slice(0, 6);
      root.innerHTML = '<div class="pf-back" id="pf-back"></div><div class="pf-panel" role="dialog" aria-label="Your profile"><div class="pf-head"><div class="pf-eye"><span>Your profile</span><button class="x" id="pf-x">Close</button></div></div>' +
        '<div class="pf-body"><div class="pf-me"><div class="pf-av">' + avatarHTML(0, p) + '</div><div><h2>' + escH(p.name) + '</h2><small>' + escH(p.id || '') + (tags.length ? ' · ' + escH(tags.join(' · ')) : '') + '</small></div></div>' +
        (tiles.length ? '<div class="pf-tiles">' + tiles.map(function (t) { return '<div class="pf-tile"><small>' + t[0] + '</small><b>' + t[1] + '</b></div>'; }).join('') + '</div>' : '<p class="pf-hint">No body stats yet. Add them below to start a progress log.</p>') +
        '<div class="pf-sec">Stats body</div><span class="pf-lab" style="margin-top:4px">View</span><div class="pf-chips" id="pf-bv">' +
        [['map', 'Front &amp; back'], ['3d', '3D model']].map(function (o) { return '<button class="pf-chip' + (getPref('bodyView') === o[0] ? ' on' : '') + '" data-bv="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
        '</div><span class="pf-lab">3D model</span><div class="pf-chips" id="pf-bm">' +
        [['pro', 'New (detailed)'], ['classic', 'Classic']].map(function (o) { return '<button class="pf-chip' + (getPref('bodyModel') === o[0] ? ' on' : '') + '" data-bm="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
        '</div><p class="pf-hint">Full-screen always opens the rotating 3D model.</p>' +
        '<div class="pf-sec">Body log</div>' + spark(p.bodyLog || []) +
        '<div class="pf-row" style="margin-top:6px"><input class="pf-in" id="pf-lw" inputmode="decimal" placeholder="Weight (' + (uw || 'kg') + ')"><input class="pf-in" id="pf-lb" inputmode="decimal" placeholder="Body fat %"><button class="btn btn-accent" id="pf-lsave" style="flex:none">Log</button></div><div class="pf-err" id="pf-le"></div>' +
        (log.length ? log.map(function (e, i) { var realI = (p.bodyLog.length - 1 - i); return '<div class="pf-log"><span class="d">' + escH(e.date) + '</span><span class="v">' + [e.weightKg ? fmtW(e.weightKg, uw) : '', e.bodyFat != null ? e.bodyFat + ' %' : ''].filter(Boolean).join(' · ') + '</span><button data-del="' + realI + '" aria-label="Delete entry">✕</button></div>'; }).join('') : '') +
        '</div><div class="pf-foot"><button class="btn btn-block" id="pf-edit">Edit profile</button></div></div>';
      $('pf-x').onclick = close; $('pf-back').onclick = close;
      root.querySelectorAll('[data-bv]').forEach(function (b) { b.onclick = function () { setPref('bodyView', b.dataset.bv).then(paint); paint(); }; });
      root.querySelectorAll('[data-bm]').forEach(function (b) { b.onclick = function () { setPref('bodyModel', b.dataset.bm).then(paint); paint(); }; });
      $('pf-edit').onclick = function () { closeLayer(); var o = { mode: 'edit', onDone: function () { openSheet(); }, onCancel: function () { openSheet(); } }; if (window.Gate && Gate.edit) Gate.edit(o); else openEditor(o); };
      $('pf-lsave').onclick = function () {
        var w = numOrNull($('pf-lw').value), bf = numOrNull($('pf-lb').value), e = $('pf-le'); e.textContent = '';
        if (w !== null && !isNaN(w) && uw === 'lb') w = w / 2.20462;
        if ((w === null && bf === null) || (w !== null && (isNaN(w) || w < 25 || w > 350)) || (bf !== null && (isNaN(bf) || bf < 3 || bf > 60))) { e.textContent = 'Enter a weight and/or body fat that makes sense.'; return; }
        var np = JSON.parse(JSON.stringify(P)); np.bodyLog = np.bodyLog || [];
        var entry = { date: today(), weightKg: w === null ? null : Math.round(w * 10) / 10, bodyFat: bf };
        var same = np.bodyLog.length && np.bodyLog[np.bodyLog.length - 1].date === entry.date; if (same) { var o = np.bodyLog[np.bodyLog.length - 1]; if (entry.weightKg == null) entry.weightKg = o.weightKg; if (entry.bodyFat == null) entry.bodyFat = o.bodyFat; np.bodyLog[np.bodyLog.length - 1] = entry; } else np.bodyLog.push(entry);
        if (entry.weightKg) np.weightKg = entry.weightKg; if (entry.bodyFat != null) np.bodyFat = entry.bodyFat;
        save(np).then(function () { say('Logged', 1400); paint(); });
      };
      root.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { var np = JSON.parse(JSON.stringify(P)); np.bodyLog.splice(Number(b.dataset.del), 1); var last = np.bodyLog[np.bodyLog.length - 1]; if (last) { if (last.weightKg) np.weightKg = last.weightKg; np.bodyFat = last.bodyFat != null ? last.bodyFat : np.bodyFat; } save(np).then(paint); }; });
    }
    paint();
  }

  window.Profile = { load: load, get: get, save: save, getPref: getPref, setPref: setPref, onChange: onChange, nameOf: nameOf, avatarHTML: avatarHTML, mountHeader: mountHeader, openEditor: openEditor, openSheet: openSheet, bmi: bmi, lean: lean, fmtH: fmtH, fmtW: fmtW, GOALS: GOALS, css: css, _layer: layer };
})();

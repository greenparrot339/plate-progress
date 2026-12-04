/* ============================================================
   Plate & Progress — ACCESS GATE
   ------------------------------------------------------------
   Shown ONCE per cold open of the app (page load). It is never re-triggered by
   navigating inside the app or returning from the background — there are no
   visibility/pageshow listeners here on purpose.

   Flows
     • new user (no profile, no data)  → setup wizard → card is issued → swipe → ACCESS GRANTED
     • existing user, no profile yet   → one-time "fill in your profile" popup (can say Later;
                                          once saved it is never asked again) → card → swipe
     • returning user                  → card → swipe → ACCESS GRANTED
   The card can be dragged anywhere on screen; slide it through the reader at a steady speed.
   ============================================================ */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MIN_MS = 280, MAX_MS = 1500, started = false;
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ---------- tiny sound kit (WebAudio, no files) ---------- */
  var ac = null, muted = false;
  try { muted = localStorage.getItem('pp-gate-mute') === '1'; } catch (e) { }
  function actx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) { } } return ac; }
  function tone(f, d, type, g, at) {
    if (muted) return; var a = actx(); if (!a) return; var t = a.currentTime + (at || 0), o = a.createOscillator(), v = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g || 0.08, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(v); v.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  var buf = {}, loading = false;
  function loadSounds() {
    if (loading || !window.GATE_SOUNDS) return; var a = actx(); if (!a) return; loading = true;
    Object.keys(GATE_SOUNDS).forEach(function (k) {
      try { fetch(GATE_SOUNDS[k]).then(function (r) { return r.arrayBuffer(); }).then(function (ab) { return new Promise(function (res, rej) { var p = a.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); }).then(function (b) { buf[k] = b; }).catch(function () { }); } catch (e) { }
    });
  }
  function play(k, g) {
    if (muted) return true; var a = actx(); if (!a || !buf[k]) return false;
    var s = a.createBufferSource(), v = a.createGain(); s.buffer = buf[k]; v.gain.value = g; s.connect(v); v.connect(a.destination); s.start(); return true;
  }
  var SFX = {
    tick: function () { tone(880, 0.05, 'square', 0.02); },
    swipe: function () { if (!play('swipe', 0.9)) tone(880, 0.05, 'square', 0.03); },
    ok: function () { if (!play('accept', 0.8)) { tone(660, 0.12, 'sine', 0.09); tone(990, 0.28, 'sine', 0.09, 0.1); } },
    bad: function () { if (!play('deny', 0.8)) { tone(180, 0.22, 'sawtooth', 0.07); tone(140, 0.25, 'sawtooth', 0.07, 0.12); } }
  };
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { } }

  /* ---------- css ---------- */
  function css() {
    if ($('gt-css')) return; var st = document.createElement('style'); st.id = 'gt-css';
    st.textContent = [
      '#gate{position:fixed;inset:0;z-index:9000;overflow:hidden;background:radial-gradient(120% 80% at 50% 0%,#1d2229 0%,#121417 60%);color:var(--text);font-family:var(--font-body,Inter,sans-serif);touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity .45s ease,transform .45s ease;}',
      '#gate.out{opacity:0;transform:scale(1.04);pointer-events:none;}',
      '#gate::before{content:"";position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:34px 34px;mask-image:radial-gradient(70% 60% at 50% 40%,#000 30%,transparent 100%);-webkit-mask-image:radial-gradient(70% 60% at 50% 40%,#000 30%,transparent 100%);}',
      '.g-boot{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-display,Oswald,sans-serif);letter-spacing:.3em;text-transform:uppercase;color:var(--text-faint);font-size:13px;animation:gPulse 1.4s ease infinite;}',
      '@keyframes gPulse{50%{opacity:.35}}',
      '.g-top{position:absolute;left:0;right:0;top:0;padding:calc(14px + env(safe-area-inset-top)) 18px 0;display:flex;justify-content:space-between;align-items:center;font-family:var(--font-mono,monospace);font-size:11px;letter-spacing:.14em;color:var(--text-faint);text-transform:uppercase;z-index:2;}',
      '.g-top b{color:var(--accent);font-weight:700;}',
      '.g-mute{background:none;border:1px solid var(--border);color:var(--text-dim);border-radius:99px;padding:5px 11px;font:inherit;font-size:10.5px;letter-spacing:.1em;}',
      /* reader (wall terminal; the card hangs BELOW it and its top edge slides into the slot) */
      '.g-reader{position:absolute;left:0;right:0;margin:0 auto;width:min(92vw,400px);border-radius:22px 22px 12px 12px;background:linear-gradient(180deg,#323841 0%,#22262c 38%,#1a1d22 100%);border:1px solid #444b55;box-shadow:0 26px 54px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.1),inset 0 -2px 0 rgba(0,0,0,.5);padding:12px 14px 0;transition:box-shadow .4s;}',
      '.g-reader.ok{box-shadow:0 0 0 2px rgba(111,207,151,.55),0 0 46px rgba(111,207,151,.35),0 26px 54px rgba(0,0,0,.6);}',
      '.g-reader::before,.g-reader::after{content:"";position:absolute;top:11px;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#555d69,#14171b);box-shadow:0 1px 1px rgba(255,255,255,.1);}.g-reader::before{left:12px}.g-reader::after{right:12px}',
      '.gr-head{display:flex;align-items:center;justify-content:space-between;padding:0 18px 9px;font-family:var(--font-display,Oswald,sans-serif);font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#7d8590;}',
      '.gr-brand i{display:inline-block;width:4px;height:12px;background:var(--accent);border-radius:1px;margin-right:2px;box-shadow:6px 3px 0 -0px var(--accent);margin-right:11px;vertical-align:-2px;}',
      '.gr-leds{display:flex;gap:6px;align-items:center;}',
      '.gr-led{width:10px;height:10px;border-radius:50%;background:#3a2a07;box-shadow:inset 0 0 3px #000;flex:none;transition:all .2s;}',
      '.gr-led.amber{background:var(--accent);box-shadow:0 0 10px var(--accent);animation:gPulse 1.1s ease infinite;}.gr-led.red{background:#ef5a4a;box-shadow:0 0 12px #ef5a4a;}.gr-led.green{background:#6fcf97;box-shadow:0 0 14px #6fcf97;}',
      '.gr-led2{width:7px;height:7px;border-radius:50%;background:#2a2f36;box-shadow:inset 0 0 2px #000;}',
      '.gr-screen{min-height:76px;border-radius:12px;background:#080a0d;border:1px solid #000;box-shadow:inset 0 0 26px rgba(0,0,0,.95),0 1px 0 rgba(255,255,255,.07);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-family:var(--font-mono,monospace);color:var(--accent);text-transform:uppercase;text-align:center;padding:8px 12px;position:relative;overflow:hidden;text-shadow:0 0 12px currentColor;z-index:8;}',
      '.gr-screen::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 1px,transparent 1px 3px);pointer-events:none;}',
      '.gr-msg{font-size:17px;letter-spacing:.16em;line-height:1.2;font-weight:700;}.gr-sub{font-size:10px;letter-spacing:.1em;color:#8b7a46;text-shadow:none;text-transform:none;line-height:1.35;}',
      '.gr-screen.bad{color:#ef9a6a;animation:gShake .35s;}.gr-screen.good{color:#6fcf97;}.gr-screen.good .gr-sub{color:#4d8a69;}.gr-screen.good .gr-msg{font-size:20px;}',
      '@keyframes gShake{20%{transform:translateX(-6px)}50%{transform:translateX(6px)}80%{transform:translateX(-3px)}}',
      '.gr-mid{display:flex;align-items:center;gap:14px;padding:12px 6px 10px;}',
      '.gr-grille{display:grid;grid-template-columns:repeat(6,4px);gap:4px;flex:none;}.gr-grille i{width:4px;height:4px;border-radius:50%;background:#12151a;box-shadow:0 1px 0 rgba(255,255,255,.08);}',
      '.gr-meter{flex:1;display:flex;gap:4px;height:12px;}.gr-meter i{flex:1;border-radius:3px;background:#14171c;box-shadow:inset 0 1px 2px #000;transition:background .08s,box-shadow .08s;}.gr-meter i.on{background:var(--accent);box-shadow:0 0 8px var(--accent);}.gr-meter.ok i{background:#6fcf97;box-shadow:0 0 8px #6fcf97;}',
      '.gr-arrows{position:absolute;left:0;right:0;top:-17px;display:flex;justify-content:center;gap:2px;color:#6a727c;font-size:13px;letter-spacing:7px;text-align:center;pointer-events:none;}.gr-hint .gr-arrows{animation:gRun 1.6s linear infinite;}@keyframes gRun{0%{opacity:.25}50%{opacity:1;color:var(--accent)}100%{opacity:.25}}',
      '.gr-slotwrap{position:relative;padding:0 6px;}',
      '.gr-slot{position:relative;height:24px;border-radius:12px 12px 0 0;background:linear-gradient(180deg,#000,#0b0d10);box-shadow:inset 0 4px 8px #000;}',
      '.gr-slot::before{content:"";position:absolute;left:12px;right:12px;bottom:5px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--accent),transparent);opacity:.7;box-shadow:0 0 8px var(--accent);}',
      '.gr-lip{position:absolute;left:-1px;right:-1px;bottom:-1px;height:13px;z-index:8;border-radius:0 0 12px 12px;background:linear-gradient(180deg,#3b424c,#1d2026);border:1px solid #444b55;border-top:0;box-shadow:0 5px 8px rgba(0,0,0,.5);pointer-events:none;}',
      /* card */
      '.g-card{position:absolute;left:0;top:0;z-index:5;border-radius:16px;padding:12px 14px;cursor:grab;touch-action:none;outline:none;will-change:transform;',
      'background:linear-gradient(135deg,#2c323b 0%,#1f2328 55%,#2a2f37 100%);border:1.5px solid var(--accent);box-shadow:0 18px 38px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.5),0 0 26px rgba(232,179,44,.13);overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;}',
      '.g-card.drag{cursor:grabbing;box-shadow:0 30px 60px rgba(0,0,0,.6),0 0 34px rgba(232,179,44,.25);}',
      '.g-card.slot{box-shadow:0 10px 22px rgba(0,0,0,.5),0 0 30px rgba(232,179,44,.3);}',
      '.g-card:focus-visible{box-shadow:0 0 0 3px var(--accent);}',
      '.g-card.bob{animation:gBob 2.4s ease-in-out infinite;}@keyframes gBob{50%{margin-top:-7px}}',
      '.g-card.pop{animation:gCardIn .55s cubic-bezier(.2,1.3,.3,1) both;}@keyframes gCardIn{from{opacity:0;transform:scale(.7) translateY(30px)}}',
      '.g-card::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.08) 48%,transparent 60%);transform:translateX(-120%);animation:gShine 4s ease-in-out infinite;pointer-events:none;}@keyframes gShine{55%,100%{transform:translateX(120%)}}',
      '.gc-top{display:flex;justify-content:space-between;align-items:center;font-family:var(--font-display,Oswald,sans-serif);text-transform:uppercase;letter-spacing:.16em;font-size:10.5px;color:var(--text-dim);}',
      '.gc-top b{color:var(--accent);}',
      '.gc-plate{display:inline-flex;gap:2px;align-items:center;margin-right:6px;vertical-align:-2px}.gc-plate i{display:block;width:3px;border-radius:1px;background:var(--accent)}',
      '.gc-main{display:flex;gap:12px;align-items:center;min-height:0;}',
      '.gc-photo{width:30%;aspect-ratio:1;max-width:96px;border-radius:14px;overflow:hidden;border:2px solid var(--accent);flex:none;background:#22262c;}',
      '.gc-photo .face{width:100%;height:100%;border-radius:0;}',
      '.gc-info{min-width:0;flex:1;}',
      '.gc-name{font-family:var(--font-display,Oswald,sans-serif);font-size:23px;line-height:1.05;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.gc-id{font-family:var(--font-mono,monospace);font-size:10.5px;color:var(--text-faint);letter-spacing:.12em;margin:3px 0 7px;}',
      '.gc-stats{display:flex;flex-wrap:wrap;gap:5px;}.gc-stats span{font-family:var(--font-mono,monospace);font-size:10.5px;padding:3px 7px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--text);}.gc-stats span.g{color:var(--accent);background:rgba(232,179,44,.12);}',
      '.gc-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;}',
      '.gc-bar svg{height:24px;flex:1;min-width:0;}.gc-bar small{font-family:var(--font-mono,monospace);font-size:9px;letter-spacing:.2em;color:var(--text-faint);flex:none;}',
      /* ---- card editor (the card IS the form) ---- */
      '.ge-host{position:fixed;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;background:radial-gradient(120% 80% at 50% 0%,#1d2229 0%,#121417 60%);touch-action:pan-y;color:var(--text);}',
      '#gate .ge-host{position:absolute;}#gate{touch-action:auto;}',
      '.ge-wrap{min-height:100%;display:flex;flex-direction:column;align-items:center;padding:calc(16px + env(safe-area-inset-top)) 14px calc(96px + env(safe-area-inset-bottom));}',
      '.ge-title{width:min(94vw,380px);margin:4px 0 14px;}.ge-title small{font-family:var(--font-mono,monospace);font-size:10.5px;letter-spacing:.16em;color:var(--text-faint);text-transform:uppercase;}.ge-title h2{font-size:25px;margin:4px 0 2px;}.ge-title p{margin:0;font-size:12.5px;color:var(--text-dim);line-height:1.5;}',
      '.g-card.edit{position:relative;cursor:default;width:min(94vw,380px);height:auto;gap:12px;padding:14px 16px 16px;animation:gCardIn .5s cubic-bezier(.2,1.2,.3,1) both;touch-action:pan-y;}',
      '.ge-photo{position:relative;display:flex;align-items:center;justify-content:center;touch-action:pan-y;}',
      '.ge-face{width:150px;height:150px;border-radius:24px;overflow:hidden;border:3px solid var(--accent);background:#22262c;position:relative;box-shadow:0 0 0 6px rgba(232,179,44,.09),0 10px 24px rgba(0,0,0,.4);}',
      '.ge-face.pop{animation:gPopF .32s cubic-bezier(.2,1.4,.3,1);}@keyframes gPopF{from{transform:scale(.9) rotate(-3deg);opacity:.6}}',
      '.ge-face .face{width:100%;height:100%;border-radius:0;}',
      '.ge-arr{position:absolute;top:50%;margin-top:-22px;width:44px;height:44px;border-radius:50%;background:rgba(18,20,23,.85);border:1px solid var(--border);color:var(--text);display:flex;align-items:center;justify-content:center;padding:0;}.ge-arr:active{transform:scale(.92);}.ge-arr svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2.4;}',
      '.ge-arr.l{left:0}.ge-arr.r{right:0}',
      '.ge-own{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;font-size:11px;color:var(--text-dim);padding:8px;background:transparent;border:0;width:100%;}',
      '.ge-own svg{width:38px;height:38px;stroke:var(--accent);fill:none;stroke-width:1.8;}.ge-own b{color:var(--accent);font-size:12px;}',
      '.ge-cap{text-align:center;font-family:var(--font-mono,monospace);font-size:11px;letter-spacing:.08em;color:var(--text-dim);margin-top:-4px;}.ge-cap b{color:var(--text);font-family:var(--font-display,Oswald,sans-serif);letter-spacing:.06em;text-transform:uppercase;font-size:13px;}',
      '.ge-cap button{background:none;border:0;color:var(--accent);padding:2px 8px;font:inherit;text-decoration:underline;}',
      '.ge-l{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--text-faint);margin:0 0 5px;}.ge-l em{font-style:normal;text-transform:none;letter-spacing:0;margin-left:5px;opacity:.8;}',
      '.ge-in{width:100%;box-sizing:border-box;background:rgba(0,0,0,.28);border:1px solid #3a4049;border-radius:10px;padding:10px;color:var(--text);font-family:var(--font-mono,monospace);font-size:16px;outline:none;min-width:0;}',
      '.ge-in{-webkit-user-select:text;user-select:text;}.ge-in:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(232,179,44,.15);}',
      '.ge-in.big{font-family:var(--font-display,Oswald,sans-serif);font-size:25px;letter-spacing:.05em;text-transform:uppercase;padding:10px 12px;}',
      '.ge-in.bad{border-color:#ef7a6a;animation:gShake .35s;}',
      '.ge-id{font-family:var(--font-mono,monospace);font-size:10.5px;letter-spacing:.14em;color:var(--text-faint);margin-top:6px;}',
      '.ge-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;}.ge-f{display:flex;gap:4px;align-items:stretch;}.ge-f .ge-in{padding:10px 8px;font-size:15px;}',
      '.ge-u{background:#2a2f37;border:1px solid #3a4049;border-radius:8px;color:var(--accent);font-family:var(--font-mono,monospace);font-size:11px;font-weight:700;padding:0 7px;flex:none;}.ge-pct{display:flex;align-items:center;color:var(--text-faint);font-size:12px;padding:0 3px;}',
      '.ge-more{background:none;border:1px dashed #3a4049;border-radius:10px;color:var(--text-dim);font-size:12.5px;padding:9px;width:100%;}.ge-more.open{border-style:solid;color:var(--accent);}',
      '.ge-extra{display:flex;flex-direction:column;gap:12px;}.ge-extra[hidden]{display:none;}',
      '.ge-chips{display:flex;flex-wrap:wrap;gap:6px;}.ge-chip{background:rgba(0,0,0,.25);border:1px solid #3a4049;color:var(--text-dim);border-radius:99px;padding:7px 12px;font-size:12.5px;}.ge-chip.on{background:rgba(232,179,44,.16);border-color:var(--accent);color:var(--accent);font-weight:700;}',
      '.ge-err{color:#ef7a6a;font-size:12px;min-height:0;line-height:1.4;}.ge-err:empty{display:none;}',
      '.ge-bar{position:fixed;left:0;right:0;bottom:0;padding:12px 16px calc(14px + env(safe-area-inset-bottom));display:flex;gap:10px;background:linear-gradient(transparent,#121417 38%);z-index:3;}',
      '.ge-bar button{flex:1;border-radius:12px;padding:14px;font-size:15px;font-weight:800;border:1px solid var(--border);background:var(--surface2);color:var(--text);}.ge-bar .ge-go{background:var(--accent);border-color:var(--accent);color:#1a1405;flex:2;}',
      '.face{display:block;overflow:hidden;flex:none;}.face svg,.face img{display:block;width:100%;height:100%;object-fit:cover;}',
      /* ---- ID card look (landscape, everything sized in em) ---- */
      '.idc{position:relative;box-sizing:border-box;aspect-ratio:22/13.9;border-radius:1.1em;overflow:hidden;background:linear-gradient(135deg,#2b3139 0%,#1e2227 60%,#262b32 100%);border:.14em solid var(--accent);box-shadow:0 .9em 2.2em rgba(0,0,0,.55),0 0 1.8em rgba(232,179,44,.12);font-family:var(--font-display,Oswald,sans-serif);color:var(--text);text-transform:uppercase;}',
      '.idc::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(60deg,rgba(255,255,255,.028) 0 .9em,transparent .9em 1.8em);pointer-events:none;}',
      '.g-card.idc{display:block;padding:0;overflow:hidden;aspect-ratio:auto;}',
      '.idc-bars{position:absolute;left:.55em;top:3em;height:8.2em;width:.55em;border-left:.22em solid var(--accent);border-right:.22em solid var(--accent);opacity:.8;box-sizing:border-box;}',
      '.idc-title{position:absolute;left:1.05em;top:.55em;font-size:1.5em;line-height:1.1;letter-spacing:.05em;font-weight:500;white-space:nowrap;}',
      '.idc-title i{display:inline-block;width:.32em;height:.62em;border:.13em solid var(--accent);border-right:0;border-radius:.4em 0 0 .4em;margin-right:.3em;vertical-align:-.02em;}',
      '.idc-tag{position:absolute;right:1.4em;top:1.2em;border:.12em solid var(--accent);color:var(--accent);border-radius:.6em;padding:.12em .8em;font-family:var(--font-mono,monospace);font-size:.72em;letter-spacing:.06em;}',
      '.idc-photo{position:absolute;left:1.55em;top:3em;width:8.2em;height:8.2em;border:.22em solid #0b0d10;outline:.12em solid var(--accent);border-radius:.55em;overflow:hidden;background:#22262c;box-shadow:0 .3em .8em rgba(0,0,0,.45);touch-action:pan-y;}',
      '.idc-photo .face{width:100%;height:100%;border-radius:0;}',
      '.idc-who{position:absolute;left:1.82em;width:9.65em;top:14.05em;text-align:center;font-size:.85em;letter-spacing:.06em;color:var(--accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.idc-lines{position:absolute;left:10.6em;right:1em;top:2.9em;display:flex;flex-direction:column;}',
      '.idc-row{display:flex;align-items:center;height:2.35em;font-size:1em;letter-spacing:.04em;white-space:nowrap;border-bottom:.06em dashed rgba(255,255,255,.1);}',
      '.idc-row:last-child{border-bottom:0}',
      '.idc-row>b{font-weight:400;color:var(--text-dim);flex:none;width:5.3em;font-size:.8em;letter-spacing:.06em;}',
      '.idc-row>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-family:var(--font-mono,monospace);font-size:.9em;text-transform:none;}',
      '.idc-row>span.m{color:var(--text-faint)}',
      '.idc-arc{position:absolute;right:-2.6em;bottom:-2.6em;width:9em;height:9em;opacity:.13;pointer-events:none;}',
      '.idc-sw{position:absolute;right:1em;bottom:.7em;font-family:var(--font-mono,monospace);font-size:.7em;letter-spacing:.2em;color:var(--text-faint);}',
      /* editable version */
      '.idc-edit{width:min(94vw,420px);font-size:calc(min(94vw,420px) / 22);touch-action:pan-y;animation:gCardIn .5s cubic-bezier(.2,1.2,.3,1) both;}',
      '.idc-edit .ge-in{background:transparent;border:0;border-radius:0;box-shadow:none;border-bottom:.1em dashed #6a727c;padding:.15em .2em;font-size:.95em;color:var(--text);font-family:var(--font-mono,monospace);text-transform:none;width:100%;height:1.7em;}',
      '.idc-edit .ge-in:focus{border-bottom:.1em solid var(--accent);box-shadow:none;}',
      '.idc-edit .ge-in.bad{border-bottom-color:#ef7a6a;}',
      '.idc-edit .ge-in.big{font-family:var(--font-display,Oswald,sans-serif);font-size:1.15em;letter-spacing:.06em;text-transform:uppercase;padding:.05em .2em;}',
      '.idc-edit .ge-u{background:none;border:0;color:var(--accent);padding:0 .1em 0 .4em;font-size:.85em;text-decoration:underline;text-underline-offset:.2em;}',
      '.idc-edit .ge-pct{font-size:.9em;color:var(--text-faint);padding:0 .2em;}',
      '.idc-edit .idc-row>span{display:flex;align-items:center;overflow:visible;}',
      '.ge-ctl{width:min(94vw,420px);display:flex;align-items:center;justify-content:center;gap:12px;margin:14px 0 4px;}',
      '.ge-ctl .ge-cap{flex:1;margin:0;text-align:center;line-height:1.5;}',
      '.ge-ctl .ge-arr{position:static;margin:0;width:46px;height:46px;flex:none;background:var(--surface2);}',
      '.ge-below{width:min(94vw,420px);display:flex;flex-direction:column;gap:12px;margin-top:8px;}',
      '.ge-own{background:transparent;}',
      /* bottom area */
      '.g-help{position:absolute;left:0;right:0;bottom:calc(18px + env(safe-area-inset-bottom));text-align:center;z-index:2;font-size:12px;color:var(--text-faint);line-height:1.6;padding:0 20px;}',
      '.g-help button{background:none;border:0;color:var(--text-dim);text-decoration:underline;font:inherit;padding:6px 10px;}',
      '.g-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 35%,rgba(111,207,151,.38),transparent 60%);opacity:0;pointer-events:none;z-index:6;}',
      '.g-flash.on{animation:gFlash .9s ease both;}@keyframes gFlash{0%{opacity:0}25%{opacity:1}100%{opacity:0}}',
      '.g-card.gone{animation:gGone .5s ease both;pointer-events:none;}@keyframes gGone{to{opacity:0;transform:scale(1.15);filter:blur(4px)}}',
      '@media (prefers-reduced-motion:reduce){.g-card.bob,.g-card::after,.gr-rail.hint .ch,.g-boot{animation:none!important}#gate{transition:none}}'
    ].join('');
    document.head.appendChild(st);
  }

  /* ---------- card markup ---------- */
  function barcode(seed) {
    var h = 0; for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    var x = 0, o = ''; for (var k = 0; k < 46; k++) { h = (h * 1103515245 + 12345) >>> 0; var w = 1 + (h >>> 16) % 3; if (k % 2 === 0) o += '<rect x="' + x + '" y="0" width="' + w + '" height="24" fill="#9A9FA6"/>'; x += w + 1; }
    return '<svg viewBox="0 0 ' + x + ' 24" preserveAspectRatio="none" aria-hidden="true">' + o + '</svg>';
  }
  var ARC = '<svg class="idc-arc" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#E8B32C" stroke-width="7"><path d="M100 0 A100 100 0 0 0 0 100"/><path d="M100 28 A72 72 0 0 0 28 100"/><path d="M100 54 A46 46 0 0 0 54 100"/></g></svg>';
  function cardHTML(p, swipe) {
    var u = p.units || {}, rows = [['Name', esc(p.name)]];
    rows.push(['Height', p.heightCm ? esc(Profile.fmtH(p.heightCm, u.height)) : '—']);
    rows.push(['Weight', p.weightKg ? esc(Profile.fmtW(p.weightKg, u.weight)) : '—']);
    rows.push(p.bodyFat != null ? ['Body fat', p.bodyFat + ' %'] : ['Goal', p.goal && Profile.GOALS[p.goal] ? esc(Profile.GOALS[p.goal]) : 'Lifter']);
    return '<div class="idc-bars"></div><div class="idc-title"><i></i>Access card</div><div class="idc-tag">' + esc(p.id || 'PP-0000') + '</div>' +
      '<div class="idc-photo">' + Profile.avatarHTML(0, p) + '</div><div class="idc-who">' + esc(p.name) + '</div>' +
      '<div class="idc-lines">' + rows.map(function (r) { return '<div class="idc-row"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>'; }).join('') + '</div>' + ARC + (swipe ? '<div class="idc-sw">SWIPE ▸</div>' : '');
  }

  /* ---------- the access screen ---------- */
  function showAccess(p, fresh) {
    css(); var g = $('gate'); if (!g) return;
    window.__gateOn = true;
    var W = window.innerWidth, H = window.innerHeight, i, grille = '', seg = '';
    loadSounds();
    for (i = 0; i < 18; i++) grille += '<i></i>'; for (i = 0; i < 12; i++) seg += '<i></i>';
    g.innerHTML = '<div class="g-top"><span>Access <b>control</b></span><button class="g-mute" id="g-mute" aria-label="Toggle sound">' + (muted ? 'SOUND OFF' : 'SOUND ON') + '</button></div>' +
      '<div class="g-reader gr-hint" id="g-reader"><div class="gr-head"><span class="gr-brand"><i></i>Plate &amp; Progress</span><span class="gr-leds"><i class="gr-led amber" id="g-led"></i><i class="gr-led2"></i><i class="gr-led2"></i></span></div>' +
      '<div class="gr-screen" id="g-screen"><div class="gr-msg" id="g-msg">Swipe your card</div><div class="gr-sub" id="g-sub">drag the card up into the slot, then slide it across</div></div>' +
      '<div class="gr-mid"><div class="gr-grille">' + grille + '</div><div class="gr-meter" id="g-meter">' + seg + '</div></div>' +
      '<div class="gr-slotwrap"><div class="gr-arrows">› › › › › ›</div><div class="gr-slot" id="g-slot"></div></div><div class="gr-lip"></div></div>' +
      '<div class="g-card idc' + (fresh ? ' pop' : '') + '" id="g-card" tabindex="0" role="button" aria-label="Access card for ' + esc(p.name) + '. Drag it up into the reader and slide across, or press Enter to scan.">' + cardHTML(p, true) + '</div>' +
      '<div class="g-flash" id="g-flash"></div>' +
      '<div class="g-help" id="g-help">Drag the card up to the slot, then slide it to the right. Any speed works.<br><button id="g-tap">Tap to scan instead</button></div>';

    var reader = $('g-reader'), screen = $('g-screen'), msg = $('g-msg'), sub = $('g-sub'), led = $('g-led'), slot = $('g-slot'), meter = $('g-meter'), segs = meter.children, card = $('g-card'), help = $('g-help');
    var rh = reader.offsetHeight, cw = Math.min(W * 0.88, 360), ch = Math.round(cw * 13.9 / 22);
    reader.style.top = Math.max(50, Math.min(H * 0.1, H - rh - ch - 150)) + 'px';
    card.style.width = cw + 'px'; card.style.height = ch + 'px'; card.style.fontSize = (cw / 22) + 'px';
    var rbot = reader.getBoundingClientRect().bottom, SLOT_TOP = rbot - 10;       // card top edge tucks 10px behind the lip: it can never go higher
    var x = (W - cw) / 2, y = Math.max(SLOT_TOP + 40, Math.min(H - ch - 96, rbot + 56));
    function place() { card.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }
    place();
    if (!reduced()) setTimeout(function () { if (!touched) card.classList.add('bob'); }, 900);

    var touched = false, busy = false, done = false, xMin = null, started = false, tStart = 0, drag = null, inSlot = false, fails = 0;
    function say(t, s2, cls, ledCls) { msg.textContent = t; sub.textContent = s2 || ''; screen.className = 'gr-screen' + (cls ? ' ' + cls : ''); void screen.offsetWidth; led.className = 'gr-led ' + (ledCls || 'amber'); }
    function idle() { if (!done) say('Swipe your card', inSlot ? 'now slide it to the right' : 'drag the card up into the slot, then slide it to the right', '', 'amber'); }
    function fill(n) { for (var k = 0; k < segs.length; k++) segs[k].className = k < n ? 'on' : ''; }
    function slotBox() { var r = slot.getBoundingClientRect(); return { l: r.left, r: r.right }; }

    function grant() {
      if (done) return; done = true; busy = true; card.classList.remove('bob', 'drag');
      say('Access granted', 'welcome, ' + p.name, 'good', 'green'); SFX.ok(); buzz(60); fill(12); meter.classList.add('ok'); reader.classList.add('ok'); reader.classList.remove('gr-hint');
      $('g-flash').classList.add('on'); help.style.opacity = 0;
      setTimeout(function () { card.classList.add('gone'); }, 700);
      setTimeout(function () { g.classList.add('out'); }, reduced() ? 600 : 1300);
      setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); window.__gateDone = true; }, reduced() ? 700 : 1800);
    }
    function tooFast() {
      fails++; SFX.bad(); buzz([30, 30, 30]); say('Almost', 'a touch slower, glide it to the right', 'bad', 'red'); fill(0); xMin = null; started = false;
      setTimeout(idle, 1400);
      if (fails >= 2) { help.innerHTML = 'Having trouble? No problem.<br><button id="g-tap">Tap to scan instead</button>'; bindTap(); }
    }

    function track(e) {
      var sb = slotBox(), span = sb.r - sb.l, cx = x + cw / 2, now = performance.now(), need = span * 0.45;
      if (xMin === null || cx < xMin - 1) {                    // moving LEFT only moves the starting point: a leftward swipe never counts
        xMin = cx; if (started) { started = false; say('Ready', 'slide it to the right', '', 'amber'); } fill(0); if (xMin !== null && !started && msg.textContent !== 'Ready') say('Ready', 'slide it to the right', '', 'amber'); return;
      }
      var d = cx - xMin;
      if (!started && d > 10) { started = true; tStart = now; SFX.swipe(); say('Reading…', '', '', 'amber'); }
      else if (started && d < 6) { started = false; say('Ready', 'slide it to the right', '', 'amber'); }
      if (started) fill(Math.round(Math.min(1, d / need) * 12));
      if (started && d >= need) { if (now - tStart < 70) return tooFast(); release(e); grant(); }
    }
    function release(e) { drag = null; try { if (e) card.releasePointerCapture(e.pointerId); } catch (er) { } card.classList.remove('drag'); }

    function onMove(e) {
      if (!drag) return;
      x = Math.max(-cw * 0.45, Math.min(W - cw * 0.55, e.clientX - drag.dx));
      var rawY = Math.min(H - ch, e.clientY - drag.dy);
      if (rawY <= SLOT_TOP + 64) {                              // magnet: lock the top edge into the slot, and never let it go higher
        y = SLOT_TOP; if (!inSlot) { inSlot = true; card.classList.add('slot'); reader.classList.remove('gr-hint'); SFX.tick(); idle(); }
      } else { y = rawY; if (inSlot) { inSlot = false; card.classList.remove('slot'); xMin = null; started = false; fill(0); idle(); } }
      place();
      if (inSlot) track(e);
    }
    card.onpointerdown = function (e) {
      if (busy) return; actx(); loadSounds(); touched = true; card.classList.remove('bob', 'pop'); help.style.opacity = .55;
      var m = new DOMMatrix(getComputedStyle(card).transform); x = m.m41; y = m.m42;
      drag = { dx: e.clientX - x, dy: e.clientY - y, id: e.pointerId }; try { card.setPointerCapture(e.pointerId); } catch (er) { } card.classList.add('drag'); e.preventDefault();
    };
    card.onpointermove = onMove;
    function up() { if (!drag) return; drag = null; card.classList.remove('drag'); if (!done) { xMin = null; started = false; fill(0); if (inSlot) idle(); } }
    card.onpointerup = up; card.onpointercancel = up; card.onlostpointercapture = function () { };

    /* accessibility / fallback: the card glides into the slot and through it by itself */
    function autoScan() {
      if (busy || done) return; busy = true; touched = true; card.classList.remove('bob', 'pop'); reader.classList.remove('gr-hint'); actx();
      var sb = slotBox(), sx = x, sy = y, startLeft = sb.l + 8 - cw / 2, endX = sb.r - 8 - cw / 2, t = performance.now();
      card.classList.add('slot'); say('Reading…', '', '', 'amber'); SFX.swipe();
      function step(now) {
        var k = Math.min(1, (now - t) / 1500);
        if (k < .3) { var e = k / .3; x = sx + (startLeft - sx) * e; y = sy + (SLOT_TOP - sy) * e; fill(0); }
        else { var m = (k - .3) / .7; x = startLeft + (endX - startLeft) * m; y = SLOT_TOP; fill(Math.round(m * 12)); }
        place(); if (k < 1) requestAnimationFrame(step); else { busy = false; grant(); }
      }
      requestAnimationFrame(step);
    }
    function bindTap() { var b = $('g-tap'); if (b) b.onclick = autoScan; }
    bindTap();
    card.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoScan(); } };
    $('g-mute').onclick = function () { muted = !muted; try { localStorage.setItem('pp-gate-mute', muted ? '1' : '0'); } catch (e) { } this.textContent = muted ? 'SOUND OFF' : 'SOUND ON'; if (!muted) SFX.tick(); };
    window.addEventListener('resize', function onR() { if (done) { window.removeEventListener('resize', onR); return; } W = window.innerWidth; H = window.innerHeight; x = Math.max(-cw * 0.45, Math.min(W - cw * 0.55, x)); if (y > SLOT_TOP) y = Math.min(y, H - ch); place(); });
    if (window.__gateTest) window.__gateTest.grant = grant;
  }

  /* =====================================================================
     CARD EDITOR — the card itself is the form (new / existing / edit)
     ===================================================================== */
  var IC = {
    l: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    r: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.5"/></svg>'
  };
  function num(v) { v = String(v == null ? '' : v).replace(',', '.').trim(); if (v === '') return null; var n = Number(v); return isFinite(n) ? n : NaN; }
  function todayS() { if (typeof todayStr === 'function') return todayStr(); var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

  function cardEditor(host, opt) {
    css(); opt = opt || {}; var mode = opt.mode || 'new', base = Profile.get();
    var f = base ? JSON.parse(JSON.stringify(base)) : { id: 'PP-' + Math.floor(1000 + Math.random() * 9000), name: '', age: null, sex: null, heightCm: null, weightKg: null, bodyFat: null, goal: null, experience: null, perWeek: null, units: { weight: 'kg', height: 'cm' }, avatar: { type: 'face', id: 1 }, customUnlocked: false, customData: null, bodyLog: [], createdAt: new Date().toISOString() };
    f.units = f.units || { weight: 'kg', height: 'cm' };
    if (f.perWeek == null && window.DB_META && DB_META.weeklyGoal) f.perWeek = DB_META.weeklyGoal;
    if (f.avatar && f.avatar.type === 'custom') f.customData = f.avatar.data;
    var N = Faces.count, idx = f.avatar && f.avatar.type === 'face' ? f.avatar.id : (f.avatar && f.avatar.type === 'custom' ? N + 1 : 1), seen = {}, moreOpen = false, i;
    if (f.customUnlocked) for (i = 1; i <= N; i++) seen[i] = 1;
    if (idx <= N) seen[idx] = 1;
    function seenN() { return Object.keys(seen).length; }
    function slot() { return !!(f.customUnlocked || seenN() >= N); }
    function total() { return N + (slot() ? 1 : 0); }
    function $$(id) { return document.getElementById(id); }

    function hFieldVal() { var cm = f.heightCm; if (!cm) return ''; if (f.units.height === 'ft') { var t = Math.round(cm / 2.54); return Math.floor(t / 12) + "'" + (t % 12); } return Math.round(cm * 10) / 10; }
    function wFieldVal() { var w = f.weightKg; if (!w) return ''; return f.units.weight === 'lb' ? Math.round(w * 2.20462 * 10) / 10 : Math.round(w * 10) / 10; }
    function chips(id, map, cur) { return '<div class="ge-chips" id="' + id + '">' + Object.keys(map).map(function (k) { return '<button type="button" class="ge-chip' + (String(cur) === String(k) ? ' on' : '') + '" data-k="' + k + '">' + map[k] + '</button>'; }).join('') + '</div>'; }
    function faceInner() {
      if (idx <= N) return Faces.html(idx);
      return f.customData ? '<span class="face"><img src="' + f.customData + '" alt=""></span><button class="ge-own" id="ge-photo" style="justify-content:flex-end;background:linear-gradient(transparent 55%,rgba(0,0,0,.65))"><b>Change photo</b></button>'
        : '<button class="ge-own" id="ge-photo">' + IC.cam + '<b>Add your own photo</b></button>';
    }
    function capHTML() {
      var nm = idx <= N ? Faces.name(idx) : 'Your own face';
      return '<b>' + esc(nm) + '</b><br>' + idx + ' / ' + total() + (slot() ? '' : ' · seen ' + seenN() + '/' + N) + ' · <button id="ge-rand" type="button">shuffle</button>';
    }
    function whoText() { return idx <= N ? Faces.name(idx) : (f.customData ? 'You' : 'Your photo'); }
    function build() {
      var title = mode === 'edit' ? ['Profile', 'Edit your card', 'Change anything and re-issue it.'] : mode === 'existing' ? ['Quick setup · one time', 'Create your access card', 'Fill it in right on the card. Takes under a minute.'] : ['Welcome to Plate &amp; Progress', 'Create your access card', 'Fill in the card, pick your face, then swipe it to enter.'];
      host.innerHTML = '<div class="ge-wrap"><div class="ge-title"><small>' + title[0] + '</small><h2>' + title[1] + '</h2><p>' + title[2] + '</p></div>' +
        '<div class="idc idc-edit" id="ge-card"><div class="idc-bars"></div><div class="idc-title"><i></i>Access card</div><div class="idc-tag">' + esc(f.id) + '</div>' +
        '<div class="idc-photo" id="ge-photo-wrap"><div id="ge-face" style="width:100%;height:100%;position:relative">' + faceInner() + '</div></div><div class="idc-who" id="ge-who">' + esc(whoText()) + '</div>' +
        '<div class="idc-lines">' +
        '<div class="idc-row"><b>Name</b><span><input class="ge-in big" id="ge-name" maxlength="16" autocomplete="given-name" placeholder="name" value="' + esc(f.name) + '" aria-label="Name"></span></div>' +
        '<div class="idc-row"><b>Height</b><span><input class="ge-in" id="ge-h" inputmode="' + (f.units.height === 'ft' ? 'text' : 'decimal') + '" placeholder="' + (f.units.height === 'ft' ? "5'10" : '178') + '" value="' + hFieldVal() + '" aria-label="Height"><button class="ge-u" id="ge-uh" type="button">' + f.units.height + '</button></span></div>' +
        '<div class="idc-row"><b>Weight</b><span><input class="ge-in" id="ge-w" inputmode="decimal" placeholder="' + (f.units.weight === 'lb' ? '165' : '75') + '" value="' + wFieldVal() + '" aria-label="Weight"><button class="ge-u" id="ge-uw" type="button">' + f.units.weight + '</button></span></div>' +
        '<div class="idc-row"><b>Body fat</b><span><input class="ge-in" id="ge-bf" inputmode="decimal" placeholder="optional" value="' + (f.bodyFat != null ? f.bodyFat : '') + '" aria-label="Body fat percent"><i class="ge-pct" style="font-style:normal">%</i></span></div>' +
        '</div>' + ARC + '</div>' +
        '<div class="ge-ctl"><button class="ge-arr" id="ge-prev" type="button" aria-label="Previous face">' + IC.l + '</button><div class="ge-cap" id="ge-cap">' + capHTML() + '</div><button class="ge-arr" id="ge-next" type="button" aria-label="Next face">' + IC.r + '</button></div>' +
        '<div class="ge-below"><button class="ge-more' + (moreOpen ? ' open' : '') + '" id="ge-more" type="button">' + (moreOpen ? '− Fewer details' : '+ More details · age, sex, goal, experience') + '</button>' +
        '<div class="ge-extra" id="ge-extra"' + (moreOpen ? '' : ' hidden') + '><div><label class="ge-l" for="ge-age">Age</label><input class="ge-in" id="ge-age" inputmode="numeric" placeholder="years" value="' + (f.age || '') + '" style="max-width:120px;border:1px solid #3a4049;border-radius:10px;padding:10px;height:auto"></div>' +
        '<div><label class="ge-l">Sex<em>for body-composition context only</em></label>' + chips('ge-sex', { m: 'Male', f: 'Female', x: 'Other' }, f.sex) + '</div>' +
        '<div><label class="ge-l">Main goal</label>' + chips('ge-goal', Profile.GOALS, f.goal) + '</div>' +
        '<div><label class="ge-l">Experience</label>' + chips('ge-exp', { new: 'Beginner · <1 yr', mid: '1-3 yrs', adv: '3+ yrs' }, f.experience) + '</div>' +
        '<div><label class="ge-l">Days / week you aim to train</label>' + chips('ge-pw', { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7' }, f.perWeek) + '</div></div>' +
        '<div class="ge-err" id="ge-err"></div></div></div>' +
        '<div class="ge-bar">' + (mode !== 'new' ? '<button id="ge-later" type="button">' + (mode === 'edit' ? 'Cancel' : 'Later') + '</button>' : '') + '<button class="ge-go" id="ge-go" type="button">' + (mode === 'edit' ? 'Save card' : 'Issue my card') + '</button></div>';
      bind();
    }

    /* ----- face cycling (only the photo + caption update, typing is never disturbed) ----- */
    function setAv() { if (idx <= N) f.avatar = { type: 'face', id: idx }; else if (f.customData) f.avatar = { type: 'custom', data: f.customData }; }
    function go(n) {
      var was = slot(); idx = ((n - 1 + total()) % total()) + 1; if (idx <= N) seen[idx] = 1;
      var unlocked = !was && slot(); if (unlocked) f.customUnlocked = true; setAv();
      var fc = $$('ge-face'); fc.innerHTML = faceInner(); fc.classList.remove('pop'); void fc.offsetWidth; if (!reduced()) fc.classList.add('pop');
      $$('ge-cap').innerHTML = capHTML(); $$('ge-who').textContent = whoText(); bindFace();
      if (unlocked) { $$('ge-cap').insertAdjacentHTML('beforeend', '<br><b style="color:var(--accent)">Secret slot unlocked: your own photo is at the end</b>'); buzz(25); SFX.tick(); }
    }
    function pick() {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = function () { var file = inp.files && inp.files[0]; if (!file) return; var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () { var s = Math.min(im.width, im.height), cv = document.createElement('canvas'); cv.width = cv.height = 256; cv.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256);
          f.customData = cv.toDataURL('image/jpeg', .85); f.customUnlocked = true; idx = N + 1; setAv(); URL.revokeObjectURL(url); $$('ge-face').innerHTML = faceInner(); $$('ge-cap').innerHTML = capHTML(); $$('ge-who').textContent = whoText(); bindFace(); };
        im.onerror = function () { URL.revokeObjectURL(url); }; im.src = url; };
      inp.click();
    }
    function bindFace() {
      var p = $$('ge-photo'); if (p) p.onclick = pick;
      var r = $$('ge-rand'); if (r) r.onclick = function () { go(1 + Math.floor(Math.random() * N)); };
    }

    /* ----- read values from the card ----- */
    function collect() {
      var errs = [], bad = function (id, m) { var e = $$(id); if (e) { e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); } errs.push(m); };
      f.name = $$('ge-name').value.trim(); if (!f.name) bad('ge-name', 'Your card needs a name.');
      var hv = $$('ge-h').value.trim(), h = null;
      if (hv !== '') { if (f.units.height === 'ft') { var m = hv.match(/^(\d+)\s*(?:['’′ .-]\s*(\d{0,2}))?\s*(?:["”″])?$/); h = m ? ((+m[1]) * 12 + (+(m[2] || 0))) * 2.54 : NaN; } else h = num(hv); }
      if (h !== null && (isNaN(h) || h < 100 || h > 250)) { bad('ge-h', 'Height looks off. Use cm (100-250)' + (f.units.height === 'ft' ? " or feet like 5'10" : '') + '.'); } else f.heightCm = h === null ? null : Math.round(h * 10) / 10;
      var w = num($$('ge-w').value); if (w !== null && !isNaN(w) && f.units.weight === 'lb') w = w / 2.20462;
      if (w !== null && (isNaN(w) || w < 25 || w > 350)) bad('ge-w', 'Weight looks off.'); else f.weightKg = w === null ? null : Math.round(w * 10) / 10;
      var b = num($$('ge-bf').value); if (b !== null && (isNaN(b) || b < 3 || b > 60)) bad('ge-bf', 'Body fat is usually between 3 and 60 %.'); else f.bodyFat = b;
      var a = num($$('ge-age').value); if (a !== null && (isNaN(a) || a < 10 || a > 100)) { bad('ge-age', 'Age should be 10-100.'); moreOpen = true; } else f.age = a === null ? null : Math.round(a);
      $$('ge-err').textContent = errs.join(' '); return errs.length === 0;
    }
    function bind() {
      bindFace();
      $$('ge-prev').onclick = function () { go(idx - 1); }; $$('ge-next').onclick = function () { go(idx + 1); };
      var x0 = null, y0 = null, ph = $$('ge-photo-wrap');
      ph.onpointerdown = function (e) { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; };
      ph.onpointerup = function (e) { if (x0 == null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.3) go(idx + (dx < 0 ? 1 : -1)); else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && e.target.closest('#ge-face') && !e.target.closest('button')) go(idx + 1); };
      ph.onpointercancel = function () { x0 = null; };
      var rest = function () { var sc = host.scrollTop; return sc; };
      $$('ge-uh').onclick = function () { var ok = collect(); f.units.height = f.units.height === 'cm' ? 'ft' : 'cm'; var y = rest(); build(); host.scrollTop = y; };
      $$('ge-uw').onclick = function () { collect(); f.units.weight = f.units.weight === 'kg' ? 'lb' : 'kg'; var y = rest(); build(); host.scrollTop = y; };
      $$('ge-more').onclick = function () { moreOpen = !moreOpen; $$('ge-extra').hidden = !moreOpen; this.className = 'ge-more' + (moreOpen ? ' open' : ''); this.textContent = moreOpen ? '− Fewer details' : '+ More details · age, sex, goal, experience'; if (moreOpen) setTimeout(function () { try { $$('ge-extra').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }, 60); };
      [['ge-sex', 'sex'], ['ge-goal', 'goal'], ['ge-exp', 'experience']].forEach(function (m) { var el = $$(m[0]); el.onclick = function (e) { var b = e.target.closest('.ge-chip'); if (!b) return; f[m[1]] = f[m[1]] === b.dataset.k ? null : b.dataset.k; el.querySelectorAll('.ge-chip').forEach(function (c) { c.classList.toggle('on', f[m[1]] === c.dataset.k); }); }; });
      var pw = $$('ge-pw'); pw.onclick = function (e) { var b = e.target.closest('.ge-chip'); if (!b) return; var n = +b.dataset.k; f.perWeek = f.perWeek === n ? null : n; pw.querySelectorAll('.ge-chip').forEach(function (c) { c.classList.toggle('on', f.perWeek === +c.dataset.k); }); };
      $$('ge-name').onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); $$('ge-h').focus(); } };
      var later = $$('ge-later'); if (later) later.onclick = function () { if (opt.onCancel) opt.onCancel(); };
      host.querySelectorAll('.ge-in').forEach(function (el) { el.addEventListener('input', function () { el.classList.remove('bad'); $$('ge-err').textContent = ''; }); });
      $$('ge-go').onclick = finish;
    }
    function finish() {
      if (!collect()) { if (moreOpen && $$('ge-extra').hidden) $$('ge-extra').hidden = false; return; }
      setAv(); var p = f; p.v = 1; p.updatedAt = new Date().toISOString(); if (p.avatar && p.avatar.type === 'custom') p.customData = p.avatar.data;
      p.bodyLog = p.bodyLog || []; var le = p.bodyLog[p.bodyLog.length - 1];
      if ((p.weightKg || p.bodyFat != null) && (!le || le.weightKg !== p.weightKg || le.bodyFat !== p.bodyFat)) p.bodyLog.push({ date: todayS(), weightKg: p.weightKg, bodyFat: p.bodyFat });
      if (p.perWeek && window.DB_META) { DB_META.weeklyGoal = p.perWeek; try { if (typeof saveMeta === 'function') saveMeta(); } catch (e) { } }
      SFX.ok(); buzz(30);
      Promise.resolve(Profile.save(p)).then(function () { if (opt.onDone) opt.onDone(p); });
    }
    build();
    setTimeout(function () { var n = $$('ge-name'); if (n && !n.value && mode !== 'edit') { try { n.focus({ preventScroll: true }); } catch (e) { } } }, 450);
  }

  /* open the card editor as an overlay (used by the profile sheet / header avatar) */
  function edit(opt) {
    css(); opt = opt || {}; var h = document.createElement('div'); h.className = 'ge-host'; h.id = 'ge-edit'; h.style.zIndex = 9200; document.body.appendChild(h);
    function close() { if (h.parentNode) h.parentNode.removeChild(h); }
    cardEditor(h, { mode: opt.mode || 'edit', onDone: function (p) { close(); if (opt.onDone) opt.onDone(p); }, onCancel: function () { close(); if (opt.onCancel) opt.onCancel(); } });
  }

  function removeGate() { var g = $('gate'); if (g && g.parentNode) g.parentNode.removeChild(g); window.__gateDone = true; }

  /* ---------- entry point (called once from init) ---------- */
  function run(opt) {
    if (started) return Promise.resolve(); started = true; opt = opt || {};
    window.__gateOn = true;
    return Promise.resolve(Profile.load()).then(function () {
      Profile.mountHeader(); var p = Profile.get(); css();
      if (p && typeof state !== 'undefined' && state.tab === 'home' && typeof render === 'function') render();   // greet by name
      if (p) { showAccess(p, false); return; }
      var g = $('gate'); if (!g) return; g.innerHTML = '';
      var host = document.createElement('div'); host.className = 'ge-host'; g.appendChild(host);
      cardEditor(host, { mode: opt.hasData ? 'existing' : 'new', onDone: function (np) { showAccess(np, true); }, onCancel: removeGate });
    }).catch(function (e) { console.error('gate failed', e); removeGate(); });
  }

  window.Gate = { run: run, edit: edit, _show: showAccess };
})();

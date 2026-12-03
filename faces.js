/* ============================================================
   Plate & Progress — FACES (avatar set)
   ------------------------------------------------------------
   25 faces:  1-20  original doodle faces drawn here as inline SVG
                    (thick outlines, flat colours, goofy expressions)
              21-25 image faces in ./faces/f21.jpg ... f25.jpg
   To add more: drop a square image in ./faces/, add a line to IMAGE_FACES
   below, and add it to APP_SHELL in sw.js. Nothing else needs to change
   (the picker counts however many faces are listed).
   API: Faces.count, Faces.name(id), Faces.html(id, px), Faces.items
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Faces = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var INK = '#17181c', SW = 5;

  /* ---------- tiny SVG helpers ---------- */
  function P(d, fill, o) { o = o || {}; return '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + (o.stroke || INK) + '" stroke-width="' + (o.w || SW) + '" stroke-linejoin="round" stroke-linecap="round"' + (o.extra || '') + '/>'; }
  function C(cx, cy, r, fill, o) { o = o || {}; return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + (o.nostroke ? '' : ' stroke="' + INK + '" stroke-width="' + (o.w || SW) + '"') + (o.op ? ' opacity="' + o.op + '"' : '') + '/>'; }
  function E(cx, cy, rx, ry, fill, o) { o = o || {}; return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (o.nostroke ? '' : ' stroke="' + INK + '" stroke-width="' + (o.w || SW) + '"') + (o.op ? ' opacity="' + o.op + '"' : '') + (o.rot ? ' transform="rotate(' + o.rot + ' ' + cx + ' ' + cy + ')"' : '') + '/>'; }
  function L(d, w, col) { return P(d, 'none', { w: w || SW, stroke: col }); }

  /* ---------- head, ears, body ---------- */
  var HEAD = {
    oval: 'M100 38 C140 38 158 72 156 110 C154 150 130 176 100 176 C70 176 46 150 44 110 C42 72 60 38 100 38Z',
    round: 'M100 42 C146 42 162 80 160 112 C158 152 132 174 100 174 C68 174 42 152 40 112 C38 80 54 42 100 42Z',
    jaw: 'M46 78 C46 44 70 38 100 38 C130 38 154 44 154 78 L152 128 Q148 174 100 176 Q52 174 48 128Z',
    long: 'M100 30 C134 30 152 60 150 100 C148 146 126 182 100 182 C74 182 52 146 50 100 C48 60 66 30 100 30Z',
    pear: 'M60 50 C72 38 128 38 140 50 C150 62 150 90 154 112 C160 150 130 176 100 176 C70 176 40 150 46 112 C50 90 50 62 60 50Z'
  };
  function ears(skin) { return E(44, 108, 9, 15, skin) + E(156, 108, 9, 15, skin); }
  function body(c, kind) {
    var neck = '<rect x="84" y="150" width="32" height="30" fill="' + c.skin + '" stroke="' + INK + '" stroke-width="' + SW + '"/>';
    var tee = P('M14 204 Q18 172 66 164 Q100 184 134 164 Q182 172 186 204Z', c.shirt || '#3a3f4b');
    var tank = P('M30 204 Q34 176 70 166 Q100 186 130 166 Q166 176 170 204Z', c.shirt || '#3a3f4b') + L('M70 166 L64 204', 4) + L('M130 166 L136 204', 4);
    return neck + (kind === 'tank' ? tank : tee);
  }

  /* ---------- hair / headgear ---------- */
  var HAIR_BACK = {
    long: function (c) { return P('M38 78 Q36 22 100 20 Q164 22 162 78 L170 176 Q100 196 30 176Z', c); },
    afro: function (c) { return C(100, 58, 58, c) + C(52, 78, 26, c) + C(148, 78, 26, c) + C(76, 36, 30, c) + C(124, 36, 30, c); },
    hood: function (c) { return P('M34 132 Q26 24 100 20 Q174 24 166 132 Q152 196 100 198 Q48 196 34 132Z', c); }
  };
  var HAIR_FRONT = {
    spiky: function (c) { return P('M46 76 L54 30 L72 56 L86 18 L102 54 L118 16 L130 56 L148 26 L154 76 Q100 46 46 76Z', c); },
    buzz: function (c) { return P('M48 78 Q50 40 100 38 Q150 40 152 78 Q100 56 48 78Z', c); },
    mop: function (c) { return P('M42 100 Q34 36 100 32 Q166 36 158 100 Q152 64 124 62 Q102 76 78 62 Q48 64 42 100Z', c); },
    long: function (c) { return P('M48 92 Q48 40 100 40 Q152 40 152 92 Q140 62 100 66 Q60 62 48 92Z', c); },
    combover: function (c) { return P('M48 82 Q54 36 104 38 Q148 42 152 78 Q118 50 64 84Z', c); },
    mohawk: function (c) { return P('M86 52 L90 10 L100 38 L108 6 L114 52Z', c); },
    shine: function () { return L('M76 54 Q88 46 104 46', 4, '#ffffff'); }
  };
  var HATS = {
    cap: function (c) { return P('M46 80 Q48 30 100 30 Q152 30 154 80Z', c) + P('M50 78 H184 Q188 92 152 92 H50Z', c) + L('M100 32 V76', 3); },
    bandana: function (c) { return P('M44 72 Q100 46 156 72 L154 90 Q100 66 46 90Z', c) + P('M156 72 L184 62 L176 92 Z', c) + C(100, 66, 2.5, '#fff', { nostroke: true }) + C(76, 72, 2.5, '#fff', { nostroke: true }) + C(124, 72, 2.5, '#fff', { nostroke: true }); },
    headband: function (c) { return P('M44 80 Q100 60 156 80 L155 96 Q100 76 45 96Z', c) + L('M48 88 Q100 68 152 88', 3, '#e8b32c'); },
    beanie: function (c) { return P('M46 84 Q46 26 100 26 Q154 26 154 84Z', c) + P('M44 84 H156 V98 H44Z', c) + C(100, 18, 11, '#f4f1ea') + L('M62 84 V98 M80 84 V98 M100 84 V98 M120 84 V98 M138 84 V98', 3); },
    headphones: function (c) { return L('M46 104 Q46 30 100 30 Q154 30 154 104', 9) + E(44, 112, 13, 22, c) + E(156, 112, 13, 22, c); }
  };

  /* ---------- face parts ---------- */
  function brows(t) {
    var s = { angry: ['M60 76 L92 90', 'M140 76 L108 90'], worried: ['M60 90 L92 76', 'M140 90 L108 76'], flat: ['M62 82 H92', 'M108 82 H138'],
      raised: ['M62 84 H92', 'M108 74 Q122 62 138 74'], unibrow: ['M62 84 Q100 68 138 84', ''], bushy: ['M60 80 H94', 'M106 80 H140'] }[t];
    if (!s) return '';
    var w = t === 'bushy' ? 10 : t === 'unibrow' ? 9 : 7;
    return L(s[0], w) + (s[1] ? L(s[1], w) : '');
  }
  function eyes(t) {
    var xs = [78, 122], o = '';
    xs.forEach(function (x, i) {
      var d = i ? -1 : 1;
      if (t === 'dots') o += C(x, 100, 5.5, INK, { nostroke: true });
      else if (t === 'beady') o += C(x + d * -4, 100, 3.4, INK, { nostroke: true });
      else if (t === 'wide') o += C(x, 98, 14, '#fff', { w: 4 }) + C(x + d * -3, 100, 4.5, INK, { nostroke: true });
      else if (t === 'squint') o += L('M' + (x - 13) + ' 102 Q' + x + ' 88 ' + (x + 13) + ' 102', 5);
      else if (t === 'happy') o += L('M' + (x - 13) + ' 104 Q' + x + ' 88 ' + (x + 13) + ' 104', 5);
      else if (t === 'sleepy') o += E(x, 100, 13, 11, '#fff', { w: 4 }) + C(x, 104, 4.2, INK, { nostroke: true }) + P('M' + (x - 13) + ' 100 A13 11 0 0 1 ' + (x + 13) + ' 100Z', 'currentSkin', { w: 4 });
      else if (t === 'xx') o += L('M' + (x - 9) + ' 91 L' + (x + 9) + ' 109 M' + (x + 9) + ' 91 L' + (x - 9) + ' 109', 5);
      else if (t === 'swirl') o += C(x, 100, 13, '#fff', { w: 4 }) + L('M' + x + ' 100 m-1 0 a3 3 0 1 1 3 3 a6 6 0 1 1 -6 -6 a9 9 0 1 1 9 9', 3);
      else if (t === 'tear') o += C(x, 98, 5.5, INK, { nostroke: true }) + P('M' + x + ' 108 q-6 16 0 26 q8 -10 0 -26Z', '#7ec8ff', { w: 3 });
    });
    return o;
  }
  function glasses(t) {
    if (!t) return '';
    var lens = t === 'round' ? C(78, 99, 18, 'rgba(255,255,255,.35)', { w: 4 }) + C(122, 99, 18, 'rgba(255,255,255,.35)', { w: 4 }) :
      '<rect x="58" y="84" width="40" height="30" rx="6" fill="rgba(255,255,255,.35)" stroke="' + INK + '" stroke-width="4"/><rect x="102" y="84" width="40" height="30" rx="6" fill="rgba(255,255,255,.35)" stroke="' + INK + '" stroke-width="4"/>';
    return lens + L('M96 98 H104', 4) + L('M58 96 L46 92 M142 96 L154 92', 4);
  }
  function nose(t) {
    return { blob: L('M95 110 Q90 126 100 128 Q110 126 105 110', 4), big: L('M100 98 Q80 124 96 130 Q110 134 108 120', 5),
      pig: E(100, 122, 11, 8, 'rgba(255,255,255,.18)', { w: 4 }) + C(96, 122, 2, INK, { nostroke: true }) + C(104, 122, 2, INK, { nostroke: true }),
      dot: C(100, 120, 3, INK, { nostroke: true }) }[t] || '';
  }
  var MR = '#5a1e1e';
  function mouth(t) {
    return {
      grin: P('M66 136 Q100 172 134 136Z', '#fff') + L('M100 138 V160 M82 138 V156 M118 138 V156', 3),
      flat: L('M78 148 H122', 5),
      frown: L('M74 154 Q100 132 126 154', 5),
      o: E(100, 148, 10, 13, MR),
      tongue: L('M76 138 Q100 156 124 138', 5) + P('M94 148 q4 20 16 6 l-2 -12Z', '#ff8fa3', { w: 4 }),
      smirk: L('M76 148 Q108 156 130 134', 5),
      wavy: L('M70 148 q7 -10 15 0 t15 0 t15 0 t15 0', 5),
      gritted: '<rect x="70" y="138" width="60" height="22" rx="6" fill="#fff" stroke="' + INK + '" stroke-width="5"/>' + L('M80 138 V160 M90 138 V160 M100 138 V160 M110 138 V160 M120 138 V160 M70 149 H130', 3),
      laugh: P('M62 132 Q100 192 138 132Z', MR) + P('M80 160 Q100 150 120 160 Q100 180 80 160Z', '#ff8fa3', { w: 3 }) + P('M66 136 H134', '#fff', { w: 6 }),
      smile: L('M72 142 Q100 166 128 142', 5)
    }[t] || '';
  }
  function beard(b) {
    if (!b) return '';
    var c = b.color, t = b.type;
    if (t === 'full') return P('M46 112 Q44 180 100 188 Q156 180 154 112 Q142 142 100 148 Q58 142 46 112Z', c);
    if (t === 'goatee') return P('M80 150 Q100 192 120 150 Q100 160 80 150Z', c);
    if (t === 'mustache') return P('M68 134 Q84 118 100 130 Q116 118 132 134 Q116 144 100 138 Q84 144 68 134Z', c);
    if (t === 'handlebar') return P('M60 126 Q72 116 100 132 Q128 116 140 126 Q136 142 124 134 Q112 142 100 138 Q88 142 76 134 Q64 142 60 126Z', c);
    if (t === 'stubble') { var d = [[62, 138], [70, 154], [80, 164], [92, 168], [108, 168], [120, 164], [130, 154], [138, 138], [76, 142], [124, 142], [88, 156], [112, 156], [100, 162], [66, 124], [134, 124]]; return d.map(function (p) { return C(p[0], p[1], 1.8, INK, { nostroke: true }); }).join(''); }
    return '';
  }
  function extra(k) {
    return {
      sweat: P('M152 58 q-10 16 0 24 q10 -8 0 -24Z', '#7ec8ff', { w: 3 }) + P('M40 84 q-8 12 0 19 q8 -7 0 -19Z', '#7ec8ff', { w: 3 }),
      veins: L('M118 52 l12 9 M130 52 l-12 9', 4, '#c0392b') + L('M134 64 l9 6 M143 64 l-9 6', 3, '#c0392b'),
      blush: E(62, 124, 12, 7, '#ff8f8f', { nostroke: true, op: .65 }) + E(138, 124, 12, 7, '#ff8f8f', { nostroke: true, op: .65 }),
      bruise: E(78, 100, 17, 14, '#8e5fb3', { nostroke: true, op: .55 }),
      bandage: '<g transform="rotate(-20 134 124)"><rect x="118" y="116" width="34" height="14" rx="3" fill="#f2dcc0" stroke="' + INK + '" stroke-width="3.5"/><path d="M130 118 V128 M140 118 V128" stroke="' + INK + '" stroke-width="2.5"/></g>',
      scar: L('M62 78 L92 118', 4, '#7a2e2e') + L('M70 84 l8 -5 M78 94 l8 -5 M86 104 l8 -5', 3, '#7a2e2e'),
      eyepatch: P('M50 84 L96 90 L96 116 L50 112Z', INK, { w: 3 }) + L('M50 86 L44 72 M96 90 L150 76', 3),
      zzz: '<text x="150" y="52" font-family="Impact,Arial Black,sans-serif" font-size="22" fill="#e8b32c" stroke="' + INK + '" stroke-width="1.5">Z</text><text x="166" y="34" font-family="Impact,Arial Black,sans-serif" font-size="15" fill="#e8b32c" stroke="' + INK + '" stroke-width="1">z</text>',
      goldtooth: '<rect x="107" y="139" width="9" height="12" rx="2" fill="#e8b32c" stroke="' + INK + '" stroke-width="2.5"/>'
    }[k] || '';
  }

  /* ---------- the 20 originals ---------- */
  var SK = { pale: '#f1dccb', tan: '#e2b78f', brown: '#a8744f', dark: '#7d533a', green: '#b9d48f', pink: '#f1b3a5', red: '#e48571', ghost: '#eceff1', blue: '#b7c8dd' };
  var CFG = [
    { n: 'Gym Goblin', bg: '#2f3a2a', skin: SK.green, head: 'pear', hairF: ['mohawk', '#e8b32c'], eyes: 'wide', brows: 'angry', nose: 'big', mouth: 'grin', ex: ['veins'], shirt: '#3a3f4b', tank: 1 },
    { n: 'Sleepy Spotter', bg: '#2a2f45', skin: SK.pale, head: 'oval', hairF: ['mop', '#6a4a35'], eyes: 'sleepy', brows: 'flat', nose: 'blob', mouth: 'flat', beard: ['stubble', '#444'], ex: ['zzz'], shirt: '#6b7280' },
    { n: 'Pump Cover', bg: '#4a3a16', skin: SK.tan, head: 'jaw', hairF: ['buzz', '#1d1d1f'], eyes: 'squint', brows: 'angry', nose: 'blob', mouth: 'smirk', beard: ['stubble', '#333'], ex: ['sweat'], shirt: '#e8b32c', tank: 1 },
    { n: 'Cardio Casualty', bg: '#233a4a', skin: SK.pale, head: 'round', hairF: ['spiky', '#f2d36b'], eyes: 'swirl', brows: 'worried', nose: 'dot', mouth: 'wavy', ex: ['sweat'], shirt: '#4a7fb5' },
    { n: 'Protein Pirate', bg: '#3a2630', skin: SK.tan, head: 'jaw', hat: ['bandana', '#c0392b'], eyes: 'dots', brows: 'angry', nose: 'big', mouth: 'laugh', beard: ['full', '#1d1d1f'], ex: ['eyepatch', 'scar'], shirt: '#2b2b33' },
    { n: 'Leg Day Denier', bg: '#2d3b4d', skin: SK.brown, head: 'round', hairB: ['afro', '#17181c'], eyes: 'dots', brows: 'raised', nose: 'blob', mouth: 'smirk', glasses: 'square', shirt: '#f4f1ea', tank: 1 },
    { n: 'Mirror Lurker', bg: '#33333a', skin: SK.pale, head: 'long', hairF: ['combover', '#2a2a30'], eyes: 'beady', brows: 'unibrow', nose: 'big', mouth: 'flat', glasses: 'round', beard: ['mustache', '#2a2a30'], shirt: '#586174' },
    { n: 'Rage Rep', bg: '#4a1f1f', skin: SK.red, head: 'jaw', hairF: ['shine'], eyes: 'wide', brows: 'angry', nose: 'blob', mouth: 'gritted', ex: ['veins', 'sweat'], shirt: '#262a33', tank: 1 },
    { n: 'Wholesome Lifter', bg: '#2b4535', skin: SK.tan, head: 'round', hairF: ['mop', '#d9743a'], eyes: 'happy', brows: 'flat', nose: 'dot', mouth: 'grin', ex: ['blush'], shirt: '#5a9c6a' },
    { n: 'Cry Baby Curls', bg: '#3a3354', skin: SK.pink, head: 'oval', hairB: ['long', '#7a4a2a'], hairF: ['long', '#7a4a2a'], eyes: 'tear', brows: 'worried', nose: 'blob', mouth: 'frown', shirt: '#8e6bd9' },
    { n: 'Chalk Ghost', bg: '#2a2d33', skin: SK.ghost, head: 'long', hairF: ['shine'], eyes: 'beady', brows: 'flat', nose: 'dot', mouth: 'o', ex: ['sweat'], shirt: '#b8bec9' },
    { n: 'Hoodie Hermit', bg: '#262b36', skin: SK.tan, head: 'oval', hairB: ['hood', '#3b4252'], eyes: 'sleepy', brows: 'flat', nose: 'blob', mouth: 'smirk', beard: ['stubble', '#333'], shirt: '#3b4252' },
    { n: 'Headband Hero', bg: '#4a2a1a', skin: SK.brown, head: 'jaw', hat: ['headband', '#f4f1ea'], eyes: 'dots', brows: 'angry', nose: 'blob', mouth: 'grin', beard: ['goatee', '#17181c'], shirt: '#c0392b', tank: 1 },
    { n: 'Big Brain Bob', bg: '#2a3a4a', skin: SK.pale, head: 'long', hairF: ['shine'], eyes: 'wide', brows: 'raised', nose: 'big', mouth: 'tongue', glasses: 'round', shirt: '#d8d8dc' },
    { n: 'Cap Backwards', bg: '#1f3350', skin: SK.tan, head: 'round', hat: ['cap', '#3b6fc4'], eyes: 'dots', brows: 'flat', nose: 'big', mouth: 'smirk', beard: ['mustache', '#5a3a22'], shirt: '#e8b32c' },
    { n: 'Beanie Bro', bg: '#3b2a1a', skin: SK.pale, head: 'oval', hat: ['beanie', '#e07a2f'], eyes: 'sleepy', brows: 'worried', nose: 'blob', mouth: 'wavy', beard: ['full', '#c0662a'], shirt: '#4a5568' },
    { n: 'Zen Squatter', bg: '#2d3a3a', skin: SK.tan, head: 'round', hairF: ['shine'], eyes: 'squint', brows: 'flat', nose: 'dot', mouth: 'smile', beard: ['goatee', '#9aa0a6'], ex: ['blush'], shirt: '#8a9a5b' },
    { n: 'Pre-Workout Panic', bg: '#33264a', skin: SK.pink, head: 'round', hairF: ['spiky', '#8e6bd9'], eyes: 'wide', brows: 'worried', nose: 'dot', mouth: 'o', ex: ['sweat'], shirt: '#2b2b33' },
    { n: 'Bruiser Bill', bg: '#3a2a2a', skin: SK.tan, head: 'jaw', hairF: ['buzz', '#8a8f98'], eyes: 'dots', brows: 'angry', nose: 'big', mouth: 'gritted', ex: ['bruise', 'bandage', 'scar'], shirt: '#262a33', tank: 1 },
    { n: 'Headphone Hermit', bg: '#26334a', skin: SK.dark, head: 'oval', hat: ['headphones', '#e8b32c'], eyes: 'squint', brows: 'raised', nose: 'blob', mouth: 'smirk', ex: ['blush', 'goldtooth'], shirt: '#586174' }
  ];

  function render(c) {
    var skin = c.skin, o = '';
    o += '<rect width="200" height="200" fill="' + c.bg + '"/><circle cx="100" cy="100" r="92" fill="#ffffff" opacity=".05"/>';
    if (c.hairB) o += HAIR_BACK[c.hairB[0]](c.hairB[1]);
    o += body(c, c.tank ? 'tank' : 'tee');
    o += ears(skin);
    o += P(HEAD[c.head], skin);
    o += nose(c.nose);
    if (c.beard) o += beard({ type: c.beard[0], color: c.beard[1] });
    o += eyes(c.eyes).replace(/currentSkin/g, skin);
    o += brows(c.brows);
    o += mouth(c.mouth);
    if (c.glasses) o += glasses(c.glasses);
    (c.ex || []).forEach(function (k) { o += extra(k); });
    if (c.hairF) o += HAIR_FRONT[c.hairF[0]](c.hairF[1] || '#fff');
    if (c.hat) o += HATS[c.hat[0]](c.hat[1]);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">' + o + '</svg>';
  }

  /* ---------- the image faces ---------- */
  var IMAGE_FACES = [
    { name: 'The Shusher', src: 'faces/f21.jpg' },
    { name: 'Rage Redhead', src: 'faces/f22.jpg' },
    { name: 'Specs Lifter', src: 'faces/f23.jpg' },
    { name: 'Skullcap Laughs', src: 'faces/f24.jpg' },
    { name: 'Propeller Prodigy', src: 'faces/f25.jpg' }
  ];

  var items = CFG.map(function (c, i) { return { id: i + 1, name: c.n, kind: 'svg', cfg: c }; })
    .concat(IMAGE_FACES.map(function (f, i) { return { id: CFG.length + i + 1, name: f.name, kind: 'img', src: f.src }; }));
  /* OPTIONAL user set: faces-set.js defines window.FACES_SET = [{name,src},...]
     When present and non-empty it REPLACES all the placeholder faces above. */
  var SET = (typeof root !== 'undefined' && root && root.FACES_SET) || (typeof window !== 'undefined' && window.FACES_SET);
  if (SET && SET.length) items = SET.map(function (f, i) { return { id: i + 1, name: f.name || ('Face ' + (i + 1)), kind: 'img', src: f.src }; });
  var cache = {};

  function byId(id) { return items[(Number(id) || 1) - 1] || items[0]; }
  function html(id, px) {
    var it = byId(id), s = px ? 'width:' + px + 'px;height:' + px + 'px;' : '';
    if (it.kind === 'img') return '<span class="face" style="' + s + '"><img src="' + it.src + '" alt="" draggable="false" decoding="async"></span>';
    return '<span class="face" style="' + s + '">' + (cache[it.id] || (cache[it.id] = render(it.cfg))) + '</span>';
  }
  return { items: items, count: items.length, name: function (id) { return byId(id).name; }, html: html, svg: function (id) { var it = byId(id); return it.kind === 'svg' ? render(it.cfg) : null; } };
}));

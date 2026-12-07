/* ============================================================
   Plate & Progress — SESSION INFERENCE
   Works out what a logged workout actually WAS, from the exercises logged, instead of
   trusting which split day they were typed under.

   kind:
     'planned'  most of the sets are exercises of one split day            -> that day
     'match'    a few exercises are off the day's list but hit the same
                muscle groups as that day                                  -> that day
     'free'     doesn't resemble any planned day (e.g. a full-body day
                logged under "Upper 1")                                    -> a label such as
                "Full body", "Upper body", "Push", "Pull", "Lower body"
   Pure functions, no DOM. Used by the Home/Log tabs and by tests.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SessionInfer = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var GROUPS = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'];
  var GROUP_LABEL = { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', arms: 'Arms', legs: 'Legs', core: 'Core' };
  var QUAD = /(squat|leg extension|extension|leg press|hack|lunge|step.?up|sissy)/;
  var POST = /(romanian|rdl|deadlift|leg curl|hamstring|glute|hip thrust|hip abduction|good morning|back extension)/;

  function share(counts) {
    var t = 0, k, o = {};
    for (k in counts) t += counts[k];
    for (k in counts) o[k] = t ? counts[k] / t : 0;
    return o;
  }
  function overlap(a, b) { var k, s = 0; for (k in a) if (b[k]) s += Math.min(a[k], b[k]); return s; }

  /* opts: {
       sets:[{exerciseId, weight, reps, ...}]  counted working sets of ONE calendar date,
       exerciseById(id) -> {id,name,dayId}, keyOf(name) -> identity key, groupOf(name) -> group|null,
       days:[{id,name,rest:boolean}], dayExercises(dayId) -> [{name}]
     } */
  function infer(o) {
    var byKey = {}, order = [], total = 0, i, s, ex, key;
    for (i = 0; i < o.sets.length; i++) {
      s = o.sets[i]; ex = o.exerciseById(s.exerciseId); if (!ex) continue;
      key = o.keyOf(ex.name);
      if (!byKey[key]) { byKey[key] = { key: key, name: ex.name, sets: 0, group: o.groupOf(ex.name), dayIds: {} }; order.push(key); }
      byKey[key].sets++; byKey[key].dayIds[ex.dayId] = (byKey[key].dayIds[ex.dayId] || 0) + 1; total++;
    }
    var items = order.map(function (k) { return byKey[k]; });
    var groups = {};
    items.forEach(function (it) { if (it.group) groups[it.group] = (groups[it.group] || 0) + it.sets; });
    var res = { kind: 'free', label: 'Workout', dayId: null, groups: groups, exercises: items, total: total, extras: [], confidence: 0 };
    if (!total) { res.kind = 'none'; res.label = ''; return res; }

    // score every planned (non-rest) day
    var sessShare = share(groups), best = null;
    (o.days || []).forEach(function (d) {
      if (d.rest) return;
      var dex = o.dayExercises(d.id) || [], keys = {}, prof = {};
      dex.forEach(function (e) { keys[o.keyOf(e.name)] = 1; var g = o.groupOf(e.name); if (g) prof[g] = (prof[g] || 0) + 1; });
      var own = 0, majority = 0;
      items.forEach(function (it) { if (keys[it.key]) own += it.sets; majority += (it.dayIds[d.id] || 0); });
      var ownShare = own / total, ov = overlap(sessShare, share(prof));
      var sc = { day: d, own: ownShare, ov: ov, maj: majority / total, keys: keys };
      if (!best || sc.own > best.own + 1e-9 || (Math.abs(sc.own - best.own) < 1e-9 && (sc.maj > best.maj || (sc.maj === best.maj && sc.ov > best.ov)))) best = sc;
    });
    // also the best group-overlap day (a different day may cover the same muscles)
    var bestOv = null;
    (o.days || []).forEach(function (d) {
      if (d.rest) return;
      var prof = {}; (o.dayExercises(d.id) || []).forEach(function (e) { var g = o.groupOf(e.name); if (g) prof[g] = (prof[g] || 0) + 1; });
      var ov = overlap(sessShare, share(prof));
      if (!bestOv || ov > bestOv.ov) bestOv = { day: d, ov: ov };
    });

    if (best && best.own >= 0.6) {
      res.kind = 'planned'; res.dayId = best.day.id; res.label = best.day.name; res.confidence = best.own;
      res.extras = items.filter(function (it) { return !best.keys[it.key]; });
      return res;
    }
    if (bestOv && bestOv.ov >= 0.75 && total >= 3 && (best ? best.own >= 0.34 || bestOv.ov >= 0.85 : true)) {
      var d2 = bestOv.day, keys2 = {};
      (o.dayExercises(d2.id) || []).forEach(function (e) { keys2[o.keyOf(e.name)] = 1; });
      res.kind = 'match'; res.dayId = d2.id; res.label = d2.name; res.confidence = bestOv.ov;
      res.extras = items.filter(function (it) { return !keys2[it.key]; });
      return res;
    }

    // free-form: name it from the muscle groups that were hit (>= 2 sets, or any if tiny session)
    var hit = GROUPS.filter(function (g) { return (groups[g] || 0) >= 2; });
    if (!hit.length) hit = GROUPS.filter(function (g) { return groups[g]; });
    var has = function (g) { return hit.indexOf(g) >= 0; };
    var upper = ['chest', 'back', 'shoulders', 'arms'].filter(has);
    var legNames = items.filter(function (it) { return it.group === 'legs'; }).map(function (it) { return it.name.toLowerCase(); });
    var quad = legNames.some(function (n) { return QUAD.test(n); }), post = legNames.some(function (n) { return POST.test(n); });
    var label;
    if (has('legs') && upper.length >= 2) label = 'Full body';
    else if (has('legs') && upper.length === 1 && hit.length >= 3) label = 'Full body';
    else if (has('legs') && !upper.length) label = 'Lower body';
    else if (has('legs') && upper.length === 1) label = upper[0] === 'back' ? 'Posterior chain' : (upper[0] === 'chest' || upper[0] === 'shoulders') ? 'Anterior chain' : 'Legs + ' + GROUP_LABEL[upper[0]].toLowerCase();
    else if (upper.length >= 3 || (upper.length === 2 && has('back') && (has('chest') || has('shoulders')))) label = 'Upper body';
    else if (has('back') && !has('chest') && !has('shoulders')) label = 'Pull';
    else if ((has('chest') || has('shoulders')) && !has('back')) label = 'Push';
    else if (has('arms') && upper.length === 1) label = 'Arms';
    else if (has('core') && hit.length === 1) label = 'Core';
    else label = hit.length ? hit.map(function (g) { return GROUP_LABEL[g]; }).join(' + ') : 'Workout';
    if (label === 'Full body' && hit.length < 3) label = hit.map(function (g) { return GROUP_LABEL[g]; }).join(' + ');
    res.label = label; res.confidence = 0.5;
    res.hint = (has('legs') && quad && !post && upper.length) ? 'quads' : (has('legs') && post && !quad) ? 'hamstrings/glutes' : null;
    return res;
  }

  return { infer: infer, GROUPS: GROUPS, GROUP_LABEL: GROUP_LABEL };
});

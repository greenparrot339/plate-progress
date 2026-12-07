PLATE & PROGRESS - ROUND 2: HOME SCREEN + REPORT
=================================================
New files: home.js, report-engine.js, report-pdf.js (all cached offline by sw.js, cache v53-home).

HOME (first tab)
- Today card: next day in your rotation, Start button; done-for-today and rest-day states.
- This week: rings (sessions / hard sets / muscles; tap the centre to cycle), weekly goal stepper
  (saved in appMeta.weeklyGoal), streak flame, Mon-Sun dots, confetti when the goal is hit.
- Calendar: heat = hard sets that day, star = PR. Tap a day -> history view of that day.
  Double-tap a day -> open that day's log (works for backfilling empty days too).
- This month vs same date last month, average RIR.
- Latest records, muscle balance bars, coach notes, main lifts strip.
- Report button (bottom): opens a chooser sheet -> Overall report or Weekly report (This week / Last week).
  Both download as PDFs generated fully offline.

REPORT (rule-based, no network)
- Top 3 priorities (each with action + a measurable check), going-well list, Do / Don't lists,
  per-lift cards, "Reading your graphs" for every screen, all findings, and stated limits.
- Muscle balance: hard sets per muscle/week, push:pull, quad:posterior, upper/lower share, frequency.

Notes
- Not tested on a real device or against live CDNs (Chart.js was stubbed in browser tests).
- The report cannot see food, sleep or stress; it only reads your logged sets.
- Strength Intelligence 1RM is effort-adjusted (reps + RIR); Progress charts use logged reps.
- Single tap on a calendar day waits ~300 ms to tell it apart from a double-tap.

WEEKLY REPORT (report-weekly.js, ReportPDF.renderWeekly)
- One Mon-Sun week vs the previous logged week (same days when the week is still in progress).
- Per split day (hard sets, volume, avg RIR vs last time), per muscle (hard sets vs the 10-20 range),
  per lift (best set vs previous session, estimated 1RM change), effort (RIR spread), rep ranges,
  records, 3 priorities, do / don't, and a next-week plan (set targets per muscle, double-progression
  target per lift).
- Every suggestion carries a one-line "why" and an evidence label (Strong / Moderate / Practical), and
  the PDF ends with the research behind the rules (Schoenfeld 2016/2017, Refalo 2023 etc.).
- The overall report now carries the same why/evidence notes and a science section.
- Service worker cache: plate-progress-v54-weekly.

UPDATE 3 - ROTATION, LOCKED WEEKLY REPORT
- Split rotation now follows the calendar (scheduledDay in index.html, used by Home and the Log tab's
  default day): the day after your last logged day is due the next day, and so on. A skipped day is
  "missed" (Home shows "Missed Lower 1 yesterday - Do it today instead") and today shows the day after
  it. After a break longer than one full cycle it falls back to "the day after the last logged one".
- (superseded by UPDATE 6) Weekly report opens when its week ends (Monday 00:00 local). The Home report card and the chooser sheet show
  a live countdown while it is locked. When it opens: a toast, a NEW badge on the report card (cleared
  once you open the chooser), and an OS notification only if you had already allowed notifications.
- All reports unlock after 2 logged working sets (warm-ups do not count). Overall reports built from
  under 3 sessions are marked "EARLY REPORT" in the PDF.
- DB_META.weeklyNotified / weeklySeen remember which week was announced / seen.
- Service worker cache: plate-progress-v55-lock.

UPDATE 4 - TODAY CARD
- A day with sets logged but exercises still untouched now shows "in progress" (x of y exercises, progress bar, remaining exercises, Continue / Finish for today). "Done for today" appears once every exercise has sets or you tap Finish (DB_META.finishedDate). Cache v56-progress.

UPDATE 5 - REST DAY
- Log tab rest day shows the sleeping-monkey photo (rest-monkey.jpg) in a night-sky frame: breathing, floating Zs, snore bubble, twinkling stars, rocking moon, rotating goofy captions, a fake "rebuild" bar, and tap-to-poke (bubble lines escalate). Respects reduced motion. Cache v57-monkey.

UPDATE 6 - REPORTS SECTION
- Home now has a "Reports" section: Overall report (one-tap download) and, under it, Weekly report ->
  "Weekly reports" popup.
- A week's report opens on the week's LAST DAY (Sunday 00:00 local) once that week has 2+ working sets.
  Generate it on Sunday after your session to include it; every week stays listed to re-download.
- Popup: "Next report" box with a live countdown, then "Available now" (up to 8 weeks, newest first,
  NEW tag on the unseen one) each with its own Download button.
- Ready toast / NEW badge fire when a week opens. Cache v58-reports.


UPDATE 7 - ACCESS CARD + PROFILE
- New files: gate.js, profile.js, faces.js, faces-set.js, faces/set/*.jpg (your face pictures), tools/install_faces.py.
- Gate shows ONLY on a cold open (page load). Navigating, backgrounding or returning never re-shows it.
  New user: setup wizard (name, face, body stats, plan) -> card issued -> swipe -> ACCESS GRANTED -> Home.
  Existing user without a profile: one-time popup (can tap Later; asked again next open until saved, never again after).
  Returning user: card -> swipe. Card can be dragged anywhere; slide it through the reader in ~0.3-1.5 s.
  "Tap to scan instead" and Enter on the card are the no-drag fallbacks.
- Faces: arrows, swipe or tap the photo; the "your own photo" slot only appears after every face was viewed. Pictures are embedded in faces-set.js (shown whole, centred, never cropped).
- Header avatar opens the profile sheet (edit, body log, BMI/lean mass, weight trend). Name appears in the Home greeting.
- Profile is included in Export/Import backup.
- TO SWAP FACES: python3 tools/install_faces.py <folder of images>, then paste the printed ./faces/set/NN.jpg lines
  into APP_SHELL in sw.js and bump the cache name.

UPDATE 8 - NEW SWIPE MACHINE
- Wall terminal with screen, progress meter and a slot at the bottom. The card hangs below it; its top edge locks into the slot
  and can never be dragged above the machine.
- Forgiving read: any speed works, either direction, a wobbly finger is fine. Only an instant flick asks you to go a touch slower.
  Releasing mid-swipe just resets quietly. "Tap to scan instead" and Enter on the card always work.

UPDATE 9 - SOUNDS + ONE-WAY SWIPE
- gate-sounds.js embeds three trimmed/levelled sounds: swipe (card click), accept (Apple Pay), deny (94).
- Only a swipe to the RIGHT grants access, from wherever the card sits in the slot (middle included). Swiping left never does.

UPDATE 10 - High-detail muscle body (body-pro.glb)
 * New body-pro.glb: Tripo muscle figure, meshopt-decoded, simplified 1.9M -> 130k triangles
   (quadric edge collapse), split into chest / back / shoulders / arms / legs / core / neutral
   (head+neck, not selectable). Plain GLB, works with three r128 GLTFLoader.
 * stats3d.js loads body-pro.glb first, falls back to body.glb, then the procedural body.
 * Check the Tripo licence/terms for your plan before shipping commercially.

UPDATE 11 - Body map (front/back pins + cards)
 * Stats tab now defaults to two standing figures (front + back, pre-rendered from the 3D model:
   body-front.webp / body-back.webp) with a pin per muscle group. Tap a pin: a card opens under the
   figures (status, hard sets vs 10-20 target, vs last week, 4-week bars, top exercises, est. 1RM, note).
 * No more highlight/dimming. Pins are coloured by recovery: green Ready, amber Recovering (trained
   today/yesterday), red Overdue (7+ days), grey No data.
 * Switch view from the Stats tab (Front & back | 3D) or Profile > Stats body. In 3D you can switch
   the model (New detailed | Classic). Full-screen always opens the rotating 3D model; pins fade
   in/out as the body turns, tapping one shows a floating card.
 * Groups are still the 6 general ones; finer groups will come with the exercise-JSON update.

UPDATE 12 — off-plan days, log-based stats, RIR wheel, body map polish
- Home/Log now work out what a session really was from the exercises logged (session-infer.js).
  1-3 off-list exercises of the same muscles stay the same day; a different mix is named
  ("Full body", "Upper body", "Push", "Pull"...). Home ring/week/cards follow the logs, not the plan.
  Off-plan sessions are shown on Home only (not on the Log tab).
- Rotation: off-plan days no longer push the schedule off (Monday stays Upper 1).
- Stats are by muscle group from logs; same exercise across days pools by name (identity).
  Cards also show "worked indirectly" (e.g. pullovers -> arms/chest) separate from "last trained".
- RIR in the set dialog is a scroll-snap wheel (— / 0 / 1 / 2 / 3 / 4 / 5+).
- Stats: model switch removed from the tab; choose Front&back vs 3D and New/Old model in Profile.
  Old model now has its own front/back images. Fullscreen: smaller rotating model, pin -> line -> card.
- Perf: session inference cached per data revision.

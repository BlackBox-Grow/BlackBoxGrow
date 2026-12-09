==============================================================
  BLACKBOXGROW  —  Breeding & Grow Diary
  version 0.6.0  (formerly BlackBoxGreens)
==============================================================

BlackBoxGrow keeps track of cannabis / plant grows and breeding
projects: diaries, timers, countdowns, crosses, and an interactive
"network web" of strains and their parents.

Everything you enter is stored ON YOUR DEVICE. Nothing is sent to
any server. Back up with Export (see section 8).


--------------------------------------------------------------
 1. INSTALLING
--------------------------------------------------------------

WINDOWS
  1. Unzip "BlackBoxGrow-win.zip" anywhere (e.g. Documents).
  2. Open the folder and double-click "BlackBoxGrow.exe".
  3. The app isn't signed yet, so Windows may say
     "Windows protected your PC". Click  More info  >  Run anyway.
     You only need to do this once.
  Tip: right-click BlackBoxGrow.exe > Send to > Desktop (create
  shortcut) to put it on your desktop.

MAC
  1. Unzip "BlackBoxGrow-mac.zip" and drag "BlackBoxGrow.app"
     into your Applications folder.
  2. The FIRST time only: right-click the app > Open > Open.
  3. If macOS says the app "is damaged" or won't open, open
     Terminal (Applications > Utilities) and paste these two lines:
        xattr -cr /Applications/BlackBoxGrow.app
        codesign --force --deep -s - /Applications/BlackBoxGrow.app
     then open it again. (This gives the app a local signature;
     it's needed because the app isn't signed by Apple yet.)
  Apple Silicon (M1/M2/M3/M4) and Intel Macs each have their own
  zip — use the one that matches your Mac
  (Apple menu > About This Mac).

IPHONE (home-screen app)
  1. Open your BlackBoxGrow web address in SAFARI
     (e.g. https://YOURNAME.github.io/blackbox-greens/ — or your new
     address if you renamed the repo).
  2. Tap the Share button > "Add to Home Screen" > Add.
  3. Open it from the new icon. It runs full-screen and works
     offline after the first visit.
  Android: open the address in Chrome > menu > "Install app".

NOTE: Each device keeps its own data. To move or share data
between devices, use Export / Import (section 8).


--------------------------------------------------------------
 2. THE BASICS
--------------------------------------------------------------

  Home screen ........ all your projects + the strain catalog
  ⚙ (top right) ...... Settings: theme, units, sounds, backups
  BLACKBOXGROW logo .. tap it any time to go back Home
  Esc / tap outside .. closes a popup


--------------------------------------------------------------
 3. STARTING A PROJECT
--------------------------------------------------------------

  Home > "+ New project", then choose:

  BREEDING  — crosses, generations (F1–F6, BX, S1, IBL),
              lineage web. Opens on the NETWORK tab.
  GROWING   — diary, timers, countdowns, stage tracking.
              Opens on the HUB (ring) tab.

  Also pick: name, indoor / outdoor / greenhouse, start date,
  and whether to include the known strain library in the web.

  Linking: a breeding project and a grow project for the same
  batch can be linked (project > PROJECT tab > Link).


--------------------------------------------------------------
 4. HUB (the ring screen)
--------------------------------------------------------------

  Everything on the Hub is one of three things: what stage you're
  in, how long since you did something, or how long until
  something is due. The rings are buttons — tap them.
  Press ? (top right of the rings) any time for a quick guide.

  CENTER ......... day of the project, current stage, day in stage.
                   TAP IT to quick-log: actions appear in a circle
                   around the center — tap what you did, then LOG.
                   "Full entry…" opens the complete diary form.
  OUTER RING ..... the stages (seedling > veg > flower > dry >
                   cure > done). TAP A STAGE to move the project
                   to it (you'll be asked to confirm).
  COLORED RINGS .. your timers (up to 5 shown, listed under the
                   rings). Watered is always blue, Fed always
                   orange; other timers get their own colors. They fill as
                   days pass. TAP A RING for details + ✓ Done.
                   RED PULSING = overdue.

  TIMER TYPES
   • "Days since" counts UP from the last time you did something
     (watered, fed, flushed…). Set "target every N days" and the
     ring is full at the target, then turns red when you're past
     it. ✓ Done (or logging that action) resets it to 0.
   • "Days until" counts DOWN to a date (flip, harvest, end of
     cure…). 📅 downloads a calendar file — open it to add the date
     (with a reminder) to your phone or computer calendar. If it has
     a linked action (or "every N days"), logging that action rolls
     it forward to the next date.
   • A timer resets on its LINKED ACTION. A timer named "Feeding" or
     "Watering" with no link still matches "fed" / "watered". Tap a
     red ring to see why it's overdue.

  WATERED & FED are countdowns ("days until"). New grow projects
  set them from your growing medium:
     Soil ... water every 3 days (2–4), feed every 6 (about every
              2nd watering)
     Coco ... water every day (1–2), feed every watering
     Hydro .. no watering timer; "Reservoir / fed" every 7 days
  Logging "watered" / "fed" (or ✓) sets the next one that many days
  ahead. Change the numbers any time (tap the timer > ✎ Edit). If
  you change the medium in the PROJECT tab, the app offers to update
  them — nothing changes unless you tap Update. In late flower it
  suggests watering a day sooner. Calendar days are a starting
  point: water when the pot feels about half its wet weight (lift
  test) or the top 1–2 in of soil is dry.
  Everything else (transplanted, burped jars, pH checked,
  defoliated, trained, topped, flushed…) stays "days since". You can
  still pick either type when adding a timer.

  WEEK SHAPE — the 7-sided shape behind the day number
   • One piece per day of the calendar week. Sunday is the top piece
     (12 o'clock), going clockwise; each day lights one more piece,
     past days stay lit and today's piece glows brightest. It resets
     every Sunday.

  YEAR DIAL — the ring of ticks around the outside
   • The 12 long ticks are MONTHS, January at the top. The current
     month glows and pulses; past months stay lit.
   • The 9 short ticks after each month are about 3 days each and
     light up as the month goes on.
   • Your next WATERING glows BLUE on its tick and your next FEEDING
     glows ORANGE; the one after that glows dimmer in the same
     color (e.g. every 3 days: bright on day 3, dim on day 6). Both
     on the same tick = half blue, half orange. RED PULSING =
     overdue.

  METERS (under the hub) — grow progress that fills slowly
   • GROW WEEKS: a bar across the whole planned grow, one tick per
     week, harvest marked at the end ("WK 6 / 15").
   • STAGE: each stage as a block sized by its planned length;
     finished stages are solid, the current one fills day by day
     ("VEG · D16 of ~28 · ~12 left").
   Tap a meter for details.
   The plan comes from a countdown named "Harvest", the strain's
   flowering time, or defaults — change it with "Edit plan" or
   PROJECT tab > Grow plan.

  PILLARS — three scores in the left panel (tap for what's off):
   • Climate: temperature & humidity readings in range (last 14 days)
   • Feeding: pH & EC readings in range (last 14 days)
   • Care:    schedules (watered, fed, "days since" targets) that
              are on time right now
   Green ≥ 80% · orange 50–79% · red < 50%.

  SIDE PANELS
   • Left: all timers (tap one for details), NEXT UP — whatever
     is due soonest — and the Pillars.
   • Right: live mini-charts from your diary (height, pH, EC,
     temperature, humidity) and your last entry.


--------------------------------------------------------------
 4b. GRAPHS TAB
--------------------------------------------------------------

  Pick a graph from the two rows at the top. Hover (or tap) any
  point for its value; tap a strain dot to open that strain.

  STRAIN GRAPHS (use the same filters as the Network tab)
   • Trait radar ...... overlay up to 4 strains: THC, CBD, yield,
                        flowering time, height, mold resistance,
                        stability.
   • Triangle ......... where strains sit between Indica / Sativa /
                        Ruderalis (street label), or switch to
                        THC / CBD / CBG (chemotype).
   • Scatter .......... pick any two traits for the X and Y axes.
   • Origin map ....... glowing world map of strain origins, with
                        parent -> child lines.
   • Terpene wheel .... which terpenes dominate — all strains, or
                        one strain.
   • Aroma wheel ...... which smells dominate (aroma, or flavor
                        when no aroma is listed) + top-10 list.
   • Effects wheel .... reported effects, same style + top-10 list.
   • Difficulty ....... how many strains are easy → expert. Tap a bar
                        to list them. Few library strains are rated
                        yet — it fills in as you or your AI rate them.
   • Particle terrain . 3D landscape of where strains cluster for
                        two traits you choose. Drag to rotate.
  Note: the starter library mostly has lineage, species mix and
  origin only, so some strain graphs stay sparse until the
  researched library (Phase 2) or your own imported strains.

  GROW GRAPHS (from this project's diary)
   • Growth curve ..... height by day; one line per plant.
   • Feed & water ..... pH, EC and water, each on its own chart.
   • Climate .......... temperature and humidity waves.
   • Timeline ......... stages + every logged action on one track,
                        with countdown dates and TODAY marked.
   • Grow vs grow ..... overlay this grow against up to 4 other
                        projects, lined up by day number.


--------------------------------------------------------------
 4c. POTENTIAL × (CROSS PREDICTOR)
--------------------------------------------------------------

  Predicts what seeds from (A) × (B) will likely grow into. It
  gives honest odds, not promises: when it says 70%, that should
  happen about 70% of the time.

  PICKING PARENTS
   • Drag a strain from the list onto (A) or (B), tap a strain to
     fill the next empty square, or tap a square to search.
     (On phones: tap a square.)
   • "My plants" lets you use one of YOUR plants as a parent. Tap
     ✎ Measured traits on it to enter what that plant actually
     showed (type, lab THC/CBD, flowering weeks, auto) — the
     predictor uses those instead of the strain's averages.
   • If a name covers more than one plant (same-name versions or a
     duplicate of your own), it asks which one you mean.
   • The letter on each strain is its DATA GRADE for predicting:
       A = blue · B / C = green · D / F = red
     It updates live as you add parents. D / F parents still work,
     with a warning and wider ranges. Research them (Settings >
     Research template) for sharper predictions.

  CROSS TYPES
     F1  A × B
     F2  F1 × F1 — widest spread, hidden traits come back
     BX  F1 back to (A) or (B) — ~75% that parent, more uniform
     S1  (A) pollinates itself — recessives can show (~25%)

  WHAT YOU GET
   • PUNNETT SQUARE: a coloured dot per parent moves around the
     square; once both are in, it shows the real gene pairs for
     the THC / CBD gene or the auto gene.
   • 1,000 simulated seeds grouped into the TOP 6 PHENOTYPES, each
     with its % of seeds, flowering, THC (and CBD) ranges.
     Radar / Triangle switch.
   • WHY: the reasoning behind every prediction.
   • GOAL: tap ☆ on a phenotype → "Pop N seeds for a 90% chance of
     at least one" (regular or feminized, ~90% germination).
     ★ Save it — it shows in the PHENO tab with a 🔮 PREDICTED
     badge so it's never mixed up with real plants.

  HOW IT WORKS
   • THC vs CBD type: one gene (BT/BD), passed on like a Punnett
     square. Autoflower: one recessive gene. These are near exact
     when the parents' types are known.
   • Flowering and THC: many genes. Seeds land around the parents'
     average; the spread depends on how true each parent breeds
     (stability, or generation: IBL / landrace tight, polyhybrid
     wide).
   • Tested on 305 known crosses in the library (hide the child,
     predict it from its parents): THC landed inside the predicted
     range 78% of the time, flowering 80% (aim: 80%).
   • Ranges assume a TYPICAL INDOOR GROW — light, feeding and
     climate shift THC and flowering.
   • NOT PREDICTED: mold, pest and herm resistance, and yield.
     These are rarely recorded reliably for strains, so any number
     would be a guess.

--------------------------------------------------------------
 5. DIARY / LOG
--------------------------------------------------------------

  "+ Entry" records: date, stage, height, pH, EC, temperature,
  humidity, light hours, water, actions and notes.

  • Every entry shows ▲/▼ changes compared with the entry before it.
  • TRENDS draws lines for height, pH, EC, temp and humidity once
    you have two or more entries.
  • 🪴 Plants: track the whole batch as one, or split it into
    individual plants (#1, #2… for pheno hunts). Entries can be
    for the batch or for one plant, and the list can be filtered.


--------------------------------------------------------------
 6. STRAINS & THE AI RESEARCH FILE
--------------------------------------------------------------

  STRAINS tab (or Home > Open catalog):
   • Search, and filter: ALL / MINE / LIBRARY / POTENTIAL ×
   • "+ Add strain" — fill in the form by hand. "{ } Raw JSON"
     lets you edit every field directly.
   • "☑ Select" — pick many strains and apply changes to all of
     them at once: add/remove tags, mark as potential crossing,
     set a field (chemotype, generation, breeder, mold resistance…),
     export, or delete.

  RESEARCHING STRAINS WITH YOUR AI (Claude, ChatGPT, Gemini…):
   1. Settings > "Research template (JSON)" downloads
      blackboxgrow-research-template.json
   2. Give that file to your AI and type:  Run this template
   3. The AI asks two things: which strains, and which sources
      (Leafly, AllBud, SeedFinder, Kannapedia, breeder sites,
      Weedmaps, CannaLib, or another site). Skip = Leafly only.
   4. It fills 42 fields per strain plus "other data" (versions,
      source conflicts, awards…) and grades each one A–F.
   5. Save the JSON block it gives you as a .json file, then
      STRAINS > "⇪ Import .json" (or Settings > Import file).
  Strains already in your list get the new data added (anything
  the AI didn't find is left as it was; a different lineage is
  kept under "Other claimed lineages"). New strains are created
  with the tag "researched". The grade and extras (reviewer %,
  rating, conflicts, versions…) show at the bottom of the strain.
  Strains you research yourself are never overwritten by later
  library updates.
  Source grades: A = lab / DNA / breeder, B = Leafly / SeedFinder,
  C = AllBud / Weedmaps / CannaLib, D = unverified.
  Old filled files from the previous "AI strain template" still
  import as before.

  SCIENCE vs STREET TERMS
   • Chemotype is the scientific label:
       Type I = THC-dominant   Type II = balanced THC:CBD
       Type III = CBD-dominant Type IV = CBG-dominant
   • Indica / Sativa / Ruderalis % is kept as a street label for
     plant shape, leaf width and flowering time — not chemistry.

  STRAIN LIBRARY (v8): 536 strains — landraces, classics, OG/Chem,
  Cookies/Gelato family, modern dessert strains, CBD lines and
  autoflowers. Checked against free public sources (Dec 2026):
    • Leafly — every strain checked by hand; lineage, THC/CBD,
      terpenes, aliases, breeders
    • SeedFinder — breeders, flowering time, same-name versions
    • AllBud — lineage, THC range, effects, flavors
    • Kannapedia — DNA sample IDs + nearest-relative notes
  When sources give different numbers, the library uses a weighted
  average (lab/DNA/breeder ×3, Leafly/SeedFinder ×2, others ×1) and
  lists each source. Every strain has a data grade (A–F) based on
  how complete it is, how strong its sources are and how sure the
  identity is. "Kush" is a phenotype group, not a single strain.
  Same-name strains that are different plants are listed in
  RESEARCH-LIST.txt.

  RUDERALIS is not a strain — it's the wild type that autoflowering
  genetics come from, so it's a CATEGORY (like indica/sativa), not a
  library entry. Autoflowers just say so in their lineage notes.
  NETWORK > Color by "Flowering" colors every strain as Photoperiod
  or Autoflower, with a key; the Flowering toggles (Photo / Auto /
  Unknown) show or hide each group. "Fast version" strains count as
  Photo — they're quick photoperiods. Ruderalis isn't in the Street
  type filter (autos are under Flowering); mostly-ruderalis strains
  are sorted as indica / sativa / hybrid by the rest of their mix.

  SORTING STRAINS: the Strains list has a sort menu — Name, Most data,
  Best confidence, THC, CBD, Fastest flowering, Recently updated. The
  "data %" bar on each strain shows how much of its individual-plant
  info is filled in (lineage, chemistry, terpenes, flowering, height,
  yield, resistance, origin, sources). 100% sorts to the top.

  Use RESEARCH-LIST.txt and the research template for the rest. A
  researched import fills in the library entry (same dot in the web,
  your tags kept).


--------------------------------------------------------------
 7. NETWORK WEB
--------------------------------------------------------------

  Each dot is a strain. ARROWS point from parent -> child.
  Big dots = strains with many offspring (foundation strains).
  Press ? (bottom right of the web) any time to see the controls.

  MOVING AROUND
  • Zoom: scroll wheel, pinch, or the  +  −  buttons.
  • Pan: drag on empty space.   ⤢ fits everything on screen.
  • Find strain: type a name and press Enter — it jumps there.
  • ◀ Back returns to the strain you were looking at before.
  • Tapping a dot smoothly centers it on screen.

  EXPLORING A FAMILY
  • Tap a dot: its ancestors light up (theme color) and its
    descendants light up (orange); everything else fades.
  • The details panel lists PARENTS and OFFSPRING as buttons —
    tap one to jump straight to it. (On phones, tap ▸ to expand
    the panel.)
  • 🌳 FAMILY TREE (button in the panel, or "Tree" at the bottom):
    shows the selected strain as a neat tree — great-grandparents,
    grandparents, parents above; offspring below, labeled by row.
    Tap any dot in the tree to re-center the tree on it.
    "Web" switches back.

  CUSTOMIZING
  • COLOR BY: species mix, chemotype, THC, origin (by world region,
    with a key), flowering type,
    mold resistance, generation.  SIZE BY: offspring, flowering
    weeks (bigger = longer flowering), stability, or uniform.
  • NAMES fade in as you zoom and are clearest in a soft circle in
    the middle of the screen (they fade toward the edges), so you
    never get a wall of text. Bigger strains show their names
    first; where two names would overlap, the bigger strain wins.
  • Toggles (street type, chemotype, flowering, min THC, mine /
    library, potential crossing only) filter the web live.
  • Drag a dot to move and pin it. Double-click to unpin.
  • Your own strains have a ring around them. Potential-crossing
    strains have a second white ring. Dashed dots are parents that
    aren't in your catalog (tap one, then "+ Add to catalog").


--------------------------------------------------------------
 8. CROSSES (breeding projects)
--------------------------------------------------------------

  "+ Cross" records mother (♀), father (♂), generation, date,
  seeds collected and how many germinated (germination % is shown).
  "Save as strain" adds the offspring to your catalog with its
  parents, so it appears in the network web.

  Coming in Phase 3: the Potential Crossing screen — drag strains
  into (A) × (B) slots to predict the top 6 phenotypes, save one as
  a goal, score Goal Match %, and graduate lines to IBL profiles.


--------------------------------------------------------------
 9. BACKUP, MOVING DEVICES, SHARING
--------------------------------------------------------------

  • Settings > "Export everything" saves one backup file of all
    projects and your strains. Do this regularly.
  • Project tab > "Export project" saves just that project — send
    it to a helper by AirDrop, text or email.
  • "Import file" (Home or Settings) loads either kind of file.
    If the project already exists, import MERGES: new entries,
    timers, crosses and plants are added; nothing is overwritten.
  • Settings > "Erase all data" wipes this device. Export first!


--------------------------------------------------------------
 10. VOICE LOGGING (Siri / Google Assistant)
--------------------------------------------------------------

  Settings > "Siri / voice setup" shows your personal link and the
  steps to build an iPhone Shortcut ("Hey Siri, log grow"). Saying
  an action like "watered" or "fed" logs it and resets its timer;
  anything else is saved as a note. Voice links open the phone
  (home-screen) version, not the desktop apps.


--------------------------------------------------------------
 11. SETTINGS
--------------------------------------------------------------

  Themes ......... Ember (red), Amber Resin (orange),
                   Limonene (yellow), Cryo (blue),
                   Chlorophyll (green), Anthocyanin (purple),
                   Trichome (white)
  HUD intensity .. clean / balanced / full
  Units .......... metric (cm, °C) or imperial (in, °F).
                   Data is stored in metric and converted for display.
  Sound effects .. on/off + volume
  Low-power ...... turns off particles, glow and blur (battery saver)
  Notifications .. alerts for due countdowns and overdue timers
                   while the app is open / installed


--------------------------------------------------------------
 12. TROUBLESHOOTING
--------------------------------------------------------------

  • Lost data after clearing browser history (iPhone): home-screen
    apps share Safari's storage on some iOS versions. Export backups.
  • "Storage full": export a backup, then delete old projects.
  • Web looks tangled: Network > "⟲ Re-settle web".
  • Something broken? Note what you tapped and what happened.


--------------------------------------------------------------
 13. PHOTOS
--------------------------------------------------------------
  Diary entry > "📷 Add photo" (camera or library). Photos are
  resized and stored on this device. Tap a thumbnail to view;
  ◀ ▶ steps through every photo in the project; "⇆ Compare…" shows
  two photos side by side with how many days apart they are.
  Exports ask whether to include photos (they make files bigger).


--------------------------------------------------------------
 14. TARGET RANGES & PROBLEMS
--------------------------------------------------------------
  Pick the growing medium (soil / coco / hydro) when creating a
  project or in the PROJECT tab. Diary readings are checked against
  general targets for the stage: pH (by medium), EC, temperature,
  humidity, light hours. Out-of-range values show ⚠ with the target.
  These are general guidelines — your nutrient line or breeder may
  differ.

  "Problems spotted" in a diary entry tags pests/diseases. Tapping
  the tag opens the GROW REFERENCE (also on the Home screen):
  17 pests, diseases and problems with symptoms, what favors them,
  when to watch, and prevention — built from McPartland 1996,
  Punja 2021, the HLVd review (2023) and Cranshaw 2019.
  General guidance, not a diagnosis.


--------------------------------------------------------------
 15. DRY / CURE (grow projects)
--------------------------------------------------------------
  "Start drying" on harvest day (enter the wet weight), log readings
  (temperature, room humidity, jar humidity, weight), then "Move to
  jars". Shows days drying/curing, weight loss %, charts, and warns
  when readings leave the general targets. "Burped jars" logs a burp;
  "Add burp timer" puts a daily ring on the Hub.


--------------------------------------------------------------
 16. PHENO HUNT SCORECARDS
--------------------------------------------------------------
  Needs individual plants (Diary > 🪴 Plants). Score each plant 1–10
  per trait; change traits and weights with "⚖ Traits & weights"
  (weight 2 = counts double). Plants are ranked by a 0–100 total.
  "☆ Keeper" marks winners and can add them to the Vault as mothers.


--------------------------------------------------------------
 17. GENETICS VAULT
--------------------------------------------------------------
  Shared by all projects (VAULT tab or Home > Open vault):
   • Pollen and seeds — quantity, storage, germination tests (%).
   • Mothers / keepers — with HLVd test result.
   • Clones — which mother they came from and how many rooted.


--------------------------------------------------------------
 18. LOOK & COLOR CODING
--------------------------------------------------------------
  Settings > Mode: Dark, Light, or Auto (follows your device).
  Every timer has its own color; that color tints its ring on the
  Hub and marks the matching action everywhere — quick-log circle,
  diary entries and the timeline graph.


--------------------------------------------------------------
 ROADMAP
--------------------------------------------------------------
  Next:    verify the strain library (RESEARCH-LIST.txt).
  Phase 3: Potential Crossing predictor, goals, Goal Match %,
           IBL profiles.
==============================================================


--------------------------------------------------------------
 WHAT'S NEW IN 0.6.0
--------------------------------------------------------------
  • POTENTIAL × tab: cross predictor (see section 4c) — drag
    strains or your own plants into (A) × (B), F1 / F2 / BX / S1,
    live data grades, animated Punnett square, top 6 phenotypes,
    reasoning, seeds-to-pop calculator, predictions saved to the
    Pheno tab with a PREDICTED badge.

--------------------------------------------------------------
 WHAT'S NEW IN 0.5.2
--------------------------------------------------------------
  • Wider workspace on big screens (uses ~91% of the window).
  • Flowering color key: Fast version folded into Photoperiod.
  • Network lines between strains are a little thicker.
  • Opening a strain in the network slides the zoom / Web / Tree
    controls to the left so the panel no longer covers them.

--------------------------------------------------------------
 WHAT'S NEW IN 0.5.0
--------------------------------------------------------------
  • New logo: a black box with a sprout growing out the top.
  • Hub: Sunday sits at the top of the week shape; past days are
    brighter. The outer ring is now a YEAR DIAL (months + ~3-day
    ticks) that shows your next watering (blue) and feeding
    (orange), the one after dimmer, overdue in red.
  • Watered / Fed are countdowns set from your growing medium.
    Steady colors: watered always blue, fed always orange.
  • Network: bigger size differences, more spread out, names fade
    in as you zoom and are clearest in the middle of the screen
    (soft spotlight). New "Size by: Flowering weeks" (bigger =
    longer). Ruderalis left Street type; Fast left Flowering.
  • Graphs: Aroma wheel, Effects wheel, Difficulty.

--------------------------------------------------------------
 WHAT'S NEW IN 0.4.0
--------------------------------------------------------------
  • New name: BlackBoxGrow (formerly BlackBoxGreens). Your diaries,
    strains, photos and settings carry over automatically.
  • Strain library v8 (536 strains, multi-source, graded A–F).
  • New research template v3 in Settings, and importing its results.
  • Strains show their data grade and research extras.
  • Old BlackBoxGreens backups still import.
  • Desktop: after installing BlackBoxGrow you can delete the old
    BlackBoxGreens app. Your data stays (it lives in a separate
    folder the new app keeps using).

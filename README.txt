==============================================================
  BLACKBOXGREENS  —  Breeding & Grow Diary
  version 0.3.4
==============================================================

BlackBoxGreens keeps track of cannabis / plant grows and breeding
projects: diaries, timers, countdowns, crosses, and an interactive
"network web" of strains and their parents.

Everything you enter is stored ON YOUR DEVICE. Nothing is sent to
any server. Back up with Export (see section 8).


--------------------------------------------------------------
 1. INSTALLING
--------------------------------------------------------------

WINDOWS
  1. Unzip "BlackBoxGreens-win.zip" anywhere (e.g. Documents).
  2. Open the folder and double-click "BlackBoxGreens.exe".
  3. The app isn't signed yet, so Windows may say
     "Windows protected your PC". Click  More info  >  Run anyway.
     You only need to do this once.
  Tip: right-click BlackBoxGreens.exe > Send to > Desktop (create
  shortcut) to put it on your desktop.

MAC
  1. Unzip "BlackBoxGreens-mac.zip" and drag "BlackBoxGreens.app"
     into your Applications folder.
  2. The FIRST time only: right-click the app > Open > Open.
  3. If macOS says the app "is damaged" or won't open, open
     Terminal (Applications > Utilities) and paste these two lines:
        xattr -cr /Applications/BlackBoxGreens.app
        codesign --force --deep -s - /Applications/BlackBoxGreens.app
     then open it again. (This gives the app a local signature;
     it's needed because the app isn't signed by Apple yet.)
  Apple Silicon (M1/M2/M3/M4) and Intel Macs each have their own
  zip — use the one that matches your Mac
  (Apple menu > About This Mac).

IPHONE (home-screen app)
  1. Open your BlackBoxGreens web address in SAFARI
     (e.g. https://YOURNAME.github.io/blackbox-greens/).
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
  BLACKBOXGREENS logo  tap it any time to go back Home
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
  COLORED RINGS .. your timers (up to 5 shown; each has its own
                   color, listed under the rings). They fill as
                   days pass. TAP A RING for details + ✓ Done.
                   RED PULSING = overdue.

  TIMER TYPES
   • "Days since" counts UP from the last time you did something
     (watered, fed, flushed…). Set "target every N days" and the
     ring is full at the target, then turns red when you're past
     it. ✓ Done (or logging that action) resets it to 0.
   • "Days until" counts DOWN to a date (flip, harvest, end of
     cure…). 📅 downloads a calendar file — open it to add the date
     (with a reminder) to your phone or computer calendar.

  WARPS (the dotted rings) — grow progress at a glance
   • Top warp ............ DAYS: one dot per day of the current grow
                            week (7 dots).
   • Big bottom warp ..... WEEKS: one dot per week of the whole planned
                            grow; the dashed-ringed dot is the planned
                            harvest week.
   • Inner bottom warp ... STAGE: dots for the planned days of the
                            current stage; resets at each new stage.
   Lit dots = done, the pulsing dot = now (red = past the plan),
   dim dots = still to come. Tap a warp for "Week 6 of 13 · 46%".
   The plan comes from a countdown named "Harvest", the strain's
   flowering time, or defaults — change it with "Edit plan" or
   PROJECT tab > Grow plan.

  PILLARS — three scores in the left panel (tap for what's off):
   • Climate: temperature & humidity readings in range (last 14 days)
   • Feeding: pH & EC readings in range (last 14 days)
   • Care:    "days since" timers that are on schedule right now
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

  ADDING A STRAIN WITH YOUR AI (Claude, ChatGPT, Gemini…):
   1. Settings > "AI strain template" downloads
      blackbox-greens-strain-researcher.json
   2. Upload that file to your AI and type, for example:
        Fill this out for Blue Dream by Humboldt Seed Organization.
   3. Save the AI's reply as a .json file.
   4. STRAINS > "⇪ Import .json" and pick that file.
  The AI marks every number with a confidence level:
   HIGH = DNA test / lab results / research
   MEDIUM = breeder-stated or one lab result
   LOW = crowd reports or unsourced
   DISPUTED = sources disagree
  Sources it used are listed at the bottom of the strain.

  SCIENCE vs STREET TERMS
   • Chemotype is the scientific label:
       Type I = THC-dominant   Type II = balanced THC:CBD
       Type III = CBD-dominant Type IV = CBG-dominant
   • Indica / Sativa / Ruderalis % is kept as a street label for
     plant shape, leaf width and flowering time — not chemistry.

  STRAIN LIBRARY (v4): 495 strains — landraces, classics, OG/Chem,
  Cookies/Gelato family, modern dessert strains, CBD lines and
  autoflowers. Checked against free public sources (Nov 2026):
    • Leafly — lab median THC/CBD % + terpene ranking (original 88)
    • AllBud — indica/sativa %, THC range, lineage, effects, flavors,
      aromas (about 330 new strains)
    • SeedFinder — breeder-stated lineage + flowering days (about 350)
    • Kannapedia — DNA sample IDs + nearest-relative notes (59)
  Lineage is MEDIUM confidence when two sources agree, LOW when only
  one source lists it, DISPUTED when they disagree (both kept in the
  notes). THC on the new strains is AllBud's listed range (LOW) until
  Leafly lab data is added — those strains carry the tag
  "needs-leafly". Open a strain to see its sources and notes.

  SORTING STRAINS: the Strains list has a sort menu — Name, Most data,
  Best confidence, THC, CBD, Fastest flowering, Recently updated. The
  "data %" bar on each strain shows how much of its individual-plant
  info is filled in (lineage, chemistry, terpenes, flowering, height,
  yield, resistance, origin, sources). 100% sorts to the top.

  Use RESEARCH-LIST.txt and your AI for the rest. A researched import
  replaces the library
  entry (same dot in the web, your tags kept).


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
    mold resistance, generation.  SIZE BY: offspring, stability,
    or uniform.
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

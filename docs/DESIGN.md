# Asimov World — Design Document

> Status: draft v0.1 · Scope: version 1 (web), with VR planned for version 2

## 1. Vision

An explorable, time-aware 3D atlas of Isaac Asimov's unified Robots / Empire / Foundation universe.
You scrub through roughly 20,000 years of future history, watch the galaxy change, and see exactly
where and when each book, and each part of each book, takes place.

It is built for **fans who have read at least some of the books**. By default it shows everything. An
optional **spoiler horizon** limits the atlas to what the reader has already unlocked, so it is safe to
open halfway through the saga.

### Pillars

1. **The galaxy is the interface.** There are no separate pages: worlds, books, characters and threads
   all show up on (or around) one 3D galaxy.
2. **Time is the main control.** Everything has a date, and the slider changes what the galaxy looks like.
3. **Spoiler-safe when you want it.** Everything is open by default; with the spoiler horizon on, nothing
   is shown before the book that reveals it.
4. **Retrofuturistic.** The far future as imagined in the 1950s, when the books were written.
5. **Our own words.** Original summaries and analysis only, with no reproduced text (see §11).

## 2. Canon

Only books written by Asimov. Each book has a `canonStatus`:

| Group               | Works                                                                                                                               | Status  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Robot short stories | _I, Robot_; _The Rest of the Robots_; _The Complete Robot_; _Robot Dreams_; _Robot Visions_; _The Bicentennial Man_; _Mirror Image_ | core    |
| Robot novels        | _The Caves of Steel_; _The Naked Sun_; _The Robots of Dawn_; _Robots and Empire_                                                    | core    |
| Bridge              | _Mother Earth_ (novella)                                                                                                            | core    |
| Empire              | _The Stars, Like Dust_; _The Currents of Space_; _Pebble in the Sky_; _Blind Alley_ (story)                                         | core    |
| Foundation prequels | _Prelude to Foundation_; _Forward the Foundation_                                                                                   | core    |
| Foundation          | _Foundation_; _Foundation and Empire_; _Second Foundation_                                                                          | core    |
| Foundation sequels  | _Foundation's Edge_; _Foundation and Earth_                                                                                         | core    |
| Edge cases          | _The End of Eternity_ (hinted link); _The Positronic Man_ (co-written with Robert Silverberg)                                       | flagged |

Not included: the _Second Foundation Trilogy_ (Benford/Bear/Brin), other authorized pastiches,
and the TV and film adaptations.

Story collections overlap (_The Complete Robot_ reprints most of _I, Robot_), so the atlas works at the
level of **stories**. A collection is just a list of the stories in it.

## 3. Core experience (v1)

The galaxy fills the whole screen. Every control floats over it as a small, translucent HUD plate,
so the 3D view always has the most room.

```
┌──────────────────────────────────────────────────────────────────┐
│ ┌────────────┐                                ┌────────────────┐ │
│ │ASIMOV WORLD│                                │ ENCYCLOPEDIA   │ │
│ ├────────────┤                                │ GALACTICA      │ │
│ │ GALAXY     │        ·  3D GALAXY  ·         │ (only while a  │ │
│ │ SOL        │     fills the whole screen     │  world is      │ │
│ │ CORE       │                                │  selected;     │ │
│ │ PERIPHERY  │                                │  × / Esc)      │ │
│ │ ◐ GLOW     │                                └────────────────┘ │
│ └────────────┘                                                   │
│ ┌──────────────────────────────────────────────────────────────┐ │
│ │ 12067 G.E. ══ book bands / time slider (chronometer) ═══════ │ │
│ └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

On small screens the viewport buttons become one row under the nameplate and the encyclopedia
becomes a bottom sheet above the chronometer.

### 3.1 The galaxy

- A stylized spiral galaxy with Sol placed realistically and the core at the center.
- The Milky Way is drawn in two layers. Star points (bulge, bar, four arms, field stars, halo and
  star-forming knots) sit over a diffuse glow of unresolved stars that follows the same arms, from the
  same spiral formula in a shader. Dark dust lanes run along the inner edge of the two major arms, the
  bar is warm and the arms are blue-white with young stars. Sol lies in the Orion Spur, a short faint
  arm segment between two major arms, as the real Sun does.
- Worlds are glowing markers. Only worlds that exist (and are unlocked) at the current time are shown.
- **Political overlays** change with time and are drawn as translucent spheres or regions:
  - the Spacer worlds (about 50) around Sol
  - the Settler expansion
  - the early kingdoms and the rise of Trantor, then the Galactic Empire
  - the Empire's decline: the Periphery breaking away, Anacreon and the Four Kingdoms
  - the Foundation's sphere growing out from Terminus, then the Mule's Union of Worlds, then Gaia
- Camera presets: "Galaxy", "Sol neighbourhood", "Core / Trantor", "Periphery / Terminus".
- Realms (`data/polities.json`) are flat translucent discs centred on a world, with radius keyframes
  interpolated by date: the Spacer Worlds, the Settlers, the Tyranni domain, Trantor and the Empire, the
  Foundation, the Mule's Union of Worlds, the Foundation Federation and Gaia. Large realms are drawn
  fainter so the Empire does not wash out the Galaxy. Each realm has its own spoiler gate, and the
  overlay can be switched off.
- **The galactic core** holds a supermassive black hole: a dark shadow in the glow of the core stars, a
  photon ring and a slowly turning accretion disc, drawn larger than scale and well inside Trantor's
  distance. It is the _Galactic Core_ landmark in the encyclopedia. The black hole itself is common
  knowledge, so the landmark is always shown. What the books add is gated: _Prelude to Foundation_ keeps
  Trantor near the centre rather than at it, and _Forward the Foundation_ has ships go around the core to
  reach Santanni.
- **The Horsehead Nebula** is a second landmark: a red glow of gas with a dark column of dust in front of
  it, between Sol and the Nebular Kingdoms of _The Stars, Like Dust_ (Rhodia, Lingane, Tyrann), which lie
  on its far side. The Nebular Kingdoms realm covers them while Tyrann rules.
- **Pelot's Nebula** (_Second Foundation_), a dark nebula on the way to Kalgan with a gap through it called
  the Mouth, is a third landmark (`dark-nebula`). Unlike the core it is the books' own, so it has a
  `revealedBy` and stays hidden until that part is read.
- **Suns and skies.** A world may have a `sky` block: its star's colour (red, orange, yellow, white or
  blue), its name and its number of moons, gated like a fact. The map tints the world's dot with the
  star's colour and puts small moon dots round it; the encyclopedia shows a _Sun and sky_ section
  with a colour swatch and the sky facts (facets with `topic: 'sky'`). Every one was checked against
  the novels' text and is written in our own words.
- On desktop, **double-clicking** a spot on the map glides the view so that spot of the galactic plane
  is in the middle, keeping the zoom and angle; dragging orbits as before. A click above the horizon
  does nothing, and a click near it stops at the Galaxy's edge. Phones keep their own double-tap zoom.
- Keyboard and screen-reader route to the map: a **Worlds** menu lists every world on the map at the
  current date (and spoiler horizon) and flies to it. The canvas itself is labelled as an image.
- The 3D scene and the post-processing effects load as separate chunks, so the instrument panel
  appears before three.js has loaded.

### 3.2 Time slider ("the chronometer")

- One continuous axis covering roughly 1982 AD to about 500 F.E.
- The scale is **non-linear**: most books are clustered in a few eras, with long empty stretches between.
  The slider uses piecewise segments so that empty millennia are compressed and the eras with books get
  more room. Each segment is labeled.
- The year display switches dating system by era: **AD** in the Robot era, **G.E.** (Galactic Era) for
  the Empire, **F.E.** (Foundational Era) afterwards. Hovering over it shows the other systems.
- Play/pause runs an animated sweep through time (90 seconds end to end).
- Segments (in `src/model/timeline.ts`): Robots (from A.D. 1990), Spacers (A.D. 2400), Kingdoms
  (A.D. 3700), Empire (1 G.E.), Seldon (12,000 G.E.) and Foundation (1 F.E. to 510 F.E.). Their widths
  are fixed shares of the slider, with the most room for the Foundation era.
- The control is a real range input laid over the tape, so it works with the keyboard and screen
  readers (the value is read out as a date).
- Worlds without an explicit settlement date outside the Sol neighbourhood appear from about A.D. 4000,
  when the books have humanity spreading through the Galaxy.

### 3.3 Book bands and parts

- Above the slider, each book is a band across its time span, colored by series.
- Clicking a band expands it into its **parts** (stories, sections or major arcs), each with its own date.
  Examples:
  - _I, Robot_ → 9 stories, _Robbie_ to _The Evitable Conflict_
  - _Foundation_ → _The Psychohistorians_, _The Encyclopedists_, _The Mayors_, _The Traders_,
    _The Merchant Princes_
  - _Foundation and Empire_ → _The General_, _The Mule_
  - _Second Foundation_ → _Search by the Mule_, _Search by the Foundation_
- Selecting a part moves the slider to its date, flies the camera to its worlds, draws its route, and fills
  the panel.
- Bands are packed into as few lanes as fit; books flagged as uncertain canon are drawn dashed. The open
  book's parts appear on a card above the chronometer with the part's summary. Moving the slider more
  than two years away from the open part closes it.
- Between the bands and the slider, a row of **Seldon markers**: a teal hologram ring where Hari Seldon
  speaks (at his trial, or as his recording in the Time Vault), a red diamond for each Seldon crisis,
  and a ringed diamond where his recording opens on a crisis. Clicking one moves the slider there, flies
  the camera to its world and opens a card (in the parts card's place) with what Seldon says and what
  the crisis was, both as original summaries, plus its people and source part, and buttons to step to
  the previous or next marker. Crises with no Vault scene in the books (Korell, Riose) say so. Beyond
  the spoiler horizon a marker is a dim tick that only moves the slider. With the voice on, the card is
  read aloud.

### 3.4 Encyclopedia Galactica panel

- The info panel is written as an in-universe reference terminal, a nod to the encyclopedia quotes that
  open chapters of _Foundation_.
- An entry can **change with time**: Trantor's entry at 10,000 G.E. (imperial capital) is different from
  its entry at 300 F.E. (after the Sack). Entries are built from dated, spoiler-gated _facets_ (§6).
- Each entry has an "Appears in" list (books and parts, linked) and a "Chronology note" where dates are
  disputed.
- Text is original. A short "out-of-universe note" can follow the in-universe text.
- An entry is written "as of" the chronometer's date: facts that are true then come first, facts that
  have stopped being true move to an "Earlier" section, and facts that only become true later are left
  out, so an entry never mentions its own future.
- Worlds list the people the reader knows there; people have their own entries (kind, unlocked aliases,
  facts, worlds, appearances). The open part's card lists its people too. Esc steps back from a person
  to the world, then closes the panel.

### 3.5 Threads

Threads are cross-era storylines drawn as glowing paths through space and time.

| Thread                                | Path (simplified)                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| **The Long Watch** (R. Daneel Olivaw) | Earth → Solaria / Aurora → Earth → Trantor (as Demerzel) → … → Moon                        |
| **The fate of Earth**                 | radioactivity plot → Earth forgotten → _Pebble in the Sky_ → the search for Earth          |
| **Mentalics**                         | Giskard → Second Foundation → the Mule → Gaia                                              |
| **The Three Laws → Zeroth Law**       | _Runaround_ → _The Evitable Conflict_ → _Robots and Empire_ → psychohistory                |
| **Seldon Crises**                     | the first four crises in _Foundation_ → the Mule breaking the Plan → the Second Foundation |

- Selecting a thread dims everything else and plays it as a **guided tour** with stops, captions,
  and the camera and slider moving together. **The Long Watch** is the flagship tour.
- Each thread stop is spoiler-gated individually, so with the spoiler horizon on, a tour stops at the
  reader's horizon: it ends at the first stop not yet unlocked, even if a later one is, and a thread
  with fewer than two unlocked stops is not offered.
- Threads live in `data/threads.json`: each stop has a date, a world, an original caption, the parts it
  draws on and its own gate. The tour menu is in the viewport controls; during a tour, worlds off the
  thread are dimmed, the path is drawn faint ahead and bright behind, and Play advances every 8 seconds.
  Opening a part from a stop ends the tour.

### 3.6 Spoiler horizon (optional, off by default)

- **Off by default.** The atlas opens with everything visible. A first-run notice says so ("This atlas
  contains spoilers for every book") and offers a one-click **Enable spoiler horizon** button. The notice
  can be dismissed and does not come back.
- A **SPOILER HORIZON: OFF / ON** switch is always in the header (styled as a toggle switch on the
  instrument panel). Turning it on opens the shelf; turning it off shows everything again without
  losing the shelf settings.
- When on, the "Books I've read" shelf applies. For each book, choose _unread_, _read_, or _reading — up to
  part N_. Shortcuts: "I've read the original trilogy", "I've read everything".
- Every entity and every facet carries a `revealedBy` reference (book + part). It is visible only if that
  part is read.
- **Hidden means gone.** Locked content is not shown as "???", because even a locked placeholder can
  give something away (for example, a blurred world next to Terminus). One deliberate exception is the
  count of unread books on the shelf.
- A fact that several books reveal (Trantor is the Imperial capital) lists all of their parts and opens
  with whichever the reader has read. A world or character is known once any read part features it.
- Unread parts on the chronometer show only their number and date; their titles, summaries, worlds and
  routes stay hidden. Part names on the shelf use the book's own titles; arc names we invented are shown
  as "Arc N" in case they give something away.
- Reveals can be about identity, not just existence. "Demerzel" exists from early in _Prelude_;
  the facet "Demerzel is R. Daneel Olivaw" is gated by its final part.
- The on/off setting and the reading progress are saved in local storage. No account.
- Also provides **reading orders** on the shelf: publication order, internal chronological order, and
  the order Asimov himself suggested (in his author's note to _Prelude to Foundation_).

### 3.7 Agent tools (WebMCP)

An AI agent running in the reader's browser can use the atlas directly through
[WebMCP](https://webmachinelearning.github.io/webmcp/), instead of guessing at a WebGL canvas.
Where the browser offers `document.modelContext` (or the older `navigator.modelContext`), the page
offers tools; elsewhere nothing extra loads.

- **Read:** `search_atlas`, `get_view`, `get_world`, `get_character`, `list_books`, `list_threads`.
- **Drive the map:** `set_date`, `open_book`, `open_part`, `open_milestone`, `start_tour`, `set_camera`,
  `show_character` (script tools), and `show_world` and `set_display` (forms, below). Each does what the
  matching control does, so the reader sees the agent's moves on screen.
- **Forms are tools too (declarative API).** The Worlds picker is the `show_world` form and the
  Glow / Realms / Voice switches are the `set_display` form: `toolname`, `tooldescription` and
  `toolautosubmit` on the form, `toolparamdescription` on its fields. The agent fills the reader's own
  controls, which the browser highlights while it works. A form's change handlers do the work; its submit
  handler only answers the agent (`SubmitEvent.respondWith`). Sound stays outside the form (browsers need
  the reader's own gesture to start audio), and a control with a script tool of the same job is not also a
  form, so every tool has one name.
- **The spoiler horizon holds for agents.** Tools answer only from what the reader may see and use the
  same rules as the panels (§3.6). Agents cannot change the horizon or the reading progress; those stay
  the reader's own choices, so the shelf is not a form tool.
- **Spoiler choice not made yet.** Until the reader answers the first-run notice, `get_view` reports
  `spoilerHorizon: "undecided"` and every answer that carries plot adds a `spoilerNotice` asking the agent
  to check with the reader first.
- Entries are answered as of the chronometer's date, like the encyclopedia panel, or at another date
  (`era` and `year`) without moving the reader's map.
- **Made for agents.** Places come back as `{ id, name }`, and worlds and characters can be asked for by
  exact name as well as id. Action tools return the resulting `view`, so the agent sees what is on screen
  without a second call. `search_atlas` matches names first, then descriptions (entry text, part
  summaries, tour captions, Seldon's words), so "robot who protects humanity" finds Daneel. `list_books`
  leaves part summaries out unless asked, to keep answers small. A request outside what the atlas has
  (a year beyond the chronometer, stop 99 of a six-stop tour) is moved to the nearest valid value with a
  note saying so.
- Script tool inputs are declared with Zod, which gives both the JSON Schema the agent sees and the check of
  what it sends (the browser validates nothing). Mistakes come back as `{ error }`, so the agent can
  correct them.
- **The WebMCP lamp.** The nameplate (also on phones) shows "WebMCP: Ready" with a lit lamp where the
  browser offers the tools, and "Not in this browser" with a dark one elsewhere, so readers learn the
  atlas can be driven by an agent. While an agent calls a tool the lamp turns teal and the text names the
  tool for a few seconds ("Agent: show world"), so the reader always knows when the map moves for someone
  else; the text is a live status region for screen readers. The blink follows the Glow switch and
  reduced motion.
- The script tools live in `src/agent/` and load as their own small chunk, only in browsers that support
  WebMCP.

## 4. Chronology

Asimov's dates do not fully agree with each other, and the gaps between eras are vague. Our approach:

- **One internal time axis**, `t`, in "best-fit years" on an AD-equivalent scale.
- The epochs are set as **configurable constants** in `data/chronology.json`:
  - `geEpochAd = 11585`: the AD-equivalent year of 1 G.E. Asimov gives no firm figure; we follow a
    widely used fan reconstruction and say so in a chronology note.
  - `feEpochGe = 12069`: the G.E. year of 1 F.E. The books are off by one here (Seldon's dates are
    given in G.E. and F.E. figures that don't quite match), so this gets a chronology note.
- Each dated item stores its date in the **source's own system** (`{ era: "FE", year: 155 }`) and gets
  converted to `t`. This keeps the original figures auditable.
- Uncertainty is first-class: `{ approx: true }` and a `note`.
- Disputed dates show a small ⚠ marker linking to the chronology note. Known examples to research:
  the date of _Pebble in the Sky_ relative to the Empire; the length of the gap between _Robots and
  Empire_ and the founding of the Empire; where _The Stars, Like Dust_ and _The Currents of Space_ fall.

The research behind every date, and the decisions where sources disagree, are in
[CHRONOLOGY.md](CHRONOLOGY.md).

## 5. Galaxy geography

- Real anchors: Sol at about 8 kpc from the center, roughly in the galactic plane.
- Placement from the text: Trantor near the galactic core; Terminus at the far edge; the Spacer worlds,
  Comporellon and the Sirius sector near Sol; Kalgan, Anacreon and the Four Kingdoms in the Periphery
  near Terminus.
- Any position that is a guess is marked `positionConfidence: "speculative"` and shown as such in the
  panel ("location inferred").
- Distances are not to scale for readability. A "true scale" toggle is a stretch goal.

## 6. Data model

All content is static JSON under `data/` (`books.json`, `worlds.json`, `characters.json`,
`chronology.json`). The Zod schemas in `src/model/schemas.ts` are the source of truth; `src/model/atlas.ts`
validates the files once and builds lookup indexes, and `atlas.test.ts` checks referential integrity
(every world, character and spoiler gate resolves; parts are in time order; positions are inside the disc).

In short:

- **Book**: `id`, `title`, `published`, `kind`, `series`, `canonStatus` (+ `flagNote`), ordered `parts`.
- **Part**: `id` ("book/part"), `title`, `kind` (`named` by the book, a `story`, or an `arc` we named),
  `start`/`end` dates, `worlds` (the first is the main one), optional `place` ("Mycogen Sector") and
  travel `route`, `characters`, and a one-line original `summary`.
- **World**: `id`, `name`, `position` (galaxy units), `positionConfidence` + `positionNote`,
  `prominence` (`major` worlds keep their label at galaxy scale), in-universe `from`/`to`,
  `revealedBy`, and `facets`. `kind` is `world` (the default) or `landmark`, and a landmark's
  `feature` (`black-hole`, `nebula` or `dark-nebula`) says how the map draws it. A landmark of common
  knowledge (the galactic core) has no `revealedBy` of its own and is always shown; one the books
  invent (Pelot's Nebula) is gated like a world. An optional `sky` block gives the star's colour,
  name and moons. Its facets may be ungated (common knowledge,
  such as the black hole itself) or gated like any other fact (what the books say about it). The data
  tests allow an ungated fact only on a landmark.
- **Character**: `id`, `name`, `kind` (human/robot/other), gated `aliases`, `revealedBy`, `facets`.
- **Facet**: one fact: `text` (in-universe voice), optional `ooc` note, in-universe `from`/`to`, and
  `revealedBy` (one part, or a list when several books reveal it).
- **Date**: `{ era: 'AD' | 'GE' | 'FE', year, approx?, note? }`.
- **Milestone** (`milestones.json`): a Seldon marker on the chronometer: `id`, `at`, `world`, `title`,
  optional `seldon` (what he says) and `crisis` (at least one of the two), `people`, `parts`,
  `revealedBy`.

A hidden identity is modelled as two characters (Demerzel and Daneel), joined by a gated facet or alias,
so that nothing about the reveal leaks before its part is read. Polities (M7) and threads (M6) will get
schemas when they are built.

**Visibility rule:** an item is visible if (the spoiler horizon is off **or**
`isRead(revealedBy, readerState)`) **and** (for facets) the
current slider time is within `from`/`to`. Spoiler gates and in-universe time are deliberately
two separate checks.

## 7. Visual style: retrofuturism

The idea: **the galaxy as a 1950s observatory instrument might show it**. It's the kind of future
Asimov's first readers imagined, the era of _Astounding Science Fiction_, pulp covers and atomic-age
design.

| Element                              | Treatment                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Overall                              | A dark control room. Instrument panels around the edges, with the galaxy in a round "viewport"                                                                                                                                                                                                                                                                                                                                                                               |
| Palette                              | Deep navy and ink-black space; **amber/orange phosphor** for readouts; cream and paper for the encyclopedia; teal and red accents from pulp covers; brushed-brass trim                                                                                                                                                                                                                                                                                                       |
| Typography                           | A geometric sans in the Futura style for titles (e.g. **Jost**); a monospace typewriter or terminal face for data (e.g. **IBM Plex Mono** or **VT323** for readouts). All open-licensed                                                                                                                                                                                                                                                                                      |
| Time slider                          | A brass **chronometer**: a long tape-reel scale with a needle, the year on **Nixie-tube** digits, and the era (AD / G.E. / F.E.) on a rotating drum                                                                                                                                                                                                                                                                                                                          |
| Encyclopedia panel                   | A teletype printout: paper texture, typed text, a faint carriage return when new text appears                                                                                                                                                                                                                                                                                                                                                                                |
| Book bands                           | Pulp-magazine **spines** with original illustrations, not real covers                                                                                                                                                                                                                                                                                                                                                                                                        |
| Galaxy rendering                     | Glowing additive particles, plus faint **halftone/ink grain**, **orbit-diagram rings**, and dotted routes like the diagrams in 1950s popular-science magazines                                                                                                                                                                                                                                                                                                               |
| Effects (subtle, can be turned off)  | CRT scanlines and vignette on readouts, slight bloom, analog dial needles that wobble and settle                                                                                                                                                                                                                                                                                                                                                                             |
| Living sky                           | A faint shell of distant stars beyond the disc. Stars twinkle, and a few now and then flare with four thin rays, like a lens catching them. Everything holds still under reduced motion                                                                                                                                                                                                                                                                                      |
| Panels                               | Dark enamel plates behind glass: fine grain, a light top edge, a brass rim with an engraved inner line. Brass buttons are brushed. On load the panels warm up like valves; lit lamps breathe and the Nixie tubes dim now and then                                                                                                                                                                                                                                            |
| Sound (optional, off by default)     | A low synthesised hum and relay clicks when a part or tour stop opens, made with the Web Audio API (no audio files). Never restored on load, since browsers need a gesture to start audio                                                                                                                                                                                                                                                                                    |
| Narration (optional, off by default) | A **Voice** switch reads each encyclopedia entry as it opens and each tour stop as it is shown, using the browser's own speech synthesis (Web Speech API: no server, no audio files). A slightly slow, level English voice, like a ship's computer. Only what the spoiler horizon allows is read; out-of-universe notes and link lists are skipped. Each entry also has a **Read** button. With the voice on, a playing tour waits for each stop to be read before moving on |
| Era tinting                          | A subtle shift by era: chrome and atomic for Robots, gilded and imperial for the Empire, a frontier/Terminus feel for Foundation                                                                                                                                                                                                                                                                                                                                             |

On phones (720px wide or less) the galaxy comes first: the presets, menus and switches, the spoiler
horizon included, fold behind a **Menu** button; the header is just the title; realm names are left
off the map (they would sit under the panels); the shelf takes the menu's place while it is open; the chronometer is about 110px tall, and when an encyclopedia
entry covers the lower half of the screen the view lifts so its world stays visible above it.

Accessibility: an option to turn off effects (reduced motion, no scanlines, high contrast);
all text at least 16px equivalent; no information carried by color alone.

## 8. Tech stack

| Concern | Choice                                                                             | Why                                                           |
| ------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Build   | **Vite + TypeScript**                                                              | fast, simple                                                  |
| UI      | **React**                                                                          | panel, shelf and slider UI                                    |
| 3D      | **React Three Fiber + drei**                                                       | declarative three.js; post-processing for bloom and scanlines |
| VR (v2) | **@react-three/xr**                                                                | the same scene runs in WebXR, so v2 builds on v1              |
| State   | **Zustand**                                                                        | time, selection, reader state                                 |
| Data    | JSON + **Zod**                                                                     | validated at build time                                       |
| Tests   | Vitest (data integrity, chronology conversion, spoiler rules) + Playwright (smoke) |                                                               |
| Hosting | static (e.g. GitHub Pages)                                                         | no backend needed                                             |

### Hosting and discovery

The site is served at **galacticatlas.space** from GitHub Pages. The DNS records are kept in
`docs/dns/galacticatlas.space.zone`. Since the atlas is a single WebGL page, search engines and language
models get plain-text versions too: `llms.txt` (a short guide, following llmstxt.org) and
`llms-full.txt`, which is generated at build time from `/data` and holds every book, part, world,
character, realm and thread, with the part that reveals each fact. The page also carries a canonical
link, Open Graph and Twitter Card tags with a 1200×630 preview image, schema.org JSON-LD, `robots.txt`
and `sitemap.xml`.

### Proposed layout

```
/data            books/, worlds/, characters/, threads/, polities/, chronology.json
/src
  /scene         Galaxy, WorldMarker, PolityOverlay, ThreadPath, CameraRig
  /ui            Chronometer, BookBands, EncyclopediaPanel, Shelf, ThreadMenu
  /model         schemas.ts, chronology.ts, spoilers.ts, selectors.ts
  /theme         tokens, fonts, effects
/docs            DESIGN.md, CHRONOLOGY.md (research notes, sources)
```

The data-integrity tests check that every reference resolves, that no item is revealed before its
first appearance, that a facet is never gated by a book earlier than its entity's own gate, and that
all dates convert.

## 9. Milestones

| #    | Milestone           | Done when                                                                            |
| ---- | ------------------- | ------------------------------------------------------------------------------------ |
| M0   | Design doc          | this document is agreed                                                              |
| M1 ✓ | Skeleton            | Vite/R3F app, galaxy rendering, camera presets, theme tokens                         |
| M2 ✓ | Data and research   | schemas + chronology research; all books and parts; ~25 worlds; ~40 characters       |
| M3 ✓ | Time                | chronometer, era segments, worlds appearing/disappearing, book bands and parts       |
| M4 ✓ | Spoiler horizon     | shelf, gating everywhere, reading orders                                             |
| M5 ✓ | Encyclopedia panel  | time-aware, gated entries with teletype styling                                      |
| M6 ✓ | Threads             | path rendering + The Long Watch guided tour                                          |
| M7 ✓ | Overlays and polish | polity overlays, retro effects, sound, accessibility, deploy                         |
| v2   | VR                  | WebXR mode: stand inside the galaxy, a physical chronometer lever, the tour narrated |

### v2 preview (shipped early)

A first WebXR mode is in place (`src/xr/`, using `@react-three/xr`):

- **Enter VR · preview** appears only when the browser reports `immersive-vr` support.
- The viewer stands just above the galactic plane outside the Sol neighbourhood, facing the core, at
  1 galaxy unit per metre. The same markers, realms, routes and threads are drawn; they were built
  in-scene from the start so that they would work here.
- Point at a world and pull the trigger to select it. A plate that follows the head shows the date and
  the selected world's current entry, because the DOM panels are not visible in a headset.
- The right thumbstick scrubs time, like the chronometer.
- The orbit camera and post-processing are switched off inside a session.
- Not yet: the physical chronometer lever, narrated tours, and in-headset shelf and spoiler settings
  (the current settings apply). The headset emulator bundled with the library is stubbed out of the
  build to keep the site small.

This has only been checked without a headset (the button and the normal view); it needs a test on a
real device.

## 10. Decisions and open questions

### Decided

- **Novels without named parts are split into arcs.** Each such novel (e.g. _The Caves of Steel_) gets
  2–4 arcs with descriptive names, following its major story beats. Arcs are ordinary `Part`s.
- **Book spines use original illustrations.** Each book gets an original pulp-style spine illustration
  made for this project (no real covers). Until the art exists, spines fall back to typography.
- **The spoiler horizon is off by default** (§3.6).
- **The info panel uses the in-universe encyclopedia style** (§3.4).
- **Agents use the atlas through WebMCP tools** that respect the spoiler horizon (§3.7).
- **Epochs:** 1 G.E. = A.D. 11,585 and 1 F.E. = 12,069 G.E. (§4, [CHRONOLOGY.md](CHRONOLOGY.md)).

### Open

1. **Short stories in other collections.** Which non-_I, Robot_ stories make the cut
   (proposal: only ones with a clear link to the shared universe).
2. **The End of Eternity.** Show as a dotted "possible link" outside the main timeline?
3. **Illustration pipeline.** Who makes the spine art, in what format, and how it is credited.

## 11. Content and copyright policy

- Asimov's works are under copyright. All summaries, encyclopedia entries and captions are **written
  originally** for this project.
- No reproduced passages, no book cover scans, no copied maps. Quotations, if any, are very short,
  attributed, and used only where commentary needs them.
- The project is a non-commercial fan work and says so in its footer, with credit to Asimov and his
  publishers.

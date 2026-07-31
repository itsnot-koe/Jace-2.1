# Jace — Portfolio 2.1

Personal portfolio for a graphic and brand designer working across social,
brand identity, print, packaging and textbook covers.

The site is visually quiet on purpose: a strict grid, a six-value achromatic
palette, precise type, and everything centred. All the expressiveness is spent
on motion — the load sequence and the filter transition — because everything
else is deliberately still.

## Run

```bash
npm install
npm run dev        # dev server on :5173
npm run build      # production build → dist/
npm run preview    # preview the production build on :4173
```

Requires Node 20+.

## Stack

| Layer | Choice |
| --- | --- |
| Build | Vite 8 (rolldown) |
| UI | React 18 |
| Routing | react-router-dom 7 |
| Animation | GSAP 3.15 — ScrollTrigger, Draggable, InertiaPlugin, Flip |
| Smooth scroll | Lenis |
| Fonts | Helvetica Neue, self-hosted from `public/fonts` |
| Images | sharp, driven by two PowerShell scripts |

### Fonts — read this before deploying

Helvetica Neue is a **commercial Linotype/Monotype typeface**. The two WOFF2
files in `public/fonts/` were converted from supplied OTFs for local
development. Publishing this site requires a webfont licence for the family —
that is a purchase, not a configuration step.

Only two weights are loaded: **Roman (400)** and **Medium (500)**. Any other
`font-weight` will synthesise a fake bold and look wrong; the type scale in
`tokens.css` uses only `--fw-regular` and `--fw-medium` for that reason.

The faces are unsubsetted, so Roman is ~200 KB. If that becomes a problem,
subset to latin with `fonttools` and split the `@font-face` block in
`global.css` into `unicode-range`s.

To regenerate the WOFF2 files from OTFs:

```bash
npm i -D wawoff2
node -e "const{readFile,writeFile}=require('fs/promises'),{compress}=require('wawoff2');(async()=>{const i=await readFile('HelveticaNeueRoman.otf');await writeFile('public/fonts/helvetica-neue-400.woff2',await compress(i))})()"
```

JavaScript only — no TypeScript, no preprocessor, no Tailwind, no UI kit, no
CSS-in-JS. Styling is CSS Modules reading from global custom properties.

All four GSAP plugins ship in the free `gsap` package as of 3.13 and are
registered exactly once, in `src/lib/gsap.js`. **Import `gsap` from that
module, never from `'gsap'` directly** — a second `registerPlugin` call makes
plugins silently no-op.

---

## Swapping in real work

Three steps, and only one file to edit.

1. **Drop the artwork** into **`assets-src/projects/`**. There are two kinds of
   source, and a project can have either or both:

   | Source | Becomes |
   | --- | --- |
   | `avenue-101.png` — a **file** | that project's cover image, the one on the work card |
   | `avenue-101/` — a **folder** | its gallery: every image inside, on the project page |

   Naming is by `slug`, same as everywhere else. Anything matching no slug is
   reported and skipped, never guessed at.

   **Not `public/`.** This used to read from `public/images/projects/`, which
   was harmless only while that folder was empty — Vite copies `public/` into
   the build verbatim, so the first real project dropped in there would have
   shipped its full-resolution original to production. The set that eventually
   arrived was 84 MB. Sources are build inputs; only derivatives get published.

   A project with a folder but no cover file keeps whatever cover it had, so a
   client whose posts have arrived but whose card banner has not still gets a
   working gallery instead of being blocked entirely.

2. **Run the pipeline:**

   ```bash
   npm run images:process
   ```

   Covers get WebP + AVIF at 640 / 1280 / 1920; gallery images get 640 / 1280,
   because they sit two-up and never render much past 600 CSS px. Both get a
   tiny blurred LQIP. Everything lands in `public/images/projects/derived/`
   (gitignored) and the paths are written back into `src/content/projects.json`.
   For scale: 84 MB of sources produced 7.9 MB of derivatives.

3. **Adjust the copy** in `src/content/projects.json` — `title`, `client`,
   `year`, `summary`, `alt`. That is the whole content model; no component
   holds a string of its own.

**`summary` and `year` are both optional, and their absence is designed for.**
`summary` is a sentence or two about the project: it renders as a lead
paragraph on the project page, and on the work card clamped to three lines —
clamped in CSS, so the element still holds the whole string for a screen
reader. `year` is dropped from the card's meta line and its row omitted from
the project page when missing, rather than leaving `Client · ` with nothing
after it or a `Year` label with an empty value. The four brand-identity
projects currently have no year on record; give them one and it appears.

**Gallery `alt` is seeded empty and must be written by hand.** The pipeline
will not invent a description, and a filename would be worse than nothing. It
reports how many are still blank on every run, and **preserves whatever you
fill in** across rebuilds — each entry keeps the source filename in `name`, so
alt text survives even if the ordering changes.

`ProjectCard` renders `<picture>` with AVIF and WebP sources automatically
once `srcset` is present, and falls back to the plain `src` while you are
still on placeholders.

**Order in the grid is array order** in `projects.json`, and the `id`s are
expected to run in that same order. If you reorder, renumber — and then **run
`npm run images:placeholders`**, because a placeholder project's `src` is
derived from its `id`. That step now repoints them for you and says how many it
moved. It did not always: the plate filename comes from `id`, so reordering the
catalogue once left two projects pointing at each other's artwork, and nothing
errored — every file existed, every image loaded, and the wrong picture simply
appeared under the right title.

**Don't write the project count into copy.** The hero's trust bar, the work
section's sub-copy and the scroll rail's card all state it, and all three now
count `projects` and `categories` themselves. The trust bar does it through
`{projects}` / `{categories}` tokens in the `marks` strings, substituted in
`Hero.jsx`. A spelled-out "Thirty" in three places went stale the moment six
placeholder social projects became five real ones.

### Swapping the hero cards

The eight cards the hero fans out are **not** part of the work catalogue — they
are their own set, in their own array, with their own pipeline:

1. Drop artwork into **`assets-src/hero/`**, named after the `slug` of an entry
   in the `deck` array of `projects.json`. Same matching rule as above:
   unmatched files are reported, never guessed at.

   **Not `public/`.** Vite copies `public/` into the build verbatim, so a source
   left there ships to production whether or not anything references it. These
   eight originals were in `public/images/hero/` and accounted for **16 MB of a
   19 MB build** — full-resolution client artwork, unreferenced, served at
   guessable URLs. Sources are build inputs; only derivatives get published.

   (`npm run images:process` still takes its sources from
   `public/images/projects/` and has the same flaw waiting. That folder is empty
   today, so nothing ships from it — but move it the same way before putting
   real work in.)

2. ```bash
   npm run images:deck
   ```

   Writes WebP + AVIF at **480 / 960** plus an LQIP into
   `public/images/hero/derived/`, and fills in `src`, `srcset` and `lqip` on
   each `deck` entry. Cropped to a hard **4:5 from the top** — every card has
   to be the same shape or the fan's overlap looks like a mistake, and these
   are posters, so a centred crop is the one that beheads the headline.

Two widths rather than three because a card never renders wider than ~232 CSS
px; 1920 would be dead weight eight times over. `sizes` is stated in `Hero.jsx`
(the `SIZES` constant) and **mirrors `--card-w` in the stylesheet by hand** —
the browser picks a source before any stylesheet has been consulted, so it
cannot be derived.

**Eight is not an arbitrary number.** The spread, arc and card width are tuned
for it; changing the count means retuning `FAN` in `Hero.jsx`. See *The hero
fan* under Motion notes.

### Swapping the service card thumbnails

The five cards on the service ring take their artwork the same way:

1. Drop a thumbnail into **`assets-src/capabilities/`**, named after the
   `category` slug of an entry in `capabilities` — `social-design.png`,
   `brand-identity-design.png`, and so on. Category slug rather than an
   invented name, so there is only one identifier to keep straight, and it is
   one that already has to be right for the card's "See the work" link to land
   on the correct tab.

2. ```bash
   npm run images:thumbs
   ```

   WebP + AVIF at 480 / 960 plus an LQIP into
   `public/images/capabilities/derived/`, cropped to **4:3 from the centre** to
   match `aspect-ratio` on `.card` — `CAP_ASPECT` in `scripts/_sharp.mjs` and
   that `aspect-ratio` are the same number in two places, so change one and the
   image is cropped twice. Centre, not top, unlike the hero deck — these are
   mockups with the subject in the middle rather than posters with type at the
   top.

3. Add `alt` to that entry in `projects.json` by hand, for consistency with the
   other entries — but know that **nothing renders it today.** The ring's `<img>`
   hardcodes `alt=""` in `Capabilities.jsx`, deliberately: the panel beside the
   ring names and describes the same service in text, and the card's link
   carries its own `aria-label`, so alt there would say it a third time. The
   field is kept because the image is only decorative *in this context* — if the
   thumbnail is ever used somewhere the copy does not accompany it, the
   description is already written. Don't remove the `alt=""` to "fix" it.

**Cards with no matching file keep their placeholder**, so this is safe to run
with one thumbnail in place and four still pending — it prints which ones are
still waiting.

**4:3, and on a wide mockup the crop comes off the SIDES.** Every source so far
has been wider than 1.333, so the height is kept whole and the left and right
edges go. Measured:

| Source | Size | Aspect | Lost to the crop |
| --- | --- | --- | --- |
| `social-design` | 1280×832 | 1.538 | 13.4% of the width, ~86px a side |
| `textbook-cover-design` | 1376×768 | 1.792 | 25.6% of the width, 176px a side |

So a quarter of a 16:9 frame disappears. **Keep the subject central and leave
margin at the left and right edges**, not the top and bottom. A taller-than-4:3
source crops the other way, off the top and bottom, but none currently do.

`CAP_ASPECT` in `_sharp.mjs` and `aspect-ratio` on **`.card`** in
`Capabilities.module.css` **must change together.** Out of step, the thumbnail
is cropped twice — once by sharp and again by `object-fit: cover`. And all five
cards have to share one ratio: the ring's radius is measured from the first
card's rendered width, so a card of a different size does not sit on the same
cylinder wall as the rest.

### Regenerating the placeholders

```bash
npm run images:placeholders
```

Reads `projects.json` and draws **mock artwork** for each project at its real
aspect ratio — one composition per discipline, so the grid reads like a
portfolio rather than a wireframe:

| Category | Composition |
| --- | --- |
| Social Design | colour field, large word, client line |
| Brand Identity | geometric mark on a neutral ground, wordmark below |
| Printable | paper ground, coloured header band, two columns of set text |
| Packaging | carton or bottle silhouette with a label band |
| Textbook Cover | diagram mark over a colour field, title block below |

Everything is drawn from SVG primitives — no stock photography, no remote
placeholder service. Output is **deterministic per project id** (seeded hash,
never `Math.random`), so re-running produces byte-identical files instead of
churning 30 images. Adding a category that has no generator falls back to a
plain labelled plate rather than crashing.

Pass `-Clean` to the `.ps1` directly to clear plates belonging to deleted
projects first.

The generators live at the top of `scripts/_sharp.mjs` — `socialArt`,
`identityArt`, `printArt`, `packagingArt`, `coverArt`, wired up in the
`GENERATORS` map. All of this is throwaway scaffolding: once real work lands
via `npm run images:process`, none of it runs.

### PowerShell note

The npm scripts invoke `powershell` (Windows PowerShell 5.1), which is what is
installed on the build machine. The `.ps1` files are 5.1-compatible. If you
are on PowerShell 7, swap `powershell` for `pwsh` in `package.json` — nothing
else changes.

---

## Adding or renaming a category

Edit the `categories` array in `src/content/projects.json`:

```json
{ "slug": "motion-design", "label": "Motion Design" }
```

Then set `"category": "motion-design"` on the relevant projects. The tab bar,
the URL parameter, the ARIA wiring and the card metadata all read from that
array — there is no second list to keep in sync.

Order in the array is order on screen. The first entry is the default tab.

Category state lives in the URL as `?category=<slug>`, so views are shareable
and browser back/forward walks the tabs. An unknown or stale slug falls back
to the first category rather than rendering an empty section.

---

## Where things live

```
src/
├─ main.jsx              # fonts, styles, Router, StrictMode
├─ App.jsx               # routes + Lenis/ScrollTrigger wiring
├─ routes/               # Home · ProjectDetail · Legal · NotFound
├─ sections/
│  ├─ Hero/              # Hero.jsx  (useDragPlane.js is parked — see below)
│  ├─ Capabilities/      # 3D service ring + the copy panel beside it
│  ├─ Work/              # Work.jsx · TabBar.jsx · ProjectCard.jsx
│  ├─ Process/           # badge + heading + image/list row
│  ├─ CTA/               # the panel before the footer
│  └─ Footer/
├─ components/           # Nav · Button · Badge · Cursor · GridOverlay
│                        # ScrollProgress (right-edge rail) · Dock
├─ lib/                  # gsap.js · lenis.js · motion.js
├─ content/projects.json # ALL content — site identity, categories, projects
└─ styles/               # tokens.css · reset.css · global.css
```

### Motion tokens

`src/lib/motion.js` exports `EASE`, `DUR` and a `stagger()` helper that caps
total stagger at 0.4s however many items there are. Components import these;
no inline magic numbers.

The same values are mirrored as CSS custom properties in `tokens.css`
(`--ease-enter`, `--dur-state`, …) for the CSS transitions that handle hover.
**If you change one, change the other.**

`EASE.bounceIn` / `EASE.bounceOut` are a pair, not two independent eases. Used
together across a swap they make one ease-in-out with overshoot at both ends:
the outgoing element winds up the wrong way before it leaves, the incoming one
sails past its resting line and settles back. They are `back`, not GSAP's
`bounce` — `bounce.out` is a ball dropping, four decaying hops, which on
repeating UI reads as cartoonish.

**How far they throw depends on the distance you tween, so the two multiply.**
`back.out(2.6)` overshoots by ~20% of the travel: 4px over the services card's
20px, but only 1.8px over 14px, which is where it stops registering as a bounce
at all. If you retune one, re-measure the other.

### Design tokens

Everything else — colour, type scale, space, grid, radius — lives in
`src/styles/tokens.css`. No hex value and no font size may appear outside that
file; it's a review criterion, not a style preference.

Four decisions worth knowing about:

- **Radius is a scale, not one value.** `--r-panel: 28px` → `--r-card: 20px`
  → `--r-plate: 14px`, each roughly 0.7× the one above. That step-down is what
  stops nested corners reading as concentric. `--r-pill` is for buttons, tabs
  and badges. Nesting a card inside a panel with the same radius is the
  fastest way to make it look wrong.

- **Everything is centred.** `text-align: center` is set once on `body` in
  `global.css` rather than per component, so nothing drifts out of alignment
  by omission. Width-capped blocks (`.prose`, `.statement`, `.title`) also
  carry `margin-inline: auto` — a capped block that isn't centred makes the
  centred text inside it look off-axis. Flex rows use `justify-content:
  center`, except the tab bar below 1024px, where centring a scroll container
  would put the first tab out of reach.

- **The palette is inverted relative to a typical paper-and-ink set.** The
  ground is light grey (`--c-bg: #EFEFED`) and cards are white
  (`--c-surface: #FFFFFF`), sampled from the reference set, which consistently
  floats white cards on a grey ground rather than the reverse.
- **Radius is one token.** `--r: 18px` for every card and plate, `--r-pill`
  for buttons and tags. The written brief asked for 0–2px; all ten references
  used generous rounding, so the references won. Set `--r: 0` to flip the
  entire site back to sharp corners — that single value is the only change
  required.

### The cursor

`components/Cursor.jsx` draws a macOS-style pointer: the arrow over plain
page, the pointing hand over anything clickable, both as inline SVG with a
black fill and white outline. It dips slightly on press, and shows a "Drag"
label over the service ring and the scroll rail's handle.

**It is deliberately not lagged.** A ring or a blob can trail the pointer and
read as styling; an arrow that trails reads as a broken cursor, because
everyone knows what a system pointer does. Position is written straight from
the event with `gsap.set` — no tween, no `quickTo`, and no CSS transition on
`transform` (which would quietly reintroduce the lag).

State is read from the DOM, not passed in. An explicit `data-cursor` wins;
otherwise anything matching `INTERACTIVE` (`a, button, [role="tab"], …`) gets
the hand automatically — so new links are covered without touching this file,
and only special cases opt in. Two do, both `data-cursor="drag"`: the service
ring's `.stage` and the scroll rail's `.handle`.

**`cursor: none` in `global.css` is `!important`, and that is load-bearing.**
Once `.has-custom-cursor` is on, the site is drawing the pointer, so any native
cursor that survives means two cursors on screen at once. Two separate things
beat the plain rule, and both shipped visibly:

- **GSAP Draggable writes `cursor` inline.** The scroll rail's handle carries
  `style="… cursor: grab …"`, flipping to `grabbing` on press, and an inline
  declaration outranks any stylesheet rule that isn't `!important`. The
  `.handle { cursor: grab }` in the CSS module is *not* what did it and is not
  load-bearing — Draggable overwrites it either way.
- **Specificity.** `.ring[data-dragging]` is (0,2,0) against the rule's (0,1,1);
  one attribute selector or pseudo-class is enough.

Both surfaced as a native hand sitting on top of the custom arrow while
dragging. They are unrelated causes with one symptom, which is why the fix is
the one `!important` rather than a patch in each component. The `!important` is
still scoped to the class, so with the custom cursor off the native
`grab`/`grabbing` come back as intended.

Fine pointers **and** `no-preference` only: a coarse pointer has no cursor to
replace, and there's no reason to draw our own when the user asked for less
movement.

Two non-obvious bits:

- The pointer re-shows on **any movement**, not on `pointerenter`.
  `pointerleave` fires readily during scrolls and focus changes, and a missing
  enter would strand it hidden.
- The hand's finger heights descend left to right. Equal-height fingers read
  as an open palm, not as pointing.

### The grid overlay

Append `?grid` to any URL to render the live column grid over the page. It
reads `--cols` / `--gutter` / `--page-margin` from tokens, so it shows the real
grid at every breakpoint rather than a hardcoded copy. Check sections against
it before shipping.

---

## Motion notes

### The hero fan

**The hero is a fanned deck of eight cards** under the headline, built to the
fanned-card reference (`Downloads/ef6f1f4ed3ab7c376e75124c1d52f792.jpg`). Note
the layout order — headline, *cards*, supporting line, buttons. That is the
reference's arrangement, not the brief's. `[REFERENCE OVERRIDE]`

**Load sequence.** All eight cards start stacked dead centre — same position,
no rotation — so only the topmost is visible. They then fan out symmetrically
to their resting spread. Two tweens, not one, because position and rotation
want different eases: the slide settles hard on `expo.out` while the tilt
overshoots a degree or two on `back.out(1.4)` and comes back, which is what
makes the cards read as *thrown* down rather than placed. Both stagger
`from: 'center'`, so the middle pair leaves first and the outermost last —
and since the top of the stack is the last card in the row, what you see is
the deck sliding out from underneath it.

The copy timeline runs on its own clock and the fan carries a `delay` sized to
slot into the gap after the headline finishes rising. If you retime one, check
the other; they are coordinated by numbers, not by a shared timeline.

**Geometry lives in `FAN` at the top of `Hero.jsx`**, one entry per
breakpoint — `step` (overlap), `arc` (how far the outer cards sit below the
centre), `rot`, `scaleDrop`, `count`. Every value is a **percentage of a
card's own box, never a pixel**, so one set of numbers holds at any width
inside its breakpoint and a window resize needs no recalculation at all.

`FAN.narrow` drops to **five cards**: eight across 390px leaves ~30px of each
showing, which reads as stripes rather than as work. `Hero.jsx` animates the
first five and `.card:nth-child(n + 6)` hides the rest — **the two have to
agree on the number.**

**The deck is also a scroll-driven scene.** A `scrub`-linked ScrollTrigger
spreads the fan wider, lifts it, and deepens the arch as the hero leaves.
`scrub` ties the playhead to scroll *position* rather than to time, so it
tracks your scrolling exactly and runs backwards when you scroll up. Eases are
`'none'` on purpose: the scroll supplies the pacing, and an ease on top of it
reads as lag. `DRIFT_SPREAD` is capped at 0.34 — at `--maxw` with eight cards,
anything higher drives the outer cards off screen and the `overflow-x: clip`
would be hiding artwork rather than merely guarding the document width.

**Four nested boxes per card, each with exactly one owner of its transform.**
Collapse any two and the later write wins:

| element | owner |
| --- | --- |
| `.card` | layout — absolutely centred on the deck's midline. No transform. |
| `.cardFan` | the load fan-out, and the resting spread it lands on. |
| `.cardDrift` | the scroll scene's extra spread. |
| `.cardLift` | the CSS hover lift. |

Because the spread is a transform on a *child*, the `<li>` itself never moves —
all eight boxes stay stacked on the centre line. Three things follow from that,
and all three are load-bearing:

- **`.card` is `pointer-events: none`; `.cardLift` turns it back on.** Left
  hit-testable, the topmost `<li>` swallows every pointer event aimed at the
  middle of the fan and the outer cards cannot be hovered at all. (This was a
  real bug, not a theoretical one.) `.cardLift` is inside every transform, so
  its box is where the card actually looks like it is.
- **`.card:has(.cardLift:hover)` raises `z-index`,** not `.card:hover` — which
  never fires, per the above. It has to be set on the stacking sibling, so
  `:has()` is doing real work here and is not a stylistic choice.
- Card **overlap order is document order.** Later siblings paint over earlier
  ones, which is what makes the fan read left-to-right the way a hand of cards
  does. No `z-index` is involved except on hover.

The card labels are `aria-hidden` and sit at `opacity: 0` until hover — if you
audit for invisible text, expect eight legitimate hits there. They sit *below*
the card rather than on it: at 232px a card is too narrow to carry a title
across its face without wrapping.

**The two floating pills** (`deckTags`) are the reference's `@handle` bubbles,
in black glass rather than its blue and green — the site chrome is achromatic
on purpose and the cards already supply all the colour. The speech tail is a
rotated square clipped with `clip-path`, inheriting the pill's own background
so the two can't drift apart. Hidden under 640px, where they cover most of the
two end cards.

`src/sections/Hero/useDragPlane.js` is **parked, not used**. It drove an
earlier draggable-plane hero (GSAP Draggable + InertiaPlugin, velocity tilt,
depth parallax, idle drift). Nothing imports it; it's kept only because the
physics were tuned by feel. Delete it if the plane isn't coming back.

### The services card

The left half of the services section is a **card container**, not floating
type: white surface, hairline edge, and the wide soft ambient shadow, at
`--r-panel` (28px) rather than `--r-card` — at ~366px tall it is a section
block, and the only rounding inside it is pills, so there are no nested corners
for the radius scale's 0.7× step to keep apart.

**The bottom rail is outside `.panelInner`, and that is deliberate.** The copy
above it bounces on every swap; the "See the work" button and the ring arrows do
not, because controls that jump every few seconds are controls you cannot click.
Keeping the rail out of `.panelInner` also keeps the `aria-live` region down to
just the copy — a link re-announced on every turn of the ring is noise. The rail
is pinned to the card's floor with `margin-top: auto`.

**`.panelInner`'s `min-height` is measured, and an oversized value fails
silently.** The copy swaps as the ring turns, so without a reservation the card
would resize under every swap and shove the rail and the ring around. But too
much reservation is just as wrong, and much harder to notice: it hollows the
card out. The numbers, per breakpoint:

| measure | worst case | copy needs | reserved |
| --- | --- | --- | --- |
| 350px (>1023px) | 1-line title, 3-line desc | 170px | **193px** |
| 467px (≤1023px, stacked) | 1-line title, 2-line desc | 147px | **170px** |
| 254–284px (≤639px) | 2-line title, 4-line desc | 224px | **224px** |

Above 640px every one of the five services sets to the same number of lines, so
**no per-element reservation is needed there** — `.title` and `.desc` set tight,
and the ~23px of slack (one spare description line of headroom, so copy can grow
a line without moving anything) collects once at the foot of the block where it
reads as spacing. Below 640px the copy genuinely differs — three titles wrap to
two lines, two descriptions run to four — so `.title` reserves its second line
there and only there, to hold the description's first baseline still while the
titles above it change length.

This replaced reservations of 290/250/300px carrying a 2-line title and 4-line
description at every width. They were sized for an earlier, narrower on-card
layout, and once the panel became a visible container the leftovers showed as a
120px void between the description and the button, plus a blank line under every
title. **Re-measure if the copy or the type scale changes** — nothing warns you.

### The work stack

**Selected work is a stacking pile**, built to
`Downloads/Video/Services Scroll Animation - SOHub.mp4`: each card comes to
rest at the top of the viewport, and as the next one rides up over it the
buried card scales down and darkens.

**`loading="lazy"` is wrong for this stack once a category has been chosen, and
`eagerAll` in `Work.jsx` is what turns it off.** The pile is sticky, so the
cards come to rest within a screen of each other while sitting a full card
height apart in the document — and changing category re-mounts them all while
the visitor is already parked at the section, far below the fold. The browser
sees fresh images a long way down the page and declines to fetch them, so the
third and fourth cards arrive at their resting place empty. Measured before the
fix: switching to Brand Identity left RS1 and The H at `naturalWidth` 0
indefinitely, until an unrelated scroll happened to rescue them.

Arriving with a `?category=` counts as chosen too — the footer links, the
service ring and the CTA dock all point at `/?category=…#work` and drop the
visitor straight at the stack, with no click for `onSelect` to catch. Only a
cold landing on `/` keeps the lazy behaviour, because there the section is far
below the fold and may never be reached. Loading a whole category up front is
cheap: the heaviest is social at **339 KB of AVIF for all five covers**, and
all thirteen together come to 761 KB.

**The stacking is CSS, not GSAP.** Every card is `position: sticky` at
`--stack-top + index * --stack-step`, so each rests a step lower than the one
before and the earlier cards' top edges stay showing as a stepped pile. The
browser does that at compositor speed, and it still works if the timeline never
runs. GSAP only adds the depth — the scale and the scrim.

Three numbers, all in `Work.module.css`, all read back out of CSS by `Work.jsx`
via `getComputedStyle` rather than duplicated in JS:

| | |
| --- | --- |
| `--stack-top` | clears the sticky tab bar. Cards must rest below it. |
| `--stack-step` | the height of each buried card's visible sliver. |
| `--stack-band` | a clear strip across the top of every card. |

**`--stack-band` is the one that is easy to miss, and it is load-bearing.** It
keeps the artwork and the copy clear of the sliver, so a buried card shows a
clean band of its own surface. Let the artwork reach the card's top edge — as
the first version did — and the pile stops reading as a stack of cards and
becomes a stack of unrelated coloured stripes. It must stay comfortably larger
than `--stack-step`. The card's title sits immediately below the band for the
same reason: `justify-content: space-between` on the copy column, never
`center`, or the title is invisible for the whole time the card is buried.

**The recede is one scrubbed timeline per card, not one master.** A card's
recede starts when *it* reaches its own sticky line and ends when the card
`MAX_DEPTH` ahead reaches *its* line — different scroll distances for every
card, and `endTrigger` expresses that directly where timeline offsets would
need recomputing on any height change.

Because a card's tween spans exactly `depth` card-arrivals and travels
`depth * SCALE_STEP`, the rate works out at precisely one `SCALE_STEP` per
covering card. **The pile quantises itself** — none of the steps are written
down as keyframes. `MAX_DEPTH` is 2, matching the reference's three visible
layers; uncapped, the sixth card of a category would sit at `scale: 0.75` and
read as a mistake rather than as depth.

Both properties ride one timeline rather than two triggers with the same
bounds: the scale is on `.inner` and the opacity on `.scrim`, so it cannot be a
single tween, but they must share a playhead exactly.

Three structural points:

- **No ancestor of the section may take `overflow: hidden | auto | clip`.**
  Sticky is measured against the nearest scrolling ancestor, and any clip
  between the cards and the document silently turns the whole pile into a plain
  list. `main` and `.shell` are clean today.
- **`.card` is never transformed.** It is the sticky element, and the
  category-change fade also touches it — hence opacity only there, no `y`.
  `.inner` owns the scale, `.scrim` owns the darkening.
- **The stack's `padding-bottom` holds the last card.** Sticky releases when
  its container's bottom passes, so without it the final card unsticks on the
  same frame it lands.

The section heading is a one-shot reveal rather than scrubbed — a heading that
animates back out as you scroll up is distracting to read.

`src/sections/Work/ProjectCard.jsx` — the old three-across grid card — is
**parked, not used.** Nothing imports it. It is kept because reverting to the
grid is otherwise a rewrite; delete it if the stack is staying.

### The footer

One dark panel inset from the page edges, built to
`Downloads/c03b4f0934f8266a905080ed6369f8aa.jpg`. It is the site's only large
dark surface besides the nav, and it uses `--c-ink` plus the existing on-ink
roles — **no new near-black.** The reference samples at `#121212`; `--c-ink` is
`#0f0f0e`, the same colour to the eye and already what every dark control here
uses. Two derived alphas were added for it (`--c-on-ink-a06` / `--c-on-ink-a12`),
because a control sitting on the panel has to read as the panel lifted rather
than as a separate grey.

**It is lit like the CTA card, not flat** — `--grad-panel-ink`, the ink twin of
`--grad-panel`, at the same `155deg` and the same `68%` stop so both large
panels on the page are lit from the same direction. It is an *overlay* that
fades to nothing rather than a pair of opaque stops, which keeps the light
token's best property: the wash only ever lightens, the bottom of the panel is
still exactly `--c-ink`, and deleting the line is a no-op. No new near-black
entered the palette — only a third alpha, `--c-on-ink-a03`.

**3%, not the 6% the existing alpha would have given.** Equal sRGB steps are
not equal lightness steps and near black they are worth far more: 6% white over
`--c-ink` is a ΔL\* of 5.3 where the light panel's `#ffffff → #f7f6f4` is 3.1,
which reads as a band rather than as light. Measured on the rendered page, the
two panels now sit within ΔL\* 0.3 of each other (CTA 1.73, footer 2.00), and
forcing both gradients flat takes both to exactly 0.00. The full working is in
the token comment.

Both panels therefore drift by single-digit sRGB steps across several hundred
pixels, which is banding territory. It survives because both are dense with
type; **on a large empty area of either colour, check it.**

The panel also carries a `--c-on-ink-a06` hairline. It is *not* there to find
the edge — a dark panel on `--c-bg` is the highest-contrast edge on the page —
but because a lit surface has a bright rim where it turns toward the light, and
without it the gradient reads as paint rather than as lighting. It is on all
four sides, so the bottom rim gets one too, which is not what light does; at 6%
over ink that is 3 sRGB steps and invisible. **Worth revisiting if the value
ever goes up.**

**Both rows share one column definition** — `--footer-cols`, declared on
`.panel` and consumed by `.columns` and `.bottom`. In the reference the
back-to-top button, the contact block and the legal block each sit directly
under a column of the row above, and that alignment is the structure of the
whole thing. Two separately-tuned grids would drift out of it on the first edit.

The bottom row needs **explicit `grid-template-areas` below 1024px.** Three
columns cannot hold back-to-top, a two-column contact block and the legal block
on one row, and left to auto-placement the button lands on a row of its own
*above* the contact heading, floating in the middle of the panel.

Two other things worth knowing:

- **`.panel` sets `text-align: left`.** `body` centres the entire site; the
  footer is the one block set left, so it says so once, here.
- **`Back to top` calls `scrollToTop()` from `lib/lenis.js`, never
  `window.scrollTo`.** Lenis takes that method over, so a direct call sets a
  position Lenis overwrites on its next frame and the page appears not to move.
  Same reason `scrollToSection()` lives there for the nav.

### The social marquee

`sections/SocialMarquee` sits between the service ring and Selected work: one
capped card with columns of real social posts drifting past in alternating
directions, built to `Downloads/vertical-scroll-ui-prompt.md`.

- **The animation is CSS, not GSAP, and that is deliberate.** The prompt asked
  for `@keyframes`, and this is the one piece of motion on the site with no
  relationship to scroll position — so a pair of transforms runs it on the
  compositor for no JavaScript at all. GSAP still owns the section's one-shot
  entrance, like everywhere else.
- **The set is rendered twice and the track travels `-50%` minus half a gap.**
  The gap after the last item of the first copy is part of the distance
  travelled; a flat `-50%` drifts by half a gap every loop and the seam creeps
  visibly within a minute. The second copy is `aria-hidden` and out of the tab
  order — it exists for the seam, not the reader.
- **Three columns, not the prompt's two.** A wider card was asked for after the
  fact, and at 900px two columns make each square post ~430px tall — barely one
  and a half visible, which reads as big pictures sliding rather than a feed.
  The third column spends the width on more work instead of more scale. Phones
  drop back to two; a third there would put each post under 100px wide.
- **The posts load eagerly.** Same trap as the work stack: the track is ~5000px
  tall and only ever moves by `transform`, so most posts sit outside the
  viewport as far as the browser is concerned and are never fetched — measured
  at 8 of 28 loaded, the rest sliding past as empty plates. `fetchPriority`
  is `low`, since the band is decoration.
- **`-webkit-mask-image` is listed before the unprefixed property.** Safari
  still needs the prefix and ignores `mask-image` alone, which would leave the
  posts sliced off flat at both edges on every iPhone.
- Hover pauses it, as asked; `:focus-within` pauses it too, or tabbing into a
  post leaves the focused card sliding out from under its own focus ring.
- Under reduced motion nothing travels at all — an endlessly moving band is
  precisely what that setting is asking not to be shown.

### The process checklist

The three steps are a **to-do list that ticks itself off as you scroll**, built
to `Downloads/Video/Pinterest.mp4`. Each step is a white card with a circular
checkbox; as it settles into place the circle fills with ink, the tick draws
into it, and a rule wipes across the title while the words fade to muted.

- **The ticked step flies to the bottom**, as in the reference, and the ones
  below slide up to close the gap. It starts 0.74s after the tick — the 0.2s
  strike delay plus its 0.5s wipe — because a card that sets off while the rule
  is still crossing the title turns two movements into one blur.
- **Reordering is flex `order`, never a DOM move.** The `<ol>` stays Brief →
  Direction → Delivery, so what a screen reader announces is still the actual
  process however the cards are arranged on screen. It also leaves every
  `ScrollTrigger` anchored to those elements intact, which moving nodes would
  not. `.list` carries `position: relative` because Flip's `absolute: true`
  needs it as a containing block.
- **The travelling card gets `z-index` and `--shadow-lift` for the trip.**
  Without it the card shares a stacking context with the ones it passes and the
  two sets of text overlap straight through each other — it reads as a
  rendering fault, not as movement. Both are set inline and cleared
  `onComplete`, so they never fight the `data-done` shadow rule.
- **They land back in the order they started.** Steps complete top to bottom
  and each stacks below the last, so once all three are ticked the list reads
  Brief → Direction → Delivery again. The shuffle is real while you scroll
  through it; the resting state is the process, in order.
- **Ink, not the reference's orange.** `--c-accent`, the same fill as the
  buttons and the active tab. Orange would have been the only chromatic element
  on the page and needed a token of its own.
- **The whole completed state is CSS off one `data-done` attribute**, which a
  `ScrollTrigger` sets once per step. The JS carries no colour values and does
  no per-frame work; the staged `transition-delay`s are what make it read as
  fill → tick → strike rather than everything at once.
- **That trigger sits outside the `matchMedia` branch on purpose.** Inside it,
  anyone on reduced motion would never see a step complete at all. Instead the
  state still arrives and the CSS collapses those transitions to ~0ms.
- **It ticks at `top 58%`, after the entrance scrub has finished at 68%.** A
  step that ticks while it is still travelling reads as one muddled movement.
- **The strikethrough is a scaled pseudo-element, not `text-decoration`** —
  a decoration cannot be wiped across, only popped on. It sits at `0.63em`,
  the measured middle of the x-height at this size; `50%` would drop it into
  the gap between the lines of a two-line title, and `0.56em` sat 1.4px high
  and clipped the tops of the lowercase letters.
- **Nothing here is a real checkbox.** There is no state to toggle and nothing
  is focusable, so the circle is `aria-hidden` and the `<ol>` carries the
  ordering. Giving it a checkbox role would promise a control that does not
  exist.

### The scroll rail

`components/ScrollProgress.jsx` is the pill fixed to the right edge, where the
native scrollbar used to be. Three states: a 10px **sliver** at rest, the 46px
**pill** while scrolling or scrubbing, and a 248px **card** on hover — section
name, a line about it, and a jump. Hover outranks scrolling; dragging outranks
hover and closes the card, because while scrubbing you are looking at the page
and 248px of panel parked over it is in the way.

- **The rail is pinned by its `right` edge and grows leftward**, so the spine
  never moves as the card opens and the numbers hold still through the whole
  morph. That is why the card is a sibling *inside* one growing container rather
  than a popover beside it — a popover would have to be kept in sync with the
  spine's position, and this cannot drift by construction.
- **`flex-direction: row-reverse`, and it depends on DOM order.** row-reverse
  places the FIRST child at the main-start, which in LTR is the right — so
  `.spine` must come before `.card`. Get it the wrong way round and the card
  takes the right edge, the numbers slide left, and the lens (anchored to the
  rail's right edge) floats over the card. Confirmed wrong-way-round in headless
  Chrome before it was confirmed right.
- **The lens is anchored to the right edge, not centred.** The rail is now three
  different widths, and a `left: 50%` lens drifts into the middle of the card the
  moment it opens.
- **The lens travels the markers' box, not the rail's.** The rail also holds the
  head icon above them, and a lens free to run the full height could be dragged
  up behind that icon — white on white, so the glyph would vanish mid-drag.
- **`mix-blend-mode` still governs everything in the spine.** `.card` and `.head`
  are siblings of the marker column rather than ancestors, so they may use
  opacity, transform and filter freely — which is what lets the card open with a
  blur. Nothing in `.spine` / `.marks` / `.mark` may.
- **The card sets `text-align: left`**, the one place the global centring on
  `body` is undone. It is a label/description/action stack; centred, the ragged
  note sat over a left-aligned button and read as a mistake.

The whole rail stays `aria-hidden` with `tabIndex={-1}`, card and jump button
included: it is a pointer-only shortcut to sections the nav and footer already
list. **If it ever gains a destination the nav does not carry, that reasoning
expires** and the whole thing needs rethinking.

### The dock

`components/Dock.jsx`, in the CTA panel. A macOS-style magnifying row: tiles
scale with the cursor's distance and their neighbours are pushed aside to make
room, so the row grows around the pointer instead of overlapping.

The brief for it was written for **Tailwind + Framer Motion**, neither of which
this project has. `bg-[#F9F9F9]`/`bg-gray-200` became `--c-panel`/`--c-plate`,
`rounded-2xl` became `--r-plate`, and `useSpring` became a per-frame approach
toward a target on GSAP's ticker. No `framer-motion` was added — a second
animation runtime alongside GSAP, for one component.

- **One writer per element.** Transforms are composed as whole strings from one
  ticker, the way the ring does it, *not* through `gsap.quickTo`. Two `quickTo`
  instances on the same element — one for `scale`, one for `y` — each rewrite the
  whole transform from their own cache, so whichever was created last silently
  wins. The measured symptom: tiles displaced and lifted perfectly and never
  scaled at all.
- **Distances are measured from `offsetLeft`**, a layout value unaffected by the
  transforms being written. Reading live rects would feed each frame's
  displacement into the next frame's input and the row would oscillate.
- **`REACH` is exactly two tile pitches**, which is not a number picked by eye: it
  puts the immediate neighbour on the raised cosine's midpoint, so it lands at
  1.275 — inside the 1.2–1.3 the brief asked for — and the tile beyond it at
  exactly 1. At 2.2 the neighbour came out at 1.314, over the top of that range.
  The falloff is a raised cosine rather than linear or inverse-distance because
  those have a corner at the peak, and the tile visibly snaps as the cursor
  crosses its centre.
- **Neighbours are displaced by half the width each tile gained**, accumulated
  outward from the tile nearest the cursor. Verified in headless Chrome: the gap
  stays at exactly 14px in every state, at rest and at full magnification.
- **The tooltip is driven by `data-near` from the same distance, not `:hover`.** A
  magnified tile paints well outside the 52px box that would own a `:hover` rule,
  so along its enlarged edges the pointer is over the artwork but outside the box
  — and the label flickers exactly where you are most likely to be pointing.
- **The caption sits below the row.** Above, the tooltip — which throws upward out
  of the dock — landed on top of it.
- **The ticker removes itself when everything has settled.** A dock nobody is
  pointing at costs nothing per frame; `pointermove` wakes it again.

**The tiles are the clients**, not the disciplines — eleven logos, listed in the
`DOCK` array in `CTA.jsx` and served from `public/images/clients/`. They are
already web-sized PNGs with transparency, a few KB each and 52 KB for all
eleven, so they ship as they are rather than going through the image pipeline
for derivatives that would save almost nothing.

- **Only an entry with a `to` becomes a link.** There is no page for a client,
  only for the work, so a tile links out solely where a real project exists —
  Edvantage is the one that does today. The rest render as a plain `<span>`:
  still magnifying, still naming themselves on hover, but not focusable and not
  clickable, because an `<a>` with nowhere to go is a control that lies. Give a
  client a project and adding `to` is the whole change.
- **Logos are `object-fit: contain`, never `cover`.** They run from a 1:1
  roundel to a 5:1 wordmark, and cropping a client's mark to fill a square is
  the one thing you may not do to it.
- **They carry empty `alt`.** The tooltip and the link's `aria-label` already
  say the name; alt text on the image would announce every client twice.
- **Eleven tiles are 712px of content, ~792px with the pill.** Below 900px the
  row wraps into a centred block, and `Dock.jsx` gates its magnification on the
  same 900px — the pointer maths measures `offsetLeft`, which restarts at the
  left edge on each new row, so a wrapped second-row tile would be read as
  sitting under the first row's leftmost neighbour and the row would displace
  the wrong way. One line or nothing.

The component still takes a drawn `glyph` instead of a `src` if you ever want
the discipline shortcuts back; `TileArt` picks whichever the entry supplies.

### The legal pages

`/terms`, `/privacy` and `/cookies` are all rendered by one component,
`routes/Legal.jsx`, driven by `legal` in `projects.json`. They share a layout
exactly, and three near-identical files would drift apart the first time one
was edited. Three explicit routes rather than `/legal/:slug` — these are the
URLs the footer links to and the ones people expect to be able to type.

**They are stubs, and `legal.notice` is what says so.** It renders at the top of
every one of them, and it is the most prominent thing on the page after the
title on purpose. Leave it until the copy has actually been reviewed by a
lawyer; do not delete it to make the pages look finished.

**The factual claims are true of the site as built and were checked against the
source** — no cookies, no storage, no analytics, no third-party scripts, fonts
self-hosted, and the footer field composing a local `mailto:` rather than
posting anywhere. That is why the cookie page can say "this site sets no
cookies" rather than being empty. **It also means these pages become wrong the
moment any of that changes.** Add analytics, a form backend, an embedded video
or a hosted font, and they have to be updated in the same change — and a cookie
banner added if one is then needed.

Running copy is the one thing on the site **set left rather than centred.**
`body` centres everything; centred prose past a couple of lines is unreadable,
so `.body` and `.foot` override it while the block itself stays centred.

**The email field has no mailing list behind it.** There is no backend on this
site, so rather than ship a control that silently does nothing, submitting
composes a real `mailto:` to `site.email` carrying the typed address as a
reply-to line. `type="email" required` means the browser blocks an empty or
malformed submit before the handler runs. If a real list is ever added, that
handler is the only thing that changes.

**The Process section scrolls too.** The image scrubs in and then keeps
drifting at `yPercent: -8` across the whole section — travelling slightly
slower than the page is what separates it from the list beside it, instead of
the two moving as one slab. Each step has its own trigger so they arrive in
sequence from their own positions.

Note the media and steps carry **no `.reveal` class**: that's the one-shot
badge/heading animation, and leaving it on would have it fighting the scrubbed
triggers for the same opacity.

**The filter transition is a staggered fade, and GSAP Flip is deliberately not
used.** Flip morphs each card from its old position to its new one, which is
worth doing in a grid and worth nothing in a single column — there are no
interesting positions to match. Worse, Flip works from measured rects, and a
sticky card's rect moves with the scroll position, so it would be measuring a
moving target. (Flip is still registered in `lib/gsap.js`; nothing uses it now.)

- Cards are keyed by `project.id` from the content file, never by array index.
  An index key makes React reuse DOM across filters, and the sticky offset is
  set from the index, so the wrong card inherits the wrong resting place.
- The fade is **opacity only, no `y`** — see the `.card` note above.
- `ScrollTrigger.refresh()` fires on completion because the section is a
  different height afterwards, and every trigger below it is measuring against
  the old number until it runs.

**StrictMode is on.** Effects run twice in development, so every GSAP setup is
wrapped in `gsap.matchMedia()` and reverted on cleanup. Adding an unwrapped
tween will produce doubled animations and orphaned ScrollTriggers.

**Lenis** is created once in `App.jsx` for the whole app, not per route —
recreating it on navigation drops the ticker mid-frame. Under reduced motion
`createLenis()` returns `null` and native scroll takes over untouched.

`lib/lenis.js` also exports **`scrollToSection(selector)`**, which the nav
uses. It holds a module-level reference to the live instance, because calling
native `scrollIntoView` while Lenis runs its own rAF loop makes the two fight
over `scrollTop`. With no instance (reduced motion) it falls back to native
smooth scroll, which the browser then ignores — the right result in both cases.

**The service ring** (`sections/Capabilities/useCarousel.js`) is a 3D cylinder:
cards sit evenly around a vertical axis, it turns continuously, you can grab it
and throw it, and it reports which card is facing you to the panel beside it.

It replaced a flat scrolling track, and **none of that machinery survives** —
there is no scroll container, no `scrollLeft`, no `scroll-snap`, and no
duplicated card list. A ring has no seam to hide, so each service is rendered
and announced exactly once — the old `aria-hidden` + `tabIndex={-1}` shadow copy
of every card is gone, and with it the risk of a service being read out or tabbed
through twice. (The `aria-hidden` still in the file is on decorative SVG icons,
which is unrelated.) Anything referring to `.track`, `pos`, `span` or a duplicate
set predates the ring.

Still **one value and one ticker**, and that part is not incidental: `angle`, in
degrees, is the only source of truth. Autoplay, drag, throw and the arrow tweens
all write that one number, and a single `apply()` on `gsap.ticker` pushes it to
the DOM. Autoplay writing a transform while a drag also writes one is how you
get a ring that stutters and fights the cursor.

#### Why spinning it used to feel broken

Four separate faults, all in the update loop. Worth reading before touching it,
because three of them looked like "the animation needs tuning" and none were.

- **The card's `<a>` was natively draggable.** The first `pointermove` of a spin
  started an HTML5 link drag, which fires `pointercancel` and
  `lostpointercapture`; the hook's own `pointercancel` handler then ended the
  drag. The ring followed the cursor for *exactly one event* and went dead for
  the rest of the gesture. Measured on the page: `pointerdown 1, pointermove 1,
  pointerup 0, pointercancel 1, dragstart 1`. The stylesheet already had
  `-webkit-user-drag: none` on the card *images*, which stops the ghost
  thumbnail but not the anchor around them. Now `dragstart` is
  `preventDefault`ed on the ring, and the CSS covers `.ring a` too.
- **Chrome focuses an anchor on mousedown**, so `onFocusIn` fired at the start of
  every drag and ran `spinTo()` — which sets `stepping`, and the ticker returns
  early while stepping. Pressing a card therefore started a 0.7s canned spin that
  ignored the pointer completely, then snapped to the dragged angle when the
  tween finished. Traced: a drag that should have turned the ring 60° instead sat
  at exactly 72.00° (one card step) for the whole sweep and jumped 60° in a single
  frame. Focus-to-front is for **keyboard** tabbing, so it now bails when
  `pressed`.
- **The drag was applied in `pointermove`, not in the ticker.** Pointer events
  arrive at the mouse's polling rate and the browser delivers several per frame,
  so it wrote six transforms two or three times a frame, off vsync, for one
  visible result — while the ticker sat idle because it returned early on
  `dragging`. `pointermove` now only records `targetAngle`.
- **Every rate was per *real* frame, not per unit time.** `AUTO_SPEED`,
  `FRICTION` and the throw velocity all assumed 60Hz, so on a 144Hz panel the
  ring auto-turned 2.4× too fast and a throw decayed 2.4× too early. They are all
  scaled by `deltaTime` now (clamped to 3 frames, or one stalled frame jumps the
  ring most of a turn).

Two consequences worth knowing:

- **Throw velocity is measured from how far the ring actually moved in a frame**,
  not from the delta between two pointer events. A single inter-event delta is a
  different quantity on every machine, and it was the *last* one — everybody
  slows slightly before releasing, so the throw usually died on the spot.
- **The hover lift is suppressed while the ring is in motion**, and eased rather
  than switched. Your cursor is by definition on the ring while dragging it, so
  every card passing under it fired `pointerenter`/`pointerleave` and popped up
  15px and back on *every* spin. The same suppression stops the side panel
  flicking through all five services as they sweep past the pointer. Because the
  lift is only advanced from inside `apply()`, `pointerdown` and `pointerup` both
  call it explicitly — otherwise pressing without moving, or releasing without a
  throw, leaves it frozen partway.

- **Three elements, and it has to be three.** `.stage` holds the camera
  (`perspective: 1500px`, dropping to 1100px on phones — less magnification on
  the front card is what makes it fit), `.ring` takes the rotation
  (`rotateX(-7deg) rotateY(angle)`), and each `.card` sits on the cylinder wall.
  One element cannot both establish a perspective and be rotated inside it. The
  perspective lives on the stage **once**, not as a `perspective()` per card:
  per-card gives each its own vanishing point and the cylinder stops reading as
  a single solid object.
- **The radius is derived, not set.** The chord between neighbours is
  `2r·sin(π/n)` and has to clear one card plus the 34px gap, so
  `radius = (cardWidth + GAP) / (2·sin(π/n))`. It is measured from the card's
  *rendered* width — `slots[0].offsetWidth` — which is why changing `--card-w` in
  CSS needs no edit here. Re-measured on resize **and after
  `document.fonts.ready`**, because fonts land after first paint and change card
  widths under you.

  The measured value is applied through the inline `translateZ(radius)` on each
  card. It is *also* written out as `--ring-radius` on the ring, but nothing
  currently reads that — it is a hook for CSS that does not exist yet, not a
  dependency, so do not assume removing it is safe or that it is doing anything.
- **`facing = angle - i * stepDeg`, and that minus sign is load-bearing.** It
  mirrors the card's own `rotateY(-i * stepDeg)`. Get it wrong and every card's
  opacity, z-index, hit-testing and active state is assigned to a *different*
  card — one 144° away, at five cards. It looks plausible, because a symmetric
  ring always has something at full strength; what gives it away is the
  frontmost card being unclickable and an edge-on sliver painting on top. This
  has bitten twice — `onFocusIn` carried the same inversion.
- **The front dead zone is computed from the card count.** `away` is
  `(1 - cos θ) / 2`, which reaches exactly 0 only when a card sits at precisely
  0°; a continuously turning ring never puts one there, so the frontmost card
  sat permanently just under full strength at 0.97 opacity. `frontClearFor(n)`
  reaches exactly half a step, `180/n` degrees. A hard-coded `0.1` happened to
  cover n=5 by under a degree and would have silently regressed at n=4, where
  half a step is 45°.
- **z-index and pointer-events read the raw `away`, not the remapped depth.**
  Inside the dead zone depth is 0 for *every* card in it, so two cards
  straddling the front would tie on z-index and could flicker over each other.
  `away` keeps them strictly ordered the whole way round.
- **The depth of field is one-sided, and follows the direction of travel.** A
  card swinging in toward the front stays at full strength the whole way; only
  one turning away fades. Fading both sides equally made cards arrive faded and
  strengthen as they landed, which reads as the ring struggling to keep up
  rather than as depth. `dir` is latched from the actual change in angle, so a
  frame that happens not to move does not reset it — and dragging backwards
  swaps which side softens, because the card leaving is now the other one.
- **No blur.** Recession is carried by opacity and by the perspective, which
  already shrinks a card as it travels back. Blur is the single most expensive
  thing that can be animated per frame: it forces a full re-raster of every card
  whose radius changes.
- **Opacity is quantised to 0.02 and skipped when unchanged.** A turning ring
  shifts it by a thousandth every frame — a style write per card per frame for a
  difference nobody can see. `transform` is deliberately *not* in that skip
  list: it genuinely differs every frame, and it is cheap, being composited.
- **`.card` transitions `box-shadow` only.** transform and opacity are written
  every frame by the hook, so a transition on either would chase its own target
  and lag the ring. Hover therefore changes the shadow alone — the lift itself
  (`scale`, `translateY`, `translateZ`) is applied *inside* `apply()`, because a
  CSS hover transform would be overwritten by the inline one on the next frame.

  The cards use `--shadow-float` / `--shadow-float-lift`, not `--shadow-card` /
  `--shadow-lift`: the latter reach 64px, which is more than the stage can hold.
  Remember a `box-shadow`'s reach below its box is **`offsetY + blur + spread`**,
  not `offsetY + blur/2` — getting that wrong is how an earlier too-small value
  looked correct on paper.
- **`.stage` has to *contain* the front card once perspective has magnified it,
  not merely sit behind it.** Nothing up the tree has an overflow, so a card
  taller than the stage spills into the next section rather than clipping.
  `.section` carries `overflow-x: clip` for the mirror-image reason: the side
  cards project outward past the front one, that painted extent is not something
  the layout box accounts for, and without it a side card widens the document
  and gives the whole page a horizontal scrollbar. `clip` rather than `hidden`
  so it never becomes a scroll container, and x only so the y the cards need
  stays visible.
- **Dragging is mouse-only.** Touch already has native momentum swipe, and the
  page has to stay scrollable under a finger. A drag that ends on a card must
  not also open it, so 3px of movement is still counted as a click and anything
  past that cancels the click in the capture phase. The arrow buttons stay
  because dragging is unreachable by keyboard.
- **Tabbing to a card behind the ring spins it to the front** rather than
  focusing something the visitor cannot see, taking the shortest way round. The
  arrows do the same one step at a time: a 0.7s `power3.out` on a proxy object
  whose `onUpdate` writes `angle`, with a `stepping` flag so the ticker leaves it
  alone while it runs.
- **Hover wins over rotation** for which card the panel describes — if you are
  pointing at a card, that is the one you want named, even while another is
  nearer the front. `data-active` is written only when it changes, not every
  frame, so CSS can hide the on-card label for whichever card the panel is
  already naming.
- `backface-visibility: hidden` on the cards, or a card past 90° shows through
  mirrored from behind.
- Rotation pauses on hover over any card, while pressed, while dragging, on
  focus within, when the tab is hidden, and entirely under reduced motion.

**The nav and the work tab bar share one position — they never stack.** Both
stick at `--nav-top`. A ScrollTrigger in `Nav.jsx` watches `#work` and lifts
the nav out through the top of the viewport for the length of that section, so
the tab bar takes over the slot rather than sitting under a second floating
bar. The trigger's `start`/`end` (`top top+=60`) is set to the point where the
tab bar pins, so one arrives as the other leaves instead of both showing for a
few frames.

The yielded nav also gets `inert`, so it can't be tabbed into while it's off
screen. If you add another sticky element, give it this same treatment rather
than stacking offsets.

**Both bars are black glass** — `--c-glass` at 0.72 alpha plus
`backdrop-filter: var(--blur-glass)`. That alpha is a floor, not a taste call:
below it, `--c-on-ink` labels drop under 7:1 contrast when a bar floats over
the brightest artwork in the grid. Both carry an `@supports` fallback to solid
`--c-ink` for engines without `backdrop-filter`.

The tab bar deliberately has **no background band of its own** — only the
track floats. A full-width opaque band at this position reads as a grey stripe
cutting across the artwork. The consequence is that `.bar` sets
`pointer-events: none` and `.list` sets it back to `auto`, so the transparent
strip either side of the track doesn't swallow clicks meant for the cards
beneath it.

Because the track is dark, the tab colours are inverted from the usual: the
sliding indicator is white, the active label is `--c-ink`, and the focus ring
is `--c-on-ink` (the global near-black ring is invisible there).

Note the master prompt's §2 lists glassmorphism as forbidden; this was an
explicit later instruction and overrides it.

The "See the work" pill sits **inside the tinted block, not on the image**.
The reference floats it over a photograph; here the image is the work itself,
and design work is type-heavy, so an overlay lands on someone's logo whatever
the crop. Nothing overlays the work anywhere on this site.

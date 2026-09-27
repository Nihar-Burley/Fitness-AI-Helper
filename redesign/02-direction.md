# 02 — Design Direction

## Current decision — v2 "Soft & friendly" (2026-09-27)

Direction A (Scoreboard) was built as a full prototype and **rejected** after review:
"it does not look user friendly, it is full messy, not able to understand clearly." The user
named the causes: **too much on each screen** and **ALL-CAPS narrow text**. They chose:

- **Look:** soft and friendly. Light background, rounded cards, normal sentence-case text, one accent colour, lots of space.
- **Density:** one job per screen; details one tap away (how-to, stats, history in sheets or tabs).
- **Reference:** Hevy for approachability only, not to be copied.
- **Colour:** all three accents (teal, blue, orange) as a **user setting**, with teal as the default.

**Personality:** clear, encouraging, calm.
**Signature trait:** sets written as plain sentences ("80 kg × 8 reps", "Last time: 80 kg × 6"), with
encouraging feedback ("Better than last time", "New personal best!"). No tables, columns,
symbols or jargon; "est. 1RM" becomes "Estimated max" with an (i) explanation.

**How it avoids copying Hevy:** Hevy uses a spreadsheet-style set table (SET / PREVIOUS / KG /
REPS columns with row checkboxes) and a blue accent. This design uses sentence rows with "last time"
underneath, a separate always-visible input panel at the bottom, a greeting-led Home focused on
today, plain-word menus, and teal by default.

**Type:** Outfit (headings, figures) + Manrope (body), both SIL OFL. Sentence case throughout.
**Tokens:** `redesign/tokens.css` (v2). Validated preview: `archive/v2-look-preview.html`.

Rules:
- One coloured (accent) button per screen: the next thing to do.
- No uppercase labels, no monospace, no symbol shorthand ("@", "×" only between weight and reps).
- Cards 18px radius, controls 14px, pills for filters; 1px borders with a hairline shadow in light mode only.
- Gym Mode is optional (Settings), default off, matching `User.gymModeDefault = false`.

---

## v1 (superseded) — original brief and tile choice

Status at the time: three directions proposed in `archive/v1-style-tiles.html`; A was picked.
Priority flow (from the audit checkpoint): **F2 — log a set in Gym Mode**. The tiles' key screen
is the active-workout set logger; every direction must fix audit problems P2–P4 there.
Palette: free to explore (the current "Iron & Chalk" colours are not a constraint).

---

## Brand brief

### Audience and context of use
- **Who:** people who lift 2–6 times a week, from first-month beginners following a template to
  intermediates running their own split. Mostly one person, one phone.
- **Where:** on the gym floor, phone in one hand or on a bench, between sets, 60–180 s windows.
  Hands may be chalky or sweaty, the room may be dim or harshly lit, signal may be missing.
  Planning (building workouts, reading progress) happens at home on a phone or laptop.
- **Implications:**
  - The next action (log the set) sits in the bottom third of the screen, reachable by thumb,
    with targets ≥ 48px — never behind a scroll.
  - Numbers are read at arm's length: weight, reps and rest time are the largest type on the
    screen, set in tabular figures.
  - Previous performance is always visible next to today's input — the core question is
    "what did I do last time?".
  - Offline is normal, not an error: pending sets look calm and clearly labelled.
  - Gym Mode is dark, high-contrast and glare-proof; planning screens can be light.

### Personality in 3 words
**Focused, sturdy, honest.**
Focused — one job per screen, no ornament competing with the numbers. Sturdy — heavy
type and solid controls that feel like equipment, not a toy. Honest — real numbers,
plain labels ("Log set 3", "1 set waiting to sync"), no hype copy.

### Reference products (qualities borrowed, not visuals)
1. **Strong (iOS/Android)** — set logging pre-filled from last session and completed with one
   tap; last time and today sit on the same row.
2. **Apple Watch Workout app** — glanceable metrics: one huge number at a time, legible at
   arm's length and mid-effort.
3. **Linear** — restraint in chrome: hairline structure, few colours, and one clear primary
   action, so the content carries the screen.

### Signature trait
Chosen per direction (see below); the final pick will be recorded here. Whatever is chosen is
applied to **every figure in the app** — sets, rest, volume, PRs, estimates.

---

## The three directions (see `style-tiles.html`)

| | A — Scoreboard | B — Logbook | C — Plate Stack |
|---|---|---|---|
| Feel | Stadium scoreboard, night session | A well-kept paper training log | Loading a bar: chunky, tactile, friendly |
| 3 words | loud, exact, relentless | calm, literate, methodical | bold, warm, fast |
| Signature | Oversized condensed numerals — weight × reps rendered like a scoreboard | Ruled log rows with a margin rule — last time and today on one line, like a notebook | Sets drawn as plates loaded on a bar, colour-coded by the IWF plate code |
| Display type | Big Shoulders Display (OFL) | Newsreader serif (OFL) | Bricolage Grotesque (OFL) |
| Body type | IBM Plex Sans (OFL) | Geist (OFL) | Manrope (OFL) |
| Figures | JetBrains Mono + condensed display | Geist Mono | Bricolage tabular |
| Default theme | Dark-first | Light-first | Light-first |
| Neutrals | Olive-graphite | Paper and blue-black ink | Warm stone |
| Primary | Signal lime (fill) / deep olive (text on light) | Racing green | Oxide orange |
| Secondary | Hot coral (PRs, rest) | Stamp red (PRs, margin rule) | Plate yellow (PRs) |
| Geometry | 2px radius, hairline borders, dense | 0–4px, ruled lines, generous whitespace | 18–22px radius, borderless filled tiles |
| Density | High | Medium-low | Medium |
| Imagery | Monochrome exercise stills on graphite | Line diagrams on paper | Full-colour stills on stone tiles |

All pairs used for text were checked against WCAG AA before building (lowest text/background
pair across all six themes: 5.18:1). The live ratios are printed in the tiles file.

---

## Decision (2026-09-26)

**Chosen: Direction A — Scoreboard**, unmodified (no elements borrowed from B or C).

Why it fits the brief:
- The hottest path (F2) is about reading two numbers at arm's length; A makes weight × reps
  and rest time the largest type on the screen, in a condensed face that fits big figures
  into a 375px column.
- Dark-first matches the gym context (dim rooms, glare, battery), and a light theme still exists
  for planning screens.
- Signal lime is used only for "the thing you do next", so the primary action is never in doubt
  (fixes P5's four-equal-buttons problem by construction).
- Hairline structure and 2px corners carry the "sturdy, honest" personality without shadows,
  blur or glow, which removes most of the AI-default patterns found in the audit.

**Signature trait (applied everywhere):** oversized condensed numerals in Big Shoulders Display
for every hero figure (set values, rest, volume, PRs, estimated 1RM), with JetBrains Mono for
tabular data and uppercase mono labels. Lime appears once per screen, on the next action.

Rules that follow from it:
- One lime element per screen (the primary action or the "now" marker), never decoration.
- Coral (`--highlight`) is reserved for rest time and PRs.
- Borders, not shadows. Radius 2px on controls and cards; 4px on the phone-scale screen only.
- Uppercase mono labels at 11–12px with +0.06em tracking; body copy stays sentence case in Plex Sans.
- Gym Mode = the dark theme, forced on the active-workout screen.

Final tokens: `redesign/tokens.css`.

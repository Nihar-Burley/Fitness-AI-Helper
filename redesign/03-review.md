# 03 — Review: v2 "Soft & friendly" prototype

Prototype: `redesign/prototype/index.html` (single file; opens by double-click).
Start at the screen index (`#/`) or at Home (`#/home`). Press **R** for design notes on each screen.
Before vs after: `#/compare/f1` … `#/compare/f6`.
v1 (Scoreboard, rejected) is in `archive/`.

## What changed from v1, in answer to the feedback

| Feedback | v2 answer |
|---|---|
| "Too much on each screen" | Home shows only today's workout and this week's ticks. The workout screen shows one exercise; the how-to guide, exercise list, goal editing and swap live behind **How to do it** and **⋯**. Progress is 3 numbers, 1 chart and 1 list. |
| "ALL-CAPS narrow text" | Sentence case everywhere; Outfit + Manrope; no monospace or uppercase labels. |
| "Not able to understand clearly" | Plain words: "4 sets · 6–8 reps · 80 kg", "Last time: 80 kg × 6 reps", "Estimated max" with an (i) explanation, "Stopped early", "Saved on this phone". |
| "Not a copy of another app" | Sentence-style set rows (not a spreadsheet table), bottom input panel, greeting Home, teal default (see 02-direction). |
| "All three colours as a setting" | Settings → App colour: Teal / Blue / Orange, in light and dark, saved per device. |

## Automated checks

**Anti-AI scan** (prototype source): 0 purple/indigo, 0 radial gradients, 0 blur/backdrop-blur,
0 emoji, 0 hype copy, 0 placeholder text, 0 sparkle icons. Colours appear only in the token
block, except the three swatch colours that preview the App colour choice in Settings. Justified:
one `linear-gradient` fades the page into the sticky Start button so content doesn't cut off
abruptly; rounded cards use a 1px border with a hairline shadow in light mode only (not
`rounded-2xl + shadow-lg`).

**Browser sweep** (`checks/report.md`): 45 routes × 375/1440 px × light/dark = 180 runs, with 0
JavaScript errors, 0 horizontal overflow, 0 WCAG AA contrast failures (one found and fixed: success
green on its pale chip, 4.49 → 5.82:1) and 0 3D/animation library requests. The only flags are
the 4 loading-skeleton states, which have little text by design.

**Flow test:** 37/37 pass. It covers every core flow, offline logging, the App colour and Gym Mode
settings, validation, undo, and "history never changes when you edit a workout".

**Screenshots reviewed by eye:** Home, the workout screen before and after a set (light and Gym
Mode orange), Exercises, Progress (desktop dark). Fixes after looking: the level badge squeezed
names (moved into the grey line), a toast covered the Complete button (toasts now show at the top on
the workout screen), the "uploading" icon looked like "offline", and the dark-mode switch knob was
hard to see.

## Checklist

**Must not appear:** none of the listed patterns appear (no purple gradients, gradient buttons,
blob heroes, glassmorphism, identical 3-card rows, emoji, single default font, stock grey,
hype copy, sparkles, fake stats, everything-centred).

**Must appear**
- [x] Signature trait on every set, everywhere: sentence rows with "last time" and encouragement
- [x] One accent button per screen (Start workout, Complete set, Add to a workout, Create account)
- [x] Left-aligned text; spacing rhythm from cards and section gaps
- [x] Verb-first microcopy: "Complete set 3", "Start workout", "Add 2 exercises", "Replace with another exercise"
- [x] Realistic content: long names, an empty workout, a workout stopped early, every tracking type
- [x] Tabular numbers for all figures
- [x] Designed loading, empty and error states on every key screen
- [x] One icon set (Lucide, 2px)
- [x] AA contrast in both themes and all three accents; visible focus rings; keyboard support (sheets trap focus, Esc closes, Enter completes a set, `/` searches)

## Usability pass (taps)

| Flow | Current app | v2 |
|---|---|---|
| Start today's workout | 3 + list scan | **1** |
| Log a set | 1 + scroll, timer off-screen | **1**, timer in view |
| Replace an exercise | ~4, two page changes | **3**, same page |
| Find and add an exercise | ~5 | **4** |
| Reach history | not in the tab bar | **2** (Progress → History) |
| Sign-up → first workout | ~5 | **3** |

Going back to the previous exercise now takes one extra tap (⋯ → Go back), a deliberate trade to
keep the workout screen uncluttered. Nothing else got worse.

## Known gaps

- The "before" side of the compare pages is rebuilt from code, not screenshots (the database wasn't running).
- 24 of 399 exercises are in the mock data; calendar, admin and password-reset screens aren't redesigned.
- No 3D: the muscle map is a flat drawing. A 3D viewer could come back behind an explicit button on the exercise page.

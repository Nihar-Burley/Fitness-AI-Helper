# Browser check report — v2 prototype

Run: 2026-09-27 · Playwright Chromium · `redesign/prototype/index.html`
(v1 results are superseded; the v1 prototype is in `archive/`.)

## Route sweep — 180 runs

Every link on the screen index (45 routes including all `?state=` variants and the six compare
pages) × 375 / 1440 px × light / dark. Screenshots: `checks/<route>__<width>__<theme>.png`.

| Check | Result |
|---|---|
| JavaScript errors / failed requests | 0 / 0 |
| Horizontal overflow | 0 |
| Blank or "not found" screens | 0 (the 4 flags are `#/workout?state=loading` skeletons) |
| Text below WCAG AA | 0 (fixed: success green on its pale chip was 4.49:1, now 5.82:1) |
| 3D / Lottie / Spline / Shery requests | 0 |

## Flow test — 37/37 pass (375 px)

- **F1:** Home → Start workout in one tap; Complete button visible without scrolling.
- **F2:**
  - A set appears as a plain sentence.
  - The rest timer and the Complete button both stay in view.
  - Personal-best banner and "Better than last time" note.
  - Friendly zero-reps error; skip rest.
  - How to do it and Swap open as sheets, and Esc closes them.
  - Hold timer for timed exercises.
  - Finishing early asks first; the summary lists new bests.
  - The finished workout tops History.
- **Offline:** a set shows "Saved on this phone"; going online uploads it.
- **F3:**
  - Remove, then undo puts it back in place.
  - Move down, and replace in place.
  - Add two at once, including re-adding an exercise.
  - Goal validation keeps what you typed; the goal saves.
  - Past workout unchanged.
- **F4:** search, no-results message, Pull filter, add to a workout.
- **Settings:** App colour switches the accent; Gym Mode applies to the workout screen.
- **F6:** 3 friendly sign-up errors → choose a plan → Home with today's workout.
- **Tools:** review notes (R); no JavaScript errors across all flows.

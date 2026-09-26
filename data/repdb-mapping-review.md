# RepDB exercise mapping - review

Generated 2026-09-25T07:22:14.722Z against release `free-400-2026-07` (400 RepDB exercises, 400 with images).

Our exercise library: **153** exercises. Exact matches: **80**. Accepted proposals: **21**. Manual mappings: **9**. Rejected proposals: **5**. Still pending review: **33**. No plausible match: **6**.

Exact matches and accepted proposals are already written to `data/repdb-mapping.json`. Pending proposals below still need a human decision - **nothing pending is wired into the app yet.**

## How to accept a proposal

Open the candidate's image at `public/exercise-media/repdb/<repdbId>-peak.webp` (or `-main.webp`), confirm it actually shows our exercise, then add it to `ACCEPTED_PROPOSALS` in `scripts/map-repdb-exercises.ts` and re-run the script (keeps the decision reproducible on re-runs).

## Accepted (21)

- `assisted-pull-up-machine` -> `assisted-pull-ups` (score 0.76)
- `barbell-bent-over-row` -> `barbell-row` (score 0.88)
- `bent-over-dumbbell-reverse-fly` -> `dumbbell-reverse-fly` (score 0.81)
- `cable-rope-hammer-curl` -> `cable-hammer-curl` (score 0.88)
- `chin-up` -> `chin-ups` (score 0.91)
- `decline-barbell-press` -> `decline-bench-press-barbell` (score 0.83)
- `dumbbell-chest-supported-row` -> `chest-supported-db-row` (score 0.92)
- `dumbbell-curl` -> `seated-dumbbell-curl` (score 0.79)
- `dumbbell-overhead-triceps-extension` -> `single-arm-dumbbell-overhead-tricep-extension` (score 0.83)
- `hack-squat-machine` -> `hack-squat` (score 0.70)
- `hip-abduction-machine` -> `hip-abduction` (score 0.94)
- `incline-barbell-press` -> `incline-bench-press` (score 0.83)
- `leaning-cable-lateral-raise` -> `cable-lateral-raise` (score 0.82)
- `overhead-barbell-press` -> `ohp` (score 0.89)
- `plate-pinch-hold` -> `plate-pinch` (score 0.82)
- `seated-cable-row` -> `wide-grip-seated-cable-row` (score 0.76)
- `skull-crushers` -> `skull-crusher` (score 0.96)
- `step-up` -> `step-ups` (score 0.91)
- `triceps-pushdown` -> `v-bar-tricep-pushdown` (score 0.77)
- `v-up` -> `v-ups` (score 0.80)
- `wide-grip-lat-pulldown` -> `lat-pulldown` (score 0.71)

## Manual mappings (9)

Picked by hand from the full RepDB catalog after viewing the image; the name scoring missed them.

- `close-grip-lat-pulldown` -> `v-bar-lat-pulldown`
- `diamond-push-up` -> `diamond-push-ups`
- `dips-chest-focus` -> `dips`
- `farmer-s-carry` -> `dumbbell-farmers-walk`
- `pec-deck-machine-fly` -> `pec-deck`
- `reverse-barbell-curl` -> `reverse-curl`
- `swiss-ball-leg-curl` -> `ball-leg-curl`
- `triceps-kickback` -> `tricep-kickback`
- `wrist-curl` -> `dumbbell-wrist-curl`

## Rejected (5)

Scored >= 0.7 but wrong on inspection - kept out of `data/repdb-mapping.json`.

- `kneeling-cable-pulldown` -> `kneeling-cable-row`: different movement (pulldown vs. row), not just a variant
- `machine-y-raise` -> `machine-calf-raise`: unrelated exercise - matched on shared word "machine" only
- `plate-front-raise` -> `cable-front-raise`: equipment mismatch (plate vs. cable) not caught by the equipment check, since our OTHER tag can't be verified
- `reverse-barbell-curl` -> `barbell-curl`: loses the defining reverse grip the exercise is named for
- `smith-machine-hip-thrust` -> `smith-machine-shrug`: unrelated exercise - matched on shared "smith machine" phrase only

## Pending proposals (33)

Scores are demoted 40% when the candidate's RepDB `equipment` field doesn't match any of our exercise's `equipment` tags (⚠ equip below) - a same-name candidate can still score high on text alone while showing the wrong apparatus. Demotion can surface a better-fitting candidate elsewhere in the top-3, but it's not a substitute for looking at the image. Movement-pattern mismatches (e.g. a pulldown matched to a row) aren't caught by any automated signal here - only the image and a human catch those.

| Our exercise | Our slug | Candidate (score) |
|---|---|---|
| Incline Cable Fly | `incline-cable-fly` | Cable Fly `cable-fly` (0.67 ⚠ already used by an exact match)<br>Cable Crunch `cable-crunch` (0.50 ⚠ already used by an exact match)<br>Kneeling Cable Row `kneeling-cable-row` (0.48) |
| Machine Lateral Raise | `machine-lateral-raise` | Machine Calf Raise `machine-calf-raise` (0.67)<br>Smith Machine Calf Raise `smith-machine-calf-raise` (0.58 ⚠ already used by an exact match)<br>Bodyweight Lateral Raise `bodyweight-lateral-raise` (0.56) |
| Cable Y-Raise | `cable-y-raise` | Cable Front Raise `cable-front-raise` (0.67 ⚠ already used by an exact match)<br>Cable Lateral Raise `cable-lateral-raise` (0.62 ⚠ already used by an exact match)<br>Cable Fly `cable-fly` (0.47 ⚠ already used by an exact match) |
| Cable Reverse Fly | `cable-reverse-fly` | Cable Fly `cable-fly` (0.67 ⚠ already used by an exact match)<br>Reverse Plank `reverse-plank` (0.48)<br>Cable Front Raise `cable-front-raise` (0.43 ⚠ already used by an exact match) |
| Neutral-Grip Lat Pulldown | `neutral-grip-lat-pulldown` | Lat Pulldown `lat-pulldown` (0.65 ⚠ already used by an exact match)<br>One-Arm Lat Pulldown `one-arm-lat-pulldown` (0.59)<br>Straight-Arm Pulldown `straight-arm-pulldown` (0.46 ⚠ already used by an exact match) |
| Stair Climber | `stair-climber` | Mountain Climbers `mountain-climbers` (0.62 ⚠ already used by an exact match) |
| Low-to-High Cable Fly | `low-to-high-cable-fly` | Cable Fly `cable-fly` (0.61 ⚠ already used by an exact match)<br>Cable Upright Row `cable-upright-row` (0.47)<br>Cable Bent-Over Row `cable-bent-over-row` (0.39) |
| Leg Press Calf Raise | `leg-press-calf-raise` | Leg Press `leg-press` (0.61 ⚠ already used by an exact match)<br>Seated Calf Raise `seated-calf-raise` (0.53 ⚠ already used by an exact match)<br>Machine Calf Raise `machine-calf-raise` (0.52) |
| Cable Pull-Through | `cable-pull-through` | Cable Face Pull `face-pull` (0.59 ⚠ already used by an exact match)<br>Cable Upright Row `cable-upright-row` (0.41)<br>Cable Fly `cable-fly` (0.36 ⚠ already used by an exact match) |
| JM Press | `jm-press` | Push Press `push-press` (0.57)<br>Floor Press `floor-press` (0.53 ⚠ already used by an exact match)<br>Spoto Press `spoto-press` (0.53) |
| Machine Crunch | `machine-crunch` | Machine Chest Press `chest-press-machine` (0.57 ⚠ already used by an exact match)<br>Crunches `crunches` (0.53)<br>Machine Calf Raise `machine-calf-raise` (0.52) |
| Donkey Calf Raise | `donkey-calf-raise` | Seated Calf Raise `seated-calf-raise` (0.57 ⚠ already used by an exact match)<br>Machine Calf Raise `machine-calf-raise` (0.55)<br>Standing Calf Raise `standing-calf-raise` (0.53 ⚠ already used by an exact match) |
| Reverse Wrist Curl | `reverse-wrist-curl` | Dumbbell Reverse Curl `db-reverse-curl` (0.55)<br>Dumbbell Wrist Curl `dumbbell-wrist-curl` (0.52)<br>Reverse Lunge `reverse-lunge` (0.46) |
| Cable Crossover High-to-Low | `cable-crossover-high-to-low` | Cable Bent-Over Row `cable-bent-over-row` (0.54)<br>Cable Upright Row `cable-upright-row` (0.50)<br>Bodyweight Overhead Press `bodyweight-overhead-press` (0.41) |
| Rope Overhead Triceps Extension | `rope-overhead-triceps-extension` | Overhead Tricep Extension `overhead-tricep-extension` (0.54 ⚠ equip)<br>EZ-Bar Overhead Tricep Extension `ez-bar-overhead-extension` (0.51 ⚠ equip)<br>Kettlebell Overhead Tricep Extension `kettlebell-overhead-tricep-extension` (0.45 ⚠ equip) |
| Narrow Stance Leg Press | `narrow-stance-leg-press` | Leg Press `leg-press` (0.54 ⚠ already used by an exact match)<br>Horizontal Leg Press `horizontal-leg-press` (0.44) |
| Machine Triceps Extension | `machine-triceps-extension` | Back Extension `back-extension` (0.53)<br>Machine Bicep Curl `machine-bicep-curl` (0.49)<br>Machine Assisted Dips `assisted-dips` (0.45) |
| Sissy Squat | `sissy-squat` | Pistol Squat `pistol-squat` (0.53 ⚠ already used by an exact match)<br>Jump Squat `jump-squat` (0.47)<br>Split Squat `split-squat` (0.44) |
| Reverse Pec Deck Fly | `reverse-pec-deck-fly` | Reverse Plank `reverse-plank` (0.52)<br>Reverse Crunches `reverse-crunches` (0.47) |
| Chest-Supported Machine Row | `chest-supported-machine-row` | Machine Chest Press `chest-press-machine` (0.51 ⚠ already used by an exact match)<br>Machine Assisted Dips `assisted-dips` (0.44)<br>Machine Preacher Curl `machine-preacher-curl` (0.44) |
| Resistance Band Chest Press | `resistance-band-chest-press` | Banded Chest Stretch `banded-chest-stretch` (0.50)<br>Banded Ankle Stretch `banded-ankle-stretch` (0.40)<br>Banded Triceps Stretch `banded-triceps-stretch` (0.38) |
| Incline Y-Raise | `incline-y-raise` | Incline Push-Up `incline-push-ups` (0.50)<br>Incline Hammer Curl `incline-hammer-curl` (0.43)<br>Lying Leg Raise `lying-leg-raise` (0.42) |
| Reverse Hyperextension | `reverse-hyperextension` | Back Extension `back-extension` (0.50)<br>Reverse Plank `reverse-plank` (0.39)<br>Reverse Crunches `reverse-crunches` (0.35) |
| Sled Push | `sled-push` | Push-Up `push-up` (0.50 ⚠ already used by an exact match)<br>Sled Row `sled-row` (0.46)<br>Push Jerk `push-jerk` (0.43) |
| Face-Away Cable Reverse Fly | `face-away-cable-reverse-fly` | Cable Fly `cable-fly` (0.48 ⚠ already used by an exact match)<br>Cable Face Pull `face-pull` (0.47 ⚠ already used by an exact match)<br>Reverse Plank `reverse-plank` (0.36) |
| Weighted Sit-Up | `weighted-sit-up` | Weighted Wall Crunch `weighted-wall-crunch` (0.48)<br>Sit-Ups `sit-ups` (0.47)<br>Bodyweight Squat `bodyweight-squat` (0.38) |
| Overhead Cable Triceps Extension | `overhead-cable-triceps-extension` | Overhead Tricep Extension `overhead-tricep-extension` (0.48 ⚠ equip)<br>Wide Grip Seated Cable Row `wide-grip-seated-cable-row` (0.45)<br>Kettlebell Overhead Tricep Extension `kettlebell-overhead-tricep-extension` (0.44 ⚠ equip) |
| Toe Touches | `toe-touches` | Toes to Bar `toes-to-bar` (0.47)<br>Crunches `crunches` (0.38) |
| Rowing Machine | `rowing-machine` | Smith Machine Bent Over Row `smith-machine-bent-over-row` (0.47)<br>Machine Bicep Curl `machine-bicep-curl` (0.44)<br>Machine Calf Raise `machine-calf-raise` (0.44) |
| Cable Donkey Kick | `cable-donkey-kick` | Cable Glute Kickback `cable-kickback` (0.45 ⚠ already used by an exact match)<br>Cable Tricep Kickback `cable-tricep-kickback` (0.44)<br>Cable Fly `cable-fly` (0.38 ⚠ already used by an exact match) |
| Resistance Band Row | `resistance-band-row` | Banded Ankle Stretch `banded-ankle-stretch` (0.42)<br>Banded Fire Hydrant `banded-fire-hydrant` (0.38)<br>Banded Chest Stretch `banded-chest-stretch` (0.36) |
| Incline Treadmill Walk | `incline-treadmill-walk` | Incline Push-Up `incline-push-ups` (0.39) |
| Elliptical Trainer | `elliptical-trainer` | Machine Calf Raise `machine-calf-raise` (0.39)<br>Captain's Chair Knee Raise `captains-chair-knee-raise` (0.38) |

## No plausible match (6)

These exercises have no RepDB candidate scoring above the proposal floor. They'll keep the
existing gradient + icon fallback.

| Our exercise | Our slug | Best score seen |
|---|---|---|
| Meadows Row | `meadows-row` | 0.27 |
| Pallof Press | `pallof-press` | 0.33 |
| Recumbent Bike | `recumbent-bike` | 0.24 |
| Stationary Bike | `stationary-bike` | 0.25 |
| Treadmill Run | `treadmill-run` | 0.24 |
| Treadmill Walk | `treadmill-walk` | 0.33 |


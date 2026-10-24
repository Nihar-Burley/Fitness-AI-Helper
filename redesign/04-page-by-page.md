# 04 — Page-by-page redesign (v3, "Design B")

Started 2026-09-27. This is the working reference for every remaining round: read it before
gathering the next page, and update it at the end of each round.

Earlier docs: `01-audit.md` (audit), `02-direction.md` (v2 "Soft & friendly" direction; its rules on
sentence case and one job per screen still apply), `03-review.md` (v2 prototype review).

---

## 1. How each round works

1. **Gather** the page: route file, components, data queries, URL params, loading/empty/error
   states, and the existing browser tests (`e2e/`) that touch it. Screenshot the current page on
   phone (390 px) and desktop (1440 px), signed in as the demo user.
2. **Design 2–3 options** as one published artifact: each option on a phone frame and a desktop
   frame, with switches for Teal / Blue / Orange and Light / Dark, using **real content** from the
   database (never lorem ipsum or invented numbers). Say what changes and which libraries it uses.
3. **The user picks** (sometimes a mix, e.g. "A but cards from B").
4. **Build exactly the picked mockup** (see rule 2.1), keep every existing feature, then check.
5. **Check** (section 6), update this file, and ask about the next page.

## 2. Rules

### 2.1 Build what the mockup shows — nothing more, nothing less
Learned in round 2: I added counts, an extra chip row, extra buttons, and the user said
*"filter and that all is not designed as given in the design"*. So:
- Before building, **list every element** of the picked mockup, phone and desktop separately.
- After building, **compare screenshots side by side with the mockup in the same state**
  (same filter, same step, same account).
- Features the page must keep but the mockup doesn't show go **below / after** the mockup's
  content, in the same visual style, and are **named in the summary**.
- If real data forces a difference (e.g. a count or a date), keep the mockup's placement and
  **say so in the summary**.

### 2.2 Fixed by the user
- Keep the **theme modes** (light, dark, Gym Mode) and the **three app colours** (teal default,
  blue, orange). Token values live in `src/app/globals.css`; don't change them.
- The whole app must read as **one product**.
- References are fine; **don't copy** other apps.
- Use modern components and external libraries.
- Must **not look AI-generated**: no purple gradients, glassmorphism, emoji, sparkle icons, hype
  copy, identical 3-card rows, everything centred.

### 2.3 Carried over from v2 (`02-direction.md`)
- Sentence case everywhere; **no ALL-CAPS labels, no monospace**.
- One clear job per screen; one main (accent) action per screen.
- Plain words ("Last time", "Est. max", "Can't use this equipment?").
- Tabular numbers for figures. Lucide icons only.

### 2.4 Project rules (CLAUDE.md)
Real data only, validate input, enforce ownership, loading/empty/error/success states,
mobile-first, accessible. Never delete global exercises or workout history when editing workouts.

---

## 3. Design system: "Design B · Coach" (picked in round 1)

| Thing | Value |
|---|---|
| Fonts | **Sora** (headings, figures) + **Figtree** (body), set in `src/app/layout.tsx` via `next/font` (`--font-app-heading`, `--font-app-body`) |
| Radii | controls 14px (`rounded-lg`), cards 22px (`rounded-xl`), hero panels & sheets 26px (`rounded-2xl`), chips fully round |
| Hero panel | `bg-primary text-primary-foreground`, radius 26, faint ring decoration (`border-[34px] border-current opacity-[0.08]` circle), white inverted main button (`bg-primary-foreground text-primary`) |
| Picture frames | new token **`bg-media` / `text-media-foreground`** (`#d6f1fc`, the RepDB art backdrop) so exercise art fills its frame in both themes |
| Cards | `rounded-[20px]`/`rounded-[22px] border bg-card`, hairline `shadow-card` in light only |
| Chips / pills | `h-[38px] rounded-full border px-3.5 text-sm font-bold`; active = `bg-primary text-primary-foreground` (or `bg-primary-soft text-primary` for a set menu) |
| Segmented control | `rounded-[14px] bg-secondary p-[3px]`, active item `bg-card` + small shadow |
| Tip box | `rounded-2xl bg-primary-soft`, bold "Tip" in primary |
| Mistake marker | `size-6 rounded-lg bg-destructive-soft text-destructive` with "!" |
| Safety note | `bg-warning-soft text-warning-foreground` with ShieldAlert |

### App shell (round 1)
- **Desktop top bar** (`TopNav.tsx`): logo, pill menu with a sliding highlight (motion `layoutId`),
  Search button (opens the command palette, also Ctrl K), sync status, account menu.
  Signed in: Home / Exercises / Workouts / Progress. Signed out: Home / Exercises / Plans +
  Sign in + Create account.
- **Phone dock** (`BottomNav.tsx`): floating dark bar, Home · Exercises · **raised Start button** ·
  Progress · You. Start opens `QuickStartSheet` (resume / start any workout; today's first; links to
  all workouts). Signed out: Home · Exercises · Start (→ login) · Plans · Sign in.
- Main content has `pb-32` on phone to clear the dock. Anything pinned to the bottom must sit at
  `bottom-[calc(max(12px,env(safe-area-inset-bottom))+100px)]`.

### Shared building blocks (reuse these)
| Component | Path | Use |
|---|---|---|
| `Drawer` (vaul) | `src/components/ui/drawer.tsx` | phone bottom sheets |
| `SwipeRail` (embla) | `src/components/home/dashboard/SwipeRail.tsx` | horizontal swipe rows; `gridClassName` turns it into a grid on wider screens |
| `SectionHeading` | `src/components/home/dashboard/SectionHeading.tsx` | "Title ……… link" rows |
| `FacetOptionList`, `FacetSegments` | `src/components/exercise/FacetOptions.tsx` | option lists with counts, segmented single-choice |
| `ExerciseCard` | `src/components/exercise/ExerciseCard.tsx` | exercise card (picture, name, "equipment · level", tip) and list row |
| `useStartWorkout` | `src/lib/hooks/useStartWorkout.ts` | every "Start workout" button |
| `openCommandPalette()` | `src/components/command/CommandPalette.tsx` | any search button |
| `AddToWorkoutDialog` | `variant="button" | "icon"` | Add to workout |
| `StepGuide*` | `src/components/exercise/detail/StepGuide.tsx` | step-by-step guide with shared current step |
| NumberFlow | `@number-flow/react` | animated figures |

### Layout technique for phone vs desktop order
When phone and desktop show the same blocks in different orders, render each block **once** and
use `display: contents` on the column wrappers on phone plus `order-*` classes
(see `src/app/exercises/[slug]/page.tsx`). Avoid rendering the same text twice (tests and screen
readers see both).

### Libraries added in this redesign
`vaul`, `@number-flow/react`, `embla-carousel-react`. Install with
`npm install --legacy-peer-deps …` (an existing nodemailer / next-auth peer conflict, unrelated).

---

## 4. Page order and status

| # | Page | Status | Artifact with the options |
|---|---|---|---|
| 1 | App shell + signed-in Home | **Built** — Design B "Coach" | https://claude.ai/artifact/7MFaz3qP9CpD8h9t1xjG3R |
| 12→ | Landing page (signed out) + About | **Built** (done early at the user's request) — Design A "Show the app"; About not yet | https://claude.ai/artifact/E16haZkoUL2x6ayfL98Zdd |
| 2 | Exercises list and search | **Built** — A layout with B's cards | https://claude.ai/artifact/CnvAHq1D6qBUPjGi9FinQ7 |
| 3 | Exercise detail | **Built** — B "Step by step" + A's numbers strip | https://claude.ai/artifact/4FCwd7tfK6bZ9ZjBhinwqD |
| 4 | Workouts list, templates (plans), new workout | **Built** — A "Picture cards" | https://claude.ai/artifact/V3jsG1ju4eJ5d2FXXiwkg8 |
| 5 | Workout builder (edit a workout) | **Built** — C "Session preview" | https://claude.ai/artifact/Bvv25kubZQy3CscVVVogaS |
| 6 | Active workout and Gym Mode | **Next** | |
| 7 | History and workout summary | | |
| 8 | Progress and exercise progress | | |
| 9 | Calendar | | |
| 10 | Profile and settings | | |
| 11 | Sign in, register, password reset | | |
| 12 | About (landing already done) | | |
| 13 | Admin: dashboard and exercise editor | | |

---

## 5. What each round decided

### Round 1 — App shell + signed-in Home (Design B "Coach")
- Signed-in Home is now the **PRD §24 dashboard** (it used to show the marketing hero).
- Data: `src/lib/home/dashboard.ts` → `getHomeDashboard(userId)`:
  featured workout (scheduled today → next scheduled → last done → latest), active session,
  week (Mon–Sun, done / planned), muscle shortcuts with live counts (`getMuscleShortcuts()`),
  recently trained exercises (from real sessions), 30-day snapshot (workouts, kg, PRs,
  8-week volume), 3 latest personal bests.
- UI: `src/components/home/dashboard/*` — `TodayHero` (Start / Resume / Build your first workout),
  `WeekRings`, `MuscleTiles`, `RecentExercises`, `SnapshotCard` (NumberFlow), `PersonalBests`,
  phone-only `PhoneHeader`. Suspense skeleton `HomeDashboardSkeleton`.
- New API: `GET /api/quick-start` (auth-guarded) for the dock's Start sheet.
- Fixes along the way: dev-only CSP now allows `'unsafe-eval'` (`src/proxy.ts`, production
  unchanged); stable `DndContext id` in `WorkoutBuilder` (hydration warning).

### Landing page (signed out) — Design A "Show the app"
- `src/components/home/LandingPage.tsx` + `landing/{AppPreview,PromiseSteps,PlanCards}.tsx`,
  data `src/lib/home/landing.ts` (`getLandingData()`: live counts, featured exercise
  Barbell Bench Press with fallback, the 5 preset plans, example workout = first day of 6-Day PPL).
- Headline "See it. Learn it. Lift it. Track it." (PRD §36). Lift it / Track it illustrations are
  labelled **"Example"**; the phone preview is labelled "Example Home screen".
- Removed: stock photos (`public/images/home/*`), 9 unused old home components, the 3D hero scene,
  `getLandingStats`.
- Fixed: Start/Peak toggle text was invisible in dark mode (`ExerciseHeroImage`).

### Round 2 — Exercises list and search (A layout, B cards)
- **Desktop:** title, long search (`/` hint), **A to Z** sort button, grid/list switch; filter bar =
  type tabs (no counts) + pill menus Muscle (with Push/Pull/Legs), Equipment (most common first),
  Level, Movement — each a one-column list with counts and **Clear / Show N** footer — + small
  "Only my equipment" switch + result count at the right end.
- **Phone:** "Exercises" + "435 in the library", short search, chip row (Filters with badge +
  6 muscle groups, active chip has ×), "66 chest exercises" + "A to Z ▾". Type, all facets and
  Pictures/List live in the Filters sheet.
- Cards: design B card (picture 4:3 on `bg-media`, name, "equipment · level", tip one line).
  Grid 2 / 3 / 4 / 5 columns.
- **Load more** instead of page numbers: `getExercises(filters, owned, { throughPage: true })`;
  `?page=N` stays in the URL so reload and Back work.
- Live facet counts: `src/lib/exercises/facets.ts` (`computeFacetCounts`, each facet counted with
  the other filters applied). Filter/URL helpers: `src/lib/exercises/filterState.ts`.
- Muscle filter semantics unchanged: main **or** secondary muscle (so Chest = 66, not 47).
- Removed `FilterFields.tsx`.

### Round 3 — Exercise detail (B "Step by step" + A's numbers strip)
- Desktop: left pinned column = picture (label "Start position · step N") + muscle tile
  (2D front/back, legend "Chest (main)…", **View in 3D**). Right = chips, name,
  **Add to workout**, tip, numbers strip, Setup/Execution steps (current highlighted with its pose
  tag), breathing, common mistakes; then safety, Why this exercise, Alternatives.
- Phone: back · name · **+**, picture, dots, swipe step card (Previous / Next), tip, numbers strip,
  then all steps and the rest.
- Picture follows the step: setup → start picture, execution → peak picture (only when both exist).
- **Numbers strip** (A's, exact format): Last time `145 × 10` / `kg · date`, Best `145 × 10` / `kg`,
  Est. max `193` / `kg`. Data `src/lib/progress/exerciseNumbers.ts`; non-weight types use their own
  wording and drop Est. max; no history → one-line hint; guests → hidden.
- `?tab=alternatives` or `?replaceIn=…&at=…` scrolls to "Can't use this equipment?"; Replace kept.
- `TargetMuscles` rewritten (2D default); `MuscleMap` gained `framed={false}`.
- Removed tabs, the fixed bottom bar, `ExerciseMovementDiagram` and `movementDiagram.ts`.
- Known difference: dates come from `completedAt`, so the demo shows 20 Sep, not 19 Sep.

### Round 4 — Workouts list, Plans, New workout (A "Picture cards")
- Header (`WorkoutsHeader`, shared by /workouts and /workouts/templates): phone = title + count, Calendar and
  **+** icons, "Your workouts / Plans" switch (`WorkoutsTabs`, two links) below; desktop = title + "7 workouts ·
  4 your own, 3 from plans", then switch, Calendar, **New workout**. Guests on Plans get the title "Plans" only.
- Card (`WorkoutCard`): first 4 exercise pictures on `bg-media` (+N badge), "Your own" / "From <plan>" label,
  name, "N exercises · about M min", "Every Mon · Done today" (repeat days, else day label; last completed
  session), **Start**, Edit, ⋯ (Duplicate, Archive with the history-safe confirm). Grid 1 / 2 / 3 columns.
- Data: `src/lib/workouts/list.ts` (`getWorkoutCards`, `repeatLabel`, `lastDoneLabel`, `workoutMetaLine`, + test).
- Plans (`PlanList`, data `src/lib/workouts/plans.ts` + test): name, "3 days a week · 30–31 min", 6-segment
  `PlanWeekBar` (now also used by the landing page), description, every day with its exercise count,
  "Add these 3 workouts". Phone: one plan open at a time (the first by default), tap a name to open another;
  closed cards use the soft button. Desktop: all open.
- New workout (`NewWorkoutForm`): Name, Repeat on (optional, saved as `scheduledWeekdays`), "Day label and notes"
  folded away, **Create and add exercises** → builder, "Or add a ready-made plan". Phone = vaul sheet,
  desktop = dialog (`NewWorkoutButton`, new `useMediaQuery` hook); `/workouts/new` shows the same form on a page.
- Empty state: "Build a workout" + "Add a ready-made plan".
- Removed `WorkoutListItem.tsx`, `TemplateCard.tsx`. `WorkoutOriginBadge` stays (the builder still uses it).
- Known differences from the mockup: card buttons are 44 px tall (mockup 38) for gym tap targets; last-done
  dates use the server's local day, so Push Day shows 20 Sep (completed 19 Sep 18:50 UTC).
- Tests: e2e form labels are now "Name" / "Create and add exercises"; new `e2e/workouts-list.spec.ts`.
  Signed-in pages never reach `networkidle` (a sync request stays open): retry the first tap with `toPass()`.

### Round 5 — Workout builder (C "Session preview")
- Page `/workouts/[id]` → `src/components/workout/builder/*`; data `getBuilderData` in `src/lib/workouts/builder.ts`
  (pictures, notes, last time, origin), pure labels in `src/lib/workouts/labels.ts` (client-safe).
- Phone: "‹ Workouts" + **Edit**; hero panel (origin · repeat days, Rename, name, "5 exercises · 15 sets · about
  22 min", **Start workout** / "Add exercises" when empty); timeline: number, picture, one dot per set, target, last
  time, "Rest 90 s between sets"; "Add exercise" row. Tap an exercise → sheet (vaul) with the controls.
- Edit mode (phone): "Editing <name>", hint, repeat days, drag handles (keyboard too), red − remove, **Done**.
  The dock hides while editing (`html[data-dock-hidden] [data-dock]`).
- Desktop: three columns — hero + repeat days | timeline (selected card has an accent border) | settings panel.
  "Saved / Saving / Not saved" and **Edit list** at the top right.
- Controls (`ExerciseControls`): Sets, Rest (s), from–to with + and − (`builder/Stepper`, hold to repeat, type
  exact values), **Swap for** (3 suggestions, `GET /api/exercises/alternatives`), Search all (picker in swap mode),
  **Remove from this workout**. Every change autosaves (600 ms debounce, flushed on Start and on leaving).
- Kept features the mockup didn't show, placed after the steppers: **Weight, kg** (optional target) and **Notes**.
  Rename also edits the workout's notes (description).
- Remove: no confirm dialog (mockup: "you can undo"); toast with **Undo** re-adds it at the same position.
- Picker (`ExercisePicker`): search, muscle chips, pictures, stays open ("Done · 2 added").
- New API: `GET /api/workouts/[id]/builder` (owner only). Swap (PATCH exerciseId) now starts from the new
  exercise's defaults when the tracking type changes.
- Fixed: Start bar covering exercises on phone (gone), notes wiped on save, workout name leaking via page title,
  "last time" ignoring skipped exercises (`getPreviousPerformance` now needs ≥1 set — also fixes the exercise page),
  and **`* { border-color }` was unlayered in globals.css, overriding every border-colour utility app-wide**
  (now in `@layer base`).
- Removed: `WorkoutBuilder.tsx` (old), `WorkoutExerciseRow.tsx`, `ExercisePickerDialog.tsx`, `WorkoutOriginBadge.tsx`.
  `EditPrescriptionSheet` stays for the active workout (it still sends `notes: null` — fix in round 6).
- Tests: `tests/integration/workout-builder.test.ts`, `src/lib/workouts/labels.test.ts`, `e2e/workout-builder.spec.ts`;
  e2e picker selectors are now "Add exercise" / "Add exercises" / `/^Add /` / `/^Done/` / "Start workout".
- Known differences: stepper labels read "Rest, sec" (as published); duration last time uses the app's format "30s".

---

## 6. Checks to run every round

1. `npx tsc --noEmit`
2. `npx eslint src e2e tests` — 0 errors. Known warnings (not yet redesigned):
   `CommandPalette.tsx`, `AddToWorkoutDialog.tsx`, `ActiveWorkout.tsx` (setState in effect).
3. `npx vitest run` — currently **161 tests** pass.
4. `npx next build`
5. Browser tests for the page: `npx playwright test e2e/<spec>` (builds and serves on :3100).
   Update specs that relied on removed UI; add one spec for the new behaviour.
6. Screenshots: phone 390 and desktop 1300/1440, light + dark, at least two app colours,
   **next to the mockup in the same state**; no horizontal overflow; no console errors.

### Demo account and data
- `demo@fitnessgymcompanion.dev` / `DemoPass123!` (admin). Postgres in Docker on port 5433
  (container `fgc-postgres`, user `fgc`, db `fitness_gym_companion`; tables are snake_case, e.g.
  `workout_sessions`, columns camelCase in quotes).
- For empty/new-user states, register a temporary account through `/api/auth/register` and delete
  it with `DELETE /api/profile/delete` afterwards.

### Gotchas
- **`next dev` image optimizer can hang** on one exact `/_next/image` URL (request never
  answers; page never finishes loading). Restart the dev server. Meanwhile verify on a production
  build: `NEXTAUTH_URL=http://localhost:3100 npx next build && npx next start -p 3100`.
- Playwright: wait for `networkidle` before tapping client-only controls on a fresh page.
- Screenshots right after toggling `dark` catch colour transitions mid-way; wait ~1 s.
- Local mockup HTML files need `<meta charset="utf-8">` or arrows and quotes render garbled.

---

## 7. Files changed so far (uncommitted)

**New**
- `src/lib/home/dashboard.ts`, `src/lib/home/landing.ts`
- `src/lib/exercises/filterState.ts`, `src/lib/exercises/facets.ts` (+ test)
- `src/lib/progress/exerciseNumbers.ts` (+ test)
- `src/lib/hooks/useStartWorkout.ts`
- `src/app/api/quick-start/route.ts`
- `src/components/ui/drawer.tsx`
- `src/components/layout/QuickStartSheet.tsx`
- `src/components/home/LandingPage.tsx`, `src/components/home/landing/*`, `src/components/home/dashboard/*`
- `src/components/exercise/FacetOptions.tsx`, `src/components/exercise/detail/*`
- Tests: `tests/integration/home-dashboard.test.ts`, `tests/integration/landing-data.test.ts`,
  `e2e/exercise-filters.spec.ts`, `e2e/exercise-detail.spec.ts`, `e2e/workouts-list.spec.ts`
- Round 4: `src/lib/workouts/{list,plans}.ts` (+ tests), `src/lib/hooks/useMediaQuery.ts`,
  `src/components/workout/{WorkoutsHeader,WorkoutsTabs,WorkoutCard,PlanList,PlanWeekBar,NewWorkoutForm,NewWorkoutButton}.tsx`

**Changed**
- `src/app/layout.tsx` (fonts), `src/app/globals.css` (radii, `--media`), `src/app/page.tsx`
- `src/app/exercises/page.tsx`, `loading.tsx`, `src/app/exercises/[slug]/page.tsx`, `loading.tsx`
- `src/components/layout/{AppShell,TopNav,BottomNav,nav-items}.tsx`
- `src/components/exercise/{ExerciseCard,ExerciseCatalogControls,ExerciseHeroImage,SubstitutesList,TargetMuscles,AddToWorkoutDialog}.tsx`
- `src/components/muscle-map/MuscleMap.tsx`, `src/components/command/CommandPalette.tsx`
- `src/components/workout/{WorkoutBuilder,WorkoutListItem}.tsx`
- `src/lib/exercises/queries.ts`, `src/proxy.ts`, `package.json`
- `e2e/guest-browsing.spec.ts`, `e2e/workout-ux-improvements.spec.ts`

**Removed**
- `public/images/home/{hero,lifting}.jpg`
- `src/components/home/{FeatureHighlights,HeroBackground,HeroVisual,HomeSearchBar,HowItWorks,LandingFooter,QuickMuscleCategories,RecentExercisesList,StatsBand}.tsx`
- `src/components/three/{HeroScene3D,HeroSceneLoader}.tsx`
- `src/components/exercise/{FilterFields,ExerciseMovementDiagram}.tsx`, `src/lib/exercises/movementDiagram.ts`
- `src/components/workout/{WorkoutListItem,TemplateCard}.tsx`

---

## 8. Next round: 6 — Active workout and Gym Mode

Page: `/workout/session/[id]` (`ActiveWorkout`, `NumberStepper`, `RestTimer`, `HoldTimer`, `PreviousPerformanceCard`,
`PrCelebration`, `EditPrescriptionSheet`) and Gym Mode (dark, large targets). Must keep offline logging and sync
(`e2e/offline-logging.spec.ts`), PR celebration, hold timer, cardio/distance inputs. Known: `EditPrescriptionSheet`
passes `notes: null`; `ActiveWorkout.tsx` has a set-state-in-effect lint warning.

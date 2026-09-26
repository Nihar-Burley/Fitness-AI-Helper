# 01 — Audit: Fitness Gym Companion

Read-only audit of the current app (branch `feature/exercise-catalog-expansion`, 2026-09-26).
Source: codebase. Screenshots of the current UI were **not** captured — Docker/Postgres was not
running, so authenticated screens could not be rendered. They should be captured before the
before/after routes are built in Phase 3 (`npm run dev` + seeded demo account).

---

## Stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js App Router (Turbopack) | 16.3.5 |
| UI runtime | React | 19.2.8 |
| Language | TypeScript (strict) | 5 |
| Styling | Tailwind CSS v4, `@theme inline` in `src/app/globals.css`, custom `dark` + `gym` variants | 4 |
| Components | shadcn/ui on Radix primitives (`src/components/ui/*`), `cva` + `tailwind-merge` | — |
| Icons | lucide-react (single set) | 1.45 |
| Motion | `motion` 13, `tw-animate-css`, GSAP 3.15 | — |
| 3D | three 0.186, @react-three/fiber 9 + drei 10, Spline runtime 2 | — |
| Charts | Recharts | 3.10 |
| Other UI | cmdk (command palette), sonner (toasts), dnd-kit (reorder) | — |
| Fonts | `next/font/google`: **Archivo** 400–900 (global), **Bricolage Grotesque** 600–800 (exercise card + exercise detail only) | — |
| Data | Prisma 6.19 + PostgreSQL; Auth.js v5; idb offline queue + service worker | — |

Current tokens: "Iron & Chalk" — warm-neutral OKLCH scale (hue 75), oxide-red primary
(hue 42), plate-yellow highlight, chart colours mapped to IWF bumper plates; `.dark` and a
pure-black `.gym` theme with amber primary. Radius 0.5rem.

---

## Routes

| Route | Purpose | Key data |
|---|---|---|
| `/` | Landing page (same page for signed-in users) — photo hero, stat band, quote, template carousel | exercise count, `WORKOUT_TEMPLATES` |
| `/about` | About page | static |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth | `User` |
| `/exercises` | Catalog: search, filter sidebar/sheet, grid/list, pagination (399 exercises) | `Exercise` + first `ExerciseMedia` |
| `/exercises/[slug]` | Detail: hero media, quick cue, tabs Overview / How to / Alternatives, sticky sidebar stats, Add to workout | `Exercise`, media, substitutes, muscle map |
| `/workouts` | My workouts list with Start / Edit / Duplicate / Archive per item | `Workout` + exercise counts, est. minutes |
| `/workouts/new` | Create workout | — |
| `/workouts/[id]` | Builder: inline name/description, reorderable exercise rows, prescription sheet, picker dialog, weekday schedule, sticky Start | `Workout`, `WorkoutExercise` |
| `/workouts/templates` | Preset programs (Beginner Full Body … 6-Day PPL) → apply | `WORKOUT_TEMPLATES` (code) |
| `/workouts/calendar` | Month calendar of scheduled + completed workouts | `scheduledWeekdays`, sessions |
| `/workout/session/[id]` | **Active workout (Gym Mode)** — chrome-less, pure black, log sets, rest timer, PR celebration, offline queue | `WorkoutSession`, `SessionExercise`, `SetLog`, previous performance |
| `/history` | Completed/abandoned sessions grouped This week / Last week / Earlier | `WorkoutSession` + set volume |
| `/history/[id]` | Session detail — per-exercise sets | `SessionExercise`, `SetLog` |
| `/progress` | 3 stats, weekly volume chart, recent PRs | aggregates, `PersonalRecord` |
| `/progress/exercise/[slug]` | Per-exercise strength chart, bests, session list | `SetLog` by exercise |
| `/profile` | About, equipment owned, sync status, preferences (unit, theme, Gym Mode default), danger zone | `User` |
| `/admin`, `/admin/exercises`, `/admin/exercises/new`, `/admin/exercises/[id]/edit` | Content management | `Exercise` |

Data realities the prototype must honour: 6 tracking types (`WEIGHT_REPS`, `BODYWEIGHT_REPS`,
`ASSISTED_BODYWEIGHT`, `DURATION`, `WEIGHT_DISTANCE`, `TIME_DISTANCE`) changing the logging inputs;
15 muscle groups; 13 equipment types; 3 categories (Strength / Mobility / Cardio); ~25% of
exercises have no image; set logs can be `pending` (offline); sessions can be `ABANDONED`;
units KG/LB per user.

---

## Core Flows

### F1 — Start today's workout (returning user)
1. Open app → `/` (marketing landing page, even when signed in)
2. Tap "Continue training" (or bottom nav "Workouts") → `/workouts`
3. Find today's workout in the list (no "today" signal on the list) → tap **Start**
4. Land in `/workout/session/[id]`

**3 taps**, plus scanning a list with no indication of what is scheduled today.

### F2 — Log a set in the gym (the hottest path)
1. In the session, read name, muscle map, quick cue, previous performance
2. Scroll to the set form (on 375px the form starts below the fold)
3. Adjust weight/reps with steppers (defaults pre-filled from last set / last session)
4. Tap **Complete Set** → set appended, rest timer starts **below** the form (scroll to see it)
5. After the last set, tap **Next Exercise**; on the last exercise **Finish Workout**

**1 tap + 1 scroll** per set when defaults are right; timer is out of view.

### F3 — Build or edit a workout
1. `/workouts` → **New** → name → create
2. **Add exercise** → picker dialog → search/filter → select
3. Tap row → prescription sheet (sets, rep range, weight, rest) → save
4. Drag to reorder; delete via confirm dialog
5. **Replace** → navigates away to `/exercises/[slug]?replaceIn=…` → Alternatives tab → Replace → back to builder
6. Changes autosave ("Saved" indicator); sticky **Start workout**

Replace costs **~4 taps and two full page changes**.

### F4 — Discover an exercise and add it to a plan
1. `/exercises` → search or open filters (sheet on mobile) → pick filters → close
2. Tap card → `/exercises/[slug]`
3. Read Overview / How to / Alternatives
4. **Add to workout** → dialog → choose workout → added

**~5 taps** with filters.

### F5 — Review progress after training
1. `/progress` → 3 stats, weekly volume chart, recent PRs
2. Tap a PR → `/progress/exercise/[slug]` → strength chart, bests
3. Separately `/history` → session → set detail (history is not linked from bottom nav)

### F6 — First-run: sign up → first workout
1. `/register` → account created
2. `/workouts` empty state → "Create a workout" (templates are a small outline button)
3. `/workouts/templates` → apply a program → builder → **Start**

**~5 taps**; the fastest path (template) is the least visible.

```mermaid
flowchart LR
  subgraph F1[Start today's workout]
    H[/ Landing/] --> W[/workouts/] --> S[Start] --> AW[[Active workout]]
  end
  subgraph F2[Log a set]
    AW --> SF[Set form\nbelow fold] --> CS[Complete set] --> RT[Rest timer\nbelow form] --> SF
    CS --> NX[Next exercise] --> AW
    NX --> FIN[Finish] --> HD[/history/id/]
  end
  subgraph F3[Build / edit]
    W --> B[/workouts/id builder/] --> PK[Picker dialog] --> B
    B --> PS[Prescription sheet] --> B
    B -- replace --> ED[/exercises/slug?replaceIn/] --> B
    B --> S
  end
  subgraph F4[Discover]
    C[/exercises/] --> FL[Filter sheet] --> C --> D[/exercises/slug/] --> AD[Add-to-workout dialog] --> B
  end
  subgraph F5[Progress]
    HD --> P[/progress/] --> PE[/progress/exercise/slug/]
    P -.not in nav.- HI[/history/]
  end
  subgraph F6[First run]
    R[/register/] --> W0[/workouts empty/] --> T[/workouts/templates/] --> B
  end
```

---

## Component Inventory

| Group | Components | Notes |
|---|---|---|
| Shell | `AppShell`, `TopNav`, `BottomNav`, `PageTransition`, `CommandPalette`, `nav-items` | Top nav morphs into a floating blurred pill on scroll; both navs special-case `/` to force dark |
| Primitives (shadcn) | button, card, badge, input, textarea, select, tabs, dialog, alert-dialog, sheet, dropdown-menu, popover, tooltip, switch, slider, checkbox, progress, skeleton, spinner, separator, scroll-area, accordion, avatar, command, sonner | Restyled via tokens — fine base |
| Custom UI | `empty-state`, `error-state`, `search-bar`, `magnetic`, `tilt-card`, `reveal` | `magnetic`/`tilt-card`/`reveal` are decoration-only |
| Exercise | `ExerciseCard` (grid/list), `ExerciseCatalogControls`, `FilterFields`, `ExerciseHeroImage`, `ExerciseMovementDiagram`, `TargetMuscles`, `MuscleIllustration`, `SubstitutesList`, `AddToWorkoutDialog`, `MuscleViewer3D(+Loader)`, `SplineScene` | Card uses its own font (Bricolage) |
| Workout | `WorkoutListItem`, `WorkoutBuilder`, `WorkoutExerciseRow`, `ExercisePickerDialog`, `EditPrescriptionSheet`, `ScheduleWeekdaysPicker`, `TemplateCard`, `WorkoutCalendar`, `WorkoutOriginBadge`, `UnfinishedWorkoutCard` | |
| Active workout | `ActiveWorkout`, `NumberStepper`, `HoldTimer`, `RestTimer`, `PreviousPerformanceCard`, `PrCelebration`, `SyncStatusBadge` | |
| Progress | `VolumeChart`, `StrengthChart` | Recharts |
| Body | `MuscleMap`, `BodyDiagram`, anatome data | |
| Home (landing) | inline in `page.tsx`; `FeatureHighlights`, `HowItWorks`, `StatsBand`, `HeroVisual`, `HeroBackground`, `QuickMuscleCategories` etc. | Several home components are no longer referenced |

**Styling duplication / inconsistency**
- Landing page uses hard-coded hex (`INK #121110`, `IRON #C1481D`, `PAPER #EDE7DC`, `STEEL #9C968E`)
  instead of tokens; nav components hard-code `#121110` to match it.
- Page headings are repeated literal classes (`text-2xl font-bold tracking-tight … sm:text-3xl`)
  in ~12 pages rather than one component.
- Two display treatments: Archivo black/bold in most pages, Bricolage Grotesque only on
  exercise surfaces.
- `viewport.themeColor` is `#fdfdff` / `#0b0c16` (cool blue-ish, left over from an earlier indigo
  theme) — clashes with the warm palette in the browser/PWA chrome.
- Weight units are hard-coded `kg` in history and progress, ignoring `User.unitPreference`.

---

## Problems

| # | Flow | Problem | Severity |
|---|---|---|---|
| P1 | F1 | Signed-in users land on a marketing page; no "Today" surface with the scheduled workout, an in-progress session, or last session. Starting a workout takes 3 taps and a list scan. | High |
| P2 | F2 | On a 375px phone the set form (and **Complete Set**) sits below the muscle map, cue, and previous-performance card — the most frequent action needs a scroll. | High |
| P3 | F2 | Rest timer renders after the set form and set list; after tapping Complete Set the countdown is off-screen. | High |
| P4 | F2 | Edit-targets button is `icon-sm` (~32px) in the top corner — below 44px and out of thumb reach. Previous/Next nav is text-weight ghost vs secondary with no visual progress per set. | Med |
| P5 | F1/F3 | Each workout list card shows four equal-weight buttons (Start, Edit, Duplicate, Archive) — the primary action doesn't stand out, and the list is visually noisy. | Med |
| P6 | F3 | Replacing an exercise leaves the builder for the exercise detail page and comes back (2 page changes). | Med |
| P7 | F6 | New users see "Create a workout" first; templates (the fastest way to a first session) are a small outline button in the header. | Med |
| P8 | F5 | History isn't in the bottom nav; progress stats are three centred icon+number tiles with no trend or comparison, so the page doesn't answer "am I getting stronger?" at a glance. | Med |
| P9 | all | Two visual systems: landing page is its own hard-coded dark palette; rest of the app is token-driven; nav special-cases the home route. | Med |
| P10 | all | Header rows cram 3 buttons + title on 375px (`/workouts`: Calendar, Templates, New). | Low |
| P11 | all | Empty states are identical centred dashed boxes with an icon-in-a-circle — no guidance tailored to the screen. | Low |
| P12 | all | Decorative hover/entrance motion on touch-first screens (tilt, magnetic, light-sweep, staggered fade-ins on every list) costs frames and conveys no state. | Low |
| P13 | F4 | Catalog card thumbnails layer a radial accent gradient + black bottom gradient + contained square image; 2-column cards at 375px also show a 2-line cue, making the grid dense and hard to scan. | Low |
| P14 | all | Units hard-coded to kg on history/progress; PWA theme colour is off-palette. | Low |

---

## AI-Default Patterns Found

| Pattern | Where | Count |
|---|---|---|
| Nav morphs into floating `rounded-full` pill with `backdrop-blur-lg` + `shadow-xl` | `TopNav` | 1 |
| `backdrop-blur` as general chrome | TopNav, BottomNav, builder sticky bar, others | 6 files |
| "Signature" hover: lift + two-tone glow + diagonal light sweep | `.card-interactive` on nearly every card | global |
| 3D tilt on list rows | `TiltCard` — history, PR list | 3 files |
| Magnetic buttons | `Magnetic` — landing, workouts, builder, auth forms | 6 files |
| Staggered fade/zoom-in on every list | catalog, workouts, history | 3+ |
| Centred icon-over-number stat tiles | `/progress` | 1 |
| Big-number stat band ("399 exercises / 6 programs / Every PR…") | landing | 1 |
| Radial accent-gradient behind thumbnails | `ExerciseCard` | 1 |
| Floating-keyframe / grid-pattern background utilities | `globals.css` (`float`, `bg-grid-pattern`) | 1 use |
| Sparkle icons | 2 files | 2 |
| Icon-in-circle centred empty state | `EmptyState` (all screens) | global |
| Unused leftovers from earlier template-style landing (`FeatureHighlights`, `HowItWorks`, `StatsBand`, `HeroVisual`) | `components/home` | 4 files |

What's already good and should be kept: the warm-neutral palette logic, IWF plate colours for
data, the dedicated high-contrast Gym Mode, one icon set, token-driven shadcn primitives, real
loading/offline states, and the strict template-vs-history data split.

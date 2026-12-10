# Project Analysis — Fitness Gym Companion

> **Purpose of this file:** one read gives full working knowledge of the codebase, so a new
> session (human or AI) can add features without re-reading every file.
> **Snapshot:** 2026-12-10, branch `feature/exercise-catalog-expansion` (commit `9bb7f8c`).
> **Keep it current:** when you add a route, model, lib module, or delete dead code, update the
> matching section here.

Related docs (read only when needed):
`PRD.md` (product requirements, P0/P1/P2) · `.claude/AGENT.md` (build rules) ·
`.claude/CLAUDE.md` (dev rules: real data, ownership, never delete history) ·
`redesign/04-page-by-page.md` (current UI redesign process and status) · `docs/PAGES.md` (route list) ·
`RUN.md` (local setup).

---

## 1. What the product is

A **mobile-first gym companion web app (PWA)**: "See it. Learn it. Lift it. Track it."

| Area | What users do |
|---|---|
| Exercise encyclopedia | Browse/search/filter **435 exercises** (398 Strength, 23 Mobility, 14 Cardio) with images, step guides, muscles (2D SVG + 3D GLB viewer), mistakes, safety, substitutes. Public, no login. |
| Workout builder | Create workouts (templates), add / remove / re-add / replace / reorder exercises, edit sets/reps/weight/rest, weekly schedule, duplicate, archive. Apply preset plans. |
| Active workout | Log sets (per tracking type), rest timer, hold timer, previous performance, PR celebration, **Gym Mode** (extra dark, big targets). Works **offline** with background sync. |
| History & progress | Completed sessions (immutable), volume chart, per-exercise strength chart, PRs, progression suggestions, calendar. |
| Account | Credentials + optional Google login, password reset by email, equipment profile, unit preference, data export (JSON), account deletion. |
| Admin | Exercise CRUD, media URLs, "needs review" queue for AI-drafted coaching text, content-health stats. |

Demo account (seeded in non-production): `demo@fitnessgymcompanion.dev` / `DemoPass123!` (admin).

---

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16.3** App Router, Turbopack, **React 19.2** | `middleware.ts` is renamed **`src/proxy.ts`** in Next 16. Read `node_modules/next/dist/docs/` before using unfamiliar APIs. `params` are **Promises** (`await params`). |
| Language | TypeScript strict | Path alias `@/* → src/*` |
| DB | PostgreSQL 16 + **Prisma 6.19** (pinned; 7+ needs driver adapters) | Docker on **localhost:5433** |
| Auth | Auth.js / next-auth **v5 beta**, JWT sessions, `@auth/prisma-adapter` | `trustHost: true` |
| Styling | Tailwind CSS v4 (`@theme inline`), OKLCH semantic tokens in `src/app/globals.css`, `tw-animate-css` | shadcn-style primitives in `src/components/ui/` |
| UI libs | Radix UI, cmdk (command palette), sonner (toasts), vaul (drawers), embla-carousel, @number-flow/react, lucide-react (only icon set), motion (`motion/react`), gsap (PR celebration) | |
| Data viz | recharts | |
| DnD | @dnd-kit (core/sortable/utilities) | builder timeline reorder |
| 3D | three + @react-three/fiber + @react-three/drei, Draco decoder in `public/draco/` | anatomy model `public/models/anatomy-transformed.glb` |
| Offline | `idb` (IndexedDB) + custom `SyncManager` + `public/sw.js` | |
| Validation | zod v4 | every mutation |
| Email | nodemailer v10 (console fallback when `SMTP_HOST` unset) | |
| Tests | Vitest 5 (jsdom) + Playwright | Vitest uses the shared dev DB; an integration test can fail now and then when test files collide — rerun before you debug |

**Install quirk:** `npm install --legacy-peer-deps` is required (next-auth beta peer range vs Next 16 / nodemailer 10).

---

## 3. Running it

```bash
docker compose up -d postgres         # or `docker compose up` for DB + app in containers
npm run db:migrate && npm run db:seed # 153 hand-authored exercises + demo user
npm run db:import-repdb-exercises     # +282 RepDB exercises (downloads to .cache/repdb)
npm run db:seed-repdb                 # attach RepDB images to hand-authored exercises
npm run dev                           # http://localhost:4200  (package.json uses -p 4200)
```

| Command | Purpose |
|---|---|
| `npm run typecheck` / `lint` / `test` / `build` | Required checks after major changes (CLAUDE.md) |
| `npm run test` | Vitest: unit (`src/**/*.test.ts`) + integration (`tests/**`, **needs the DB running**) |
| `npm run test:e2e` | Playwright: builds and serves on **:3100** with `NEXTAUTH_URL=http://localhost:3100` |

Ports: dev/start **4200**, e2e **3100**, Postgres **5433**. `NEXTAUTH_URL` must match the served port
(next-auth/react bakes it into the client bundle; CSP `connect-src 'self'` blocks mismatches).

---

## 4. Directory map

```
src/
  proxy.ts                 # Next 16 "middleware": auth gating, admin gate, per-request CSP nonce
  app/                     # routes: pages + api/ route handlers (see §7, §8)
    globals.css            # ALL design tokens (light / dark / gym, accents teal|blue|orange)
    layout.tsx             # fonts (Sora + Figtree), providers, AppShell, CommandPalette, Toaster, SW
  components/
    ui/                    # shadcn-style primitives (button, card, dialog, sheet, drawer, ...)
    layout/                # AppShell, TopNav (desktop pill nav), BottomNav (phone dock), QuickStartSheet
    home/                  # LandingPage + landing/* (guest), dashboard/* (signed in)
    exercise/              # catalog controls, cards, detail page pieces, 3D viewer, add-to-workout
    workout/               # ActiveWorkout + timers, list cards, plans, calendar; builder/* = workout editor
    muscle-map/            # 2D SVG body diagram (anatome data)
    progress/ profile/ auth/ admin/ offline/ command/ providers/
  lib/                     # all business logic, server queries, validation (see §9)
  types/next-auth.d.ts     # adds user.id + user.isAdmin to Session/JWT
prisma/
  schema.prisma            # data model (see §5)
  migrations/              # 12 migrations, 2026-09-13 → 2026-09-26
  seed.ts, seed-data/*.ts  # hand-authored catalog by muscle area (+ cardio.ts machine cardio)
scripts/                   # RepDB dataset pipeline (see §12)
data/                      # RepDB mapping, import manifest (read by /about), AI-drafted coaching JSON
public/                    # sw.js, manifest, icons, draco/, models/ (GLB), exercise-media/repdb/*.webp (14 MB)
tests/integration/         # Vitest against real Postgres
e2e/                       # 12 Playwright specs
redesign/                  # design process docs, mockups, screenshot checks (16 MB, not app code)
tools/blender/             # Python script that produced the anatomy GLB
docker/entrypoint.sh       # migrate + seed + start inside the container
```

---

## 5. Data model (`prisma/schema.prisma`)

```
User ─┬─ Account / Session (Auth.js)          VerificationToken (password reset; token @unique)
      ├─ Workout ── WorkoutExercise ──► Exercise          (TEMPLATE: editable plan)
      ├─ WorkoutSession ── SessionExercise ── SetLog      (HISTORY: immutable snapshot)
      └─ PersonalRecord ──► Exercise, SetLog?
Exercise ─┬─ ExerciseMedia (IMAGE/LOOP_VIDEO/GIF/MUSCLE_ILLUSTRATION; url = peak, secondaryUrl = start)
          └─ ExerciseSubstitute (curated from→to graph)
```

**The core rule (CLAUDE.md "Critical Workout Rule"):** templates and history are separate.

- Starting a workout (`POST /api/workouts/[id]/start`) **copies** each `WorkoutExercise` into a
  `SessionExercise` (with its own `exerciseName` + prescription snapshot).
- Deleting a `WorkoutExercise` or `Workout` never touches sessions: `WorkoutSession.workoutId` is
  `onDelete: SetNull`; `WorkoutExercise.exercise` and `SessionExercise.exercise` are
  `onDelete: Restrict` (global exercises can't be deleted while referenced).
- `User` delete cascades to everything the user owns.

Key fields / enums to know:

| Field | Meaning |
|---|---|
| `Exercise.category` | STRENGTH / MOBILITY / CARDIO (top-level browse tabs) |
| `Exercise.splitCategory` | PUSH / PULL / LEGS / OTHER (strength split; mobility & cardio = OTHER) |
| `Exercise.trackingType` | WEIGHT_REPS, BODYWEIGHT_REPS, ASSISTED_BODYWEIGHT, DURATION, WEIGHT_DISTANCE, TIME_DISTANCE — drives inputs, PR rule, volume. **All rules in `src/lib/exercises/trackingType.ts`.** |
| `Exercise.contentOrigin` | CURATED / AI_DRAFTED (RepDB imports; admin save flips to CURATED; imports never overwrite CURATED) |
| `Exercise.source/sourceId` | import idempotency key (`@@unique`) |
| `Exercise.status` | DRAFT / PUBLISHED / ARCHIVED — public queries show PUBLISHED only |
| `WorkoutExercise.targetRepMin/Max` | read in the tracking type's unit (reps, seconds, meters, minutes) |
| `Workout.scheduledWeekdays` | `Int[]`, 0=Sun..6=Sat |
| `Workout.sourceTemplateId` | preset plan id from `lib/workouts/templates.ts` |
| `Workout.archivedAt` | soft archive |
| `WorkoutSession.clientId`, `SetLog.clientId` | `@unique` idempotency keys for offline replay |
| `SetLog.weight` | added load (bodyweight/duration) or assistance (assisted); `reps = 0` for duration/distance |
| `PersonalRecord.seenAt` | PR celebration shown once (`PATCH /api/personal-records/[id]/seen`) |

Taxonomy gaps (by design): no adductor or lower-back muscle group (adductors → QUADS, erectors dropped).
**Postgres gotcha:** a new enum value can't be used in the same migration that adds it — split into two migrations.

---

## 6. Request flow, auth, security

1. **`src/proxy.ts`** runs on every non-API, non-static request:
   - Protected prefixes: `/workouts`, `/workout/`, `/history`, `/progress`, `/profile`, `/admin` →
     redirect to `/login?callbackUrl=…`. Exception: `/workouts/templates` is public.
   - `/login`, `/register` redirect signed-in users to `DEFAULT_POST_LOGIN_PATH`.
   - `/admin*` requires `session.user.isAdmin`.
   - Generates a CSP nonce, sets `Content-Security-Policy`, forwards `x-nonce` to the root layout
     (used by the inline `ThemeScript`). `style-src 'unsafe-inline'` is deliberate (Motion inline styles).
   - API routes are **excluded** from the matcher → each API route guards itself.
2. **API guard pattern** (`src/lib/api/guard.ts`) — copy this in every new route:
   ```ts
   try {
     const userId = await requireUserId();            // or requireAdmin()
     const { id } = await params;                     // params is a Promise in Next 16
     await getOwnedWorkoutOrThrow(userId, id);        // ownership → 404 if not yours
     const parsed = schema.safeParse(await request.json().catch(() => null));
     if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
     ...
   } catch (e) { return handleApiError(e); }          // ApiError(status,msg) → JSON
   ```
   Ownership helpers: `lib/workouts/ownership.ts` (workout, workout-exercise) and
   `lib/workouts/sessionOwnership.ts` (session, session-exercise).
3. **Server pages** call `auth()` from `@/lib/auth` and query Prisma directly (no internal API hop).
4. **Rate limiting** (`lib/security/rateLimit.ts`): in-memory sliding window — on login, register,
   forgot/reset password. Per-process only (resets on restart, not shared across instances).
5. Static security headers (HSTS, X-Frame-Options DENY, etc.) in `next.config.ts`.

---

## 7. Pages (23 `page.tsx`, most with `loading.tsx`)

| Route | Auth | Main pieces / data |
|---|---|---|
| `/` | public | guest → `home/LandingPage` (`lib/home/landing.ts`); signed in → `home/dashboard/HomeDashboard` (`lib/home/dashboard.ts`) |
| `/about` | public | reads `data/repdb-import-manifest.json` for RepDB attribution |
| `/login` `/register` `/forgot-password` `/reset-password` | guest | `components/auth/*` |
| `/exercises` | public | `ExerciseCatalogControls`, `ExerciseCard`, `FacetOptions`; `lib/exercises/{search,queries,facets,filterState}`; URL params = filter state; "Load more" via `throughPage` |
| `/exercises/[slug]` | public | `exercise/detail/StepGuide`, `ExerciseNumbersStrip` (signed-in "your numbers"), `TargetMuscles` (2D + dynamic 3D), `SubstitutesList`, `AddToWorkoutDialog`, `MuscleIllustration`, `RecentlyViewedTracker` |
| `/workouts` | user | `WorkoutsHeader`, `WorkoutsTabs`, `WorkoutCard`; `lib/workouts/list.ts` |
| `/workouts/templates` | **public** | `PlanList`, `PlanWeekBar`; `lib/workouts/plans.ts` + `templates.ts` |
| `/workouts/new` | user | `NewWorkoutForm` |
| `/workouts/[id]` | user | `workout/builder/*` (timeline view + edit mode); data from `lib/workouts/builder.ts` |
| `/workouts/calendar` | user | `WorkoutCalendar`, `lib/workouts/estimate.ts` |
| `/workout/session/[id]` | user | `ActiveWorkout` (chrome-less: no nav); `previousPerformance`, `unseenPersonalRecords` |
| `/history`, `/history/[id]` | user | Prisma direct; `UnfinishedWorkoutCard` |
| `/progress`, `/progress/exercise/[slug]` | user | `VolumeChart`, `StrengthChart`; `lib/progress/{overview,exerciseProgress,progressionSuggestion}` |
| `/profile` | user | equipment, units, theme/accent, sync status, export, delete |
| `/admin`, `/admin/exercises`, `/new`, `/[id]/edit` | admin | `admin/ExerciseForm`; `?review=1` lists AI_DRAFTED |
| also | | `not-found.tsx`, `error.tsx`, `robots.ts`, `sitemap.ts` (published exercise slugs) |

---

## 8. API routes (`src/app/api/**/route.ts`)

| Route | Methods | Guard | Notes |
|---|---|---|---|
| `auth/[...nextauth]` | GET POST | — | Auth.js handlers |
| `auth/register` | POST | rate limit | bcrypt hash |
| `auth/forgot-password`, `auth/reset-password` | POST | rate limit | VerificationToken; email via `lib/email` |
| `exercises` | GET | public | catalog search (SW caches stale-while-revalidate) |
| `exercises/alternatives` | GET | public | replace-exercise suggestions |
| `workouts` | GET POST | user | list / create |
| `workouts/[id]` | GET PATCH DELETE | user+owner | rename, schedule, archive, delete |
| `workouts/[id]/builder` | GET | user+owner | builder payload |
| `workouts/[id]/exercises` | POST | user+owner | add exercise (type-appropriate defaults) |
| `workouts/[id]/exercises/[weId]` | PATCH DELETE | user+owner | edit prescription / replace / remove (never touches history) |
| `workouts/[id]/exercises/reorder` | POST | user+owner | full ordered id list |
| `workouts/[id]/duplicate` | POST | user+owner | |
| `workouts/[id]/start` | POST | user+owner | snapshot → session; dedupes on `clientId`; finalizes stale sessions |
| `workouts/templates/[templateId]/apply` | POST | user | creates workouts from a preset plan |
| `sessions/[id]` | GET | user+owner | *(not called by UI)* |
| `sessions/[id]/sets` | POST | user+owner | log set; validates per tracking type; PR detection; dedupes `clientId` |
| `sessions/[id]/sets/[setId]` | PATCH DELETE | user+owner | *(not called by UI — no edit/delete-set UI yet)* |
| `sessions/[id]/exercises/[seId]` | PATCH | user+owner | edit in-session prescription |
| `sessions/[id]/complete` | POST | user+owner | |
| `sessions/[id]/abandon` | POST | user+owner | *(not called by UI)* |
| `personal-records/[id]/seen` | PATCH | user | |
| `quick-start` | GET | user | phone dock "Start" sheet |
| `profile` | GET PATCH | user | equipment, unit, gymModeDefault |
| `profile/export`, `profile/delete` | GET / DELETE | user | JSON export, cascade delete |
| `admin/exercises`, `admin/exercises/[id]` | GET POST / GET PATCH DELETE | admin | |
| `analytics/events` | POST | — | logs JSON to server console only |

---

## 9. `src/lib` module guide (where logic lives)

| Module | Key exports | Use it for |
|---|---|---|
| `auth.ts` | `auth, signIn, signOut, handlers` | session in server code |
| `prisma.ts` | `prisma` | singleton client |
| `api/guard.ts` | `requireUserId, requireAdmin, handleApiError, ApiError` | every API route |
| `auth/postLoginRedirect.ts` | `DEFAULT_POST_LOGIN_PATH, postLoginRedirect` | safe callbackUrl handling |
| `auth/passwordStrength.ts` | `getPasswordStrength` | register / reset forms |
| `email/*` | `sendEmail, sendPasswordResetEmail` | SMTP or console |
| `security/rateLimit.ts` | `rateLimit, getClientIp` | |
| `validation/*.ts` | zod schemas: auth, workouts, sessions, profile, adminExercise | **add new schemas here** |
| `exercises/trackingType.ts` | `TRACKING_FIELDS, defaultPrescription, validateSetForType, formatSet/Target, compareSets, bestSetOf, setVolume, estimateOneRepMax, progressMetric, measurementFromInputs/inputsFromMeasurement` | **anything that depends on how a set is measured** |
| `exercises/taxonomy.ts` | labels for every enum, `ALL_*` arrays | display text for enums |
| `exercises/search.ts` | `parseExerciseFilters, buildExerciseWhere, rankByRelevance, SORT_OPTIONS` | catalog filtering |
| `exercises/filterState.ts`, `facets.ts` | URL ⇄ filter state; live facet counts | catalog UI |
| `exercises/queries.ts` | `getExercises, getExerciseBySlug, getAlgorithmicSubstitutes` | exercise reads |
| `exercises/instructionTemplates.ts` | `generateInstructions` | used by `prisma/seed.ts` |
| `exercises/muscleColors.ts`, `muscleViews.ts` | shared colours/views for 2D and 3D muscle maps | |
| `workouts/builder.ts` | `getBuilderData, getAlternatives` | builder page + API |
| `workouts/list.ts`, `plans.ts`, `templates.ts` | workout cards; preset plans (`WORKOUT_TEMPLATES` is **code data**, not DB) | |
| `workouts/labels.ts`, `estimate.ts` | display strings; minutes estimate | |
| `workouts/unfinishedSessions.ts` | `getActiveSession, finalizeStaleSessions, STALE_SESSION_MS` | resume / auto-close old sessions |
| `workouts/ownership.ts`, `sessionOwnership.ts` | `getOwned…OrThrow` | |
| `progress/calculations.ts` | `checkPersonalRecord, calculateVolume, bestSet` | |
| `progress/bestPerformance.ts`, `previousPerformance.ts`, `exerciseNumbers.ts`, `exerciseProgress.ts`, `overview.ts`, `progressionSuggestion.ts`, `unseenPersonalRecords.ts` | progress queries / maths | |
| `home/dashboard.ts`, `home/landing.ts` | signed-in home data; guest landing data | |
| `offline/db.ts, queue.ts, syncManager.ts, useSyncStatus.ts` | IndexedDB queue + replay | §10 |
| `hooks/useMediaQuery.ts`, `useStartWorkout.ts` | client hooks | |
| `analytics/events.ts, track.ts` | event name enum; fire-and-forget POST | |
| `utils.ts` (`cn`), `utils/slug.ts` | | |

---

## 10. Offline logging & sync

- `ActiveWorkout` updates the UI optimistically, tries the request, and on failure calls
  `enqueueOp(type, payload, clientId)` (`lib/offline/queue.ts`) into IndexedDB `fgc-offline/pendingOps`.
- Op types: `start-session`, `log-set`, `complete-session` (only these three are offline-capable).
- `syncManager` (singleton, browser only) replays in order on `online`, on tab visible, and every 10 s;
  409 is treated as success for log-set/complete. Emits `onOpSynced(opId)` so the UI clears "Pending sync".
- Server dedupes via `clientId` unique columns → replays are idempotent.
- `SyncStatusBadge` shows online / offline / syncing / synced / sync-failed (+ retry).
- `public/sw.js` (cache `fgc-v1`): network-first navigations with cache fallback, SWR for
  `/api/exercises`, cache-first for `/_next/static` and icons. **Bump `CACHE_VERSION` when changing it.**
- **Testing rule (learned):** verify any optimistic-UI change with a real offline/online Playwright run
  (`context.setOffline`) — see `e2e/offline-logging.spec.ts`.

---

## 11. UI system & theming

- Tokens: `src/app/globals.css` — semantic OKLCH vars (`--background`, `--primary`, `--primary-soft`,
  `--highlight`, `--media` (#d6f1fc picture frames), `--warning-soft`, `--destructive-soft`…) mapped via
  Tailwind `@theme inline`. **Never hand-code `dark:` colour variants; use tokens.**
- Modes: light / dark (class `dark` on `<html>`, `ThemeScript` prevents flash) and **Gym Mode**, which is a
  **locally scoped** `.gym` class on the active-workout root (not global — global leaked on hard navigation).
  Accent colour: `data-accent="teal|blue|orange"` (teal default). Preferences live in **localStorage**
  (`fgc-theme`, `fgc-accent`, `fgc-gym-mode`) via `ThemeProvider`.
- Design language "Design B · Coach" (redesign round 1): Sora headings + Figtree body; radii 14/22/26 px;
  sentence case, no all-caps, no monospace, Lucide icons only, one primary action per screen.
  Full rules: `redesign/04-page-by-page.md` §2–3.
- Shell: `AppShell` → `TopNav` (desktop) + `BottomNav` phone dock with raised Start → `QuickStartSheet`.
  `/workout/session/*` is chrome-less. Phone content uses `pb-32` to clear the dock.
- Radix portals render to `body`; pass a `container` to keep a scoped theme (Gym Mode sheets).
- Redesign progress: rounds 1–5 done (shell+home, landing, exercises list, exercise detail,
  workouts list/plans/new, builder). **Next: round 6 — Active workout + Gym Mode**, then History,
  Progress, Calendar, Profile, Auth, About, Admin.

---

## 12. Exercise data pipeline

| Step | File | Result |
|---|---|---|
| Hand-authored catalog | `prisma/seed-data/*.ts` → `prisma/seed.ts` | 153 exercises (incl. 9 machine cardio), substitutes, demo user |
| Download RepDB release (pinned + checksum) | `scripts/repdb-shared.ts`, `scripts/import-repdb.ts` | `.cache/repdb/`, images → `public/exercise-media/repdb/` |
| Match RepDB ↔ our slugs | `scripts/map-repdb-exercises.ts` → `data/repdb-mapping.json` (`{ourSlug: repdbId}`) + `data/repdb-mapping-review.md` | |
| Attach images | `scripts/seed-repdb-media.ts` (`db:seed-repdb`) | `ExerciseMedia` upsert on `(exerciseId, source)` |
| Import new exercises | `scripts/import-repdb-exercises.ts` + `scripts/repdb-exercise-mapping.ts` (skip lists, overrides, `trimSecondaries`) + `data/repdb-exercise-coaching/*.json` | 282 exercises, `contentOrigin = AI_DRAFTED`. Run with `-- --check` first. |

Media: 392/435 have images. No video (no CDN). 3D anatomy GLB produced by `tools/blender/prepare_anatomy_model.py`.

---

## 13. Tests

- **153 Vitest tests** (21 files) + **20 Playwright tests** (12 specs), all green on 2026-12-10. Unit tests sit next to code (`src/lib/**.test.ts`, `src/components/muscle-map/anatomeMapping.test.ts`).
- Integration (`tests/integration/`): workout CRUD, builder, session logging, home dashboard, landing data — run against the dev DB; they call route handlers / lib functions directly.
- `tests/repdb-exercise-mapping.test.ts` guards the import rules.
- E2E (`e2e/`, 12 specs): core journey, guest browsing, offline logging, duration logging, PR celebration persistence, sections & cardio, exercise filters/detail, workouts list, builder, UX improvements, mobile smoke.
- E2E gotchas: scope selectors to a role/landmark before `getByText` (page-transition duplicate copies);
  signed-in pages never reach `networkidle` — use `toPass()` retries; `core-journey` has a known ~flaky
  strict-mode failure linked to streaming `loading.tsx` on `/history` and `/progress`.

---

## 14. Recipes for adding features

**New field on an exercise**
1. `prisma/schema.prisma` → `npm run db:migrate -- --name <name>` (new enum value? separate migration before using it).
2. `lib/validation/adminExercise.ts` + `components/admin/ExerciseForm.tsx` + admin API routes.
3. Seed type `prisma/seed-data/types.ts` / import script if it should be populated.
4. Read in `lib/exercises/queries.ts` (select) → render in `app/exercises/[slug]`.

**New private API endpoint** — copy the guard pattern in §6; put the zod schema in `lib/validation/`;
put reusable queries in `lib/<domain>/`; add an integration test in `tests/integration/`.

**New page** — `src/app/<route>/page.tsx` (+ `loading.tsx`, `metadata` with `robots: { index: false }` if private);
add the prefix to `PROTECTED_PREFIXES` in `src/proxy.ts` if private; add nav entry in
`components/layout/nav-items.ts`; update `docs/PAGES.md` and §7 here. Follow the redesign process if it's UI work.

**New tracking-type behaviour** — only in `lib/exercises/trackingType.ts` (+ its test); UI reads `TRACKING_FIELDS`.

**New offline-capable action** — add a `PendingOpType` in `offline/db.ts`, a case in `syncManager.applyOp`,
a `clientId` unique column + dedupe in the API route, and an offline E2E test.

**Anything touching workouts** — never delete/modify `WorkoutSession`, `SessionExercise`, `SetLog`,
`PersonalRecord`, or global `Exercise` rows from template operations.

---

## 15. Known gaps / feature opportunities (found during analysis)

| Gap | Evidence | Effort hint |
|---|---|---|
| **Unit preference (kg/lb) is stored but never applied** | `User.unitPreference` saved by `PreferencesForm`; all formatting in `trackingType.ts` is kg | add a conversion layer in `formatSet`/inputs |
| `User.theme` and `User.gymModeDefault` DB columns unused by UI | theme/gym mode live in localStorage only; `gymModeDefault` accepted by `/api/profile` but no UI sends it | sync prefs to DB or drop columns |
| No edit/delete of a logged set, no "abandon workout" button | API exists (`sessions/[id]/sets/[setId]`, `sessions/[id]/abandon`) but no UI caller | UI work only |
| `EditPrescriptionSheet` sends `notes: null` (wipes notes) | noted in redesign doc §8 | round 6 |
| Recently-viewed exercises are recorded but never shown | `recordRecentlyViewed` writes localStorage; `readRecentlyViewed` has no caller | add to dashboard or delete |
| No warm-up / cool-down blocks | README | schema + builder |
| No exercise video | no CDN; `MEDIA_BASE_URL` documented but unread | |
| Apple sign-in not wired | env vars only | |
| Analytics only console-logged | `api/analytics/events` | wire provider |
| Rate limiter is per-process memory | `lib/security/rateLimit.ts` | Redis/Upstash for multi-instance |
| Skip-to-content link missing; Sonner toaster ignores in-app theme | earlier UX audit | |

---

## 16. Dead code & unused items

Method: a script built the full import graph from every entry point (App Router special files,
`proxy.ts`, tests, e2e, scripts, seed, configs), including `next/dynamic` imports; results were
cross-checked with grep. Re-run the same check before any future clean-up.

### 16.1 Already removed (clean-up on 2026-12-10)

- **Files:** `exercise/SplineScene.tsx`, `exercise/MuscleViewer3DLoader.tsx`, `ui/magnetic.tsx`,
  `ui/tilt-card.tsx`, `ui/accordion.tsx`, `ui/checkbox.tsx`, `ui/scroll-area.tsx`, `ui/slider.tsx`,
  `ui/tabs.tsx`, `ui/error-state.tsx`, `lib/three/resolveCssColor.ts`, `lib/hooks/useCountUp.ts`,
  `lib/utils/pagination.ts` (+test), `lib/workouts/schedule.ts` (+test), root `ex3.html`, `export-output.txt`.
- **Packages:** `@splinetool/react-spline`, `@splinetool/runtime`, `@radix-ui/react-{accordion,checkbox,scroll-area,slider,tabs,visually-hidden}`,
  `@testing-library/react`, `@testing-library/user-event`, `prettier`.
- **Added:** `three-stdlib` (it was imported by `MuscleViewer3D.tsx` without being declared).
- **Config:** `NEXT_PUBLIC_SPLINE_EXERCISE_SCENE_URL` removed from `.env.example`, README, `Dockerfile`, `docker-compose.yml`.
- **Docs:** README port (4200), hand-authored count (153), sync interval (10 s), 3D viewer description;
  stale `substitutes.ts` comment in `schema.prisma`.
- **Keep:** `@testing-library/dom` — it looks unused, but it is a required peer of
  `@testing-library/jest-dom` (loaded by `vitest.setup.ts`). Removing it breaks every test file.
  `gsap` is still used by `workout/PrCelebration.tsx`.

### 16.2 Still present on purpose / left for a decision

| Item | Why it's left |
|---|---|
| `lib/exercises/recentlyViewed.ts` `readRecentlyViewed` (write-only feature) | feature gap (§15): show it or remove the tracker |
| IndexedDB store `cachedExercises` in `lib/offline/db.ts` | never used; removing needs an IDB version bump |
| DB columns `User.theme`, `User.gymModeDefault` | needs a product decision + migration (§15) |
| Env vars `MEDIA_BASE_URL`, `ANALYTICS_WRITE_KEY`, `AUTH_APPLE_*` | documented integration points, not read by code yet |
| `taxonomy.ts` `DIFFICULTY_BADGE_VARIANT`, `MUSCLE_GROUPS_BY_SPLIT`; `ThemeProvider` `ACCENT_COLORS` export | tiny unused exports |
| Unused shadcn sub-components (`DialogClose`, `SheetTrigger`, `Tooltip*`, `CardFooter`, …) | normal for shadcn files |
| API routes with no UI caller: `GET sessions/[id]`, `sessions/[id]/sets/[setId]`, `sessions/[id]/abandon` | backend ready for future UI (§15) |
| `redesign/` (16 MB incl. screenshots), `.claude/DESIGN_PROTOTYPE.md` | design history; consider moving screenshots out of git |
| `dry-run-output.txt` (git-ignored, local only) | delete locally whenever |
| `redesign/04-page-by-page.md` §7 says "uncommitted" | historical note; now committed |

---

## 17. Gotchas cheat-sheet

- `npm install --legacy-peer-deps`.
- Windows is case-insensitive: rename files with `git mv Old.tsx old.tsx` first.
- `NEXTAUTH_URL` must match the served port (dev 4200, e2e 3100).
- Route 404s after heavy edits → stale `next dev`; compare with a fresh `next start` on another port.
- `tsc`/`next build` errors only in `.next/dev/types/*.ts` (e.g. `';' expected`) = the running dev server
  wrote a corrupted generated file (leftover tail). Delete those generated files; they are regenerated.
- `next dev` image optimiser can hang on one `/_next/image` URL → restart the dev server.
- `react-hooks/set-state-in-effect` is downgraded to warn (mount-time localStorage reads).
- `globals.css` base styles must live in `@layer base` or they override utilities.
- Scroll-direction nav needs a ≥12 px dead zone.
- Build the picked mockup exactly — no extra controls (user feedback).
